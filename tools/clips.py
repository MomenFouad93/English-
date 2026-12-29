"""Turns content/*.json into (1) the app data and (2) the list of audio clips to record."""
import json, re, hashlib, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
C = ROOT / "content"
COACH = "af_heart"
VOICES = ["am_michael", "bf_emma", "af_bella", "bm_george", "am_fenrir"]
ORDER = ["clarify","meetings","opinions","updates","problems","planning","explain","quality","numbers",
         "suppliers","leading","phrasal","idioms","smalltalk","career"]

def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower().replace("'", "")).strip("-")
def twice(t):
    T = t[0].upper() + t[1:]
    return f"{T} {T}" if t[-1] in ".?!" else f"{T} {t[:-1]}." if t[-1] == "," else f"{T}, {t}."
def load(p, d=None):
    f = C / p
    return json.loads(f.read_text("utf-8")) if f.exists() else d

def build():
    clips, data = [], {"packs": [], "dialogues": [], "pairs": [], "talks": [], "course": [], "txt": {}}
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
    # the course: English lines are recorded here; Arabic lines (voice "teacher") go to data["txt"] until a teacher voice records them
    def ar(cid, pack, text): data["txt"][cid] = text; add(cid, pack, text, "teacher")
    teacher = load("course/teacher.json", {})
    data["teacher"] = teacher
    for k, t in teacher.items(): ar("tch." + k, "teacher", t)
    ME = "am_michael"
    for f in sorted((C / "course").glob("l[0-9].json")):
        lv = json.loads(f.read_text("utf-8")); data["course"].append(lv)
        for li, l in enumerate(lv["lessons"]):
            c, pk = "crs-" + l["id"], l["id"]
            for i, t in enumerate(l["intro"]): ar(f"{c}.i{i}", pk, t)
            ar(c + ".wa", pk, l["warm"]["ar"]); add(c + ".we", pk, l["warm"]["en"], COACH)
            for k, t in enumerate(l["teach"]):
                add(f"{c}.p{k}", pk, t["p"], ME); add(f"{c}.w{k}", pk, t["p"], ME, 0.75)
                for i, x in enumerate(t["ex"]): ar(f"{c}.x{k}{i}", pk, x)
                for j, x in enumerate(t["drills"]):
                    iid = f"{c}-d{k*3+j}"; ar(iid + ".q", pk, x["ar"]); add(iid + ".p", pk, x["en"], ME)
            T = l["talk"]; fr = lv["n"] >= 5 and ("france" in T["who"].lower() or "french" in T["who"].lower())  # clear voices first, harder accents later
            v = ("ff_siwis" if fr else ["bf_emma", "af_bella"][li % 2]) if T["sex"] == "f" else ["bm_george", "am_fenrir"][li % 2]
            for i, t in enumerate(T["set"]): ar(f"{c}.s{i}", pk, t)
            for i, x in enumerate(T["lines"]):
                if x[0] == "T": add(f"{c}.k{i}", pk, x[1], v)
                else: ar(f"{c}.j{i}", pk, x[1]); add(f"{c}.k{i}", pk, x[2], ME)
            for i, t in enumerate(l["free"]["ar"]): ar(f"{c}.f{i}", pk, t)
            add(c + ".fe", pk, l["free"]["en"], COACH)
            for i, t in enumerate(l["free"]["model"]): add(f"{c}.m{i}", pk, t, ME)
            for i, t in enumerate(l["end"]): ar(f"{c}.e{i}", pk, t)
        x, c, pk = lv["exam"], f"crs-x{lv['n']}", f"exams"
        for i, t in enumerate(x["ar"]): ar(f"{c}.a{i}", pk, t)
        add(c + ".q", pk, x["q"], "bf_emma")
        for i, t in enumerate(x["follow"]): add(f"{c}.f{i}", pk, t, "bf_emma")
        for i, t in enumerate(x["model"]): add(f"{c}.m{i}", pk, t, ME)
    data["accent"] = load("accent.json", [])
    for u in data["accent"]:
        c, pk = "acc-" + u["id"], "acc-" + u["id"]; M, F = "am_michael", "af_heart"
        for k in ("why", "how", "tip"):
            for i, t in enumerate(u[k]): ar(f"{c}.{k[0]}{i}", pk, t)
        for i, t in enumerate(u["words"]): add(f"{c}.o{i}", pk, twice(t), (M, F)[i % 2], 0.9)  # twice: single words come out unclear
        for i, b in enumerate(u["build"]):
            for j, t in enumerate(b): add(f"{c}.b{i}{j}", pk, t if j == len(b) - 1 and t[-1] in ".?!" else t + ".", M)
        for i, l in enumerate(u["lines"] + [u["test"]]):
            n = "z" if i == 6 else str(i)
            add(f"{c}.l{n}", pk, l["t"], M); add(f"{c}.m{n}", pk, l["t"], F); add(f"{c}.s{n}", pk, l["t"], M, 0.75); add(f"{c}.f{n}", pk, l["t"], M, 1.25)
    seen, out = set(), []
    for c in clips:
        if c["id"] in seen: continue
        seen.add(c["id"])
        c["hash"] = hashlib.sha1(f"v2|{c['text']}|{c['voice']}|{c['speed']}|{c['fx']}".encode()).hexdigest()[:12]
        out.append(c)
    return data, out

if __name__ == "__main__":
    d, c = build()
    print(len(c), "clips;", sum(len(x["text"].split()) for x in c), "words;", [(p["id"], len(p["items"])) for p in d["packs"]])
