#!/usr/bin/env node
/* Builds game/index.html from src/index.html and the ordered parts in src/main/.

   Usage: node tools/build-game.mjs [--check]
   --check  build into memory and fail if game/index.html differs (CI / tests) */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const template = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
/* the game script is split along its section seams; the parts are concatenated in
   filename order, which reproduces the one script the page runs. */
const partsDir = path.join(root, 'src/main');
const parts = fs.readdirSync(partsDir).filter((f) => f.endsWith('.js')).sort();
if (!parts.length) { console.error('src/main has no .js parts'); process.exit(2); }
const main = parts.map((f) => fs.readFileSync(path.join(partsDir, f), 'utf8')).join('');
const MARK = '<!--BUILD:MAIN_JS-->';

if (template.split(MARK).length !== 2) {
  console.error('src/index.html needs exactly one ' + MARK + ' marker');
  process.exit(2);
}
const out = template.split(MARK).join(main);
const partCount = parts.length;
const target = path.join(root, 'game/index.html');

if (process.argv.includes('--check')) {
  const now = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (now !== out) { console.error('game/index.html is stale: run node tools/build-game.mjs'); process.exit(1); }
  console.log('game/index.html matches src/');
} else {
  fs.writeFileSync(target, out);
  console.log('built game/index.html (' + out.length + ' chars from ' + partCount + ' parts)');
}
