"""Compare the GPU inputs of two signed APKs and check the staged loader.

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
current = Path(sys.argv[1]) if len(sys.argv) > 1 else releases / 'BelalGame-v109.apk'
out = Path(os.environ.get('SHOTS', 'screenshots'))
out.mkdir(exist_ok=True)

gpu = """
const uploads = [];
const originalUpload = WebGLRenderingContext.prototype.bufferData;
WebGLRenderingContext.prototype.bufferData = function(target, data, usage) {
    if (data && ((target===this.ARRAY_BUFFER && data.byteLength > 32*1024*1024)
      || (target===this.ELEMENT_ARRAY_BUFFER && data.byteLength > 5*1024*1024))) {
        uploads.push(crypto.subtle.digest('SHA-256', data).then(buf=>[
            target, data.byteLength,
            Array.from(new Uint8Array(buf), b=>b.toString(16).padStart(2,'0')).join('')
        ]));
    }
    return originalUpload.apply(this, arguments);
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


def inspect(browser, apk, staged):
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
            page.goto('https://game.local/index.html')
            page.evaluate('document.fonts.ready')
            page.evaluate(observe)
            page.tap('#roam')
            page.wait_for_function('GTA.mobileStats().car && GTA.mobileStats().city.submitted > 0')
            stats = page.evaluate('GTA.worldStats()')
            data = page.evaluate('Promise.all(window.uploads)')
            phases = page.evaluate('window.phases')
            elapsed = page.evaluate('window.elapsed')
            print(apk.name, elapsed, 'ms from tap to city,', stats['verts'], 'vertices,',
                  len(phases), 'progress updates', flush=True)
            print('GPU inputs', data, flush=True)
            assert len(data) == 2
            assert [row[1] for row in data] == [stats['verts'] * 40, stats['verts'] * 4]
            if staged:
                assert not page.evaluate('window.seedLeaked')
                assert all(p['visible'] and not p['enabled'] and p['label'] for p in phases), phases
                values = [p['value'] for p in phases]
                assert values == sorted(values) and values[0] == 0 and values[-1] == 5
                assert len(set(p['label'] for p in phases)) == 6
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
        old = inspect(browser, releases / 'BelalGame-v108.apk', False)
        new = inspect(browser, current, True)
        assert old == new, (old, new)
        print('Six phases, isolated RNG, identical world counts, geometry and draw indices OK')
    finally:
        browser.close()
