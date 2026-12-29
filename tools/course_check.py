"""Checks content/course/l*.json against content/course/SPEC.md"""
import json, sys, re, glob
bad = 0
def e(*a):
    global bad; bad += 1; print("ERR", *a)
seen = {}
for f in (sys.argv[1:] or sorted(glob.glob("content/course/l*.json"))):
    d = json.load(open(f)); n = d["n"]; L = d["lessons"]; X = d["exam"]
    if len(L) != 5: e(f, "lessons", len(L))
    if len(d["can"]) != 4 or len(X["points"]) != 5 or len(X["follow"]) != 3: e(f, "can/points/follow count")
    AR = [("exam", x) for x in X["ar"] + X["points"] + d["can"] + [d["ar"]]]
    EN = [("exam", x) for x in X["model"] + X["follow"] + [X["q"]]]
    for i, l in enumerate(L):
        t = l["id"]
        if t != f"l{n}-{i+1}": e(f, "id", t)
        if len(l["teach"]) != 4: e(t, "teach", len(l["teach"]))
        AR += [(t, x) for x in l["intro"] + l["talk"]["set"] + l["free"]["ar"] + l["end"] + [l["warm"]["ar"], l["ar"]]]
        EN += [(t, x) for x in l["free"]["model"] + l["free"]["use"] + [l["warm"]["en"], l["free"]["en"]]]
        for k in l["teach"]:
            if len(k["drills"]) != 3: e(t, "drills", k["p"])
            AR += [(t, x) for x in k["ex"]]; EN.append((t, k["p"]))
            for x in k["drills"]:
                AR.append((t, x["ar"])); EN.append((t, x["en"]))
                if x["en"].lower() in seen: e(t, "repeated drill", x["en"], seen[x["en"].lower()])
                seen[x["en"].lower()] = t
        T = l["talk"]["lines"]
        if T[0][0] != "T" or not 8 <= len(T) <= 13: e(t, "talk lines", len(T))
        if l["talk"]["sex"] not in ("f", "m"): e(t, "sex")
        for x in T:
            if x[0] == "Y": AR.append((t, x[1])); EN.append((t, x[2]))
            else: EN.append((t, x[1]))
    for t, x in AR:
        if re.search(r"[A-Za-z0-9\u0660-\u0669]", x): e(t, "latin or digit in Arabic:", x)
        if len(x.split()) > 24: e(t, "long Arabic", len(x.split()), x)
    for t, x in EN:
        if re.search(r"[\u2010-\u2015\u2018-\u201d\u0600-\u06ff0-9()\[\]]", x): e(t, "bad char in English:", x)
    print(f, "words ar", sum(len(x.split()) for _, x in AR), "en", sum(len(x.split()) for _, x in EN))
print("errors", bad); sys.exit(bad > 0)
