const C='sa-shell-2026-12-29-bf70870',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','fonts/fira-Regular.woff','fonts/fira-SemiBold.woff','fonts/fira-ExtraBold.woff'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('sa-shell-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/audio/')||u.pathname.endsWith('version.json'))return;
 if(e.request.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(C);
   try{const r=await Promise.race([fetch(e.request,{cache:'no-cache'}),new Promise((_,n)=>setTimeout(()=>n(0),4000))]);if(r.ok){c.put('index.html',r.clone());return r}}catch(x){}
   return (await c.match('index.html'))||fetch(e.request)})());return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
