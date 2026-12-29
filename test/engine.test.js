const E=require('../src/engine.js'),assert=require('assert'),{execSync}=require('child_process');
const data=JSON.parse(execSync('python3 -c "import sys,json;sys.path.insert(0,\'tools\');from clips import build;print(json.dumps(build()[0]))"',{maxBuffer:1e8}));
const items=data.packs.flatMap(p=>p.items);
const dur=id=>/^dlg/.test(id)?3.6:/\.s$/.test(id)?4:/\.q$/.test(id)?3:/\.w$/.test(id)?2.4:1.6;
// planner
for(const min of [10,20,30,45])for(const mode of ['mixed','recall','shadow','dialogue']){
  const r=E.plan({mode,min,fresh:items.slice(0,120),review:items.slice(120,150),dialogues:data.dialogues},dur);
  console.log(mode,min,'->',(r.dur/60).toFixed(1),'min, units',r.units.length,'turns',r.steps.filter(s=>s.turn).length);
  assert(r.dur>min*60*.75&&r.dur<min*60+150,mode+min+' length '+r.dur/60);
  for(let i=1;i<r.steps.length;i++)assert(Math.abs(r.steps[i].t0-r.steps[i-1].t1)<1e-6);
}
{const r=E.plan({mode:'recall',min:20,fresh:items.slice(0,40),review:[]},dur);
 const first=r.units.filter(u=>u.item===items[0].id).map(u=>Math.round(u.t0));console.log('spacing of first phrase (s):',first);assert(first.length>=5)}
{const r=E.plan({mode:'recall',min:20,fresh:[],review:items.slice(0,2)},dur);assert(r.dur<200)}
// stitch
{const r=E.plan({mode:'mixed',min:10,fresh:items.slice(0,9),review:[],dialogues:[]},dur);
 const s=E.stitch(r.steps,id=>new Uint8Array(Math.round(dur(id)/.024)*144),new Uint8Array(144),1.25);
 assert.equal(s.parts.reduce((a,b)=>a+b.length,0)/6000,s.dur);
 const k=s.line.findIndex(x=>x.turn);const a=E.againTo(s.line,s.line[k].t0+.5);assert(s.line[E.at(s.line,a)].k==='clip'&&a<s.line[k].t0);
 const nx=E.nextTo(s.line,a);assert(s.line[E.at(s.line,nx)].u===s.line[k].u+1);
 let t=100,p;for(let i=0;i<8;i++){p=t;t=E.againTo(s.line,t);assert(t<p)}}
// compare
const c=(a,b)=>E.compare(a,b).score;
assert(c("Let's push the meeting back to ten percent.","let us push the meeting back to 10%")===1);
assert(c("I didn't catch that","i did not catch that")===1);assert(c("OEE went up","o e e went up")===1);
assert(c("could you say that again","could you see that again")<1);assert(c("we're on track","banana")===0);
assert(c("It's been signed off","it has been signed off")===1);
assert.deepEqual(E.compare("push the meeting back","push meeting back").words.map(w=>w.ok),[true,false,true,true]);
for(const i of items){assert(c(i.p,i.p)===1,i.p);assert(c(i.s,i.s)===1,i.s)}
// memory
const now=new Date(2026,11,29,8).getTime();let m;for(const g of [2,2,2,2,2,2,2,2])m=E.grade(m,g,now);assert(m.l===7);
assert(E.isDue(E.grade({l:3},0,now),now));assert(!E.isDue(E.grade({l:0},2,now),now));assert(E.isDue(E.grade({l:0},2,now),now+E.DAY));
assert(E.driveMark({l:4},false,now).l===4&&E.driveMark({l:4},true,now).l===3);
assert(E.streak({'2026-12-28':{min:5},'2026-12-27':{min:5}},now)===2);assert(E.streak({},now)===0);
console.log('engine ok');
{let m,t=now,ls=[];for(let i=0;i<30;i++){if(!m||E.isDue(m,t)||i<2)m=E.driveMark(m,false,t);ls.push(m.l);t=E.addDays(t,1)}assert(Math.max(...ls)===3&&ls[0]===1);const far={l:6,due:E.addDays(now,80)};assert(E.driveMark(far,false,now).due===far.due&&E.driveMark(far,true,now).l===5);console.log('drive memory ok',ls.join(''))}

{const L=data.course[0].lessons[0],d2=id=>/\.[iwxfeajs]\w*$|\.q$/.test(id)?4:2.4;let from=0,k=0,said=0,seen=[];
 while(1){const r=E.plan({mode:'course',min:5,les:L,from},d2);const p=r.part;console.log('5 min session',++k,'units',p.from+'-'+p.to,'of',p.n,(r.dur/60).toFixed(1)+' min, left',(p.left/60).toFixed(1));assert(p.from===from&&p.to>from);assert(r.dur<7.2*60,'too long');for(let i=1;i<r.steps.length;i++)assert(Math.abs(r.steps[i].t0-r.steps[i-1].t1)<1e-6);
  for(let i=1;i<r.steps.length;i++)assert(r.steps[i].u>=r.steps[i-1].u&&r.steps[i].cell>=r.steps[i-1].cell);r.units.forEach(u=>u.lu!=null&&seen.push(u.lu));if(p.to>=p.n)break;from=p.to;assert(k<8)}
 assert.deepEqual(seen,[...Array(seen.length).keys()]);
 for(const min of [5,10,15,20,30,45])for(const fill of ['accent','talk','shadow']){const r=E.plan({mode:'course',min,les:L,fill,acc:data.accent,dialogues:data.dialogues,review:items.slice(0,40)},d2);assert(r.dur>min*60*.6&&r.dur<min*60+130,min+' '+fill+' '+r.dur/60)}
 const f=E.plan({mode:'course',min:0,les:L},d2);assert(f.part.to===f.part.n&&f.part.left===0);console.log('time-boxed lessons ok')}

{const r=E.plan({mode:'course',min:45,les:data.course[0].lessons[0],fill:'talk',dialogues:data.dialogues,review:items.slice(0,6)},id=>2.5);const t=r.units.filter(u=>u.kind==='talk').map(u=>u.label).filter((x,i,a)=>x!==a[i-1]);assert(new Set(t).size===t.length,'same conversation twice: '+t);console.log('no conversation twice',t.length)}
