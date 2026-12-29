(()=>{
'use strict';
const $=s=>document.querySelector(s),h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app'),nav=$('#nav'),drv=$('#drive');
const I=(p,f)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${f?'currentColor':'none'}" stroke="${f?'none':'currentColor'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ico={play:I('<path d="M7 4.5v15l12.5-7.5z"/>',1),pause:I('<path d="M6 4.5h4.4v15H6zM13.6 4.5H18v15h-4.4z"/>',1),again:I('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.5V8h4.5"/>'),next:I('<path d="M5 5v14l9.5-7z" fill="currentColor"/><path d="M18.5 5v14"/>'),
mic:I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),back:I('<path d="M14.5 5 8 12l6.5 7"/>'),stop:I('<path d="M6 6h12v12H6z"/>',1),
road:I('<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>'),talk:I('<path d="M4 5h16v11H11l-5 4v-4H4z"/>'),game:I('<path d="M13 3 5 13.5h6L10 21l9-11h-6.5z"/>'),book:I('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>'),chart:I('<path d="M5 20v-7M12 20V5M19 20v-10"/>'),go:I('<path d="m9.5 5 6.5 7-6.5 7"/>'),ear:I('<path d="M7 9a5 5 0 0 1 10 0c0 4-4 4.5-4 8a3 3 0 0 1-5.5 1.6M10 9.5a2 2 0 0 1 4 0"/>')};

/* ---------- state ---------- */
const DEF={v:1,items:{},own:[],days:{},check:[],dlg:0,seen:false,
 set:{min:20,mode:'mixed',gap:'normal',rate:1,call:true,focus:['clarify','meetings','opinions','updates','problems'],ar:true,wake:false}};
let demo=false,S=load();
function sound(o){const O=x=>x&&typeof x==='object'&&!Array.isArray(x),N=x=>typeof x==='number'&&isFinite(x);
  return O(o)&&o.v===1&&O(o.items)&&Object.values(o.items).every(m=>O(m)&&N(m.l)&&m.l>=0&&m.l<=7&&N(m.due))&&Array.isArray(o.own)&&o.own.every(x=>O(x)&&typeof x.p==='string'&&/^own-[a-z0-9]+$/.test(x.id))
    &&O(o.days)&&Object.values(o.days).every(O)&&(o.check===undefined||Array.isArray(o.check))&&(o.set===undefined||(O(o.set)&&(o.set.focus===undefined||(Array.isArray(o.set.focus)&&o.set.focus.length>0))))}
function load(){let s;try{s=JSON.parse(localStorage.getItem('sa1')||'null')}catch(e){}if(s&&!sound(s))s=null;
  s=Object.assign(JSON.parse(JSON.stringify(DEF)),s||{});s.set=Object.assign({},DEF.set,s.set);return s}
function save(){if(demo)return;try{localStorage.setItem('sa1',JSON.stringify(S))}catch(e){toast('Your progress could not be saved. Free some space on the phone.')}}
const day=()=>S.days[E.dayKey()]||(S.days[E.dayKey()]={min:0,say:0,rev:0,fresh:0});
const bank=[],byId={};
DATA.packs.forEach(p=>p.items.forEach(i=>{i.pack=p.id;bank.push(i);byId[i.id]=i}));
const ownItems=()=>S.own.map(o=>Object.assign({c:[o.s||o.p],n:'',pack:'own',own:true},o,{s:o.s||o.p,cue:o.cue||o.ar||'Say your phrase.'}));
const item=id=>byId[id]||ownItems().find(o=>o.id===id);
const mem=id=>S.items[id];
const pool=()=>bank.filter(i=>S.set.focus.includes(i.pack));
const fresh=n=>ownItems().concat(pool()).filter(i=>!mem(i.id)||!mem(i.id).l).slice(0,n);
const due=()=>Object.keys(S.items).filter(id=>item(id)&&E.isDue(S.items[id])).sort((a,b)=>S.items[a].due-S.items[b].due||S.items[a].l-S.items[b].l).map(item);
const learned=()=>Object.keys(S.items).filter(id=>item(id)&&S.items[id].l>0).map(item);
function mark(id,g){const was=mem(id);S.items[id]=E.grade(was,g);const d=day();d.rev++;if(!was||!was.l)d.fresh++;S.check=S.check.filter(x=>x!==id);save()}

let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),4200)}

/* ---------- audio store ---------- */
const packs={},AC='sa-audio';
const url=p=>`audio/${p}.bin?v=${DATA.audio[p].v}`;
async function getPack(p){
  if(packs[p])return packs[p];
  if(!DATA.audio[p])throw Error('no audio');
  const u=url(p);let c=null,r=null;
  try{c=await caches.open(AC);r=await c.match(u)}catch(e){}
  if(!r){r=await fetch(u);if(!r.ok)throw Error('audio '+r.status);
    if(c)try{const ks=await c.keys();await Promise.all(ks.filter(k=>new URL(k.url).pathname.endsWith('/'+p+'.bin')).map(k=>c.delete(k)));await c.put(u,r.clone())}catch(e){}}
  return packs[p]=new Uint8Array(await r.arrayBuffer());
}
const hasClip=id=>!!DATA.idx[id];
const clipSec=id=>hasClip(id)?DATA.idx[id][2]/E.BPS:Math.max(1,(textOf(id)||'').split(/\s+/).length*.42+.4);
const clipBytes=id=>{const [p,o,l]=DATA.idx[id];return packs[p].subarray(o,o+l)};
function textOf(id){ // text of a clip, for the device voice
  if(id.startsWith('coach.'))return DATA.coach[id.slice(6)];
  const k=id.lastIndexOf('.'),i=item(id.slice(0,k)),f=id.slice(k+1);if(!i)return '';
  return f==='p'||f==='w'?i.p:f==='q'?i.cue:f==='s'?i.s:i.c[+f.slice(1)]||'';
}
const player=new Audio();player.preload='auto';player.setAttribute('playsinline','');
let purl=null,clipDone=null;
function setSrc(parts){if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(new Blob(parts,{type:'audio/mpeg'}));player.src=purl}
function endClip(ok){const f=clipDone;clipDone=null;if(f)f(ok)}
player.addEventListener('ended',()=>{if(D)D.ended();else endClip(true)});
player.addEventListener('error',()=>{if(!D)endClip(false)});
let voice=null;
const pickVoice=()=>{try{const v=speechSynthesis.getVoices().filter(x=>/^en/i.test(x.lang));voice=v.find(x=>/Samantha|Ava|Daniel|Google US/i.test(x.name))||v[0]||null}catch(e){}};
if('speechSynthesis' in window){pickVoice();try{speechSynthesis.addEventListener('voiceschanged',pickVoice)}catch(e){}}
function speak(text,rate=1){return new Promise(res=>{if(!('speechSynthesis' in window))return res(false);
  let done=false;const fin=v=>{if(!done){done=true;clearTimeout(tm);res(v)}},tm=setTimeout(()=>fin(false),3000+text.length*130/rate);
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text),arb=/[\u0600-\u06FF]/.test(text);u.lang=arb?'ar-SA':'en-US';const v=arb?speechSynthesis.getVoices().find(x=>/^ar/i.test(x.lang)):voice;if(v)u.voice=v;u.rate=rate*.95;u.onend=()=>fin(true);u.onerror=()=>fin(false);speechSynthesis.speak(u)}catch(e){fin(false)}})}
// iPhone: the player must first be started inside a tap, before any download
document.addEventListener('click',()=>{if(!D&&player.paused){setSrc([silent(4)]);player.play().catch(()=>{})}},{capture:true,once:true});
let playSeq=0;
async function play(id,rate=1){ // plays one clip, resolves when finished
  if(D)return false;const q=++playSeq;endClip(false);
  if(!hasClip(id))return speak(textOf(id),/\.w$/.test(id)?.7:rate);
  try{await getPack(DATA.idx[id][0])}catch(e){toast('This voice is not on your phone yet. Connect to the internet and try again.');return false}
  if(q!==playSeq||D)return false;
  return new Promise(res=>{clipDone=res;setSrc([clipBytes(id)]);player.playbackRate=player.defaultPlaybackRate=rate;player.play().catch(()=>endClip(false))});
}
function hush(){playSeq++;endClip(false);if(!D)player.pause();try{speechSynthesis.cancel()}catch(e){}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- drive session ---------- */
let D=null,lock=null;
async function wake(on){try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock){await lock.release();lock=null}}catch(e){}}
function driveItems(){
  const st=S.set,n=st.min,rev=due();
  if(st.mode==='own'){const o=ownItems();return {review:o.filter(i=>mem(i.id)&&mem(i.id).l),fresh:o.filter(i=>!mem(i.id)||!mem(i.id).l)}}
  if(st.mode==='shadow'){const l=E.shuffle(learned().filter(i=>!i.own));return {review:l,fresh:pool().filter(i=>!l.includes(i)).concat(bank.filter(i=>!S.set.focus.includes(i.pack)))}}
  const f2=pool().filter(i=>!mem(i.id)||!mem(i.id).l).slice(0,E.NEWCAP(n));
  let r=rev.filter(i=>!i.own);
  if(!f2.length&&r.length<8)r=r.concat(E.shuffle(learned().filter(i=>!i.own&&!r.includes(i))).slice(0,30));
  return {review:r,fresh:f2};
}
function buildPlan(){
  const st=S.set,x=driveItems(),k=S.dlg%DATA.dialogues.length,dl=DATA.dialogues.slice(k).concat(DATA.dialogues.slice(0,k));
  return E.plan({mode:st.mode==='own'?'recall':st.mode,min:st.min,review:x.review,fresh:x.fresh,dialogues:dl,call:st.call,gap:st.gap},clipSec);
}
function summary(pl){const c={new:new Set,recall:new Set,shadow:new Set,talk:new Set};pl.units.forEach(u=>{if(c[u.kind])c[u.kind].add(u.item||u.label)});
  const nw=c.new.size,rv=[...c.recall].filter(i=>!c.new.has(i)).length;return {nw,rv,sh:c.shadow.size,tk:c.talk.size,turns:pl.steps.filter(s=>s.turn).length,min:Math.round(pl.dur/60)}}
async function startDrive(pl,opt={}){
  if(D)return;hush();
  const st=S.set,live=pl.steps.some(s=>s.k==='clip'&&!hasClip(s.id));
  if(!pl.units.some(u=>u.kind!=='coach')){toast(st.mode==='own'?'Add your own phrases first, in Words.':'Nothing to play yet. Choose more topics in Words.');return}
  D={pl,live,on:false,t:0,i:-1,asked:new Set,heard:{},said:new Set,ended(){if(D&&D.P)finish(true)},opt,tick:0,wall:0};
  const me=D;
  // iPhone only allows sound that starts inside the tap, so unlock the player now with a moment of silence
  player.loop=true;setSrc([silent(20)]);player.play().catch(()=>{});
  if(live)try{speechSynthesis.speak(new SpeechSynthesisUtterance(' '))}catch(e){}
  drv.hidden=false;app.inert=nav.inert=true;document.body.style.overflow='hidden';drawDrive('Loading the voices');
  try{const need=[...new Set(pl.steps.filter(s=>s.k==='clip'&&hasClip(s.id)).map(s=>DATA.idx[s.id][0]))];
    for(const p of need)await getPack(p)}
  catch(e){if(D===me){D=null;quiet();closeDrive();toast('Some voices are not on your phone yet. Connect to the internet once, then try again.')}return}
  if(D!==me)return;
  quiet();
  if(live){D.line=pl.steps;D.dur=pl.dur;D.P=livePlayer(D)}
  else{const s=E.stitch(pl.steps,clipBytes,SIL,st.rate);D.line=s.line;D.dur=s.dur;setSrc(s.parts);D.P=filePlayer(st.rate)}
  if(st.wake||live)wake(true);
  session();D.P.play();loop();
}
const quiet=()=>{player.pause();player.loop=false};
const SIL=Uint8Array.from(atob(DATA.sil),c=>c.charCodeAt(0));
const silent=n=>{const b=new Uint8Array(n*E.FRAME);for(let i=0;i<n;i++)b.set(SIL,i*E.FRAME);return b};
function filePlayer(rate){
  return {play(){player.playbackRate=player.defaultPlaybackRate=rate;const p=player.play();if(p)p.catch(()=>{if(D){D.on=false;paint()}})},pause(){player.pause()},
    time:()=>player.currentTime,seek(t){player.currentTime=t},playing:()=>!player.paused,stop(){player.pause()},rate};
}
function livePlayer(d){ // for the user's own phrases: device voice, screen must stay on
  let k=0,run=0,on=false,base=0,started=0;
  const go=async()=>{const r=++run;on=true;
    while(on&&r===run&&k<d.line.length){const s=d.line[k];base=s.t0;started=Date.now();
      if(s.k==='gap')await wait(s.d*1000);
      else if(hasClip(s.id))await new Promise(res=>{const f=()=>{player.removeEventListener('pause',f);res()};d.ended=f;player.addEventListener('pause',f);setSrc([clipBytes(s.id)]);player.play().catch(f)});
      else await speak(textOf(s.id),/\.w$/.test(s.id)?.7:1);
      if(on&&r===run)k++}
    if(on&&r===run){on=false;finish(true)}};
  const halt=()=>{on=false;run++;player.pause();try{speechSynthesis.cancel()}catch(e){}};
  return {play:go,pause:halt,stop:halt,playing:()=>on,rate:1,time:()=>Math.min((d.line[k]||d.line[d.line.length-1]).t1-.01,base+(on?(Date.now()-started)/1000:0)),
    seek(t){const w=on;halt();k=E.at(d.line,t);base=d.line[k].t0;started=Date.now();if(w)go()}};
}
const cmd={
  toggle(){if(!D||!D.P)return;D.P.playing()?D.P.pause():D.P.play();setTimeout(paint,60)},
  again(){if(!D||!D.P)return;const t=D.P.time(),s=D.line[E.at(D.line,t)],u=D.pl.units[s.u];if(u.item&&u.kind==='recall')D.asked.add(u.item);D.P.seek(E.againTo(D.line,t));if(!D.P.playing())D.P.play();D.i=-1},
  next(){if(!D||!D.P)return;D.P.seek(E.nextTo(D.line,D.P.time()));if(!D.P.playing())D.P.play();D.i=-1}
};
function session(){
  if(!('mediaSession' in navigator))return;const M=navigator.mediaSession,set=(a,f)=>{try{M.setActionHandler(a,f)}catch(e){}};
  set('play',()=>{if(D&&D.P&&!D.P.playing())cmd.toggle()});set('pause',()=>{if(D&&D.P&&D.P.playing())cmd.toggle()});
  set('previoustrack',cmd.again);set('nexttrack',cmd.next);['seekbackward','seekforward','seekto'].forEach(a=>set(a,null));
}
function meta(s){if(!('mediaSession' in navigator)||!window.MediaMetadata)return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:s.turn?'Your turn':(s.show?s.show.big:'Say Again'),artist:D.pl.units[s.u].label,album:'Say Again',artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]})}catch(e){}}
player.addEventListener('timeupdate',()=>{if(D&&D.P&&!D.live)follow()});
player.addEventListener('play',()=>{if(D)paint()});player.addEventListener('pause',()=>{if(D)paint()});
function follow(){ // runs with the screen locked too, because it hangs on timeupdate
  const t=D.P.time(),i=E.at(D.line,t),now=Date.now();
  if(D.P.playing()){if(D.wall){const w=Math.min(5,(now-D.wall)/1000);day().min+=w/60;D.tick+=w;if(D.tick>15){D.tick=0;save()}}D.wall=now}else D.wall=0;
  if(i===D.i)return;
  // a seek sets D.i to -1, so everything between the last index and this one was really heard, even when a locked phone reports time rarely
  if(D.i>=0&&i>D.i){
    for(let k=D.i;k<i;k++)if(D.line[k].turn&&!D.said.has(k)){D.said.add(k);day().say++}
    for(let u=D.line[D.i].u;u<D.line[i].u;u++){const it=D.pl.units[u].item;if(it)D.heard[it]=(D.heard[it]||0)+1}
  }
  D.i=i;const s=D.line[i];
  meta(s);paint();
}
function drawDrive(msg){
  drv.innerHTML=`<div class="in"><div class="top"><button data-a="dstop">End</button><span id="dleft"></span></div>
  <div class="sign" id="dsign"><div><p class="state" id="dstate">${h(msg||'')}</p><p class="big" id="dbig"></p><p class="ar" id="dar" dir="rtl" lang="ar"></p></div></div>
  <canvas id="lane" aria-hidden="true"></canvas>
  <div class="ctl"><button data-a="dagain">${ico.again}Say again</button><button class="pp" data-a="dtoggle" id="dpp">${ico.pause}Pause</button><button data-a="dnext">${ico.next}Skip</button></div></div>`;
}
let lastPP=null;
function paint(){
  if(!D||!D.P)return;const s=D.line[Math.max(0,D.i)],on=D.P.playing();
  const st=$('#dstate');if(!st)return;
  $('#dsign').classList.toggle('go',!!s.turn);
  st.textContent=!on?'Paused':s.turn?'Your turn, say it':s.show&&s.show.with?'Say it together with the voice':s.show&&s.show.who?s.show.who:s.show&&s.show.cue?'How do you say this?':'Listen';
  const b=$('#dbig');if(s.show){b.textContent=s.show.big;b.classList.toggle('long',s.show.big.length>42);$('#dar').textContent=S.set.ar&&s.show.ar?s.show.ar:''}
  if(lastPP!==on||!$('#dpp').dataset.k){lastPP=on;$('#dpp').dataset.k=1;$('#dpp').innerHTML=on?ico.pause+'Pause':ico.play+'Play'}
  $('#dleft').textContent=Math.max(1,Math.ceil((D.dur-D.P.time())/D.P.rate/60))+' min left';
}
function loop(){
  if(!D)return;if(D.live)follow();
  const c=$('#lane');if(c&&document.visibilityState==='visible'){
    const W=c.clientWidth,H=c.clientHeight,r=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(W*r)){c.width=Math.round(W*r);c.height=Math.round(H*r)}
    const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,W,H);
    const t=D.P.time(),px=W/12,x0=W*.28,y=H/2;
    for(let i=E.at(D.line,Math.max(0,t-4));i<D.line.length;i++){const s=D.line[i],a=x0+(s.t0-t)*px,b=x0+(s.t1-t)*px;if(a>W)break;
      if(s.k==='clip'){g.fillStyle='#fff';g.fillRect(a,y-5,Math.max(2,b-a-3),10)}
      else if(s.turn){g.strokeStyle='#4FD08F';g.lineWidth=3;g.strokeRect(a+2,y-11,Math.max(2,b-a-7),22)}}
    g.fillStyle='#F5C400';g.fillRect(x0-2,0,4,H);
  }
  D.raf=setTimeout(()=>requestAnimationFrame(loop),matchMedia('(prefers-reduced-motion:reduce)').matches?250:16);
}
function closeDrive(){drv.hidden=true;app.inert=nav.inert=false;drv.innerHTML='';document.body.style.overflow='';wake(false);
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=null;['play','pause','previoustrack','nexttrack'].forEach(a=>navigator.mediaSession.setActionHandler(a,null))}catch(e){}}}
function finish(done){
  if(!D)return;const d=D;if(d.P){const u=d.line[Math.max(0,d.i)];if(done&&u){const it=d.pl.units[u.u].item;if(it)d.heard[it]=(d.heard[it]||0)+1}}
  D=null;clearTimeout(d.raf);quiet();if(d.P)d.P.stop();closeDrive();
  const ids=Object.keys(d.heard);ids.forEach(id=>{const f=!mem(id)||!mem(id).l;if(f)day().fresh++;S.items[id]=E.driveMark(mem(id),d.asked.has(id));if(!S.check.includes(id))S.check.push(id)});
  S.check=S.check.slice(-40);if(d.pl.units.some(u=>u.kind==='talk')&&done)S.dlg++;
  save();
  if(d.opt.back)go(...d.opt.back);else go('after',{n:ids.length,said:d.said.size});
}

/* ---------- microphone ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let srBad=!SR,srUsed=0;
/* iPhone bug (WebKit 321436): recognition can hang with no result and no error. A short spoken "Go" right before
   start() and never calling stop() early works around it; the watchdog switches to Record and compare. */
async function listen(maxMs){
  if(srBad)return {fail:SR?'stuck':'none'};
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios||srUsed)await speak('Go',1.1);
  srUsed++;
  return new Promise(res=>{
    let fin=false,last='',r;const end=v=>{if(!fin){fin=true;clearTimeout(w);clearTimeout(w2);res(v)}};
    const w=setTimeout(()=>{if(last)end({text:last,alts:[last]});else{srBad=true;end({fail:'stuck'})}},maxMs+6000),
      w2=setTimeout(()=>{if(last)end({text:last,alts:[last]})},maxMs+1500);
    try{r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=false;r.maxAlternatives=4;
      r.onresult=e=>{let t='',f=false,a=[];for(const x of e.results){t+=x[0].transcript+' ';if(x.isFinal){f=true;for(let i=0;i<x.length;i++)a.push(x[i].transcript)}}
        last=t.trim();const live=$('#heard');if(live)live.textContent=last;if(f)end({text:last,alts:e.results.length===1?a:[last]})};
      r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){srBad=true;end({fail:'denied'})}else if(e.error==='no-speech')end({fail:'quiet'});else if(e.error!=='aborted')end(last?{text:last,alts:[last]}:{fail:'quiet'})};
      r.onend=()=>end(last?{text:last,alts:[last]}:{fail:'quiet'});
      r.start();
    }catch(e){srBad=true;end({fail:'stuck'})}
  });
}
let rec=null,recBusy=false;
async function recStart(){
  if(rec||recBusy)return false;
  if(!navigator.mediaDevices||!window.MediaRecorder){toast('This browser cannot record. Open the app in Safari or Chrome.');return false}
  recBusy=true;try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const m=new MediaRecorder(st),b=[];m.ondataavailable=e=>{if(e.data.size)b.push(e.data)};
    const done=new Promise(r=>m.onstop=()=>{st.getTracks().forEach(t=>t.stop());r(new Blob(b,{type:m.mimeType}))});m.start();rec={m,done};return true}
  catch(e){toast('The microphone is blocked. Allow it in your browser settings for this page.');return false}finally{recBusy=false}
}
async function recStop(){if(!rec)return null;const r=rec;rec=null;if(r.m.state!=='inactive')r.m.stop();return r.done}
let mine=null;
async function playMine(){if(!mine)return;hush();const q=playSeq;return new Promise(res=>{clipDone=res;if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(mine);player.src=purl;player.playbackRate=1;player.play().catch(()=>endClip(false))})}

/* ---------- views ---------- */
let view='today',arg=null,leave=null;
const onLeave=f=>{const o=leave;leave=f;if(o)o()};
const TABS=[['today','Today',ico.road],['speak','Speak',ico.mic],['games','Games',ico.game],['library','Words',ico.book],['progress','Progress',ico.chart]];
const PARENT={after:'today',check:'today',settings:'progress',help:'today',drill:'speak',dialogue:'speak',talk:'speak',ai:'speak',sprint:'games',gap:'games',builder:'games',ear:'games',pack:'library',own:'library',item:'library'};
function go(v,a=null,push=true){
  if(leave){const f=leave;leave=null;f()}
  hush();if(rec)recStop();view=v;arg=a;draw();scrollTo(0,0);
  if(push)try{history.pushState({v,a},'')}catch(e){}
}
addEventListener('popstate',e=>{if(D){finish(false);return}const s=e.state;go(s?s.v:'today',s?s.a:null,false)});
const lane=l=>`<span class="lane" role="img" aria-label="Memory level ${l||0} of 7">${[1,2,3,4,5,6,7].map(i=>`<i class="${i<=(l||0)?'on':''}"></i>`).join('')}</span>`;
const back=(t,v,a)=>`<button class="back" data-a="go" data-v="${v}" data-x="${h(a||'')}">${ico.back}${h(t)}</button>`;
const link=(t,s,a,icon)=>`<button class="item" ${a}>${icon||''}<span class="t"><b>${h(t)}</b><span>${h(s)}</span></span>${ico.go}</button>`;
const ar=t=>S.set.ar&&t?`<p class="ar" lang="ar">${h(t)}</p>`:'';
const pick=(k,o,v)=>`<div class="pick" role="group">${o.map(([x,t])=>`<button data-a="set" data-k="${k}" data-v="${x}" aria-pressed="${String(v)===String(x)}">${h(t)}</button>`).join('')}</div>`;
function draw(){
  nav.innerHTML=TABS.map(([v,t,i])=>`<button data-a="go" data-v="${v}" ${v===(PARENT[view]||view)?'aria-current="page"':''}>${i}${t}</button>`).join('');
  app.innerHTML=(demo?`<div class="note"><b>You are looking at an example.</b> It shows the app after three weeks of use. Nothing here changes your own progress.<div class="mt"><button class="btn main" data-a="demo">Leave the example</button></div></div>`:'')+V[view](arg);
  if(after[view])after[view](arg);
}
const after={today(){applyUpdate()}};
const MODES=[['mixed','Mixed'],['recall','Recall'],['shadow','Shadow'],['dialogue','Talks'],['own','Mine']];
const MODEINFO={mixed:'New phrases and old ones from memory. Longer drives end with a conversation.',recall:'You hear a situation and say the phrase before the voice does.',shadow:'Repeat whole sentences until you speak together with the voice.',dialogue:'Meetings and calls. First you repeat, then you answer.',own:'Your own words. Uses the phone voice, so the screen stays on.'};
let curPlan=null;
const V={
today(){
  const st=S.set;curPlan=buildPlan();const s=summary(curPlan),ck=S.check.filter(item).length,d=S.days[E.dayKey()]||{min:0,say:0},du=due().length;
  const legs=[];if(s.nw)legs.push(['New phrases',s.nw]);if(s.rv)legs.push(['From memory',s.rv]);if(s.sh)legs.push(['Sentences to shadow',s.sh]);if(s.tk)legs.push(['Conversations',s.tk]);legs.push(['Times you speak',s.turns]);
  return `<h1>${d.min>=1?`${Math.round(d.min)} minutes done today`:'Ready for the road'}</h1>
  <p class="soft">${E.streak(S.days)?`${E.streak(S.days)} ${E.streak(S.days)===1?'day':'days'} in a row.`:'Start a drive, lock the phone, and answer out loud.'}</p>
  <section class="sign"><div>
    <h2 class="big" style="margin:0">Drive, ${s.min} min</h2>
    <ul class="legs">${legs.map(l=>`<li><span>${l[0]}</span><b>${l[1]}</b></li>`).join('')}</ul>
    <div class="mt">${pick('min',[[10,'10'],[20,'20'],[30,'30'],[45,'45']],st.min)}</div>
    <div class="mt">${pick('mode',MODES,st.mode)}</div>
    <p class="small">${MODEINFO[st.mode]}</p>
    <button class="btn paint wide mt" data-a="drive">${ico.play}Start driving</button></div></section>
  ${S.seen?'':`<div class="note"><b>In the car</b><p class="mt">Press start before you move, then lock the phone. The sound keeps going.</p><p>The <b>previous</b> button on your steering wheel or headphones means say again. <b>Next</b> means skip. <b>Pause</b> stops the voice.</p><p class="ar" lang="ar">دوس ابدأ قبل ما تتحرك واقفل الشاشة. زرار «السابق» في الدركسيون يعني قول تاني، و«التالي» يعني عدّي.</p><button class="btn" data-a="seen">Got it</button></div>`}
  <h2>When you are parked</h2><div class="list">
  ${ck?link(`Check the ${ck} from your last drive`,'Two minutes. This is what makes them stay.','data-a="go" data-v="check" data-x="drive"',ico.again):''}
  ${link(du?`Review ${du} due today`:'Nothing due for review',du?'Recall it, then see the answer.':'Practice any phrase you already started.','data-a="go" data-v="check" data-x="due"',ico.book)}
  ${link('Say it and get checked','The phone listens and shows the words you missed.','data-a="go" data-v="drill"',ico.mic)}
  ${link('Play a quick game','One minute, against the clock.','data-a="go" data-v="games"',ico.game)}
  ${link('How it works','The method, the car buttons, the microphone.','data-a="go" data-v="help"',ico.ear)}</div>`},
after(x){return `<h1>${x&&x.said?`You spoke ${x.said} times`:'Drive ended'}</h1><p class="soft">${x&&x.n?`${x.n} phrases heard. Can you still say them without help?`:'Too short to count any phrase. Start again whenever you like.'}</p>
  <div class="row mt">${S.check.length?`<button class="btn yes" data-a="go" data-v="check" data-x="drive">Check them now</button>`:''}<button class="btn" data-a="go" data-v="today">Later</button></div>
  <div class="note mt">Still driving? Leave this for later. It waits for you on the Today page.</div>`},
check(k){return `${back('Today','today')}<div id="ck"></div>`},
speak(){return `<h1>Speak</h1><p class="soft">Do these when you are parked or at your desk.</p>
  <div class="list mt">${link('Say it and get checked','Phrase by phrase, with the words you missed in red.','data-a="go" data-v="drill"',ico.mic)}
  ${link('One minute talk','Answer a question out loud, twice, then hear a model answer.','data-a="go" data-v="talk"',ico.talk)}
  ${link('Free conversation with an AI','Takes your own phrases into Claude or ChatGPT voice.','data-a="go" data-v="ai"',ico.ear)}</div>
  <h2>Conversations from work</h2><div class="list">${DATA.dialogues.map(d=>link(d.title,`${d.lines.length} lines`,`data-a="go" data-v="dialogue" data-x="${d.id}"`)).join('')}</div>`},
drill(){return `${back('Speak','speak')}<div id="dr"></div>`},
dialogue(id){const d=DATA.dialogues.find(x=>x.id===id);return `${back('Speak','speak')}<h1>${h(d.title)}</h1>${ar(d.ar)}
  <div class="row mt"><button class="btn main" data-a="role">${ico.mic}Play your part</button><button class="btn" data-a="dlgdrive">${ico.road}Repeat it hands-free</button></div>
  <div id="role"></div><div id="conv"><h2>The conversation</h2><p class="soft small">Tap a line to hear it.</p><div class="list" id="lines">${d.lines.map((l,i)=>`<button class="say ${l[0]===d.you?'me':''}" data-a="line" data-i="${i}"><em>${l[0]===d.you?'You':'Them'}</em><span>${h(l[1])}</span></button>`).join('')}</div>
  <div class="row mt"><button class="btn" data-a="allLines">${ico.play}Play all</button><button class="btn" data-a="allCall">${ico.play}Play as a bad call</button></div></div>`},
talk(){return `${back('Speak','speak')}<div id="tk"></div>`},
ai(){return `${back('Speak','speak')}<h1>Free conversation with an AI</h1><p>This app cannot hold an open conversation by itself, because that needs a paid AI service behind it. The voice mode in Claude or ChatGPT does it well. Copy this text, paste it there, then start voice mode.</p>
  <label class="field">Text to copy<textarea id="prompt" rows="12" readonly>${h(aiPrompt())}</textarea></label><button class="btn main wide" data-a="copy">Copy the text</button><p class="soft small mt">It includes the phrases you are learning now, so the AI pushes you to use them.</p>`},
games(){return `<h1>Games</h1><p class="soft">Short rounds. A wrong answer brings the phrase back tomorrow.</p><div class="list mt">
  ${link('Sprint','60 seconds. Read the situation, tap the phrase.','data-a="go" data-v="sprint"',ico.game)}
  ${link('Missing phrase','Hear the sentence with a hole in it, then fill it.','data-a="go" data-v="gap"',ico.book)}
  ${link('Build what you hear','Listen, then put the words in order.','data-a="go" data-v="builder"',ico.ear)}
  ${link('Sharp ear','Pill or bill? The sounds Arabic speakers mix up.','data-a="go" data-v="ear"',ico.ear)}</div>
  ${S.best?`<p class="soft mt">Best sprint: ${S.best}</p>`:''}`},
sprint(){return `${back('Games','games')}<div id="gm"></div>`},gap(){return `${back('Games','games')}<div id="gm"></div>`},builder(){return `${back('Games','games')}<div id="gm"></div>`},ear(){return `${back('Games','games')}<div id="gm"></div>`},
library(){const o=ownItems();return `<h1>Words</h1><p class="soft">Whole phrases, because that is how you need them when you speak. Topics marked in use feed your drives.</p>
  <label class="field">Search<input id="q" type="search" placeholder="late, budget, اجتماع" autocomplete="off"></label><div id="found"></div>
  <div class="row"><button class="btn main" data-a="go" data-v="own">Add a phrase you heard</button></div>
  <h2>Topics</h2><div class="list">${(o.length?[{id:'own',title:'My phrases',ar:'جملي',items:o}]:[]).concat(DATA.packs).map(p=>{const n=p.items.filter(i=>mem(i.id)&&mem(i.id).l).length,s=p.items.filter(i=>mem(i.id)&&mem(i.id).l>=4).length;
    return link(p.title,`${p.id==='own'||S.set.focus.includes(p.id)?'In use. ':''}${n} of ${p.items.length} started, ${s} strong`,`data-a="go" data-v="pack" data-x="${p.id}"`)}).join('')}</div>`},
pack(id){const p=id==='own'?{id:'own',title:'My phrases',ar:'جملي',items:ownItems()}:DATA.packs.find(x=>x.id===id),on=S.set.focus.includes(id);
  return `${back('Words','library')}<h1>${h(p.title)}</h1>${ar(p.ar)}${id==='own'?`<div class="row mt"><button class="btn main" data-a="go" data-v="own">Add a phrase</button></div>`:`<div class="row mt"><button class="btn ${on?'':'main'}" data-a="focus" data-x="${id}">${on?'Stop using this topic':'Use this topic in my drives'}</button></div>`}
  <div class="list mt">${p.items.map(row).join('')||'<p class="item">No phrases yet.</p>'}</div>`},
item(id){const i=item(id),m=mem(id)||{l:0};if(!i)return back('Words','library');const nx=m.l?(E.isDue(m)?'Due now':'Next review '+new Date(m.due).toLocaleDateString('en-GB',{day:'numeric',month:'short'})):'Not started';
  return `${back(i.own?'My phrases':DATA.packs.find(p=>p.id===i.pack).title,'pack',i.pack)}<h1>${h(i.p)}</h1>${ar(i.ar)}<p>${lane(m.l)} <span class="soft small">${nx}</span></p>
  <div class="row mt"><button class="btn main" data-a="say" data-x="${h(id)}.p">${ico.play}Listen</button><button class="btn" data-a="say" data-x="${h(id)}.w">Slowly</button></div>
  <h2>In a sentence</h2><p style="font-size:20px">${h(i.s)}</p><button class="btn" data-a="say" data-x="${h(id)}.s">${ico.play}Listen</button>
  <h2>When to use it</h2><p>${h(i.cue)}</p>${i.n?`<div class="note">${h(i.n)}</div>`:''}
  <div class="row mt"><button class="btn" data-a="drillOne" data-x="${h(id)}">${ico.mic}Practice saying it</button>${m.l<6?`<button class="btn" data-a="know" data-x="${h(id)}">I already use this</button>`:''}</div>
  ${i.own?`<div class="mt"><button class="btn" data-a="delOwn" data-x="${h(id)}">Delete this phrase</button></div>`:''}`},
own(){return `${back('Words','library')}<h1>Add a phrase you heard</h1><p class="soft">From a meeting, an email, a film. It joins your reviews tomorrow.</p>
  <form id="ownf"><label class="field">Phrase in English<input name="p" required maxlength="80" autocapitalize="off" placeholder="let's circle back on that"></label>
  <label class="field">Meaning in Arabic<input name="ar" maxlength="120" dir="rtl" placeholder="نرجع للموضوع ده بعدين"></label>
  <label class="field">A sentence with it<input name="s" maxlength="200" placeholder="Let's circle back on that after lunch."></label>
  <label class="field">When do you use it?<input name="cue" maxlength="140" placeholder="You want to return to a topic later."></label><button class="btn main wide">Add phrase</button></form>`},
progress(){
  const L=[0,0,0,0];bank.concat(ownItems()).forEach(i=>{const l=(mem(i.id)||{l:0}).l;L[l===0?0:l<=2?1:l<=4?2:3]++});
  const ds=[];for(let i=6;i>=0;i--){const t=E.addDays(Date.now(),-i),k=E.dayKey(t);ds.push([new Date(t).toLocaleDateString('en-GB',{weekday:'short'}),Math.round((S.days[k]||{min:0}).min)])}
  const mx=Math.max(10,...ds.map(d=>d[1])),tot=Object.values(S.days).reduce((a,d)=>[a[0]+(d.min||0),a[1]+(d.say||0)],[0,0]),wk=ds.reduce((a,d)=>a+d[1],0);
  return `<h1>${wk} minutes this week</h1><p class="soft">${Math.round(tot[0])} minutes in total. You spoke out loud about ${tot[1].toLocaleString('en-US')} times.</p>
  <div class="bars" role="img" aria-label="Minutes per day: ${ds.map(d=>d[0]+' '+d[1]).join(', ')}">${ds.map(d=>`<div><b>${d[1]||''}</b><i style="height:${Math.round(d[1]/mx*90)}px"></i>${d[0]}</div>`).join('')}</div>
  <h2>How well it sticks</h2><div class="list">${[['Not started',L[0],0],['Learning',L[1],2],['Strong',L[2],4],['Yours for good',L[3],7]].map(x=>`<div class="item"><span class="t"><b>${x[0]}</b></span>${lane(x[2])}<span class="count">${x[1]}</span></div>`).join('')}</div>
  <h2>More</h2><div class="list">${link('Settings','Pause length, speed, offline voices, backup.','data-a="go" data-v="settings"')}
  ${demo?'':link('See an example','The app after three weeks of use.','data-a="demo"')}${link('How it works','The method and the car buttons.','data-a="go" data-v="help"')}</div>`},
settings(){const s=S.set,mb=Math.round(Object.values(DATA.audio).reduce((a,x)=>a+x.n,0)/1e6);return `${back('Progress','progress')}<h1>Settings</h1>
  <h2>In the drive</h2><p>Time you get to answer</p>${pick('gap',[['short','Short'],['normal','Normal'],['long','Long']],s.gap)}
  <p class="mt">Speed of the voice</p>${pick('rate',[[.85,'Slower'],[1,'Normal'],[1.15,'Faster'],[1.3,'Fastest']],s.rate)}
  <div class="list mt"><label class="sw"><span>Phone-call sound in conversations<br><span class="soft small">Trains you for bad lines in meetings.</span></span><input type="checkbox" data-c="call" ${s.call?'checked':''}></label>
  <label class="sw"><span>Keep the screen on while driving<br><span class="soft small">Not needed. The sound works with the phone locked.</span></span><input type="checkbox" data-c="wake" ${s.wake?'checked':''}></label>
  <label class="sw"><span>Show Arabic meanings</span><input type="checkbox" data-c="ar" ${s.ar?'checked':''}></label></div>
  <h2>Use it without internet</h2><p id="off" class="soft">Checking what is saved on this phone.</p><button class="btn main wide" data-a="offline">Save all voices on this phone (${mb} MB)</button>
  <h2>Backup</h2><p class="soft">Your progress lives only on this phone.</p><div class="row"><button class="btn" data-a="export">Save a backup file</button><button class="btn" data-a="import">Restore from file</button></div><input type="file" id="imp" accept=".json,application/json" hidden>
  <p class="soft small mt">Version ${h(DATA.v)}. Voices: Kokoro-82M, Apache 2.0. Typeface: Fira Sans, OFL.</p>`},
help(){return `${back('Today','today')}<h1>How it works</h1>
  <h2>The drive</h2><p>A situation plays. You say the phrase in the gap. Then you hear it and say it again. A new phrase returns after a minute or so, then after longer and longer gaps in the same drive, and again on later days. Trying to remember before you hear the answer is what builds recall.</p>
  <p class="ar" lang="ar">بتسمع موقف، تقول الجملة في السكتة، وبعدين تسمعها وترددها. الجملة الجديدة بترجع لك كذا مرة في نفس المشوار وبعدين في أيام تانية.</p>
  <h2>Buttons in the car</h2><p>Previous on the steering wheel, headphones or lock screen: say again. Next: skip. Play and pause work as usual. Asking for a repeat also tells the app that the phrase is hard, so it comes back sooner.</p>
  <h2>After you park</h2><p>The two minute check asks you to say each phrase and grade yourself honestly. That sets the next review day.</p>
  <h2>The microphone</h2><p>Say it and get checked uses the phone's own speech recognition. It needs internet, and on some iPhone versions it freezes because of a known Apple bug. When that happens the app switches to record and compare. Closing and reopening the app usually brings it back.</p>
  <h2>Safety</h2><p>Research on voice systems in cars found that talking with a machine that must understand you takes more attention than listening. So the drive never waits for you to be understood. In heavy traffic, pause it.</p>`}
};
const row=i=>`<button class="item" data-a="go" data-v="item" data-x="${h(i.id)}"><span class="t"><b>${h(i.p)}</b>${S.set.ar&&i.ar?`<span class="ar" lang="ar" style="text-align:left">${h(i.ar)}</span>`:''}</span>${lane((mem(i.id)||{}).l)}</button>`;
function aiPrompt(){const l=learned().filter(i=>mem(i.id).l<=3).slice(-12).concat(fresh(12)).slice(0,12).map(i=>'- '+i.p).join('\n');
  return `You are my English speaking partner. I am a maintenance and automation engineer in a pharmaceutical plant. My English is intermediate: I understand well, but I forget words when I speak.\n\nRun a voice role play about my work: a meeting, a breakdown, an audit or a supplier call. Pick one and start.\nRules:\n- One or two short sentences per turn, then stop and wait for me.\n- Push me to use these phrases, without saying them first:\n${l}\n- If I am stuck, give me the first two words only.\n- After every five turns, tell me my two most important mistakes and make me repeat the correct sentence.\n- Keep going until I say "stop".`}

/* ---------- review and check ---------- */
after.check=k=>{
  let q=k==='drive'?S.check.map(item).filter(Boolean):due();
  const extra=!q.length;if(extra)q=E.shuffle(learned()).slice(0,10);
  const box=$('#ck');let i=0,good=0;const tot=q.length;
  if(!tot){box.innerHTML='<h1>Nothing to review yet</h1><p>Take your first drive, or start with a few phrases now.</p><button class="btn main" data-a="go" data-v="drill">Say it and get checked</button>';return}
  const ask=()=>{
    if(i>=q.length){box.innerHTML=`<h1>${good} of ${tot} from memory</h1><p class="soft">${good===tot?'All of them. They come back later, with more days in between.':'The ones you missed come back soon.'}</p><button class="btn main" data-a="go" data-v="today">Done</button>`;return}
    const x=q[i];box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><h1>${h(x.cue)}</h1>${ar(x.ar)}<p class="soft mt">Say it out loud, then look.</p>
      <div class="row mt"><button class="btn main" data-b="show">Show the phrase</button><button class="btn fix" data-b="cue" aria-label="Hear the situation">${ico.play}</button></div>`;
    box.onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;
      if(a==='cue')play(x.id+'.q');
      if(a==='show'){play(x.id+'.p');box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><p class="soft">${h(x.cue)}</p><section class="sign"><div><p class="big">${h(x.p)}</p>${ar(x.ar)}</div></section><p style="font-size:19px">${h(x.s)}</p>
        <div class="row"><button class="btn" data-b="p">${ico.play}Phrase</button><button class="btn" data-b="s">${ico.play}Sentence</button></div>${x.n?`<div class="note">${h(x.n)}</div>`:''}
        <h2>Did you say it?</h2><div class="row"><button class="btn" data-g="0">No</button><button class="btn" data-g="1">With effort</button><button class="btn yes" data-g="2">Yes</button><button class="btn yes" data-g="3">Easily</button></div>`}
      if(a==='p'||a==='s')play(x.id+'.'+a)};
  };
  box.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=+b.dataset.g,x=q[i];if(!(extra&&g>1))mark(x.id,g);else{day().rev++;save()}if(g>1&&!x._re)good++;if(g===0&&!x._re){q.push(Object.assign({},x,{_re:1}))}i++;ask()});
  ask();
};

/* ---------- say it and get checked ---------- */
after.drill=one=>{
  const box=$('#dr');let q=one&&item(one)?[item(one)]:[...new Set(S.check.map(item).filter(Boolean).concat(due(),fresh(8)))].slice(0,8);
  if(!q.length)q=E.shuffle(learned()).slice(0,8);
  if(!q.length)q=pool().slice(0,8);
  let i=0,full=false,ok=0,auto=false,tries=0,busy=false,tk=0;leave=()=>{tk=-1};const live=n=>n===tk; // every tap takes a new ticket, so older work stops
  const target=()=>full?q[i].s:q[i].p,clip=()=>q[i].id+(full?'.s':'.p');
  const shell=(mid,foot)=>{const x=q[i];box.innerHTML=`<div class="meter"><i style="width:${(i+(full?.5:0))/q.length*100}%"></i></div><p class="soft">${h(x.cue)}</p>${mid}${foot}`};
  function face(){
    if(i>=q.length){box.innerHTML=`<h1>${ok} of ${q.length} clear</h1><p class="soft">${ok===q.length?'Clear every time.':'The others come back tomorrow.'}</p><div class="row"><button class="btn main" data-b="more">Another round</button><button class="btn" data-a="go" data-v="speak">Done</button></div>`;return}
    const x=q[i];shell(`<section class="sign"><div><p class="big">${h(target())}</p>${full?'':ar(x.ar)}</div></section>`,
     `<div class="row"><button class="btn" data-b="hear">${ico.play}Listen</button><button class="btn" data-b="slow">Slowly</button></div>
      <button class="btn yes wide mt" data-b="mic" style="min-height:72px;font-size:20px">${ico.mic}${srBad?'Record yourself':'Say it'}</button><p id="heard" class="soft mt" aria-live="polite"></p>
      ${srBad?`<p class="soft small">${SR?'Speech recognition is not answering on this phone right now, so you record and compare. Closing and reopening the app usually fixes it.':'This browser has no speech recognition, so you record and compare.'}</p>`:`<label class="sw" style="padding:10px 0"><span>Hands-free<br><span class="soft small">It plays, listens, checks you and moves on by itself.</span></span><input type="checkbox" data-b2="auto" ${auto?'checked':''}></label>`}
      <button class="btn wide" data-b="skip">Skip</button>`);
  }
  function step(good){ // phrase, then the full sentence, then the next phrase
    tries=0;if(!full){if(!good){mark(q[i].id,0);i++}else full=true}else{if(good)ok++;mark(q[i].id,good?2:1);full=false;i++}
    face();
  }
  async function mic(n=++tk){
    if(busy)return;hush();
    if(srBad){auto=false;return record(n)}
    busy=true;const b=box.querySelector('[data-b=mic]');b.innerHTML=ico.mic+'Listening';b.disabled=true;
    const r=await listen(2500+target().length*90);if(!live(n))return;busy=false;
    if(r.fail){if(r.fail==='quiet')toast('I did not hear anything. Tap and speak right away.');else if(r.fail==='denied')toast('The microphone is blocked. Allow it in your browser settings.');else toast('Speech recognition is not answering. Switched to record and compare.');if(auto&&(r.fail!=='quiet'||++tries>=3)){auto=false;tries=0}face();if(auto)run();return}
    let best=null;for(const a of r.alts.concat(r.text)){const c=E.compare(target(),a);if(!best||c.score>best.score)best=Object.assign(c,{t:a})}
    day().say++;save();const good=best.score>=(full?.75:.85);tries++;
    shell(`<section class="sign ${good?'go':''}"><div><p>${good?'Clear':best.score>=.5?'Almost':'Not yet'}</p><p class="big">${Math.round(best.score*100)}%</p></div></section><p class="words">${best.words.map(w=>`<span class="${w.ok?'y':'n'}">${h(w.w)}</span>`).join(' ')}</p><p class="soft mt">I heard: ${h(best.t)}</p>`,
     `<div class="row"><button class="btn ${good?'':'main'}" data-b="mic2">${ico.again}Say it again</button><button class="btn ${good?'yes':''}" data-b="${good?'good':'bad'}">${good?(full?'Next phrase':'Now the sentence'):'Move on'}</button></div><button class="btn wide mt" data-b="hear">${ico.play}Listen again</button>`);
    if(auto){await play(good?'coach.good':tries<3?'coach.tryagain':'coach.moveon');if(!live(n)||!auto)return;if(good||tries>=3)step(good);else face();run()}
  }
  async function run(){if(i>=q.length||tk<0)return;const n=++tk;await wait(250);if(!live(n))return;if(tries===0&&!full)await play(q[i].id+'.q');if(!live(n))return;await play(clip());if(live(n))mic(n)}
  async function record(n){
    const b=box.querySelector('[data-b=mic],[data-b=mic2]');
    if(rec){mine=await recStop();if(!live(n))return;day().say++;save();
      shell(`<section class="sign"><div><p class="big">${h(target())}</p></div></section>`,`<div class="row"><button class="btn" data-b="mine">${ico.play}You</button><button class="btn" data-b="hear">${ico.play}The model</button></div><h2>Did it sound close?</h2><div class="row"><button class="btn" data-b="mic2">Record again</button><button class="btn" data-b="bad">Not yet</button><button class="btn yes" data-b="good">Yes</button></div>`);
      await playMine();await wait(250);if(live(n))play(clip());return}
    if(await recStart()){if(!live(n)){recStop();return}b.innerHTML=ico.stop+'Stop recording'}
  }
  box.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;if(a!=='mic'){tk++;busy=false;if(rec)recStop()}
    if(a==='hear')play(clip());if(a==='slow')full?play(clip(),.75):play(q[i].id+'.w');if(a==='mic')mic();if(a==='mic2'){face();mic()}
    if(a==='mine')playMine();if(a==='good'){hush();step(true);if(auto)run()}if(a==='bad'){hush();step(false);if(auto)run()}if(a==='skip'){hush();full=false;tries=0;i++;face();if(auto)run()}if(a==='more')go('drill')});
  box.addEventListener('change',e=>{if(e.target.dataset.b2){auto=e.target.checked;tries=0;tk++;busy=false;if(auto)run();else{hush();face()}}});
  face();
};

/* ---------- conversations ---------- */
let roleStop=null;
function curD(){return DATA.dialogues.find(x=>x.id===arg)}
async function playLines(sfx){const d=curD();let live=true;onLeave(()=>{live=false});
  for(let i=0;i<d.lines.length&&live;i++){hl(i);if(!await play(`dlg-${d.id}.${i}${sfx}`))break;if(live)await wait(250)}hl(-1)}
function hl(i){document.querySelectorAll('#lines .say').forEach((e,k)=>e.classList.toggle('on',k===i))}
function role(){
  const d=curD(),box=$('#role');let i=0,alive=true,hint=0,sum=0,n=0;onLeave(()=>{alive=false});hush();$('#conv').hidden=true;
  const mask=(t,k)=>t.split(' ').map((w,j)=>k===2||(k===1&&j<2)?w:w[0]+w.slice(1).replace(/[A-Za-z]/g,'_')).join(' ');
  async function next(){
    if(!alive)return;if(i>=d.lines.length){box.innerHTML=`<div class="note"><b>You got through the whole conversation.</b>${n?`<p>Average match: ${Math.round(sum/n*100)}%. Saying it in other correct words is fine too.</p>`:''}</div>`;$('#conv').hidden=false;return}
    const l=d.lines[i];
    if(l[0]!==d.you){box.innerHTML=`<h2>They say</h2><p style="font-size:21px">${h(l[1])}</p>`;await play(`dlg-${d.id}.${i}`);if(!alive)return;i++;hint=0;next();return}
    turn();
  }
  function turn(res){const l=d.lines[i],pv=i?d.lines[i-1][1]:'';
    box.innerHTML=`${pv?`<p class="soft mt">Them: ${h(pv)}</p>`:''}<section class="sign go"><div><p>Your turn</p><p class="big" style="font-size:24px">${res?res.words.map(w=>w.ok?h(w.w):`<u>${h(w.w)}</u>`).join(' '):h(mask(l[1],hint))}</p>${res?`<p>${Math.round(res.score*100)}% match. I heard: ${h(res.t)}</p>`:''}</div></section>
    <div class="row">${res?`<button class="btn" data-r="mic">${ico.again}Again</button>`:`<button class="btn main" data-r="mic">${ico.mic}${srBad?'I said it':'Speak'}</button>`}<button class="btn" data-r="hint" ${hint===2||res?'disabled':''}>Hint</button><button class="btn yes" data-r="ok">Continue</button></div>`}
  let busy=false;
  box.onclick=async e=>{const b=e.target.closest('[data-r]');if(!b||busy)return;const a=b.dataset.r;
    if(a==='hint'){hint++;turn()}
    if(a==='ok'){hush();const k=i;busy=true;if(!srBad||hint<2){box.querySelectorAll('button').forEach(x=>x.disabled=true)}await play(`dlg-${d.id}.${k}`);busy=false;if(!alive)return;i++;hint=0;next()}
    if(a==='mic'){hush();if(srBad){day().say++;save();hint=2;turn();play(`dlg-${d.id}.${i}`);return}
      busy=true;b.innerHTML=ico.mic+'Listening';const r=await listen(3500+d.lines[i][1].length*90);busy=false;if(!alive)return;
      if(r.fail){toast(r.fail==='quiet'?'I did not hear anything. Tap and speak right away.':'Speech recognition is not answering. Say it, then tap I said it.');turn();return}
      day().say++;save();const c=Object.assign(E.compare(d.lines[i][1],r.text),{t:r.text});sum+=c.score;n++;turn(c)}};
  box.scrollIntoView({block:'start'});next();
}

/* ---------- one minute talk ---------- */
after.talk=()=>{
  const box=$('#tk');let k=(S.talk||0)%DATA.talks.length,round=0,t=null,left=60,alive=true,busy=false;leave=()=>{alive=false;clearInterval(t)};
  const T=()=>DATA.talks[k];
  const face=()=>{const x=T();clearInterval(t);t=null;box.innerHTML=`<h1>${h(x.q)}</h1>${ar(x.ar)}<h2>Try to use</h2><p style="font-size:19px">${x.use.map(h).join('<br>')}</p>
    ${round<2?`<p class="soft mt">${round?'Same answer, only 45 seconds. Less searching, more flow.':'Talk for 60 seconds. Do not stop to correct yourself.'}</p><button class="btn yes wide" data-b="go">${ico.mic}${round?'Start round two':'Start talking'}</button>`:''}
    ${mine&&round?`<button class="btn wide mt" data-b="mine">${ico.play}Hear yourself</button>`:''}
    ${round?`<h2>One way to say it</h2><p id="mod">${x.a.map((s,i)=>`<span data-i="${i}">${h(s)}</span>`).join(' ')}</p><button class="btn" data-b="model">${ico.play}Listen to it</button>`:''}
    <div class="row mt"><button class="btn" data-b="q">${ico.play}Hear the question</button><button class="btn" data-b="other">Another question</button></div>`};
  const stop=async()=>{if(!t)return;clearInterval(t);t=null;const b=await recStop();if(!alive)return;if(b)mine=b;day().say+=5;day().min+=(round?45-left:60-left)/60;save();round++;face()};
  box.addEventListener('click',async e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;
    if(a==='q')play(`talk-${T().id}.q`);if(a==='mine')playMine();
    if(a==='other'){hush();k=(k+1)%DATA.talks.length;S.talk=k;save();round=0;mine=null;face()}
    if(a==='model'){for(let i=0;i<T().a.length&&alive;i++){const s=box.querySelector(`#mod [data-i="${i}"]`);if(s)s.style.background='#DCE8F7';const r=await play(`talk-${T().id}.a${i}`);if(s)s.style.background='';if(!r)break}}
    if(a==='go'){if(busy)return;busy=true;hush();const x=T();await recStart();busy=false;if(!alive){recStop();return}left=round?45:60;box.innerHTML=`<h1>${h(x.q)}</h1><p class="clock" id="cl">${left}</p><p style="font-size:19px">${x.use.map(h).join('<br>')}</p><button class="btn main wide mt" data-b="stop">${ico.stop}Finish</button>`;
      t=setInterval(()=>{left--;const c=$('#cl');if(c)c.textContent=left;if(left<=0)stop()},1000)}
    if(a==='stop')stop()});
  mine=null;face();
};

/* ---------- games ---------- */
const gamePool=()=>{const l=learned().filter(i=>!i.own);return l.length>=12?l:l.concat(pool().filter(i=>!l.includes(i))).slice(0,40)};
const others=(x,n)=>E.shuffle(bank.filter(i=>i.id!==x.id&&i.pack===x.pack).concat(E.shuffle(bank).slice(0,6))).filter((i,k,a)=>i.id!==x.id&&a.findIndex(z=>z.id===i.id)===k).slice(0,n);
const gmark=(id,ok)=>{if(!mem(id)||!mem(id).l){if(!ok)return;S.items[id]=E.driveMark(mem(id),false);day().fresh++}else if(!ok)S.items[id]=E.driveMark(mem(id),true);else if(E.isDue(mem(id)))S.items[id]=E.grade(mem(id),2);day().rev++;save()};
const over=(t,s,v)=>`<h1>${h(t)}</h1><p class="soft">${h(s)}</p><div class="row mt"><button class="btn main" data-a="go" data-v="${v}">Play again</button><button class="btn" data-a="go" data-v="games">Other games</button></div>`;
after.sprint=()=>{
  const box=$('#gm');let left=60,sc=0,miss=[],t=null,q=[],x,lockd=false;leave=()=>clearInterval(t);
  box.innerHTML='<h1>Sprint</h1><p>Read the situation and tap the phrase that fits. A wrong tap costs three seconds.</p><button class="btn yes wide" data-b="go">Start the clock</button>';
  const next=()=>{lockd=false;if(!q.length)q=E.shuffle(gamePool());x=q.pop();const o=E.shuffle([x].concat(others(x,3)));
    box.innerHTML=`<div class="row"><span class="count" id="cl" style="font-size:32px">${left}</span><span class="count fix" style="font-size:32px">${sc}</span></div><h2 style="margin-top:10px">${h(x.cue)}</h2><div class="opts">${o.map(i=>`<button class="opt" data-o="${h(i.id)}">${h(i.p)}</button>`).join('')}</div>`};
  const end=()=>{clearInterval(t);const best=sc>(S.best||0);if(best){S.best=sc;save()}box.innerHTML=over(`${sc} ${sc===1?'phrase':'phrases'}`,best&&sc?'Your best so far.':`Your best is ${S.best||0}.`,'sprint')+(miss.length?`<h2>Look at these again</h2><div class="list">${[...new Set(miss)].map(row).join('')}</div>`:'')};
  box.addEventListener('click',e=>{if(e.target.closest('[data-b=go]')){next();t=setInterval(()=>{left--;const c=$('#cl');if(c)c.textContent=Math.max(0,left);if(left<=0)end()},1000);return}
    const b=e.target.closest('[data-o]');if(!b||lockd||left<=0)return;lockd=true;const ok=b.dataset.o===x.id;b.classList.add(ok?'y':'n');gmark(x.id,ok);if(ok)sc++;else{left-=3;miss.push(x);box.querySelectorAll('.opt').forEach(z=>{if(z.dataset.o===x.id)z.classList.add('y')})}
    setTimeout(()=>{if(left>0&&box.isConnected)next()},ok?260:1200)});
};
after.gap=()=>{
  const box=$('#gm');let q=E.shuffle(gamePool()).slice(0,8),i=0,sc=0,done=false;
  const face=()=>{done=false;if(i>=q.length){box.innerHTML=over(`${sc} of ${q.length}`,sc===q.length?'Every one right.':'Missed phrases come back tomorrow.','gap');return}
    const x=q[i],o=E.shuffle([x].concat(others(x,3))),k=x.s.toLowerCase().indexOf(x.p.toLowerCase()),s=k<0?x.cue:x.s.slice(0,k)+'______'+x.s.slice(k+x.p.length);
    box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><h1 style="font-size:25px">${h(s)}</h1>${ar(x.ar)}<div class="opts">${o.map(z=>`<button class="opt" data-o="${h(z.id)}">${h(z.p)}</button>`).join('')}</div><div id="nx" class="mt"></div>`};
  box.addEventListener('click',e=>{if(e.target.closest('[data-b=n]')){i++;hush();face();return}const b=e.target.closest('[data-o]');if(!b||done)return;done=true;const x=q[i],ok=b.dataset.o===x.id;if(ok)sc++;gmark(x.id,ok);
    box.querySelectorAll('.opt').forEach(z=>{if(z.dataset.o===x.id)z.classList.add('y');else if(z===b)z.classList.add('n')});play(x.id+'.s');$('#nx').innerHTML='<p class="soft">Say the whole sentence with the voice.</p><button class="btn main wide" data-b="n">Next</button>'});
  face();
};
after.builder=()=>{
  const box=$('#gm');let q=E.shuffle(gamePool().filter(x=>x.s.split(' ').length<=14)).slice(0,6),i=0,sc=0,put=[],W=[],tiles=[];
  const face=()=>{if(i>=q.length){box.innerHTML=over(`${sc} of ${q.length} at first try`,'Your ear and your word order, both at work.','builder');return}
    const x=q[i];W=x.s.replace(/[.,?!;:]/g,'').split(/\s+/);tiles=E.shuffle(W.map((w,k)=>({w,k})));put=[];box._bad=box._won=false;
    box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><div class="row"><button class="btn main" data-b="hear">${ico.play}Listen</button><button class="btn" data-b="slow">Slower</button></div><div class="tiles slot" id="slot" aria-label="Your sentence"></div><div class="tiles" id="tl"></div><div class="row"><button class="btn yes" data-b="chk">Check</button><button class="btn" data-b="give">Show me</button></div><p id="msg" class="mt" aria-live="polite"></p>`;rend();play(x.id+'.s')};
  const rend=()=>{$('#slot').innerHTML=put.map((t,n)=>`<button data-p="${n}">${h(t.w)}</button>`).join('');$('#tl').innerHTML=tiles.map((t,n)=>`<button data-t="${n}" class="${put.includes(t)?'used':''}" ${put.includes(t)?'tabindex="-1" aria-hidden="true"':''}>${h(t.w)}</button>`).join('')};
  box.addEventListener('click',e=>{const x=q[i],a=(e.target.closest('[data-b]')||{dataset:{}}).dataset.b,t=e.target.closest('[data-t]'),p=e.target.closest('[data-p]');
    if(t){const z=tiles[+t.dataset.t];if(!put.includes(z)){put.push(z);rend()}}if(p){put.splice(+p.dataset.p,1);rend()}
    if(a==='hear')play(x.id+'.s');if(a==='slow')play(x.id+'.s',.75);
    if(a==='chk'&&!box._won){const ok=put.map(z=>z.w).join(' ')===W.join(' ');if(ok){box._won=true;if(!box._bad)sc++;gmark(x.id,true);$('#msg').innerHTML=`<b>Right.</b> Now say it. <button class="btn main" data-b="n">Next</button>`}else{box._bad=true;let k=0;while(put[k]&&put[k].w===W[k])k++;put=put.slice(0,k);rend();$('#msg').textContent=k?`The first ${k} ${k===1?'word is':'words are'} right. Listen again.`:'Not yet. Listen for the first word.'}}
    if(a==='give'&&!box._won){box._bad=box._won=true;put=W.map((w,k)=>tiles.find(z=>z.k===k));rend();gmark(x.id,false);$('#msg').innerHTML='Listen and say it. <button class="btn main" data-b="n">Next</button>';play(x.id+'.s')}
    if(a==='n'){i++;hush();face()}});
  face();
};
after.ear=()=>{
  const box=$('#gm');let g=null,q=[],i=0,sc=0,ans,vo,done;const cid=w=>'ear-'+w.toLowerCase().replace(/'/g,'').replace(/[^a-z0-9]+/g,'-');
  const menu=()=>{box.innerHTML=`<h1>Sharp ear</h1><p class="soft">Hear one word, choose which it was. Two voices, ten questions.</p><div class="list mt">${DATA.pairs.map(p=>`<button class="item" data-g="${p.id}"><span class="t"><b>${h(p.title)}</b><span>${h(p.pairs.slice(0,3).map(x=>x.join(' and ')).join(', '))}</span></span>${S.ear&&S.ear[p.id]!=null?`<span class="count">${S.ear[p.id]} of 10</span>`:''}${ico.go}</button>`).join('')}</div>`};
  const face=()=>{done=false;if(i>=q.length){S.ear=Object.assign({},S.ear,{[g.id]:sc});day().rev++;save();box.innerHTML=over(`${sc} of ${q.length}`,sc>=9?'You hear this one well.':'Repeat this set for a few days. The ear learns slowly, then suddenly.','ear');return}
    const p=q[i];ans=p[Math.random()*2|0];vo=Math.random()<.5?'.a':'.b';box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><p class="note">${h(g.tip)}</p><button class="btn main wide" data-b="hear">${ico.play}Listen again</button><div class="opts" style="grid-template-columns:1fr 1fr">${p.map(w=>`<button class="opt" style="text-align:center;font-size:26px;min-height:90px" data-w="${h(w)}">${h(w)}</button>`).join('')}</div><div id="nx" class="mt"></div>`;play(cid(ans)+vo)};
  box.addEventListener('click',e=>{const s=e.target.closest('[data-g]');if(s){g=DATA.pairs.find(p=>p.id===s.dataset.g);q=E.shuffle(g.pairs.concat(g.pairs)).slice(0,10);i=0;sc=0;face();return}
    const a=(e.target.closest('[data-b]')||{dataset:{}}).dataset.b;if(a==='hear')play(cid(ans)+vo);if(a==='n'){i++;face();return}
    const w=e.target.closest('[data-w]');if(!w)return;if(done){play(cid(w.dataset.w)+vo);return}done=true;const ok=w.dataset.w===ans;if(ok)sc++;box.querySelectorAll('.opt').forEach(z=>{if(z.dataset.w===ans)z.classList.add('y');else if(z===w)z.classList.add('n')});
    $('#nx').innerHTML=`<p class="soft">${ok?'Right.':`It was ${h(ans)}.`} Tap each word to compare, and say both.</p><button class="btn main wide" data-b="n">Next</button>`});
  menu();
};

/* ---------- words ---------- */
after.library=()=>{$('#q').addEventListener('input',e=>{const t=e.target.value.trim().toLowerCase();$('#found').innerHTML=t.length<2?'':`<div class="list">${ownItems().concat(bank).filter(i=>(i.p+' '+i.s+' '+i.ar+' '+i.cue).toLowerCase().includes(t)).slice(0,25).map(row).join('')||'<p class="item">No phrase matches. You can add it yourself.</p>'}</div>`})};
after.own=()=>{$('#ownf').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),o={id:'own-'+Date.now().toString(36)};['p','ar','s','cue'].forEach(k=>o[k]=String(f.get(k)||'').trim());if(!o.p)return;S.own.unshift(o);save();toast('Phrase added.');go('pack','own')})};
after.settings=async()=>{const e=$('#off');try{const c=await caches.open(AC),k=await c.keys(),n=Object.keys(DATA.audio).filter(p=>k.some(r=>r.url.endsWith(url(p)))).length,t=Object.keys(DATA.audio).length;if(e.isConnected)e.textContent=n===t?'All voices are on this phone. You can drive without internet.':`${n} of ${t} voice files are on this phone.`}catch(x){if(e)e.textContent='This browser cannot save voices for offline use.'}
  $('#imp').addEventListener('change',async ev=>{const f=ev.target.files[0];if(!f)return;try{if(f.size>4e6)throw 0;const o=JSON.parse(await f.text());if(!sound(o))throw 0;ev.target.value='';if(!confirm('Replace the progress on this phone with this backup?'))return;localStorage.setItem('sa1',JSON.stringify(o));S=load();toast('Backup restored.');go('progress')}catch(x){toast('That file is not a Say Again backup.')}})};
function example(){ // three weeks of believable use, kept apart from the real data
  const s=JSON.parse(JSON.stringify(DEF));s.seen=true;s.best=17;s.ear={'p-b':8,'i-ee':7};let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let i=20;i>=0;i--){const k=E.dayKey(E.addDays(Date.now(),-i));if(i%7===3)continue;const m=i===0?12:18+Math.round(rnd()*24);s.days[k]={min:m,say:m*7,rev:10+Math.round(rnd()*12),fresh:6}}
  bank.filter(i=>s.set.focus.includes(i.pack)).slice(0,86).forEach((i,n)=>{const l=n<14?6:n<38?4:n<60?3:n<74?2:1;s.items[i.id]={l,n:l+1,a:n%6===0?1:0,last:Date.now()-E.DAY,due:n%9===0?E.addDays(Date.now(),0):E.addDays(Date.now(),1+n%E.INT[l])}});
  s.check=bank.slice(78,84).map(i=>i.id);
  s.own=[{id:'own-example',p:"let's circle back on that",ar:'نرجع للموضوع ده بعدين',s:"Let's circle back on that after lunch.",cue:'You want to return to a topic later.'}];return s}

/* ---------- actions ---------- */
const act={
  go(d){go(d.v,d.x||null)},
  set(d){const v=['min','rate'].includes(d.k)?+d.v:d.v;S.set[d.k]=v;save();const y=scrollY;draw();scrollTo(0,y)},
  drive(){startDrive(curPlan||buildPlan())},seen(){S.seen=true;save();draw()},
  dstop(){finish(false)},dtoggle:cmd.toggle,dagain:cmd.again,dnext:cmd.next,
  role(){role()},line(d){const D0=curD(),i=+d.i;hl(i);play(`dlg-${D0.id}.${i}`).then(()=>hl(-1))},allLines(){playLines('')},allCall(){playLines('t')},
  dlgdrive(){startDrive(E.plan({mode:'dialogue',min:5,dialogues:[curD()],call:S.set.call,gap:S.set.gap},clipSec),{back:['dialogue',arg]})},
  say(d){play(d.x)},drillOne(d){go('drill',d.x)},know(d){S.items[d.x]=Object.assign({n:0,a:0},mem(d.x),{l:6,due:E.addDays(Date.now(),80),last:Date.now()});S.check=S.check.filter(x=>x!==d.x);save();toast('Marked as yours. It comes back once in a while.');draw()},
  focus(d){const f=S.set.focus,i=f.indexOf(d.x);if(i>=0){if(f.length===1){toast('Keep at least one topic in use.');return}f.splice(i,1)}else f.unshift(d.x);S.set.focus=f;save();draw()},
  delOwn(d){if(!confirm('Delete this phrase?'))return;S.own=S.own.filter(o=>o.id!==d.x);delete S.items[d.x];S.check=S.check.filter(x=>x!==d.x);save();toast('Phrase deleted.');go('library')},
  async copy(){const t=$('#prompt');try{await navigator.clipboard.writeText(t.value);toast('Copied. Paste it into Claude or ChatGPT.')}catch(e){t.focus();t.select();toast('Press and hold the text to copy it.')}},
  demo(){demo=!demo;S=demo?example():load();go('today')},
  async offline(d,b){b.disabled=true;const ks=Object.keys(DATA.audio);let n=0;try{for(const p of ks){b.textContent=`Saving ${++n} of ${ks.length}`;const had=packs[p];await getPack(p);if(!had)delete packs[p]}try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}toast('All voices are saved.')}catch(e){toast('The download stopped. Check the internet and try again.')}if(view==='settings')draw()},
  export(){if(demo){toast('Leave the example first.');return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`say-again-backup-${E.dayKey()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
  import(){if(demo){toast('Leave the example first.');return}$('#imp').click()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&act[b.dataset.a])act[b.dataset.a](b.dataset,b)});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.c;if(k){S.set[k]=e.target.checked;save()}});
document.addEventListener('keydown',e=>{if(!D)return;if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();cmd.toggle()}if(e.key==='ArrowLeft')cmd.again();if(e.key==='ArrowRight')cmd.next();if(e.key==='Escape')finish(false)});
addEventListener('pagehide',save);

/* ---------- updates reach every installed copy ---------- */
let newer=false;
async function look(){try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(r.ok&&(await r.json()).v!==DATA.v){newer=true;applyUpdate()}}catch(e){}}
const calm=()=>newer&&!D&&!rec&&!demo&&['today','speak','games','progress'].includes(view);
async function applyUpdate(){if(!calm())return;
  try{if(sessionStorage.getItem('sa-up')===DATA.v)return}catch(e){return}
  try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.update()}catch(e){}
  if(!calm())return;save();try{sessionStorage.setItem('sa-up',DATA.v)}catch(e){return}location.reload()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){look();if(D&&(S.set.wake||D.live))wake(true);if(!D&&view==='today')draw()}else save()});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
try{history.replaceState({v:'today',a:null},'')}catch(e){}
draw();look();
window.__sa={get S(){return S},get D(){return D},E,cmd,go,buildPlan,setSR(v){srBad=v}};
})();
