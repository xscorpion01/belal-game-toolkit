'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const {field} = require('../game/terrain.js');

// Use the live seed and bounds, not a fixture that can drift from the map.
const source = readFileSync(resolve(__dirname,'../game/index.html'),'utf8');
const start = source.indexOf('var DESERT={');
const end = source.indexOf('var duneField=', start);
assert.ok(start >= 0 && end > start);
const {road,dunes} = runInNewContext(source.slice(start,end)+'\n({road:DESERT,dunes:DUNES})');
const surface = field(dunes);

function reference(x,z) {
  let best = 0;
  for (const d of dunes) {
    const dx=x-d.x, dz=z-d.z;
    const q=(dx*dx+dz*dz)/(d.r*d.r);
    if(q<1) {
      const f=1-q;
      best=Math.max(best,d.h*f*f);
    }
  }
  return best;
}

test('dune height is unchanged at edges, peaks, overlaps and negative cell boundaries',()=>{
  for(const d of dunes){
    for(const dx of [-d.r,-.125,0,.001,d.r]) {
      assert.equal(surface.height(d.x+dx,d.z),reference(d.x+dx,d.z));
    }
  }
  for(let x=-1120;x<=576;x+=32) for(let z=-992;z<=-320;z+=32){
    assert.equal(surface.height(x,z),reference(x,z));
    assert.equal(surface.height(x-.001,z-.001),reference(x-.001,z-.001));
  }
  const mixed=field([{x:0,z:0,r:7,h:4},{x:0,z:0,r:5,h:9}]);
  assert.equal(mixed.height(0,0),9);
  assert.equal(mixed.height(7,0),0);
  assert.equal(field([]).height(12,5),0);
});

test('all original desert quads have the same corners and draw order', t=>{
  const after=[];
  let previous=0;
  for(const done of surface.patchSteps(road.z,road.half+5,(...args)=>after.push(args))) {
    assert.ok(done>previous && done<1);
    previous=done;
  }
  assert.ok(previous>.8);
  let current=0;
  for(let index=0;index<dunes.length;index++) {
    const d=dunes[index];
    for(let x=d.x-d.r;x<d.x+d.r;x+=7) for(let z=d.z-d.r;z<d.z+d.r;z+=7) {
      const heights=[reference(x,z),reference(x+7,z),reference(x,z+7),reference(x+7,z+7)];
      if(heights.every(value=>value<.06)||Math.abs(z+3.5-road.z)<road.half+5)continue;
      assert.deepEqual(after[current++],[index,x,z,7,...heights]);
    }
  }
  assert.equal(after.length,current);
  assert.ok(current>10000);
  t.diagnostic(dunes.length+' dunes, '+current+' identical quads');
});
