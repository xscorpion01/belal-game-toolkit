'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {BelalMobile: mobile} = require('../game/mobile.js');
const {BelalCoast: coast} = require('../game/corniche.js');

test('grid matches the original open-boundary test, including changing doors', () => {
  let seed=97;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  const boxes=Array.from({length:375},()=>{
    const x0=random()*400-200,z0=random()*400-200;
    return {x0,z0,x1:x0+random()*26,z1:z0+random()*22};
  });
  const blocked=mobile.collisionGrid(boxes);
  for(let n=0;n<3500;n++){
    const x=random()*600-300,z=random()*600-300,r=random()*2;
    boxes[n%boxes.length].dis=n%2;
    assert.equal(blocked(x,z,r),
      boxes.some(b=>!b.dis&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r));
  }
  const door={x0:-320,z0:5,x1:-319,z1:15};
  boxes.push(door);
  assert.equal(blocked(-321,10,1),false);
  assert.equal(blocked(-320,10,1),true);
  door.dis=true;
  assert.equal(blocked(-320,10,1),false);
  assert.equal(blocked(NaN,0,1),false);
});

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test('reject distant tiles and keep boxes crossing any of the six clip planes',()=>{
  const box={x0:-1,y0:-1,z0:-1,x1:1,y1:1,z1:1};
  for(const axis of ['x','y','z']){
    for(const sign of [1,-1]){
      const offset=sign*3;
      assert.equal(mobile.visible({...box,[axis+'0']:offset-1,[axis+'1']:offset+1},identity),false);
      assert.equal(mobile.visible({...box,[axis+(sign===1?'1':'0')]:offset},identity),true);
    }
  }
});

test('spatial index draws complete triangles and supports WebGL1 without 32-bit indices',()=>{
  const a=new Float32Array([
    0,0,0, 1,0,0, 0,1,0,        // visible
    220,0,0, 221,0,0, 220,1,0,  // out of range
    .3,0,0, .4,0,0, .3,.1,0,    // visible, same tile
    -99,0,0, -98,0,0, -99,1,0,  // outside camera
  ]);
  let uploaded;
  const calls=[];
  const gl={getExtension:()=>true,createBuffer:()=>({}),bindBuffer:()=>{},
    bufferData:(_,data)=>{uploaded=data;},
    bufferSubData:(_,offset,data)=>{uploaded=new Uint32Array(data.length);uploaded.set(data);},
    drawElements:(_,count,kind,offset)=>calls.push(...uploaded.slice(offset/4,offset/4+count))};
  const city=mobile.cityIndex(gl,{a,n:a.length},3);
  city.draw(identity,0,0,false);
  assert.deepEqual(calls,[0,1,2,6,7,8]);
  assert.equal(city.stats.submitted,6);
  const wide=identity.slice();wide[0]=.001;
  city.draw(wide,0,0,true);
  assert.equal(city.stats.shadow,9);
  assert.equal(city.stats.submitted,6);
  gl.getExtension=()=>null;
  gl.drawArrays=(_,first,n)=>assert.deepEqual([first,n],[0,12]);
  const fallback=mobile.cityIndex(gl,{a,n:a.length},3);
  fallback.draw(identity,0,0,false);
  assert.equal(fallback.stats.submitted,12);
  /* a scene hides its boxes by dropping their triangles from the index: the vertices never
     move, which is what keeps the static buffer streamable */
  const live=city.stats.live;
  assert.equal(city.hide([[0,3]]),1);
  assert.equal(city.stats.live,live-3);
  city.draw(identity,0,0,false);
  assert.deepEqual(calls.slice(-3),[6,7,8]);
  assert.equal(city.clearHidden(),1);
  assert.equal(city.stats.live,live);
  city.draw(identity,0,0,false);
  assert.deepEqual(calls.slice(-6),[0,1,2,6,7,8]);
});

test('Corniche counts each gate once and awards the perfect run bonus only at the finish',()=>{
  const run=coast.begin();
  assert.equal(coast.tick(run,coast.center,coast.start,.08),null);
  assert.equal(run.time,0);
  for(const [i,g] of coast.gates.entries()){
    assert.equal(coast.tick(run,g.x,g.z-1,.08),null);
    const result=coast.tick(run,g.x,g.z+1,.08);
    assert.equal(result.good,true);
    assert.equal(result.done,i===coast.gates.length-1);
    if(result.done)assert.equal(result.reward,120);
    assert.equal(coast.tick(run,g.x,g.z-1,.08),null);
    assert.equal(coast.tick(run,g.x,g.z+1,.08),null);
    assert.equal(run.hits,i+1);
  }
  assert.equal(run.penalty,0);
  assert.equal(coast.tick(run,coast.center,400,.08),null);
});

test('use the exact position where a fast vehicle crosses the gate',()=>{
  const run=coast.begin();
  const g=coast.gates[0];
  coast.tick(run,g.x-5,g.z-3,.08);
  assert.equal(coast.tick(run,g.x+5,g.z+3,.08).good,true);
  const next=coast.gates[1];
  assert.equal(coast.tick(run,next.x+8,next.z+1,.08).good,false);
  assert.equal(run.penalty,3);
});

const dir=resolve(__dirname,'../assets/models/corniche');
const entries=JSON.parse(readFileSync(resolve(dir,'models.json'),'utf8'));
for(const {name,bytes,tris} of entries){
  test(name+' is a self-contained GLB with finite vertices and unit normals',()=>{
    const data=readFileSync(resolve(dir,name+'.glb'));
    assert.equal(data.length,bytes);
    assert.equal(data.toString('ascii',0,4),'glTF');
    assert.equal(data.readUInt32LE(4),2);
    assert.equal(data.readUInt32LE(8),bytes);
    const end=20+data.readUInt32LE(12);
    const gltf=JSON.parse(data.toString('utf8',20,end));
    assert.equal(gltf.asset.version,'2.0');
    assert.equal(gltf.buffers[0].uri,undefined);
    assert.equal(data.readUInt32LE(end),bytes-end-8);
    assert.equal(gltf.buffers[0].byteLength,bytes-end-8);
    const [v,,,idx]=gltf.accessors;
    const [vertexView,indexView]=gltf.bufferViews;
    assert.equal(idx.count,tris*3);
    for(let j=0;j<idx.count;j++){
      assert.ok(data.readUInt16LE(end+8+indexView.byteOffset+j*2)<v.count);
    }
    for(let j=0;j<v.count;j++){
      const p=end+8+j*vertexView.byteStride;
      const a=Array.from({length:9},(_,i)=>data.readFloatLE(p+i*4));
      assert.ok(a.every(Number.isFinite));
      assert.ok(Math.abs(Math.hypot(...a.slice(3,6))-1)<.0001);
      assert.ok(a.slice(6).every(c=>c>=0&&c<=1));
    }
  });
}
