"""Use the real WebGL renderer and input controls. Only the browser test
advances simulated time between checkpoints to keep software rendering fast."""
from pathlib import Path
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/game/'
out = Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
errors = []


def shot(name):
    page.screenshot(path=out / (name+'.png'))


def inject(route):
    response = route.fetch()
    route.fulfill(response=response, body=response.text()+"""
    const originalTick=BelalRally.tick;
    BelalRally.tick=(run,delta,input)=>{
      window.rTest=run;
      window.inputTest=input;
      originalTick(run,delta,input);
    };
    window.fast=meters=>{
      const run=window.rTest;
      if(!run)throw Error('not racing');
      for(let n=0;n<1500&&!run.done&&run.player.s<meters;n++){
        const p=run.player,pad=run.path.pads[run.pad];
        const lane=pad&&pad.s-p.s<82?pad.lane:0;
        originalTick(run,.08,{gas:1,steer:(lane-p.lane)*.35,nitro:p.s%270<93});
      }
      return [run.time,run.player.s,run.rank,run.hits];
    };
    """)


def progress():
    return page.evaluate("JSON.parse(localStorage.getItem('belalCity.free.v1'))")


def race():
    page.goto(url)
    page.wait_for_function('!!window.GTA')
    page.evaluate('document.fonts.ready')
    shot('title')
    page.tap('#quality')
    page.tap('#quality')
    # A quick run must leave unrelated fields of the previous save untouched.
    page.evaluate("localStorage.setItem('belalCity.free.v1',JSON.stringify({gift:1,money:7315,items:{water:4},house:'home01',v:6}))")
    page.tap('#rallyBtn')
    page.wait_for_selector('#route0')
    assert page.evaluate("GTABack()")
    assert page.is_visible('#btnPlay')
    page.tap('#rallyBtn')
    page.wait_for_selector('#route0')
    assert page.evaluate("GTA.worldStats().capVerts===0")
    shot('choose')
    page.tap('#raceSteer')
    page.tap('#autoGas')
    page.tap('#route0')
    page.wait_for_function('!!window.rTest')
    print("Race active",flush=True)
    page.wait_for_function("!window.rTest.count")
    assert page.evaluate("rTest.player.s===0")
    assert page.evaluate("GTA.worldStats().verts===0")
    shot('start')
    client=ctx.new_cdp_session(page)
    pedal=page.locator('#thr').bounding_box()
    steer=page.locator('#steerR').bounding_box()
    client.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[
        dict(x=pedal['x']+30,y=pedal['y']+8,id=1),
        dict(x=steer['x']+25,y=steer['y']+22,id=2)]))
    page.wait_for_function("rTest.player.s>1&&rTest.player.lane>.1")
    print('Steered',page.evaluate('inputTest'),flush=True)
    client.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    page.wait_for_function("inputTest.gas===0&&inputTest.steer===0")
    page.tap('#menuBtn')
    page.wait_for_selector('#resumeRace')
    t0=page.evaluate('rTest.time')
    shot('pause')
    assert t0==page.evaluate('rTest.time')
    page.tap('#raceMotor')
    assert page.evaluate("!BelalMotor.enabled&&localStorage.getItem('belalCity.vehicleAudio')==='off'")
    page.tap('#raceMotor')
    assert page.evaluate("BelalMotor.enabled")
    page.tap('#autoGas')
    assert page.evaluate("GTABack()")
    page.wait_for_function("inputTest.gas===1")
    page.wait_for_function('rTest.player.v>6')
    brake=page.locator('#brkP').bounding_box()
    client.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[
        dict(x=brake['x']+24,y=brake['y']+9,id=3)]))
    page.wait_for_function('inputTest.brake&&rTest.player.v<.5')
    client.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    page.wait_for_function('!inputTest.brake')
    page.evaluate("fast(90)")
    page.wait_for_function("rTest.player.s>92")
    shot('boost')
    page.evaluate("fast(247)")
    shot('turn')
    page.tap('#menuBtn')
    page.tap('#repeatRace')
    page.wait_for_function("rTest.player.s===0")
    print('Restarted',flush=True)
    original=page.evaluate("GTA.state().money")
    print('Day',page.evaluate("fast(1900)"),flush=True)
    page.wait_for_selector('#returnCity')
    shot('win')
    paid=progress()
    assert original==7315 and paid['items']=={'water':4} and paid['house']=='home01'
    assert paid['barq'] and paid['money']>original and paid['rally'][0]['best']>20
    assert page.evaluate("GTABack()")
    page.wait_for_function("!document.body.classList.contains('inRally')")
    page.wait_for_function("GTA.mobileStats().city?.submitted>0")
    shot('unlocked')
    assert progress()['money']==paid['money']
    page.reload()
    page.tap('#roam')
    page.wait_for_function("GTA.mobileStats().city?.submitted>0")
    assert page.evaluate("GTA.carList().find(c=>c.kind==='player').v")== 'suv'
    page.tap('#menuBtn')
    page.tap('#mTruck')
    assert page.evaluate("GTA.carList().find(c=>c.kind==='player').v")=='sport'
    page.tap('#menuBtn')
    page.tap('#mRally')
    shot('score')
    page.tap('#route1')
    page.wait_for_function("!!window.rTest&&rTest.path.night")
    page.evaluate('fast(55)')
    shot('night')
    assert page.evaluate('GTABack()')
    page.wait_for_selector('#resumeRace')
    page.tap('#resumeRace')
    print('Night',page.evaluate("fast(2200)"),flush=True)
    page.wait_for_selector('#returnCity')
    assert progress()['rally'][1]['best']>20
    assert progress()['rally'][0]==paid['rally'][0]
    page.tap('#returnCity')
    assert not progress()['barq']
    assert page.evaluate("localStorage.getItem('belalCity.v1')===null")
    assert not page.is_visible('#rallyHud')
    print('Both courses, touch, braking controls, pause, records and vehicle selection OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':int(os.getenv('W','740')),'height':int(os.getenv('H','360'))},
        is_mobile=True,has_touch=True,service_workers='block')
    page=ctx.new_page()
    page.route('**/rally.js', inject)
    def error(e):
        errors.append(str(e))
        if len(errors)<4:print('ERROR',e,flush=True)
    page.on('pageerror',error)
    page.on('console',lambda m:error(m.text[:490]) if m.type=='error' else
        print(m.type,m.text[:148],flush=True) if m.type=='warning' and 'GPU stall' not in m.text else None)
    page.set_default_timeout(55000)
    try:
        race()
        assert not errors,errors[:3]
    except Exception:
        print(errors[:3],flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
