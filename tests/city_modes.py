"""Test visible city controls and a round trip from bad weather to the marina.
Only positioning and the repeated pickups use the game's test interface.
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
out.mkdir(parents=True,exist_ok=True)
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


def check():
    page.goto('https://game.local/index.html')
    page.tap('#roam')
    wait=page.wait_for_function
    wait("GTA.mobileStats().car && GTA.lanterns().total===30")
    assert page.evaluate('GTA.waterAt() && GTA.policeAt()')
    page.tap('#menuBtn')
    page.tap('#mRadio')
    assert page.locator('.radioBtn').count()==4
    shot('stations')
    page.tap('[data-st="2"]')
    wait("GTA.radNow().on && GTA.radNow().cur===2 && GTA.radNow().notes>0")
    page.tap('#menuBtn')
    page.tap('#mWeather')
    assert page.evaluate('GTA.wxNow().want')=='clear'
    page.tap('#mWeather')
    assert page.evaluate('GTA.wxNow().want')=='rain'
    assert page.evaluate('GTABack()')
    wait("GTA.wxNow().drops>0 && GTA.wxNow().cap>.18")
    shot('rain')
    page.tap('#menuBtn')
    page.tap('#mMarina')
    page.tap('#seaRoute0')
    wait("GTA.marina()?.elapsed>.1 && !GTA.radNow().on")
    assert page.is_hidden('#wxCanvas') and page.evaluate('GTA.wxNow().cap===0')
    page.tap('#seaPause')
    page.tap('#seaReturn')
    wait("GTA.radNow().on && !GTA.marina() && GTA.wxNow().cap>.18")
    assert page.is_visible('#wxCanvas')
    page.tap('#menuBtn')
    page.tap('#mRadio')
    page.tap('#radOff')
    wait("!GTA.radNow().on && GTA.radNow().off")
    print("Radio and rain stop at sea and return with the car",flush=True)
    money=page.evaluate('GTA.state().money')
    page.evaluate("""()=>{const p=GTA.lanterns().ready[0];GTA.placeCar(p.x,p.z,0,0)}""")
    wait("GTA.lanterns().got.length===1")
    assert page.evaluate('GTA.state().money')==money+250
    shot('lantern')
    page.evaluate("()=>{for(let i=1;i<30;i++)GTA.lanternTake()}")
    assert page.evaluate('GTA.lanterns().gold && GTA.lanterns().got.length===30')
    assert page.evaluate('GTA.lanternTake()===null')
    assert page.evaluate('GTA.state().money')==money+30*250+2*2000+10000
    page.tap('#menuBtn')
    page.tap('[data-paint="6"]')
    page.reload()
    page.tap('#roam')
    wait("GTA.mobileStats().car")
    assert page.evaluate('GTA.lanterns().gold && GTA.lanterns().got.length===30')
    assert page.evaluate("GTA.wxNow().want==='rain' && GTA.radNow().off")
    page.tap('#menuBtn')
    assert page.locator('[data-paint="6"]').get_attribute('aria-pressed')=='true'
    assert not errors and not missing,(errors[:3],missing[:2])
    print("30 lanterns, bonuses, gold paint, radio off and local weather persist",flush=True)


with ZipFile(apk) as archive, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,service_workers='block')
    page.route('**/*',webview)
    page.set_default_timeout(120000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        check()
    except Exception:
        print('Failure',missing[:2],errors[:3],page.evaluate('[GTA.radNow(),GTA.wxNow()]'),flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
