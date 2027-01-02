"""Check the release, the offline cache manifest and the packaged Android assets."""
from hashlib import sha256
from pathlib import Path
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

root = Path(__file__).resolve().parents[1]
web = root / 'game'
release = root / 'releases'
expected = {row.split()[1]: row.split()[0] for row in (release / 'SHA256SUMS').read_text().splitlines()}
standalone = 'BelalGame-v117-marina.apk'
update = 'BelalGame-v117-marina-update.apk'
city = 'BelalGame-v117-marina-city.apk'
assert set(expected) in ({standalone}, {standalone, update}, {standalone, city})
apks = [Path(arg) for arg in sys.argv[1:]] or [release / name for name in expected]
manifest = ET.parse(root / 'android' / 'AndroidManifest.xml').getroot()
android = '{http://schemas.android.com/apk/res/android}'
assert manifest.attrib['package'] == 'com.belal.game.mobile.v112'
assert manifest.attrib[android + 'versionCode'] == '117'
assert manifest.attrib[android + 'versionName'] == 'v117-marina'
assert manifest.find('application/activity').attrib[android + 'name'] == 'com.belal.game.MainActivity'

files = {p.relative_to(web).as_posix(): p for p in sorted(web.rglob('*')) if p.is_file()}
index = files['index.html'].read_text(encoding='utf-8')
assert 'id="startVer">v117-marina<' in index and "APPVER='v117-marina'" in index
audio = set(re.findall(r"""['"](audio/[\w.-]+\.mp3)['"]""", index))
assert audio == {s for s in files if s.endswith('.mp3')}
assert len(audio) == 288
assert not any(path.stat().st_size == 0 for path in files.values())

cache = files['files.js'].read_text(encoding='utf-8')
entries = json.loads(cache.split('const FILES=', 1)[1].strip().rstrip(';'))
assert set(entries) == {'./' + s for s in files if s not in ('files.js', 'sw.js')}
assert len(entries) == len(set(entries))
digest = sha256()
for key, path in files.items():
    if key != 'files.js':
        digest.update(key.encode())
        digest.update(path.read_bytes())
assert f"const BUILD_ID='{digest.hexdigest()[:16]}'" in cache, 'Run python tools/offline.py before building'
for apk in apks:
    name = apk.name
    assert name in expected and sha256(apk.read_bytes()).hexdigest() == expected[name], name
    with zipfile.ZipFile(apk) as package:
        assert package.testzip() is None
        if name == standalone:
            assert 'res/drawable/ic_marina.xml' in package.namelist()
        assert len(package.namelist()) == len(set(package.namelist()))
        assert {k for k in package.namelist() if k.startswith('assets/')} == {
            'assets/www/' + k for k in files}
        for key, path in files.items():
            assert package.read('assets/www/' + key) == path.read_bytes(), key
        assert package.read('classes.dex') == (root / 'android/classes.dex').read_bytes()
        assert not any(key.endswith(('.p12', '.jks', '.keystore')) for key in package.namelist())

    print(f'{name}: {len(files)} web files, {len(audio)} unique audio clips, DEX, offline list and SHA-256 OK')
