"""Exercise the street jobs, passenger priority, and the Corniche boat in the APK.

Tests use existing position diagnostics to shorten travel. The UI handles all
mission changes, saving, rewards, boarding, throttle and return to the pier.
"""
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import mimetypes
import os
import shutil
import sys

root = Path(__file__).resolve().parents[1]
out = Path(os.environ.get('SHOTS', 'screenshots'))
out.mkdir(exist_ok=True)
apk = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'releases/BelalGame-v117-marina.apk'
missing, errors = [], []


def webview(route):
    url = urlsplit(route.request.url)
    asset = 'assets/www' + url.path
    if url.hostname != 'game.local' or asset not in archive.namelist():
        missing.append(route.request.url)
        route.abort()
        return
    mime = mimetypes.guess_type(asset)[0] or 'application/octet-stream'
    route.fulfill(content_type=mime, body=archive.read(asset))


def shot(name):
    page.screenshot(path=out / (name + '.png'))


def work():
    return page.evaluate('GTA.misNow()')


def tap(name):
    page.tap('#'+name)


def open_jobs():
    tap('menuBtn')
    tap('mJobs')
    page.wait_for_selector('#workAuto')


def buttons():
    page.wait_for_function('!document.querySelector(".workBoard button:active")')
    bad=page.evaluate("""[...document.querySelectorAll('.workBoard button')].filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width<43.8 || r.height<43.8 || r.bottom>innerHeight+.5 || r.top<-.5 ||
               !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    }).map(b=>[b.id,b.getBoundingClientRect().toJSON()])""")
    assert not bad,(page.viewport_size,bad)


def pin():
    page.evaluate("""()=>{
        const pt=GTA.wp(), i=GTA.pcarIdx();
        GTA.carSet(i,'x',pt.x);GTA.carSet(i,'z',pt.z);GTA.carSet(i,'v',0);
        GTA.teleport(pt.x,pt.z);
    }""")


def cancel_job():
    tap('workStop')
    tap('workDrop')
    assert not work()['on']


def check():
    page.goto('https://game.local/index.html')
    page.evaluate('document.fonts.ready')
    tap('roam')
    page.wait_for_function('GTA.mobileStats().car && GTA.misNow().on && GTA.wp()')
    task=work()
    assert task['auto'] and task['kind']=='car'
    job_point=page.evaluate('GTA.wp()')
    tap('menuBtn')
    tap('mRide')
    tap('acceptRide')
    page.wait_for_function('GTA.misNow().parked && GTA.drvNow().on')
    fare=page.evaluate('GTA.wp()')
    t=work()['t']
    tap('menuBtn')
    assert not page.locator('#mJobs').count()
    tap('mMarina')
    tap('seaRoute0')
    page.wait_for_function('GTA.marina()?.elapsed>.25')
    tap('seaPause')
    tap('seaReturn')
    page.wait_for_function('!GTA.marina() && GTA.drvNow().on')
    assert page.evaluate('GTA.wp().x')==fare['x'] and work()['t']==t
    tap('menuBtn')
    tap('mRide')
    page.wait_for_function('!GTA.drvNow().on && !GTA.misNow().parked && GTA.wp()')
    for k in ('x','z'):
        assert page.evaluate('k=>GTA.wp()[k]',k)==job_point[k]
    assert page.is_visible('#mapWrap.radar')
    tap('menuBtn')
    tap('mRace')
    tap('startRace')
    page.wait_for_function('GTA.sprint() && GTA.misNow().parked')
    t=work()['t']
    tap('menuBtn')
    tap('mRace')
    page.wait_for_function('!GTA.sprint() && !GTA.misNow().parked && GTA.wp()')
    assert page.evaluate('GTA.wp().x')==job_point['x']
    page.wait_for_function('t=>GTA.misNow().t>t',arg=t)
    print('Job waits for taxi, marina and sprint, then restores its target and timer',flush=True)
    open_jobs()
    buttons()
    shot('active')
    tap('workAuto')
    assert not work()['auto']
    tap('workStop')
    tap('workStay')
    assert work()['on']
    cancel_job()
    for w,h in [(568,320),(692,384),(844,390)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
        buttons()
        shot('board-'+str(w))
    assert page.evaluate('GTABack()')
    assert page.is_visible('#mJobs')
    tap('mJobs')
    page.evaluate('GTA.jobsTo(4)')
    money=page.evaluate('GTA.state().money')
    tap('work-pickup')
    page.wait_for_function('GTA.misNow().kind==="pickup" && GTA.wp()')
    pin()
    page.wait_for_function('GTA.misNow().step===2')
    point=page.evaluate('GTA.wp()')
    page.evaluate("GTA.setWaypoint(45,25,'Map target')")
    page.wait_for_function('GTA.misNow().parked')
    t=work()['t']
    assert page.evaluate('GTA.wp().name')=='Map target'
    open_jobs()
    assert work()['t']==t
    tap('workResume')
    page.wait_for_function('GTA.wp() && !GTA.misNow().parked')
    assert page.evaluate('GTA.wp().z')==point['z']
    pin()
    page.wait_for_function('GTA.jobsNow().jobs===5')
    pay=page.evaluate('GTA.lastPay()')
    assert pay['bonus']==25 and pay['base']==500 and pay['paid']==round(500*pay['mult'])+25
    assert page.evaluate('GTA.state().money')==money+pay['paid']
    assert page.evaluate("JSON.parse(localStorage.getItem('belalCity.free.v1')).jobs")==5
    print('Touch targets, map diversion, delivery district, fifth-job bonus and save OK',pay,flush=True)
    page.reload()
    tap('btnLang2')
    tap('roam')
    page.wait_for_function('GTA.mobileStats().car')
    assert not work()['auto'] and not work()['on']
    assert page.evaluate('GTA.jobsNow().jobs')==5
    open_jobs()
    buttons()
    shot('english')
    tap('work-chase')
    page.wait_for_function("GTA.misNow().kind==='chase' && GTA.misNow().on")
    open_jobs()
    cancel_job()
    tap('work-car')
    assert work()['kind']=='car' and work()['on']
    tap('mapWrap')
    tap('bmPlacesBtn')
    page.tap('[data-k=coast]')
    page.tap('#plList [data-n="Boat pier"]')
    page.wait_for_function("GTA.wp()?.name==='Boat pier' && GTA.misNow().parked")
    tap('drvExit')
    page.evaluate('GTA.teleport(482,-186)')
    page.wait_for_function("GTA.hintNow()==='Board the boat'")
    tap('btnE')
    page.wait_for_function("GTA.carList().some(c=>c.kind==='player'&&c.v==='boat')")
    page.keyboard.down('w')
    try:
        page.wait_for_function("GTA.pos().x>497",timeout=52000)
    finally:
        page.keyboard.up('w')
    assert work()['parked']
    assert page.evaluate('GTA.pierWater()')==dict(active=True,static=False,aboard=True)
    assert page.is_hidden('#drvNitro') and page.is_hidden('#drvDrift')
    assert page.evaluate("document.getElementById('gl').getContext('webgl').getError()===0")
    page.wait_for_function("""()=>{
        const m=document.querySelector('#mapWrap.radar canvas');
        if(!m||!document.querySelector('#drvExitTxt').innerText.includes('Pier'))return false;
        const p=m.getContext('2d').getImageData(0,0,m.width,m.height).data;
        for(let i=0;i<p.length;i+=4)if(p[i]===102&&p[i+1]===255&&p[i+2]===220)return true;
        return false;
    }""")
    shot('onboard')
    page.set_viewport_size({'width':568,'height':320})
    page.wait_for_function('innerWidth===568')
    for k in ('drvExit','drvMarina'):
        r=page.locator('#'+k).bounding_box()
        assert r['height']>=44 and r['width']>=44 and r['x']+r['width']<=569,r
    shot('boat-compact')
    page.set_viewport_size({'width':844,'height':390})
    tap('drvMarina')
    tap('seaRoute2')
    page.wait_for_function('GTA.marina()?.elapsed>.1')
    tap('seaPause')
    tap('seaReturn')
    page.wait_for_function('GTA.pierWater().active && !GTA.marina()')
    assert page.evaluate('GTA.pierWater().aboard')
    tap('drvExit')
    buttons()
    shot('pier')
    tap('pierCancel')
    assert page.evaluate('GTA.pierWater().aboard')
    tap('menuBtn')
    assert not page.locator('#mRide').count()
    tap('mPier')
    tap('pierReturn')
    page.wait_for_function("!GTA.pos().car && GTA.hintNow()==='Board the boat'")
    assert 464<page.evaluate('GTA.pos().x')<483
    tap('btnE')
    page.wait_for_function("GTA.carList().some(c=>c.kind==='player'&&c.v==='boat')")
    tap('drvExit')
    page.wait_for_function("!GTA.pos().car && !GTA.misNow().parked")
    assert page.evaluate('GTA.state().money')==money+pay['paid']
    assert not missing and not errors,(missing[:2],errors[:3])
    print('Manual tasks, boat waypoint, boarding, offshore exit, pier recovery and reboarding OK',flush=True)


with ZipFile(apk) as archive, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':692,'height':384},has_touch=True,is_mobile=True,service_workers='block')
    page.route('**/*',webview)
    page.set_default_timeout(65000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        check()
    except Exception:
        print('Failure',missing[:2],errors[:3],work(),page.evaluate('[GTA.pos(),GTA.wp()]'),flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
