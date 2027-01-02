"""Verify the distributable ZIPs in isolation, including their build scripts."""
from hashlib import sha256
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parents[1]
archives = root / 'releases/downloads'
source = Path(sys.argv[1]) if len(sys.argv) > 1 else archives
expected = {row.split()[1]: row.split()[0] for row in
            (archives / 'SHA256SUMS').read_text().splitlines()}
web = 'BelalGame-v117-marina-web.zip'
models = 'Corniche-Models-v117-marina.zip'
assert set(expected) == {web, models}
catalog = Path('assets/models/corniche')
entries = json.loads((root / catalog / 'models.json').read_text())
assert len(entries) == 18
mesh_files = {catalog / (entry['name'] + '.glb') for entry in entries}

def members(folder):
    return {file.relative_to(root) for file in (root / folder).rglob('*') if file.is_file()}

for name in (web, models):
    path = source / name
    assert sha256(path.read_bytes()).hexdigest() == expected[name], name
    required = {Path('LICENSE')}
    if name == web:
        required.update(members('game'), members('src'), [Path('CREDITS.md'), Path('tools/build-game.mjs'),
                        Path('tools/offline.py'), Path('releases/README.md')])
        commands = [['node', 'tools/build-game.mjs'], [sys.executable, 'tools/offline.py']]
    else:
        required.update(mesh_files, [catalog / file for file in ['models.json', 'README.md', 'index.html']],
                        [Path('game') / script for script in ['mesh.js', 'models.js', 'fleet.js', 'garage.js']],
                        [Path('tools/export-models.mjs')])
        commands = [['node', 'tools/export-models.mjs']]
    with tempfile.TemporaryDirectory(prefix='بلال web ') as folder, zipfile.ZipFile(path) as package:
        items = package.namelist()
        assert package.testzip() is None and len(items) == len(set(items))
        assert set(items) == {p.as_posix() for p in required}, name
        # Compare every byte with the checkout before executing either builder.
        for p in required:
            assert package.read(p.as_posix()) == (root / p).read_bytes(), p
        package.extractall(folder)
        for command in commands:
            subprocess.run(command, cwd=folder, check=True, stdout=subprocess.DEVNULL)
        for p in required:
            assert (Path(folder) / p).read_bytes() == (root / p).read_bytes(), p
        print(name, len(required), 'files, checksum, sources and standalone build OK')
