"""Portable, mobile-ready ONNX exporter for tiny-voca-neural (opset 17).

Replaces complex-valued torch.polar / torch.istft with standard real ONNX ops
(cos, sin, ConvTranspose1d with precomputed synthesis kernel + Hann^2 envelope)
so the exported graph runs everywhere with zero custom ops: ONNX Runtime Mobile
(Android/iOS), CoreML, NNAPI, QNN, WebAssembly / WebGPU, and desktop CPU.

Usage:
    python code/export_neural_onnx.py \
        --checkpoint tiny-voca-neural-egyptian-code-switching.pt \
        --output tiny-voca-neural-egyptian-fp32.onnx
"""

import argparse
import math
import sys
from pathlib import Path

import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

CODE_DIR = Path(__file__).resolve().parent
if str(CODE_DIR) not in sys.path:
    sys.path.insert(0, str(CODE_DIR))

import tiny_voca_neural as tvn
from tiny_voca.export import _synthesis_kernel


class ExportableNeural(nn.Module):
    """Single-utterance tiny-voca-neural synthesis using 100% standard real ONNX ops.

    Inputs:
        tokens      int64 [1, N]
        stress      int64 [1, N]
        voice       int64 [1]
        speed       float32 [1]
    Outputs:
        audio       float32 [1, T * hop]
        durations   int64 [1, N]
    """

    def __init__(self, model):
        super().__init__()
        self.model = model
        g = model.vocoder.generator
        self.n_fft = g.n_fft
        self.hop = g.hop
        self.bins = g.n_fft // 2 + 1
        win = g.window.detach().clone()
        self.register_buffer("synth_kernel", _synthesis_kernel(win), persistent=False)
        self.register_buffer("env_kernel", (win.double() ** 2).float()[None, None].contiguous(), persistent=False)

    @staticmethod
    def _rotary(size, width, device):
        inv = 1.0 / (10000.0 ** (torch.arange(0, width, 2, device=device, dtype=torch.float32) / width))
        ang = torch.arange(size, device=device, dtype=torch.float32)[:, None] * inv[None]
        return ang.cos(), ang.sin()

    @staticmethod
    def _rotate(x, cos, sin):
        a, b = x[..., 0::2], x[..., 1::2]
        return torch.stack((a * cos - b * sin, a * sin + b * cos), dim=-1).flatten(-2)

    def _run_stack(self, stack, x):
        t = x.shape[1]
        cos, sin = self._rotary(t, stack.width, x.device)
        scale = 1.0 / math.sqrt(stack.width)
        for blk in stack.blocks:
            h = blk.norm1(x)
            attn = blk.attention
            qkv = attn.qkv(h).reshape(1, t, 3, attn.heads, stack.width).permute(2, 0, 3, 1, 4)
            q, k, v = qkv[0], qkv[1], qkv[2]
            q = self._rotate(q, cos, sin) * scale
            k = self._rotate(k, cos, sin)
            w = torch.softmax(torch.matmul(q, k.transpose(-2, -1).contiguous()), dim=-1)
            y = torch.matmul(w, v.contiguous()).transpose(1, 2).reshape(1, t, -1)
            x = x + attn.out(y)
            y = blk.depthwise(blk.norm2(x).transpose(1, 2)).transpose(1, 2)
            x = x + blk.project(F.gelu(blk.expand(y)))
        return stack.norm(x)

    def forward(self, tokens, stress, voice, speed):
        m = self.model
        # 1. Encoder
        x = m.tokens(tokens) + m.stress(stress) + m.voices(voice)[:, None]
        hidden = self._run_stack(m.encoder, x)

        # 2. Duration predictor (single utterance, no padding mask)
        d = m.duration
        dh = d.norm1(F.gelu(d.conv1(hidden.transpose(1, 2)).transpose(1, 2)))
        dh = d.norm2(F.gelu(d.conv2(dh.transpose(1, 2)).transpose(1, 2)))
        out = d.out(dh)
        phone_mask = m.phone_tokens[tokens]
        offset = torch.where(
            phone_mask,
            torch.tensor(m.duration_log_offset[0], dtype=torch.float32),
            torch.tensor(m.duration_log_offset[1], dtype=torch.float32),
        )
        log_frames = (out[..., 0] + offset).clamp(0.0, math.log1p(400.0))
        frames_pred = torch.round((torch.exp(log_frames) - 1.0) / speed).to(torch.int64).clamp_min(1)
        present = phone_mask | (out[..., 1] > 0.0)
        durations = torch.where(present, frames_pred, torch.zeros_like(frames_pred))

        # 3. Expand tokens -> frames
        ends = durations.cumsum(1)
        total = ends[0, -1]
        frame = torch.arange(total, device=tokens.device, dtype=torch.int64)[None]
        owner = (ends[:, :, None] <= frame[:, None, :]).to(torch.int64).sum(1)
        owner = torch.clamp(owner, max=tokens.shape[1] - 1)
        owned = durations.gather(1, owner).clamp_min(1)
        starts = ends - durations
        rel = (frame - starts.gather(1, owner)).to(torch.float32)
        rel = (rel + 0.5) / owned.to(torch.float32)
        feats = torch.stack((rel, 1.0 - rel, torch.log(1.0 + owned.to(torch.float32)) * 0.25), dim=-1)
        expanded = hidden.gather(1, owner[..., None].expand(-1, -1, hidden.shape[-1]))
        expanded = expanded + m.frame_position(feats) + m.frame_voices(voice)[:, None]

        # 4. Prosody stack + voiced_vowels + hard_prosody
        pros_h = self._run_stack(m.prosody_stack, expanded)
        pros = m.prosody_head(pros_h)
        vowel = m.vowel_tokens[tokens].gather(1, owner)
        p1 = torch.where(vowel, pros[..., 1].clamp_min(2.0), pros[..., 1])
        cond = torch.stack((
            pros[..., 0].clamp(-2.0, 1.5),
            (p1 > 0.0).to(torch.float32),
            pros[..., 2].clamp(-4.5, 3.0),
        ), dim=-1)

        # 5. Acoustic stack
        acoustic = self._run_stack(m.acoustic_stack, pros_h + m.prosody_projection(cond))

        # 6. Neural Vocoder (Vocos ConvNeXt + pure-real ConvTranspose1d iSTFT)
        v = m.vocoder
        g = v.generator
        mel = v.mel_head(acoustic) * v.mel_scale + v.mel_mean
        vx = g.norm(g.embed(mel.transpose(1, 2)).transpose(1, 2)).transpose(1, 2)
        for blk in g.blocks:
            vy = blk.norm(blk.dw(vx).transpose(1, 2))
            vx = vx + (blk.gamma * blk.pw2(F.gelu(blk.pw1(vy)))).transpose(1, 2)
        head_out = g.head(g.final(vx.transpose(1, 2)))
        mag, ph = head_out.split(self.bins, dim=-1)
        amp = torch.exp(mag).clamp(max=100.0)
        spec_ri = torch.cat((amp * torch.cos(ph), amp * torch.sin(ph)), dim=-1).transpose(1, 2)
        samples = total * self.hop
        wave = F.conv_transpose1d(spec_ri, self.synth_kernel, stride=self.hop)
        ones = torch.ones((1, 1, total), device=spec_ri.device, dtype=spec_ri.dtype)
        env = F.conv_transpose1d(ones, self.env_kernel, stride=self.hop)
        wave = F.pad(wave, (0, self.hop))[:, 0, self.n_fft // 2 : self.n_fft // 2 + samples]
        env = F.pad(env, (0, self.hop))[:, 0, self.n_fft // 2 : self.n_fft // 2 + samples].clamp_min(1e-11)
        return wave / env, durations


def main():
    ap = argparse.ArgumentParser(description="Export tiny-voca-neural to mobile-ready ONNX (opset 17).")
    ap.add_argument("--checkpoint", required=True, help="Path to tiny-voca-neural .pt checkpoint")
    ap.add_argument("--output", required=True, help="Output .onnx path")
    ap.add_argument("--opset", type=int, default=17, help="ONNX opset version (default: 17)")
    ap.add_argument("--verify", action="store_true", help="Verify exported ONNX against PyTorch in ONNX Runtime")
    args = ap.parse_args()

    model = tvn.load(args.checkpoint, device="cpu", check_frontend=False)
    exp_mod = ExportableNeural(model).eval()

    torch.manual_seed(0)
    n_tok = 64
    tokens = torch.randint(4, 70, (1, n_tok), dtype=torch.int64)
    tokens[0, 0] = 1
    tokens[0, -1] = 2
    stress = torch.zeros((1, n_tok), dtype=torch.int64)
    voice = torch.tensor([0], dtype=torch.int64)
    speed = torch.tensor([1.0], dtype=torch.float32)

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    torch.onnx.export(
        exp_mod,
        (tokens, stress, voice, speed),
        str(out_path),
        opset_version=args.opset,
        input_names=["tokens", "stress", "voice", "speed"],
        output_names=["audio", "durations"],
        dynamic_axes={
            "tokens": {1: "n_tokens"},
            "stress": {1: "n_tokens"},
            "audio": {1: "n_samples"},
            "durations": {1: "n_tokens"},
        },
        dynamo=False,
    )
    print(f"Exported {out_path} ({out_path.stat().st_size / 1e6:.2f} MB)")

    if args.verify:
        import onnxruntime as ort
        with torch.inference_mode():
            wav_ref, dur_ref = exp_mod(tokens, stress, voice, speed)
        sess = ort.InferenceSession(str(out_path), providers=["CPUExecutionProvider"])
        wav_ort, dur_ort = sess.run(None, {
            "tokens": tokens.numpy(),
            "stress": stress.numpy(),
            "voice": voice.numpy(),
            "speed": speed.numpy(),
        })
        diff = wav_ref[0].numpy().astype(np.float64) - wav_ort[0].astype(np.float64)
        snr = 10.0 * math.log10(np.sum(wav_ref[0].numpy().astype(np.float64) ** 2) / np.sum(diff ** 2))
        print(f"Verify: dur_eq={np.array_equal(dur_ref[0].numpy(), dur_ort[0])} max_err={np.max(np.abs(diff)):.2e} SNR={snr:.1f} dB")


if __name__ == "__main__":
    main()
