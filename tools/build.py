"""Builds the site into dist/. Usage: python3 tools/build.py [--audio DIR]"""
import json, hashlib, base64, pathlib, shutil, sys, re, datetime
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from clips import build, ROOT
A = pathlib.Path(sys.argv[sys.argv.index("--audio") + 1]) if "--audio" in sys.argv else ROOT / "audio"
D = ROOT / "dist"
if D.exists(): shutil.rmtree(D)
(D / "audio").mkdir(parents=True)
data, clips = build()
clips = [c for c in clips if not c["voice"].startswith("teacher") or c["id"] in json.loads((A / "index.json").read_text())]
idx = {k: v for k, v in json.loads((A / "index.json").read_text()).items() if v[2]}
man = json.loads((A / "manifest.json").read_text())
stale = [c["id"] for c in clips if man.get(c["id"]) != c["hash"]]
if stale:
    print("WARNING", len(stale), "clips have no matching recording:", stale[:6])
    for i in stale: idx.pop(i, None)
data["idx"] = {c["id"]: idx[c["id"]] for c in clips if c["id"] in idx and "@" not in c["id"]}
# the other voices: only the length of each clip in frames, in the same order as the default voice of that pack
alt, base = {}, {}
for c in clips:
    if c["id"] in idx: (alt if "@" in c["id"] else base).setdefault(c["pack"], []).append((c["id"].split("@")[0], idx[c["id"]]))
data["alt"] = {}
for p, l in alt.items():
    b, k = p.rsplit(".", 1); d = base.get(b + (".tf" if k[0] == "t" else ".am"), [])
    if [x[0] for x in l] != [x[0] for x in d]: print("WARNING voice", k, "is not complete in", b); continue
    o = 0
    for _, v in l: assert v[1] == o and v[2] % 144 == 0; o += v[2]
    data["alt"].setdefault(k, {})[b] = [v[2] // 144 for _, v in l]
data["txt"] = {k: v for k, v in data["txt"].items() if k not in data["idx"]}
data["audio"] = {}
for p in sorted({v[0] for v in data["idx"].values()} | {f"{b}.{k}" for k, m in data["alt"].items() for b in m}):
    b = (A / f"{p}.bin").read_bytes(); shutil.copy(A / f"{p}.bin", D / "audio")
    data["audio"][p] = dict(v=hashlib.sha1(b).hexdigest()[:10], n=len(b))
data["sil"] = base64.b64encode((A / "silence.bin").read_bytes()).decode()
R = lambda n: (ROOT / "src" / n).read_text("utf-8")
js = R("engine.js") + "\n" + R("voice.js") + "\n" + R("app.js"); css = R("style.css"); tpl = R("template.html")
h = hashlib.sha1((json.dumps(data, sort_keys=True) + js + css + tpl).encode()).hexdigest()[:7]
data["v"] = datetime.date.today().isoformat() + "-" + h
dj = "window.DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";"
sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
csp = f"default-src 'none'; script-src {sha(dj)} {sha(js)}; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; media-src 'self' blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'"
html = tpl.replace("<!--CSP-->", f'<meta http-equiv="Content-Security-Policy" content="{csp}">').replace("/*CSS*/", css).replace("/*DATA*/", dj).replace("/*JS*/", js)
(D / "index.html").write_text(html, "utf-8")
(D / "version.json").write_text(json.dumps({"v": data["v"]}))
(D / ".nojekyll").write_text("")
shutil.copytree(ROOT / "fonts", D / "fonts")
for i in (ROOT / "icons").glob("*.png"): shutil.copy(i, D)
(D / "manifest.webmanifest").write_text(json.dumps(dict(name="Say Again", short_name="Say Again", description="Spoken English for work", start_url="./", scope="./", display="standalone",
    background_color="#E7EAEC", theme_color="#E7EAEC", icons=[dict(src=f"icon-{s}.png", sizes=f"{s}x{s}", type="image/png", purpose="any maskable") for s in (192, 512)])))
(D / "sw.js").write_text("""const C='sa-shell-%s',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','fonts/fira-Regular.woff','fonts/fira-SemiBold.woff','fonts/fira-ExtraBold.woff'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('sa-shell-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/audio/')||u.pathname.endsWith('version.json'))return;
 if(e.request.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(C);
   try{const r=await Promise.race([fetch(e.request,{cache:'no-cache'}),new Promise((_,n)=>setTimeout(()=>n(0),4000))]);if(r.ok){c.put('index.html',r.clone());return r}}catch(x){}
   return (await c.match('index.html'))||fetch(e.request)})());return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
""" % data["v"])
print("built", data["v"], "html", len(html) // 1024, "KB, audio", round(sum(a["n"] for a in data["audio"].values()) / 1e6, 1), "MB, clips", len(data["idx"]))
