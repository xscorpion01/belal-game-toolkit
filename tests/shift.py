"""Play both story jobs and interrupt a fare on each side of pickup."""
from pathlib import Path
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/game/'
out = Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)


def shot(name):
    page.screenshot(path=out / (name+'.png'))


def data():
    return page.evaluate("JSON.parse(localStorage.getItem('belalCity.v1'))")


def pin():
    page.evaluate("""() => {
        const pt=GTA.wp(),car=GTA.carList().find(c=>c.kind==='player');
        GTA.carSet(car.i,'x',pt.x);
        GTA.carSet(car.i,'z',pt.z);
        GTA.carSet(car.i,'v',0);
        GTA.teleport(pt.x,pt.z);
    }""")
    page.wait_for_selector('#rideAction:visible')


def resume():
    page.reload()
    page.tap('#btnPlay')
    page.wait_for_function("GTA.drvNow().on&&GTA.wp()")


def test():
    page.goto(url)
    page.tap('#quality')
    page.tap('#quality')
    page.tap('#btnPlay')
    page.wait_for_function("GTA.qpNow().on")
    page.tap('#skipScene')
    page.wait_for_function("GTA.wp()")
    page.tap('#storyChip')
    page.tap('#smGo')
    assert page.evaluate("!!GTA.wp()&&!GTA.qpNow().on")
    page.evaluate("GTA.teleport(GTA.wp().x,GTA.wp().z)")
    page.wait_for_function("GTA.qpNow().on&&GTA.qpNow().id==='A1M0'")
    page.tap('#skipScene')
    page.wait_for_selector('#acceptRide')
    shot('offer')
    page.tap('#passRide')
    page.tap('#storyChip')
    page.tap('#smGo')
    balance=data()['money']
    for n in [1,2]:
        page.tap('#acceptRide')
        page.wait_for_function("GTA.drvNow().st==='pickup'")
        ride=data()['shift']
        print('Fare',n,ride,flush=True)
        assert ride['story'] and ride['st']=='pickup'
        if n==1:
            resume()
            assert data()['shift']['name']==ride['name']
            assert page.evaluate("GTA.wp().x") == ride['from']['x']
            shot('pickup')
        pin()
        page.tap('#rideAction')
        page.wait_for_function("GTA.drvNow().st==='ride'")
        assert data()['shift']['st']=='ride'
        if n==1:
            resume()
            assert page.evaluate("GTA.wp().z") == ride['to']['z']
            assert page.evaluate('GTA.drvNow().name') == ride['name']
            assert page.evaluate('GTA.drvNow().st') == 'ride'
            shot('resume')
        pin()
        page.tap('#rideAction')
        balance+=ride['fare']
        assert data()['money']==balance
        assert data()['story']['rides']==n
        assert not data()['shift']
        assert not page.evaluate('GTA.drvNow().on')
        print('Paid',balance,flush=True)
    page.wait_for_function('STORY.on')
    shot('story')
    page.tap('#skipScene')
    page.wait_for_function("!STORY.on&&GTA.wp()")
    assert data()['story']['sc']=='A1M2'
    assert data()['qp']['n']=='A1M2'
    assert page.evaluate("localStorage.getItem('belalCity.free.v1')===null")
    shot('next')
    print('Passed both fares and scene handoff',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':740,'height':360},is_mobile=True,has_touch=True,
                            service_workers='block')
    page=ctx.new_page()
    errors=[]
    def error(e):
        errors.append(str(e))
        print(e,flush=True)
    page.on('pageerror',error)
    page.on('console',lambda m:print(m.text[:140],flush=True) if m.type=='error' else None)
    page.set_default_timeout(65000)
    try:
        test()
        assert not errors,errors
    except Exception:
        print(page.evaluate('({story:GTA.qpNow(),wp:GTA.wp(),ride:GTA.drvNow()})'))
        shot('failure')
        raise
    finally:
        browser.close()
