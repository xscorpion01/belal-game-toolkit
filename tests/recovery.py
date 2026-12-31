"""Lose a WebGL context during city preparation and while driving a paid fare."""
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/game/'
out = Path(os.environ.get('SHOTS', 'screenshots'))
out.mkdir(exist_ok=True)


def recover(label, expected):
    retry = page.locator('#retryLoad')
    retry.wait_for(state='visible')
    assert retry.is_enabled()
    assert retry.inner_text() == expected
    assert page.is_hidden('#buildInfo') and page.is_hidden('#roam')
    assert page.locator('#loadStatus').inner_text()
    assert page.evaluate("""() => {
        const btn = document.getElementById('retryLoad');
        const r = btn.getBoundingClientRect();
        return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight
            && r.left >= 0 && r.right <= innerWidth
            && document.elementFromPoint(r.left+r.width/2,r.top+r.height/2) === btn;
    }""")
    page.screenshot(path=out / (label + '.png'))
    retry.tap()
    page.wait_for_selector('#roam:visible')
    assert page.is_hidden('#loadError')


def slot():
    return page.evaluate("localStorage.getItem('belalCity.free.v1')")


def run():
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.tap('#quality')
    page.tap('#quality')
    page.tap('#roam')
    page.wait_for_function('GTA.mobileStats().car && GTA.mobileStats().city.submitted')
    page.tap('#menuBtn')
    page.tap('#mRide')
    page.tap('#acceptRide')
    page.wait_for_function("GTA.drvNow().on")
    requested = json.loads(slot())
    assert requested['shift']['from']
    page.evaluate("""() => {
        const gl = document.getElementById('gl').getContext('webgl');
        gl.getExtension('WEBGL_lose_context').loseContext();
    }""")
    recover('driving', 'إعادة التشغيل')
    saved = slot()
    assert json.loads(saved)['shift'] == requested['shift']
    assert json.loads(saved)['money'] == requested['money']
    print('Active ride saved after context loss', flush=True)

    page.tap('#btnLang2')
    # Interrupt stage 2 from outside the game. No timeout or simulated game clock.
    page.evaluate("""() => {
        const gl = document.getElementById('gl').getContext('webgl');
        const ext = gl.getExtension('WEBGL_lose_context');
        const bar = document.getElementById('buildTrack');
        const observe = new MutationObserver(()=>{
            if (Number(bar.getAttribute('aria-valuenow')) >= 1) {
                observe.disconnect();
                ext.loseContext();
            }
        });
        observe.observe(bar,{attributes:true});
    }""")
    page.tap('#roam')
    recover('building', 'Restart game')
    assert slot() == saved
    page.tap('#roam')
    page.wait_for_function("GTA.mobileStats().car && GTA.drvNow().on")
    assert page.evaluate("GTA.drvNow().name") == requested['shift']['name']
    assert page.evaluate("GTA.wp().z") == requested['shift']['from']['z']
    assert json.loads(slot())['money'] == requested['money']
    assert page.evaluate("GTA.lang() === 'en'")
    print('Retry works during loading and gameplay, language, wallet and ride recovered', flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
    context = browser.new_context(viewport=dict(width=568, height=320), has_touch=True,
                                  is_mobile=True, service_workers='block')
    page = context.new_page()
    page.set_default_timeout(95000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    try:
        run()
        assert not errors, errors
    except Exception:
        print('Page errors', errors)
        page.screenshot(path=out / 'failure.png')
        raise
    finally:
        browser.close()
