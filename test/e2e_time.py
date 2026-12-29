import time,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','dist'); SH='/tmp/shots'; os.makedirs(SH,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,x if not c else ''); bad.append(n) if not c else None
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--no-sandbox'])
    c=b.new_context(viewport={'width':430,'height':932},device_scale_factor=2,is_mobile=True,has_touch=True,bypass_csp=True)
    c.add_init_script("window.speechSynthesis.speak=function(u){setTimeout(()=>u.onend&&u.onend(),60)};")
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    shot=lambda n,f=False:g.screenshot(path=f'{SH}/{n}.png',full_page=f); A=g.click; EV=g.evaluate; U=f'http://127.0.0.1:{srv.server_port}/'
    def go(): g.wait_for_function('__sa.D&&__sa.D.P&&__sa.D.line',timeout=60000); time.sleep(.5)
    speak=lambda fr:EV('(fr)=>{const D=__sa.D;D.line.forEach((s,k)=>{if(s.turn&&D.pl.units[s.u].lu!=null&&Math.random()<fr)D.said.add(k)})}',fr)
    fin=lambda:EV('()=>{const D=__sa.D;D.i=-1;D.P.seek(D.dur-1.2)}')
    g.goto(U); g.wait_for_selector('.sign'); ok('six lengths',g.locator('[data-k=min]').count()==6)
    for n in (5,10,15,20,30,45):
        A(f'[data-k=min][data-v="{n}"]'); d=EV('__sa.buildPlan().dur/60'); ok(f'{n} min plan',n*.6-.5<d<n+2.6,d)
    A('[data-k=min][data-v="5"]'); shot('t-today',True); ok('says what is left','Left for next time' in g.inner_text('.sign'))
    # day one: five minutes to the end
    A('[data-a=drive]'); go(); one=not EV('!!__sa.D.live'); print('plays as one file:',one); ok('stop button saves','Stop and save my place' in g.inner_text('#drive')); shot('t-drive'); speak(1); fin(); g.wait_for_function('!__sa.D',timeout=30000); time.sleep(.3)
    ok('place saved','Your place is saved' in g.inner_text('#app')); shot('t-after'); u1=EV("__sa.S.course.at['l1-1'].u"); ok('place moved',u1>5,u1)
    # reload: the place survives
    g.reload(); g.wait_for_selector('.sign'); ok('continue after reopening','Continue the lesson' in g.inner_text('.sign')); shot('t-continue')
    A('[data-a=drive]'); go(); ok('starts with a reminder',EV("__sa.D.pl.part.from")==u1 and 'cont' in EV("__sa.D.pl.steps[0].id"))
    # stop in the middle of a later block, as when he is bored
    EV("()=>{const D=__sa.D,us=D.pl.units.filter(u=>u.lu!=null&&u.kind==='teach');const t=us[1]||us[0];window.__want=t.lu;D.P.seek(D.line.find(s=>s.u===t.i).t0+3)}"); time.sleep(.8); saved=EV("JSON.parse(localStorage.sa1).course.at['l1-1'].u"); ok('saved while playing',saved==EV('__want'),[saved,EV('__want')])
    A('[data-a=dstop]'); time.sleep(.2); ok('bored stop keeps the block',EV("__sa.S.course.at['l1-1'].u")==EV('__want')); ok('not marked done',not EV("!!__sa.S.course.done['l1-1']"))
    n=0
    while not EV("!!__sa.S.course.done['l1-1']") and n<7:
        n+=1; EV("__sa.go('today')"); A('[data-a=drive]'); go(); speak(1); fin(); g.wait_for_function('!__sa.D',timeout=30000); time.sleep(.3)
    ok('lesson finishes in pieces',EV("!!__sa.S.course.done['l1-1']"),EV("JSON.stringify(__sa.S.course)")); ok('place cleared',not EV("!!__sa.S.course.at['l1-1']")); EV("__sa.go('today')"); ok('moves to lesson 2','lesson 2' in g.inner_text('.sign'))
    # app closed in the middle: heard phrases and a finished lesson survive
    EV("()=>{__sa.S.course.done={};__sa.S.course.at={};__sa.S.items={};__sa.S.check=[];__sa.go('today')}"); A('[data-k=min][data-v="45"]'); A('[data-a=drive]'); go(); speak(1)
    EV("()=>{const D=__sa.D,us=D.pl.units;let last=0;us.forEach(u=>{if(u.lu!=null)last=u.i});us.filter(u=>u.kind==='drill').slice(0,9).forEach(u=>D.heard[u.item]=1);D.i=-1;D.P.seek(D.line.find(s=>s.u===last+1).t0+.4)}"); time.sleep(1.2)
    g.reload(); g.wait_for_selector('.sign'); ok('finished lesson survives closing',EV("!!__sa.S.course.done['l1-1']&&!__sa.S.course.at['l1-1']")); ok('heard phrases survive closing',EV("Object.keys(__sa.S.items).length")>=9 and EV("__sa.S.check.length")>=9); ok('and count once',not EV("'pend' in JSON.parse(localStorage.sa1)"))
    # skipping everything does not finish it
    A('[data-k=min][data-v="20"]'); A('[data-a=drive]'); go(); fin(); g.wait_for_function('!__sa.D',timeout=30000); time.sleep(.3); ok('skipping is not finishing',not EV("!!__sa.S.course.done['l1-2']"))
    # five more minutes, lesson page
    EV("__sa.go('today')"); A('[data-k=min][data-v="5"]'); A('[data-a=drive]'); go(); speak(1); fin(); g.wait_for_function('!__sa.D',timeout=30000); time.sleep(.3); A('[data-a=more]'); go(); ok('five more minutes',EV('__sa.D.pl.part.from')>0 and EV('__sa.D.pl.part.id')=='l1-2'); A('[data-a=dstop]')
    EV("__sa.go('lesson','l1-2')"); shot('t-lesson'); ok('lesson page offers both',g.locator('[data-a=over]').count()==1 and 'left' in g.inner_text('#app')); A('[data-a=over]'); go(); ok('start again from zero',EV('__sa.D.pl.part.from')==0); A('[data-a=dstop]')
    # light days, a different kind each time
    kinds=[]
    for _ in range(5):
        EV("__sa.go('today')"); t=g.inner_text('[data-a=light]'); A('[data-a=light]'); go(); kinds.append(t.split('\n')[1].split('.')[0]); d=EV('__sa.D.pl.dur/60'); ok('light day '+kinds[-1],2<d<7.6,d); A('[data-a=dstop]'); time.sleep(.1)
    print(kinds); ok('changes every time',all(a!=b for a,b in zip(kinds,kinds[1:])) and len(set(kinds))>=3)
    old=EV("(()=>{const s=JSON.parse(localStorage.sa1);delete s.course.at;localStorage.sa1=JSON.stringify(s);return 1})()"); g.goto(U); g.wait_for_selector('.sign'); ok('older saved data opens',g.locator('[data-a=drive]').count()==1)
    for w in (320,375): g.set_viewport_size({'width':w,'height':740}); EV("__sa.go('today')"); z=EV('document.documentElement.scrollWidth'); ok(f'fits {w}',z<=w,z)
    shot('t-375',True); ok('no script errors',not errs,errs[:3]); b.close()
print('FAILED: '+', '.join(bad) if bad else 'ALL PASS'); os._exit(1 if bad else 0)
