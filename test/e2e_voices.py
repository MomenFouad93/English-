"""Choice of voices: samples, choosing, lessons and drives use the chosen recordings, place kept, offline saving removes the unused ones."""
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
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept()); got=[]; g.on('request',lambda r:got.append(r.url.split('/audio/')[1].split('.bin')[0]) if '/audio/' in r.url else None)
    A=g.click; EV=g.evaluate; shot=lambda n,f=False:g.screenshot(path=f'{SH}/{n}.png',full_page=f)
    go=lambda:(g.wait_for_function('__sa.D&&__sa.D.P&&__sa.D.line',timeout=60000),time.sleep(.5))
    used=lambda:EV("()=>[...new Set(__sa.D.line.filter(s=>s.k==='clip').map(s=>__sa.ix()[s.id][0].split('.')[1]||''))]")
    g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('.sign')
    # every clip of every voice has its bytes inside its file
    r=EV("""()=>{const S=__sa.S,D=window.DATA,n=[];for(const t of ['tf','tm'])for(const e of ['am','af','bm','bf']){S.set.vt=t;S.set.ve=e;const m=__sa.ix(),end={};let other=0;for(const id in m){const [p,o,l]=m[id];if(!D.audio[p]||o+l>D.audio[p].n||l%144)return ['bad',id,t,e];end[p]=Math.max(end[p]||0,o+l);const k=p.split('.')[1];if(k&&k!==t&&k!==e)other++}
      for(const p in end)if(end[p]!==D.audio[p].n)return ['length',p,end[p],D.audio[p].n];n.push([t+e,other])}delete S.set.vt;delete S.set.ve;return n}""")
    ok('all eight pairs fit their files',len(r)==8 and all(x[1]==0 or x[0][2]=='b' and x[1]<60 for x in r),r); print(r)
    A('[data-a=drive]'); go(); ok('default voices',set(used())<={'','am','tf'},used()); EV("()=>{const D=__sa.D,t=D.pl.units.filter(u=>u.lu!=null&&u.kind==='teach')[3];D.P.seek(D.line.find(s=>s.u===t.i).t0+1)}"); time.sleep(.8); A('[data-a=dstop]'); time.sleep(.3); u=EV("__sa.S.course.at['l1-1'].u"); ok('has a place',u>0,u)
    A('nav [data-v=today]'); A('[data-v=voices]'); g.wait_for_selector('.voice'); ok('six voices',g.locator('.voice').count()==6); shot('v-1',True)
    for v in ('tf','tm','am','af','bm','bf'):
        A(f'.hear[data-v={v}]'); g.wait_for_selector(f'.hear.on[data-v={v}]'); time.sleep(.5); ok('plays '+v,EV('!__sa.player.paused'))
    ok('one at a time',g.locator('.hear.on').count()==1)
    A('[data-a=voice][data-v=tm]'); A('[data-a=voice][data-v=bf]'); ok('chosen',EV("[...document.querySelectorAll('[data-a=voice][aria-pressed=true]')].map(x=>x.dataset.v).join()")=='tm,bf'); shot('v-2')
    A('[data-a=both]'); time.sleep(.6); ok('together plays',EV('!__sa.player.paused&&__sa.player.duration>4'))
    A('nav [data-v=today]'); time.sleep(.3); ok('stops on leaving',EV('__sa.player.paused')); ok('place kept',EV("__sa.S.course.at['l1-1'].u")==u and 'Continue' in g.inner_text('.sign'))
    got.clear(); A('[data-a=drive]'); go(); ok('lesson in the chosen voices',set(used())<={'','bf','tm'} and {'bf','tm'}<=set(used()),used()); ok('one file, phone can lock',not EV('!!__sa.D.live')); ok('does not download the other voices',not [x for x in got if x.endswith(('.am','.tf','.af','.bm'))],got); A('[data-a=dstop]')
    g.reload(); g.wait_for_selector('.sign'); ok('remembered',EV("__sa.S.set.vt+__sa.S.set.ve")=='tmbf')
    for m in ('mixed','accent','shadow'):
        A(f'[data-k=mode][data-v={m}]'); A('[data-a=drive]'); go(); ok(m+' in the chosen voice','bf' in used() and not {'am','af','bm','tf'}&set(used()),used()); A('[data-a=dstop]'); A('nav [data-v=today]')
    EV("__sa.go('unit','a23')"); g.wait_for_selector('[data-a=workout]'); A('[data-a=workout]'); go(); ok('American r stays American','af' in used() and 'bf' not in used(),used()); A('[data-a=dstop]')
    EV("__sa.go('settings')"); A('[data-a=offline]'); g.wait_for_function('document.querySelector("#off")&&document.querySelector("#off").textContent.startsWith("All voices")',timeout=90000)
    k=EV("caches.open('sa-audio').then(c=>c.keys()).then(k=>k.map(r=>r.url.split('/audio/')[1].split('.bin')[0]))"); ok('unused voices removed from the phone',not [x for x in k if x.endswith(('.am','.bm','.tf'))],k[:5]); ok('all needed are saved',sorted(k)==sorted(EV("[...new Set(Object.values(__sa.ix()).map(x=>x[0]))]")))
    A('[data-a=offline]'); EV("()=>{__sa.S.set.ve='bm'}"); g.wait_for_function('document.querySelector("#off")&&document.querySelector("#off").textContent.startsWith("All voices")&&!document.querySelector("[data-a=offline]").disabled',timeout=90000); keys=lambda:EV("caches.open('sa-audio').then(c=>c.keys()).then(k=>k.map(r=>r.url.split('/audio/')[1].split('.bin')[0]))")
    ok('voice changed while saving',sorted(keys())==sorted(EV("[...new Set(Object.values(__sa.ix()).map(x=>x[0]))]"))); k0=sorted(keys())
    EV("__sa.go('progress')"); A('[data-a=demo]'); ok('example keeps the voices',EV("__sa.S.set.vt+__sa.S.set.ve")=='tmbm'); EV("()=>{__sa.S.set.ve='am';__sa.go('settings')}"); A('[data-a=offline]'); g.wait_for_function('!document.querySelector("[data-a=offline]").disabled',timeout=90000); ok('example does not delete his voices',set(k0)<=set(keys())); A('.note [data-a=demo]')
    EV("__sa.go('voices')"); A('.hear[data-v=am]'); time.sleep(.3); A('.hear[data-v=am]'); time.sleep(.5); ok('second tap keeps the mark',g.locator('.hear.on[data-v=am]').count()==1)
    EV("()=>{__sa.S.set.ve='zz';__sa.S.set.vt=5;__sa.go('voices')}"); ok('bad value falls back',EV("[...document.querySelectorAll('[data-a=voice][aria-pressed=true]')].map(x=>x.dataset.v).join()")=='tf,am')
    for w in (320,375):
        g.set_viewport_size({'width':w,'height':700}); ok(f'fits {w}',EV('document.documentElement.scrollWidth<=innerWidth')); shot(f'v-{w}')
    ok('no errors',not errs,errs[:3]); b.close()
print('ALL PASS' if not bad else 'FAILED: '+', '.join(bad))
