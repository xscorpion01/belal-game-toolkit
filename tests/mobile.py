"""Browser smoke test: python tests/mobile.py http://localhost:3000/game/."""
from pathlib import Path
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/game/'
errors = []
captures = Path(os.environ.get('SHOTS', 'screenshots'))
captures.mkdir(exist_ok=True)


def shot(name):
    page.screenshot(path=captures / (name + '.png'))


def tap(selector):
    page.locator(selector).tap(timeout=50000)


def move_car_to_pin():
    # Move only in this test via the game's existing debug handles.
    page.evaluate("""() => {
        const pin=GTA.wp(), car=GTA.carList().find(c=>c.kind==='player');
        GTA.carSet(car.i,'x',pin.x);
        GTA.carSet(car.i,'z',pin.z);
        GTA.carSet(car.i,'v',0);
        GTA.teleport(pin.x,pin.z);
    }""")
    page.wait_for_selector('#rideAction:visible')


def start(selector):
    tap(selector)
    page.wait_for_function('GTA.mobileStats().city?.submitted>0')
    stats=page.evaluate('GTA.mobileStats()')
    print('City', stats, flush=True)
    assert stats['city']['submitted'] < stats['city']['total'] * .5
    assert stats['free'] == (selector == '#roam')


def check_story():
    start('#btnPlay')
    assert page.evaluate("GTA.state().money") == 7000
    page.wait_for_function("GTA.qpNow().on && GTA.qpNow().i>=1 && getComputedStyle(document.querySelector('#qpFade')).opacity==='0'")
    print('Story', page.evaluate('GTA.qpNow()'), flush=True)
    shot('story')
    page.evaluate("GTA.probeAudio2('A1M0_1');GTA.probeAudio('l02')")
    page.wait_for_function("GTA.audioDur2('A1M0_1') && GTA.audioDur('l02')")
    assert page.evaluate("GTA.audioDur2('A1M0_1')>0 && GTA.audioDur('l02')>0")
    print('Story audio OK', flush=True)


def drive():
    start('#roam')
    assert not page.evaluate('GTA.drvNow().on')
    shot('drive')
    tap('#menuBtn')
    tap('#mRide')
    page.wait_for_selector('#acceptRide')
    shot('offer')
    tap('#passRide')
    assert not page.evaluate('GTA.drvNow().on')
    tap('#menuBtn')
    tap('#mRide')
    tap('#acceptRide')
    assert page.evaluate("GTA.drvNow().st==='pickup'")
    initial=page.evaluate('GTA.state().money')
    fare=page.evaluate('GTA.drvNow().fare')
    print('Accepted',page.evaluate('GTA.drvNow()'),flush=True)
    move_car_to_pin()
    tap('#rideAction')
    assert page.evaluate("GTA.drvNow().st==='ride'")
    shot('navigation')
    move_car_to_pin()
    tap('#rideAction')
    assert not page.evaluate('GTA.drvNow().on')
    assert page.evaluate("GTA.state().money") == initial + fare
    assert page.evaluate("JSON.parse(localStorage.getItem('belalCity.free.v1')).money")==initial+fare
    assert page.evaluate("localStorage.getItem('belalCity.v1')===null")
    print('Payment OK',initial,fare,flush=True)
    tap('#menuBtn')
    tap('#mSteer')
    tap('#mQuality')
    tap('[data-paint="2"]')
    page.wait_for_selector('#steerL:visible')
    assert page.evaluate("localStorage.getItem('belalCity.paint')==='2'")
    shot('arrows')
    # Two fingers, then OS cancellation. Both controls must release.
    gas=page.locator('#thr').bounding_box()
    steer=page.locator('#steerL').bounding_box()
    cdp=page.context.new_cdp_session(page)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
    points=[dict(x=gas['x']+24,y=gas['y']+8,id=1),dict(x=steer['x']+24,y=steer['y']+24,id=2)]
    touch('touchStart',points[:1])
    touch('touchStart',points)
    page.wait_for_function('GTA.input.gas>.65 && GTA.input.steer===-1')
    touch('touchCancel',[])
    page.wait_for_function('GTA.input.gas===0 && GTA.input.steer===0')
    print('Multitouch OK',flush=True)
    tap('#drvExit')
    page.wait_for_selector('#acts:visible')
    assert not page.evaluate('GTA.pos().car')
    shot('walk')
    tap('#menuBtn')
    tap('#mHome')
    page.wait_for_selector('#roam:visible')
    assert page.evaluate("JSON.parse(localStorage.getItem('belalCity.free.v1')).money")==initial+fare


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':740,'height':360},has_touch=True,is_mobile=True,
                            service_workers='block')
    page=ctx.new_page()
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: print(msg.type,msg.text[:220],flush=True) if msg.type in ('log','error') else None)
    page.set_default_timeout(90000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    shot('home')
    tap('#btnLang2')
    assert page.locator('html').get_attribute('lang')=='en'
    assert page.evaluate("localStorage.getItem('belalCity.v1')===null")
    tap('#btnLang2')
    try:
        if 'story' not in sys.argv: drive()
        if 'drive' not in sys.argv: check_story()
        assert not errors, errors
        print('OK',flush=True)
    except Exception:
        print('Errors',errors,flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
