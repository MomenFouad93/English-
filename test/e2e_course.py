import time,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','dist'); SH='/tmp/shots'; os.makedirs(SH,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
SR="""window.__say=null;window.webkitSpeechRecognition=class{start(){setTimeout(()=>{const t=window.__say?window.__say():null;if(t===null){this.onend&&this.onend();return}
 const r=[{transcript:t}];r.isFinal=true;this.onresult({results:[r]});this.onend&&this.onend()},80)}stop(){}abort(){}};window.SpeechRecognition=undefined;
 window.speechSynthesis.speak=function(u){setTimeout(()=>u.onend&&u.onend(),120)};"""
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,x if not c else ''); bad.append(n) if not c else None
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--no-sandbox'])
    c=b.new_context(viewport={'width':430,'height':932},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=['microphone','camera'],bypass_csp=True); c.add_init_script(SR)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); g.on('dialog',lambda d:d.accept())
    shot=lambda n,f=False:g.screenshot(path=f'{SH}/{n}.png',full_page=f); A=g.click
    g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('.sign'); shot('c-today',True)
    info=g.evaluate('''()=>{const S=__sa.S;return DATA.course.flatMap(v=>v.lessons.map(l=>{const p=__sa.E.plan({mode:'course',min:0,les:l,gap:'normal'},id=>DATA.idx[id]?DATA.idx[id][2]/6000:DATA.txt[id].split(' ').length*.42+.4);return [l.id,p.dur/60,__sa.E.speakSec(p.steps)/p.dur,p.steps.every(s=>s.d>0&&isFinite(s.d)&&(s.k!=='clip'||DATA.idx[s.id]||DATA.txt[s.id]))]}))}''')
    print('lesson minutes %.1f to %.1f, speaking share %.0f%% to %.0f%%'%(min(i[1] for i in info),max(i[1] for i in info),100*min(i[2] for i in info),100*max(i[2] for i in info)))
    ok('every lesson has every clip or text',all(i[3] for i in info),[i for i in info if not i[3]]); ok('you speak about half',all(i[2]>=.47 for i in info),[(i[0],round(i[2],2)) for i in info if i[2]<.47])
    A('#nav [data-v=course]'); time.sleep(.3); shot('c-course',True); ok('day one invite',g.locator('#d1 .btn').count()==1); ok('all levels',g.locator('[data-v=level]').count()==g.evaluate('DATA.course.length'))
    A('[data-v=level] >> nth=0'); shot('c-level',True); A('[data-v=lesson] >> nth=0'); shot('c-lesson',True)
    A('.say >> nth=0'); A('[data-a=lesson]'); g.wait_for_function('__sa.D&&__sa.D.P'); time.sleep(2); ok('lesson plays',g.evaluate('__sa.D.P.playing()')); shot('c-drive')
    g.evaluate('()=>{const D=__sa.D,k=D.line.findIndex(s=>s.turn&&s.show.arb);D.P.seek(D.line[k].t0+.2)}'); time.sleep(.5); shot('c-drive-ar'); ok('Arabic prompt on your turn','Say it in English' in g.inner_text('#dstate'))
    g.evaluate('()=>{const D=__sa.D,k=D.line.findIndex(s=>s.open&&s.show.sub);D.P.seek(D.line[k].t0+.2)}'); time.sleep(.5); shot('c-drive-free')
    g.evaluate('()=>{const D=__sa.D,P=D.line.map((s,k)=>[s,k]).filter(([s])=>D.pl.units[s.u].part==="l1-1");P.slice(0,P.length*.8|0).forEach(([s,k])=>s.turn&&D.said.add(k));D.P.seek(D.line[P[P.length-1][1]].t0-3)}'); g.wait_for_function('!__sa.D',timeout=60000); time.sleep(.3); ok('lesson done',"l1-1" in g.evaluate('Object.keys(__sa.S.course.done)') and 'Lesson done' in g.inner_text('#app')); shot('c-after')
    A('#nav [data-v=today]'); ok('next lesson is 2','lesson 2' in g.inner_text('.sign'))
    # from Arabic
    A('#nav [data-v=course]'); A('[data-v=lesson]'); A('[data-v=fromar]'); shot('c-fromar'); g.evaluate("window.__say=()=>'I am in charge of bananas'")
    A('[data-b=mic]'); g.wait_for_selector('#fa u',timeout=8000); shot('c-fromar-miss'); A('[data-b=re]'); g.wait_for_selector('#fa u'); A('[data-b=no]')
    for _ in range(11): A('[data-b=q]'); A('[data-b=pass]'); A('[data-b=ok]')
    ok('from Arabic ends','11 of 12' in g.inner_text('#fa'))
    # locked drives stay locked after a lesson; games skip course sentences; exam cannot be passed silently
    A('#nav [data-v=today]')
    for m in ('mixed','shadow'):
        A(f'[data-k=mode][data-v={m}]'); A('[data-k=min][data-v="45"]'); ok(m+' plays locked',g.evaluate("__sa.buildPlan().steps.every(s=>s.k!=='clip'||DATA.idx[s.id])"))
    A('[data-k=mode][data-v=course]'); A('[data-k=min][data-v="20"]')
    g.evaluate("__sa.go('exam','1')"); A('[data-c1]'); A('[data-b=pass]'); ok('no free pass',g.locator('[data-b=ok]').count()==0)
    # exam gate
    A('#nav [data-v=course]'); A('[data-v=level] >> nth=1'); ok('level 2 closed','opens after' in g.inner_text('#app')); shot('c-level2',True)
    g.evaluate("()=>{__sa.S.course.done={'l1-1':1,'l1-2':1,'l1-3':1,'l1-4':1,'l1-5':1}}"); A('#nav [data-v=today]'); ok('exam practice after five lessons','exam practice' in g.inner_text('.sign')); shot('c-today-exam',True); A('[data-a=drive]'); g.wait_for_function('__sa.D&&__sa.D.P'); time.sleep(.6); d=g.evaluate('__sa.D.pl.dur/60'); ok('exam practice length',15<d<22,d); A('[data-a=dstop]')
    A('#nav [data-v=today]'); A('[data-v=exam]'); shot('c-exam'); A('[data-c1]')
    for k in range(10):
        t=g.evaluate('''()=>{const q=document.querySelector('#fa h1').textContent;for(const v of DATA.course)for(const l of v.lessons)for(const t of l.teach)for(const d of t.drills)if(d.ar===q)return d.en}'''); g.evaluate('t=>{window.__say=()=>t}',t if k!=3 else 'no idea'); A('[data-b=mic]'); g.wait_for_selector('[data-b=ok]',timeout=9000); A('[data-b=no]' if k==3 else '[data-b=ok]')
    ok('part one 9 of 10','9 of 10' in g.inner_text('#fa')); shot('c-part1'); A('[data-v=video]'); shot('c-video'); g.evaluate("()=>{DATA.course[0].exam.sec=10}"); A('[data-b=cam]'); g.wait_for_selector('#pv'); time.sleep(.5); shot('c-cam'); A('[data-b=rec]'); time.sleep(9.6); A('[data-b=stop]'); g.wait_for_selector('[data-b=score]'); shot('c-watch',True)
    ok('video has data',g.evaluate("(async()=>{const v=document.querySelector('video');for(let i=0;i<30&&!v.videoWidth;i++)await new Promise(r=>setTimeout(r,100));return v.videoWidth>0})()"))
    for i in range(4): A(f'[data-p="{i}"]')
    A('[data-b=score]'); ok('level passed','Level 1 passed' in g.inner_text('#vd')); shot('c-passed'); A('#nav [data-v=today]'); ok('level 2 starts','Level 2, lesson 1' in g.inner_text('.sign'))
    # leave with camera on
    A('#nav [data-v=course]'); A('#d1 .btn'); A('[data-b=cam]'); g.wait_for_selector('#pv'); g.evaluate('window.__st=document.querySelector("#pv").srcObject'); A('[data-b=rec]'); time.sleep(.4); A('#nav [data-v=today]'); time.sleep(.3); ok('camera off when leaving',g.evaluate('__st.getTracks().every(t=>t.readyState==="ended")'))
    A('#nav [data-v=progress]'); A('[data-v=videos]'); time.sleep(.4); A('[data-b=open]'); g.wait_for_selector('video'); ok('video kept',g.locator('video').count()==1); shot('c-videos',True)
    with g.expect_download() as dl: A('a[download]')
    ok('video saved',dl.value.suggested_filename.startswith('say-again-1-')); A('[data-a=delVideo]'); time.sleep(.4); ok('video deleted',g.locator('[data-v1]').count()==0)
    A('#nav [data-v=course]'); A('[data-v=level] >> nth=3'); A('[data-a=startAt]'); A('#nav [data-v=today]'); ok('start from level 4','Level 4, lesson 1' in g.inner_text('.sign'))
    A('[data-k=min][data-v="45"]'); d=g.evaluate('__sa.buildPlan().dur/60'); ok('45 min has lesson and review',35<d<47,d)
    g.evaluate('__sa.setSR(true)'); A('#nav [data-v=course]'); A('[data-v=lesson]'); A('[data-v=fromar]'); A('[data-b=mic]'); ok('self judge without recogniser','I said it' in g.inner_text('#fa')); shot('c-self')
    A('#nav [data-v=progress]'); A('[data-a=demo]'); shot('c-example',True); ok('example level','Level 2, lesson 4' in g.inner_text('.sign'),g.inner_text('.sign')[:60]); A('[data-a=demo]')
    for w in (320,375,768): 
        g.set_viewport_size({'width':w,'height':800})
        for v,x in (('today',None),('course',None),('level','1'),('lesson','l1-1'),('exam','1'),('video','1'),('speak',None),('progress',None)):
            g.evaluate('([v,x])=>__sa.go(v,x)',[v,x]); r=g.evaluate('document.documentElement.scrollWidth'); ok(f'{v} fits {w}',r<=w,r) if r>w else None
    ok('no script errors',not errs,errs[:4]); b.close()
print('FAILED: '+', '.join(bad) if bad else 'ALL PASS'); os._exit(1 if bad else 0)
