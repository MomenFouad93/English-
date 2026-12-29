"""usage: e2e_accent.py [wav fed to the fake microphone]"""
import time,threading,http.server,functools,os,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','dist'); SH='/tmp/shots'; os.makedirs(SH,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,x if not c else ''); bad.append(n) if not c else None
with sync_playwright() as p:
    a=['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--no-sandbox']
    if len(sys.argv)>1: a.append('--use-file-for-fake-audio-capture='+sys.argv[1])
    b=p.chromium.launch(channel='chrome',args=a)
    c=b.new_context(viewport={'width':430,'height':932},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=['microphone','camera'],bypass_csp=True)
    c.add_init_script("window.speechSynthesis.speak=function(u){setTimeout(()=>u.onend&&u.onend(),80)};")
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); g.on('dialog',lambda d:d.accept())
    shot=lambda n,f=False:g.screenshot(path=f'{SH}/{n}.png',full_page=f); A=g.click
    g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('.sign')
    A('[data-k=mode][data-v=accent]'); ok('today offers the workout','Start the workout' in g.inner_text('.sign')); shot('a-today')
    i=g.evaluate('''()=>DATA.accent.map(u=>{const p=__sa.E.plan({mode:'accent',min:0,acc:[u],gap:'normal'},id=>DATA.idx[id]?DATA.idx[id][2]/6000:DATA.txt[id].split(' ').length*.42+.4);return [u.id,p.dur/60,__sa.E.speakSec(p.steps)/p.dur,p.steps.every(s=>isFinite(s.d)&&(s.k!=='clip'||DATA.idx[s.id]||DATA.txt[s.id]))]})''')
    print('workouts %.1f to %.1f min, speaking %.0f%%'%(min(x[1] for x in i),max(x[1] for x in i),100*min(x[2] for x in i))); ok('all clips there',all(x[3] for x in i))
    A('[data-a=drive]'); g.wait_for_function('__sa.D&&__sa.D.P'); time.sleep(1); g.evaluate('()=>{const D=__sa.D,k=D.line.findIndex(s=>s.turn&&/[A-Z]{2}/.test(s.show.big));D.P.seek(D.line[k].t0+.1)}'); time.sleep(.4); shot('a-drive')
    g.evaluate('()=>{const D=__sa.D;D.line.forEach((s,k)=>{if(s.turn&&D.pl.units[s.u].part==="acc:a1")D.said.add(k)})}'); time.sleep(.3); A('[data-a=dstop]'); ok('workout done',g.evaluate("!!__sa.S.acc.done.a1"))
    A('#nav [data-v=course]'); A('[data-v=accent]'); shot('a-list'); A('[data-v=unit] >> nth=0'); shot('a-unit',True); A('.opt >> nth=0'); A('[data-v=match]'); shot('a-match'); A('[data-k=f]'); A('[data-k=l]'); A('[data-b=rec]')
    g.wait_for_function("document.querySelector('.lanes')||document.querySelector('#toast.on')",timeout=25000); r=g.locator('.lanes').count(); print('measured' if r else 'toast: '+g.inner_text('#toast')); shot('a-result',True)
    if len(sys.argv)>1: ok('match measured',r==1); print(g.inner_text('.legs.dark') if r else '')
    if r: A('[data-b=both]'); time.sleep(.5)
    for _ in range(9):
        if g.locator('[data-b=next]').count(): A('[data-b=next]')
    ok('match ends','Next workout' in g.inner_text('#mt')); print(g.inner_text('#mt h1'))
    A('[data-a=go][data-v=match]'); A('[data-b=rec]'); time.sleep(.6); A('#nav [data-v=today]'); time.sleep(.5); ok('leaves clean while recording',g.locator('[data-a=drive]').count()==1)
    A('#nav [data-v=speak]'); A('[data-v=fast]'); shot('a-fast'); A('[data-b=go]'); time.sleep(4); shot('a-fast-go'); A('[data-b=stop]'); time.sleep(.3); ok('fast stops',g.locator('#fs h1').count()==1)
    g.evaluate("()=>{const D=1}"); A('#nav [data-v=today]'); A('[data-k=mode][data-v=course]'); A('[data-k=min][data-v="30"]'); A('[data-a=drive]'); g.wait_for_function('__sa.D&&__sa.D.P&&__sa.D.line'); time.sleep(.5)
    ok('30 minutes has a lesson and something different',g.evaluate("(()=>{const U=__sa.D.pl.units;return U.some(u=>u.part==='l1-1')&&U.some(u=>(u.part||'').startsWith('acc:')||u.kind==='talk'||u.kind==='shadow')&&!__sa.D.live})()"))
    m0=g.evaluate("Object.values(__sa.S.days)[0].min"); time.sleep(6); m1=g.evaluate("Object.values(__sa.S.days)[0].min"); ok('minutes follow the sound',.07<m1-m0<.14,m1-m0)
    for _ in range(3): A('[data-a=dnext]'); time.sleep(.1)
    A('[data-a=dstop]'); ok('skipping does not finish a lesson',g.evaluate("Object.keys(__sa.S.course.done).length")==0)
    A('#nav [data-v=progress]'); A('[data-v=meter]'); shot('a-meter'); A('[data-b=go]'); g.wait_for_selector('#cl',timeout=9000); time.sleep(17 if len(sys.argv)>1 else 3); shot('a-meter-on'); A('[data-b=end]'); g.wait_for_function("!document.querySelector('#cl')",timeout=15000); time.sleep(.8); shot('a-meter-res'); print('meter:',g.inner_text('#me')[:230].replace('\n',' | '))
    if len(sys.argv)>1: ok('test saved',g.evaluate("__sa.S.flu.some(f=>f.k==='test')"))
    A('#nav [data-v=progress]'); A('[data-a=demo]'); A('#nav [data-v=progress]'); shot('a-progress',True); ok('example numbers','Longest silence' in g.inner_text('#app')); A('[data-a=demo]')
    for w in (320,375,768):
        g.set_viewport_size({'width':w,'height':800})
        for v,x in (('today',None),('accent',None),('unit','a10'),('match','a10'),('fast',None),('meter',None),('course',None),('speak',None),('progress',None),('dialogue','walk-away')):
            g.evaluate('([v,x])=>__sa.go(v,x)',[v,x]); z=g.evaluate('document.documentElement.scrollWidth'); ok(f'{v} fits {w}',False,z) if z>w else None
    ok('no script errors',not errs,errs[:4]); b.close()
print('FAILED: '+', '.join(bad) if bad else 'ALL PASS'); os._exit(1 if bad else 0)
