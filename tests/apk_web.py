"""Load assets straight from the signed APK at its WebView origin in Chromium.
This checks the web payload. It does not emulate the native Android activity.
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


def back(panel):
    assert page.evaluate('GTABackState()') == panel
    assert page.evaluate('GTABack()')


with ZipFile(apk) as archive, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width': 568, 'height': 320}, has_touch=True, is_mobile=True)
    ctx.route('**/*', webview)
    page = ctx.new_page()
    page.set_default_timeout(90000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: print(m.type, m.text[:200], flush=True)
            if m.type in ('log', 'error') else None)
    try:
        page.goto('https://game.local/index.html')
        page.evaluate('document.fonts.ready')
        assert not page.evaluate("navigator.serviceWorker.controller")
        page.tap('#btnLang2')
        # the page picks its own tier from the renderer now, so cycle to the saver instead of
        # assuming where the button starts
        for _ in range(3):
            if page.evaluate("GTA.mobileStats().quality")=='Battery saver': break
            page.tap('#quality')
        shot('home_en')
        page.tap('#roam')
        page.wait_for_function('GTA.mobileStats().car')
        print('Game assets loaded from', apk.name, flush=True)
        assert page.evaluate("GTA.lang()") == 'en'
        assert page.evaluate("GTA.mobileStats().quality") == 'Battery saver'
        page.evaluate("GTA.probeAudio2('P1_1')")
        page.wait_for_function("GTA.audioDur2('P1_1')>0")
        shot('drive_en')
        page.tap('#mapWrap')
        page.wait_for_selector('#bm:visible')
        shot('map_en')
        page.tap('#bmPlacesBtn')
        back('places')
        back('map')
        page.wait_for_selector('#bm', state='hidden')
        page.tap('#mapWrap')
        page.tap('#bmPlacesBtn')
        page.tap('[data-k=coast]')
        assert page.locator('#plList .plrow').count() == 4
        assert page.locator('#plList [data-n="Boat pier"]').count()==1
        shot('places_en')
        page.locator('#plList .plrow').first.tap()
        page.wait_for_selector('#navArrow:visible')
        print('Coastal waypoint', page.evaluate('GTA.wp()'), flush=True)
        assert page.evaluate('GTA.wp().x===BelalCoast.center')
        assert page.locator('#navDist').is_visible()
        assert page.locator('#navDist').inner_text().endswith(' m')
        shot('route_en')
        page.tap('#menuBtn')
        shot('menu_en')
        back('overlay')
        page.tap('#menuBtn')
        page.tap('#mReset')
        page.tap('#resetCancel')
        page.tap('#mLang')
        assert page.evaluate('GTA.lang()') == 'ar'
        page.tap('#mHome')
        page.wait_for_selector('#roam:visible')
        assert page.evaluate("GTA.lang()==='ar'")
        assert not errors, errors
        assert not missing, missing
        print('APK web assets, audio, map, back actions and settings OK', flush=True)
    except Exception:
        print('Failures', missing, errors, flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
