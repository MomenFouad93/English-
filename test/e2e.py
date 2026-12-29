import sys, time, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','dist'); SH=os.environ.get('SHOTS','/tmp/shots'); os.makedirs(SH,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/'
FAKE_SR="""window.__say=null;window.webkitSpeechRecognition=class{start(){setTimeout(()=>{const t=window.__say?window.__say():null;if(t===null){this.onend&&this.onend();return}
 const r=[{transcript:t}];r.isFinal=true;this.onresult({results:[r]});this.onend&&this.onend()},150)}stop(){}abort(){}};delete window.SpeechRecognition;window.SpeechRecognition=undefined;"""
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,x if not c else ''); 
    if not c: bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--no-sandbox'])
    # security policy on: the page must work without any exception
    c0=b.new_context(); g0=c0.new_page(); e0=[]; g0.on('console',lambda m:e0.append(m.text) if m.type=='error' else None); g0.goto(URL); g0.click('[data-a=drive]'); time.sleep(2.5); ok('works under its security policy',not e0 and g0.locator('#dstate').inner_text()!='Loading the voices',e0[:3]); c0.close()
    c=b.new_context(bypass_csp=True,viewport={'width':430,'height':932},device_scale_factor=2,has_touch=True,is_mobile=True,permissions=['microphone']); c.add_init_script(FAKE_SR)
    g=c.new_page(); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    shot=lambda n,full=False:g.screenshot(path=f'{SH}/{n}.png',full_page=full)
    A=lambda s:g.click(s)
    g.goto(URL); g.wait_for_selector('.sign'); shot('today',True)
    ok('today shows the lesson','Start the lesson' in g.inner_text('#app'))
    # every mode and length builds
    for m in ['shadow','dialogue','mixed']:
        for n in ['10','45','20']:
            A(f'[data-k=min][data-v="{n}"]'); A(f'[data-k=mode][data-v={m}]')
            d=g.evaluate('__sa.buildPlan().dur/60'); ok(f'plan {m} {n}',abs(d-int(n))<int(n)*.25+1.5,d)
    A('[data-k=min][data-v="10"]')
    # drive
    A('[data-a=drive]'); g.wait_for_function('__sa.D&&__sa.D.P&&document.querySelector("#dstate").textContent!=="Loading the voices"'); time.sleep(3)
    ok('drive plays',g.evaluate('__sa.D.P.playing()&&__sa.D.P.time()>1')); shot('drive')
    dur=g.evaluate('[document.querySelector("audio")?1:0,__sa.D.dur]')
    g.evaluate('()=>{const D=__sa.D,k=D.line.findIndex(s=>s.turn);D.P.seek(D.line[k].t0+.3)}'); time.sleep(.7); ok('your turn is green',g.evaluate('document.querySelector("#dsign").classList.contains("go")')); shot('drive-turn')
    t=g.evaluate('__sa.D.P.time()'); A('[data-a=dagain]'); time.sleep(.3); ok('say again goes back',g.evaluate('__sa.D.P.time()')<t)
    u=g.evaluate('__sa.D.line[__sa.D.i<0?0:__sa.D.i].u'); A('[data-a=dnext]'); time.sleep(.5); ok('skip goes on',g.evaluate('__sa.D.line[__sa.D.i].u')>u)
    A('[data-a=dtoggle]'); time.sleep(.3); ok('pause',not g.evaluate('__sa.D.P.playing()') and 'Paused' in g.inner_text('#dstate')); A('[data-a=dtoggle]'); time.sleep(.3); ok('resume',g.evaluate('__sa.D.P.playing()'))
    # recall unit + again marks hard, then let the end play
    g.evaluate('()=>{const D=__sa.D,u=D.pl.units.find(x=>x.kind==="recall");window.__rid=u.item;D.P.seek(D.line.find(s=>s.u===u.i).t0+1.5)}'); time.sleep(.5); shot('drive-recall'); A('[data-a=dagain]'); time.sleep(.2)
    ok('again marks hard',g.evaluate('__sa.D.asked.has(__rid)'))
    # play through a stretch fast
    g.evaluate('()=>{const D=__sa.D;D.P.seek(D.line.find(s=>s.u===D.pl.units.find(x=>x.kind==="recall").i+1).t0-.6)}'); time.sleep(1.6)
    g.evaluate('()=>{const D=__sa.D;D.P.seek(D.dur-1)}'); g.wait_for_function('!__sa.D',timeout=8000); time.sleep(.3)
    ok('after screen',g.locator('text=Check them now').count()==1); shot('after')
    ok('items scheduled',g.evaluate('Object.values(__sa.S.items).filter(m=>m.l>0).length')>0)
    # check
    A('text=Check them now'); g.wait_for_selector('[data-b=show]'); shot('check'); A('[data-b=show]'); time.sleep(.3); shot('check-back'); n=0
    while g.locator('[data-g]').count() and n<30:
        A('[data-g="2"]' if n else '[data-g="0"]'); n+=1; time.sleep(.05)
        if g.locator('[data-b=show]').count(): A('[data-b=show]')
    ok('check finishes','from memory' in g.inner_text('#ck')); A('text=Done')
    # drill with speech recognition
    A('#nav [data-v=speak]'); shot('speak',True); A('[data-v=drill]'); g.wait_for_selector('[data-b=mic]'); shot('drill')
    g.evaluate('window.__say=()=>(document.querySelector(".sign .big")||{textContent:""}).textContent.split(" ").slice(0,-1).join(" ")+" banana"'); A('[data-b=mic]'); g.wait_for_selector('.words',timeout=9000); shot('drill-miss'); ok('missed word shown',g.locator('.words .n').count()>=1)
    g.evaluate('window.__say=()=>(document.querySelector(".sign .big")||{textContent:""}).textContent'); A('[data-b=mic2]'); g.wait_for_selector('[data-b=good]',timeout=9000); ok('clear shown','Clear' in g.inner_text('#dr')); A('[data-b=good]'); ok('sentence next',g.locator('.sign .big').inner_text().count(' ')>4)
    A('[data-b2=auto]'); time.sleep(14); prog=g.evaluate('document.querySelector(".meter i").style.width'); ok('hands-free moves on',prog not in('0%','6.25%'),prog); 
    if g.locator('[data-b2=auto]').count(): g.evaluate('document.querySelector("[data-b2=auto]").click()')
    # silent recogniser
    A('#nav [data-v=speak]'); A('[data-v=drill]'); g.evaluate('window.__say=()=>null'); A('[data-b=mic]'); g.wait_for_selector('#toast.on',timeout=9000); ok('quiet message','did not hear' in g.inner_text('#toast'))
    # fallback record and compare
    g.evaluate('__sa.setSR(true)'); A('#nav [data-v=speak]'); A('[data-v=drill]'); shot('record'); A('[data-b=mic]'); time.sleep(1.2); ok('recording','Stop recording' in g.inner_text('#dr')); A('[data-b=mic]'); g.wait_for_selector('[data-b=mine]'); ok('compare offered',True); shot('compare'); A('[data-b=good]'); g.evaluate('__sa.setSR(false)')
    # dialogue
    A('#nav [data-v=speak]'); A('[data-v=dialogue]'); shot('dialogue',True); A('[data-a=line][data-i="1"]'); time.sleep(.3); g.evaluate('window.__say=()=>"yes I did receive it"'); A('[data-a=role]')
    for k in range(12):
        g.wait_for_selector('[data-r=ok]:not([disabled]),.note b',timeout=20000)
        if g.locator('#role .note').count(): break
        if k==0:
            A('[data-r=hint]'); A('[data-r=mic]'); g.wait_for_selector('#role u',timeout=9000); shot('role')
        A('[data-r=ok]'); time.sleep(.2)
    ok('role play ends','whole conversation' in g.inner_text('#role'))
    A('[data-a=dlgdrive]'); g.wait_for_function('__sa.D&&__sa.D.P'); time.sleep(1); ok('hands-free dialogue',g.evaluate('__sa.D.P.playing()')); A('[data-a=dstop]'); time.sleep(.2); ok('returns to dialogue',g.locator('#lines').count()==1)
    A('[data-a=allLines]'); time.sleep(.5); ok('line highlighted',g.locator('.say.on').count()==1)
    # talk
    A('#nav [data-v=speak]'); A('[data-v=talk]'); A('[data-b=go]'); g.wait_for_selector('#cl'); time.sleep(1.3); A('[data-b=stop]'); g.wait_for_selector('[data-b=model]'); shot('talk',True); A('[data-b=mine]'); time.sleep(.2); A('[data-b=model]'); time.sleep(.3); A('[data-b=other]'); ok('talk',g.locator('[data-b=go]').count()==1)
    A('#nav [data-v=speak]'); A('[data-v=ai]'); ok('ai prompt','- ' in g.input_value('#prompt')); A('[data-a=copy]'); shot('ai')
    # games
    A('#nav [data-v=speak]'); shot('practice',True); A('[data-v=sprint]'); A('[data-b=go]'); shot('sprint')
    for _ in range(3): g.click('.opt >> nth=0'); time.sleep(1.4)
    ok('sprint runs',g.locator('.opt').count()==4)
    A('#nav [data-v=speak]'); A('[data-v=gap]')
    for _ in range(8): g.click('.opt >> nth=0'); 
    A('[data-b=n]')
    for _ in range(7): g.click('.opt >> nth=1'); A('[data-b=n]')
    ok('gap ends','of 8' in g.inner_text('#gm'))
    A('#nav [data-v=speak]'); A('[data-v=builder]'); shot('builder')
    for _ in range(6): A('[data-b=give]'); A('[data-b=n]')
    ok('builder ends','first try' in g.inner_text('#gm'))
    A('#nav [data-v=speak]'); A('[data-v=ear]'); A('[data-g=p-b]'); shot('ear')
    for _ in range(10): g.click('[data-w] >> nth=0'); A('[data-b=n]')
    ok('ear ends','of 10' in g.inner_text('#gm'))
    # words
    A('#nav [data-v=library]'); shot('library',True); g.fill('#q','deadline'); time.sleep(.1); ok('search',g.locator('#found .item').count()>=1); A('[data-a=go][data-v=own]')
    g.fill('[name=p]','<b>circle back</b>'); g.fill('[name=ar]','نرجع له'); A('#ownf button'); ok('own added and escaped','<b>circle back</b>' in g.inner_text('#app'))
    A('[data-v=item]'); shot('item-own'); g.on('dialog',lambda d:d.accept())
    A('#nav [data-v=today]'); A('[data-k=mode][data-v=own]'); A('[data-a=drive]'); time.sleep(2); ok('own drive runs live',g.evaluate('!!__sa.D&&__sa.D.live')); shot('own-drive'); A('[data-a=dnext]'); time.sleep(.3)
    if g.evaluate('!!__sa.D'): A('[data-a=dstop]')
    A('#nav [data-v=today]'); A('[data-k=mode][data-v=mixed]')
    A('#nav [data-v=library]'); A('[data-v=pack][data-x=own]'); A('[data-v=item]'); A('[data-a=delOwn]'); ok('own deleted',g.evaluate('__sa.S.own.length')==0)
    A('[data-v=pack][data-x=career]'); shot('pack',True); A('[data-a=focus]'); ok('focus on',g.evaluate('__sa.S.set.focus[0]')=='career'); A('[data-v=item] >> nth=2'); shot('item',True)
    for s in ['.p','.w','.s']: g.click(f'[data-a=say][data-x$="{s}"]')
    A('[data-a=know]'); ok('known',g.evaluate('Object.values(__sa.S.items).some(m=>m.l===6)')); A('[data-a=drillOne]'); ok('drill one',g.locator('[data-b=mic]').count()==1)
    # settings
    A('#nav [data-v=progress]'); shot('progress',True); A('[data-v=settings]'); A('[data-k=rate][data-v="1.15"]'); A('[data-k=gap][data-v=long]'); g.click('[data-c=wake]'); shot('settings',True)
    with g.expect_download() as dl: A('[data-a=export]')
    f='/tmp/bk.json'; dl.value.save_as(f); ok('backup file',dl.value.suggested_filename.startswith('say-again-backup'))
    g.set_input_files('#imp',f); g.wait_for_selector('.bars'); ok('restore',g.evaluate('__sa.S.set.gap')=='long')
    A('[data-v=settings]'); A('[data-a=offline]'); g.wait_for_function('document.querySelector("#off")&&document.querySelector("#off").textContent.startsWith("All voices")',timeout=60000); ok('offline saved',True)
    before=g.evaluate('localStorage.sa1'); A('#nav [data-v=progress]'); A('[data-a=demo]'); shot('example',True); A('#nav [data-v=progress]'); shot('example-progress',True); A('[data-v=pack] , #nav [data-v=library]'); shot('example-words',True); A('[data-a=demo]'); ok('example keeps real data',g.evaluate('localStorage.sa1')==before)
    A('[data-v=help]'); shot('help',True); g.go_back(); ok('back button',g.locator('[data-a=drive]').count()==1)
    # regressions found by QA
    A('#nav [data-v=progress]'); A('[data-v=settings]'); keep=g.evaluate('localStorage.sa1')
    for j in ['{"v":1,"items":null,"own":[],"days":{}}','{"v":1,"items":{},"own":[],"days":null}','{"v":1,"items":{},"own":[],"days":{},"set":{"focus":null}}','{"v":1,"items":{},"own":[],"days":{},"check":"x"}','junk']:
        open('/tmp/j.json','w').write(j); g.set_input_files('#imp','/tmp/j.json'); time.sleep(.15)
    ok('bad backups refused',g.evaluate('localStorage.sa1')==keep)
    A('#nav [data-v=speak]'); A('[data-v=talk]'); g.evaluate('()=>{const b=document.querySelector("[data-b=go]");b.click();b.click()}'); g.wait_for_selector('#cl'); time.sleep(2.2); v=int(g.inner_text('#cl')); ok('one clock only',v in(57,58,59),v); g.evaluate('()=>{const b=document.querySelector("[data-b=stop]");b.click();b.click()}'); g.wait_for_selector('[data-b=go]'); ok('round two offered','round two' in g.inner_text('#tk'))
    A('#nav [data-v=speak]'); A('[data-v=dialogue]'); A('[data-a=allLines]'); time.sleep(.2); A('[data-a=role]'); time.sleep(.2); A('[data-a=role]'); time.sleep(.3); A('#nav [data-v=today]'); time.sleep(3); ok('sound stops on leaving',g.locator('[data-a=drive]').count()==1)
    g.evaluate('window.__say=()=>(document.querySelector(".sign .big")||{textContent:null}).textContent'); A('#nav [data-v=speak]'); A('[data-v=drill]'); A('[data-b2=auto]'); time.sleep(.4)
    for _ in range(8): A('[data-b=skip]'); time.sleep(.1)
    ok('hands-free skip to end','clear' in g.inner_text('#dr'))
    g.set_viewport_size({'width':320,'height':640}); A('#nav [data-v=today]'); r=g.evaluate('document.querySelector("[data-v=own]").getBoundingClientRect().right'); ok('320 px modes visible',r<=320,r); shot('today320')
    g.set_viewport_size({'width':667,'height':375}); A('[data-a=drive]'); g.wait_for_function('__sa.D&&__sa.D.P'); time.sleep(1); shot('landscape'); ok('page behind is inert',g.evaluate('document.querySelector("#app").inert')); A('[data-a=dstop]'); ok('inert off',not g.evaluate('document.querySelector("#app").inert')); g.set_viewport_size({'width':430,'height':932}); A('#nav [data-v=today]')
    # rate 1.15 long gaps
    A('[data-a=drive]'); g.wait_for_function('__sa.D&&__sa.D.P'); time.sleep(1); ok('drive with rate',g.evaluate('__sa.D.P.rate')==1.15); A('[data-a=dstop]')
    # offline
    g.wait_for_function('navigator.serviceWorker.controller!==null'); c.set_offline(True); srv.shutdown(); g.reload(); g.wait_for_selector('[data-a=drive]'); A('[data-a=drive]'); time.sleep(2); ok('drive works offline',g.evaluate('!!__sa.D&&!!__sa.D.P&&__sa.D.P.playing()')); A('[data-a=dstop]')
    w=g.evaluate('document.documentElement.scrollWidth'); ok('no sideways scroll',w<=430,w)
    e=[x for x in errs if 'ERR_INTERNET' not in x and 'Failed to load' not in x and 'ERR_CONN' not in x and 'ServiceWorker' not in x]; ok('no script errors',not e,e[:5])
    b.close()
print('FAILED: '+', '.join(bad) if bad else 'ALL PASS'); os._exit(1 if bad else 0)
