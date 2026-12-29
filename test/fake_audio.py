"""Tone clips with the right format, so the app can be tested before or without the real recording."""
import sys, json, subprocess, pathlib
import numpy as np
sys.path.insert(0, "tools")
from clips import build
O = pathlib.Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True)
def mp3(x): return subprocess.run("ffmpeg -loglevel error -f f32le -ar 24000 -ac 1 -i - -c:a libmp3lame -b:a 48k -reservoir 0 -write_xing 0 -id3v2_version 0 -f mp3 -".split(), input=x.astype("<f4").tobytes(), capture_output=True).stdout
tone = {}
buf, idx, man = {}, {}, {}
for c in build()[1]:
    if c["voice"].startswith("teacher") and "--teacher" not in sys.argv: continue
    d = round(max(.5, len(c["text"]) * .06 / c["speed"]), 1)
    if d not in tone: tone[d] = mp3(.1 * np.sin(np.arange(int(24000 * d)) * .1))
    b = buf.setdefault(c["pack"], bytearray()); idx[c["id"]] = [c["pack"], len(b), len(tone[d])]; man[c["id"]] = c["hash"]; b += tone[d]
for k, b in buf.items(): (O / f"{k}.bin").write_bytes(b)
(O / "index.json").write_text(json.dumps(idx)); (O / "manifest.json").write_text(json.dumps(man)); (O / "silence.bin").write_bytes(mp3(np.zeros(24000))[1440:1584])
