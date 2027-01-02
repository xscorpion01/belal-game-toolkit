"""The offline model gallery and the in-game mobile garage share geometry."""
from pathlib import Path
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/game/'
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)


def shot(name):
    page.screenshot(path=out / (name+'.png'))


def drag(which,amount):
    bounds=page.locator(which).bounding_box()
    x,y=bounds['x']+bounds['width']*.21,bounds['y']+bounds['height']*.55
    def touch(phase,points):
        client.send('Input.dispatchTouchEvent',dict(type=phase,touchPoints=points))
    touch('touchStart',[dict(id=1,x=x,y=y)])
    for index in range(5):
        touch('touchMove',[dict(id=1,x=x+amount*bounds['width']*(index+1)/5,y=y)])
    touch('touchEnd',[])
    # Wait for an on-demand canvas frame.
    page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')


def run():
    gallery=Path(os.getenv('GALLERY',root/'assets/models/corniche/index.html'))
    page.goto(os.getenv('GALLERY_URL',url.rstrip('/').rsplit('/',1)[0]+'/assets/models/corniche/'))
    assert page.evaluate("!!view")
    assert page.locator('#list button').count()==18
    for w,h in [(390,844),(568,320),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
        assert page.evaluate('''[viewer,document.getElementById('download'),
          ...list.querySelectorAll('button')].every(el=>{
            const r=el.getBoundingClientRect();
            return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1;
          })'''),(w,h)
        shot('pack' if w==844 else 'pack-'+str(w))
    for i in range(18):
        page.locator('#list button').nth(i).tap()
        name=page.locator('#name').text_content()
        assert page.locator('#download').get_attribute('href')==name
        assert (gallery.parent/name).stat().st_size>0
        assert page.evaluate("viewer.getContext('webgl').getError()===0")
        drag('#viewer',.15)
    print('All standalone previews OK',flush=True)
    page.goto(url)
    page.tap('#quality')
    page.tap('#quality')
    page.tap('#roam')
    page.wait_for_function('GTA.mobileStats().car')
    page.tap('#menuBtn')
    shot('menu')
    garage_button = page.query_selector('#mGarage')
    page.tap('#mGarage')
    page.wait_for_selector('#gCanvas:visible')
    page.tap('#gTruck')
    page.locator('#gPaint button').nth(1).tap()
    shot('locked')
    before=page.locator('#gCanvas').screenshot()
    drag('#gCanvas',.527)
    after=page.locator('#gCanvas').screenshot()
    assert after!=before
    shot('spare')
    assert page.evaluate("GTABackState()")=='garage'
    for _ in range(12):
        assert page.evaluate("GTABack()")
        assert garage_button.is_visible()
        assert page.evaluate("localStorage.getItem('belalCity.paint')")== '0'
        page.tap('#mGarage')
        page.wait_for_selector('#gCanvas:visible')
    page.tap('#gTruck')
    page.tap('#gApply')
    page.wait_for_selector('#route0')
    page.tap('#leaveRace')
    assert page.evaluate("GTA.carList().find(c=>c.kind==='player').v")== 'sport'
    page.tap('#menuBtn')
    page.tap('#mGarage')
    page.locator('#gPaint button').nth(2).tap()
    shot('coupe')
    page.set_viewport_size({'width':568,'height':320})
    page.wait_for_selector('#gApply:visible')
    shot('small')
    page.tap('#gApply')
    assert page.evaluate("localStorage.getItem('belalCity.paint')")== '2'
    assert not page.is_visible('#showroom')
    print('Rotation, back, locked preview, race link and saved paint OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,service_workers='block')
    page=ctx.new_page()
    client=ctx.new_cdp_session(page)
    errors=[]
    def error(e):
        if len(errors)<4:print('ERROR',e,flush=True)
        errors.append(str(e))
    page.on('pageerror',error)
    page.on('console',lambda m:error(m.text[:290]) if m.type=='error' else
        print(m.text[:100]) if 'preview unavailable' in m.text else None)
    page.set_default_timeout(98000)
    try:
        run()
        assert not errors,errors[:4]
    except Exception:
        print(errors[:4],flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
