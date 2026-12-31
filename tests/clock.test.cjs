'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../game/index.html'), 'utf8');
const between = (start, end) => {
  const a = source.indexOf(start), b = source.indexOf(end, a + 1);
  assert.ok(a !== -1 && b > a);
  return source.slice(a, b);
};
const clockScript = between('function dayKey(', '/* ============================ audio chime') +
  between('var lastPrayerCheck=', 'function showAdhan(') +
  '\n({currentSlot, nextPrayer, prayerTick})';

function setup() {
  const at = (h, m = 0) => new Date(2026, 10, 8, h, m);
  const times = {fajr:at(5), dhuhr:at(12), asr:at(15), maghrib:at(17), isha:at(19)};
  const log = [], chip = {};
  const context = {started:true, QP:{on:false}, STORY:{on:false}, sprint:null, LANG:'ar',
    PRAYER_ORDER:Object.keys(times), G:{adhan:{}}, SVG:{mosque:''}, $:()=>chip,
    fmtT:d=>String(d.getHours()), t:key=>context.LANG+key,
    showAdhan:key=>log.push(key), save:()=>{}, gameNow:()=>context.time, computePrayers:()=>times};
  const api = runInNewContext(clockScript, context);
  return {api, at, context, times, log, chip};
}

test('the HUD and current slot use the same game clock across dawn and midnight', () => {
  const {api, at, context, times} = setup();
  for (const [h, m, current, next] of [
    [0,0,'isha','fajr'], [4,59,'isha','fajr'], [5,0,'fajr','dhuhr'],
    [14,1,'dhuhr','asr'], [19,2,'isha','fajr']
  ]) {
    context.time = at(h,m);
    assert.equal(api.currentSlot(times), current);
    assert.equal(api.nextPrayer(times).key, next);
  }
});

test('frame time throttles the clock without changing or repeating an in-game event', () => {
  const {api, at, context, log, chip} = setup();
  context.time = at(4,59);
  api.prayerTick(0);
  assert.match(chip.innerHTML, /arfajr/);
  context.time = at(5,1);
  api.prayerTick(300);
  assert.deepEqual(log, []);
  context.QP.on = true;
  api.prayerTick(4300);
  assert.deepEqual(log, []);
  context.QP.on = false;
  for (let i=0; i<40; i++) context.G.adhan['past'+i] = 1;
  api.prayerTick(8300);
  api.prayerTick(12300);
  assert.deepEqual(log, ['fajr']);
  assert.match(chip.innerHTML, /ardhuhr/);
  context.LANG = 'en';
  api.prayerTick(16300);
  assert.match(chip.innerHTML, /endhuhr/);
  context.time = at(12,20);
  api.prayerTick(20300);
  assert.deepEqual(log, ['fajr']);
});
