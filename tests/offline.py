"""Check an installed copy in a browser with networking completely offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
import shutil
import os

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/game/'
out = Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':568,'height':320},is_mobile=True,has_touch=True)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.text[:160],flush=True) if m.type=='error' else None)
    page.set_default_timeout(100000)
    page.goto(url)
    page.wait_for_function('!!navigator.serviceWorker.controller')
    print("Service worker active",flush=True)
    ctx.set_offline(True)
    page.reload()
    page.wait_for_function('!!window.GTA')
    page.evaluate('document.fonts.ready')
    page.screenshot(path=out/'offline.png')
    part=page.evaluate("""async () => {
      const res=await fetch('audio/P1_1.mp3',{headers:{Range:'bytes=10-109'}});
      return [res.status,(await res.blob()).size,res.headers.get('Content-Range')];
    }""")
    assert part[:2]==[206,100],part
    print("Offline audio range",part,flush=True)
    page.tap('#rallyBtn')
    page.tap('#gridTrial')
    page.tap('#route2')
    page.wait_for_selector('#rallyHud:visible')
    assert page.is_visible('#trialBox')
    assert page.evaluate('GTA.worldStats().verts===0')
    page.tap('#rCamera')
    assert page.get_attribute('#rCamera','data-view')=='1'
    page.screenshot(path=out/'offline-coast.png')
    page.tap('#menuBtn')
    page.tap('#changeRace')
    page.tap('#leaveRace')
    page.wait_for_selector('#roam:visible')
    assert page.evaluate('!!navigator.serviceWorker.controller')
    assert page.evaluate("localStorage.getItem('belalCity.raceCamera')==='1'")
    print('Offline coast time trial, camera and menu reload OK',flush=True)
    # the page now picks its own tier from the renderer, so the button is cycled until it lands
    # on the saver rather than assumed to start on the middle tier
    for _ in range(3):
        if page.evaluate("GTA.mobileStats().quality==='Battery saver'"): break
        page.tap('#quality')
    assert page.evaluate("GTA.mobileStats().quality==='Battery saver'")
    page.tap('#marinaBtn')
    page.tap('#seaRoute2')
    page.wait_for_function('GTA.marina()?.i===2&&GTA.marina().elapsed>.2')
    assert page.evaluate('GTA.worldStats().verts===0')
    assert page.evaluate('GTA.mobileStats().quality==="Battery saver"')
    page.tap('#seaHelp')
    page.keyboard.down('w')
    page.wait_for_function('GTA.marina().v>5')
    page.keyboard.up('w')
    page.tap('#seaPause')
    held=page.evaluate('GTA.marina()')
    page.reload()
    page.tap('#marinaBtn')
    page.tap('#seaRoute2')
    page.wait_for_function('GTA.marina()?.elapsed>.2')
    assert page.evaluate('GTA.marina().time')==held['time']
    assert page.evaluate('GTA.marina().x')==held['x']
    assert page.evaluate('GTA.marina().assist')
    assert page.evaluate("document.getElementById('gl').getContext('webgl').getError()===0")
    page.screenshot(path=out/'offline-sea.png')
    print('Offline night rescue, battery saver and saved boat OK',flush=True)
    page.reload()
    page.tap('#btnPlay')
    page.wait_for_function("GTA.qpNow().i>=1 && GTA.qpNow().on && getComputedStyle(document.querySelector('#qpFade')).opacity==='0'")
    print('Story online features unused',page.evaluate('GTA.qpNow()'),flush=True)
    assert not page.is_visible('#stickZone')
    page.screenshot(path=out/'cab.png')
    page.evaluate("GTA.probeAudio2('P1_1')")
    page.wait_for_function("GTA.audioDur2('P1_1')>0")
    page.evaluate("for(let i=0;i<12&&GTA.qpNow().on;i++)GTA.qpSkip()")
    page.wait_for_function("!GTA.qpNow().on&&GTA.wp()")
    assert page.is_visible('#stickZone')
    print("Objective",page.evaluate("GTA.wp()"),flush=True)
    page.wait_for_function("document.getElementById('qpTop').offsetHeight === 0")
    assert not page.is_visible('#qpAr')
    page.screenshot(path=out/'goal.png')
    page.reload()
    page.tap('#btnPlay')
    page.wait_for_function("!GTA.qpNow().on&&GTA.wp()")
    pin=page.evaluate('GTA.wp()')
    print("Resumed pending objective",pin,flush=True)
    # Walk straight to the first goal using a single-finger upward swipe.
    session=ctx.new_cdp_session(page)
    for kind,y in [('touchStart',263),('touchMove',198)]:
        session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=60,y=y,id=1)]))
    page.wait_for_function('GTA.input.jy<-.5 || GTA.qpNow().on')
    page.wait_for_function("GTA.qpNow().on && GTA.qpNow().id==='A1M0'")
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    print("Walk to next scene OK", flush=True)
    assert not errors,errors
    browser.close()
