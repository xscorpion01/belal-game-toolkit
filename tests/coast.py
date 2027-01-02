"""Touch the signed app's rally screens, loading its files directly from the APK.
Only the tick observer below advances the physics clock between interactions.
It cannot award a car, change the wallet or edit the replay it races.
"""
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
import mimetypes
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
apk = Path(sys.argv[1]) if len(sys.argv)>1 else root/'releases/BelalGame-v117-marina.apk'
out = Path(os.environ.get('SHOTS','screenshots'))
out.mkdir(exist_ok=True)
base = 'https://game.local/index.html'
errors = []
hook = b"""
const advance=BelalRally.tick;
BelalRally.tick=(r,dt,input)=>{
    window.current=r;
    advance(r,dt,input);
};
window.progressTo=m=>{
    const r=window.current;
    if(!r)throw Error('Race not active');
    for(let i=0;i<1800&&!r.done&&r.player.s<m;i++){
        const p=r.player,pad=r.path.pads[r.pad];
        const next=pad&&pad.s-p.s<82?pad.lane:0;
        advance(r,.06,{gas:1,steer:(next-p.lane)*.3,nitro:p.s%260<96});
    }
    return [r.time,r.player.s,r.hits,r.rank];
};
"""

def serve(route):
    url=urlsplit(route.request.url)
    name='assets/www'+url.path
    if url.hostname!='game.local' or name not in pack.namelist():
        errors.append('Missing '+name)
        return route.abort()
    body=pack.read(name)
    if name.endswith('/rally.js'):
        body+=hook
    route.fulfill(content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream',body=body)


def shot(name):
    page.screenshot(path=out/(name+'.png'))


def value(key):
    return page.evaluate("k=>JSON.parse(localStorage.getItem('belalCity.'+k))",key)


def sizes():
    for w,h in [(568,320),(640,360),(740,360),(812,375),(960,480),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
        check = page.evaluate("""()=>{
          const btns=[...document.querySelectorAll('.racePicker button')];
          return btns.filter(b=>{
             const r=b.getBoundingClientRect();
             return r.width<43.8||r.height<43.8||r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
             !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
          }).map(b=>[b.id,b.getBoundingClientRect().toJSON()]);
        }""")
        assert not check,(w,h,check)
        if w in (568,960,390):
            shot('picker-'+str(w))
    page.set_viewport_size(dict(width=896,height=414))


def finish(track):
    result=page.evaluate('progressTo(2600)')
    page.wait_for_selector('#changeRace')
    print(track,result,flush=True)
    assert page.evaluate('current.done && current.claimed')
    assert page.evaluate("document.getElementById('gl').getContext('webgl').getError()===0")
    return result


def test():
    page.goto(base)
    page.wait_for_function('!!window.GTA')
    page.evaluate('document.fonts.ready')
    # A pre-v110 player has unlocked Barq and finished both existing courses.
    old={'gift':1,'v':7,'money':8371,'items':{'water':2},'house':'home04','barq':True,
        'rally':[{'rank':3,'best':52.336},{'rank':1,'best':40.28}]}
    page.evaluate("s=>localStorage.setItem('belalCity.free.v1',JSON.stringify(s))",old)
    page.tap('#rallyBtn')
    assert page.locator('#pickCar').text_content().find('4')>=0
    sizes()
    page.tap('#pickCar')
    page.tap('#gGT')
    assert '2 / 3' in page.locator('#gHint').inner_text()
    shot('locked-mawg')
    page.tap('#gApply')
    assert value('free.v1')==old
    assert page.is_visible('#route2')
    page.tap('#route2')
    page.wait_for_function("window.current && current.path.id===2")
    assert page.evaluate("current.player.vehicle==='barq' && current.cars.length===4")
    assert page.evaluate('GTA.worldStats().capVerts===0')
    shot('coast-start')
    page.tap('#rCamera')
    page.wait_for_function('current.camera===1')
    page.evaluate('progressTo(37)')
    shot('coast-hood')
    page.tap('#rCamera')
    page.wait_for_function('current.camera===2')
    page.evaluate('progressTo(211)')
    shot('coast-wide')
    page.tap('#menuBtn')
    page.tap('#repeatRace')
    page.wait_for_function('current.time===0&&current.camera===2')
    page.tap('#rCamera')
    page.wait_for_function('current.camera===0')
    page.evaluate('progressTo(74)')
    shot('marina')
    page.evaluate('progressTo(321)')
    shot('bridge')
    finish('coast')
    shot('unlock')
    paid=value('free.v1')
    assert paid['vehicle']=='mawg' and paid['barq'] is False
    assert paid['money']>old['money'] and paid['rally'][:2]==old['rally']
    assert paid['items']==old['items'] and paid['house']==old['house']
    assert 'GT' in page.locator('.unlocked').inner_text()
    page.tap('#changeRace')
    assert page.evaluate('GTA.worldStats().capVerts===0')
    assert 'GT' in page.locator('#pickCar').text_content()
    page.tap('#pickCar')
    page.locator('#gPaint button').first.tap()
    assert page.get_attribute('#gGT','aria-pressed')=='true'
    shot('mawg')
    page.tap('#gApply')
    assert value('paint')==0
    assert value('free.v1')==paid
    page.tap('#gridTrial')
    shot('trial-menu')
    page.tap('#route2')
    page.wait_for_function("current.solo&&current.player.vehicle==='mawg'")
    assert page.evaluate("current.trial.previous===null && current.cars.length===1")
    assert page.is_hidden('#rCar1') and page.is_hidden('.rankBox')
    page.evaluate('progressTo(77)')
    shot('solo-mawg')
    first=finish('first trial')
    assert page.locator('.goals .won').count()==1
    assert 'ذهبية' in page.locator('.goals .m3.won').inner_text()
    shot('medal')
    record=value('trial.v1.2')
    assert record['best']==first[0] and record['vehicle']=='mawg'
    assert value('free.v1')==paid and value('v1') is None
    page.tap('#changeRace')
    assert page.evaluate('GTA.worldStats().capVerts===0')
    page.tap('#route1')
    page.wait_for_function('current.path.id===1&&current.solo')
    assert page.evaluate('current.trial.previous===null')
    page.tap('#menuBtn')
    page.tap('#changeRace')
    assert value('trial.v1.1') is None
    page.tap('#leaveRace')
    page.wait_for_selector('#rallyBtn')
    page.tap('#btnLang2')
    page.tap('#rallyBtn')
    page.tap('#gridTrial')
    assert 'Time trial' in page.locator('#gridTrial').inner_text()
    shot('trial-english')
    page.tap('#autoGas')
    page.tap('#route2')
    page.wait_for_function('window.current && current.solo && current.time>.85')
    assert page.evaluate('current.player.s===0 && current.trial.previous.best>0 && current.trial.ghost.s>3')
    page.tap('#menuBtn')
    assert page.evaluate('current.solo && current.cars.length===1')
    frozen=page.evaluate('[current.time,current.trial.ghost.s]')
    shot('trial-pause')
    assert frozen==page.evaluate('[current.time,current.trial.ghost.s]')
    page.tap('#autoGas')
    page.tap('#resumeRace')
    page.wait_for_function('current.player.s>1 && current.trial.gap>.5')
    assert page.is_visible('#rGhost') and page.is_visible('#rDelta.behind')
    shot('ghost')
    page.evaluate('progressTo(26)')
    shot('ghost-race')
    last=finish('with ghost')
    assert last[0]>first[0] and value('trial.v1.2')==record
    assert value('free.v1')==paid
    page.tap('#changeRace')
    page.tap('#gridRace')
    page.tap('#route0')
    page.wait_for_function("!current.solo&&current.path.id===0&&current.player.vehicle==='mawg'")
    page.tap('#menuBtn')
    page.tap('#returnCity')
    page.wait_for_function('GTA.mobileStats().city && GTA.mobileStats().city.submitted>0')
    assert value('v1') is None
    assert value('free.v1')['money']==paid['money']
    shot('new-city')
    page.tap('#menuBtn')
    page.tap('#mGarage')
    assert page.get_attribute('#gGT','aria-pressed')=='true'
    page.tap('#gCoupe')
    page.tap('#gBack')
    assert value('free.v1')['vehicle']=='mawg'
    page.tap('#mResume')
    assert not errors,errors[:4]
    print('Three vehicles, cameras, course change, garage, legacy progress, medals, replay and wallet OK',flush=True)


with ZipFile(apk) as pack,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True,service_workers='block')
    page.route('**/*',serve)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:170]) if m.type=='error' else None)
    page.set_default_timeout(56000)
    try:
        test()
    except Exception:
        print(errors[:4],flush=True)
        shot('failure')
        raise
    finally:
        browser.close()
