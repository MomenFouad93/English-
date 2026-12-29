"""Records every clip with Kokoro (Apache-2.0 open voices). Runs in GitHub Actions. Only new or changed clips are recorded.
  --shard I N   record part I of N into shards/ ;  --merge   join shards/ into audio/
Output: audio/<pack>.bin (MP3 frames, CBR 48k mono 24kHz, no bit reservoir so clips can be joined byte by byte),
audio/index.json {clip:[pack,offset,length]}, audio/manifest.json {clip:hash}, audio/report.json (speech-to-text check)."""
import json, subprocess, pathlib, sys, re, difflib, time
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from clips import build, ROOT
A = ROOT / "audio"; A.mkdir(exist_ok=True)
SR = 24000
def jl(n, d):
    f = A / n
    return json.loads(f.read_text()) if f.exists() else d
_, clips = build()
clips = [c for c in clips if c["voice"] != "teacher"]  # no approved Arabic voice yet: the app reads these with the phone voice
idx, man, rep = jl("index.json", {}), jl("manifest.json", {}), jl("report.json", {})
bins = {p.stem: p.read_bytes() for p in A.glob("*.bin")}
old = {}
for cid, (pk, o, l) in idx.items():
    if pk in bins and cid in man: old[cid] = (man[cid], bins[pk][o:o + l])

def trim(x):
    e = np.abs(x); win = 240
    r = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))
    on = np.where(r > max(r.max() * 0.02, 1e-4))[0]
    if len(on) == 0: return x
    a, b = max(0, on[0] - 720), min(len(x), on[-1] + 1920)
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

import pickle
MERGE = "--merge" in sys.argv; SHARD = None
if "--shard" in sys.argv: k = sys.argv.index("--shard"); SHARD = (int(sys.argv[k + 1]), int(sys.argv[k + 2]))
todo = [c for c in clips if not (c["id"] in old and old[c["id"]][0] == c["hash"])]
if SHARD: todo = todo[SHARD[0]::SHARD[1]]
print(len(clips), "clips,", len(todo), "to record", flush=True)
new, wav = {}, {}
if MERGE:
    for f in sorted(pathlib.Path("shards").rglob("*.pkl")):
        a, b = pickle.loads(f.read_bytes()); new.update(a); rep.update(b)
    miss = [c["id"] for c in todo if c["id"] not in new]; assert not miss, miss[:5]
elif todo:
    from kokoro import KPipeline
    pipes = {"a": KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")}
    pipes["b"] = KPipeline(lang_code="b", repo_id="hexgrad/Kokoro-82M", model=pipes["a"].model)
    t = time.time(); cache = {}
    for i, c in enumerate(todo):
        lang = "b" if c["voice"][0] == "b" else "a"
        parts = [r.audio.numpy() for r in pipes[lang](c["text"], voice=c["voice"], speed=c["speed"]) if r.audio is not None]
        x = level(trim(np.concatenate(parts)))
        new[c["id"]] = mp3(x, c["fx"]); wav[c["id"]] = x
        if i % 100 == 0: print(i, round(time.time() - t), "s", flush=True)

# ---- check what a speech-to-text model actually hears
NUM = {}
def norm(t):
    t = t.lower().replace("-", " ")
    return re.findall(r"[a-z0-9']+", t)
if new and not MERGE:
    rep = {}
    from faster_whisper import WhisperModel
    m = WhisperModel("base.en", device="cpu", compute_type="int8")
    for c in todo:
        if c["fx"] or c["speed"] < 0.8: continue
        x = wav[c["id"]]; n = int(SR * .3); x = np.concatenate([np.zeros(n), x, np.zeros(n)])
        y = np.interp(np.arange(0, len(x), 1.5), np.arange(len(x)), x).astype("float32")
        h = " ".join(s.text for s in m.transcribe(y, language="en", beam_size=3, condition_on_previous_text=False)[0]).strip()
        a, b = "".join(norm(c["text"])), "".join(norm(h))
        rep[c["id"]] = dict(t=c["text"], h=h, r=round(difflib.SequenceMatcher(None, a, b, autojunk=False).ratio(), 3), d=round(len(wav[c["id"]]) / SR, 2))
if SHARD:
    O = pathlib.Path("shards"); O.mkdir(exist_ok=True); (O / f"{SHARD[0]}.pkl").write_bytes(pickle.dumps((new, rep))); print("shard done", len(new)); sys.exit()
index, manifest = {}, {}
buf = {}
for c in clips:
    b = new.get(c["id"]) or old[c["id"]][1]
    s = buf.setdefault(c["pack"], bytearray())
    index[c["id"]] = [c["pack"], len(s), len(b)]; manifest[c["id"]] = c["hash"]; s += b
for p in A.glob("*.bin"): p.unlink()
for k, s in buf.items(): (A / f"{k}.bin").write_bytes(bytes(s))
silence = mp3(np.zeros(SR), "")
(A / "index.json").write_text(json.dumps({**index, "_silence": ["", 0, 0]}, separators=(",", ":")))
(A / "manifest.json").write_text(json.dumps(manifest, separators=(",", ":")))
(A / "silence.bin").write_bytes(silence[144 * 10:144 * 11])

rep = {k: v for k, v in rep.items() if k in index}
(A / "report.json").write_text(json.dumps(rep, indent=0))
bad = sorted([(v["r"], k, v["t"], v["h"]) for k, v in rep.items() if v["r"] < .85])
print("total MB", sum(map(len, buf.values())) / 1e6, "minutes", sum(map(len, buf.values())) / 6000 / 60)
print("suspicious", len(bad)); [print(b) for b in bad[:60]]
