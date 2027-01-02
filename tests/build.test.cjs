// The page is generated: game/index.html must match src/.
const { test } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

test('game/index.html is built from src/', () => {
  const root = path.resolve(__dirname, '..');
  const out = execFileSync(process.execPath, [path.join(root, 'tools/build-game.mjs'), '--check'], { encoding: 'utf8' });
  assert.match(out, /matches/);
});

test('the builder refuses a script after the closing part', (t) => {
  const fs = require('node:fs');
  const { tmpdir } = require('node:os');
  const { spawnSync } = require('node:child_process');
  const root = fs.mkdtempSync(path.join(tmpdir(), 'belal-build-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const tool = path.join(root, 'tools/build-game.mjs');
  const parts = path.join(root, 'src/main');
  fs.mkdirSync(parts, { recursive: true });
  fs.mkdirSync(path.dirname(tool));
  fs.copyFileSync(path.join(__dirname, '../tools/build-game.mjs'), tool);
  fs.writeFileSync(path.join(root, 'src/index.html'), '<!--BUILD:MAIN_JS-->');
  fs.writeFileSync(path.join(parts, '099-end.js'), '})();');
  fs.writeFileSync(path.join(parts, '100-late.js'), 'drawMap();');
  const result = spawnSync(process.execPath, [tool], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /099-end\.js must close/);
});
