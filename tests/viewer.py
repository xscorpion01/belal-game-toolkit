"""Exercise the single-file Corniche viewer with networking disabled.

Run python3 tools/pack-viewer.py first. Pass an optional exported HTML file
to test the exact copy delivered to players.
"""
import os
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = Path(sys.argv[1]) if len(sys.argv)>1 else root/'releases/downloads/Corniche-3D-v117-marina.html'
catalog = root/'assets/models/corniche'
shots = Path(os.environ.get('SHOTS', 'screenshots/viewer'))
shots.mkdir(parents=True, exist_ok=True)
source = html.read_text(encoding='utf8')
devices = [(320,568),(360,720),(390,844),(568,320),(640,360),(667,375),
           (844,390),(960,540),(768,1024),(1024,768),(1280,820)]


def start(browser, fallback=False):
    context = browser.new_context(viewport={'width':390,'height':844}, has_touch=True,
                                  is_mobile=True, offline=True, accept_downloads=True)
    page = context.new_page()
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda event: errors.append(str(event)[:250]))
    page.on('console', lambda msg: errors.append(msg.text[:250]) if msg.type=='error' else None)
    page.on('request', lambda req: errors.append(req.url[:80]) if not req.url.startswith('data:') else None)
    if fallback:
        page.evaluate("""() => {
          const get=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(name,...args){
            return name==='webgl'?null:get.call(this,name,...args);
          };
        }""")
    # No localhost server, origin, or sibling files. The full HTML supplies every resource.
    page.set_content(source)
    page.evaluate('document.fonts.ready')
    assert not page.evaluate('navigator.onLine')
    assert not errors,errors
    assert page.is_visible('#notice')==fallback
    return page, errors


def shelf(page):
    issues = []
    for w,h in devices:
        page.set_viewport_size({'width':w,'height':h})
        for group in range(3):
            page.locator('nav button').nth(group).click()
            page.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
            problems=page.evaluate("""() => {
              const errors=[];
              if(document.body.scrollWidth>innerWidth+1 || document.body.scrollHeight>innerHeight+1) errors.push('body');
              for (const e of document.querySelectorAll('button:not(dialog button),a')){
                if(!e.getClientRects().length)continue;
                const b=e.getBoundingClientRect();
                if(b.x<-1 || b.y<-1 || b.right>innerWidth+1 || b.bottom>innerHeight+1
                   || b.width<42 || b.height<42 || e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1
                   || !e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))) {
                  errors.push([e.id||e.textContent,Math.round(b.width),Math.round(b.height),e.scrollWidth,e.scrollHeight]);
                }
              }
              return errors;
            }""")
            if problems:
                issues.append([w,h,group,problems])
            if (w,group) in [(390,0),(320,1),(568,2),(1280,0)]:
                page.screenshot(path=shots/('viewer-'+str(w)+'.png'))
    assert not issues,issues[:8]
    print(len(devices),'viewports, three shelves, labels and touch targets OK',flush=True)


def download(page):
    filename=page.get_attribute('#download','download')
    assert (catalog/filename).is_file()
    with page.expect_download() as event:
        page.tap('#download')
    asset=event.value
    assert not asset.failure(),filename
    assert asset.suggested_filename==filename
    assert asset.path().read_bytes()==(catalog/filename).read_bytes(),filename
    asset.delete()
    return filename


def assets(page):
    seen=set()
    for group in range(3):
        page.locator('nav button').nth(group).tap()
        assert page.locator('#rack button').count()==6
        for index in range(6):
            b=page.locator('#rack button').nth(index)
            b.tap()
            assert b.get_attribute('aria-pressed')=='true'
            assert b.get_attribute('aria-label')==page.inner_text('#title')
            assert page.locator('#rack [aria-pressed=true]').count()==1
            assert page.evaluate('document.getElementById("object").getContext("webgl").getError()===0')
            name=download(page)
            assert name==b.get_attribute('data-model')+'.glb'
            seen.add(name)
        print('Offline downloads verified',len(seen),flush=True)
    assert {p.name for p in catalog.glob('*.glb')}==seen
    page.tap('#next')
    assert page.get_attribute('#download','download')=='rescue.glb'
    page.tap('#prev')
    assert page.get_attribute('#download','download')=='balloon.glb'


def controls(page):
    page.tap('#next')
    page.tap('#more')
    assert page.locator('#object').evaluate("e=>e.style.transform==='scale(1.25)'")
    page.tap('#less')
    assert page.locator('#object').evaluate("e=>e.style.transform==='scale(1)'")
    page.tap('#rotate')
    assert page.get_attribute('#rotate','aria-pressed')=='true'
    element=page.locator('#object')
    rect=element.bounding_box()
    x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+60,y-15,steps=3)
    page.mouse.up()
    assert page.get_attribute('#rotate','aria-pressed')=='false'
    # Two simultaneous finger contacts zoom the active object.
    session=page.context.new_cdp_session(page)
    for kind,offset in [('touchStart',24),('touchMove',42),('touchEnd',0)]:
        points=[dict(x=x+v,y=y,id=i+1) for i,v in enumerate([-offset,offset])] if offset else []
        session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
    session.detach()
    assert element.evaluate("e=>parseFloat(e.style.transform.slice(6))>1.45")
    page.tap('#center')
    assert element.evaluate("e=>e.style.transform==='scale(1)'")
    page.tap('#info')
    assert page.is_visible('dialog') and page.inner_text('#file')=='rescue.glb'
    assert len(page.locator('dd').all())==5 and '2604' in page.locator('#data').inner_text()
    page.tap('summary')
    assert 'MIT License' in page.locator('pre').text_content()
    page.keyboard.press('Escape')
    assert not page.is_visible('dialog')
    print('Rotation, touch zoom, reset, details and licensing OK',flush=True)
    supported=element.evaluate("""e=>{
      window.loss=e.getContext('webgl').getExtension('WEBGL_lose_context');
      if(loss)loss.loseContext();
      return !!loss;
    }""")
    if supported:
        page.wait_for_selector('#notice:visible')
        page.tap('#next')
        assert download(page)=='jetski.glb'
        page.evaluate('loss.restoreContext()')
        page.wait_for_selector('#object:visible')
        assert page.get_attribute('#download','download')=='jetski.glb'
        print('GPU context loss, download and restore OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    try:
        p,errors=start(browser)
        try:
            assets(p)
            controls(p)
            shelf(p)
            assert not errors,errors[:5]
        except Exception:
            print(errors[:3],flush=True)
            p.screenshot(path=shots/'failure.png')
            raise
        p.context.close()
        p,errors=start(browser,True)
        p.tap('button[data-model="cargo"]')
        assert p.is_visible('#photo') and not p.is_visible('#rotate')
        assert download(p)=='cargo.glb'
        p.screenshot(path=shots/'fallback.png')
        assert not errors,errors[:5]
        print('Static fallback, all GLBs and standalone viewer OK')
    finally:
        browser.close()
