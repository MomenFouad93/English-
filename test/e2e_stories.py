"""Seek bar, lane, parts and slower in the drive; stories: listen, tap, seek, hide, phrases, questions, car, voices."""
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
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    c=b.new_context(viewport={'width':430,'height':932},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=['microphone'],bypass_csp=True)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    A=g.click; EV=g.evaluate; shot=lambda n,f=False:g.screenshot(path=f'{SH}/{n}.png',full_page=f); T=lambda:EV('__sa.D.P.time()')
    go=lambda:(g.wait_for_function('__sa.D&&__sa.D.P&&__sa.D.line',timeout=60000),time.sleep(.7))
    def drag(sel,a,z,up=True):
        r=g.locator(sel).bounding_box(); y=r['y']+r['height']/2; g.mouse.move(r['x']+r['width']*a,y); g.mouse.down(); [g.mouse.move(r['x']+r['width']*(a+(z-a)*k/8),y) for k in range(1,9)]; up and g.mouse.up()
    g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('.sign')
    A('[data-a=drive]'); go(); dur=EV('__sa.D.dur')
    drag('#dseek',.02,.5,False); ok('bar shows the sentence while dragging',EV('__sa.D.scrub')>dur*.4 and ':' in g.inner_text('#dstate')); shot('s-scrub'); g.mouse.up(); time.sleep(.4)
    t=T(); ok('bar moves the lesson',abs(t-dur/2)<dur*.05,(t,dur)); ok('still playing',EV('__sa.D.P.playing()'))
    A('#dpp'); time.sleep(.3); a=T(); time.sleep(.6); ok('pause holds',abs(T()-a)<.05 and g.inner_text('#dstate')=='Paused')
    drag('#dseek',.5,.3); time.sleep(.3); ok('moving while paused stays paused',not EV('__sa.D.P.playing()') and abs(T()-dur*.3)<dur*.05); shot('s-paused')
    A('[data-a=dback]'); time.sleep(.4); ok('ten seconds back plays',EV('__sa.D.P.playing()') and T()<dur*.35); a=T(); A('[data-a=dfwd]'); time.sleep(.2); ok('ten seconds on',8<T()-a<12.5,T()-a)
    a=T(); drag('#lane',.3,.8); time.sleep(.2); ok('pulling the lane goes back',3<a-T()<7,a-T())
    A('#dslow'); time.sleep(.3); ok('slower',EV('__sa.player.playbackRate')==.8 and g.get_attribute('#dslow','aria-pressed')=='true'); A('#dpp'); time.sleep(.2); A('#dpp'); time.sleep(.3); ok('slower survives pause',EV('__sa.player.playbackRate')==.8); A('#dslow'); time.sleep(.2); ok('normal again',EV('__sa.player.playbackRate')==1)
    A('#dpb'); n=g.locator('#dparts button').count(); ok('list of parts',n>20,n); shot('s-parts'); g.locator('#dparts button').nth(5).click(); time.sleep(.4); ok('a part starts',abs(T()-EV("__sa.D.line.find(s=>s.u===5).t0"))<1.5 and not EV("document.querySelector('#dsign').hidden"),T())
    say=EV('__sa.D.said.size'); drag('#dseek',.1,.95); time.sleep(.4); ok('jumping is not speaking',EV('__sa.D.said.size')<=say+1); drag('#dseek',.95,.2); time.sleep(.4); A('[data-a=dstop]'); time.sleep(.3)
    ok('place is where he stopped',0<EV("(__sa.S.course.at['l1-1']||{u:0}).u")<EV("(__sa.S.course.at['l1-1']||{n:1}).n") and not EV("!!__sa.S.course.done['l1-1']"),EV('JSON.stringify(__sa.S.course.at)')[:80])
    # stories
    A('nav [data-v=stories]'); ok('seven topics',g.locator('[data-v=topic]').count()==7); ok('nine from the web',g.locator('.list').nth(1).locator('.item').count()==9); shot('s-stories')
    A('[data-v=topic][data-x=fac]'); ok('five texts',g.locator('.list .item').count()==5); shot('s-topic'); A('[data-v=read][data-x="fac-3"]'); g.wait_for_selector('#rp'); shot('s-read',True); shot('s-read1')
    ok('five phrases marked',g.locator('#txt mark').count()==5); ok('not playing',EV('__sa.player.paused'))
    A('[data-a=rplay]'); g.wait_for_function('__sa.R.on&&!__sa.player.paused&&!__sa.player.loop',timeout=20000); time.sleep(.6); ok('listens and marks the line',g.locator('#txt .s.on').get_attribute('data-n')=='0'); shot('s-reading')
    A('[data-a=rplay]'); time.sleep(.2); ok('pause',EV('__sa.player.paused')); A('[data-a=rplay]'); time.sleep(.3); ok('goes on',not EV('__sa.player.paused') and EV('__sa.player.currentTime')>.5)
    g.locator('#txt .s[data-n="9"]').click(position={'x':8,'y':8}); time.sleep(.5); ok('tap a sentence',g.locator('#txt .s.on').get_attribute('data-n')=='9')
    A('[data-a=rprev]'); time.sleep(.3); ok('sentence before',g.locator('#txt .s.on').get_attribute('data-n')=='8'); A('[data-a=rnext]'); time.sleep(.3); A('[data-a=rnext]'); time.sleep(.3); ok('next sentence',g.locator('#txt .s.on').get_attribute('data-n')=='10')
    drag('#rseek',.3,.7); time.sleep(.4); ok('bar in the text',abs(EV('__sa.player.currentTime')-EV('__sa.R.dur')*.7)<EV('__sa.R.dur')*.06); A('#rrt'); ok('speed',EV('__sa.player.playbackRate')==.8)
    g.locator('#txt mark').first.click(); ok('phrase in Arabic',any('\u0600'<=x<='\u06ff' for x in g.inner_text('#toast')))
    A('#rh'); ok('hidden text',EV("document.querySelector('#txt').classList.contains('hid')")); A('#rh')
    EV("()=>{for(let i=0;i<99;i++)__sa.R.heard.add(i);__sa.player.currentTime=__sa.player.duration-.4}"); g.wait_for_function("__sa.S.read['fac-3']",timeout=9000); ok('done at the end',True)
    A('[data-a=keep]'); ok('phrases in reviews',EV("Object.keys(__sa.S.items).filter(i=>i.startsWith('rdk-fac-3')).length")==5 and g.is_disabled('[data-a=keep]'))
    for q in (0,1): g.locator(f'#rq [data-q="{q}"][data-k="2"]').click(); g.locator(f'#rq [data-q="{q}"][data-k="1"]').click()
    ok('questions',g.locator('#rq .good').count()==2 and g.locator('#rq .bad').count()==2)
    A('#rt [data-b=rec]'); g.wait_for_selector('#rt [data-b=stop]'); time.sleep(1); A('#rt [data-b=stop]'); g.wait_for_selector('#rt [data-b=hear]'); A('#rt [data-b=hear]'); time.sleep(.4); ok('hears himself',not EV('__sa.player.paused'))
    A('[data-a=rplay]'); g.wait_for_function('__sa.R.on&&!__sa.player.loop',timeout=9000); A('nav [data-v=today]'); time.sleep(.3); ok('stops on leaving',EV('__sa.player.paused&&!__sa.R'))
    EV("__sa.go('read','life-1')"); A('[data-a=readCar]'); go(); ok('repeat in the car',EV("__sa.D.pl.steps.filter(s=>s.turn).length")>8 and not EV('!!__sa.D.live')); A('[data-a=dstop]'); time.sleep(.2); ok('back to the text',g.locator('#txt').count()==1)
    EV("__sa.go('topic','pm')"); A('[data-a=hearAll]'); go(); ok('whole topic',EV("new Set(__sa.D.line.filter(s=>s.k==='clip').map(s=>s.id.split('.')[0])).size")==5); A('#dpb'); time.sleep(.2); shot('s-allparts'); A('#dpb')
    EV("()=>{const D=__sa.D;D.clips=new Set(D.line.filter(s=>s.k==='clip'&&s.id.startsWith('rd-pm-1.')).map(s=>s.id))}"); A('[data-a=dstop]'); time.sleep(.2); ok('heard in the car counts',EV("!!__sa.S.read['pm-1']&&!__sa.S.read['pm-2']"))
    EV("()=>{__sa.S.set.ve='bf';__sa.S.set.vt='tm';__sa.go('read','pm-2')}"); A('[data-a=rplay]'); g.wait_for_function('__sa.R.on&&!__sa.player.loop',timeout=9000); ok('chosen voice reads his part',EV("Object.keys(__sa.ix()).filter(i=>i.startsWith('rd-pm-2.')).some(i=>__sa.ix()[i][0]==='rd-pm-2.bf')"))
    EV("()=>{const S=__sa.S,k=Object.keys(S.items);k.forEach(i=>S.items[i].due=0);S.set.mode='mixed';S.set.min=10;__sa.go('today')}"); A('[data-a=drive]'); go(); ok('phrases come back in the drive',EV("__sa.D.line.some(s=>s.id&&s.id.startsWith('rdk-fac-3')&&s.id.endsWith('.q'))") and not EV('!!__sa.D.live')); A('[data-a=dstop]')
    # reported by QA
    EV("__sa.go('read','pm-1')"); A('[data-a=rplay]'); g.wait_for_function('__sa.R.on&&!__sa.player.loop',timeout=9000); g.locator('#txt .s[data-n="6"]').click(position={'x':8,'y':8}); time.sleep(.5); A('.say >> nth=0'); time.sleep(.6); ok('phrase stops the text',EV('!__sa.R.on')); A('[data-a=rplay]'); g.wait_for_function('__sa.R.on&&!__sa.player.loop',timeout=9000); time.sleep(.3); ok('text goes on from its place',EV('__sa.R.n(__sa.player.currentTime)')>=6)
    EV("scrollTo(0,document.body.scrollHeight)"); EV("document.querySelector('#app').dispatchEvent(new Event('touchmove',{bubbles:true}))"); y=EV('scrollY'); time.sleep(3.5); ok('page stays where he reads',abs(EV('scrollY')-y)<5)
    EV("()=>{__sa.go('read','biz-3');document.querySelector('[data-a=rplay]').click();__sa.go('today')}"); time.sleep(1.2); ok('leaving while loading',EV('!__sa.player.loop'))
    EV("__sa.go('item','rdk-pm-1-0')"); ok('phrase opens its text',g.locator('#rq .opt').count()==6)
    EV("()=>{__sa.S.light=0;__sa.S.read={};__sa.go('today')}")
    for _ in range(6):
        if 'stor' in g.inner_text('[data-a=light]').lower(): break
        EV("()=>{__sa.S.light=(__sa.S.light||0)+1;__sa.go('today')}")
    A('[data-a=light]'); go(); EV("()=>{const D=__sa.D;D.clips=new Set(D.line.filter(s=>s.k==='clip').map(s=>s.id))}"); A('[data-a=dstop]'); time.sleep(.3); ok('light story counts',EV("!!__sa.S.read['life-1']") and 'whole story' in g.inner_text('h1'))
    EV("__sa.go('progress')"); A('[data-a=demo]'); A('nav [data-v=stories]'); ok('example has stories',g.locator('[data-v=topic]').count()==7); A('.note [data-a=demo]')
    EV("()=>{__sa.S.read['fac-3']=1;localStorage.sa1=JSON.stringify(__sa.S)}")
    g.reload(); g.wait_for_selector('.sign'); ok('remembered',EV("!!__sa.S.read['fac-3']"))
    for r in EV("window.DATA.reads.flatMap(t=>t.reads.map(r=>r.id))"):
        EV(f"__sa.go('read','{r}')"); m=g.locator('#txt mark').count(); m>=5 or ok('marks '+r,False,m)
    for w,hh in ((320,568),(375,667),(844,390)):
        g.set_viewport_size({'width':w,'height':hh})
        for v,x in (('stories',''),('topic','bex'),('read','bex-2')): EV(f"__sa.go('{v}','{x}')"); ok(f'{v} fits {w}',EV('document.documentElement.scrollWidth<=innerWidth'))
        shot(f's-r{w}'); EV("__sa.go('today')"); A('[data-a=drive]'); go(); r=EV("[...document.querySelectorAll('#drive button,#dseek')].every(b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&r.height>=30})"); ok(f'drive fits {w}',r); o=EV("(()=>{const B=[...document.querySelectorAll('#drive button')].map(b=>b.getBoundingClientRect());return B.some((a,i)=>B.some((b,j)=>j>i&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))})()"); ok(f'buttons do not overlap {w}',not o); h=EV("document.querySelector('#dsign').getBoundingClientRect().height"); ok(f'text has room {w}',h>=105,h); shot(f's-d{w}'); A('[data-a=dstop]')
    ok('no errors',not errs,errs[:3]); b.close()
print('ALL PASS' if not bad else 'FAILED: '+', '.join(bad))
