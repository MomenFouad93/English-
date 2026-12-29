"""Turns content/*.json into (1) the app data and (2) the list of audio clips to record."""
import json, re, hashlib, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
C = ROOT / "content"
COACH = "af_heart"
VOICES = ["am_michael", "bf_emma", "af_bella", "bm_george", "am_fenrir"]
ORDER = ["clarify","meetings","opinions","updates","problems","planning","explain","quality","numbers",
         "suppliers","leading","phrasal","idioms","smalltalk","career"]

def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower().replace("'", "")).strip("-")
def load(p, d=None):
    f = C / p
    return json.loads(f.read_text("utf-8")) if f.exists() else d

def build():
    clips, data = [], {"packs": [], "dialogues": [], "pairs": [], "talks": []}
    def add(cid, pack, text, voice, speed=1.0, fx=""):
        clips.append(dict(id=cid, pack=pack, text=text, voice=voice, speed=speed, fx=fx))
    coach = load("coach.json", {})
    for k, t in coach.items(): add("coach." + k, "coach", t, COACH)
    data["coach"] = coach
    n = 0
    for pid in ORDER:
        p = load(f"packs/{pid}.json")
        if not p: continue
        items = []
        for it in p["items"]:
            iid = pid + "-" + slug(it["p"])
            chunks = [c.strip() for c in it["s"].split("|") if c.strip()]
            full = " ".join(chunks)
            v, w = VOICES[n % 5], VOICES[(n + 2) % 5]
            n += 1
            add(iid + ".p", pid, it["p"][0].upper() + it["p"][1:] + ".", v)
            add(iid + ".w", pid, it["p"][0].upper() + it["p"][1:] + ".", v, 0.72)
            add(iid + ".q", pid, it["cue"], COACH)
            add(iid + ".s", pid, full, w)
            if len(chunks) > 1:
                for i, c in enumerate(chunks): add(f"{iid}.c{i}", pid, c, w, 0.92)
            items.append(dict(id=iid, p=it["p"], ar=it["ar"], cue=it["cue"], s=full, c=chunks, n=it.get("n", "")))
        data["packs"].append(dict(id=pid, title=p["title"], ar=p["ar"], items=items))
    for d in load("dialogues.json", []):
        for i, (who, line) in enumerate(d["lines"]):
            v = d["voices"][who]
            add(f"dlg-{d['id']}.{i}", "dialogues", line, v)
            add(f"dlg-{d['id']}.{i}t", "calls", line, v, 1.08, "call")
        data["dialogues"].append(d)
    for a in load("pairs.json", []):
        for w in a["pairs"]:
            for x in w:
                add("ear-" + slug(x) + ".a", "ear", f"The word is: {x}.", "af_heart")
                add("ear-" + slug(x) + ".b", "ear", f"The word is: {x}.", "bm_george")
        data["pairs"].append(a)
    for t in load("talks.json", []):
        add(f"talk-{t['id']}.q", "talks", t["q"], COACH)
        for i, s in enumerate(t["a"]): add(f"talk-{t['id']}.a{i}", "talks", s, VOICES[len(data["talks"]) % 5])
        data["talks"].append(t)
    seen, out = set(), []
    for c in clips:
        if c["id"] in seen: continue
        seen.add(c["id"])
        c["hash"] = hashlib.sha1(f"v1|{c['text']}|{c['voice']}|{c['speed']}|{c['fx']}".encode()).hexdigest()[:12]
        out.append(c)
    return data, out

if __name__ == "__main__":
    d, c = build()
    print(len(c), "clips;", sum(len(x["text"].split()) for x in c), "words;", [(p["id"], len(p["items"])) for p in d["packs"]])
