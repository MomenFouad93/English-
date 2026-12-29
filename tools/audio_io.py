"""Shared audio steps: trim, level, MP3 frames that can be joined byte by byte."""
import subprocess
import numpy as np
SR = 24000
def trim(x):
    e = np.abs(x); win = 240
    r = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))
    on = np.where(r > max(r.max() * 0.003, 6e-5))[0]  # low on purpose: a first F, TH, S or P is very quiet and must not be cut
    if len(on) == 0: return x
    a, b = max(0, on[0] - 1200), min(len(x), on[-1] + 1920)
    y = x[a:b].copy(); f = 240
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y
def level(x):
    act = x[np.abs(x) > 0.01]
    if len(act) == 0: return x
    g = 0.115 / np.sqrt((act ** 2).mean())
    return np.tanh(x * g * 1.0) if np.abs(x * g).max() > 0.95 else x * g
def mp3(x, fx):
    af = ["-af", "highpass=f=380,lowpass=f=2900,acompressor=threshold=-20dB:ratio=6:attack=5:release=60,volume=3dB,alimiter=limit=0.9"] if fx == "call" else []
    p = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", *af, "-ar", str(SR), "-ac", "1",
        "-c:a", "libmp3lame", "-b:a", "48k", "-reservoir", "0", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"],
        input=x.astype("<f4").tobytes(), capture_output=True, check=True)
    b = p.stdout
    assert b[0] == 0xFF and (b[1] & 0xE0) == 0xE0 and len(b) % 144 == 0, (len(b), b[:4])
    return b

