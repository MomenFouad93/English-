import json, re, sys
bad = 0
def e(*a):
    global bad; bad += 1; print("ERR", *a)
U = json.load(open("content/accent.json")); seen = set()
if [u["id"] for u in U] != [f"a{i}" for i in range(1, 25)]: e("ids", [u["id"] for u in U])
n = lambda s: re.sub(r"[^a-z']+", " ", s.lower().replace("_", " ")).split()
for u in U:
    i = u["id"]
    if len(u["words"]) != 8 or len(u["mark"]) != 8 or len(u["build"]) != 3 or len(u["lines"]) != 6: e(i, "counts")
    for a in u["why"] + u["how"] + u["tip"] + [u["ar"]]:
        if re.search(r"[A-Za-z0-9\u0660-\u0669]", a): e(i, "latin or digit in Arabic", a)
        if len(a.split()) > 24: e(i, "long Arabic", a)
    for t, m in list(zip(u["words"], u["mark"])) + [(l["t"], l["m"]) for l in u["lines"]] + [(u["test"]["t"], u["test"]["m"])]:
        if n(t) != n(m): e(i, "marked text differs:", t, "|", m)
    for b in u["build"]:
        if not 3 <= len(b) <= 4: e(i, "build steps", b)
        for x, y in zip(b, b[1:]):
            if n(y)[-len(n(x)):] != n(x): e(i, "a build step must end with the step before:", x, "->", y)
    for t in [l["t"] for l in u["lines"]] + [u["test"]["t"]]:
        if t.lower() in seen: e(i, "repeat", t)
        seen.add(t.lower())
        if re.search(r"[\u2010-\u201d0-9()\[\]]", t): e(i, "bad char", t)
print("errors", bad); sys.exit(bad > 0)
