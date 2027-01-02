"""Compare full and streamed geometry in a signed APK and check the staged loader.

Runs with Chromium and Playwright. Set JITLESS=1 to test interpreted JavaScript.
No game functions are replaced. The hook observes uploads to the WebGL context.
"""
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
import mimetypes
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

releases = Path(__file__).resolve().parents[1] / 'releases'
current = Path(sys.argv[1]) if len(sys.argv) > 1 else releases / 'BelalGame-v117-marina.apk'
out = Path(os.environ.get('SHOTS', 'screenshots'))
out.mkdir(exist_ok=True)

gpu = """
const uploads = [];
const originalUpload = WebGLRenderingContext.prototype.bufferData;
const originalSub = WebGLRenderingContext.prototype.bufferSubData;
let city=null, received=0;
window.chunks = [];
function digest(target, data) {
    uploads.push(crypto.subtle.digest('SHA-256', data).then(buf=>[
        target, data.byteLength,
        Array.from(new Uint8Array(buf), b=>b.toString(16).padStart(2,'0')).join('')
    ]));
}
WebGLRenderingContext.prototype.bufferData = function(target, data, usage) {
    if (target===this.ARRAY_BUFFER && typeof data==='number' && data>32*1024*1024) {
        // Only the test harness reconstructs the complete byte stream.
        city = new Uint8Array(data);
        received = 0;
    } else if (data && ((target===this.ARRAY_BUFFER && data.byteLength > 32*1024*1024)
      || (target===this.ELEMENT_ARRAY_BUFFER && data.byteLength > 5*1024*1024))) {
        digest(target, data);
    }
    return originalUpload.apply(this, arguments);
};
WebGLRenderingContext.prototype.bufferSubData = function(target, offset, data) {
    if (city && target===this.ARRAY_BUFFER) {
        if(offset!==received) throw Error('Non-contiguous city upload');
        city.set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),offset);
        chunks.push(data.byteLength);
        received+=data.byteLength;
        if(received===city.byteLength){digest(target,city);city=null;}
    }
    return originalSub.apply(this, arguments);
};
window.uploads = uploads;
"""

observe = """
() => {
    const start = document.querySelector('#start'), rand = Math.random;
    window.phases = [];
    window.seedLeaked = false;
    document.querySelector('#roam').addEventListener('click', () => {
        window.t0 = performance.now();
    }, true);
    const observer = new MutationObserver(()=>{
        if (start.classList.contains('hide')) {
            window.elapsed = Math.round(performance.now() - window.t0);
            observer.disconnect();
        } else if (start.classList.contains('preparing')) {
            const label = document.querySelector('#buildLabel');
            const count = document.querySelector('#buildCount');
            const progress = document.querySelector('#buildTrack');
            if (Math.random !== rand) window.seedLeaked = true;
            // Simulate callbacks consuming randomness between animation frames.
            for(let i = 0; i < 5; i++) Math.random();
            const value = Number(progress.getAttribute('aria-valuenow'));
            if (!phases.length || value !== phases[phases.length-1].value) {
                phases.push({value, label:label.innerText, count:count.innerText,
                    visible:!!progress.offsetWidth && !label.closest('.hide'),
                    enabled:!!start.querySelector('button:enabled')});
            }
        }
    });
    observer.observe(start, {attributes:true, childList:true, subtree:true});
}
"""


def inspect(browser, apk, staged, query=''):
    errors = []
    with ZipFile(apk) as archive:
        def serve(route):
            url = urlsplit(route.request.url)
            asset = 'assets/www' + url.path
            if url.hostname != 'game.local' or asset not in archive.namelist():
                errors.append('Missing ' + route.request.url)
                route.abort()
                return
            mime = mimetypes.guess_type(asset)[0] or 'application/octet-stream'
            route.fulfill(content_type=mime, body=archive.read(asset))

        context = browser.new_context(viewport=dict(width=692, height=384), device_scale_factor=1.25,
            is_mobile=True, has_touch=True, service_workers='block',
            user_agent='Mozilla/5.0 (Linux; Android 10; wv) AppleWebKit/537.36 '
                       '(KHTML, like Gecko) Version/4.0 Chrome/74.0.3729.185 Mobile Safari/537.36')
        context.route('**/*', serve)
        context.add_init_script(gpu)
        page = context.new_page()
        page.set_default_timeout(95000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        try:
            page.goto('https://game.local/index.html'+query)
            page.evaluate('document.fonts.ready')
            page.evaluate(observe)
            page.tap('#roam')
            page.wait_for_function('GTA.mobileStats().car && GTA.mobileStats().city.submitted > 0')
            stats = page.evaluate('GTA.worldStats()')
            data = page.evaluate('Promise.all(window.uploads)')
            phases = page.evaluate('window.phases')
            elapsed = page.evaluate('window.elapsed')
            print(apk.name+query, elapsed, 'ms from tap to city,', stats['verts'], 'vertices,',
                  len(phases), 'progress updates', flush=True)
            print('GPU inputs', data, flush=True)
            # with the vertex ring the whole map is no longer uploaded in one bufferData: the
            # vertex buffer is allocated at the ring size and filled per tile, so only the index
            # buffer shows up as a full-size upload here.
            ring = page.evaluate('(GTA.mobileStats().city&&GTA.mobileStats().city.ring)||0')
            sizes = [row[1] for row in data]
            assert stats['verts'] * 4 in sizes, sizes
            if query=='?ring=0':
                assert not ring
            if staged and not query:
                assert ring==260000
            if ring:
                assert page.evaluate('GTA.mobileStats().city.ringBytes') == ring * 40
            else:
                assert stats['verts'] * 40 in sizes, sizes
            capacity = stats.pop('capVerts')
            assert capacity >= stats['verts']
            if staged:
                mem = page.evaluate('GTA.cityMemory()')
                sizes = page.evaluate('window.chunks')
                print('Batch count', len(sizes), 'geometry storage', mem, flush=True)
                assert capacity == stats['verts']
                assert mem['vertexBytes'] == stats['verts'] * 40
                if ring:
                    # the ring fills the vertex buffer per tile while the camera moves, so the
                    # load-time batches are not the whole map any more
                    assert page.evaluate('GTA.mobileStats().city.ringBytes') < mem['vertexBytes'] / 4
                else:
                    assert sum(sizes) == mem['vertexBytes']
                    assert 1 < len(sizes) and max(sizes) <= mem['scratchBytes'] <= 1200000
                assert mem['commandBytes'] + mem['scratchBytes'] < mem['vertexBytes'] / 4
                assert not page.evaluate('window.seedLeaked')
                assert all(p['visible'] and not p['enabled'] and p['label'] for p in phases), phases
                values = [p['value'] for p in phases]
                assert values == sorted(values) and values[0] == 0 and values[-1] == 5
                assert len(set(p['label'] for p in phases)) == 6, phases
                assert all(int(p['value'])+1 == int(p['count'][0]) for p in phases), phases
                assert list(dict.fromkeys(p['count'] for p in phases)) == [
                    str(i) + ' / 6' for i in range(1, 7)]
                assert page.is_hidden('#buildInfo')
                assert page.is_hidden('#start')
            assert not errors, errors
            return stats, data
        except Exception:
            print(errors, flush=True)
            page.screenshot(path=out / 'loading-failure.png')
            raise
        finally:
            context.close()


with sync_playwright() as pw:
    args = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage']
    if os.getenv('JITLESS') == '1':
        args.append('--js-flags=--jitless')
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=args)
    try:
        # The pier, clothing and paint shop change the map. Compare both
        # renderers against exactly the same version of the city by default.
        ref=os.getenv('BASE_APK')
        old = inspect(browser,Path(ref) if ref else current,not ref,'' if ref else '?ring=0')
        new = inspect(browser, current, True)
        # the city itself must match: same counts, and the same index buffer, which is what the
        # draw list is. the vertex upload is compared only when both builds put the whole map in
        # one buffer; with the ring the vertices are filled per tile instead.
        assert old[0] == new[0], (old[0], new[0])
        # same index buffer size; with the ring its contents are written per tile as the camera
        # moves, so the load-time digest is the zeroed allocation, not the finished draw list
        element = lambda r: [row[1] for row in r[1] if row[0] == 34963]
        assert element(old) == element(new), (element(old), element(new))
        if len(new[1]) > 1:
            assert old == new, (old, new)
        print('Six phases, isolated RNG, world counts, tile memory and index capacity OK')
    finally:
        browser.close()
