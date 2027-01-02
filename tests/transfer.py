"""Round trip an active city ride and sea rescue between isolated APK stores.

The first argument is the receiving APK. Optionally pass an update APK as the
second argument. Both contexts use the same URL, with independent storage.
"""
import mimetypes
import os
from pathlib import Path
import shutil
import sys
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

releases = Path(__file__).resolve().parents[1] / 'releases'
target = Path(sys.argv[1]) if len(sys.argv)>1 else releases/'BelalGame-v117-marina.apk'
source = Path(sys.argv[2]) if len(sys.argv)>2 else releases/'BelalGame-v117-marina-update.apk'
if len(sys.argv)<3 and not source.exists():
    source=target
out=Path(os.getenv('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
errors=[]


def app(pack):
    def serve(route):
        url=urlsplit(route.request.url)
        path='assets/www'+url.path
        if url.hostname!='game.local' or path not in pack.namelist():
            errors.append('unexpected request '+path)
            return route.abort()
        route.fulfill(content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream',
                      body=pack.read(path))
    page=browser.new_page(viewport={'width':692,'height':384},is_mobile=True,has_touch=True,service_workers='block')
    page.route('**/*',serve)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(90000)
    page.goto('https://game.local/index.html')
    page.evaluate('document.fonts.ready')
    return page


def progress(p):
    return p.evaluate('BelalTransfer.read(localStorage)')


def check_buttons(p):
    p.wait_for_function('!document.querySelector(".transferBox button:active")')
    bad=p.evaluate("""[...document.querySelectorAll('.transferBox button')].filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width<43.8||r.height<43.8||r.top<-.5||r.bottom>innerHeight+.5||
          !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }).map(b=>[b.id,b.getBoundingClientRect().toJSON()])""")
    assert not bad,(p.viewport_size,bad)


def get_code(p):
    p.tap('#roam')
    p.wait_for_function('GTA.mobileStats().car')
    assert p.evaluate('!!GTA.lanternTake()')
    p.tap('#menuBtn')
    p.tap('[data-paint="4"]')
    p.tap('#menuBtn')
    p.tap('#mRide')
    p.tap('#acceptRide')
    p.wait_for_function('GTA.drvNow().on')
    p.tap('#menuBtn')
    p.tap('#mMarina')
    p.tap('#seaRoute0')
    p.wait_for_selector('#seaGas')
    p.keyboard.down('w')
    p.wait_for_function('GTA.marina().time>.6')
    p.keyboard.up('w')
    p.tap('#seaPause')
    p.wait_for_selector('#seaContinue')
    saved=progress(p)
    assert len(saved['extras']['lanterns']['free'])==1 and 'radio' not in saved['extras']
    assert saved['paint']==4 and saved['free.v1']['shift'] and 'v1' not in saved
    assert saved['free.v1']['marina']['saves'][0]['time']>.6
    p.reload()
    for w,h in ((568,320),(692,384),(390,844)):
        p.set_viewport_size({'width':w,'height':h})
        p.tap('#transferBtn')
        check_buttons(p)
        assert 'مشوار مفتوح' in p.inner_text('#transferInfo')
        assert 'إنقاذ النهار' in p.inner_text('#transferInfo')
        code=p.input_value('#transferCode')
        assert code.startswith('BELAL1.')
        assert p.evaluate('GTABack()')
        assert p.is_hidden('#overlay')
    assert progress(p)==saved
    return code,saved


def review(p,code):
    p.tap('#transferPaste')
    check_buttons(p)
    p.tap('#transferCode')
    box=p.locator('#transferCode').bounding_box()
    # Android's landscape keyboard can cover more than half the WebView.
    assert box['y']+box['height']/2 < p.viewport_size['height']*.45,box
    p.keyboard.insert_text(code)
    assert p.evaluate('document.activeElement.id!=="transferCode"')
    p.tap('#transferReview')
    check_buttons(p)


def receive(p,code,saved):
    assert not progress(p)
    p.tap('#transferBtn')
    review(p,code)
    assert p.is_visible('#transferApply') and 'المارينا' in p.inner_text('#transferInfo')
    p.screenshot(path=out/'review-ar.png')
    p.tap('#transferCancel')
    assert not progress(p)
    p.tap('#transferClose')
    p.tap('#btnLang2')
    p.tap('#transferBtn')
    assert p.is_hidden('#transferCopy')
    assert p.inner_text('#transferPaste')=='Import code'
    p.tap('#transferClose')
    prior={'v':7,'money':7721,'items':{},'story':{'sc':'P1','rides':0}}
    p.evaluate("""s=>{
        localStorage.setItem('belalCity.v1',JSON.stringify(s));
        localStorage.setItem('belalCity.paint','2')
    }""",prior)
    before=progress(p)
    assert before=={'v1':prior,'paint':2}
    p.set_viewport_size({'width':568,'height':320})
    p.tap('#transferBtn')
    check_buttons(p)
    review(p,code[:-12])
    assert p.is_hidden('#transferApply') and 'Invalid' in p.inner_text('#transferStatus')
    assert progress(p)==before
    p.tap('#transferBack')
    review(p,code)
    assert 'Active ride' in p.inner_text('#transferInfo') and 'Day rescue' in p.inner_text('#transferInfo')
    p.screenshot(path=out/'review.png')
    p.tap('#transferCancel')
    assert progress(p)==before
    for undo in [True,False]:
        review(p,code)
        assert progress(p)==before
        p.tap('#transferApply')
        check_buttons(p)
        assert progress(p)=={**before,**saved}
        if undo:
            p.tap('#transferUndo')
            assert progress(p)==before and 'restored' in p.inner_text('#transferStatus')
            p.set_viewport_size({'width':844,'height':390})
    p.tap('#transferDone')
    assert p.is_hidden('#overlay')
    p.reload()
    assert progress(p)=={**before,**saved}
    assert p.inner_text('#transferText')=='Transfer save'
    print('Isolated stores, code input, incomplete code, preview, cancel, undo and persistence OK',flush=True)
    p.tap('#marinaBtn')
    p.tap('#seaRoute0')
    p.wait_for_function("GTA.marina()?.elapsed>.25")
    sea=saved['free.v1']['marina']['saves'][0]
    for key in ['x','z','time','next']:
        assert p.evaluate('k=>GTA.marina()[k]',key)==sea[key],key
    p.keyboard.down('w')
    p.wait_for_function('t=>GTA.marina().time>t+.2',arg=sea['time'])
    p.keyboard.up('w')
    p.tap('#seaPause')
    p.tap('#seaReturn')
    p.wait_for_function('!GTA.marina()&&GTA.drvNow().on')
    ride=saved['free.v1']['shift']
    assert p.evaluate('GTA.drvNow().name')==ride['name']
    assert p.evaluate("GTA.wp().z")==ride['from']['z']
    assert p.evaluate('GTA.lanterns().got')==saved['extras']['lanterns']['free']
    assert progress(p)['v1']==prior
    assert p.evaluate('GTA.state().money')==saved['free.v1']['money']
    assert not errors,errors[:6]
    print('Frozen sea resume, passenger, waypoint, balance, language and independent story OK',flush=True)


with ZipFile(source) as a,ZipFile(target) as b,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    p=app(a)
    try:
        code,saved=get_code(p)
        p.close()
        p=app(b)
        receive(p,code,saved)
    except Exception:
        print(errors[:6],flush=True)
        if not p.is_closed():
            p.screenshot(path=out/'failure.png')
        raise
    finally:
        browser.close()
