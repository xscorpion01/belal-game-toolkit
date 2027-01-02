"""Exercise pursuit, roadblocks and mobile map from the signed offline game."""
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import mimetypes
import os
import shutil
import sys

root = Path(__file__).resolve().parents[1]
apk = Path(sys.argv[1]) if len(sys.argv)>1 else root/'releases/BelalGame-v117-marina.apk'
out = Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
errors=[]

def serve(route):
    u=urlsplit(route.request.url)
    file='assets/www'+u.path
    if u.hostname!='game.local' or file not in archive.namelist():
        errors.append(route.request.url)
        route.abort()
        return
    route.fulfill(content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream',
                  body=archive.read(file))

def shot(name):
    page.screenshot(path=out/(name+'.png'))

with ZipFile(apk) as archive, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':768,'height':380},is_mobile=True,has_touch=True)
    ctx.route('**/*',serve)
    page=ctx.new_page()
    page.set_default_timeout(80000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        page.goto('https://game.local/index.html')
        page.tap('#roam')
        page.wait_for_function('GTA.mobileStats().car')
        # The same block can be requested repeatedly with no leaked cars.
        page.evaluate("""()=>{
          GTA.placeCar(0,0,0,0);
          const n=GTA.carList().length;
          for(let i=0;i<50;i++){
            GTA.wantedSet(5);
            const a=GTA.roadblockSpawn(),b=GTA.roadblockSpawn();
            if(!a||a.cars!==2||b.z!==a.z||GTA.carList().length!==n+2)throw Error('duplicate block');
            GTA.wantedSet(0);
            if(GTA.roadblock()||GTA.carList().length!==n||GTA.policeState().police.length)throw Error('leftover car');
          }
          GTA.wantedSet(5);
        }""")
        page.wait_for_function('GTA.roadblock()&&GTA.policeState().heli')
        block=page.evaluate('GTA.roadblock()')
        print('Block',block,flush=True)
        assert block['cars']==2 and block['cops']==0
        assert page.locator('#stars b.on').count()==3
        page.evaluate("()=>{const b=GTA.roadblock();GTA.placeCar(b.x,b.z-34,0,0)}")
        page.wait_for_function('GTA.roadblock()&&GTA.roadblock().cops>=2')
        shot('barrier')
        # Wait for all reinforcements before breaking contact. No unit
        # should materialize at the far end of the coastal road.
        page.evaluate('GTA.placeCar(452,288,Math.PI,0)')
        page.wait_for_function('!GTA.roadblock()&&GTA.policeState().police.length===3')
        page.evaluate('GTA.placeCar(452,-202,Math.PI,0)')
        page.wait_for_selector('#stars.searching span:visible')
        state=page.evaluate('GTA.policeState()')
        assert not page.evaluate('GTA.roadblock()')
        assert state['searching'] and 0<state['seconds']<=20
        print('Search state',state,flush=True)
        for width,height in [(768,380),(568,320)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.wait_for_function("""()=>{
              const el=document.querySelector('#stars'),m=el.parentElement;
              const a=el.getBoundingClientRect(),b=m.getBoundingClientRect();
              return a.width>0 && a.left>=b.left && a.right<=b.right &&
                el.scrollWidth<=el.clientWidth && a.top>b.y+.6*b.height;
            }""")
            shot('search-'+str(width))
        page.tap('#mapWrap')
        page.wait_for_selector('#bm:visible')
        assert page.evaluate('GTABack()')
        page.wait_for_selector('#bm',state='hidden')
        page.evaluate('GTA.wantedSet(0)')
        assert page.is_hidden('#stars')
        assert page.evaluate('!GTA.policeState().heli && !GTA.policeState().cops.length')
        print('50 cleanups, duplicate protection, officers, search timer, minimap and dismiss OK',flush=True)
        # Park the coupe within the arrest radius, keeping the officer just
        # outside its side. The game drives the countdown, release and fine.
        assert page.evaluate('GTA.misNow().on')
        funds=page.evaluate('GTA.state().money')
        page.evaluate("""()=>{
          GTA.placeCar(0,0,0,0);
          GTA.wantedSet(5);
          const block=GTA.roadblockSpawn();
          GTA.placeCar(block.x,block.z-28,0,0);
        }""")
        page.wait_for_function('GTA.policeState().cops.length>=2')
        page.evaluate("""()=>{
          const q=GTA.policeState().cops[0];
          GTA.placeCar(q.x-2.25,q.z,0,0);
        }""")
        page.wait_for_selector('#bustBar.show')
        page.wait_for_selector('body.busted')
        assert not page.evaluate('GTA.misNow().on')
        stars=page.evaluate('GTA.policeState().stars')
        assert stars>0
        shot('busted')
        page.wait_for_function("!document.body.classList.contains('busted')&&!GTA.policeState().stars")
        assert not page.evaluate('GTA.pos().car || GTA.policeState().cops.length')
        assert page.evaluate('GTA.state().money')==max(0,funds-100-150*stars)
        assert not errors,errors
        print('Arrest cancels the job, applies one fine and returns the driver on foot',flush=True)
    except Exception:
        print(errors,page.evaluate('GTA.policeState()'),flush=True)
        shot('roadblock-failure')
        raise
    finally:
        browser.close()
