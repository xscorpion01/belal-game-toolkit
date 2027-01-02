"""Switch the WebView content between the two signed APKs with the same
localStorage. Uses the packaged assets and the original v107 to v117 save writers.
This checks web save compatibility only. Android packages have separate storage."""
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
import mimetypes
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

releases=Path(__file__).resolve().parents[1]/'releases'
new=Path(sys.argv[1]) if len(sys.argv)>1 else releases/'BelalGame-v117-marina.apk'
version=os.environ.get('UPGRADE_FROM','v107')
assert version in ('v107','v108','v109','v110','v111','v112','v113','v114','v115','v116','v117','v113-marina')
base='https://game.local/index.html'
out=Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
errors=[]


def file_request(route):
    parsed=urlsplit(route.request.url)
    name='assets/www'+parsed.path
    if parsed.hostname!='game.local' or name not in active.namelist():
        errors.append('missing '+parsed.path)
        route.abort()
        return
    route.fulfill(content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream',
                  body=active.read(name))


def slot(key):
    return page.evaluate("key=>JSON.parse(localStorage.getItem('belalCity.'+key))",key)


def switch():
    global active
    active=updated
    page.goto(base)
    page.wait_for_function("document.getElementById('startVer').textContent==='v117-marina'")


def check():
    page.goto(base)
    # Published v114–116 APKs still printed v113 in their WebView.
    label='v113' if version in ('v114','v115','v116','v113-marina') else version
    assert page.locator('#startVer').inner_text()==label
    if version=='v113-marina':
        assert page.locator('#transferBtn').count()==1
    elif version in ('v113','v114','v115','v116','v117'):
        assert page.locator('#transferBtn').count()==0
    page.tap('#quality')
    page.tap('#quality')
    page.tap('#roam')
    page.wait_for_function("GTA.mobileStats().car")
    page.tap('#menuBtn')
    page.tap('[data-paint="4"]')
    page.tap('#menuBtn')
    page.tap('#mHome')
    page.wait_for_selector('#btnPlay')
    original=slot('free.v1')
    assert original['v']==(6 if version=='v107' else 7)
    page.tap('#btnPlay')
    page.wait_for_function("GTA.qpNow().on")
    page.evaluate("for(let i=0;i<12&&GTA.qpNow().on;i++)GTA.qpSkip()")
    page.wait_for_function("!!GTA.wp()")
    story=slot('v1')
    print(version,'wrote',story['story'],story['goal'],original['money'],flush=True)
    switch()
    page.tap('#btnPlay')
    page.wait_for_function("!!GTA.wp()")
    assert page.evaluate('GTA.wp().x')==story['goal']['x']
    assert slot('v1')['money']==story['money']
    assert slot('v1')['story']==story['story']
    assert slot('v1')['goal']==story['goal']
    assert slot('free.v1')==original
    assert page.evaluate("localStorage.getItem('belalCity.paint')==='4'")
    page.tap('#menuBtn')
    page.tap('#mHome')
    page.wait_for_selector('#roam')
    page.tap('#roam')
    page.wait_for_function('GTA.mobileStats().car')
    assert slot('free.v1')['money']==original['money']
    page.tap('#menuBtn')
    assert page.locator('[data-paint="4"]').get_attribute('aria-pressed')=='true'
    page.tap('#mRide')
    page.tap('#acceptRide')
    request=slot('free.v1')['shift']
    page.reload()
    page.tap('#rallyBtn')
    page.tap('#route1')
    page.wait_for_function("document.body.classList.contains('inRally')")
    assert page.evaluate("GTA.worldStats().capVerts===0")
    assert page.evaluate("GTABack()")
    page.tap('#returnCity')
    page.wait_for_function("GTA.drvNow().on")
    assert page.evaluate('GTA.drvNow().name')==request['name']
    assert slot('free.v1')['shift']['from']==request['from']
    assert page.evaluate("GTA.wp().z")==request['from']['z']
    assert slot('v1')['goal']==story['goal']
    print('Upgrade, saved story goal, two wallets, paint, active fare and quick rally OK',flush=True)


old_apk=Path(os.getenv('ORIGINAL_APK',releases/('BelalGame-'+version+'.apk')))
with ZipFile(old_apk) as original,ZipFile(new) as updated,sync_playwright() as pw:
    active=original
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':720,'height':352},has_touch=True,is_mobile=True)
    ctx.route('**/*',file_request)
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(115000)
    try:
        check()
        assert not errors,errors[:4]
    except Exception:
        print(errors[:4],flush=True)
        page.screenshot(path=out/'failure.png')
        raise
    finally:
        browser.close()
