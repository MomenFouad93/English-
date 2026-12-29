"""Turns content/reads/*.txt into data, and checks it. Format: see content/reads/README.md"""
import re, pathlib
R = pathlib.Path(__file__).resolve().parent.parent / "content" / "reads"
FEM = set("Laila Julie Nour Anna Claire Mona Helen Dina Rania Hoda Lucia Salma Heba Sara Director".split())
MAN = set("Mark Karim Hassan Tarek Omar Yassin David Sam Ali Tom Hany Sherif Peter Adam Frank Ziad Host Amr Wael Fathy Mina".split())
VOX = {"f": ["bf_isabella", "af_bella"], "m": ["bm_fable", "am_fenrir"]}  # never one of the voices he can choose
norm = lambda t: re.sub(r"[^a-z0-9' ]+", " ", t.lower().replace("\u2019", "'")).split()
def cut(t):
    p = re.split(r"(?<=[.?!])(\"?)\s+(?=[\"A-Z0-9])", t); out = [p[0] + (p[1] if len(p) > 1 else "")]
    for i in range(2, len(p), 2): out.append(p[i] + (p[i + 1] if i + 1 < len(p) else ""))
    return [x.strip() for x in out if x.strip()]
def load():
    T = []
    for f in sorted(R.glob("*.txt")):
        r = None
        for n, l in enumerate(f.read_text("utf-8").splitlines(), 1):
            l = l.strip(); at = f"{f.name}:{n}"
            if not l: continue
            if l[0] == "@":
                a = [x.strip() for x in l[1:].split("|")]; assert len(a) == 4, at; T.append(dict(id=a[0], t=a[1], ar=a[2], d=a[3], reads=[]))
            elif l[0] == "#":
                a = [x.strip() for x in l[1:].split("|")]; assert len(a) in (6, 8), at; assert a[1] in ("words", "talk", "story", "web"), at
                r = dict(id=a[0], k=a[1], t=a[2], ar=a[3], lv=int(a[4]), g=a[5], lines=[], keep=[], q=[], tell="")
                if a[1] == "web": r["src"], r["url"] = a[6], a[7]; assert r["url"].startswith("https://"), at
                T[-1]["reads"].append(r); vox, cnt = {}, dict(f=0, m=0)
            elif l[0] == "+": a = l[1:].split(" = "); assert len(a) == 2, at; r["keep"].append([a[0].strip(), a[1].strip()])
            elif l[0] == "?": a = [x.strip() for x in re.split(r"\s\|\s", l[1:])]; assert len(a) == 4, at; r["q"].append(a)
            elif l[0] == ">": r["tell"] = l[1:].strip()
            else:
                w, t = l.split(": ", 1); assert re.fullmatch(r"[A-Z][a-z]*", w), at
                if w not in ("N", "You") and w not in vox:
                    s = "f" if w in FEM else "m" if w in MAN else None; assert s, f"{at} {w}: man or woman?"
                    vox[w] = VOX[s][cnt[s] % 2]; cnt[s] += 1
                for i, s in enumerate(cut(t)): r["lines"].append([w, s, 1 if i == 0 else 0] + ([vox[w]] if w in vox else []))
    return T
def check(T):
    bad = []; ids = set()
    for tr in T:
        if [r["k"] for r in tr["reads"]][0] != "words" or len(tr["reads"]) != 5: bad.append(tr["id"] + ": order or number")
        for r in tr["reads"]:
            e = lambda m: bad.append(f"{r['id']}: {m}")
            if r["id"] in ids: e("id twice")
            ids.add(r["id"]); body = " ".join(norm(" ".join(l[1] for l in r["lines"]))); words = len(body.split())
            if not 110 <= words <= 330: e(f"{words} words")
            if len(r["keep"]) != 5: e("needs 5 phrases")
            if len(r["q"]) != 2 or not r["tell"]: e("needs 2 questions and a speaking task")
            for en, ar in r["keep"]:
                if not any(" ".join(norm(en)) in " ".join(norm(l[1])) for l in r["lines"]): e("phrase is not inside one sentence: " + en)
                if not re.search("[\u0600-\u06ff]", ar): e("no Arabic: " + en)
            for l in r["lines"]:
                if len(l[1].split()) > 34: e("long sentence: " + l[1][:50])
                if re.search(r"[\u2013\u2014]", l[1]): e("dash: " + l[1][:50])
    return bad
if __name__ == "__main__":
    T = load(); b = check(T); print("\n".join(b)); n = [len(r["lines"]) for t in T for r in t["reads"]]
    print(len(T), "topics", len(n), "reads", sum(n), "sentences", sum(len(" ".join(l[1] for l in r["lines"]).split()) for t in T for r in t["reads"]), "words", len(b), "errors"); raise SystemExit(bool(b))
