"""Turns content/*.json into (1) the app data and (2) the list of audio clips to record."""
import json, re, hashlib, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
C = ROOT / "content"
COACH = "af_heart"
VOICES = ["am_michael", "bf_emma", "af_bella", "bm_george", "am_fenrir"]
# voices he can choose. The first of each is the default and keeps the plain clip id; the others are "<id>@<key>" in pack "<pack>.<key>"
MINE = {"am": "am_michael", "af": "af_heart", "bm": "bm_george", "bf": "bf_emma"}
MATE = {"am": "af", "af": "am", "bm": "bf", "bf": "bm"}  # second voice of the same country, for comparison
TEACH = {"tf": "teacher", "tm": "teacher_m"}  # Egyptian woman, Egyptian man
AMERICAN = {"a23"}  # this workout teaches the American r, so it has no British recording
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
    def me(cid, pack, text, speed=1.0, mate=False, british=True):  # the English voice he copies
        for k in MINE:
            if british or k[0] == "a": add(cid + ("" if k == "am" else "@" + k), f"{pack}.{k}", text, MINE[MATE[k] if mate else k], speed)
    coach = load("coach.json", {})
    for k, t in coach.items(): add("coach." + k, "coach", t, COACH)
    data["coach"] = coach
    for pid in ORDER:
        p = load(f"packs/{pid}.json")
        if not p: continue
        items = []
        for it in p["items"]:
            iid = pid + "-" + slug(it["p"])
            chunks = [c.strip() for c in it["s"].split("|") if c.strip()]
            full = " ".join(chunks)
            me(iid + ".p", pid, it["p"][0].upper() + it["p"][1:] + ".")
            me(iid + ".w", pid, it["p"][0].upper() + it["p"][1:] + ".", 0.72)
            add(iid + ".q", pid, it["cue"], COACH)
            me(iid + ".s", pid, full)
            if len(chunks) > 1:
                for i, c in enumerate(chunks): me(f"{iid}.c{i}", pid, c, 0.92)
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
    def ar(cid, pack, text):
        data["txt"][cid] = text
        for k, v in TEACH.items(): add(cid + ("" if k == "tf" else "@" + k), f"{pack}.{k}", text, v)
    teacher = load("course/teacher.json", {})
    data["teacher"] = teacher
    for k, t in teacher.items(): ar("tch." + k, "teacher", t)
    import reads as RT
    data["reads"] = RT.load(); assert not RT.check(data["reads"]), "run tools/reads.py"
    for t in data["reads"]:
        for r in t["reads"]:
            pk = "rd-" + r["id"]
            for i, l in enumerate(r["lines"]):
                if l[0] in ("N", "You"): me(f"{pk}.{i}", pk, l[1])
                else: add(f"{pk}.{i}", pk, l[1], l[3])
            r["lines"] = [l[:3] for l in r["lines"]]
            for j, (en, arb) in enumerate(r["keep"]): me(f"rdk-{r['id']}-{j}.p", pk, en[0].upper() + en[1:] + "."); ar(f"rdk-{r['id']}-{j}.q", pk, "إزاي تقول: " + arb.rstrip("؟.") + "؟" if len(arb.split()) < 5 else arb + ("" if arb[-1] in "؟!." else "."))  # two words alone come out unclear
    smp = load("voices.json")  # the same words in every voice, to compare them
    for k, v in TEACH.items():
        for i, t in enumerate(smp["teacher"]): add(f"smp.{k}{i}", "voices", t, v); data["txt"][f"smp.{k}{i}"] = t
    for k, v in MINE.items():
        for i, t in enumerate(smp["english"]): add(f"smp.{k}{i}", "voices", t, v)
    data["samples"] = smp
    for f in sorted((C / "course").glob("l[0-9].json")):
        lv = json.loads(f.read_text("utf-8")); data["course"].append(lv)
        for li, l in enumerate(lv["lessons"]):
            c, pk = "crs-" + l["id"], l["id"]
            for i, t in enumerate(l["intro"]): ar(f"{c}.i{i}", pk, t)
            ar(c + ".wa", pk, l["warm"]["ar"]); add(c + ".we", pk, l["warm"]["en"], COACH)
            for k, t in enumerate(l["teach"]):
                me(f"{c}.p{k}", pk, t["p"]); me(f"{c}.w{k}", pk, t["p"], 0.75)
                for i, x in enumerate(t["ex"]): ar(f"{c}.x{k}{i}", pk, x)
                for j, x in enumerate(t["drills"]):
                    iid = f"{c}-d{k*3+j}"; ar(iid + ".q", pk, x["ar"]); me(iid + ".p", pk, x["en"])
            T = l["talk"]; fr = lv["n"] >= 5 and ("france" in T["who"].lower() or "french" in T["who"].lower())  # clear voices first, harder accents later
            v = ("ff_siwis" if fr else ["bf_isabella", "af_bella"][li % 2]) if T["sex"] == "f" else ["bm_fable", "am_fenrir"][li % 2]  # never one of the voices he can choose
            for i, t in enumerate(T["set"]): ar(f"{c}.s{i}", pk, t)
            for i, x in enumerate(T["lines"]):
                if x[0] == "T": add(f"{c}.k{i}", pk, x[1], v)
                else: ar(f"{c}.j{i}", pk, x[1]); me(f"{c}.k{i}", pk, x[2])
            for i, t in enumerate(l["free"]["ar"]): ar(f"{c}.f{i}", pk, t)
            add(c + ".fe", pk, l["free"]["en"], COACH)
            for i, t in enumerate(l["free"]["model"]): me(f"{c}.m{i}", pk, t)
            for i, t in enumerate(l["end"]): ar(f"{c}.e{i}", pk, t)
        x, c, pk = lv["exam"], f"crs-x{lv['n']}", f"exams"
        for i, t in enumerate(x["ar"]): ar(f"{c}.a{i}", pk, t)
        add(c + ".q", pk, x["q"], "bf_emma")
        for i, t in enumerate(x["follow"]): add(f"{c}.f{i}", pk, t, "bf_emma")
        for i, t in enumerate(x["model"]): me(f"{c}.m{i}", pk, t)
    data["accent"] = load("accent.json", [])
    for u in data["accent"]:
        c, pk = "acc-" + u["id"], "acc-" + u["id"]; B = dict(british=u["id"] not in AMERICAN)
        for k in ("why", "how", "tip"):
            for i, t in enumerate(u[k]): ar(f"{c}.{k[0]}{i}", pk, t)
        for i, t in enumerate(u["words"]): me(f"{c}.o{i}", pk, twice(t), 0.9, mate=i % 2 == 1, **B)  # twice: single words come out unclear
        for i, b in enumerate(u["build"]):
            for j, t in enumerate(b): me(f"{c}.b{i}{j}", pk, t if j == len(b) - 1 and t[-1] in ".?!" else t + ".", **B)
        for i, l in enumerate(u["lines"] + [u["test"]]):
            n = "z" if i == 6 else str(i)
            me(f"{c}.l{n}", pk, l["t"], **B); me(f"{c}.m{n}", pk, l["t"], mate=True, **B); me(f"{c}.s{n}", pk, l["t"], 0.75, **B); me(f"{c}.f{n}", pk, l["t"], 1.25, **B)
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
