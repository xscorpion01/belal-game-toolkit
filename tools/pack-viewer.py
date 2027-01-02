"""Build a portable, offline GLB picker with the in-game renderer and a fallback.

Run python3 tools/pack-viewer.py after building the game. Use --renders with
Chromium and Playwright to refresh the 2D previews if the models change.
"""
import argparse
import base64
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import shutil
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
viewer = root / 'tools/viewer'
catalog = root / 'assets/models/corniche'
game = root / 'game'
scripts = ['mesh.js', 'models.js', 'fleet.js', 'garage.js']
destination = root / 'releases/downloads/Corniche-3D-v117-marina.html'


def render_previews(items):
    """Render the default pose of each in-game mesh on a transparent canvas."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
            args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
        try:
            page = browser.new_page(viewport={'width': 600, 'height': 400})
            page.set_content('<style>*{margin:0}</style><canvas width="600" height="400"></canvas>')
            for script in scripts:
                page.add_script_tag(path=game/script)
            page.evaluate("""() => {
              window.canvas=document.querySelector('canvas');
              window.preview=BelalGarage.create(canvas);
            }""")
            size = 0
            for item in items:
                name = item['name']
                count, uri = page.evaluate("""id => {
                    const count=preview.show(id,id==='barq'?1:0);
                    return [count,canvas.toDataURL('image/webp',.94)];
                }""", name)
                assert count == item['tris'], name
                assert uri.startswith('data:image/webp;base64,')
                data = base64.b64decode(uri.split(',')[1], validate=True)
                (viewer/'previews'/(name+'.webp')).write_bytes(data)
                size += len(data)
            print(f'{len(items)} transparent renders · {size} bytes')
        finally:
            browser.close()


def encode(data):
    return base64.b64encode(data).decode('ascii')


def build(renders):
    items = json.loads((catalog/'models.json').read_text(encoding='utf8'))
    assert len({item['name'] for item in items}) == len(items) == 18
    assert all(re.fullmatch('[a-z]+', x['name']) for x in items)
    if renders:
        render_previews(items)
    for item in items:
        name = item['name']
        data = (catalog/(name+'.glb')).read_bytes()
        assert len(data) == item['bytes'] and data[:4] == b'glTF'
        item['glb'] = encode(data)
        thumb = (viewer/'previews'/(name+'.webp')).read_bytes()
        assert thumb[8:12] == b'WEBP'
        item['webp'] = encode(thumb)
    code = '\n'.join(f'<script>\n{(game/s).read_text(encoding="utf8")}\n</script>' for s in scripts)
    replacements = {
        'STYLES': (viewer/'style.css').read_text(encoding='utf8'),
        'FONT': encode((game/'NotoKufiArabic-Bold.ttf').read_bytes()),
        'SKY': (viewer/'harbor.svg').read_text(encoding='utf8'),
        'SCRIPTS': code,
        'VIEWER': (viewer/'viewer.js').read_text(encoding='utf8'),
        'CATALOG': json.dumps(items, separators=(',', ':')),
        'LICENSES': escape('\n\n'.join(p.read_text(encoding='utf8') for p in [root/'LICENSE', game/'OFL.txt'])),
    }
    content = (viewer/'index.html').read_text(encoding='utf8')
    for tag, value in replacements.items():
        placeholder = '@@'+tag+'@@'
        assert content.count(placeholder) == 1, tag
        content = content.replace(placeholder, value)
    assert not re.search('@@[A-Z]+@@', content)
    destination.parent.mkdir(exist_ok=True, parents=True)
    data = content.encode('utf8')
    destination.write_bytes(data)
    print(destination.name, len(data), sha256(data).hexdigest())
    # GitHub serves raw HTML as plain text. A single-file ZIP preserves the
    # .html extension on mobile and opens offline after extraction.
    bundle = destination.with_suffix('.zip')
    with ZipFile(bundle, 'w') as archive:
        info = ZipInfo(destination.name)
        info.external_attr = 0o100644 << 16
        archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    print(bundle.name, bundle.stat().st_size, sha256(bundle.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--renders', action='store_true', help='Regenerate the optional 2D fallback previews.')
    build(parser.parse_args().renders)
