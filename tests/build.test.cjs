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
