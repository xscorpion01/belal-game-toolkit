'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const Geometry=require('../game/city-geometry.js');
const {BelalMobile:mobile}=require('../game/mobile.js');

const read=name=>readFileSync(resolve(__dirname,'..',name),'utf8');
const source=read('src/main/003-geometry-buffers.js');
const {Buf,STRIDE}=runInNewContext(source.slice(0,source.indexOf('var ASSETS='))+'\n({Buf,STRIDE})',
  {location:{search:''},Float32Array});
const models=runInNewContext(read('game/mesh.js')+'\n'+read('game/models.js')+'\nBelalModels',{Float32Array});
const packed=new Geometry(Buf,STRIDE,models);
const plain=new Buf(0);
function build(b){
  for(let i=0;i<3700;i++){
    const x=(i%80)*Math.PI-120,z=-10.25+i/308;
    if(i%3===0)b.box(x,1.8,z,2,3,1.2,Math.sin(i),.9,.6,.05,.2,i%6?.002:undefined,9);
    if(i%3===1)b.quad(x,2,z,.72,4,Math.cos(i),0,.25,1,.5,.8,.6,.06,13);
    if(i%3===2)b.surf(x,z,x+.9,z+2.1,-0,.09,1.7,.003,.2,.8,1,.8);
    if(i===1500||i===2750)models.place(b,i===1500?'palm':'lighthouse',x,-.03,z,.91,.83);
  }
}
build(plain);
build(packed);
const reference=plain.a.slice(0,plain.n);

test('streaming keeps vertex bytes, normals, material tags and original offsets across pages',()=>{
  assert.equal(packed.n,plain.n);
  assert.equal(packed.count,3702);
  assert.ok(packed.bytes+packed.batchSize*4<plain.n*4);
  let next=0,buffer=null,count=0;
  for(const {a,n,first} of packed.batches()){
    assert.equal(first,next);
    assert.equal(a.length,packed.batchSize);
    if(buffer)assert.equal(buffer,a.buffer);
    buffer=a.buffer;
    assert.deepEqual(a.subarray(0,n),reference.subarray(first,first+n));
    next+=n;count++;
  }
  assert.ok(count>=3);
  assert.equal(next,packed.n);
  for(const i of [0,1,2,1501,2047,2048,2752,packed.count-1]){
    const start=packed.offset(i),end=packed.offset(i+1);
    assert.deepEqual(packed.original(start,end),reference.subarray(start,end));
    assert.throws(()=>packed.original(start+1,end),/range/);
  }
  assert.throws(()=>packed.original(0,packed.offset(2)),/range/);
  const empty=new Geometry(Buf,STRIDE,models);
  assert.deepEqual([...empty.batches()],[]);
  assert.equal(empty.bytes+empty.batchSize,0);
});

test('cutscene sweep hides nearby props through the index and never writes a vertex',()=>{
  const boxes=[0,1,2047,3699].map((i,k)=>({s0:packed.offset(i),s1:packed.offset(i+1),
    x:k===3?500:2,y:2,z:-1,sx:2,sy:2,sz:2,fol:i===1}));
  const gl={bindBuffer(){},bufferSubData(){throw Error('the sweep must not write vertex bytes');}};
  const hid=[],cleared=[];
  const cityTiles={hide(ranges){hid.push(ranges);return ranges.length;},
    clearHidden(){cleared.push(1);return 0;}};
  const render=read('src/main/033-render.js');
  const {qpStaticSweep,qpStaticRestore,QP_HID}=runInNewContext(
    render.slice(render.indexOf('var QP_HID='),render.indexOf('window.qpStaticSweep='))+
      '\n({qpStaticSweep,qpStaticRestore,QP_HID})',
    {gl,staticBuf:{},SHADOW:{},STATIC:packed,BOXES:boxes,STRIDE,cityTiles});
  assert.equal(qpStaticSweep(2,-1,5),3);
  assert.equal(QP_HID.length,3);
  assert.equal(hid.length,1);
  assert.deepEqual([...hid[0].map(r=>r[0]*STRIDE)],boxes.slice(0,3).map(b=>b.s0));
  for(const r of QP_HID)assert.equal(r.length,2);
  assert.equal(qpStaticSweep(500,-1,5),1);
  assert.deepEqual([...hid[1].map(r=>r[0]*STRIDE)],[boxes[3].s0]);
  qpStaticRestore();
  assert.ok(cleared.length>=1);
  assert.equal(QP_HID.length,0);
});

for(const indexed of [true,false])test('chunked WebGL 1 upload with uint indices '+indexed,()=>{
  let bound,indices,received=0,drawn=0;
  const target={},gpu=new Float32Array(packed.n);
  const gl={
    ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,
    getExtension:()=>indexed,createBuffer:()=>({}),
    bindBuffer(key,b){if(key===1)bound=b;},
    bufferData(key,data){
      if(key===1)assert.equal(data,reference.byteLength);
      else indices=data;
    },
    bufferSubData(key,off,data){
      assert.equal(key,1);
      assert.equal(bound,target);
      assert.equal(off,received);
      gpu.set(data,off/4);
      received+=data.byteLength;
    },
    drawArrays(_,first,n){assert.equal(first,0);drawn+=n;},
    drawElements(_,n){drawn+=n;}
  };
  const steps=mobile.cityIndexSteps(gl,packed,STRIDE,target);
  let last=0,it;
  while(!(it=steps.next()).done){
    assert.ok(it.value>last&&it.value<=1);
    last=it.value;
    gl.bindBuffer(1,null);
  }
  const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  it.value.draw(matrix,0,0,false);
  assert.equal(drawn,it.value.stats.submitted);
  assert.equal(received,reference.byteLength);
  assert.deepEqual(gpu,reference);
  if(indexed){
    const index=indices;
    const original=mobile.cityIndex(gl,plain,STRIDE);
    assert.ok(index.length>0);
    assert.deepEqual(indices,index);
    assert.equal(it.value.stats.tiles,original.stats.tiles);
  }else{
    assert.equal(indices,undefined);
    assert.equal(drawn,packed.n/STRIDE);
  }
});

test('the ring draws the same triangles as the streamed buffer and hides the same ones',()=>{
  const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  function fake(){
    const bufs=new Map(); let curA=null, curE=null; const drawn=[];
    const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,UNSIGNED_INT:0,TRIANGLES:0,
      getExtension:()=>true, createBuffer:()=>({}),
      bindBuffer:(t,b)=>{ if(t===1)curA=b; else curE=b; },
      bufferData:(t,data)=>{ bufs.set(t===1?curA:curE, data instanceof Float32Array?data.slice():Float64Array.from(data)); },
      bufferSubData:(t,off,data)=>{ const arr=bufs.get(t===1?curA:curE);
        for(let i=0;i<data.length;i++)arr[off/4+i]=data[i]; },
      drawElements:(_,n,kind,off)=>{ const arr=bufs.get(curE);
        for(let i=0;i<n;i++)drawn.push(arr[off/4+i]); },
      drawArrays:()=>{}};
    return {gl,drawn,bufs,reset:()=>{drawn.length=0;}};
  }
  const coordsOf=(arr,i)=>[0,1,2].map(k=>Math.round(arr[i*STRIDE+k]*1000)/1000);

  const plainFake=fake();
  const flat=mobile.cityIndex(plainFake.gl,plain,STRIDE);
  flat.draw(identity,0,0,false);
  const plainDrawn=plainFake.drawn.map(i=>coordsOf(reference,i));
  assert.ok(plainDrawn.length>0);

  const r=fake();
  const it=mobile.cityRingSteps(r.gl,packed,STRIDE,{verts:200000,perFrame:64});
  assert.ok(it,'ring builds on the replayable geometry');
  let step=it.next(); while(!step.done)step=it.next();
  const city=step.value;
  assert.equal(city.ring,true);
  assert.equal(city.stats.ring,200000);
  assert.equal(city.stats.ringBytes,200000*STRIDE*4);
  for(let i=0;i<12;i++){r.reset();city.draw(identity,0,0,false);}   /* let the streamer settle */
  const verts=r.bufs.get(city.vertexBuffer);
  r.reset();
  city.draw(identity,0,0,false);
  const ringDrawn=r.drawn.map(i=>coordsOf(verts,i));
  assert.equal(ringDrawn.length,plainDrawn.length);
  assert.deepEqual(ringDrawn.slice(0,300),plainDrawn.slice(0,300));
  assert.deepEqual(ringDrawn.slice(-300),plainDrawn.slice(-300));

  /* a scene hides a prop: the same triangles disappear from the ring, no vertex moves */
  const s0=packed.offset(0), s1=packed.offset(1);
  assert.equal(city.hide([[s0/STRIDE,s1/STRIDE]]),12);
  const live=city.stats.live;
  r.reset(); city.draw(identity,0,0,false);
  assert.equal(r.drawn.length,ringDrawn.length);
  assert.ok(city.stats.live===live,'a hidden triangle keeps its slot');
  assert.equal(city.clearHidden(),12);
  r.reset(); city.draw(identity,0,0,false);
  const back=r.drawn.map(i=>coordsOf(verts,i));
  assert.equal(back.length,ringDrawn.length);
  assert.deepEqual(back.slice(0,300),ringDrawn.slice(0,300));
  assert.deepEqual(back.slice(-300),ringDrawn.slice(-300));
});

test('the loading meter reserves each whole value for its own stage',()=>{
  const boot=read('src/main/043-boot.js');
  const track={firstElementChild:{style:{}},setAttribute(k,v){this[k]=v;}};
  const el={buildTrack:track,buildCount:{},buildLabel:{}};
  const stage=runInNewContext(boot.slice(boot.indexOf('var buildLabelsByStage='),
    boot.indexOf('async function buildWorld('))+'\nloadingStep',{$:id=>el[id],local:a=>a});
  for(let i=0;i<6;i++){
    stage(i,0);
    assert.equal(Number(track['aria-valuenow']),i);
    for(const f of [.25,.99,.997,.9999,1]){
      stage(i,f);
      assert.equal(Math.floor(Number(track['aria-valuenow'])),i);
      assert.equal(el.buildCount.textContent,(i+1)+' / 6');
    }
  }
});

test('hood views retain the painted bonnet and trim but never the roof or glass',()=>{
  for(const [vehicle,cap] of [['barq',1.28],['coupe',.97],['mawg',.9]]){
    const car={vehicle,truck:vehicle==='barq',col:[.1,.8,.9],x:0,z:0,yaw:0};
    const buf=new Buf(0);
    models.drawCar(buf,car,0,false,0);
    const full=buf.a.slice(0,buf.n);
    buf.reset();
    car.hood=true;
    models.drawCar(buf,car,0,false,0);
    assert.ok(buf.n>30&&buf.n<full.length/2);
    assert.equal(buf.n%(STRIDE*3),0);
    let painted=false;
    for(let i=0;i<buf.n;i+=STRIDE){
      assert.ok(buf.a[i+1]<=cap+.001);
      assert.ok(buf.a[i+9]<.9);
      if(buf.a[i+2]>1&&Math.abs(buf.a[i+6]-.1)<.001)painted=true;
    }
    assert.ok(painted);
    buf.reset();
    car.hood=false;
    models.drawCar(buf,car,0,false,0);
    assert.deepEqual(buf.a.subarray(0,buf.n),full);
  }
});
