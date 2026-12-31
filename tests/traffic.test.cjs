'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const {BelalMobile} = require('../game/mobile.js');

test('world layout still consumes exactly the v108 random sequence', () => {
  const source=readFileSync(resolve(__dirname,'../game/index.html'),'utf8');
  const start=source.indexOf('var WORLD_SEED='), end=source.indexOf('function rndW(',start);
  assert.ok(start>0 && end>start);
  const world=runInNewContext(source.slice(start,end)+'\n({wrnd,WORLD_SEED})',{BelalMobile});
  let seed=world.WORLD_SEED;
  const previous=()=>{
    seed=(seed+0x6D2B79F5)>>>0;
    let t=seed;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
  for (let i=0;i<150000;i++) assert.equal(world.wrnd(),previous());
});

test('32-bit carries preserve the sign bit and wrap without saturating at 2147483647', () => {
  const values=[-2147483648,-65536,-1,0,1,65535,65536,0x6D2B79F5,2147483647];
  for (const a of values) for (const b of values) {
    const word=BelalMobile.add32(a,b);
    assert.equal(word,(a+b)|0);
    assert.equal(BelalMobile.unitFloat(word),((a+b)>>>0)/4294967296);
  }
});

test('traffic still gets valid side streets when WebView keeps choosing lane 9', () => {
  for (const value of [9/13,0,.999999,NaN]) {
    const chosen = new Set();
    for (let i=0;i<84;i++) {
      let samples=0;
      const lane=BelalMobile.sideStreet(13,i,()=>{
        assert.ok(++samples<=16);
        return value;
      });
      assert.ok(Number.isInteger(lane) && lane>=0 && lane<13 && lane%3!==0);
      chosen.add(lane);
    }
    assert.equal(chosen.size,4);
  }
  const values = [0,3/13,9/13,8/13,2/13];
  assert.equal(BelalMobile.sideStreet(13,1,()=>values.shift()),8);
  assert.equal(values.length,1);
});
