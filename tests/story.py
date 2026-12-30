"""Exercise the entire post-fare scene order. Move to each published pin
via the existing test controls. Check that every drive and indoor handoff arms."""
from pathlib import Path
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/game/'
out = Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
order = ['A1M2','P2','P2Bi','P2B','P3A','P3B','A1M3','A2M1','A2M2','A2M3','A2M4','A3M1','A3M2','A3M3','A4M1']


def play():
    page.goto(url)
    page.evaluate("""localStorage.setItem('belalCity.v1',JSON.stringify({
      money:7700,gift:1,story:{sc:'A1M2',rides:2},seen:{P1:1,A1M0:1}
    }))""")
    page.tap('#quality')
    page.tap('#quality')
    page.tap('#btnPlay')
    page.wait_for_function("GTA.mobileStats().city?.submitted>0")
    for i,scene in enumerate(order):
        page.wait_for_function("GTA.qpNow().on||GTA.wp()")
        pin=page.evaluate("GTA.wp()")
        if pin:
            assert not page.evaluate('GTA.qpNow().on')
            if page.evaluate('GTA.indoor()'):
                page.evaluate("GTA.leave()")
            page.evaluate("p=>GTA.teleport(p.x,p.z)",pin)
        page.wait_for_function("GTA.qpNow().on")
        actual=page.evaluate("GTA.qpNow().id")
        print(i,actual,pin,page.evaluate("GTA.indoor()"),flush=True)
        assert actual==scene,(scene,actual)
        if scene in ['P2Bi','P2B','P3A','P3B']:
            assert page.evaluate('GTA.indoor()')=='apartment'
        if scene=='A4M1':
            page.screenshot(path=out/'last.png')
        page.tap('#skipScene')
    page.wait_for_selector('#finalMosque')
    assert page.evaluate("GTA.state().money")==7700
    print('All scenes reached, choice active',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':640,'height':340},is_mobile=True,has_touch=True,service_workers='block')
    page=ctx.new_page()
    errors=[]
    def error(e):
        if len(errors)<4:print('ERROR',e,flush=True)
        errors.append(str(e))
    page.on('pageerror',error)
    page.set_default_timeout(34000)
    try:
        play()
        assert not errors,errors[:4]
    except Exception:
        print(page.evaluate("[GTA.qpNow(),GTA.wp(),GTA.indoor(),JSON.parse(localStorage.getItem('belalCity.v1')).story]"))
        page.screenshot(path=out/'failure.png')
        raise
    finally:
        browser.close()
