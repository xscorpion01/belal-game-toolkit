"""Bundle the two standalone v117-marina downloads without requiring a Git checkout."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
output = root / 'releases/downloads'
output.mkdir(parents=True, exist_ok=True)
models = root / 'assets/models/corniche'
packs = {
    'BelalGame-v117-marina-web.zip': [root/'LICENSE', root/'CREDITS.md', root/'releases/README.md', root/'tools/offline.py',
                              root/'tools/build-game.mjs', *(root/'src').rglob('*'),
                              *(root/'game').rglob('*')],
    'Corniche-Models-v117-marina.zip': [root/'LICENSE', root/'game/mesh.js', root/'game/models.js', root/'game/fleet.js', root/'game/garage.js',
                                 root/'tools/export-models.mjs', *models.glob('*')],
}
checksums = []
for name, members in packs.items():
    path = output / name
    with ZipFile(path, 'w') as archive:
        for src in sorted(members):
            if not src.is_file() or src.name.startswith('.'):
                continue
            info = ZipInfo(src.relative_to(root).as_posix())
            info.external_attr = 0o100644 << 16
            archive.writestr(info, src.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    checksums.append(f'{sha256(path.read_bytes()).hexdigest()}  {name}\n')
    print(name, path.stat().st_size)
(output / 'SHA256SUMS').write_text(''.join(checksums))
