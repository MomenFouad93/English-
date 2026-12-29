"""tiny-voca-neural: the tiny-voca acoustic model with its source-filter synthesizer replaced by a small neural
generator (mel head -> 4 ConvNeXt blocks -> inverse STFT). Apache-2.0.

    import tiny_voca_neural as tvn
    model = tvn.load("tiny-voca-neural-egyptian-code-switching.pt")
    audio = tvn.speak(model, "الـ meeting على Zoom بكرة", "arzcs_female")  # float32 numpy, 24 kHz
"""

import torch, torch.nn as nn, torch.nn.functional as F
from tiny_voca.config import CHECKPOINT_FORMAT, Config
from tiny_voca.model import TinyVoca
from tiny_voca.infer import speak_text
from tiny_voca.text import frontend_fingerprint

ARCHITECTURE = "tiny-voca-neural"


class Block(nn.Module):
    def __init__(s, d, i):
        super().__init__()
        s.dw = nn.Conv1d(d, d, 7, padding=3, groups=d); s.norm = nn.LayerNorm(d)
        s.pw1, s.pw2 = nn.Linear(d, i), nn.Linear(i, d); s.gamma = nn.Parameter(torch.full((d,), 1e-6))

    def forward(s, x):  # [B, d, T]
        y = s.norm(s.dw(x).transpose(1, 2))
        return x + (s.gamma * s.pw2(F.gelu(s.pw1(y)))).transpose(1, 2)


class Generator(nn.Module):
    """Log-mel [B, T, 80] -> waveform [B, T * hop] (Vocos-style: ConvNeXt backbone, magnitude/phase head, iSTFT)."""
    def __init__(s, n_mels=80, dim=192, layers=4, mult=3, n_fft=1024, hop=256):
        super().__init__(); s.n_fft, s.hop = n_fft, hop
        s.embed = nn.Conv1d(n_mels, dim, 7, padding=3); s.norm = nn.LayerNorm(dim)
        s.blocks = nn.ModuleList(Block(dim, dim * mult) for _ in range(layers)); s.final = nn.LayerNorm(dim)
        s.head = nn.Linear(dim, n_fft + 2); s.register_buffer("window", torch.hann_window(n_fft), persistent=False)

    def forward(s, mel):
        x = s.norm(s.embed(mel.transpose(1, 2)).transpose(1, 2)).transpose(1, 2)
        for b in s.blocks: x = b(x)
        mag, ph = s.head(s.final(x.transpose(1, 2))).float().chunk(2, -1)
        spec = torch.polar(torch.exp(mag).clamp(max=1e2), ph).transpose(1, 2)
        return torch.istft(spec, s.n_fft, s.hop, s.n_fft, s.window, center=True, length=mel.shape[1] * s.hop)


class NeuralVocoder(nn.Module):
    """Drop-in for tiny-voca's SourceFilter: acoustic hidden states -> mel head -> generator. Pitch and noise
    arguments are accepted and ignored (the predicted mel already carries pitch, voicing and energy)."""
    def __init__(s, config, generator_config):
        super().__init__()
        s.mel_head = nn.Linear(config.channels, config.n_mels); s.generator = Generator(**generator_config)
        s.mel_mean, s.mel_scale = float(config.mel_mean), float(config.mel_scale)

    def forward(s, acoustic, frequency=None, lengths=None, noise=None, phase=None, **_):
        return s.generator(s.mel_head(acoustic).float() * s.mel_scale + s.mel_mean)


def load(path, device="cpu", check_frontend=True):
    state = torch.load(path, map_location="cpu", weights_only=True)
    if state.get("architecture") != ARCHITECTURE or state.get("format_version") != CHECKPOINT_FORMAT:
        raise ValueError("not a tiny-voca-neural checkpoint for this code")
    if check_frontend and state["frontend"]["fingerprint"] != frontend_fingerprint():
        raise ValueError("checkpoint was trained with a different phoneme front end (set ARZ_ESPEAK_ROOT and DIZIONE_DATA before importing)")
    config = Config.from_dict(state["config"])
    model = TinyVoca(config)
    del model.vocoder
    model.vocoder = NeuralVocoder(config, state["generator_config"])
    model.load_state_dict(state["model"], strict=True)
    calibration = state.get("duration_calibration")
    if calibration:
        model.duration_log_offset = (float(calibration["phone"]), float(calibration["pause"]))
    return model.to(device).eval()


def speak(model, text, voice, speed=1.0, seed=0):
    with torch.inference_mode():
        return speak_text(model, text, voice, speed=speed, seed=seed)[0].float().numpy()
