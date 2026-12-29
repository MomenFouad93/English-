/* Pure logic: memory schedule, session planner, audio stitching, speech comparison. No DOM here. */
const E=(()=>{
const DAY=864e5, FRAME=144, FSEC=.024, BPS=6000;
const INT=[0,1,3,7,16,35,80,180]; // days until the next review, by memory level
const dayKey=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayStart=(t=Date.now())=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const addDays=(t,n)=>{const d=new Date(dayStart(t));d.setDate(d.getDate()+n);return d.getTime()};

/* grade: 0 again, 1 hard, 2 good, 3 easy */
function grade(m,g,now=Date.now()){
  m=Object.assign({l:0,due:0,n:0,a:0},m);m.n++;m.last=now;
  if(g===0){m.a++;m.l=Math.max(1,m.l-2);m.due=addDays(now,0)}
  else if(g===1){m.l=Math.max(1,m.l);m.due=addDays(now,Math.max(1,Math.round(INT[m.l]/2)))}
  else{m.l=Math.min(7,Math.max(m.l,0)+(g===3?2:1));m.due=addDays(now,INT[m.l])}
  return m;
}
/* A drive has no screen check. "Say it again" means it is hard. Hearing and saying it moves a due phrase up slowly,
   to level 3 at most; higher levels need the check after parking. A phrase that is not due yet keeps its date. */
function driveMark(m,asked,now=Date.now()){
  m=Object.assign({l:0,due:0,n:0,a:0},m);const due=m.l>0&&m.due<=dayStart(now);m.last=now;
  if(asked){m.a++;m.l=Math.max(1,m.l-1);m.due=addDays(now,1)}
  else if(m.l<1){m.l=1;m.due=addDays(now,1)}
  else if(due){if(m.l<3)m.l++;m.due=addDays(now,m.l>3?Math.ceil(INT[m.l]/2):INT[m.l])}
  return m;
}
const isDue=(m,now=Date.now())=>!!m&&m.l>0&&m.due<=dayStart(now);

const NEWCAP=min=>min<=5?2:min<=10?4:min<=15?6:min<=20?8:min<=30?11:15;
const GAPS={short:.95,normal:1.35,long:1.9};

/* Session planner. dur(clipId)->seconds. Returns {steps,units}. */
function planner(dur,o){
  const steps=[],G=GAPS[o.gap]||1.35;let t=0,u=-1,cell=0;
  const units=[];
  const push=s=>{s.u=u;s.cell=cell;s.t0=t;t+=s.d;s.t1=t;steps.push(s)};
  const P={part:'',
    get t(){return t},steps,units,
    unit(kind,item,label){u++;cell++;units.push({kind,item,label,t0:t,i:u,part:P.part})},
    put(s,brk){if(brk)cell++;push(Object.assign({},s))}, // copy of a step from another plan
    clip(id,show){push({k:'clip',id,d:dur(id),show})},
    rest(d){push({k:'gap',d})},
    open(sec,show){push({k:'gap',turn:true,open:true,d:sec,show});cell++},
    turn(id,show,extra=0){push({k:'gap',turn:true,d:Math.max(1.2,dur(id)*G+.5+extra),say:id,show});cell++},
  };
  return P;
}
function intro(P,it){
  const i=it.id,p={big:it.p,ar:it.ar},q={big:it.cue,cue:1},s={big:it.s,ar:it.ar};
  P.unit('new',i,'New phrase');
  P.clip('coach.new',p);P.rest(.25);P.clip(i+'.p',p);P.turn(i+'.p',p);
  P.clip(i+'.w',p);P.turn(i+'.w',p);
  P.clip('coach.means',q);P.rest(.2);P.clip(i+'.q',q);P.rest(.7);
  P.clip('coach.sentence',s);P.rest(.2);P.clip(i+'.s',s);P.rest(.6);
  if(it.c.length>1)it.c.forEach((c,k)=>{const x={big:c};P.clip(i+'.c'+k,x);P.turn(i+'.c'+k,x)});
  P.clip('coach.whole',s);P.rest(.2);P.clip(i+'.s',s);P.turn(i+'.s',s);P.rest(.5);
}
function recall(P,it,stage){
  const i=it.id,p={big:it.p,ar:it.ar},q={big:it.cue,cue:1,arb:it.crs?1:0},s={big:it.s,ar:it.ar};
  P.unit('recall',i,'From memory');
  P.clip(i+'.q',q);P.rest(.2);if(stage<1&&!it.crs)P.clip('coach.recall',q);
  P.turn(i+'.p',q,stage<1?1.8:1.3);
  P.clip(i+'.p',p);P.turn(i+'.p',p);
  if(stage%2===1&&!it.crs){P.clip(i+'.s',s);P.turn(i+'.s',s)}
  P.rest(.5);
}
function shadow(P,it){
  const i=it.id,s={big:it.s,ar:it.ar},S=i+(it.crs?'.p':'.s');
  P.unit('shadow',i,'Shadowing');
  P.clip(S,s);P.turn(S,s);
  if(it.c.length>1)it.c.forEach((c,k)=>{const x={big:c};P.clip(i+'.c'+k,x);P.turn(i+'.c'+k,x)});
  P.clip(S,s);P.turn(S,s);
  P.clip(S,{big:it.s,ar:it.ar,with:1});P.rest(.8);
}
function dialogue(P,d,call){
  const id=n=>'dlg-'+d.id+'.'+n,L=n=>({big:d.lines[n][1],who:d.lines[n][0]===d.you?'You':'Them'});
  P.unit('talk',null,d.title);P.clip('coach.start-dialogue',{big:d.title,ar:d.ar});P.rest(.5);
  d.lines.forEach((l,n)=>{P.clip(id(n),L(n));P.rest(.35)});P.rest(.8);
  P.unit('talk',null,d.title);P.clip('coach.line',{big:d.title,ar:d.ar});P.rest(.3);
  d.lines.forEach((l,n)=>{if(n)P.unit('talk',null,d.title);P.clip(id(n),L(n));P.turn(id(n),L(n))});
  P.unit('talk',null,d.title);P.clip('coach.yourturn',{big:d.title,ar:d.ar});P.rest(.5);
  d.lines.forEach((l,n)=>{
    if(l[0]===d.you){P.turn(id(n),{big:n?'Answer: '+d.lines[n-1][1]:'You start',cue:1},1.2);P.clip(id(n),L(n));P.rest(.5)}
    else{if(n)P.unit('talk',null,d.title);P.clip(id(n)+(call?'t':''),L(n));P.rest(.15)}
  });P.rest(.8);
}
/* One course lesson. The Arabic teacher explains, then asks in Arabic; the learner says it in English before the model. */
function lesson(P,L,shuf){
  const c='crs-'+L.id,A=t=>({big:t,arb:1}),each=(k,list)=>list.forEach((t,i)=>{P.clip(c+k+i,A(t));P.rest(.4)}),it=n=>c+'-d'+n;
  const U=(kind,item)=>P.unit(kind,item||null,L.title);
  P.part=L.id;U('teach');P.clip(c+'.i0',A(L.intro[0]));P.rest(.4);L.intro.slice(1).forEach((t,i)=>{P.clip(c+'.i'+(i+1),A(t));P.rest(.4)});
  U('teach');P.clip(c+'.wa',A(L.warm.ar));P.rest(.3);P.clip(c+'.we',{big:L.warm.en});P.open(L.warm.sec,{big:L.warm.en});P.clip('tch.good',A('حلو أوي'));P.rest(.5);
  L.teach.forEach((t,k)=>{
    const p={big:t.p};U('teach');P.clip(c+'.p'+k,p);P.rest(.5);t.ex.forEach((x,i)=>{P.clip(c+'.x'+k+i,A(x));P.rest(.35)});
    P.clip(c+'.p'+k,p);P.turn(c+'.p'+k,p);P.clip(c+'.w'+k,p);P.turn(c+'.p'+k,p);
    if(!k){P.clip('tch.how',A('هقولك الجملة بالعربي، وإنت تقولها بالإنجليزي'));P.rest(.4)}
    t.drills.forEach((d,j)=>{const n=k*3+j,q={big:d.ar,arb:1,cue:1},e={big:d.en};U('drill',it(n));P.clip(it(n)+'.q',q);P.turn(it(n)+'.p',q,2);P.clip(it(n)+'.p',e);P.turn(it(n)+'.p',e);P.rest(.2)});
  });
  const D=L.teach.flatMap(t=>t.drills);
  U('teach');P.clip('tch.rapid',A('جولة سريعة'));P.rest(.5);
  shuf(D.map((d,n)=>n)).forEach(n=>{const q={big:D[n].ar,arb:1,cue:1};U('drill',it(n));P.clip(it(n)+'.q',q);P.turn(it(n)+'.p',q,1);P.clip(it(n)+'.p',{big:D[n].en});P.rest(.5)});
  U('teach');P.clip('tch.talk',A('محادثة'));P.rest(.3);L.talk.set.forEach((t,i)=>{P.clip(c+'.s'+i,A(t));P.rest(.4)});
  for(const help of [1,0]){
    if(!help){U('teach');P.clip('tch.talk2',A('من غير مساعدة'));P.rest(.5)}
    L.talk.lines.forEach((l,i)=>{
      if(l[0]==='T'){if(i)U('talkline');P.clip(c+'.k'+i,{big:l[1],who:'Them'});P.rest(.2)}
      else{const pv=L.talk.lines[i-1],q=help?{big:l[1],arb:1,cue:1}:{big:'Answer: '+(pv?pv[1]:''),cue:1};if(help)P.clip(c+'.j'+i,q);P.turn(c+'.k'+i,q,help?2:1.5);P.clip(c+'.k'+i,{big:l[2],who:'You'});if(help)P.turn(c+'.k'+i,{big:l[2]});P.rest(.3)}
    });
  }
  const f={big:L.free.en,sub:L.free.use.join('\n')};
  U('teach');L.free.ar.forEach((t,i)=>{P.clip(c+'.f'+i,A(t));P.rest(.3)});P.clip(c+'.fe',f);P.open(Math.round(L.free.sec*1.4),f);P.clip('tch.stop',A('تمام'));P.rest(.4);
  U('teach');P.clip('tch.model',A('اسمع طريقة ممكن تتقال بيها'));P.rest(.3);L.free.model.forEach((t,i)=>{P.clip(c+'.m'+i,{big:t});P.turn(c+'.m'+i,{big:t})});
  U('teach');P.clip('tch.free2',A('قولها تاني أسرع'));P.open(L.free.sec,f);P.clip('tch.stop',A('تمام'));P.rest(.4);
  U('teach');L.end.forEach((t,i)=>{P.clip(c+'.e'+i,A(t));P.rest(.4)});P.rest(.4);P.part='';
}
/* A lesson cut to the time he has. It stops only where a new block starts, and next time goes on from there.
   Returns {id,from,to,n,turns,left}: unit numbers inside the lesson, and the seconds still left in it. */
function lessonPart(P,L,shuf,dur,gap,from,limit){
  const Q=planner(dur,{gap});lesson(Q,L,shuf);let lt=0;Q.steps.forEach(s=>{if(s.turn)s.lt=lt++});const U=Q.units,n=U.length,stop=u=>u>=n||U[u].kind==='teach',at=u=>u>=n?Q.t:U[u].t0;
  if(!(from>0&&from<n&&stop(from)))from=0;
  const copy=(a,b,part)=>{for(let u=a;u<b;u++){P.part=part;P.unit(U[u].kind,U[u].item,U[u].label);if(part)P.units[P.units.length-1].lu=u;let c=null;for(const s of Q.steps)if(s.u===u){P.put(s,c!==null&&s.cell!==c);c=s.cell}}P.part=''};
  if(from){P.unit('teach',null,L.title);P.clip('tch.cont',{big:'نكمل من مكان ما وقفنا',arb:1});P.rest(.5);
    const back=[];for(let u=from-1;u>=0&&back.length<2;u--)if(U[u].kind==='drill'&&!back.some(b=>U[b].item===U[u].item))back.unshift(u);back.forEach(u=>copy(u,u+1,''))}
  let to=n;const room=limit-P.t-6;
  if(at(n)-at(from)>room+110){to=0;for(let u=from+1;u<n;u++)if(stop(u)&&(at(u)-at(from)<=room+25||!to))to=u}
  copy(from,to,L.id);
  if(to<n){P.unit('teach',null,L.title);P.clip('tch.pause',{big:'هنكمل من هنا المرة الجاية',arb:1});P.rest(.5)}
  return {id:L.id,from,to,n,turns:lt,left:Q.t-at(to),ts:U.map(u=>+(u.t0/Q.t).toFixed(3))};
}
/* One accent workout: physical cue in Arabic, words, sentences built from the end, then slow, normal and fast. */
function accent(P,U){
  const c='acc-'+U.id,A=t=>({big:t,arb:1}),ar=(k,l)=>l.forEach((t,i)=>{P.clip(c+'.'+k+i,A(t));P.rest(.4)}),N=()=>P.unit('teach',null,U.title);
  P.part='acc:'+U.id;N();P.clip('tch.acc',A('تمرين أكسنت'));P.rest(.3);ar('w',U.why);ar('h',U.how);
  N();P.clip('tch.accwords',A('كلمات'));P.rest(.4);U.words.forEach((w,i)=>{const x={big:U.mark[i]};for(let r=0;r<1;r++){P.clip(c+'.o'+i,x);P.turn(c+'.o'+i,x)}});
  U.build.forEach((b,i)=>{N();if(!i){P.clip('tch.accbuild',A('من الآخر للأول'));P.rest(.4)}b.forEach((t,j)=>{const x={big:t};P.clip(c+'.b'+i+j,x);P.turn(c+'.b'+i+j,x)})});
  U.lines.forEach((l,i)=>{N();if(!i){P.clip('tch.acclines',A('بالراحة، عادي، سريع'));P.rest(.4)}const x={big:l.m};for(const k of ['s','l','f']){P.clip(c+'.'+k+i,x);P.turn(c+'.'+k+i,x)}});
  N();P.clip('tch.acctest',A('قولها مع الصوت'));P.rest(.4);const x={big:U.test.m};P.clip(c+'.lz',x);P.turn(c+'.lz',x);for(const k of ['s','l','f']){P.clip(c+'.'+k+'z',{big:U.test.m,with:1});P.rest(.9)}
  N();ar('t',U.tip);P.part='';
}
/* A story, a conversation or a text. say: a gap after every sentence, to repeat it. */
function read(P,R,say){
  R.lines.forEach((l,n)=>{const id='rd-'+R.id+'.'+n,x={big:l[1]};if(l[0]!=='N')x.who=l[0];if(l[2]||!n){if(n)P.rest(l[0]==='N'&&R.lines[n-1][0]==='N'?.55:.35);P.unit('read',null,R.t)}
    P.clip(id,x);if(say)P.turn(id,x);else P.rest(.22)});P.rest(1);
}
const speakSec=steps=>steps.reduce((a,s)=>a+(s.turn?s.d:0),0);
/* graduated recall: a new phrase comes back after about 30 s, 2 min, 5 min, 10 min */
const STAGES=[30,120,300,600];
function plan({mode,min,fresh=[],review=[],dialogues=[],call=false,gap='normal',les=null,from=0,fill='accent',reads=[],say=false,hi=null,bye=null,acc=[],shuf=shuffle},dur){
  const P=planner(dur,{gap}),total=min*60;
  const start=mode==='shadow'?'coach.start-shadow':mode==='dialogue'||mode==='course'||mode==='accent'||mode==='reads'?null:'coach.start-recall';
  let part=null,dl=0;
  if(hi){P.unit('teach',null,'Light day');P.clip('tch.'+hi,{big:'النهارده خفيف',arb:1});P.rest(.6)}
  if(mode==='course'){if(les){part=lessonPart(P,les,shuf,dur,gap,from,total||1e9);if(part.to<part.n)review=[];
      // something different after the lesson each day
      if(part.to===part.n&&total-P.t>200){if(fill==='accent'&&acc[0]&&total-P.t>270)accent(P,acc[0]);else if(fill==='talk'&&dialogues[0]){dialogue(P,dialogues[0],call);dl=1}else les.teach.forEach((t,k)=>{const j=(k*7)%3,id='crs-'+les.id+'-d'+(k*3+j),d=t.drills[j];shadow(P,{id,crs:les.id,s:d.en,c:[d.en],ar:''})})}
      if(review.length&&total-P.t>60){P.unit('teach',null,'Review');P.clip('tch.review',{big:'نراجع اللي فات',arb:1});P.rest(.6)}}
    else{P.unit('teach',null,'Exam practice');P.clip('tch.prep',{big:'تجهيز للامتحان',arb:1});P.rest(.6)}}
  if(start){P.unit('coach',null,'Start');P.clip(start,{big:'Say it out loud in every gap'});P.rest(.8)}
  if(mode==='reads')reads.forEach(r=>read(P,r,say));
  else if(mode==='accent'){for(const u of acc){if(P.t>0&&P.t>total-150)break;accent(P,u)}}
  else if(mode==='dialogue'){for(const d of dialogues){if(P.t>total-60&&P.t>30&&P.units.some(u=>u.kind==='talk'))break;dialogue(P,d,call)}}
  else if(mode==='shadow'){
    const all=review.concat(fresh);for(const it of all){if(P.t>total-20)break;shadow(P,it)}
  }else{
    const talk=mode==='mixed'&&min>=20&&dialogues[0]?dialogues[0]:null;
    const end=total-(talk?200:0)-8;
    const F=fresh.slice(0,NEWCAP(min)),R=review.slice(),pend=[];let turn=0;
    while(P.t<end){
      pend.sort((a,b)=>a.at-b.at);
      if(pend[0]&&pend[0].at<=P.t){const x=pend.shift();recall(P,x.it,x.st);
        const nx=x.st+1;if(nx<STAGES.length&&!x.rev)pend.push({it:x.it,st:nx,at:P.t+STAGES[nx]});continue}
      const canNew=F.length&&P.t<end-90;
      if(R.length&&(!canNew||turn%3!==2)){const it=R.shift();turn++;recall(P,it,1);pend.push({it,st:2,at:P.t+240,rev:1});continue}
      if(canNew){const it=F.shift();turn=0;intro(P,it);pend.push({it,st:0,at:P.t+STAGES[0]});continue}
      if(pend[0]){pend[0].at=0;continue}
      break;
    }
    // a long drive with few phrases: shadow today's sentences, then more conversations
    const used=[...new Set(P.units.map(u=>u.item).filter(Boolean))],all=fresh.concat(review);
    if(mode!=='course'&&used.length>2)for(const id of used){if(P.t>=end-20)break;shadow(P,all.find(i=>i.id===id))}
    if(talk){dialogue(P,talk,call);dl=1}
    while(used.length>2&&dialogues[dl]&&P.t<total-100)dialogue(P,dialogues[dl++],call);
  }
  if(P.steps.length>2&&mode!=='course'&&mode!=='accent'&&mode!=='reads'&&!bye){P.unit('coach',null,'End');P.clip('coach.end',{big:'Well done'});P.rest(.6)}
  if(bye){P.unit('teach',null,'Light day');P.clip('tch.'+bye,{big:'حلو أوي',arb:1});P.rest(.5)}
  return {steps:P.steps,units:P.units,dur:P.t,part};
}
/* Join MP3 frames byte by byte. get(id)->Uint8Array. Works because every clip is CBR with no bit reservoir. */
function stitch(steps,get,silence,rate=1){
  let n=0;const parts=[],line=[];
  for(const s of steps){
    if(s.k==='clip'){const b=get(s.id);parts.push(b);line.push(Object.assign({},s,{t0:n/BPS,t1:(n+b.length)/BPS}));n+=b.length}
    else{const f=Math.max(1,Math.round(s.d*rate/FSEC)),b=new Uint8Array(f*FRAME);for(let i=0;i<f;i++)b.set(silence,i*FRAME);
      parts.push(b);line.push(Object.assign({},s,{t0:n/BPS,t1:(n+b.length)/BPS}));n+=b.length}
  }
  return {parts,line,dur:n/BPS};
}
function at(line,t){let a=0,b=line.length-1;while(a<b){const m=(a+b)>>1;if(line[m].t1<=t)a=m+1;else b=m}return a}
/* "Again": start of the current say-cell, or the one before when pressed right at its start */
function againTo(line,t){
  const i=at(line,t);let c=line[i].cell,k=i;while(k>0&&line[k-1].cell===c)k--;
  if(t-line[k].t0<1.2&&k>0){c=line[k-1].cell;k--;while(k>0&&line[k-1].cell===c)k--}
  return line[k].t0+.01;
}
function nextTo(line,t){const i=at(line,t),u=line[i].u;let k=i;while(k<line.length-1&&line[k].u===u)k++;return line[k].u===u?line[line.length-1].t1-.05:line[k].t0+.01}

/* ---------- speech comparison ---------- */
const ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS=',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');
const num=n=>n<20?ONES[n]:n<100?TENS[n/10|0]+(n%10?' '+ONES[n%10]:''):n<1000?ONES[n/100|0]+' hundred'+(n%100?' '+num(n%100):''):String(n);
const CON={"won't":'will not',"can't":'can not','cannot':'can not',"let's":'let us','gonna':'going to','wanna':'want to','ok':'okay',"shan't":'shall not','grey':'gray'};
function words(t){
  t=String(t).toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/(\d)%/g,'$1 percent').replace(/\b\d{1,3}\b/g,x=>num(+x)).replace(/[-/]/g,' ').replace(/[^a-z0-9' ]+/g,' ');
  const out=[];
  t.split(/\s+/).filter(Boolean).forEach(w=>{
    w=w.replace(/^'+|'+$/g,'');if(!w)return;
    if(CON[w])return out.push(...CON[w].split(' '));
    const m=w.match(/^(.+)(n't|'re|'ll|'ve|'m|'d|'s)$/);
    if(m)return out.push(m[1],{"n't":'not',"'re":'are',"'ll":'will',"'ve":'have',"'m":'am',"'d":'would',"'s":'is'}[m[2]]);
    out.push(w);
  });
  const j=[];for(let i=0;i<out.length;i++){if(out[i].length===1&&!/[ai]/.test(out[i])||(out[i].length===1&&out[i+1]&&out[i+1].length===1)){let s=out[i];while(out[i+1]&&out[i+1].length===1){s+=out[++i]}j.push(s)}else j.push(out[i])}
  return j;
}
function ed(a,b){const m=a.length,n=b.length;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[n]}
const HOM=[['their','there'],['its','it'],['two','to','too'],['for','four'],['by','buy','bye'],['right','write'],['weight','wait'],['here','hear'],['one','won'],['we','wee'],['meet','meat'],['would','had'],['is','has','us']];
const same=(a,b)=>a===b||(a.length>4&&b.length>3&&ed(a,b)<=1)||HOM.some(h=>h.includes(a)&&h.includes(b));
function compare(target,heard){
  const shown=String(target).split(/\s+/).filter(Boolean),T=[],own=[];
  shown.forEach((w,i)=>words(w).forEach(x=>{T.push(x);own.push(i)}));
  const H=words(heard),m=T.length,n=H.length,L=Array.from({length:m+1},()=>new Uint16Array(n+1));
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)L[i][j]=same(T[i],H[j])?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const hit=new Array(m).fill(false);let i=0,j=0;
  while(i<m&&j<n){if(same(T[i],H[j])&&L[i][j]===L[i+1][j+1]+1){hit[i]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  const ok=shown.map((w,k)=>{const x=own.map((o,q)=>o===k?hit[q]:null).filter(v=>v!==null);return !x.length||x.filter(Boolean).length*2>=x.length});
  return {score:m?hit.filter(Boolean).length/m:0,words:shown.map((w,k)=>({w,ok:ok[k]}))};
}
function streak(days,now=Date.now()){let n=0,t=dayStart(now);const on=k=>days[k]&&(days[k].min>=1||days[k].rev>0||days[k].say>0);if(!on(dayKey(t)))t=addDays(t,-1);while(on(dayKey(t))){n++;t=addDays(t,-1)}return n}
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
return {speakSec,lesson,DAY,FRAME,FSEC,BPS,INT,dayKey,dayStart,addDays,grade,driveMark,isDue,NEWCAP,plan,stitch,at,againTo,nextTo,words,compare,streak,shuffle};
})();
if(typeof module!=='undefined')module.exports=E;
