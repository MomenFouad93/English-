"""Damaged or hostile saved state, failed saves, speech recognition without internet. python3 test/e2e_safe.py"""
import sys, time, threading, http.server, functools, os, json
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('DIST') or os.path.join(os.path.dirname(__file__),'..','dist')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('PORT','0'))),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/'; bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
    if not c: bad.append(n)
SR="""window.SpeechRecognition=undefined;window.webkitSpeechRecognition=class{start(){setTimeout(()=>{if(window.__say){const r=[{transcript:window.__say()}];r.isFinal=true;this.onresult({results:[r]})}else this.onerror({error:'network'});this.onend&&this.onend()},100)}stop(){}abort(){}};"""
BASE={"v":1,"items":{"clarify-could-you-say-that-again":{"l":3,"due":1,"n":4,"a":0}},"own":[{"id":"own-a1","p":"circle <b>back</b>","ar":"","s":"","cue":""}],"days":{"2026-12-01":{"min":20,"say":90,"rev":4,"fresh":2}},"check":[],"dlg":2,"seen":True,"course":{"done":{"l1-1":5},"exam":{},"from":1,"at":{}},"set":{"min":10,"mode":"course","gap":"normal","rate":1,"call":True,"focus":["clarify"],"ar":True,"wake":False}}
def st(**k):
    s=json.loads(json.dumps(BASE))
    for a,b in k.items():
        o=s; q=a.split('__')
        for x in q[:-1]: o=o[x]
        o[q[-1]]=b
    return s
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--no-sandbox'])
    def run(state,init=''):
        c=b.new_context(viewport={'width':390,'height':844},permissions=['microphone']); raw=state if isinstance(state,str) else json.dumps(state)
        c.add_init_script(SR+init+("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('sa1',%s)}"%json.dumps(raw) if state is not None else ''))
        g=c.new_page(); g._e=[]; g.on('pageerror',lambda e:g._e.append(str(e)[:150])); g.set_default_timeout(8000); return c,g
    def opens(name,state,check=None):
        c,g=run(state)
        try:
            g.goto(U,timeout=8000); g.wait_for_selector('.sign',timeout=8000); ok(name,not g._e and (check is None or g.evaluate(check)),g._e or 'lost data')
        except Exception as e: ok(name,False,str(e)[:90])
        c.close()
    keep="__sa.S.course.done['l1-1']===5&&__sa.S.own.length===1&&Object.keys(__sa.S.items).length>=1"
    opens('normal state opens',st(),keep)
    opens('one damaged phrase does not wipe the rest',st(items__x={"l":"9","due":None}),keep+"&&!__sa.S.items.x&&localStorage['sa1-damaged'].length>50")
    opens('one damaged measurement does not wipe the rest',st(flu=[{"k":"test","t":1,"rate":None,"longest":1,"ppm":2},{"k":"test","t":1,"rate":2,"longest":1,"ppm":2}]),keep+"&&__sa.S.flu.length===1")
    opens('damaged days do not wipe the rest',st(days=[1]),keep)
    opens('unreadable text is kept aside','{"v":1,"items":{',"localStorage['sa1-damaged']==='{\"v\":1,\"items\":{'")
    for n,s in {'huge drive':st(set__min=1e9),'text as minutes':st(set__min='x'),'unknown mode':st(set__mode='zz'),'speed 0':st(set__rate=0),'conversation number is text':st(dlg='x'),'level 1e9':st(course__from=1e9),'broken pending list':st(pend={"ids":[],"asked":5}),'talk number':st(talk=-3),'own phrase of a lesson':st(own=[{"id":"own-a1","p":"x","crs":"none","rd":"none","c":5}])}.items(): opens('opens with '+n,s,"__sa.buildPlan().dur<4000&&!(__sa.S.own[0]||{}).crs")
    # a backup with markup outside his own phrases is refused, also under a nested "own"
    c,g=run(st()); g.on('dialog',lambda d:d.accept()); g.goto(U); g.evaluate("__sa.go('settings')"); k0=g.evaluate('localStorage.sa1')
    for j in [st(best='<img src=x>'),st(ear={"p-b":'<b>1</b>'}),st(days__own={"min":'<img src=x>'})]:
        open('/tmp/sa-bad.json','w').write(json.dumps(j)); g.set_input_files('#imp','/tmp/sa-bad.json'); time.sleep(.3)
    ok('backups with markup refused',g.evaluate('localStorage.sa1')==k0)
    open('/tmp/sa-good.json','w').write(json.dumps(st(best=5))); g.set_input_files('#imp','/tmp/sa-good.json'); g.wait_for_selector('.bars'); ok('good backup restored, own text kept',g.evaluate("__sa.S.best===5&&__sa.S.own[0].p==='circle <b>back</b>'"))
    g.evaluate("__sa.go('item','own-a1')"); ok('own text shown as text','circle <b>back</b>' in g.inner_text('h1')); c.close()
    # recognition without internet
    c,g=run(None); g.goto(U); g.evaluate("__sa.go('drill')"); g.click('[data-b=mic]'); g.wait_for_selector('text=Record yourself'); ok('no internet is said plainly','needs the internet' in g.inner_text('#toast') and 'needs the internet' in g.inner_text('#dr'))
    g.evaluate("()=>{window.__say=()=>'hello';dispatchEvent(new Event('online'));__sa.go('drill')}"); g.click('[data-b=mic]'); g.wait_for_selector('.words'); ok('recognition returns with the internet',True); c.close()
    # no space for the voices
    c,g=run(None,"Cache.prototype.put=()=>Promise.reject(new DOMException('full','QuotaExceededError'));"); g.goto(U); g.evaluate("__sa.go('settings')"); g.click('[data-a=offline]')
    for _ in range(1500):
        t=g.inner_text('#toast')
        if t: break
        time.sleep(.2)
    ok('failed save is not called saved','could not be saved' in t,t); c.close()
    # exam: 7 fails, 8 passes, the best is kept, 3 and 4 points
    c,g=run(st()); g.goto(U)
    for need in (7,8,2):
        g.evaluate("()=>{__sa.setSR(true);__sa.go('exam',1)}"); g.click('[data-c1]')
        for i in range(10): g.click('[data-b=mic]'); g.click('[data-b=ok]' if i<need else '[data-b=no]')
        ok(f'exam {need} of 10',f'{need} of 10' in g.inner_text('#fa') and ('Part one passed' in g.inner_text('#fa'))==(need>=8))
    ok('best score kept',g.evaluate('__sa.S.course.exam[1].p1')==8 and not g.evaluate('!!__sa.S.course.exam[1].pass'))
    c.close(); b.close()
print('FAILED: '+', '.join(bad) if bad else 'ALL PASS'); os._exit(1 if bad else 0)
