'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const t=require('../game/transfer.js');
const trial=require('../game/trial.js');
const valid=(id,v)=>trial.read({id,length:[1680,2160,2400][id]},v);
const save={v:7,money:7304,items:{water:3},gift:1,story:{sc:'A1M0',rides:1},
  goal:{x:10.8,z:-319.7,t:'انزل الشارع',n:'A1M0'}};
const free={v:7,money:8946,vehicle:'mawg',marina:{mask:9,best:[39,0,0],saves:[null,null,null,null]},
  shift:{name:'أمينة',from:{x:5,z:7}},rally:[{rank:1,best:51.74}]};
function storage(values={}){
  const entries=new Map(Object.entries(values).map(([k,v])=>['belalCity.'+k,JSON.stringify(v)]));
  return {entries,setItem(k,v){entries.set(k,v);},getItem(k){return entries.get(k)??null;},removeItem(k){entries.delete(k);}};
}

test('portable progress includes Arabic, cars, story and marina but leaves device preferences local',()=>{
  const src=storage({v1:save,'free.v1':free,paint:5,'settings.v2':{lang:'ar'},'vehicleAudio':'off'});
  const data=t.read(src);
  assert.deepEqual(data,{v1:save,'free.v1':free,paint:5});
  const code=t.encode(data,valid);
  assert.match(code,/^BELAL1\./);
  assert.deepEqual(t.decode(code.replace(/(.{45})/g,'$1\n'),valid),data);
  const dest=storage({'settings.v2':{lang:'en'},'corniche.time':34.2});
  t.importCode(dest,code,valid);
  assert.deepEqual(t.read(dest),{...data,'corniche.time':34.2});
  assert.equal(JSON.parse(dest.getItem('belalCity.settings.v2')).lang,'en');
});

test('transfer rejects partial and unrelated inputs without touching existing progress',()=>{
  const dest=storage({v1:save}),raw=t.encode({'free.v1':free},valid);
  for(const bad of [null,0,raw.slice(4),raw.slice(0,-1),raw.replace(/^BELAL1\..{8}/,'BELAL1.00000000'),'Q'.repeat(400000)]){
    assert.throws(()=>t.importCode(dest,bad,valid));
    assert.deepEqual(t.read(dest),{v1:save});
  }
  for(const bad of [{},{v1:{money:'20'}},{v1:{money:2,v:400}}, {paint:6},{'settings.v2':{lang:'ar'}},
    {'trial.v1.0':{bad:true}},{v1:{...save,items:{a:'3'}}}, {v1:{...save,goal:{t:'<test>'}}},
    JSON.parse('{"free.v1":{"__proto__":{},"money":3}}')])assert.throws(()=>t.encode(bad,valid));
});

test('undo restores replaced values and removes only newly imported fields',()=>{
  const dest=storage({v1:save,paint:0});
  const code=t.encode({'free.v1':free,paint:2},valid);
  const undo=t.importCode(dest,code,valid);
  assert.deepEqual(t.read(dest),{v1:save,'free.v1':free,paint:2});
  undo();
  assert.deepEqual(t.read(dest),{v1:save,paint:0});
  const undoAgain=t.importCode(dest,code,valid);
  dest.setItem('belalCity.paint','3');
  assert.throws(()=>undoAgain());
  assert.equal(t.read(dest).paint,3);
});

test('write failure and interrupted import recover the previous slots',()=>{
  const dest=storage({v1:save});
  const write=dest.setItem;
  let fail=true;
  dest.setItem=(k,v)=>{
    if(fail&&k==='belalCity.free.v1'){fail=false;throw Error('storage full');}
    write(k,v);
  };
  const code=t.encode({v1:{...save,money:5},'free.v1':free},valid);
  assert.throws(()=>t.importCode(dest,code,valid),/storage full/);
  assert.deepEqual(t.read(dest),{v1:save});
  assert.equal(dest.entries.size,1);
  write('belalCity.transfer.pending.v1',JSON.stringify({v1:JSON.stringify(save),'free.v1':null}));
  write('belalCity.v1','{"money":0}');
  write('belalCity.free.v1',JSON.stringify(free));
  t.recover(dest);
  t.recover(dest);
  assert.deepEqual(t.read(dest),{v1:save});
  assert.equal(dest.entries.size,1);
});

test('a complete time trial fits the code and still replays after import',()=>{
  const points=[];
  for(let i=0;i<=720;i++)points.push(Math.round(240000*i/720),i%20);
  const ghost={id:2,vehicle:'mawg',best:72,length:2400,stride:1,points};
  const code=t.encode({'trial.v1.2':ghost,...{'free.v1':free}},valid);
  const dest=storage();
  t.importCode(dest,code,valid);
  assert.equal(trial.pace(t.read(dest)['trial.v1.2'],36).s,1200);
});

test('lanterns and unlocked gold travel while radio and weather stay local',()=>{
  const ids=Array.from({length:30},(_,n)=>n);
  const src=storage({paint:6,extras:{lanterns:{free:ids,story:[]},gold:true,radio:3,weather:'rain'}});
  const dst=storage({paint:2,extras:{lanterns:{free:[7],story:[11]},gold:false,radio:1,radioOff:true,weather:'sand'}});
  const saved=t.read(src),prior=dst.getItem('belalCity.extras');
  assert.deepEqual(saved,{paint:6,extras:{lanterns:{free:ids},gold:true}});
  const undo=t.importCode(dst,t.encode(saved,valid),valid);
  assert.deepEqual(JSON.parse(dst.getItem('belalCity.extras')),
    {lanterns:{free:ids,story:[11]},gold:true,radio:1,radioOff:true,weather:'sand'});
  assert.equal(t.read(dst).paint,6);
  undo();
  assert.equal(dst.getItem('belalCity.extras'),prior);
  assert.equal(t.read(dst).paint,2);
  assert.deepEqual(t.read(storage({extras:{weather:'auto',radio:0,lanterns:{free:[],story:[]}}})),{});
});
test('bad lantern lists or an extra setting in a progress code cannot replace preferences',()=>{
  for(const free of [[0,0],[30],[-2],[1.25],['1'],4]){
    assert.throws(()=>t.encode({extras:{lanterns:{free},gold:false}},valid));
  }
  assert.throws(()=>t.encode({extras:{lanterns:{story:[1]},gold:false,radio:2}},valid));
  assert.throws(()=>t.encode({extras:{lanterns:{free:[1]},gold:false},paint:6},valid));
});
