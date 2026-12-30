"""Drive the entire Corniche with touch events and the game's live physics."""
import os
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(os.environ.get('SHOTS', 'screenshots'))
out.mkdir(exist_ok=True)
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/game/'
errors = []


def shot(name):
    page.screenshot(path=out / (name + '.png'))


def tap(selector):
    page.tap(selector)


def press_gas(pressed):
    rect = page.locator('#thr').bounding_box()
    points = [dict(x=rect['x']+22, y=rect['y']+5, id=1)] if pressed else []
    session.send('Input.dispatchTouchEvent',
                 dict(type='touchStart' if pressed else 'touchEnd', touchPoints=points))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width': 812, 'height': 375}, has_touch=True,
                              is_mobile=True, service_workers='block')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: print(m.type, m.text[:160], flush=True)
            if m.type in ('error', 'log') else None)
    page.set_default_timeout(110000)
    try:
        page.goto(url)
        page.evaluate('document.fonts.ready')
        tap('#quality')
        tap('#quality')
        tap('#roam')
        page.wait_for_function('GTA.mobileStats().car')
        money = page.evaluate('GTA.state().money')
        start = page.evaluate('GTA.carGap()')
        session = ctx.new_cdp_session(page)
        tap('#menuBtn')
        shot('pause')
        tap('#mRace')
        shot('rules')
        tap('#startRace')
        page.wait_for_function('GTA.sprint() && GTA.sprint().time===0 && GTA.carGap().z===BelalCoast.start')
        shot('start')
        print('At start', page.evaluate('GTA.carGap()'), flush=True)
        press_gas(True)
        page.wait_for_function('GTA.sprint().time>0 && GTA.carGap().v>8')
        press_gas(False)
        tap('#menuBtn')
        t = page.evaluate('GTA.sprint().time')
        page.wait_for_function("GTA.input.gas===0")
        page.evaluate("new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))")
        assert page.evaluate('GTA.sprint().time') == t
        tap('#mResume')
        press_gas(True)
        for i in (1, 4, 7, 8):
            page.wait_for_function('n=>GTA.sprint().index>=n', arg=i, timeout=240000)
            print('Gate', page.evaluate('GTA.sprint()'), page.evaluate('GTA.carGap()'), flush=True)
            if i == 1:
                shot('racing')
        press_gas(False)
        page.wait_for_selector('#raceAgain:visible')
        shot('result')
        run = page.evaluate("GTA.sprint()")
        # A perfectly straight launch misses the four offset gates.
        assert run['done'] and run['hits'] == 4 and run['penalty'] == 12, run
        assert page.evaluate('GTA.state().money') == money + 40
        assert page.evaluate("Number(localStorage.getItem('belalCity.corniche.time'))") > 12
        tap('#raceAgain')
        page.wait_for_function('GTA.sprint().index===0 && GTA.sprint().time===0')
        tap('#menuBtn')
        tap('#mRace')
        page.wait_for_function('GTA.sprint()===null')
        end = page.evaluate('GTA.carGap()')
        assert abs(end['x'] - start['x']) < .5 and abs(end['z'] - start['z']) < .5, end
        assert page.evaluate('GTA.state().money') == money + 40
        assert page.evaluate("JSON.parse(localStorage.getItem('belalCity.free.v1')).money") == money + 40
        gate = page.locator('#gearGate').bounding_box()
        for i, gear in enumerate('PRNDS'):
            page.touchscreen.tap(gate['x']+4, gate['y']+3+(gate['height']-6)*i/4)
            assert page.evaluate("GTA.mobileStats().gear") == gear, gear
        assert not errors, errors
        print("Sprint, pause, best, reward, cancel and five gear positions OK", flush=True)
    except Exception:
        print('Errors', errors, flush=True)
        if page.evaluate('!!window.GTA'):
            print(page.evaluate('[GTA.carGap(),GTA.sprint(),GTA.mobileStats()]'), flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
