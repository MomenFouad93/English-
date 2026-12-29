"""Records the Arabic teacher with tiny-voca-neural-egyptian (Apache-2.0, synthetic voice). Runs in a job that cannot write to the repo.
usage: teacher.py PACKAGE_DIR   -> shards/teacher.bin (MP3 frames) + shards/teacher.json {"clips":{id:[offset,length,hash]},"report":{...}}"""
import os, sys, json, pathlib, re, difflib
P = pathlib.Path(sys.argv[1]).resolve()
os.environ["DIZIONE_DATA"] = str(P / "phonemizer")
sys.path[:0] = [str(P / "code"), str(pathlib.Path(__file__).parent)]
import numpy as np, torch
import tiny_voca_neural as tvn
from clips import build, ROOT
from audio_io import trim, level, mp3, SR
VOICE = {"teacher": "arzcs_female", "teacher_m": "arzcs_male"}
man = json.loads((ROOT / "audio/manifest.json").read_text())
todo = [c for c in build()[1] if c["voice"] in VOICE and man.get(c["id"]) != c["hash"]]
print(len(todo), "teacher clips", flush=True)
model = tvn.load(str(P / "tiny-voca-neural-egyptian-code-switching.pt"))
buf, out, wav = bytearray(), {}, {}
for c in todo:
    x = level(trim(tvn.speak(model, c["text"], VOICE[c["voice"]], speed=1.0)))
    b = mp3(x, ""); out[c["id"]] = [len(buf), len(b), c["hash"]]; buf += b; wav[c["id"]] = x
print("recorded, minutes:", round(len(buf) / 6000 / 60, 1), flush=True)
rep = {}
norm = lambda t: re.sub(r"[^\u0621-\u064a]", "", re.sub("[إأآ]", "ا", t).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي"))
if todo:
    from faster_whisper import WhisperModel
    m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
    step = max(1, len(todo) // 160)  # a sample is enough to judge the voice
    for c in todo[::step]:
        x = np.concatenate([np.zeros(7200), wav[c["id"]], np.zeros(7200)]); y = np.interp(np.arange(0, len(x), 1.5), np.arange(len(x)), x).astype("float32")
        h = " ".join(s.text for s in m.transcribe(y, language="ar", beam_size=3, condition_on_previous_text=False)[0]).strip()
        rep[c["id"]] = dict(t=c["text"], h=h, r=round(difflib.SequenceMatcher(None, norm(c["text"]), norm(h), autojunk=False).ratio(), 3), d=round(len(wav[c["id"]]) / SR, 2))
    for k in VOICE:
        ids = {c["id"] for c in todo if c["voice"] == k}; v = sorted(q["r"] for i, q in rep.items() if i in ids)
        if v: print(k, "checked", len(v), "median match", v[len(v) // 2], "worst tenth", v[len(v) // 10], flush=True)
S = pathlib.Path("shards"); S.mkdir(exist_ok=True)
(S / "teacher.bin").write_bytes(bytes(buf)); (S / "teacher.json").write_text(json.dumps(dict(clips=out, report=rep), ensure_ascii=False))
