#!/usr/bin/env node
/* Builds game/index.html from src/.
   Step 1 of the split: the inline game script is a real file now (src/main.js)
   instead of a 16k-line string that had to be spliced with a script. The output
   is byte-identical to what the game shipped before, so nothing on device changes.

   Usage: node tools/build-game.mjs [--check]
   --check  build into memory and fail if game/index.html differs (CI / tests) */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const template = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
const MARK = '<!--BUILD:MAIN_JS-->';

if (!template.includes(MARK)) {
  console.error('src/index.html has no ' + MARK + ' marker');
  process.exit(2);
}
const out = template.split(MARK).join(main);
const target = path.join(root, 'game/index.html');

if (process.argv.includes('--check')) {
  const now = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (now !== out) { console.error('game/index.html is stale: run node tools/build-game.mjs'); process.exit(1); }
  console.log('game/index.html matches src/');
} else {
  fs.writeFileSync(target, out);
  console.log('built game/index.html (' + out.length + ' chars)');
}
