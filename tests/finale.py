"""Last ride, both endings, deferral across restarts and the second dawn."""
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


def resume():
    page.reload()
    page.tap('#btnPlay')
    page.wait_for_function("GTA.mobileStats().city?.submitted>0")


def arrive(name,branch,outcome):
    page.wait_for_function('!!GTA.wp()')
    pin=page.evaluate('GTA.wp()')
    print('Driving',branch,pin,flush=True)
    assert data()['finale']['branch']==branch
    assert data()['finale']['phase']=='drive'
    assert page.evaluate("p=>GTA.placeCar(p.x,p.z,0,0)",pin)
    page.wait_for_function("GTA.qpNow().on")
    assert page.evaluate("GTA.qpNow().id")=='END_'+outcome.upper()
    assert data()['finale']['outcome']==outcome
    page.wait_for_function("getComputedStyle(document.querySelector('#qpFade')).opacity==='0'")
    shot(name+'-scene')
    page.tap('#skipScene')
    page.wait_for_selector('#tryEnding')
    assert data()['story']['sc'] is None
    assert data()['finale']['phase']=='done'
    assert data()['money']==7615
    shot(name+'-end')
    print('Ended',name,data()['finale']['outcome'],flush=True)


def run():
    page.goto(url)
    page.evaluate("""localStorage.setItem('belalCity.v1',JSON.stringify({
      money:7615,gift:1,story:{sc:'A4M1',rides:2},seen:{P1:1,A1M0:1,A3M3:1}
    }))""")
    page.tap('#quality')
    page.tap('#quality')
    page.tap('#btnPlay')
    page.wait_for_function("GTA.qpNow().on")
    page.tap('#skipScene')
    page.wait_for_selector('#finalMosque')
    shot('choice')
    page.tap('#finalMosque')
    first=page.evaluate('GTA.wp()')
    resume()
    page.wait_for_function("GTA.wp()!==null")
    assert page.evaluate('GTA.wp().x')==first['x']
    arrive('early','mosque','mosque')
    page.tap('#tryEnding')
    page.tap('#finalHome')
    arrive('direct','home','home')
    page.tap('#tryEnding')
    page.wait_for_selector('#finalLater')
    assert page.evaluate('GTABack()')
    assert data()['finale']['phase']=='waiting'
    resume()
    assert data()['finale']['phase']=='waiting'
    assert data()['finale']['waited']==0
    page.wait_for_selector('#lastCard:visible')
    assert 'أمينة' in page.inner_text('#lastCard')
    shot('waiting')
    page.tap('#menuBtn')
    page.tap('#mPhone')
    page.tap('#phLast')
    page.tap('#finalLater')
    page.evaluate("GTA.setTOD(5.18)")
    page.wait_for_function("JSON.parse(localStorage.getItem('belalCity.v1')).finale.waited===1")
    assert not page.evaluate('LastRideDebug.ride().gone()')
    assert 'أمينة' in page.inner_text('#lastCard')
    shot('first-dawn')
    resume()
    assert data()['finale']['waited']==1
    page.tap('#lastCard')
    assert 'أمينة' in page.inner_text('.lastPanel p')
    page.tap('#finalLater')
    page.evaluate("GTA.setTOD(5.18)")
    page.wait_for_function("JSON.parse(localStorage.getItem('belalCity.v1')).finale.waited===2")
    assert page.evaluate('LastRideDebug.ride().gone()')
    assert 'أمينة' not in page.inner_text('#lastCard')
    assert 'راكبة واحدة' in page.inner_text('#lastCard')
    shot('second-dawn')
    page.set_viewport_size(dict(width=568,height=320))
    page.tap('#menuBtn')
    page.tap('#mLang')
    assert page.evaluate("GTABack()")
    page.wait_for_function("GTA.lang()==='en'")
    assert 'One passenger' in page.inner_text('#lastCard')
    assert page.inner_text('#musicTxt') == 'Music'
    shot('waiting-en')
    page.tap('#menuBtn')
    page.tap('#mLang')
    assert page.evaluate("GTABack()")
    page.wait_for_function("GTA.lang()==='ar'")
    page.tap('#storyChip')
    shot('late')
    assert 'أمينة' not in page.inner_text('.lastPanel p')
    page.tap('#finalMosque')
    assert page.is_hidden('#lastCard')
    arrive('late','mosque','home')
    page.tap('#returnAfter')
    resume()
    assert data()['finale']['phase']=='done'
    assert not page.is_visible('#storyChip')
    assert data()['story']['sc'] is None
    print('Last ride passed',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':667,'height':350},is_mobile=True,has_touch=True,service_workers='block')
    page=ctx.new_page()
    errors=[]
    def error(e):
        if len(errors)<4:print('ERROR',e,flush=True)
        errors.append(str(e))
    page.on('pageerror',error)
    page.on('console',lambda m:error(m.text[:220]) if m.type=='error' else None)
    page.set_default_timeout(49000)
    try:
        run()
        assert not errors,errors[:4]
    except Exception:
        print(page.evaluate("[GTA.qpNow(),GTA.wp(),GTA.indoor(),JSON.parse(localStorage.getItem('belalCity.v1')).finale]"))
        shot('failure')
        raise
    finally:
        browser.close()
