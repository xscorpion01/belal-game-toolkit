"""Play the signed APK's marina with touch, Back and keyboard input.

The time hook only repeats the same user input between draws. The game
handles collisions, steering, saves, rewards, unlocks and mission changes.
"""
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
import mimetypes
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
apk=Path(sys.argv[1]) if len(sys.argv)>1 else root/'releases/BelalGame-v117-marina.apk'
out=Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
errors=[]
base='https://game.local/index.html'
hook=b"""
const originalTick=BelalMarina.tick;
window.faster=false;
BelalMarina.tick=function(r,input,dt){
    if(!faster || !dt || !(input.gas||input.brake))return originalTick(r,input,dt);
    let event=null;
    for(let n=0;n<30 && !event;n++)event=originalTick(r,input,.04);
    // Leave the first boost running in real time for the HUD assertion.
    if(event==='gate' && r.next===1)window.faster=false;
    return event;
};
"""


def serve(route):
    url=urlsplit(route.request.url)
    name='assets/www'+url.path
    if url.hostname!='game.local' or name not in pack.namelist():
        errors.append('Missing '+name)
        return route.abort()
    body=pack.read(name)
    if name.endswith('/marina.js'):
        body+=hook
    route.fulfill(content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream',body=body)


def shot(name):
    page.screenshot(path=out/(name+'.png'))


def state():
    return page.evaluate('GTA.marina()')


def slot():
    return page.evaluate("JSON.parse(localStorage.getItem('belalCity.free.v1'))")


def gl_ok():
    assert page.evaluate("document.getElementById('gl').getContext('webgl').getError()===0")
    assert not errors,errors[:5]


def bounds(selector):
    bad=page.evaluate("""selector=>[...document.querySelectorAll(selector)].filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width<43.8 || r.height<43.8 || r.left<-.5 || r.top<-.5 ||
          r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
          !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }).map(b=>[b.id,b.getBoundingClientRect().toJSON()])""",selector)
    assert not bad,(page.viewport_size,bad[:3])


def size(w=844,h=390):
    page.set_viewport_size(dict(width=w,height=h))
    page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')


def fingers(*ids, cancel=False):
    points=[]
    for i,id in enumerate(ids):
        b=page.locator('#'+id).bounding_box()
        points.append(dict(id=i+1,x=b['x']+b['width']/2,y=b['y']+b['height']/2))
    name='touchStart' if points else ('touchCancel' if cancel else 'touchEnd')
    client.send('Input.dispatchTouchEvent',dict(type=name,touchPoints=points))


def hold(id,condition):
    fingers(id)
    try:
        page.wait_for_function('()=>{const r=GTA.marina();return r&&('+condition+')}',timeout=58000)
    finally:
        fingers()


def choose(i):
    page.tap('#seaRoute'+str(i))
    page.wait_for_function('i=>GTA.marina()?.i===i&&GTA.marina().elapsed>0',arg=i)
    gl_ok()


def assist():
    if not state()['assist']:
        page.tap('#seaHelp')
    assert state()['assist']


def rescue(i):
    hold('seaGas','r.v===0&&r.goal&&Math.hypot(r.x-r.goal.x,r.z-r.goal.z)<13')
    assert state()['next']==i and state()['hold']==0
    assert page.locator('#seaStop.ready').is_visible()
    assert page.locator('#seaMessage').inner_text()
    if not i:
        shot('drop-anchor-'+str(state()['i']))
    hold('seaStop','r.next>'+str(i))
    assert state()['next']==i+1


def run():
    page.goto(base)
    page.evaluate('document.fonts.ready')
    old={'gift':1,'v':7,'money':7986,'items':{'water':2},'house':'home04','barq':True,
         'clock':15.53,'rally':[{'rank':2,'best':40.25},{'rank':1,'best':39.2}]}
    page.evaluate("s=>localStorage.setItem('belalCity.free.v1',JSON.stringify(s))",old)
    for lang in ('ar','en'):
        for w,h in [(568,320),(640,360),(692,384),(740,360),(896,414),(390,844)]:
            size(w,h)
            # A touch briefly scales the pressed button to 96% in Chromium.
            page.wait_for_function('!document.querySelector("#launch button:active")')
            bounds('#launch button:not(#retryLoad)')
            page.tap('#marinaBtn')
            bounds('.harborGrid button')
            assert page.is_disabled('#seaRoute1') and page.is_disabled('#seaCraft')
            if w in (568,896):
                shot('picker-'+lang+'-'+str(w))
            assert page.evaluate('GTABack()')
            assert page.is_hidden('#overlay')
        page.tap('#btnLang2')
    size(568,320)
    assert slot()==old
    page.tap('#marinaBtn')
    choose(0)
    assert state()['assist'] and state()['time']==0
    assert page.evaluate('GTA.worldStats().capVerts===0')
    assert page.is_hidden('#buildInfo')
    bounds('#seaHud button')
    shot('small')
    page.tap('#seaCamera')
    assert state()['camera']==1
    page.keyboard.press('c')
    assert state()['camera']==2
    page.tap('#seaCamera')
    page.tap('#seaHelp')
    assert not state()['assist'] and state()['camera']==0
    initial=state()['yaw']
    fingers('seaGas','seaLeft')
    page.wait_for_function('GTA.marina().time>.88')
    assert state()['v']>5 and state()['yaw']>initial+.4 and state()['stats']['trail']>1
    shot('turn')
    fingers(cancel=True)
    page.wait_for_function('!document.querySelector("#seaHud .down")')
    fingers('seaGas')
    page.evaluate("dispatchEvent(new Event('pagehide'))")
    fingers()
    page.wait_for_selector('#seaContinue')
    assert page.locator('#seaHud .down').count()==0
    frozen=state()
    bounds('.harborGrid button')
    shot('pause')
    for _ in range(3):
        page.tap('#seaQuality')
        gl_ok()
    assert frozen['time']==state()['time']
    page.keyboard.press('Escape')
    assert page.is_hidden('#overlay')
    assert page.evaluate('GTABack()')
    page.tap('#seaRetry')
    assert state()['assist'] and state()['time']==0 and state()['hits']==0
    size()
    print('Layouts, two fingers, cancel, camera, pagehide, Back, pause and quality OK',flush=True)
    page.evaluate('faster=true')
    rescue(0)
    page.tap('#seaPause')
    checkpoint=slot()
    assert checkpoint['marina']['saves'][0]['next']==1
    assert all(checkpoint[k]==v for k,v in old.items())
    page.tap('#seaList')
    choose(2)
    hold('seaGas','r.time>2')
    page.tap('#seaPause')
    assert slot()['marina']['saves'][0]==checkpoint['marina']['saves'][0]
    assert slot()['marina']['saves'][2]['time']>2
    page.reload()
    page.tap('#marinaBtn')
    assert 'كمّل' in page.inner_text('#seaRoute0')
    choose(0)
    assert state()['next']==1 and state()['v']==0
    for k in ['x','z']:
        assert abs(state()[k]-checkpoint['marina']['saves'][0][k])<.01
    page.evaluate('faster=true')
    rescue(1)
    rescue(2)
    page.wait_for_selector('#seaNext')
    shot('unlock')
    assert state()['done'] and slot()['money']==old['money']+190
    assert slot()['marina']['best'][0]>0 and slot()['marina']['saves'][0] is None
    print('Independent saves, anchored passengers and first clean payout OK',flush=True)
    page.tap('#seaNext')
    assert state()['i']==1 and state()['jet'] and not state()['assist']
    assert page.is_visible('#seaRank') and len(state()['rivals'])==2
    for w,h in ((480,270),(568,320),(692,384),(740,360),(896,414),(844,390)):
        size(w,h)
        bounds('#seaHud button')
        assert page.evaluate("""()=>{
            const box=id=>document.getElementById(id).getBoundingClientRect();
            return box('seaRadar').bottom < box('seaRank').top &&
                   box('seaRank').bottom < box('seaSteer').top &&
                   box('seaSteer').right < box('seaMeter').left &&
                   box('seaMeter').right < box('seaThrottle').left;
        }"""),(w,h)
    start=state()['rivals']
    shot('grid')
    page.keyboard.press('h')
    assert state()['assist']
    hold('seaGas','r.perfect>0&&r.boost>0')
    assert page.is_visible('#seaMeter.turbo')
    shot('boost')
    page.evaluate('faster=true')
    hold('seaGas','r.done')
    page.wait_for_selector('#seaList')
    assert state()['next']==14 and state()['perfect']>=7
    assert state()['rivals']!=start
    assert page.inner_text('#seaRank strong')==str(state()['rank'])+' / 3'
    podium=30*(3-state()['rank'])
    assert slot()['money']==old['money']+410+podium
    shot('sprint')
    page.tap('#seaList')
    assert not page.is_disabled('#seaCraft')
    choose(2)
    assert state()['time']>2
    page.tap('#seaPause')
    page.tap('#seaRetry')
    assist()
    for i in range(4):
        rescue(i)
    page.wait_for_selector('#seaList')
    assert slot()['money']==old['money']+720+podium
    assert all(t>0 for t in slot()['marina']['best'])
    page.tap('#seaList')
    assert page.get_attribute('#seaCraft','aria-pressed')=='true'
    page.tap('#seaCraft')
    choose(3)
    assert not state()['jet']
    assist()
    hold('seaGas','r.mask!==0')
    page.tap('#seaPause')
    assert slot()['money']==old['money']+765+podium
    page.tap('#seaList')
    page.tap('#seaCraft')
    choose(3)
    assert state()['jet'] and state()['mask']==1
    assist()
    hold('seaGas','r.mask===63')
    page.wait_for_selector('#seaHelp',state='hidden')
    shot('gold')
    page.tap('#seaPause')
    paid=slot()
    assert paid['marina']['mask']==63 and paid['money']==old['money']+990+podium
    page.tap('#seaDock')
    assert state()['time']==0 and state()['mask']==63
    hold('seaGas','r.time>12')
    page.tap('#seaPause')
    assert slot()['money']==paid['money']
    assert page.evaluate('GTA.worldStats().capVerts===0')
    assert page.evaluate("localStorage.getItem('belalCity.v1')===null")
    gl_ok()
    print('14 gates, boost, night rescue, gold paint and no duplicate crate income OK',flush=True)
    page.tap('#seaReturn')
    page.wait_for_function('GTA.mobileStats().car&&GTA.mobileStats().city?.submitted>0')
    assert not state()
    gl_ok()
    shot('city')
    page.tap('#menuBtn')
    page.tap('#mRide')
    page.tap('#acceptRide')
    page.wait_for_function('GTA.drvNow().on')
    page.tap('#menuBtn')
    page.tap('#mMarina')
    choose(0)
    parked=slot()
    assert parked['shift'] and parked['money']==paid['money']
    assert parked['marina']['best']==paid['marina']['best']
    hold('seaGas','r.time>3')
    page.tap('#seaPause')
    after=slot()
    assert all(parked[k]==after[k] for k in ['x','z','clock','shift','money'])
    page.tap('#seaReturn')
    page.wait_for_function('!GTA.marina()&&GTA.drvNow().on')
    assert page.evaluate('GTA.drvNow().name')==parked['shift']['name']
    assert page.evaluate('GTA.wp().z')==parked['shift']['from']['z']
    gl_ok()
    print('Full city transition, active ride, waypoint, clock and wallet preserved',flush=True)
    page.tap('#menuBtn')
    page.tap('#mMarina')
    choose(0)
    page.tap('#seaPause')
    page.tap('#seaList')
    page.evaluate("document.getElementById('gl').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()")
    page.tap('#retryLoad',timeout=27500)
    page.wait_for_selector('#marinaBtn')
    assert slot()['marina']['saves'][0]['time']>=after['marina']['saves'][0]['time']
    page.tap('#btnLang2')
    page.tap('#marinaBtn')
    choose(3)
    assert page.inner_text('#seaGas')=='Gas'
    assert state()['mask']==63 and slot()['money']==paid['money']
    assert slot()['shift']['from']==parked['shift']['from']
    gl_ok()
    shot('english')
    print('Recovery from context loss in picker, English and retained progress OK',flush=True)


with ZipFile(apk) as pack,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True,service_workers='block')
    page.route('**/*',serve)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:170])
            if m.type=='error' or 'WebGL: INVALID' in m.text else None)
    page.set_default_timeout(56000)
    client=page.context.new_cdp_session(page)
    try:
        run()
    except Exception:
        print(errors[:5],page.evaluate('window.GTA?.marina()'),flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
