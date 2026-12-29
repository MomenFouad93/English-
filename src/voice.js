/* Measures speech on the phone, no internet: speed, pauses, time to start, rhythm and melody against a model.
   It does not judge single sounds. Pure functions on Float32Array samples, testable in Node. */
const VX=(()=>{
const SR=16000,HOP=160; // 10 ms frames
function to16k(x,sr){if(sr===SR)return x;const r=sr/SR,n=Math.floor(x.length/r),y=new Float32Array(n);
  for(let i=0;i<n;i++){const a=i*r,b=Math.min(x.length,a+r);let s=0,c=0;for(let j=Math.floor(a);j<b;j++){s+=x[j];c++}y[i]=c?s/c:0}return y}
const med=a=>{if(!a.length)return 0;const b=Array.from(a).sort((x,y)=>x-y);return b[b.length>>1]};
const pct=(a,p)=>{const b=Array.from(a).sort((x,y)=>x-y);return b[Math.max(0,Math.min(b.length-1,Math.floor(p*b.length)))]};
function levels(x){const n=Math.max(0,Math.floor((x.length-400)/HOP)+1),e=new Float32Array(n);
  for(let i=0;i<n;i++){let s=0,p=0;const o=i*HOP;for(let j=0;j<400;j++){const v=x[o+j]-.95*p;p=x[o+j];s+=v*v}e[i]=10*Math.log10(s/400+1e-10)}return e}
function smooth(a,k){const n=a.length,b=new Float32Array(n);for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-k);j<=Math.min(n-1,i+k);j++){s+=a[j];c++}b[i]=s/c}return b}
/* where there is speech, as [from,to] in frames */
function spans(e){
  if(e.length<5)return [];const s=smooth(e,1),lo=pct(s,.1),hi=pct(s,.97);if(hi-lo<9)return [];
  const th=Math.max(lo+Math.min(9,(hi-lo)*.35),hi-32),r=[];let a=-1;
  for(let i=0;i<=s.length;i++){const on=i<s.length&&s[i]>th;if(on&&a<0)a=i;if(!on&&a>=0){r.push([a,i]);a=-1}}
  const m=[];for(const q of r){const l=m[m.length-1];if(l&&q[0]-l[1]<12)l[1]=q[1];else m.push(q.slice())}
  return m.filter(q=>q[1]-q[0]>=7);
}
/* pitch in Hz per frame (0 = no voice), autocorrelation on 8 kHz */
function pitch(x,step=1){
  const n=Math.max(0,Math.floor((x.length-800)/HOP)+1),f=new Float32Array(n),h=new Float32Array(x.length>>1);
  for(let i=0;i<h.length;i++)h[i]=(x[2*i]+x[2*i+1])/2;
  const W=320,L0=20,L1=114;
  for(let i=0;i<n;i+=step){const o=i*HOP>>1;if(o+W+L1>h.length)break;let e0=0;for(let j=0;j<W;j++)e0+=h[o+j]*h[o+j];if(e0/W<1e-6)continue;
    let best=0,bl=0;const c=new Float32Array(L1+2);
    for(let l=L0-1;l<=L1;l++){let s=0,e1=0;for(let j=0;j<W;j+=2){s+=h[o+j]*h[o+j+l];e1+=h[o+j+l]*h[o+j+l]}c[l]=s*2/Math.sqrt(e0*e1*2+1e-12)}
    for(let l=L0;l<L1;l++)if(c[l]>c[l-1]&&c[l]>=c[l+1]&&c[l]>best+.02){best=c[l];bl=l}
    if(best>.5){const v=8000/bl;for(let k=0;k<step&&i+k<n;k++)f[i+k]=v}}
  const g=new Float32Array(n),m=med(f.filter(v=>v>0));
  for(let i=0;i<n;i++){let v=f[i];if(v){if(v>m*1.75)v/=2;else if(v<m*.57)v*=2;const w=[];for(let j=Math.max(0,i-2);j<=Math.min(n-1,i+2);j++)if(f[j])w.push(f[j]);g[i]=w.length>=3?v:0}}
  return g;
}
/* one count per syllable: loudness peaks that carry voice, with a dip between them (after de Jong and Wempe) */
function syllables(e,f,sp){
  const s=smooth(e,2);let n=0;
  for(const [a,b] of sp){let last=-1e9,dip=1e9,top=-1e9;for(let i=a;i<b;i++)top=Math.max(top,s[i]);
    for(let i=a;i<b;i++){dip=Math.min(dip,s[i]);const pk=(i===0||s[i]>=s[i-1])&&(i===s.length-1||s[i]>s[i+1]);if(!pk||s[i]<top-22)continue;
      let v=0;for(let j=Math.max(0,i-3);j<=Math.min(f.length-1,i+3);j++)if(f[j]>0)v++;if(v<3)continue;
      if(last<-1e8){n++;last=s[i];dip=s[i]}else if(s[i]-dip>=1.6&&last-dip>=1.2){n++;last=s[i];dip=s[i]}else if(s[i]>last)last=s[i]}}
  return n;
}
function measure(x,sr){
  x=to16k(x,sr);const e=levels(x),sp=spans(e);if(!sp.length)return null;
  const f=pitch(x,x.length>SR*12?2:1),a=sp[0][0],b=sp[sp.length-1][1],gaps=[];
  for(let i=1;i<sp.length;i++){const g=(sp[i][0]-sp[i-1][1])/100;if(g>=.25)gaps.push(g)}
  const talk=sp.reduce((t,q)=>t+q[1]-q[0],0)/100,span=(b-a)/100,syl=syllables(e,f,sp);if(!syl)return null; // noise, no voice
  return {start:a/100,span,talk,syl,rate:syl/span,art:syl/talk,pauses:gaps.filter(g=>g>=.4).length,longest:gaps.length?Math.max(...gaps):0,quiet:1-Math.min(1,(span-gaps.reduce((t,g)=>t+g,0))/span)};
}
/* 20 log bands per frame, for lining two recordings up */
const N=512,cs=new Float32Array(N/2),sn=new Float32Array(N/2),win=new Float32Array(400);
for(let i=0;i<N/2;i++){cs[i]=Math.cos(2*Math.PI*i/N);sn[i]=-Math.sin(2*Math.PI*i/N)}for(let i=0;i<400;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/399);
const rev=new Uint16Array(N);for(let i=0;i<N;i++){let r=0;for(let b=0;b<9;b++)if(i>>b&1)r|=1<<8-b;rev[i]=r}
const mel=h=>1127*Math.log(1+h/700),B=20,edges=[];{const a=mel(120),b=mel(6500);for(let i=0;i<B+2;i++)edges.push(700*(Math.exp((a+(b-a)*i/(B+1))/1127)-1)/SR*N)}
function bands(x,a,b){const out=[],re=new Float32Array(N),im=new Float32Array(N);
  for(let i=a;i<b;i++){re.fill(0);im.fill(0);const o=i*HOP;for(let j=0;j<400;j++){const v=(x[o+j]||0)-.95*(x[o+j-1]||0);re[rev[j]]=v*win[j]}
    for(let s=2;s<=N;s<<=1){const h=s>>1,t=N/s;for(let k=0;k<N;k+=s)for(let j=0;j<h;j++){const p=k+j+h,c=cs[j*t],d=sn[j*t],r=re[p]*c-im[p]*d,q=re[p]*d+im[p]*c;re[p]=re[k+j]-r;im[p]=im[k+j]-q;re[k+j]+=r;im[k+j]+=q}}
    const v=new Float32Array(B);for(let m=0;m<B;m++){let s=0;const l=edges[m],c=edges[m+1],r=edges[m+2];for(let k=Math.max(1,Math.ceil(l));k<r&&k<N/2;k++)s+=(re[k]*re[k]+im[k]*im[k])*(k<c?(k-l)/(c-l):(r-k)/(r-c));v[m]=Math.log(s+1e-8)}out.push(v)}
  const mu=new Float32Array(B);out.forEach(v=>{for(let m=0;m<B;m++)mu[m]+=v[m]/out.length});return out.map(v=>v.map((q,m)=>q-mu[m]))}
function corr(a,b){const n=a.length;let ma=0,mb=0;for(let i=0;i<n;i++){ma+=a[i]/n;mb+=b[i]/n}let x=0,y=0,z=0;for(let i=0;i<n;i++){const p=a[i]-ma,q=b[i]-mb;x+=p*q;y+=p*p;z+=q*q}return y&&z?x/Math.sqrt(y*z):0}
function line(f,a,b){ // pitch in semitones around the speaker's own middle, holes filled
  const v=[];for(let i=a;i<b;i++)if(f[i]>0)v.push(f[i]);if(v.length<8)return null;const m=med(v),y=new Float32Array(b-a);let last=null,hole=0;
  for(let i=a;i<b;i++){if(f[i]>0){const q=12*Math.log2(f[i]/m);if(last===null)y.fill(q,0,i-a);else if(hole){const s=y[i-a-hole-1]??q;for(let k=0;k<hole;k++)y[i-a-hole+k]=s+(q-s)*(k+1)/(hole+1)}y[i-a]=q;last=q;hole=0}else{hole++;y[i-a]=last??0}}
  return smooth(y,4)}
/* you against the model, same sentence */
function match(mx,msr,ux,usr){
  const P=(x,sr)=>{x=to16k(x,sr);const e=levels(x),sp=spans(e);if(!sp.length)return null;const a=sp[0][0],b=sp[sp.length-1][1];return {x,e,sp,a,b,f:pitch(x),bd:bands(x,a,b)}};
  const M=P(mx,msr),U=P(ux,usr);if(!M||!U)return null;const n=M.b-M.a,m=U.b-U.a;if(n<15||m<15||m>n*4)return null;
  const D=(i,j)=>{let s=0;const p=M.bd[i],q=U.bd[j];for(let k=0;k<B;k++){const d=p[k]-q[k];s+=d*d}return Math.sqrt(s)};
  const w=Math.max(Math.abs(n-m)*.4+20,Math.max(n,m)*.3),C=new Float32Array(n*m).fill(1e9),T=new Uint8Array(n*m);
  for(let i=0;i<n;i++){const c=i*m/n;for(let j=Math.max(0,Math.floor(c-w));j<Math.min(m,c+w);j++){const d=D(i,j),k=i*m+j;if(!i&&!j){C[k]=d;continue}
    const g=i&&j?C[k-m-1]:1e9,u=i?C[k-m]+d*.4:1e9,l=j?C[k-1]+d*.4:1e9;if(g<=u&&g<=l){C[k]=g+d;T[k]=0}else if(u<=l){C[k]=u+d;T[k]=1}else{C[k]=l+d;T[k]=2}}}
  let i=n-1,j=m-1;const map=new Float32Array(n),cnt=new Float32Array(n);let cost=0,len=0;while(1){map[i]+=j;cnt[i]++;cost+=D(i,j);len++;if(!i&&!j)break;const t=T[i*m+j];if(t===0){i--;j--}else if(t===1)i--;else j--;if(i<0||j<0)break}
  for(let k=0;k<n;k++)map[k]=cnt[k]?map[k]/cnt[k]:(k?map[k-1]:0);
  const em=smooth(M.e.slice(M.a,M.b),4),eu=smooth(U.e.slice(U.a,U.b),4),eu2=em.map((_,k)=>eu[Math.min(m-1,Math.round(map[k]))]),lm=line(M.f,M.a,M.b),lu=line(U.f,U.a,U.b);
  // timing: how evenly your time follows the model's, in 0.2 s pieces
  const dev=[];const H=20,rt=m/n;for(let k=0;k+H<n;k+=10)dev.push(Math.abs(Math.log(Math.max(.08,(map[k+H]-map[k])/H)/rt)));const tim=dev.length?dev.reduce((a,b)=>a+b,0)/dev.length:0;
  const pu=lu?em.map((_,k)=>lu[Math.min(m-1,Math.round(map[k]))]):null,sd=a=>{let q=0,s=0;a.forEach(v=>q+=v/a.length);a.forEach(v=>s+=(v-q)**2/a.length);return Math.sqrt(s)};
  const gu=measure(ux,usr),gm=measure(mx,msr);if(!gu||!gm)return null;
  return {speed:m/n,same:cost/len,energy:corr(em,eu2),timing:tim,tune:lm&&pu?corr(lm,pu):null,range:lm&&lu?sd(lu)/Math.max(.3,sd(lm)):null,extra:Math.max(0,gu.pauses-gm.pauses),longest:gu.longest,start:gu.start,
    model:{e:em,p:lm,n},you:{e:eu,p:lu,n:m}};
}
return {SR,to16k,levels,spans,pitch,syllables,measure,match,corr,smooth};
})();
if(typeof module!=='undefined')module.exports=VX;
