(()=>{
'use strict';
const $=s=>document.querySelector(s),h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app'),nav=$('#nav'),drv=$('#drive');
const I=(p,f)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${f?'currentColor':'none'}" stroke="${f?'none':'currentColor'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ico={cap:I('<path d="M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v5c3 2.6 8 2.6 11 0v-5"/>'),cam:I('<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10.5 6-3v9l-6-3z"/>'),tick:I('<path d="m5 12.5 4.5 4.5L19 7"/>'),play:I('<path d="M7 4.5v15l12.5-7.5z"/>',1),pause:I('<path d="M6 4.5h4.4v15H6zM13.6 4.5H18v15h-4.4z"/>',1),again:I('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.5V8h4.5"/>'),next:I('<path d="M5 5v14l9.5-7z" fill="currentColor"/><path d="M18.5 5v14"/>'),
mic:I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),back:I('<path d="M14.5 5 8 12l6.5 7"/>'),stop:I('<path d="M6 6h12v12H6z"/>',1),
road:I('<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>'),talk:I('<path d="M4 5h16v11H11l-5 4v-4H4z"/>'),game:I('<path d="M13 3 5 13.5h6L10 21l9-11h-6.5z"/>'),book:I('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>'),list:I('<path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/>'),pages:I('<path d="M12 6.5C10 4.8 7 4.5 3.5 5v13c3.500-.5 6.500-.2 8.500 1.500 2-1.700 5-2 8.500-1.500V5C17 4.500 14 4.800 12 6.500zM12 6.500V19"/>'),chart:I('<path d="M5 20v-7M12 20V5M19 20v-10"/>'),go:I('<path d="m9.5 5 6.5 7-6.5 7"/>'),ear:I('<path d="M7 9a5 5 0 0 1 10 0c0 4-4 4.5-4 8a3 3 0 0 1-5.5 1.6M10 9.5a2 2 0 0 1 4 0"/>')};

/* ---------- state ---------- */
const DEF={v:1,items:{},own:[],days:{},check:[],dlg:0,seen:false,
 course:null,set:{min:20,mode:'course',gap:'normal',rate:1,call:true,focus:['clarify','meetings','opinions','updates','problems'],ar:true,wake:false}};
let demo=false,S=load();
function sound(o){const O=x=>x&&typeof x==='object'&&!Array.isArray(x),N=x=>typeof x==='number'&&isFinite(x);
  return O(o)&&o.v===1&&O(o.items)&&Object.values(o.items).every(m=>O(m)&&N(m.l)&&m.l>=0&&m.l<=7&&N(m.due))&&Array.isArray(o.own)&&o.own.every(x=>O(x)&&typeof x.p==='string'&&/^own-[a-z0-9]+$/.test(x.id))
    &&O(o.days)&&Object.values(o.days).every(O)&&(o.check===undefined||Array.isArray(o.check))&&(o.course==null||(O(o.course)&&O(o.course.done)&&O(o.course.exam)&&N(o.course.from)&&(o.course.at==null||(O(o.course.at)&&Object.values(o.course.at).every(x=>O(x)&&N(x.u)&&N(x.n)&&(x.s==null||Array.isArray(x.s)))))))&&(o.acc==null||(O(o.acc)&&O(o.acc.done)&&O(o.acc.best)))&&(o.read==null||(O(o.read)&&Object.values(o.read).every(N)))&&(o.flu==null||(Array.isArray(o.flu)&&o.flu.every(f=>O(f)&&N(f.t)&&(f.k==='fast'?N(f.start):N(f.rate)&&N(f.longest)&&N(f.ppm)))))&&(o.set===undefined||(O(o.set)&&(o.set.focus===undefined||(Array.isArray(o.set.focus)&&o.set.focus.length>0))))}
/* a backup from outside: only his own phrases may hold free text, the rest is ids and numbers */
const plain=o=>{let ok=true;JSON.stringify(Object.assign({},o,{own:0}),(k,v)=>{if(/[<>"&]/.test(k)||(typeof v==='string'&&/[<>"&]/.test(v)))ok=false;return v});return ok};
/* one damaged part must not wipe the rest: the good parts stay, and the raw text is kept in sa1-damaged */
function mend(s){const g=JSON.parse(JSON.stringify(DEF));if(s&&typeof s==='object')for(const k of Object.keys(s)){
    if((k==='items'||k==='days')&&s[k]&&typeof s[k]==='object'){for(const i of Object.keys(s[k]))if(sound(Object.assign({},g,{[k]:{[i]:s[k][i]}})))g[k][i]=s[k][i]}
    else if((k==='own'||k==='flu')&&Array.isArray(s[k]))g[k]=s[k].filter(x=>sound(Object.assign({},g,{[k]:[x]})));
    else if(sound(Object.assign({},g,{[k]:s[k]})))g[k]=s[k]}return g}
/* values from a file or an old version that would stop the app from opening are put back to normal */
function tidy(s){const num=v=>Number.isInteger(v)&&v>=0,one=(k,l)=>{if(!l.includes(s.set[k]))s.set[k]=DEF.set[k]};
  one('min',[5,10,15,20,30,45]);one('rate',[.85,1,1.15,1.3]);one('gap',['short','normal','long']);one('mode',['course','mixed','accent','shadow','dialogue','own']);
  s.dlg=num(s.dlg)?s.dlg:0;['best','talk','light'].forEach(k=>{if(k in s&&!num(s[k]))delete s[k]});if(!num(s.course.from)||s.course.from<1)s.course.from=1;
  if(s.ear&&Object.values(s.ear).some(v=>!num(v)))delete s.ear;if(s.pend&&!(Array.isArray(s.pend.ids)&&Array.isArray(s.pend.asked)))delete s.pend;
  s.own=s.own.map(o=>{const t=k=>typeof o[k]==='string'?o[k].slice(0,300):'';return {id:o.id,p:t('p'),ar:t('ar'),s:t('s'),cue:t('cue')}});return s}
function load(){let s,raw=null;try{raw=localStorage.getItem('sa1');s=JSON.parse(raw||'null')}catch(e){}if(raw&&!sound(s)){try{localStorage.setItem('sa1-damaged',raw)}catch(e){}s=mend(s)}
  s=Object.assign(JSON.parse(JSON.stringify(DEF)),s||{});s.set=Object.assign({},DEF.set,s.set);if(!s.course){s.course={done:{},exam:{},from:1};s.set.mode='course'}if(!s.course.at)s.course.at={};if(!s.acc)s.acc={done:{},best:{}};if(!Array.isArray(s.flu))s.flu=[];if(!s.read)s.read={};if(s.set.mode==='recall')s.set.mode='mixed';return tidy(s)}
function save(){if(demo)return;try{localStorage.setItem('sa1',JSON.stringify(S))}catch(e){toast('Your progress could not be saved. Free some space on the phone.')}}
const day=()=>S.days[E.dayKey()]||(S.days[E.dayKey()]={min:0,say:0,rev:0,fresh:0,spk:0});
const bank=[],byId={};
DATA.packs.forEach(p=>p.items.forEach(i=>{i.pack=p.id;bank.push(i);byId[i.id]=i}));
const LV=DATA.course||[],LES={};
LV.forEach(v=>v.lessons.forEach((l,i)=>{l.lv=v.n;l.no=i+1;LES[l.id]=l;l.teach.forEach((t,k)=>t.drills.forEach((d,j)=>{const id='crs-'+l.id+'-d'+(k*3+j);byId[id]={id,crs:l.id,pack:'crs',p:d.en,s:d.en,c:[d.en],ar:'',cue:d.ar,n:''}}))}));
const TOPICS=DATA.reads||[],RD={};
TOPICS.forEach(t=>t.reads.forEach((r,i)=>{r.tp=t;r.no=i;RD[r.id]=r;r.keep.forEach((k,j)=>{const id=`rdk-${r.id}-${j}`,p=k[0][0].toUpperCase()+k[0].slice(1);byId[id]={id,rd:r.id,crs:'rd',pack:'crs',p,s:p,c:[p],ar:'',cue:k[1],n:''}})}));
const READS=TOPICS.flatMap(t=>t.reads),keepIds=r=>r.keep.map((_,j)=>`rdk-${r.id}-${j}`),nextRead=()=>READS.find(r=>!S.read[r.id])||null;
const ACC=DATA.accent||[],unit=id=>ACC.find(u=>u.id===id);
const accQueue=()=>{const a=ACC.filter(u=>!S.acc.done[u.id]),b=ACC.filter(u=>S.acc.done[u.id]).sort((x,y)=>(S.acc.best[x.id]||0)-(S.acc.best[y.id]||0));return a.concat(b)};
const lvl=n=>LV.find(v=>v.n===n),lvItems=v=>v.lessons.flatMap(l=>[...Array(12)].map((_,n)=>byId['crs-'+l.id+'-d'+n]));
const passed=n=>!!(S.course.exam[n]&&S.course.exam[n].pass),open=n=>n<=S.course.from||passed(n-1),lvDone=v=>v.lessons.filter(l=>S.course.done[l.id]).length;
const place=l=>(S.course.at[l.id]||{}).u||0;
/* what the teacher gives next: a lesson, or exam practice when all lessons of the level are done */
function nextUp(){for(const v of LV){if(v.n<S.course.from)continue;if(!open(v.n))break;const l=v.lessons.find(l=>!S.course.done[l.id]);if(l)return {les:l,v};if(!passed(v.n))return {v,exam:true}}return LV.length?{v:LV[LV.length-1],exam:true,all:true}:null}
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
/* the voices he can choose: the default ones are in DATA.idx, the others in DATA.alt as clip lengths in the same order */
const TV=[['tf','Egyptian woman','مدرّسة مصرية'],['tm','Egyptian man','مدرّس مصري']],EV=[['am','American man','راجل أمريكي'],['af','American woman','ست أمريكية'],['bm','British man','راجل بريطاني'],['bf','British woman','ست بريطانية']];
const vt=()=>TV.some(v=>v[0]===S.set.vt)?S.set.vt:'tf',ve=()=>EV.some(v=>v[0]===S.set.ve)?S.set.ve:'am';
let ixKey='',ixMap=null;const order={};
Object.keys(DATA.idx).forEach(id=>{const m=/^(.+)\.(am|tf)$/.exec(DATA.idx[id][0]);if(m){const o=order[m[2]]=order[m[2]]||{};(o[m[1]]=o[m[1]]||[]).push(id)}});
function ix(){const key=ve()+vt();if(key===ixKey)return ixMap;ixKey=key;ixMap=Object.assign({},DATA.idx);
  for(const [v,d,near] of [[ve(),'am',{bf:'af'}[ve()]],[vt(),'tf']]){if(v===d)continue;
    for(const b in order[d]||{}){const k=[v,near].find(x=>x&&DATA.alt[x]&&DATA.alt[x][b]);if(!k)continue; // a workout about the American r has no British recording
      let o=0;order[d][b].forEach((id,i)=>{const l=DATA.alt[k][b][i]*144;ixMap[id]=[b+'.'+k,o,l];o+=l})}}
  return ixMap}
const myPacks=()=>[...new Set(Object.values(ix()).map(x=>x[0]))],mb=l=>Math.round(l.reduce((a,p)=>a+DATA.audio[p].n,0)/1e6);
const hasClip=id=>!!DATA.idx[id];
const clipSec=id=>hasClip(id)?ix()[id][2]/E.BPS:Math.max(1,(textOf(id)||'').split(/\s+/).length*.42+.4);
const clipBytes=id=>{const [p,o,l]=ix()[id];return packs[p].subarray(o,o+l)};
function textOf(id){ // text of a clip, for the device voice
  if(id.startsWith('coach.'))return DATA.coach[id.slice(6)];
  if(DATA.txt[id])return DATA.txt[id];
  const rl=/^rd-(.+)\.(\d+)$/.exec(id);if(rl)return RD[rl[1]].lines[+rl[2]][1];
  const k=id.lastIndexOf('.'),i=item(id.slice(0,k)),f=id.slice(k+1);if(!i)return '';
  return f==='p'||f==='w'?i.p:f==='q'?i.cue:f==='s'?i.s:i.c[+f.slice(1)]||'';
}
const player=new Audio();player.preload='auto';player.setAttribute('playsinline','');
let purl=null,clipDone=null;
function setSrc(parts){if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(new Blob(parts,{type:'audio/mpeg'}));player.src=purl}
function endClip(ok){const f=clipDone;clipDone=null;if(f)f(ok)}
player.addEventListener('ended',()=>{if(D)D.ended();else if(R&&R.on)R.ended();else endClip(true)});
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
  if(D)return false;if(R)R.halt();const q=++playSeq;endClip(false);player.loop=false;
  if(!hasClip(id))return speak(textOf(id),/\.w$/.test(id)?.7:rate);
  try{await getPack(ix()[id][0])}catch(e){toast('This voice is not on your phone yet. Connect to the internet and try again.');return false}
  if(q!==playSeq||D)return false;
  return new Promise(res=>{clipDone=res;setSrc([clipBytes(id)]);player.playbackRate=player.defaultPlaybackRate=rate;player.play().catch(()=>endClip(false))});
}
async function playJoined(ids,gap){if(D)return false;if(R)R.halt();const q=++playSeq;endClip(false);player.loop=false;
  try{for(const id of ids)await getPack(ix()[id][0])}catch(e){toast('This voice is not on your phone yet. Connect to the internet and try again.');return false}
  if(q!==playSeq||D)return false;
  return new Promise(res=>{clipDone=res;setSrc(ids.flatMap((id,i)=>i?[silent(gap),clipBytes(id)]:[clipBytes(id)]));player.playbackRate=player.defaultPlaybackRate=1;player.play().catch(()=>endClip(false))})}
function hush(){if(R)R.on=false;player.loop=false;unlisten();playSeq++;endClip(false);if(!D)player.pause();try{speechSynthesis.cancel()}catch(e){}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- drive session ---------- */
let D=null,R=null,lock=null;
async function wake(on){try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock){await lock.release();lock=null}}catch(e){}}
function driveItems(){
  // outside the course, sentences whose Arabic is not recorded are left out, so these drives keep playing with the phone locked
  const st=S.set,n=st.min,free=st.mode==='course'?()=>true:i=>!i.crs||hasClip(i.id+'.q'),rev=due().filter(free);
  if(st.mode==='course'){const u=nextUp();if(u&&u.exam)return {review:E.shuffle(lvItems(u.v)).slice(0,40),fresh:[]};
    let r=rev.filter(i=>!i.own);if(r.length<12)r=r.concat(E.shuffle(learned().filter(i=>!i.own&&!r.includes(i))).slice(0,30));return {review:r,fresh:[]}}
  if(st.mode==='own'){const o=ownItems();return {review:o.filter(i=>mem(i.id)&&mem(i.id).l),fresh:o.filter(i=>!mem(i.id)||!mem(i.id).l)}}
  if(st.mode==='shadow'){const l=E.shuffle(learned().filter(i=>!i.own&&!i.crs));return {review:l,fresh:pool().filter(i=>!l.includes(i)).concat(bank.filter(i=>!S.set.focus.includes(i.pack)))}}
  const f2=pool().filter(i=>!mem(i.id)||!mem(i.id).l).slice(0,E.NEWCAP(n));
  let r=rev.filter(i=>!i.own);
  if(!f2.length&&r.length<8)r=r.concat(E.shuffle(learned().filter(i=>!i.own&&free(i)&&!r.includes(i))).slice(0,30));
  return {review:r,fresh:f2};
}
function buildPlan(){
  const st=S.set,x=driveItems(),k=S.dlg%DATA.dialogues.length,dl=DATA.dialogues.slice(k).concat(DATA.dialogues.slice(0,k));
  return E.plan({mode:st.mode==='own'?'recall':st.mode,min:st.min,review:x.review,fresh:x.fresh,dialogues:dl,call:st.call,gap:st.gap,les:st.mode==='course'?(nextUp()||{}).les:null,from:st.mode==='course'&&(nextUp()||{}).les?place(nextUp().les):0,fill:['accent','talk','shadow'][Object.keys(S.days).length%3],acc:accQueue()},clipSec);
}
const unitPlan=u=>E.plan({mode:'accent',min:0,acc:[u],gap:S.set.gap},clipSec);
const lessonPlan=(l,from=place(l))=>E.plan({mode:'course',min:0,les:l,from,gap:S.set.gap},clipSec);
/* a day without energy: a few easy minutes, a different kind each time */
const LIGHT=[
  ['One conversation from work',()=>{const k=S.dlg%DATA.dialogues.length;return {mode:'dialogue',dialogues:[DATA.dialogues[k]]}}],
  ['Repeat easy sentences',()=>{const l=E.shuffle(learned().filter(i=>!i.own));return {mode:'shadow',review:l,fresh:E.shuffle(pool().filter(i=>!l.includes(i)))}}],
  ['Three short stories to listen to',()=>{const n=READS.filter(r=>!S.read[r.id]),l=(n.length>2?n:READS).slice(0,3);return l.length?{mode:'reads',reads:l}:null}],
  ['One accent workout',()=>({mode:'accent',acc:accQueue().slice(0,1)})],
  ['Phrases you already know',()=>{const l=learned().filter(i=>!i.own&&(!i.crs||hasClip(i.id+'.q'))).sort((a,b)=>mem(b.id).l-mem(a.id).l).slice(0,14);return l.length<6?null:{mode:'recall',review:E.shuffle(l)}}]];
function light(){for(let k=0;k<LIGHT.length;k++){const j=((S.light||0)+k)%LIGHT.length,o=LIGHT[j][1]();if(o)return {j,read:o.reads,name:LIGHT[j][0],plan:()=>E.plan(Object.assign({min:5,gap:S.set.gap,call:S.set.call,hi:'light',bye:'lightend'},o),clipSec)}}}
function summary(pl){const c={new:new Set,recall:new Set,shadow:new Set,talk:new Set,drill:new Set};pl.units.forEach(u=>{if(c[u.kind])c[u.kind].add(u.item||u.label)});
  const nw=c.new.size,rv=[...c.recall].filter(i=>!c.new.has(i)).length;return {nw,rv,sh:c.shadow.size,tk:c.talk.size,turns:pl.steps.filter(s=>s.turn).length,min:Math.round(pl.dur/60),spk:Math.round(E.speakSec(pl.steps)/60)}}
async function startDrive(pl,opt={}){
  if(D)return;hush();if(rec)recStop();
  const st=S.set,live=pl.steps.some(s=>s.k==='clip'&&!hasClip(s.id));
  if(!pl.units.some(u=>u.kind!=='coach')){toast(st.mode==='own'?'Add your own phrases first, in Words.':'Nothing to play yet. Choose more topics in Words.');return}
  D={pl,live,on:false,t:0,i:-1,asked:new Set,heard:{},said:new Set,pt:null,ended(){if(D&&D.P){if(D.scrub!=null){D.over=true;return}finish(true)}},opt,tick:0};
  const me=D;
  // iPhone only allows sound that starts inside the tap, so unlock the player now with a moment of silence
  player.loop=true;setSrc([silent(20)]);player.play().catch(()=>{});
  if(live)try{speechSynthesis.speak(new SpeechSynthesisUtterance(' '))}catch(e){}
  drv.hidden=false;app.inert=nav.inert=true;document.body.style.overflow='hidden';drawDrive('Loading the voices');
  try{const need=[...new Set(pl.steps.filter(s=>s.k==='clip'&&hasClip(s.id)).map(s=>ix()[s.id][0]))];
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
  return {play(){player.playbackRate=player.defaultPlaybackRate=this.rate;const p=player.play();if(p)p.catch(()=>{if(D){D.on=false;paint()}})},pause(){player.pause()},
    time:()=>player.currentTime,seek(t){player.currentTime=t},playing:()=>!player.paused,stop(){player.pause()},rate,setRate(r){this.rate=r;player.playbackRate=player.defaultPlaybackRate=r}};
}
function livePlayer(d){ // for the user's own phrases: device voice, screen must stay on
  let k=0,run=0,on=false,base=0,started=0,warned=false,rate=S.set.rate;
  const go=async()=>{const r=++run;on=true;
    while(on&&r===run&&k<d.line.length){const s=d.line[k];base=s.t0;started=Date.now();
      if(s.k==='gap')await wait(s.d*1000);
      else if(hasClip(s.id))await new Promise(res=>{const f=()=>{player.removeEventListener('pause',f);res()};d.ended=f;player.addEventListener('pause',f);setSrc([clipBytes(s.id)]);player.playbackRate=player.defaultPlaybackRate=rate;player.play().catch(f)});
      else{const said=await speak(textOf(s.id),(/\.w$/.test(s.id)?.7:1)*rate),el=Date.now()-started;if(!said&&el<s.d*600){if(!warned&&/[\u0600-\u06FF]/.test(textOf(s.id))){warned=true;toast('Your phone has no Arabic voice. Add one in Settings, Accessibility, Spoken Content, Voices.')}await wait(s.d*1000-el)}}
      if(on&&r===run)k++}
    if(on&&r===run){on=false;finish(true)}};
  const halt=()=>{on=false;run++;player.pause();try{speechSynthesis.cancel()}catch(e){}};
  return {play:go,pause:halt,stop:halt,playing:()=>on,rate,setRate(r){rate=this.rate=r;player.playbackRate=player.defaultPlaybackRate=r},time:()=>Math.min((d.line[k]||d.line[d.line.length-1]).t1-.01,base+(on?(Date.now()-started)/1000:0)),
    seek(t){const w=on;halt();k=E.at(d.line,t);base=d.line[k].t0;started=Date.now();if(w)go()}};
}
const cmd={
  toggle(){if(!D||!D.P)return;D.P.playing()?D.P.pause():D.P.play();setTimeout(paint,60)},
  again(){if(!D||!D.P)return;const t=D.P.time(),s=D.line[E.at(D.line,t)],u=D.pl.units[s.u];if(u.item&&u.kind==='recall')D.asked.add(u.item);D.P.seek(E.againTo(D.line,t));if(!D.P.playing())D.P.play();D.i=-1},
  next(){if(!D||!D.P)return;D.P.seek(E.nextTo(D.line,D.P.time()));if(!D.P.playing())D.P.play();D.i=-1},
  // to any moment: from the bar, the moving lane, the list of parts, or the lock screen
  seek(t,play){if(!D||!D.P)return;const on=D.P.playing(),last=D.line[D.line.length-1];D.P.seek(Math.max(0,Math.min(t,last.t0)));D.i=-1;D.pt=null;D.scrub=null;if(play&&!on)D.P.play();follow();paint()},
  by(d){if(D&&D.P)cmd.seek(D.P.time()+d*D.P.rate,true)},
  slow(){if(!D||!D.P)return;D.slow=!D.slow;D.P.setRate(D.slow?Math.min(.8,S.set.rate*.8):S.set.rate);paint()}
};
const mmss=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
/* a bar to drag with the thumb. o: dur(), move(t) while dragging, done(t) at the end */
function seekBar(el,o){
  el.innerHTML='<span class="rail"><i></i></span><b></b>';el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label','Move to any moment');el.setAttribute('aria-valuemin',0);
  let drag=false,cur=0;const show=t=>{cur=t;const d=o.dur()||1,p=Math.max(0,Math.min(1,t/d))*100;el.querySelector('i').style.width=p+'%';el.querySelector('b').style.left=`calc((100% - 22px) * ${p/100})`;el.setAttribute('aria-valuemax',Math.round(d));el.setAttribute('aria-valuenow',Math.round(t));el.setAttribute('aria-valuetext',mmss(t)+' of '+mmss(d))};
  const at=e=>{const r=el.getBoundingClientRect(),pad=11;return Math.max(0,Math.min(1,(e.clientX-r.left-pad)/(r.width-pad*2)))*o.dur()};
  el.addEventListener('pointerdown',e=>{if(!o.dur())return;drag=true;try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add('drag');const t=at(e);show(t);o.move(t);e.preventDefault()});
  el.addEventListener('pointermove',e=>{if(!drag)return;const t=at(e);show(t);o.move(t)});
  const end=ok=>()=>{if(!drag)return;drag=false;el.classList.remove('drag');o.done(ok?cur:null)};
  el.addEventListener('pointerup',end(true));el.addEventListener('pointercancel',end(false));
  el.addEventListener('keydown',e=>{const d={ArrowLeft:-5,ArrowRight:5,PageDown:-30,PageUp:30}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();const t=Math.max(0,Math.min(o.dur(),cur+d));show(t);o.done(t)});
  return {show:t=>{if(!drag)show(t)}};
}
function session(){
  if(!('mediaSession' in navigator))return;const M=navigator.mediaSession,set=(a,f)=>{try{M.setActionHandler(a,f)}catch(e){}};
  set('play',()=>{if(D&&D.P&&!D.P.playing())cmd.toggle()});set('pause',()=>{if(D&&D.P&&D.P.playing())cmd.toggle()});
  set('previoustrack',cmd.again);set('nexttrack',cmd.next);['seekbackward','seekforward'].forEach(a=>set(a,null));set('seekto',e=>{if(e&&e.seekTime!=null)cmd.seek(e.seekTime)});
}
function meta(s){if(!('mediaSession' in navigator)||!window.MediaMetadata)return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:s.turn?(s.show&&s.show.arb?s.show.big:'Your turn'):(s.show?s.show.big.replace(/_/g,' '):'Say Again'),artist:D.pl.units[s.u].label,album:'Say Again',artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]})}catch(e){}}
player.addEventListener('timeupdate',()=>{if(D&&D.P&&!D.live)follow()});
player.addEventListener('play',()=>{if(D)paint()});player.addEventListener('pause',()=>{if(D)paint()});
function follow(){ // runs with the screen locked too, because it hangs on timeupdate
  const t=D.P.time(),i=E.at(D.line,t);
  if(D.i>=0&&D.pt!=null&&t>D.pt){const w=(t-D.pt)/D.P.rate;day().min+=w/60;D.tick+=w;if(D.tick>15){D.tick=0;save()}}D.pt=t;
  if(i===D.i)return;
  if(!D.live&&navigator.mediaSession&&navigator.mediaSession.setPositionState)try{navigator.mediaSession.setPositionState({duration:D.dur,position:Math.min(t,D.dur),playbackRate:D.P.rate})}catch(e){}
  // a seek sets D.i to -1, so everything between the last index and this one was really heard, even when a locked phone reports time rarely
  if(D.i>=0&&i>D.i){
    if(D.opt.read){D.clips=D.clips||new Set;for(let k=D.i;k<=i;k++)if(D.line[k].k==='clip')D.clips.add(D.line[k].id)}
    for(let k=D.i;k<i;k++)if(D.line[k].turn&&!D.said.has(k)){D.said.add(k);const y=day();y.say++;y.spk=(y.spk||0)+D.line[k].d/60}
    for(let u=D.line[D.i].u;u<D.line[i].u;u++){const it=D.pl.units[u].item;if(it)D.heard[it]=(D.heard[it]||0)+1}
  }
  D.i=i;const s=D.line[i];
  if(D.seenU!==s.u){D.seenU=s.u;keepPlace(D,false);S.pend={ids:Object.keys(D.heard),asked:[...D.asked]};save()}
  meta(s);paint();
}
/* remembers the block of the lesson he reached; runs during the drive too, so closing the app loses nothing */
function keepPlace(d,done){
  const p=d.pl.part;if(!p||!d.line||d.i<0&&!done)return null;if(!d.base)d.base=p.from?((S.course.at[p.id]||{}).s||[]).slice():[];
  let u=p.from;const cur=done?d.line.length-1:d.i,un=d.pl.units[d.line[Math.max(0,cur)].u];
  if(done)u=p.to;else if(un.lu!=null){u=un.lu;const k=d.pl.units.filter(x=>x.lu!=null&&x.lu<=u&&x.kind==='teach').pop();u=k?k.lu:p.from}else if(d.line.slice(0,cur).some(x=>d.pl.units[x.u].lu!=null))u=p.to;
  const said=new Set(d.base);d.said.forEach(k=>{const x=d.line[k];if(d.pl.units[x.u].lu!=null&&x.lt!=null)said.add(x.lt)});
  const r={id:p.id,u,n:p.n,end:u>=p.n,ok:said.size>=p.turns*.6};
  if(d.fin)return d.fin;if(r.end&&r.ok)d.fin=r;
  if(!r.end)S.course.at[p.id]={u,n:p.n,p:p.ts[u]||0,s:[...said]};
  else{delete S.course.at[p.id];if(r.ok)S.course.done[p.id]=S.course.done[p.id]||Date.now()} // at once, in case the app is closed during the extra part
  return r;
}
/* what was heard goes into the memory schedule at the end, or at the next start if the app was closed in the middle */
function settleHeard(){const q=S.pend;delete S.pend;if(!q||!Array.isArray(q.ids))return 0;const asked=new Set(q.asked||[]);let n=0;
  q.ids.forEach(id=>{if(!item(id))return;n++;if(!mem(id)||!mem(id).l)day().fresh++;S.items[id]=E.driveMark(mem(id),asked.has(id));if(!S.check.includes(id))S.check.push(id)});S.check=S.check.slice(-40);return n}
function drawDrive(msg){
  drv.innerHTML=`<div class="in"><div class="top"><button data-a="dstop">${D&&D.pl.part?'Stop and save my place':'End'}</button><button data-a="dparts" id="dpb">${ico.list}Parts</button></div>
  <div class="sign" id="dsign"><div><p class="state" id="dstate">${h(msg||'')}</p><p class="big" id="dbig" dir="auto"></p><p class="ar" id="dar" dir="rtl" lang="ar"></p></div></div>
  <div id="dparts" hidden></div>
  <div class="mid"><canvas id="lane" aria-hidden="true"></canvas>
  <div class="seek" id="dseek"></div><div class="times"><span id="dt0">0:00</span><span id="dleft"></span><span id="dt1"></span></div>
  <div class="mini"><button data-a="dback">${ico.again}10 seconds back</button><button data-a="dslow" id="dslow" aria-pressed="false">Slower</button><button data-a="dfwd">10 seconds ahead</button></div></div>
  <div class="ctl"><button data-a="dagain">${ico.again}Say again</button><button class="pp" data-a="dtoggle" id="dpp">${ico.pause}Pause</button><button data-a="dnext">${ico.next}Skip</button></div></div>`;
  lastPP=null;
  if(D)D.bar=seekBar($('#dseek'),{dur:()=>D&&D.line?D.dur:0,move:t=>{if(D){D.scrub=t;paint()}},done:t=>{if(!D)return;if(t==null){D.scrub=null;paint()}else cmd.seek(t,D.over);if(D)D.over=false}});
  // the moving lane can be pulled too, like a tape
  const c=$('#lane');let x0=null,t0=0;
  c.addEventListener('pointerdown',e=>{if(!D||!D.P)return;x0=e.clientX;t0=D.P.time();try{c.setPointerCapture(e.pointerId)}catch(x){}});
  c.addEventListener('pointermove',e=>{if(x0==null||!D||Math.abs(e.clientX-x0)<4&&D.scrub==null)return;D.scrub=Math.max(0,Math.min(D.dur,t0-(e.clientX-x0)/(c.clientWidth/12)));paint()});
  const end=e=>{if(x0==null)return;x0=null;if(D&&D.scrub!=null){if(e.type==='pointerup'){cmd.seek(D.scrub,D.over);D.over=false}else{D.scrub=null;paint()}}};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
}
const KIND={teach:'Your teacher',drill:'Sentence',talkline:'Conversation',talk:'Conversation',new:'New phrase',recall:'From memory',shadow:'Shadowing',read:'Text',coach:'Start'};
function parts(show){
  const box=$('#dparts');if(!box||!D||!D.line)return;box.hidden=!show;$('#dsign').hidden=show;$('#dpb').innerHTML=ico.list+(show?'Close the list':'Parts');if(!show){box.innerHTML='';return}
  const now=D.line[E.at(D.line,D.P.time())].u,first={};D.line.forEach(s=>{if(first[s.u]===undefined||!first[s.u].show&&s.show)first[s.u]=Object.assign({},s,{t0:first[s.u]?first[s.u].t0:s.t0})});
  box.innerHTML=D.pl.units.filter(u=>first[u.i]&&first[u.i].show).map(u=>{const s=first[u.i];return `<button data-a="dgo" data-t="${s.t0}" ${u.i===now?'aria-current="true"':''}><span class="tm">${mmss(s.t0)}</span><span class="pt"><small>${s.show.who?h(s.show.who==='N'?'Text':s.show.who):KIND[u.kind]||''}</small><span dir="auto">${h(s.show.big.replace(/_/g,' '))}</span></span></button>`}).join('');
  const c=box.querySelector('[aria-current]');if(c)box.scrollTop=c.offsetTop-box.offsetTop-80;
}
let lastPP=null;
function paint(){
  if(!D||!D.P)return;const sc=D.scrub!=null,s=D.line[sc?E.at(D.line,D.scrub):D.i<0?E.at(D.line,D.P.time()):D.i],on=D.P.playing();
  const st=$('#dstate');if(!st)return;
  $('#dsign').classList.toggle('go',!!s.turn);
  st.textContent=sc?mmss(D.scrub):!on?'Paused':s.turn?(s.open?'Speak now, keep going':s.show&&s.show.arb?'Say it in English':'Your turn, say it'):s.show&&s.show.arb&&!s.show.cue?'Your teacher':s.show&&s.show.with?'Say it together with the voice':s.show&&s.show.who?s.show.who:s.show&&s.show.cue?'How do you say this?':'Listen';
  const b=$('#dbig');if(s.show){b.textContent=s.show.big.replace(/_/g,' ');b.classList.toggle('long',s.show.big.length>42);const x=$('#dar'),sub=s.show.sub;x.dir=sub?'ltr':'rtl';x.classList.toggle('ar',!sub);x.textContent=sub||(S.set.ar&&s.show.ar?s.show.ar:'')}
  if(lastPP!==on||!$('#dpp').dataset.k){lastPP=on;$('#dpp').dataset.k=1;$('#dpp').innerHTML=on?ico.pause+'Pause':ico.play+'Play'}
  const nt=sc?D.scrub:D.P.time();D.bar&&!sc&&D.bar.show(nt);$('#dt0').textContent=mmss(nt);$('#dt1').textContent=mmss(D.dur);$('#dslow').setAttribute('aria-pressed',!!D.slow);
  $('#dleft').textContent=Math.max(1,Math.ceil((D.dur-nt)/D.P.rate/60))+' min left';
}
function loop(){
  if(!D)return;if(D.live)follow();
  const c=$('#lane');if(c&&document.visibilityState==='visible'){
    const W=c.clientWidth,H=c.clientHeight,r=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(W*r)){c.width=Math.round(W*r);c.height=Math.round(H*r)}
    const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,W,H);
    const t=D.scrub!=null?D.scrub:D.P.time(),px=W/12,x0=W*.28,y=H/2;
    for(let i=E.at(D.line,Math.max(0,t-4));i<D.line.length;i++){const s=D.line[i],a=x0+(s.t0-t)*px,b=x0+(s.t1-t)*px;if(a>W)break;
      if(s.k==='clip'){g.fillStyle='#fff';g.fillRect(a,y-5,Math.max(2,b-a-3),10)}
      else if(s.turn){g.strokeStyle='#4FD08F';g.lineWidth=3;g.strokeRect(a+2,y-11,Math.max(2,b-a-7),22)}}
    g.fillStyle='#F5C400';g.fillRect(x0-2,0,4,H);
  }
  const sec=Math.floor(D.P.time());if(sec!==D.sec&&D.scrub==null&&document.visibilityState==='visible'){D.sec=sec;paint()}
  D.raf=setTimeout(()=>requestAnimationFrame(loop),matchMedia('(prefers-reduced-motion:reduce)').matches?250:16);
}
function closeDrive(){drv.hidden=true;app.inert=nav.inert=false;drv.innerHTML='';document.body.style.overflow='';wake(false);
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=null;['play','pause','previoustrack','nexttrack','seekto'].forEach(a=>navigator.mediaSession.setActionHandler(a,null))}catch(e){}}}
function finish(done){
  if(!D)return;const d=D;if(d.P){const u=d.line[Math.max(0,d.i)];if(done&&u){const it=d.pl.units[u.u].item;if(it)d.heard[it]=(d.heard[it]||0)+1}}
  if(done&&d.P&&d.i>=0)for(let k=d.i;k<d.line.length;k++)if(d.line[k].turn)d.said.add(k);
  if(d.line)for(const r of d.opt.read||[]){const l=d.line.filter(x=>x.k==='clip'&&x.id.startsWith('rd-'+r.id+'.'));if(l.filter(x=>d.clips&&d.clips.has(x.id)).length>=l.length*.6){S.read[r.id]=S.read[r.id]||Date.now();d.rd=r.id}}
  D=null;clearTimeout(d.raf);quiet();if(d.P)d.P.stop();closeDrive();
  const ids=Object.keys(d.heard);S.pend={ids,asked:[...d.asked]};settleHeard();
  // an accent workout counts when you spoke in at least 60 percent of its gaps
  const all={},did={};if(d.line)d.line.forEach((x,k)=>{const q=d.pl.units[x.u].part;if(q&&x.turn){all[q]=(all[q]||0)+1;if(d.said.has(k))did[q]=(did[q]||0)+1}});
  d.acc=Object.keys(all).filter(q=>q.startsWith('acc:')&&(did[q]||0)>=all[q]*.6).map(q=>q.slice(4));d.les=null;
  const lp=keepPlace(d,done);if(lp&&lp.end){if(lp.ok)d.les=lp.id;else toast('You skipped much of this lesson, so it starts again next time.')}
  d.acc.forEach(a=>S.acc.done[a]=S.acc.done[a]||Date.now());
  S.check=S.check.slice(-40);if(d.pl.units.some(u=>u.kind==='talk')&&done)S.dlg++;
  save();
  if(d.opt.back)go(...d.opt.back);else go('after',{rd:d.rd||null,n:ids.length,said:d.said.size,les:d.les||null,part:lp&&!lp.end?{id:lp.id,pc:Math.round(((S.course.at[lp.id]||{}).p||0)*100)}:null,spk:Math.round([...d.said].reduce((a,k)=>a+d.line[k].d,0)/60)});
}

/* ---------- microphone ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let srBad=!SR,srNet=false,srUsed=0,srNow=null;
addEventListener('online',()=>{if(srNet)srNet=srBad=false});
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
/* stopping early can trigger the iPhone bug, so there it is done only when the screen is left */
const unlisten=left=>{const r=srNow;if(r&&(left||!IOS)){srNow=null;try{r.abort()}catch(e){}if(r.done)r.done({fail:'quiet'})}}; // leaving is not a fault of the recognition, so its watchdog ends here
/* iPhone bug (WebKit 321436): recognition can hang with no result and no error. A short spoken "Go" right before
   start() and never calling stop() early works around it; the watchdog switches to Record and compare. */
async function listen(maxMs){
  if(srBad)return {fail:SR?'stuck':'none'};
  if(IOS||srUsed)await speak('Go',1.1);
  srUsed++;
  return new Promise(res=>{
    let fin=false,last='',r;const end=v=>{if(!fin){fin=true;if(srNow===r)srNow=null;clearTimeout(w);clearTimeout(w2);res(v)}};
    const w=setTimeout(()=>{if(last)end({text:last,alts:[last]});else{srBad=true;end({fail:'stuck'})}},maxMs+6000),
      w2=setTimeout(()=>{if(last)end({text:last,alts:[last]})},maxMs+1500);
    try{r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=false;r.maxAlternatives=4;
      r.onresult=e=>{let t='',f=false,a=[];for(const x of e.results){t+=x[0].transcript+' ';if(x.isFinal){f=true;for(let i=0;i<x.length;i++)a.push(x[i].transcript)}}
        last=t.trim();const live=$('#heard');if(live)live.textContent=last;if(f)end({text:last,alts:e.results.length===1?a:[last]})};
      r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){srBad=true;end({fail:'denied'})}else if(e.error==='no-speech')end({fail:'quiet'});else if(e.error==='network'&&!last){srNet=srBad=true;end({fail:'net'})}else if(e.error!=='aborted')end(last?{text:last,alts:[last]}:{fail:'quiet'})};
      r.onend=()=>end(last?{text:last,alts:[last]}:{fail:'quiet'});
      r.done=end;r.start();srNow=r;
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

/* ---------- videos of yourself, kept on this phone ---------- */
const VDB={open:()=>new Promise((ok,no)=>{const r=indexedDB.open('sa-video',1);r.onupgradeneeded=()=>{r.result.createObjectStore('v',{keyPath:'id'});r.result.createObjectStore('m',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
  async tx(m,f){const db=await this.open();try{return await new Promise((ok,no)=>{const t=db.transaction(['v','m'],m),q=f(t.objectStore('v'),t.objectStore('m'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}finally{db.close()}},
  put(o){const m=Object.assign({},o,{mb:o.buf.byteLength/1e6});delete m.buf;return this.tx('readwrite',(v,k)=>{v.put(o);return k.put(m)})},
  all(){return this.tx('readonly',(v,k)=>k.getAll())},get(id){return this.tx('readonly',v=>v.get(id))},del(id){return this.tx('readwrite',(v,k)=>{v.delete(id);return k.delete(id)})}};
const vUrl=v=>URL.createObjectURL(new Blob([v.buf],{type:v.type}));

/* ---------- views ---------- */
let view='today',arg=null,leave=null;
const onLeave=f=>{const o=leave;leave=f;if(o)o()};
const TABS=[['today','Today',ico.road],['course','Course',ico.cap],['stories','Stories',ico.pages],['speak','Practice',ico.mic],['library','Words',ico.book],['progress','Progress',ico.chart]];
const PARENT={topic:'stories',read:'stories',after:'today',check:'today',settings:'progress',help:'today',drill:'speak',dialogue:'speak',talk:'speak',ai:'speak',sprint:'speak',gap:'speak',builder:'speak',ear:'speak',level:'course',lesson:'course',fromar:'course',accent:'course',unit:'course',match:'course',fast:'speak',meter:'progress',exam:'course',video:'course',videos:'progress',voices:'course',pack:'library',own:'library',item:'library'};
function go(v,a=null,push=true){
  if(leave){const f=leave;leave=null;f()}
  if(v==='item'&&item(a)&&item(a).rd){v='read';a=item(a).rd}
  unlisten(true);hush();if(rec)recStop();view=v;arg=a;draw();scrollTo(0,0);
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
/* fetch the voices of the next drive while there is internet, so the car can start without it */
let ahead=0;function prefetch(){clearTimeout(ahead);ahead=setTimeout(async()=>{if(D||demo||!curPlan||view!=='today'||(navigator.connection&&navigator.connection.saveData))return;const pl=curPlan;
  for(const k of new Set(pl.steps.filter(x=>x.k==='clip'&&hasClip(x.id)).map(x=>ix()[x.id][0]))){if(D||pl!==curPlan)return;try{await getPack(k)}catch(e){return}}},2500)}
const after={today(){applyUpdate();prefetch()}};
const MODES=[['course','Course'],['mixed','Mixed'],['accent','Accent'],['shadow','Shadow'],['dialogue','Talks'],['own','Mine']];
const MODEINFO={course:'Pick the time you have. The lesson stops at a good point and continues next time.',mixed:'New phrases and old ones from memory. Longer drives end with a conversation.',accent:'One accent skill at a time: words, then sentences, slow to fast.',shadow:'Repeat whole sentences until you speak together with the voice.',dialogue:'Meetings and calls. First you repeat, then you answer.',own:'Your own words. Uses the phone voice, so the screen stays on.'};
let curPlan=null;
const nameOf=(l,v)=>l.find(x=>x[0]===v)[1],voiceLink=()=>link('Choose the voices',`Teacher: ${nameOf(TV,vt())}. English: ${nameOf(EV,ve())}.`,'data-a="go" data-v="voices"',ico.ear);
const saveBtn=()=>`<button class="btn main wide" data-a="offline" ${saving?"disabled":""}>${saving?"Saving your voices":"Save my voices on this phone ("+mb(myPacks())+" MB)"}</button>`;
const RK={words:'Words of the topic',talk:'Conversation',story:'Story',web:'From the web'},LVN=['','Easy','Medium','Strong'];
const readPlan=(l,say)=>E.plan({mode:'reads',reads:l,say,gap:S.set.gap},clipSec),readMin=r=>Math.max(1,Math.round(r.lines.reduce((a,_,n)=>a+clipSec(`rd-${r.id}.${n}`)+.4,0)/60));
const readRow=r=>`<button class="item" data-a="go" data-v="read" data-x="${r.id}"><span class="t"><b>${h(r.t)}</b>${S.set.ar?`<span class="ar" lang="ar" style="text-align:left">${h(r.ar)}</span>`:''}<span>${RK[r.k]}, ${readMin(r)} min, ${LVN[r.lv].toLowerCase()}</span></span>${S.read[r.id]?ico.tick:ico.go}</button>`;
const V={
stories(){const n=nextRead(),w=READS.filter(r=>r.k==='web');return `<h1>Stories</h1><p class="soft">Read, tap any sentence to hear it, then tell it in your own words.</p>
  ${n?`<section class="sign"><div><p style="margin:0 0 4px">${h(n.tp.t)}</p><p class="big">${h(n.t)}</p>${ar(n.ar)}<button class="btn paint wide mt" data-a="go" data-v="read" data-x="${n.id}">Open it</button></div></section>`:'<div class="note">You finished all of them. Read one again, and tell it without looking.</div>'}
  <h2>Topics</h2><div class="list">${TOPICS.map(t=>link(t.t,`${t.d} ${t.reads.filter(r=>S.read[r.id]).length} of ${t.reads.length} done.`,`data-a="go" data-v="topic" data-x="${t.id}"`)).join('')}</div>
  <h2>True stories and texts from the web</h2><p class="soft small">From public sources, with a link to each one.</p><div class="list">${w.map(readRow).join('')}</div>`},
topic(id){const t=TOPICS.find(x=>x.id===id),m=Math.round(readPlan(t.reads).dur/60);return `${back('Stories','stories')}<h1>${h(t.t)}</h1>${ar(t.ar)}<p class="mt">${h(t.d)}</p>
  <div class="list mt">${t.reads.map(readRow).join('')}</div>
  <h2>In the car</h2><button class="btn yes wide" data-a="hearAll" data-x="${id}">${ico.play}Listen to all, ${m} min</button><p class="soft small mt">You can lock the phone, pause, or go back to any part.</p>`},
read(id){const r=RD[id],nx=READS[READS.indexOf(r)+1],has=keepIds(r).every(i=>mem(i)&&mem(i).l),ps=[];r.lines.forEach((l,n)=>{if(!n||l[2])ps.push({w:l[0],s:[]});ps[ps.length-1].s.push([n,l[1]])});
  return `${back(r.tp.t,'topic',r.tp.id)}<h1>${h(r.t)}</h1>${ar(r.ar)}<p class="soft mt">${RK[r.k]}, ${readMin(r)} min, ${LVN[r.lv].toLowerCase()}</p>${ar(r.g)}
  <div class="row mt"><button class="btn" data-a="rhide" id="rh" aria-pressed="false">Listen without the text</button><button class="btn" data-a="readCar" data-x="${id}">${ico.road}Repeat it in the car</button></div>
  <article id="txt" class="txt" lang="en" dir="ltr">${ps.map(p=>`<p${p.w==='N'?'':` class="sp${p.w==='You'?' me':''}"`}>${p.w==='N'?'':`<em>${h(p.w)}</em>`}${p.s.map(([n,t])=>`<span class="s" data-n="${n}">${keyMark(t,r.keep)}</span>`).join(' ')}</p>`).join('')}</article>
  ${r.src?`<p class="soft small">${h(r.src)} <a href="${h(r.url)}" target="_blank" rel="noopener noreferrer">Open the source</a></p>`:''}
  <h2>Phrases to keep</h2><div class="list">${r.keep.map((k,j)=>`<button class="say" data-a="say" data-x="rdk-${id}-${j}.p"><span><b>${h(byId[`rdk-${id}-${j}`].p)}</b><span class="ar" style="display:block;color:var(--soft);text-align:left" lang="ar" dir="rtl">${h(k[1])}</span></span></button>`).join('')}</div>
  <button class="btn wide mt" data-a="keep" data-x="${id}" ${has?'disabled':''}>${has?'These are in your reviews':'Add these five to my reviews'}</button>
  <h2>Did you get it?</h2><div id="rq"></div>
  <h2>Now you tell it</h2><p>${h(r.tell)}</p><div id="rt"></div>
  ${nx?`<h2>Next</h2><div class="list">${readRow(nx)}</div>`:''}<div class="rpad"></div>
  <div id="rp"><div class="seek" id="rseek"></div><div class="rc"><span class="tm" id="rtm">0:00</span><button data-a="rprev" aria-label="Sentence before">${ico.again}</button><button class="pp" data-a="rplay" id="rpp" aria-label="Listen">${ico.play}</button><button data-a="rnext" aria-label="Next sentence">${ico.next}</button><button data-a="rrate" id="rrt" aria-label="Speed 1">1x</button></div></div>`},
today(){
  const st=S.set,lt=light();curPlan=buildPlan();const s=summary(curPlan),ck=S.check.filter(item).length,d=S.days[E.dayKey()]||{min:0,say:0},du=due().length;
  const u=st.mode==='course'?nextUp():null,ac=st.mode==='accent'?accQueue()[0]:null,legs=[];if(u){legs.push(['You speak',`${s.spk} of ${s.min} min`]);const pt=curPlan.part;if(pt&&pt.to<pt.n)legs.push(['Left for next time',`${Math.max(1,Math.round(pt.left/60))} min`]);if(s.rv)legs.push(['Then review',s.rv])}else if(ac){legs.push(['You speak',`${s.spk} of ${s.min} min`])}else{if(s.nw)legs.push(['New phrases',s.nw]);if(s.rv)legs.push(['From memory',s.rv]);if(s.sh)legs.push(['Sentences to shadow',s.sh]);if(s.tk)legs.push(['Conversations',s.tk]);legs.push(['Times you speak',s.turns])}
  return `<h1>${d.min>=1?`${Math.round(d.min)} minutes done today`:'Ready for the road'}</h1>
  <p class="soft">${E.streak(S.days)?`${E.streak(S.days)} ${E.streak(S.days)===1?'day':'days'} in a row.`:needsScreen()?'Start, and answer out loud.':'Start a drive, lock the phone, and answer out loud.'}</p>
  <section class="sign"><div>
    ${u?`<p style="margin:0 0 4px">Level ${u.v.n}, ${u.les?`lesson ${u.les.no} of 5`:'exam practice'}</p><h2 class="big" style="margin:0">${h(u.les?u.les.title:u.v.title)}</h2>${ar(u.les?u.les.ar:'جمل من الليفل كله قبل الامتحان')}${u.les&&place(u.les)?`<div class="meter" style="margin:12px 0 0;background:rgba(255,255,255,.35)"><i style="background:#fff;width:${Math.round((S.course.at[u.les.id].p||0)*100)}%"></i></div>`:''}`:ac?`<p style="margin:0 0 4px">Accent</p><h2 class="big" style="margin:0">${h(ac.title)}</h2>${ar(ac.ar)}`:`<h2 class="big" style="margin:0">Drive, ${s.min} min</h2>`}
    <ul class="legs">${legs.map(l=>`<li><span>${l[0]}</span><b>${l[1]}</b></li>`).join('')}</ul>
    <div class="mt nums">${pick('min',[5,10,15,20,30,45].map(n=>[n,n]),st.min)}</div>
    <div class="mt six">${pick('mode',MODES,st.mode)}</div>
    <p class="small">${MODEINFO[st.mode]}</p>
    <button class="btn paint wide mt" data-a="drive">${ico.play}${u?(u.les?(place(u.les)?'Continue the lesson':'Start the lesson'):'Start practice'):ac?'Start the workout':'Start driving'}</button></div></section>
  <div class="list">${link('Not in the mood? A few light minutes',`${lt.name}. It keeps your days in a row.`,'data-a="light"',ico.play)}${S.set.vt||S.set.ve?'':voiceLink()}</div>
  ${u&&u.exam&&!u.all?`<div class="note"><b>Level ${u.v.n} lessons are done.</b><p class="mt">When you are parked, take the speaking exam to open the next level.</p><button class="btn main" data-a="go" data-v="exam" data-x="${u.v.n}">Open the exam</button></div>`:''}${st.mode==='course'&&needsScreen()?`<div class="note">The teacher uses your phone's Arabic voice for now, so keep the screen on during lessons. The other modes play with the phone locked.</div>`:''}
  ${S.seen?'':`<div class="note"><b>In the car</b><p class="mt">${needsScreen()?'Press start before you move and leave the phone in its holder.':'Press start before you move, then lock the phone. The sound keeps going.'}</p><p>The <b>previous</b> button on your steering wheel or headphones means say again. <b>Next</b> means skip. <b>Pause</b> stops the voice.</p><p class="ar" lang="ar">دوس ابدأ قبل ما تتحرك${needsScreen()?'':' واقفل الشاشة'}. زرار «السابق» في الدركسيون يعني قول تاني، و«التالي» يعني عدّي.</p><button class="btn" data-a="seen">Got it</button></div>`}
  <h2>When you are parked</h2><div class="list">
  ${ck?link(`Check the ${ck} from your last drive`,'Two minutes. This is what makes them stay.','data-a="go" data-v="check" data-x="drive"',ico.again):''}
  ${link(du?`Review ${du} due today`:'Nothing due for review',du?'Recall it, then see the answer.':'Practice any phrase you already started.','data-a="go" data-v="check" data-x="due"',ico.book)}
  ${link('Say it and get checked','The phone listens and shows the words you missed.','data-a="go" data-v="drill"',ico.mic)}
  ${link('Fast answers','Answer before you have time to translate. It times you.','data-a="go" data-v="fast"',ico.game)}
  ${link('Play a quick game','One minute, against the clock.','data-a="go" data-v="speak"',ico.game)}
  ${link('How it works','The method, the car buttons, the microphone.','data-a="go" data-v="help"',ico.ear)}</div>`},
after(x){if(x&&x.rd&&!x.les&&!x.part){const r=RD[x.rd];return `<h1>You heard a whole story</h1><p>${h(r.t)}. When you are parked, tell it in your own words for one minute.</p><div class="row mt"><button class="btn yes" data-a="go" data-v="read" data-x="${r.id}">Open the story</button><button class="btn" data-a="go" data-v="today">Later</button></div>`}
  return `<h1>${x&&x.part?'Your place is saved':x&&x.les?'Lesson done':x&&x.said?`You spoke ${x.said} times`:'Drive ended'}</h1>${x&&x.les?`<p>${h(LES[x.les].title)}. You spoke for about ${Math.max(1,x.spk)} ${x.spk>1?'minutes':'minute'}, ${x.said} times.</p>`:''}${x&&x.part?`<p>${x.part.pc}% of ${h(LES[x.part.id].title)} is done. Next time the teacher continues from here.</p><p><button class="btn" data-a="more">Five more minutes now</button></p>`:''}<p class="soft">${x&&x.n?`${x.n} phrases heard. Can you still say them without help?`:x&&x.said>9?'Now use one of those sentences today, out loud.':'Too short to count. Start again whenever you like.'}</p>
  <div class="row mt">${S.check.length?`<button class="btn yes" data-a="go" data-v="check" data-x="drive">Check them now</button>`:''}<button class="btn" data-a="go" data-v="today">Later</button></div>
  <div class="note mt" ${S.check.length?'':'hidden'}>Still driving? Leave this for later. It waits for you on the Today page.</div>`},
course(){const u=nextUp();if(!LV.length)return '<h1>Course</h1><p>The lessons are not ready yet.</p>';
  return `<h1>Course</h1><p class="soft">Eight levels, five lessons each. Every level ends with a spoken exam and a video of you.</p>
  ${u?`<section class="sign"><div><p style="margin:0 0 4px">${u.all?'All levels passed':`Level ${u.v.n}, ${u.les?`lesson ${u.les.no} of 5`:'exam'}`}</p><p class="big">${h(u.les?u.les.title:u.v.title)}</p>${ar(u.les?u.les.ar:u.v.ar)}<button class="btn paint wide mt" data-a="go" data-v="${u.les?'lesson':'exam'}" data-x="${u.les?u.les.id:u.v.n}">${u.les?'Open the lesson':'Open the exam'}</button></div></section>`:''}
  <div id="d1"></div>
  <h2>Voices</h2><div class="list">${voiceLink()}</div>
  <h2>Accent</h2><div class="list">${link('Accent program',`${ACC.filter(x=>S.acc.done[x.id]).length} of ${ACC.length} workouts done. Made for Egyptian speakers.`,'data-a="go" data-v="accent"',ico.ear)}</div>
  <h2>Levels</h2><div class="list">${LV.map(v=>{const n=lvDone(v),p=passed(v.n);return `<button class="item" data-a="go" data-v="level" data-x="${v.n}"><span class="count" style="width:26px;font-size:24px">${v.n}</span><span class="t"><b>${h(v.title)}</b>${S.set.ar?`<span class="ar" lang="ar" style="text-align:left">${h(v.ar)}</span>`:''}<span>${p?'Passed':open(v.n)?`${n} of 5 lessons`:`Opens after level ${v.n-1}`}</span></span>${p?ico.tick:ico.go}</button>`}).join('')}</div>`},
level(n){const v=lvl(+n),o=open(v.n),x=S.course.exam[v.n]||{};return `${back('Course','course')}<h1>Level ${v.n}: ${h(v.title)}</h1>${ar(v.ar)}
  ${o?'':`<div class="note"><b>This level opens after you pass level ${v.n-1}.</b><p class="mt">If the earlier levels are too easy, you can start here.</p><button class="btn" data-a="startAt" data-x="${v.n}">Start from level ${v.n}</button></div>`}
  <h2>After this level</h2><ul class="can ar" lang="ar" dir="rtl">${v.can.map(c=>`<li>${h(c)}</li>`).join('')}</ul>
  <h2>Lessons</h2><div class="list">${v.lessons.map(l=>`<button class="item" data-a="go" data-v="lesson" data-x="${l.id}"><span class="t"><b>${h(l.title)}</b>${S.set.ar?`<span class="ar" lang="ar" style="text-align:left">${h(l.ar)}</span>`:''}</span>${S.course.done[l.id]?ico.tick:ico.go}</button>`).join('')}</div>
  <h2>Exam</h2><div class="list">${link('Say ten sentences',x.p1!=null?`Best: ${x.p1} of 10. You need 8.`:'From Arabic to English, out loud. You need 8.',`data-a="go" data-v="exam" data-x="${v.n}"`,ico.mic)}
  ${link('Video of yourself',x.p2!=null?`Your score: ${x.p2} of 5. You need 4.`:`Speak to the camera for ${v.exam.sec} seconds, then watch it. You need 4 of 5.`,`data-a="go" data-v="video" data-x="${v.n}"`,ico.cam)}</div>
  ${o&&v.n!==S.course.from&&!(nextUp()&&nextUp().v.n===v.n)?`<div class="mt"><button class="btn" data-a="startAt" data-x="${v.n}">Continue the course from level ${v.n}</button></div>`:''}`},
lesson(id){const l=LES[id],pl=lessonPlan(l),pc=place(l),m=Math.round(pl.dur/60),k=Math.round(E.speakSec(pl.steps)/60),c='crs-'+id,tap=(cid,t,q)=>`<button class="say" data-a="say" data-x="${cid}"><span dir="ltr">${h(t)}${q?`<span class="ar" style="display:block;color:var(--soft);text-align:left" lang="ar" dir="rtl">${h(q)}</span>`:''}</span></button>`;
  return `${back('Level '+l.lv,'level',l.lv)}<h1>${h(l.title)}</h1>${ar(l.ar)}<p class="mt">${pc?`${m} minutes left. `:`${m} minutes. `}You speak for ${k} of them.${S.course.done[id]?' You finished this one.':''}</p>
  <button class="btn yes wide" style="min-height:64px;font-size:20px" data-a="lesson" data-x="${id}">${ico.play}${pc?'Continue the lesson':'Start the lesson'}</button>${pc?`<button class="btn wide mt" data-a="over" data-x="${id}">Start again from the beginning</button>`:''}
  <p class="soft small mt">You can stop at any moment. Your place is saved.</p>
  <button class="btn wide mt" data-a="go" data-v="fromar" data-x="${id}">${ico.mic}Say its sentences and get checked</button>
  <h2>Inside the lesson</h2><p class="soft small">Tap anything to hear it.</p>
  ${l.teach.map((t,n)=>`<div class="list mt">${tap(`${c}.p${n}`,t.p).replace('class="say"','class="say lead"')}${t.drills.map((d,j)=>tap(`${c}-d${n*3+j}.p`,d.en,d.ar)).join('')}</div>`).join('')}
  <h2>The conversation</h2><p class="soft">${h(l.talk.who)}</p><div class="list">${l.talk.lines.map((x,i)=>tap(`${c}.k${i}`,x[0]==='T'?x[1]:x[2]).replace('<span dir','<em>'+(x[0]==='T'?'Them':'You')+'</em><span dir')).join('')}</div>
  <h2>Speak alone</h2><p><b>${h(l.free.en)}</b></p><p>${l.free.model.map(h).join(' ')}</p>`},
accent(){const q=accQueue()[0];return `${back('Course','course')}<h1>Accent program</h1><p>24 short workouts, in the order that makes the biggest difference for Egyptian speakers: rhythm and stress first, then single sounds. The goal is an accent that is clear and easy to follow at full speed.</p>
  <div class="list">${ACC.map((u,i)=>`<button class="item" data-a="go" data-v="unit" data-x="${u.id}"><span class="count" style="width:30px">${i+1}</span><span class="t"><b>${h(u.title)}</b>${S.set.ar?`<span class="ar" lang="ar" style="text-align:left">${h(u.ar)}</span>`:''}</span>${S.acc.best[u.id]?`<span class="count">${S.acc.best[u.id]}%</span>`:''}${S.acc.done[u.id]?ico.tick:ico.go}</button>`).join('')}</div>`},
unit(id){const u=unit(id),pl=unitPlan(u),c='acc-'+id;return `${back('Accent program','accent')}<h1>${h(u.title)}</h1>${ar(u.ar)}
  ${u.why.concat(u.how).map(t=>`<p class="ar" lang="ar" dir="rtl">${h(t)}</p>`).join('')}
  <button class="btn yes wide" style="min-height:64px;font-size:20px" data-a="workout" data-x="${id}">${ico.play}Start the workout, ${Math.round(pl.dur/60)} min</button>
  <button class="btn wide mt" data-a="go" data-v="match" data-x="${id}">${ico.mic}Match the voice and get measured</button>
  <h2>Words</h2><div class="opts" style="grid-template-columns:1fr 1fr">${u.words.map((w,i)=>`<button class="opt" data-a="say" data-x="${c}.o${i}">${wordMark(u,u.mark[i])}</button>`).join('')}</div>
  <h2>Sentences</h2><p class="soft small">Big letters are the beats. Everything between them is quick.</p><div class="list">${u.lines.concat(u.test).map((l,i)=>`<button class="say" data-a="say" data-x="${c}.l${i===6?'z':i}"><span class="beat">${stress(l.m)}</span></button>`).join('')}</div>
  <div class="note ar" lang="ar" dir="rtl" style="border-left:0;border-right:6px solid var(--lane)">${u.tip.map(h).join(' ')}</div>`},
match(id){return `${back('Workout','unit',id)}<div id="mt"></div>`},
fast(){return `${back('Practice','speak')}<div id="fs"></div>`},
meter(){return `${back('Progress','progress')}<div id="me"></div>`},
fromar(id){return `${back('Lesson','lesson',id)}<div id="fa"></div>`},
exam(n){return `${back('Level '+n,'level',n)}<div id="fa"></div>`},
video(n){return `${back(n==='day1'?'Course':'Level '+n,n==='day1'?'course':'level',n==='day1'?'':n)}<div id="vd"></div>`},
videos(){return `${back('Progress','progress')}<h1>My videos</h1><p class="soft">They stay on this phone only. Deleting the app deletes them, so save the ones you want to keep.</p><div id="vl"></div>`},
check(k){return `${back('Today','today')}<div id="ck"></div>`},
speak(){return `<h1>Practice</h1><p class="soft">Do these when you are parked or at your desk.</p>
  <div class="list mt">${link('Say it and get checked','Phrase by phrase, with the words you missed in red.','data-a="go" data-v="drill"',ico.mic)}
  ${link('One minute talk','Answer a question out loud, twice, then hear a model answer.','data-a="go" data-v="talk"',ico.talk)}
  ${link('Free conversation with an AI','Takes your own phrases into Claude or ChatGPT voice.','data-a="go" data-v="ai"',ico.ear)}</div>
  <h2>Speed</h2><div class="list">${link('Fast answers','Ten prompts. It measures how fast you start.','data-a="go" data-v="fast"',ico.game)}
  ${link('Speaking test','45 seconds. Speed, silences, and how you change over time.','data-a="go" data-v="meter"',ico.chart)}</div>
  <h2>Conversations from work</h2><div class="list">${DATA.dialogues.map(d=>link(d.title,`${d.lines.length} lines`,`data-a="go" data-v="dialogue" data-x="${d.id}"`)).join('')}</div>
  <h2>Games</h2><div class="list">
  ${link('Sprint','60 seconds. Read the situation, tap the phrase.','data-a="go" data-v="sprint"',ico.game)}
  ${link('Missing phrase','Hear the sentence with a hole in it, then fill it.','data-a="go" data-v="gap"',ico.book)}
  ${link('Build what you hear','Listen, then put the words in order.','data-a="go" data-v="builder"',ico.ear)}
  ${link('Sharp ear','Pill or bill? The sounds Arabic speakers mix up.','data-a="go" data-v="ear"',ico.ear)}</div>${S.best?`<p class="soft mt">Best sprint: ${S.best}</p>`:''}`},
drill(){return `${back('Practice','speak')}<div id="dr"></div>`},
dialogue(id){const d=DATA.dialogues.find(x=>x.id===id);return `${back('Practice','speak')}<h1>${h(d.title)}</h1>${ar(d.ar)}
  <div class="row mt"><button class="btn main" data-a="role">${ico.mic}Play your part</button><button class="btn" data-a="dlgdrive">${ico.road}Repeat it hands-free</button></div>
  <div id="role"></div><div id="conv"><h2>The conversation</h2><p class="soft small">Tap a line to hear it.</p><div class="list" id="lines">${d.lines.map((l,i)=>`<button class="say ${l[0]===d.you?'me':''}" data-a="line" data-i="${i}"><em>${l[0]===d.you?'You':'Them'}</em><span>${h(l[1])}</span></button>`).join('')}</div>
  <div class="row mt"><button class="btn" data-a="allLines">${ico.play}Play all</button><button class="btn" data-a="allCall">${ico.play}Play as a bad call</button></div></div>`},
talk(){return `${back('Practice','speak')}<div id="tk"></div>`},
ai(){return `${back('Practice','speak')}<h1>Free conversation with an AI</h1><p>This app cannot hold an open conversation by itself, because that needs a paid AI service behind it. The voice mode in Claude or ChatGPT does it well. Copy this text, paste it there, then start voice mode.</p>
  <label class="field">Text to copy<textarea id="prompt" rows="12" readonly>${h(aiPrompt())}</textarea></label><button class="btn main wide" data-a="copy">Copy the text</button><p class="soft small mt">It includes the phrases you are learning now, so the AI pushes you to use them.</p>`},
sprint(){return `${back('Practice','speak')}<div id="gm"></div>`},gap(){return `${back('Practice','speak')}<div id="gm"></div>`},builder(){return `${back('Practice','speak')}<div id="gm"></div>`},ear(){return `${back('Practice','speak')}<div id="gm"></div>`},
library(){const o=ownItems();return `<h1>Words</h1><p class="soft">Whole phrases, because that is how you need them when you speak. Topics marked in use feed your drives.</p>
  <label class="field">Search<input id="q" type="search" placeholder="late, budget, اجتماع" autocomplete="off"></label><div id="found"></div>
  <div class="row"><button class="btn main" data-a="go" data-v="own">Add a phrase you heard</button></div>
  <h2>Topics</h2><div class="list">${(o.length?[{id:'own',title:'My phrases',ar:'جملي',items:o}]:[]).concat(DATA.packs).map(p=>{const n=p.items.filter(i=>mem(i.id)&&mem(i.id).l).length,s=p.items.filter(i=>mem(i.id)&&mem(i.id).l>=4).length;
    return link(p.title,`${p.id==='own'||S.set.focus.includes(p.id)?'In use. ':''}${n} of ${p.items.length} started, ${s} strong`,`data-a="go" data-v="pack" data-x="${p.id}"`)}).join('')}</div>`},
pack(id){const p=id==='own'?{id:'own',title:'My phrases',ar:'جملي',items:ownItems()}:DATA.packs.find(x=>x.id===id),on=S.set.focus.includes(id);
  return `${back('Words','library')}<h1>${h(p.title)}</h1>${ar(p.ar)}${id==='own'?`<div class="row mt"><button class="btn main" data-a="go" data-v="own">Add a phrase</button></div>`:`<div class="row mt"><button class="btn ${on?'':'main'}" data-a="focus" data-x="${id}">${on?'Stop using this topic':'Use this topic in my drives'}</button></div>`}
  <div class="list mt">${p.items.map(row).join('')||'<p class="item">No phrases yet.</p>'}</div>`},
item(id){const i=item(id),m=mem(id)||{l:0};if(!i)return back('Words','library');if(i.rd)return V.read(i.rd);if(i.crs)return V.lesson(i.crs);const nx=m.l?(E.isDue(m)?'Due now':'Next review '+new Date(m.due).toLocaleDateString('en-GB',{day:'numeric',month:'short'})):'Not started';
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
  const mx=Math.max(10,...ds.map(d=>d[1])),tot=Object.values(S.days).reduce((a,d)=>[a[0]+(d.min||0),a[1]+(d.say||0),a[2]+(d.spk||0)],[0,0,0]),wk=ds.reduce((a,d)=>a+d[1],0);
  return `<h1>${wk} minutes this week</h1><p class="soft">${Math.round(tot[0])} minutes in total. You spoke out loud about ${tot[1].toLocaleString('en-US')} times${tot[2]>=1?`, for ${Math.round(tot[2])} minutes`:''}.</p>
  <div class="bars" role="img" aria-label="Minutes per day: ${ds.map(d=>d[0]+' '+d[1]).join(', ')}">${ds.map(d=>`<div><b>${d[1]||''}</b><i style="height:${Math.round(d[1]/mx*90)}px"></i>${d[0]}</div>`).join('')}</div>
  ${fluCard()}
  <h2>How well it sticks</h2><div class="list">${[['Not started',L[0],0],['Learning',L[1],2],['Strong',L[2],4],['Yours for good',L[3],7]].map(x=>`<div class="item"><span class="t"><b>${x[0]}</b></span>${lane(x[2])}<span class="count">${x[1]}</span></div>`).join('')}</div>
  <h2>More</h2><div class="list">${demo?'':link('My videos','Watch your first one and your last one.','data-a="go" data-v="videos"',ico.cam)}${link('Settings','Pause length, speed, offline voices, backup.','data-a="go" data-v="settings"')}
  ${demo?'':link('See an example','The app after three weeks of use.','data-a="demo"')}${link('How it works','The method and the car buttons.','data-a="go" data-v="help"')}</div>`},
settings(){const s=S.set;return `${back('Progress','progress')}<h1>Settings</h1>
  <h2>In the drive</h2><p>Time you get to answer</p>${pick('gap',[['short','Short'],['normal','Normal'],['long','Long']],s.gap)}
  <p class="mt">Speed of the voice</p>${pick('rate',[[.85,'Slower'],[1,'Normal'],[1.15,'Faster'],[1.3,'Fastest']],s.rate)}
  <div class="list mt">${voiceLink()}<label class="sw"><span>Phone-call sound in conversations<br><span class="soft small">Trains you for bad lines in meetings.</span></span><input type="checkbox" data-c="call" ${s.call?'checked':''}></label>
  <label class="sw"><span>Keep the screen on while driving<br><span class="soft small">Not needed. The sound works with the phone locked.</span></span><input type="checkbox" data-c="wake" ${s.wake?'checked':''}></label>
  <label class="sw"><span>Show Arabic meanings</span><input type="checkbox" data-c="ar" ${s.ar?'checked':''}></label></div>
  <h2>Use it without internet</h2><p id="off" class="soft">Checking what is saved on this phone.</p>${saveBtn()}
  <h2>Backup</h2><p class="soft">Your progress lives only on this phone.</p><div class="row"><button class="btn" data-a="export">Save a backup file</button><button class="btn" data-a="import">Restore from file</button></div><input type="file" id="imp" accept=".json,application/json" hidden>
  <p class="soft small mt">Version ${h(DATA.v)}. The voices are synthetic: Kokoro-82M and tiny-voca Egyptian, both Apache 2.0. Typeface: Fira Sans, OFL.</p>`},
voices(){const row=(k,[v,t,a],on)=>`<div class="voice" ${on?'data-on':''}><button class="hear" data-a="hear" data-v="${v}" aria-label="Hear the ${h(t)}">${ico.play}</button><span class="t"><b>${h(t)}</b><span class="ar" lang="ar">${h(a)}</span></span><button class="btn" data-a="voice" data-k="${k}" data-v="${v}" aria-pressed="${on}" aria-label="Use the ${h(t)}">${on?ico.tick+'In use':'Use'}</button></div>`;
  return `${back('Course','course')}<h1>Choose the voices</h1><p>Every voice says the same words, so you can compare them. Press play, then choose.</p><p class="ar" lang="ar">اسمع كل صوت، واختار اللي ترتاح له. تقدر تغيّره في أي وقت، ومكانك في الدرس مش بيتغيّر.</p>
  <h2>Your teacher</h2><p class="soft">Explains in Arabic.</p><div class="list">${TV.map(v=>row('vt',v,v[0]===vt())).join('')}</div>
  <h2>The English voice you copy</h2><p class="soft">Lessons, work phrases and accent workouts.</p><div class="list">${EV.map(v=>row('ve',v,v[0]===ve())).join('')}</div>
  <button class="btn yes wide mt" data-a="both">${ico.play}Try them together</button><p class="soft small mt">Your teacher asks, you answer in the gap, then the English voice says it.</p>
  <div class="note"><b>Other people keep their own voices.</b><p class="mt">In conversations you hear different men and women on purpose, so you get used to everyone.${ve()[0]==='b'?' One accent workout teaches the American r, so it stays in an American voice.':''}</p></div>
  <h2>Before you drive</h2><p id="off" class="soft">Checking what is saved on this phone.</p>${saveBtn()}`},
help(){return `${back('Today','today')}<h1>How it works</h1>
  <h2>The course</h2><p>Each lesson has one job. Your teacher explains in Arabic, then gives you an Arabic sentence, and you say it in English before you hear it. Then a fast round, a conversation, and one free talk that you do twice. About half of the lesson is your voice.</p><p class="ar" lang="ar">المدرس بيشرح بالعربي، وبعدين يديك الجملة بالعربي وإنت تقولها بالإنجليزي قبل ما تسمعها. آخر كل ليفل امتحان كلام وفيديو ليك.</p>
  <h2>Your time</h2><p>Choose from 5 to 45 minutes before you start. A long lesson is cut at a natural point, and next time the teacher reminds you of two sentences and goes on. Splitting a lesson over two or three days is good for memory, so do not feel bad about it.</p><p class="ar" lang="ar">اختار الوقت اللي عندك. الدرس بيقف عند نقطة طبيعية ويكمل المرة الجاية. ولو مالكش مزاج، دوس على الدقايق الخفيفة.</p>
  <h2>The accent program</h2><p>Each workout trains one thing your listeners notice. Match the voice records you and compares rhythm, tune and speed with the model on your phone. It cannot judge single sounds, so for P, V or TH use your ear and the two recordings.</p>
  <h2>The drive</h2><p>A situation plays. You say the phrase in the gap. Then you hear it and say it again. A new phrase returns after a minute or so, then after longer and longer gaps in the same drive, and again on later days. Trying to remember before you hear the answer is what builds recall.</p>
  <p class="ar" lang="ar">بتسمع موقف، تقول الجملة في السكتة، وبعدين تسمعها وترددها. الجملة الجديدة بترجع لك كذا مرة في نفس المشوار وبعدين في أيام تانية.</p>
  <h2>Buttons in the car</h2><p>Previous on the steering wheel, headphones or lock screen: say again. Next: skip. Play and pause work as usual. Asking for a repeat also tells the app that the phrase is hard, so it comes back sooner.</p>
  <h2>After you park</h2><p>The two minute check asks you to say each phrase and grade yourself honestly. That sets the next review day.</p>
  <h2>The microphone</h2><p>Say it and get checked uses the phone's own speech recognition. It needs internet, and on some iPhone versions it freezes because of a known Apple bug. When that happens the app switches to record and compare. Closing and reopening the app usually brings it back.</p>
  <h2>Safety</h2><p>Research on voice systems in cars found that talking with a machine that must understand you takes more attention than listening. So the drive never waits for you to be understood. In heavy traffic, pause it.</p>`}
};
const needsScreen=()=>!!curPlan&&curPlan.steps.some(x=>x.k==='clip'&&!hasClip(x.id));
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
    const x=q[i];box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><h1 dir="auto">${h(x.cue)}</h1>${ar(x.ar)}<p class="soft mt">Say it out loud, then look.</p>
      <div class="row mt"><button class="btn main" data-b="show">Show the phrase</button><button class="btn fix" data-b="cue" aria-label="Hear the situation">${ico.play}</button></div>`;
    box.onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;
      if(a==='cue')play(x.id+'.q');
      if(a==='show'){play(x.id+'.p');box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><p class="soft" dir="auto">${h(x.cue)}</p><section class="sign"><div><p class="big">${h(x.p)}</p>${ar(x.ar)}</div></section>${x.crs?'':`<p style="font-size:19px">${h(x.s)}</p>`}
        <div class="row"><button class="btn" data-b="p">${ico.play}Phrase</button>${x.crs?'':`<button class="btn" data-b="s">${ico.play}Sentence</button>`}</div>${x.n?`<div class="note">${h(x.n)}</div>`:''}
        <h2>Did you say it?</h2><div class="row"><button class="btn" data-g="0">No</button><button class="btn" data-g="1">With effort</button><button class="btn yes" data-g="2">Yes</button><button class="btn yes" data-g="3">Easily</button></div>`}
      if(a==='p'||a==='s')play(x.id+'.'+a)};
  };
  box.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=+b.dataset.g,x=q[i];if(!(extra&&g>1))mark(x.id,g);else{day().rev++;save()}if(g>1&&!x._re)good++;if(g===0&&!x._re){q.push(Object.assign({},x,{_re:1}))}i++;ask()});
  ask();
};

/* ---------- from Arabic to English, checked ---------- */
function fromArabic(box,q,o){
  let i=0,good=0,tk=0,busy=false,miss=[];onLeave(()=>{tk=-1});const live=n=>n===tk;
  const bar=()=>`<div class="meter"><i style="width:${i/q.length*100}%"></i></div>`;
  function face(){if(i>=q.length){tk++;o.end(good,miss);return}
    const x=q[i];box.innerHTML=`${bar()}<p class="soft">${o.label} ${i+1} of ${q.length}</p><h1 class="ar" lang="ar" dir="rtl" style="font-size:27px">${h(x.cue)}</h1>
      <button class="btn yes wide mt" data-b="mic" style="min-height:72px;font-size:20px">${ico.mic}${srBad?'I said it, show me':'Say it in English'}</button><p id="heard" class="soft mt" aria-live="polite"></p><div class="row"><button class="btn" data-b="q">${ico.play}Hear it in Arabic</button><button class="btn" data-b="pass">I do not know</button></div>${srBad?'<p class="soft small mt">Speech recognition is not answering here, so you judge yourself. Say it out loud first.</p>':''}`}
  function res(c,heard,gave){const x=q[i],ok=c&&c.score>=.7;box.innerHTML=`${bar()}<section class="sign ${ok?'go':''}"><div><p style="margin:0">${c?(ok?'Good':'Compare'):'The sentence'}</p><p class="big" style="font-size:26px">${c?c.words.map(w=>w.ok?h(w.w):`<u>${h(w.w)}</u>`).join(' '):h(x.p)}</p></div></section>${heard?`<p class="soft">I heard: ${h(heard)}</p>`:''}
      <div class="row">${ok?`<button class="btn yes" data-b="ok">Next</button>`:`<button class="btn ${gave&&o.exam?'main':''}" data-b="no">${gave&&o.exam?'Next':'I missed it'}</button>${gave&&o.exam?'':`<button class="btn yes" data-b="ok">${c?'I said it another correct way':'I said it'}</button>`}`}</div><div class="row mt"><button class="btn" data-b="p">${ico.play}Listen</button>${c&&!o.exam?`<button class="btn" data-b="re">${ico.again}Again</button>`:''}</div>`;play(x.id+'.p')}
  const next=ok=>{const x=q[i];if(ok)good++;else miss.push(x);if(mem(x.id)&&mem(x.id).l){if(!ok||E.isDue(mem(x.id)))S.items[x.id]=E.grade(mem(x.id),ok?2:0)}else S.items[x.id]=E.driveMark(mem(x.id),false);day().rev++;save();hush();i++;face()};
  async function mic(){if(busy)return;hush();if(srBad){day().say++;save();res();return}const n=++tk;busy=true;const b=box.querySelector('[data-b=mic]');b.disabled=true;b.innerHTML=ico.mic+'Listening';
    const r=await listen(4500+q[i].p.length*90);if(!live(n))return;busy=false;
    if(r.fail){toast(r.fail==='quiet'?'I did not hear anything. Tap and speak right away.':r.fail==='denied'?'The microphone is blocked. Allow it in your browser settings.':r.fail==='net'?'Speech recognition needs the internet. Judge yourself this time.':'Speech recognition is not answering. Judge yourself this time.');face();return}
    let best=null;for(const a of r.alts.concat(r.text)){const c=E.compare(q[i].p,a);if(!best||c.score>best.score)best=Object.assign(c,{t:a})}day().say++;save();res(best,best.t)}
  box.onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;if(a!=='mic'){tk++;busy=false}
    if(a==='mic'||a==='re'){if(a==='re')face();mic()}if(a==='q'){hush();face();play(q[i].id+'.q')}if(a==='p')play(q[i].id+'.p');if(a==='pass'){hush();res(null,'',true)}if(a==='ok')next(true);if(a==='no')next(false)};
  face();
}
after.fromar=id=>{const q=[...Array(12)].map((_,n)=>byId['crs-'+id+'-d'+n]),box=$('#fa');
  fromArabic(box,q,{label:'Sentence',end:(g,m)=>{onLeave(null);box.innerHTML=`<h1>${g} of ${q.length}</h1><p class="soft">${m.length?'Say these again now. They also come back in your drives.':'Every sentence came out. Try to use one of them today.'}</p>${m.length?`<div class="list">${m.map(x=>`<button class="say" data-a="say" data-x="${x.id}.p"><span>${h(x.p)}</span></button>`).join('')}</div>`:''}<div class="row mt"><button class="btn main" data-a="go" data-v="fromar" data-x="${id}">Do it again</button><button class="btn" data-a="go" data-v="lesson" data-x="${id}">Done</button></div>`}})};
const examState=n=>{const x=S.course.exam[n]||(S.course.exam[n]={});return x},settle=n=>{const x=examState(n);if(x.p1>=8&&x.p2>=4&&!x.pass){x.pass=Date.now()}save();return x};
after.exam=n=>{n=+n;const v=lvl(n),box=$('#fa'),x=S.course.exam[n]||{};
  box.innerHTML=`<h1>Level ${n} exam</h1><p>Two parts, both spoken. Take them on different days if you like.</p><h2>Part one: ten sentences</h2><p>You read ten Arabic sentences from this level and say them in English. You need 8. ${x.p1!=null?`Your best is ${x.p1}.`:''}</p><button class="btn ${x.p1>=8?'':'yes'} wide" data-c1="go">${ico.mic}${x.p1!=null?'Take it again':'Start part one'}</button>
   <h2>Part two: a video of you</h2><p>${v.exam.sec} seconds in front of the camera. Then you watch it and mark five points. You need 4. ${x.p2!=null?`Your best is ${x.p2}.`:''}</p><button class="btn ${x.p1>=8&&!(x.p2>=4)?'yes':''} wide" data-a="go" data-v="video" data-x="${n}">${ico.cam}Open part two</button>${passed(n)?`<div class="note"><b>You passed this level.</b></div>`:''}`;
  box.querySelector('[data-c1]').onclick=()=>fromArabic(box,E.shuffle(lvItems(v)).slice(0,10),{label:'Sentence',exam:true,end:(g,m)=>{onLeave(null);box.onclick=null;const y=examState(n);y.p1=Math.max(y.p1||0,g);settle(n);
    box.innerHTML=`<h1>${g} of 10</h1><p>${g>=8?'Part one passed.':'You need 8. The ones you missed come back in your drives, then try again.'}</p>${passed(n)?doneNote(n):''}${m.length?`<div class="list">${m.map(z=>`<button class="say" data-a="say" data-x="${z.id}.p"><span>${h(z.p)}</span></button>`).join('')}</div>`:''}<div class="row mt"><button class="btn ${g>=8?'yes':''}" data-a="go" data-v="${g>=8&&!passed(n)?'video':'level'}" data-x="${n}">${g>=8&&!passed(n)?'Go to the video':'Back to the level'}</button></div>`}})};
const doneNote=n=>`<section class="sign go"><div><p class="big">Level ${n} passed</p><p>${lvl(n+1)?`Level ${n+1}, ${h(lvl(n+1).title)}, is open.`:'That was the last level. Keep speaking with the drives and an AI partner.'}</p></div></section>`;
after.course=async()=>{const e=$('#d1');try{const a=await VDB.all();if(!e||!e.isConnected||demo)return;if(!a.some(v=>v.lv==='day1'))e.innerHTML=`<div class="note"><b>Record your first day</b><p class="mt">One minute about yourself, no preparation. You will watch it again after a few levels, and that is where you see the difference.</p><button class="btn" data-a="go" data-v="video" data-x="day1">${ico.cam}Record it</button></div>`}catch(x){}};
after.video=n=>{
  const day1=n==='day1',v=day1?null:lvl(+n),X=day1?{ar:['اتكلم عن نفسك دقيقة من غير تحضير. اسمك، شغلك، يومك، وليه عايز تتكلم إنجليزي أحسن.','الغلط مش مهم. ده بس عشان تقارن بيه بعدين.'],q:'Tell me about yourself: your work, your day, and why you want better English.',sec:60,points:null,follow:[],model:[]}:v.exam;
  const box=$('#vd'),cid=day1?null:'crs-x'+n;let st=null,mr=null,t=null,tk=0,buf=[],left=0,url=null,busy=false;
  const off=()=>{clearInterval(t);t=null;if(mr&&mr.state!=='inactive'){mr.onstop=null;try{mr.stop()}catch(e){}}mr=null;if(st)st.getTracks().forEach(k=>k.stop());st=null};
  onLeave(()=>{tk=-1;off();if(url)URL.revokeObjectURL(url)});
  const start=()=>{box.innerHTML=`<h1>${day1?'Your first day':'Your video'}</h1>${X.ar.map(a=>`<p class="ar" lang="ar">${h(a)}</p>`).join('')}<section class="sign"><div><p class="big" style="font-size:25px">${h(X.q)}</p></div></section>${X.follow.length?`<p class="soft">If you run out of words, answer these:</p><p>${X.follow.map(h).join('<br>')}</p>`:''}
    <button class="btn yes wide" style="min-height:64px;font-size:20px" data-b="cam">${ico.cam}Open the camera</button>${cid?`<button class="btn wide mt" data-b="q">${ico.play}Hear the question</button>`:''}<p class="soft small mt">The video stays on this phone. Nobody else sees it.</p>`};
  async function cam(){if(busy||st)return;busy=true;hush();const me=++tk;
    if(!navigator.mediaDevices||!window.MediaRecorder){busy=false;toast('This browser cannot record video. Open the app in Safari or Chrome.');return}
    try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:true});if(me!==tk){s.getTracks().forEach(k=>k.stop());busy=false;return}st=s}catch(e){busy=false;toast('The camera or microphone is blocked. Allow both in your browser settings for this page.');return}
    busy=false;box.innerHTML=`<p style="font-weight:600;font-size:19px">${h(X.q)}</p><video id="pv" class="vid" muted playsinline autoplay></video><p class="clock" id="cl">${X.sec}</p><button class="btn yes wide" data-b="rec">Start recording</button>`;const p=$('#pv');p.srcObject=st;p.play().catch(()=>{})}
  function rec(){if(mr||!st)return;const type=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x));buf=[];
    try{mr=new MediaRecorder(st,Object.assign({videoBitsPerSecond:9e5,audioBitsPerSecond:64e3},type?{mimeType:type}:{}))}catch(e){mr=new MediaRecorder(st)}
    mr.ondataavailable=e=>{if(e.data&&e.data.size)buf.push(e.data)};mr.onstop=saved;mr.start(1000);left=X.sec;const b=box.querySelector('[data-b=rec]');b.dataset.b='stop';b.className='btn main wide';b.innerHTML=ico.stop+'Finish';
    t=setInterval(()=>{left--;const c=$('#cl');if(c)c.textContent=Math.max(0,left);if(left<=-10)stop()},1000)}
  function stop(){clearInterval(t);t=null;if(mr&&mr.state!=='inactive')mr.stop()}
  async function saved(){const me=tk,sec=X.sec-left,blob=new Blob(buf,{type:(mr&&mr.mimeType)||'video/mp4'});mr=null;off();
    if(sec<8){toast('That was very short. Try again and keep talking.');start();return}
    const o={id:'v'+Date.now(),lv:day1?'day1':+n,at:Date.now(),sec,type:blob.type,buf:await blob.arrayBuffer()};let kept=true;if(!demo)try{await VDB.put(o)}catch(e){kept=false}
    if(me!==tk)return;const d=day();d.say+=5;d.spk=(d.spk||0)+sec/60;d.min+=sec/60;save();url=vUrl(o);if(!demo)decode(o.buf.slice(0)).then(x=>{const m=x&&VX.measure(x,16000);if(!m||m.span<12)return;const f=Object.assign({k:'video',lv:o.lv,t:o.at},flat(m)),old=S.flu.filter(z=>z.k!=='fast')[0];S.flu.push(f);save();const z=$('#vm');if(z)z.innerHTML='<h2>Measured</h2>'+(old?fluRow(old,f):fluRow(f))}).catch(()=>{});
    box.innerHTML=`<h1>Watch yourself</h1><video class="vid" src="${url}" controls playsinline></video>${kept?'':'<div class="note">This phone has no space to keep the video. You can still watch it now.</div>'}
      <div id="vm"></div>${X.points?`<h2>Mark what is true</h2><p class="soft">Be honest. Nobody else sees this.</p><div class="list">${X.points.map((p,i)=>`<label class="sw"><span class="ar" lang="ar" dir="rtl" style="flex:1">${h(p)}</span><input type="checkbox" data-p="${i}"></label>`).join('')}</div><details class="note"><summary><b>The ${v.lessons.length*4} sentences of this level</b></summary><p class="mt">${v.lessons.flatMap(l=>l.teach.map(t=>h(t.p))).join('<br>')}</p></details><button class="btn yes wide mt" data-b="score">Save my score</button>`:`<p>Saved. Watch it again after level 3.</p><button class="btn yes wide" data-a="go" data-v="course">Done</button>`}
      <button class="btn wide mt" data-b="redo">Record again</button>${X.model.length?`<h2>One way to say it</h2><p>${X.model.map(h).join(' ')}</p><button class="btn" data-b="model">${ico.play}Listen to it</button>`:''}`}
  box.onclick=async e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;
    if(a==='cam')cam();if(a==='rec')rec();if(a==='stop')stop();if(a==='redo'){hush();tk++;if(url)URL.revokeObjectURL(url);url=null;start()}if(a==='q')play(cid+'.q');
    if(a==='model'){const me=++tk;const z=box.querySelector('video');if(z)z.pause();for(let i=0;i<X.model.length&&me===tk;i++)if(!await play(cid+'.m'+i))break}
    if(a==='score'){const k=box.querySelectorAll('[data-p]:checked').length,y=examState(+n);y.p2=Math.max(y.p2||0,k);settle(+n);hush();const z=box.querySelector('video');if(z)z.pause();
      box.innerHTML=`<h1>${k} of 5</h1><p>${k>=4?'Part two passed.':'You need 4. Look at the points you did not mark, then record again. The second take is usually much better.'}</p>${passed(+n)?doneNote(+n):k>=4&&!(y.p1>=8)?'<p>Part one, the ten sentences, is still waiting.</p>':''}<div class="row"><button class="btn" data-b="redo">Record again</button><button class="btn yes" data-a="go" data-v="${passed(+n)?'course':'exam'}" data-x="${passed(+n)?'':n}">${passed(+n)?'Next level':'Back to the exam'}</button></div>`;scrollTo(0,0)}};
  start();
};
after.videos=async()=>{const e=$('#vl'),urls=[];onLeave(()=>urls.forEach(u=>URL.revokeObjectURL(u)));let a=[];try{a=await VDB.all()}catch(x){}if(!e.isConnected)return;
  if(!a.length){e.innerHTML='<p>No videos yet. Record your first day, so you have something to compare with.</p><button class="btn main" data-a="go" data-v="video" data-x="day1">Record my first day</button>';return}
  a.sort((x,y)=>x.at-y.at);e.innerHTML=a.map(v=>`<h2>${v.lv==='day1'?'First day':'Level '+v.lv}, ${new Date(v.at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</h2><div data-v1="${v.id}"><button class="btn main wide" data-b="open">${ico.play}Watch (${Math.max(1,Math.round(v.mb))} MB)</button></div>`).join('');
  e.onclick=async ev=>{const b=ev.target.closest('[data-b=open]');if(!b||b.disabled)return;b.disabled=true;const box=b.closest('[data-v1]');let v=null;try{v=await VDB.get(box.dataset.v1)}catch(x){}if(!box.isConnected)return;if(!v){toast('This video could not be opened.');b.disabled=false;return}
    const u=vUrl(v);urls.push(u);box.innerHTML=`<video class="vid" src="${u}" controls playsinline></video><div class="row mt"><a class="btn" href="${u}" download="say-again-${v.lv}-${E.dayKey(v.at)}.${/mp4/.test(v.type)?'mp4':'webm'}">Save to files</a><button class="btn" data-a="delVideo" data-x="${v.id}">Delete</button></div>`}};

/* ---------- accent and speed, measured on the phone ---------- */
const stress=m=>h(m).split(/([A-Z][A-Z']+|\b[A-Z]\b(?!'))/).map((t,i)=>i%2&&t!=='I'||i%2&&t.length>1?`<b>${t}</b>`:t).join('').replace(/_/g,'<i class="tie"></i>');
const LET=['a3','a17','a18','a19','a20','a21','a22','a23'],wordMark=(u,m)=>LET.includes(u.id)?h(m).replace(/[A-Z]+/g,'<b>$&</b>'):stress(m);
let cap=null;
const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
async function decode(buf){if(!OAC)return null;const c=new OAC(1,16000,16000);return new Promise(res=>{const ok=b=>res(b.getChannelData(0)),no=()=>res(null);try{const p=c.decodeAudioData(buf,ok,no);if(p&&p.then)p.then(ok,no)}catch(e){no()}})}
async function clipPcm(id){try{await getPack(ix()[id][0])}catch(e){return null}const b=clipBytes(id);return decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}
/* records one take; stops by itself about a second after you stop talking */
async function take({max=20,auto=true,live}={}){
  if(cap)return null;if(!navigator.mediaDevices||!window.MediaRecorder){toast('This browser cannot record. Open the app in Safari or Chrome.');return null}
  const me=cap={off:false,stop(){this.end=true},cancel(){this.off=this.end=true}};let st;
  try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){cap=null;toast('The microphone is blocked. Allow it in your browser settings for this page.');return null}
  const kill=()=>st.getTracks().forEach(t=>t.stop());if(me.off){kill();cap=null;return null}
  const b=[];let mr,ctx=null,an=null,d=null;try{mr=new MediaRecorder(st)}catch(e){kill();cap=null;return null}
  mr.ondataavailable=e=>{if(e.data.size)b.push(e.data)};const done=new Promise(r=>mr.onstop=r);
  try{ctx=new (window.AudioContext||window.webkitAudioContext)();ctx.resume&&ctx.resume();an=ctx.createAnalyser();an.fftSize=1024;ctx.createMediaStreamSource(st).connect(an);d=new Float32Array(1024)}catch(e){an=null}
  try{await new Promise((r,no)=>{mr.onstart=r;setTimeout(r,500);try{mr.start()}catch(e){no(e)}})}catch(e){kill();if(ctx)try{ctx.close()}catch(x){}cap=null;toast('The recorder did not start. Close other apps that use the microphone and try again.');return null}
  const t0=performance.now();let floor=1,talk=0,hush0=0,last=t0;if(live)live('on');
  while(!me.end){await wait(40);const t=performance.now(),dt=t-last;last=t;if(t-t0>max*1000)break;
    if(an&&ctx.state==='running'){an.getFloatTimeDomainData(d);let q=0;for(const v of d)q+=v*v;q=Math.sqrt(q/1024);if(q>0)floor=Math.min(floor*1.002,Math.max(q,.0008));const on=q>Math.max(floor*3.5,.008);if(live)live('level',Math.min(1,q*9));if(on){talk+=dt;hush0=0}else hush0+=dt;if(auto&&talk>300&&hush0>1100)break;if(auto&&talk<150&&t-t0>8000)break}}
  if(mr.state!=='inactive')mr.stop();await done;kill();if(ctx)try{ctx.close()}catch(e){}cap=null;if(me.off)return null;
  const blob=new Blob(b,{type:mr.mimeType}),x=await decode(await blob.arrayBuffer());return {blob,x};
}
const uncap=()=>{if(cap)cap.cancel()};
const scale=(v,a,b)=>Math.round(100*Math.max(0,Math.min(1,(v-a)/(b-a))));
const grade2=o=>{const rh=Math.round((scale(o.energy,.4,.84)*.5+scale(-o.timing,-.42,-.13)*.5)),me=o.tune===null?null:scale(o.tune,.15,.65),sp=scale(-Math.abs(Math.log(o.speed)),-.7,-.08);return {rh,me,sp,all:Math.round(me===null?(rh*.6+sp*.4):(rh*.45+me*.25+sp*.3))}};
function advise(o,g){if(o.extra>=1)return `You stopped ${o.extra===1?'once':o.extra+' times'} inside the sentence. Say it in one breath.`;if(o.speed>1.3)return 'Slower than the voice. Do not rush the big syllables, shorten the small words between them.';if(o.speed<.8)return 'Faster than the voice. Give the big syllables their full length.';if(g.rh<60)return 'Hit the big syllables harder, and let the rest almost disappear.';if(g.me!==null&&g.me<50)return o.range!==null&&o.range<.7?'Your tone is flat next to the voice. Go higher on the most important word.':'Your tune goes another way. Listen for where the voice rises and where it falls.';return 'Very close. Do it again at the fast speed.'}
function lanes(o){const W=360,H=54,sc=W/Math.max(o.model.n,o.you.n),row=(q,y,c)=>{const e=q.e,mx=Math.max(...e),k=Math.max(1,Math.floor(e.length/150));let p=`M0 ${y+H}`;for(let i=0;i<e.length;i+=k)p+=`L${(i*sc).toFixed(1)} ${(y+H-Math.max(0,1+(e[i]-mx)/34)*H*.62).toFixed(1)}`;p+=`L${(e.length*sc).toFixed(1)} ${y+H}Z`;let l='';if(q.p){for(let i=0;i<q.p.length;i+=k)l+=`${i?'L':'M'}${(i*sc).toFixed(1)} ${(y+18-Math.max(-7,Math.min(7,q.p[i]))*2).toFixed(1)}`}return `<path d="${p}" fill="${c}"/>${l?`<path d="${l}" fill="none" stroke="#1C2126" stroke-width="2.4"/>`:''}`};
  return `<svg class="lanes" viewBox="0 0 ${W} 146" role="img" aria-label="Loudness and tune of the voice above, yours below"><text x="0" y="11">The voice</text>${row(o.model,14,'#7FA6DB')}<text x="0" y="87">You</text>${row(o.you,90,'#7CC5A0')}</svg>`}
after.match=id=>{
  const u=unit(id),c='acc-'+id,box=$('#mt'),L=u.lines.concat(u.test).map((l,i)=>({l,k:i===6?'z':String(i)}));let i=0,tk=0,sp='l',best=0,mineB=null,took=0;onLeave(()=>{tk=-1;uncap()});
  const cid=()=>`${c}.${sp}${L[i].k}`,spd=()=>`<div class="pick mt" role="group">${[['s','Slow'],['l','Normal'],['f','Fast']].map(([k,t])=>`<button data-b="sp" data-k="${k}" aria-pressed="${sp===k}">${t}</button>`).join('')}</div>`;
  const face=()=>{box.innerHTML=`<div class="meter"><i style="width:${i/L.length*100}%"></i></div><section class="sign"><div><p class="big beat" style="font-size:27px">${stress(L[i].l.m)}</p></div></section>${spd()}<div class="row mt"><button class="btn" data-b="hear">${ico.play}Listen</button><button class="btn yes" data-b="rec" style="flex:2">${ico.mic}Your turn</button></div><p class="soft mt" id="lv" aria-live="polite">Listen first, then copy the beat and the tune. It stops when you stop.</p><button class="btn wide" data-b="next">Skip</button>`};
  async function rec(){if(cap){cap.stop();return}hush();const n=++tk;await clipPcm(cid());if(n!==tk)return;const b=box.querySelector('[data-b=rec]');if(!b)return;b.innerHTML=ico.mic+'Getting ready';
    const r=await take({max:14,live:(k,v)=>{const z=$('#lv');if(k==='on'){b.innerHTML=ico.stop+'Speak now';if(z)z.innerHTML='<span class="vu"><i></i></span>'}else if(z&&z.querySelector('i'))z.querySelector('i').style.width=v*100+'%'}});
    if(n!==tk)return;if(!r){face();return}const m=await clipPcm(cid());if(n!==tk)return;mineB=r.blob;day().say++;save();
    if(!m){toast('This voice is not on your phone yet. Connect to the internet and try again.');face();return}const o=r.x?VX.match(m,16000,r.x,16000):null;if(!r.x){toast('This phone could not measure the recording.');face();return}if(!o||o.same>SAME){toast(o?'That did not sound like this sentence. Try again.':'I did not hear enough. Speak closer to the phone.');face();return}
    took++;const g=grade2(o);if(g.all>best)best=g.all;S.acc.best[id]=Math.max(S.acc.best[id]||0,g.all);save();
    box.innerHTML=`<div class="meter"><i style="width:${i/L.length*100}%"></i></div><p class="big beat" style="font-weight:600;font-size:22px;margin:0 0 6px">${stress(L[i].l.m)}</p>${lanes(o)}
      <ul class="legs dark"><li><span>Rhythm</span><b>${g.rh}%</b></li>${g.me===null?'':`<li><span>Tune</span><b>${g.me}%</b></li>`}<li><span>Speed</span><b>${o.speed>1.07?`${o.speed.toFixed(1)}x slower`:o.speed<.93?`${(1/o.speed).toFixed(1)}x faster`:'Same as the voice'}</b></li></ul>
      <div class="note"><b>${h(advise(o,g))}</b></div><div class="row"><button class="btn" data-b="both">${ico.play}Voice, then you</button><button class="btn main" data-b="rec">${ico.again}Again</button></div><button class="btn ${g.all>=60?'yes':''} wide mt" data-b="next">Next sentence</button><p class="soft small mt" id="lv"></p>`}
  box.onclick=async e=>{const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b;
    if(a==='rec'){if(!cap)face();rec();return}tk++;uncap();
    if(a==='sp'){sp=b.dataset.k;hush();face();play(cid())}if(a==='hear'){if(box.querySelector('[data-b=hear]'))face();play(cid())}
    if(a==='both'){const n=tk;await play(cid());if(n!==tk)return;await wait(200);if(n===tk&&mineB){mine=mineB;playMine()}}
    if(a==='next'){hush();i++;if(i<L.length)face();else{if(took){S.acc.done[id]=S.acc.done[id]||Date.now();save()}const nx=accQueue()[0];box.innerHTML=`<h1>${best?`Best match ${best}%`:'Nothing recorded yet'}</h1><p>These numbers compare rhythm, tune and speed with the voice. They do not judge single sounds, so trust your ear for those.</p><div class="row"><button class="btn" data-a="go" data-v="match" data-x="${id}">Once more</button><button class="btn yes" data-a="go" data-v="unit" data-x="${nx.id}">Next workout</button></div>`}}};
  face();
};
const SAME=13;
after.fast=()=>{
  const box=$('#fs');let q=E.shuffle(learned().filter(i=>!i.own)).slice(0,10);if(q.length<10){const u=nextUp();q=q.concat(E.shuffle(u?lvItems(u.v).slice(0,24):pool())).slice(0,10)}
  let i=0,tk=0,res=[];onLeave(()=>{tk=-1;uncap()});
  box.innerHTML=`<h1>Fast answers</h1><p>You see and hear a prompt. Answer in English as soon as it says go. The clock measures how long you need to start. Aim for under two seconds, because in a meeting nobody waits longer.</p><p class="ar" lang="ar" dir="rtl">ما تترجمش في دماغك. ابدأ بأول كلمة تيجي، وكمّل.</p><button class="btn yes wide" data-b="go">Start</button>`;
  async function run(){const n=++tk;if(i>=q.length)return end();const x=q[i];box.innerHTML=`<div class="meter"><i style="width:${i/q.length*100}%"></i></div><h1 dir="auto" style="font-size:27px">${h(x.cue)}</h1>${ar(x.ar)}<p class="clock" id="gs" style="font-size:44px">Listen</p><p id="lv"></p><button class="btn main wide" data-b="done">I finished my answer</button><button class="btn wide mt" data-b="stop">End the round</button>`;
    await play(x.id+'.q');if(n!==tk)return;const r=await take({max:12,live:(k,v)=>{const g=$('#gs');if(k==='on'){if(g){g.textContent='Go';g.style.color='var(--go)'}$('#lv').innerHTML='<span class="vu"><i></i></span>'}else{const z=document.querySelector('#lv i');if(z)z.style.width=v*100+'%'}}});if(n!==tk)return;
    if(!r){box.innerHTML='<h1>Stopped</h1><p>The microphone did not open. Allow it for this page, then start again.</p><button class="btn main" data-a="go" data-v="fast">Try again</button>';return}
    if(!r.x){box.innerHTML='<h1>Cannot measure here</h1><p>This phone could not read the recording. Update the phone, or use the other practice.</p><button class="btn main" data-a="go" data-v="speak">Other practice</button>';return}const m=VX.measure(r.x,16000);day().say++;res.push(m?m.start:null);save();
    box.innerHTML=`<div class="meter"><i style="width:${(i+1)/q.length*100}%"></i></div><section class="sign ${m&&m.start<2?'go':''}"><div><p style="margin:0">${m?`You started after ${m.start.toFixed(1)} seconds`:'No answer heard'}</p><p class="big" style="font-size:26px">${h(x.p)}</p></div></section>`;await play(x.id+'.p');if(n!==tk)return;await wait(500);if(n!==tk)return;i++;run()}
  function end(){tk++;uncap();const v=res.filter(z=>z!==null).sort((a,b)=>a-b);if(!v.length){box.innerHTML='<h1>No answers yet</h1><button class="btn main" data-a="go" data-v="fast">Start again</button>';return}const md=v[v.length>>1],pr=S.flu.filter(f=>f.k==='fast');if(v.length>=5)S.flu.push({k:'fast',t:Date.now(),start:+md.toFixed(2)});S.flu=S.flu.slice(-300);save();
    box.innerHTML=`<h1>You start in ${md.toFixed(1)} seconds</h1><p>${v.filter(z=>z<2).length} of ${res.length} answers began in under two seconds.${pr.length?` Your first time was ${pr[0].start.toFixed(1)}.`:''}</p><div class="row"><button class="btn main" data-a="go" data-v="fast">Again</button><button class="btn" data-a="go" data-v="speak">Done</button></div>`}
  box.onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;if(b.dataset.b==='go')run();if(b.dataset.b==='done'&&cap)cap.stop();if(b.dataset.b==='stop'){hush();end()}};
};
const fluRow=(a,b)=>{const F=[['Speed','rate',v=>v.toFixed(1)+' syllables a second',1],['Longest silence','longest',v=>v.toFixed(1)+' s',-1],['Silences a minute','ppm',v=>v.toFixed(0),-1]];return `<table class="tb"><tr><th></th><th>${b?'First':'You'}</th>${b?'<th>Now</th>':''}</tr>${F.map(([n,k,f,d])=>`<tr><td>${n}</td><td>${f(a[k])}</td>${b?`<td class="${(b[k]-a[k])*d>0?'up':''}">${f(b[k])}</td>`:''}</tr>`).join('')}</table>`};
const flat=m=>({rate:+m.rate.toFixed(2),longest:+m.longest.toFixed(2),ppm:+(m.pauses/Math.max(.2,m.span/60)).toFixed(1)});
function fluCard(){const t=S.flu.filter(f=>f.k==='test'||f.k==='video');return `<h2>How you speak</h2>${t.length?fluRow(t[0],t.length>1?t[t.length-1]:null):'<p class="soft">Take the 45 second test once now. After a few weeks you see the change in numbers.</p>'}<button class="btn ${t.length?'':'main'}" data-a="go" data-v="meter">${t.length?'Take the test again':'Take the speaking test'}</button>`}
after.meter=()=>{
  const box=$('#me'),x=DATA.talks[(S.flu.filter(f=>f.k==='test').length*5+1)%DATA.talks.length];let tk=0,t=null;onLeave(()=>{tk=-1;uncap();clearInterval(t)});
  box.innerHTML=`<h1>Speaking test</h1><p>Talk for 45 seconds. The phone measures your speed and your silences. Nothing leaves the phone and the recording is not kept.</p><section class="sign"><div><p class="big" style="font-size:26px">${h(x.q)}</p>${ar(x.ar)}</div></section><button class="btn yes wide" data-b="go">${ico.mic}Start talking</button>`;
  box.onclick=async e=>{const b=e.target.closest('[data-b]');if(!b)return;if(b.dataset.b==='end'){if(cap)cap.stop();return}if(b.dataset.b!=='go'||cap)return;hush();const n=++tk;
    const r=await take({max:45,auto:false,live:(k,v)=>{if(k==='on'){let l=45;box.innerHTML=`<h1>${h(x.q)}</h1><p class="clock" id="cl">45</p><p id="lv"><span class="vu"><i></i></span></p><p style="font-size:19px">${x.use.map(h).join('<br>')}</p><button class="btn main wide" data-b="end">Finish</button>`;t=setInterval(()=>{l--;const c=$('#cl');if(c)c.textContent=Math.max(0,l)},1000)}else{const z=document.querySelector('#lv i');if(z)z.style.width=v*100+'%'}}});clearInterval(t);if(n!==tk)return;
    if(!r||!r.x){box.innerHTML=`<h1>${r?'Cannot measure here':'The microphone did not open'}</h1><p>${r?'This phone could not read the recording.':'Allow the microphone for this page in your browser settings, then try again.'}</p><button class="btn main" data-a="go" data-v="meter">Try again</button>`;return}const m=VX.measure(r.x,16000);if(!m||m.span<12){box.innerHTML='<h1>Too short to measure</h1><p>Keep talking for at least fifteen seconds, even with mistakes.</p><button class="btn main" data-a="go" data-v="meter">Try again</button>';return}
    const f=Object.assign({k:'test',t:Date.now()},flat(m)),old=S.flu.filter(z=>z.k==='test'||z.k==='video')[0];S.flu.push(f);S.flu=S.flu.slice(-300);const d=day();d.say+=5;d.spk=(d.spk||0)+m.span/60;d.min+=m.span/60;save();
    box.innerHTML=`<h1>Your numbers</h1>${old?fluRow(old,f):fluRow(f)}<p id="mv" class="soft"></p><div class="note"><b>${f.longest>2.5?'Work on the long silences first. Fill them with a phrase like: let me think for a second.':f.ppm>14?'You stop often. Speak in groups of four or five words, then pause.':f.rate<2.6?'Few stops, but slow. The accent workouts on weak words and linking will speed you up.':'Good flow. Now push the speed on longer answers.'}</b></div><div class="row"><button class="btn main" data-a="go" data-v="progress">See my progress</button><button class="btn" data-a="go" data-v="accent">Accent workouts</button></div>`;
    const c=await clipPcm(`talk-${x.id}.a0`),w=c&&VX.measure(c,16000),z=$('#mv');if(w&&z)z.textContent=`The voice in this app speaks at about ${w.rate.toFixed(1)} syllables a second. Counting is automatic, so compare yourself with yourself.`}
};

/* ---------- say it and get checked ---------- */
after.drill=one=>{
  const box=$('#dr');let q=one&&item(one)?[item(one)]:[...new Set(S.check.map(item).filter(Boolean).concat(due(),fresh(8)))].slice(0,8);
  if(!q.length)q=E.shuffle(learned()).slice(0,8);
  if(!q.length)q=pool().slice(0,8);
  let i=0,full=false,ok=0,auto=false,tries=0,busy=false,tk=0;leave=()=>{tk=-1};const live=n=>n===tk; // every tap takes a new ticket, so older work stops
  const target=()=>full?q[i].s:q[i].p,clip=()=>q[i].id+(full?'.s':'.p');
  const shell=(mid,foot)=>{const x=q[i];box.innerHTML=`<div class="meter"><i style="width:${(i+(full?.5:0))/q.length*100}%"></i></div><p class="soft" dir="auto">${h(x.cue)}</p>${mid}${foot}`};
  function face(){
    if(i>=q.length){box.innerHTML=`<h1>${ok} of ${q.length} clear</h1><p class="soft">${ok===q.length?'Clear every time.':'The others come back tomorrow.'}</p><div class="row"><button class="btn main" data-b="more">Another round</button><button class="btn" data-a="go" data-v="speak">Done</button></div>`;return}
    const x=q[i];shell(`<section class="sign"><div><p class="big">${h(target())}</p>${full?'':ar(x.ar)}</div></section>`,
     `<div class="row"><button class="btn" data-b="hear">${ico.play}Listen</button><button class="btn" data-b="slow">Slowly</button></div>
      <button class="btn yes wide mt" data-b="mic" style="min-height:72px;font-size:20px">${ico.mic}${srBad?'Record yourself':'Say it'}</button><p id="heard" class="soft mt" aria-live="polite"></p>
      ${srBad?`<p class="soft small">${srNet?'Speech recognition needs the internet, so for now you record and compare.':SR?'Speech recognition is not answering on this phone right now, so you record and compare. Closing and reopening the app usually fixes it.':'This browser has no speech recognition, so you record and compare.'}</p>`:`<label class="sw" style="padding:10px 0"><span>Hands-free<br><span class="soft small">It plays, listens, checks you and moves on by itself.</span></span><input type="checkbox" data-b2="auto" ${auto?'checked':''}></label>`}
      <button class="btn wide" data-b="skip">Skip</button>`);
  }
  function step(good){ // phrase, then the full sentence, then the next phrase
    tries=0;if(!full&&!q[i].crs){if(!good){mark(q[i].id,0);i++}else full=true}else{if(good)ok++;mark(q[i].id,good?2:1);full=false;i++}
    face();
  }
  async function mic(n=++tk){
    if(busy)return;hush();
    if(srBad){auto=false;return record(n)}
    busy=true;const b=box.querySelector('[data-b=mic]');b.innerHTML=ico.mic+'Listening';b.disabled=true;
    const r=await listen(2500+target().length*90);if(!live(n))return;busy=false;
    if(r.fail){if(r.fail==='quiet')toast('I did not hear anything. Tap and speak right away.');else if(r.fail==='denied')toast('The microphone is blocked. Allow it in your browser settings.');else toast(r.fail==='net'?'Speech recognition needs the internet. Switched to record and compare.':'Speech recognition is not answering. Switched to record and compare.');if(auto&&(r.fail!=='quiet'||++tries>=3)){auto=false;tries=0}face();if(auto)run();return}
    let best=null;for(const a of r.alts.concat(r.text)){const c=E.compare(target(),a);if(!best||c.score>best.score)best=Object.assign(c,{t:a})}
    day().say++;save();const good=best.score>=(full?.75:.85);tries++;
    shell(`<section class="sign ${good?'go':''}"><div><p>${good?'Clear':best.score>=.5?'Almost':'Not yet'}</p><p class="big">${Math.round(best.score*100)}%</p></div></section><p class="words">${best.words.map(w=>`<span class="${w.ok?'y':'n'}">${h(w.w)}</span>`).join(' ')}</p><p class="soft mt">I heard: ${h(best.t)}</p>`,
     `<div class="row"><button class="btn ${good?'':'main'}" data-b="mic2">${ico.again}Say it again</button><button class="btn ${good?'yes':''}" data-b="${good?'good':'bad'}">${good?(full||q[i].crs?'Next phrase':'Now the sentence'):'Move on'}</button></div><button class="btn wide mt" data-b="hear">${ico.play}Listen again</button>`);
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
      if(r.fail){toast(r.fail==='quiet'?'I did not hear anything. Tap and speak right away.':r.fail==='net'?'Speech recognition needs the internet. Say it, then tap I said it.':'Speech recognition is not answering. Say it, then tap I said it.');turn();return}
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
const over=(t,s,v)=>`<h1>${h(t)}</h1><p class="soft">${h(s)}</p><div class="row mt"><button class="btn main" data-a="go" data-v="${v}">Play again</button><button class="btn" data-a="go" data-v="speak">Other practice</button></div>`;
after.sprint=()=>{
  const box=$('#gm');let left=60,sc=0,miss=[],t=null,q=[],x,lockd=false;leave=()=>clearInterval(t);
  box.innerHTML='<h1>Sprint</h1><p>Read the situation and tap the phrase that fits. A wrong tap costs three seconds.</p><button class="btn yes wide" data-b="go">Start the clock</button>';
  const next=()=>{lockd=false;if(!q.length)q=E.shuffle(gamePool());x=q.pop();const o=E.shuffle([x].concat(others(x,3)));
    box.innerHTML=`<div class="row"><span class="count" id="cl" style="font-size:32px">${left}</span><span class="count fix" style="font-size:32px">${sc}</span></div><h2 style="margin-top:10px" dir="auto">${h(x.cue)}</h2><div class="opts">${o.map(i=>`<button class="opt" data-o="${h(i.id)}">${h(i.p)}</button>`).join('')}</div>`};
  const end=()=>{clearInterval(t);const best=sc>(S.best||0);if(best){S.best=sc;save()}box.innerHTML=over(`${sc} ${sc===1?'phrase':'phrases'}`,best&&sc?'Your best so far.':`Your best is ${S.best||0}.`,'sprint')+(miss.length?`<h2>Look at these again</h2><div class="list">${[...new Set(miss)].map(row).join('')}</div>`:'')};
  box.addEventListener('click',e=>{if(e.target.closest('[data-b=go]')){next();t=setInterval(()=>{left--;const c=$('#cl');if(c)c.textContent=Math.max(0,left);if(left<=0)end()},1000);return}
    const b=e.target.closest('[data-o]');if(!b||lockd||left<=0)return;lockd=true;const ok=b.dataset.o===x.id;b.classList.add(ok?'y':'n');gmark(x.id,ok);if(ok)sc++;else{left-=3;miss.push(x);box.querySelectorAll('.opt').forEach(z=>{if(z.dataset.o===x.id)z.classList.add('y')})}
    setTimeout(()=>{if(left>0&&box.isConnected)next()},ok?260:1200)});
};
after.gap=()=>{
  const box=$('#gm');let q=E.shuffle(gamePool().filter(x=>!x.crs)).slice(0,8),i=0,sc=0,done=false;if(q.length<8)q=E.shuffle(pool()).slice(0,8);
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
const savedLine=async()=>{const e=$('#off');if(!e)return;try{const c=await caches.open(AC),k=(await c.keys()).map(r=>r.url),l=myPacks(),n=l.filter(p=>k.some(u=>u.endsWith(url(p)))).length;if(e.isConnected)e.textContent=n===l.length?'All voices are on this phone. You can drive without internet.':`${n} of ${l.length} voice files are on this phone.${view==='voices'?' The next drive downloads by itself when you open Today with internet.':''}`}catch(x){e.textContent='This browser cannot save voices for offline use.'}};
after.voices=savedLine;
after.settings=()=>{savedLine();
  $('#imp').addEventListener('change',async ev=>{const f=ev.target.files[0];if(!f)return;try{if(f.size>4e6)throw 0;const o=JSON.parse(await f.text());if(!sound(o)||!plain(o))throw 0;ev.target.value='';if(!confirm('Replace the progress on this phone with this backup?'))return;localStorage.setItem('sa1',JSON.stringify(o));S=load();toast('Backup restored.');go('progress')}catch(x){toast('That file is not a Say Again backup.')}})};
function example(){ // three weeks of believable use, kept apart from the real data
  const s=JSON.parse(JSON.stringify(DEF));s.seen=true;s.best=17;s.ear={'p-b':8,'i-ee':7};let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let i=20;i>=0;i--){const k=E.dayKey(E.addDays(Date.now(),-i));if(i%7===3)continue;const m=i===0?12:18+Math.round(rnd()*24);s.days[k]={min:m,say:m*7,rev:10+Math.round(rnd()*12),fresh:6}}
  bank.filter(i=>s.set.focus.includes(i.pack)).slice(0,86).forEach((i,n)=>{const l=n<14?6:n<38?4:n<60?3:n<74?2:1;s.items[i.id]={l,n:l+1,a:n%6===0?1:0,last:Date.now()-E.DAY,due:n%9===0?E.addDays(Date.now(),0):E.addDays(Date.now(),1+n%E.INT[l])}});
  s.acc={done:{},best:{}};ACC.slice(0,7).forEach((u,i)=>{s.acc.done[u.id]=Date.now();s.acc.best[u.id]=[58,66,71,63,74,69,77][i]});s.flu=[[20,2.1,3.4,22],[13,2.5,2.6,17],[2,2.9,1.7,12]].map(([d,rate,longest,ppm])=>({k:'test',t:Date.now()-d*E.DAY,rate,longest,ppm})).concat({k:'fast',t:Date.now()-18*E.DAY,start:3.1},{k:'fast',t:Date.now()-E.DAY,start:1.8});
  s.course={done:{},exam:{},from:1,at:{}};LV.slice(0,2).forEach((v,k)=>{v.lessons.slice(0,k?3:5).forEach(l=>{s.course.done[l.id]=Date.now()-E.DAY});if(!k)s.course.exam[v.n]={p1:9,p2:4,pass:Date.now()-5*E.DAY}});Object.values(s.days).forEach(d=>{d.spk=d.min*.5});
  s.check=bank.slice(78,84).map(i=>i.id);
  s.own=[{id:'own-example',p:"let's circle back on that",ar:'نرجع للموضوع ده بعدين',s:"Let's circle back on that after lunch.",cue:'You want to return to a topic later.'}];s.read={'life-1':Date.now(),'fac-1':Date.now(),'fac-3':Date.now()};return s}

/* ---------- stories ---------- */
const keyRe=en=>new RegExp('\\b'+en.split(/[^A-Za-z0-9']+/).filter(Boolean).map(w=>w.replace(/'/g,"['\u2019]")).join("[^A-Za-z0-9']+")+'\\b','i');
function keyMark(t,keep){const m=[];keep.forEach((k,j)=>{const x=keyRe(k[0]).exec(t);if(x&&!m.some(y=>x.index<y.b&&x.index+x[0].length>y.a))m.push({a:x.index,b:x.index+x[0].length,j})});m.sort((a,b)=>a.a-b.a);
  let o='',i=0;m.forEach(x=>{o+=h(t.slice(i,x.a))+`<mark role="button" tabindex="0" data-a="kw" data-j="${x.j}">${h(t.slice(x.a,x.b))}</mark>`;i=x.b});return o+h(t.slice(i))}
/* the listening player of one text: one file, so it goes on with the phone locked */
after.read=id=>{
  const r=RD[id],me=R={id,on:false,i:-1,rate:1,t:0,heard:new Set,pt:null};const leave0=()=>{if(R===me){R=null;if('mediaSession' in navigator)try{navigator.mediaSession.metadata=null;['play','pause','previoustrack','nexttrack','seekto'].forEach(a=>navigator.mediaSession.setActionHandler(a,null))}catch(e){}}};
  const pl=readPlan([r]);me.dur=pl.dur;me.est=pl.steps;
  me.n=t=>{const l=me.line||pl.steps,s=l[E.at(l,t)];let k=E.at(l,t);while(k>0&&l[k].k!=='clip')k--;return l[k].k==='clip'?+l[k].id.split('.').pop():0};
  me.start=n=>{const l=me.line||pl.steps,s=l.find(x=>x.k==='clip'&&x.id===`rd-${id}.${n}`);return s?s.t0+.005:0};
  me.bar=seekBar($('#rseek'),{dur:()=>me.dur,move:t=>mark2(me.n(t),t,true),done:t=>{if(t==null)mark2(me.i,me.t);else me.to(t)}});
  let shown=-1;
  const mark2=(n,t,drag)=>{if(R!==me)return;$('#rtm').textContent=mmss(t);if(!drag)me.bar.show(t);if(n===shown)return;shown=n;document.querySelectorAll('#txt .s.on').forEach(x=>x.classList.remove('on'));const e=document.querySelector(`#txt .s[data-n="${n}"]`);
    if(e&&(me.on||drag)){e.classList.add('on');const b=e.getBoundingClientRect(),lim=innerHeight-190;if(!drag&&!me.hold&&(b.bottom>lim||b.top<70)&&!$('#txt').classList.contains('hid'))scrollTo({top:scrollY+b.top-innerHeight*.3,behavior:'smooth'})}};
  const btn=()=>{const b=$('#rpp');if(R===me&&b){const on=me.on&&!player.paused;b.innerHTML=on?ico.pause:ico.play;b.setAttribute('aria-label',on?'Pause':'Listen')}};
  me.paint=btn;
  me.load=async()=>{const q=playSeq;for(const p of new Set(pl.steps.filter(s=>s.k==='clip').map(s=>ix()[s.id][0])))await getPack(p);if(q!==playSeq||R!==me)return false;const s=E.stitch(pl.steps,clipBytes,SIL,1);me.line=s.line;me.dur=s.dur;me.parts=s.parts;return true};
  me.play=async t=>{
    if(D)return;me.hold=false;if(t!=null)me.t=t;if(me.t>me.dur-.3)me.t=0;if(me.busy)return;
    if(!me.on){hush();me.busy=true;player.loop=true;setSrc([silent(20)]);player.play().catch(()=>{}); // keeps the iPhone tap valid while the voice downloads
      const q0=playSeq;let ok=false;try{ok=await me.load()}catch(e){if(R===me)toast('This voice is not on your phone yet. Connect to the internet and try again.')}me.busy=false;if(R!==me||q0!==playSeq)return;player.pause();player.loop=false;if(!ok){btn();return}
      setSrc(me.parts);me.on=true;media()}
    player.currentTime=me.t;player.playbackRate=player.defaultPlaybackRate=me.rate;me.pt=null;shown=-1;player.play().catch(()=>{});tick()};
  me.to=t=>{me.t=Math.max(0,Math.min(t,me.dur-.2));me.pt=null;if(me.on){player.currentTime=me.t;shown=-1}mark2(me.n(me.t),me.t)};
  me.step=d=>{const n=me.n(me.t);me.play(me.start(Math.max(0,Math.min(r.lines.length-1,d<0&&me.t-me.start(n)>1.2?n:n+d))))};
  const tick=()=>{if(R!==me||!me.on||player.loop)return;const t=player.currentTime,n=me.n(t);if(me.pt!=null&&t>me.pt&&t-me.pt<40){day().min+=(t-me.pt)/me.rate/60;for(let k=me.n(me.pt);k<=n;k++)me.heard.add(k)}me.pt=me.t=t;if(!$('#rseek').classList.contains('drag'))mark2(n,t);me.i=n};
  me.tick=tick;me.halt=()=>{if(me.on){tick();player.pause();me.on=false;save();btn()}};
  me.ended=()=>{tick();me.on=false;me.t=0;shown=-1;if(me.heard.size>=r.lines.length*.6)doneRead(id);save();mark2(0,0);btn()};
  const media=()=>{if(!('mediaSession' in navigator)||!window.MediaMetadata)return;const M=navigator.mediaSession,set=(a,f)=>{try{M.setActionHandler(a,f)}catch(e){}};
    try{M.metadata=new MediaMetadata({title:r.t,artist:r.tp.t,album:'Say Again',artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]})}catch(e){}
    set('play',()=>me.play());set('pause',()=>player.pause());set('previoustrack',()=>me.step(-1));set('nexttrack',()=>me.step(1));set('seekbackward',null);set('seekforward',null);set('seekto',e=>{if(e&&e.seekTime!=null)me.to(e.seekTime)})};
  $('#txt').addEventListener('click',e=>{if(e.target.closest('mark'))return;const s=e.target.closest('.s');if(s)me.play(me.start(+s.dataset.n))});
  const free=()=>{me.hold=true};['wheel','touchmove'].forEach(e=>app.addEventListener(e,free,{passive:true}));onLeave((f=>()=>{['wheel','touchmove'].forEach(e=>app.removeEventListener(e,free));f()})(leave0));
  const fit=()=>{const e=$('#rp');if(e)e.style.bottom=nav.offsetHeight+'px'};fit();addEventListener('resize',fit);const l1=leave;leave=()=>{removeEventListener('resize',fit);l1()};
  me.bar.show(0);quiz(r);tell(r);
};
player.addEventListener('timeupdate',()=>{if(R&&R.on&&!D)R.tick()});['play','pause'].forEach(e=>player.addEventListener(e,()=>{if(R&&!D){R.paint();if(e==='pause'&&R.on)save()}}));
function doneRead(id){if(S.read[id])return;S.read[id]=Date.now();save();toast('Done. Now tell it in your own words.')}
function quiz(r){const box=$('#rq');box.innerHTML=r.q.map((q,i)=>`<p><b>${h(q[0])}${/[?]$/.test(q[0])?'':' ...'}</b></p><div class="opts">${E.shuffle([1,2,3]).map(k=>`<button class="opt" data-q="${i}" data-k="${k}">${h(q[k])}</button>`).join('')}</div>`).join('');let left=r.q.length;
  box.onclick=e=>{const b=e.target.closest('[data-q]');if(!b||b.disabled)return;const ok=b.dataset.k==='1';b.classList.add(ok?'good':'bad');if(ok){box.querySelectorAll(`[data-q="${b.dataset.q}"]`).forEach(x=>x.disabled=true);if(!--left)doneRead(r.id)}else b.disabled=true}}
function tell(r){const box=$('#rt');let blob=null;const face=s=>{box.innerHTML=s==='rec'?`<button class="btn main wide" data-b="stop">${ico.stop}Stop</button><p class="soft small mt">Speak for about a minute. Use two of the phrases above.</p>`:`<div class="row"><button class="btn ${blob?'':'main'}" data-b="rec">${ico.mic}${blob?'Record again':'Record yourself'}</button>${blob?`<button class="btn yes" data-b="hear">${ico.play}Hear yourself</button>`:''}</div>`};face();
  box.onclick=async e=>{const b=e.target.closest('[data-b]');if(!b||b.disabled)return;b.disabled=true;const a=b.dataset.b;if(a==='rec'){hush();const ok=await recStart();if(!box.isConnected){if(ok)recStop();return}box.t=Date.now();face(ok?'rec':'')}
    if(a==='stop'){const x=await recStop();if(!box.isConnected)return;if(x&&x.size)blob=x;const y=day(),m=Math.min(5,(Date.now()-box.t)/6e4);y.say++;y.spk=(y.spk||0)+m;y.min+=m;save();face()}if(a==='hear'){b.disabled=false;mine=blob;playMine()}}}

/* ---------- actions ---------- */
let saving=false,heard=0;
const act={
  go(d){go(d.v,d.x||null)},
  set(d){const v=['min','rate'].includes(d.k)?+d.v:d.v;S.set[d.k]=v;save();const y=scrollY;draw();scrollTo(0,y)},
  drive(){startDrive(curPlan||buildPlan())},seen(){S.seen=true;save();draw()},
  light(){const l=light();S.light=l.j+1;save();startDrive(l.plan(),{read:l.read})},more(){const l=arg&&arg.part&&LES[arg.part.id];if(!l){go('today');return}startDrive(E.plan({mode:'course',min:5,les:l,from:place(l),gap:S.set.gap},clipSec))},over(d){startDrive(lessonPlan(LES[d.x],0))},
  workout(d){startDrive(unitPlan(unit(d.x)),{back:['unit',d.x]})},lesson(d){startDrive(lessonPlan(LES[d.x]),{back:null})},startAt(d){if(!confirm('Continue the course from level '+d.x+'?'))return;S.course.from=+d.x;save();draw()},async delVideo(d){if(!confirm('Delete this video for good?'))return;await VDB.del(d.x);go('videos',null,false)},
  dstop(){finish(false)},dtoggle:cmd.toggle,dagain:cmd.again,dnext:cmd.next,dback(){cmd.by(-10)},dfwd(){cmd.by(10)},dslow:cmd.slow,dparts(){parts($('#dparts').hidden)},dgo(d){parts(false);cmd.seek(+d.t+.01,true)},
  rplay(){if(!R)return;if(R.on&&!player.paused)player.pause();else R.play()},rprev(){if(R)R.step(-1)},rnext(){if(R)R.step(1)},
  rrate(d,b){if(!R)return;R.rate={1:.8,.8:.65,.65:1.15,1.15:1}[R.rate];b.textContent=R.rate+'x';b.setAttribute('aria-label','Speed '+R.rate);if(R.on)player.playbackRate=player.defaultPlaybackRate=R.rate},
  rhide(d,b){const on=$('#txt').classList.toggle('hid');b.setAttribute('aria-pressed',on);b.textContent=on?'Show the text':'Listen without the text'},
  kw(d){const r=RD[arg];if(r)toast(r.keep[+d.j][0]+' = '+r.keep[+d.j][1])},
  keep(d){const r=RD[d.x];keepIds(r).forEach(i=>{if(!mem(i)||!mem(i).l){S.items[i]=E.driveMark(mem(i),false);day().fresh++}});save();toast('Added. They come back tomorrow, in your drives and reviews.');const b=document.querySelector('[data-a=keep]');b.disabled=true;b.textContent='These are in your reviews'},
  hearAll(d){startDrive(readPlan(TOPICS.find(t=>t.id===d.x).reads),{back:['topic',d.x],read:TOPICS.find(t=>t.id===d.x).reads})},readCar(d){startDrive(readPlan([RD[d.x]],true),{back:['read',d.x],read:[RD[d.x]]})},
  role(){role()},line(d){const D0=curD(),i=+d.i;hl(i);play(`dlg-${D0.id}.${i}`).then(()=>hl(-1))},allLines(){playLines('')},allCall(){playLines('t')},
  dlgdrive(){startDrive(E.plan({mode:'dialogue',min:5,dialogues:[curD()],call:S.set.call,gap:S.set.gap},clipSec),{back:['dialogue',arg]})},
  say(d){play(d.x)},drillOne(d){go('drill',d.x)},know(d){S.items[d.x]=Object.assign({n:0,a:0},mem(d.x),{l:6,due:E.addDays(Date.now(),80),last:Date.now()});S.check=S.check.filter(x=>x!==d.x);save();toast('Marked as yours. It comes back once in a while.');draw()},
  focus(d){const f=S.set.focus,i=f.indexOf(d.x);if(i>=0){if(f.length===1){toast('Keep at least one topic in use.');return}f.splice(i,1)}else f.unshift(d.x);S.set.focus=f;save();draw()},
  delOwn(d){if(!confirm('Delete this phrase?'))return;S.own=S.own.filter(o=>o.id!==d.x);delete S.items[d.x];S.check=S.check.filter(x=>x!==d.x);save();toast('Phrase deleted.');go('library')},
  async copy(){const t=$('#prompt');try{await navigator.clipboard.writeText(t.value);toast('Copied. Paste it into Claude or ChatGPT.')}catch(e){t.focus();t.select();toast('Press and hold the text to copy it.')}},
  demo(){const {vt:t,ve:e}=S.set;demo=!demo;S=demo?example():load();if(demo){S.set.vt=t;S.set.ve=e}go('today')},
  hear(d,b){document.querySelectorAll('.hear.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');const n=++heard;playJoined([`smp.${d.v}0`,`smp.${d.v}1`],24).then(()=>{if(n===heard)b.classList.remove('on')})},
  both(){heard++;document.querySelectorAll('.hear.on').forEach(x=>x.classList.remove('on'));playJoined([`smp.${vt()}1`,`smp.${ve()}1`],150)},
  voice(d){if(D)return;hush();S.set[d.k]=d.v;save();const keep=new Set(myPacks());Object.keys(packs).forEach(p=>{if(!keep.has(p))delete packs[p]});const y=scrollY;draw();scrollTo(0,y);const f=document.querySelector(`[data-a=voice][data-v="${d.v}"]`);if(f)f.focus({preventScroll:true})},
  async offline(d,b){if(saving)return;saving=true;b.disabled=true;let ks,n;
    try{do{ks=myPacks();n=0;for(const p of ks){if(b.isConnected)b.textContent=`Saving ${++n} of ${ks.length}`;else ++n;const had=packs[p];await getPack(p);if(!had&&!D)delete packs[p]}}while(ks.join()!==myPacks().join()); // he may choose another voice while it runs
      let lost=0;try{const c=await caches.open(AC),k=(await c.keys()).map(r=>r.url);lost=ks.filter(p=>!k.some(u=>u.endsWith(url(p)))).length}catch(e){lost=ks.length}
      if(!demo)try{const c=await caches.open(AC),keep=new Set(ks.map(p=>new URL(url(p),location.href).href));for(const r of await c.keys())if(!keep.has(r.url))await c.delete(r)}catch(e){} // voices he no longer uses would fill the phone
      try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}toast(lost?`${lost} voice files could not be saved. Free some space on the phone, then try again.`:'Your voices are saved.')}
    catch(e){toast('The download stopped. Check the internet and try again.')}saving=false;if(!D&&(view==='settings'||view==='voices')){const y=scrollY;draw();scrollTo(0,y)}},
  export(){if(demo){toast('Leave the example first.');return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`say-again-backup-${E.dayKey()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
  import(){if(demo){toast('Leave the example first.');return}$('#imp').click()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&act[b.dataset.a])act[b.dataset.a](b.dataset,b)});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.c;if(k){S.set[k]=e.target.checked;save()}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('mark[data-a]')){e.preventDefault();e.target.click()}if(!D)return;if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();cmd.toggle()}if(e.key==='ArrowLeft')cmd.again();if(e.key==='ArrowRight')cmd.next();if(e.key==='Escape'){if($('#dparts')&&!$('#dparts').hidden)parts(false);else finish(false)}});
addEventListener('pagehide',save);

/* ---------- updates reach every installed copy ---------- */
let newer=false;
async function look(){try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(r.ok&&(await r.json()).v!==DATA.v){newer=true;applyUpdate()}}catch(e){}}
const calm=()=>newer&&!D&&!rec&&!demo&&['today','course','speak','progress'].includes(view);
async function applyUpdate(){if(!calm())return;
  try{if(sessionStorage.getItem('sa-up')===DATA.v)return}catch(e){return}
  try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.update()}catch(e){}
  if(!calm())return;save();try{sessionStorage.setItem('sa-up',DATA.v)}catch(e){return}location.reload()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){look();if(D&&(S.set.wake||D.live))wake(true);if(!D&&view==='today')draw()}else save()});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
if(S.pend){settleHeard();save()}
try{history.replaceState({v:'today',a:null},'')}catch(e){}
draw();look();
window.__sa={get S(){return S},get D(){return D},get R(){return R},E,cmd,ix,player,go,buildPlan,setSR(v){srBad=v}};
})();
