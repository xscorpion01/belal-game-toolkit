'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rally=require('../game/rally.js');
const trial=require('../game/trial.js');

function solo(id,car,fps,wait=0,previous){
  const run=rally.start(id,car,true);
  run.trial=trial.begin(run,previous);
  while(!run.done&&run.time<wait+140){
    const p=run.player,pad=run.path.pads[run.pad];
    const target=pad&&pad.s-p.s<82?pad.lane:0;
    rally.tick(run,1/fps,{gas:run.time>=wait?1:0,steer:(target-p.lane)*.3,
      nitro:run.time>=wait&&p.s%260<96});
    run.trial.update();
  }
  assert.ok(run.done);
  assert.equal(run.cars.length,1);
  assert.equal(rally.claim(run,[]),null);
  const score=run.trial.finish();
  assert.equal(run.trial.finish(),null);
  return {run,score};
}
test('v108–109 results, paint-independent car selection and one-time Mawg unlock',()=>{
  const old=[{rank:2,best:42.27},{rank:4,best:55.73}];
  const table=rally.records(old);
  assert.deepEqual(table.slice(0,2),old);
  assert.deepEqual(table[2],{rank:0,best:0});
  assert.equal(rally.selected({barq:true},table),'barq');
  assert.equal(rally.selected({barq:true},[]),'coupe');
  assert.equal(rally.selected({vehicle:'mawg'},table),'coupe');
  assert.equal(rally.selected({vehicle:'missing'},table),'coupe');
  const a=rally.start(2,'barq');
  while(!a.done&&a.time<120)rally.tick(a,.1,{gas:1});
  const prize=rally.claim(a,table);
  assert.ok(prize.unlockGT&&!prize.unlock);
  assert.ok(!table[2].best);
  assert.equal(rally.selected({vehicle:'mawg'},prize.table),'mawg');
  assert.equal(rally.claim(a,prize.table),null);
  const second=rally.start(2,'mawg');
  while(!second.done&&second.time<120)rally.tick(second,.1,{gas:1});
  assert.equal(rally.claim(second,prize.table).unlockGT,false);
});
test('all three cars have distinct launch, steering and speed characteristics',()=>{
  const cars=rally.vehicles.map(id=>rally.start(2,id,true));
  const run=(n,input)=>{for(let k=0;k<n;k++)for(const c of cars)rally.tick(c,1/60,input);};
  run(210,{gas:1});
  assert.ok(cars[1].player.v>cars[0].player.v);
  run(11,{gas:1,steer:1});
  assert.ok(cars[0].player.side>cars[1].player.side);
  run(190,{gas:1,nitro:true});
  assert.ok(cars[2].player.v>cars[0].player.v);
  assert.equal(rally.start(-2,'missing').player.vehicle,'coupe');
});
for(const [id,car] of rally.vehicles.entries()){
  test('ghost playback is framerate-independent and collision-free on course '+id,()=>{
    const result=solo(id,car,60);
    const r=result.score.saved;
    const record=trial.read(result.run.path,JSON.parse(JSON.stringify(r)));
    assert.ok(record);
    assert.equal(record.vehicle,car);
    assert.ok(result.score.medal>=2);
    assert.equal(result.score.gap,null);
    assert.equal(trial.pace(record,0).s,0);
    assert.ok(Math.abs(trial.pace(record,r.best).s-r.length)<.001);
    assert.equal(trial.crossing(r,r.length),r.best);
    assert.equal(trial.crossing(r,0),0);
    for(let t=1;t<r.best-.01;t+=.277){
      const car=trial.pace(record,t);
      assert.ok(Math.abs(trial.crossing(r,car.s)-t)<.002);
      assert.ok(car.v>=0&&car.v<=71&&Math.abs(car.lane)<=7.55);
    }
    const retry=solo(id,car,60,0,r);
    assert.equal(retry.run.time,r.best);
    assert.ok(!retry.score.record);
    const slower=solo(id,car,30,9,r);
    assert.ok(slower.score.gap>7&&!slower.score.record);
    assert.equal(slower.score.saved,r);
    const better=solo(id,car,60,0,solo(id,car,24,2).score.saved);
    assert.ok(better.score.gap<0&&better.score.record);
  });
}
test('a two-minute stop does not grow the recording indefinitely or break a replay',()=>{
  const {run,score}=solo(2,'barq',24,255);
  const r=score.saved;
  assert.ok(r.stride>1&&r.points.length<=2052);
  assert.equal(trial.pace(r,83).s,0);
  assert.ok(trial.crossing(r,10)>255);
  assert.ok(trial.read(run.path,r));
});
test('wrong track, impossible speeds, out-of-bounds lanes and broken input do not load',()=>{
  const {run,score}=solo(2,'mawg',60);
  const r=score.saved;
  assert.equal(trial.read(rally.road(1),r),null);
  assert.equal(trial.read(run.path,null),null);
  for(const patch of [{id:0},{length:1},{best:1},{best:NaN},{vehicle:'invalid'},
        {stride:-1},{stride:3},{points:'bad'},{points:[]},{points:r.points.slice(0,-2)}]){
    assert.equal(trial.read(run.path,{...r,...patch}),null);
  }
  for(const [i,x] of [[0,1],[5,756],[2,9999],[13,Infinity],[46,0],[r.points.length-2,355]]){
    const points=r.points.slice();
    points[i]=x;
    assert.equal(trial.read(run.path,{...r,points}),null);
  }
  const cancelled=rally.start(2,'mawg',true);
  cancelled.trial=trial.begin(cancelled,r);
  assert.equal(cancelled.trial.finish(),null);
  assert.equal(trial.load(run.path),null);
  assert.equal(trial.store(r),false);
});
test('gold, silver and bronze boundaries are inclusive and unique to the track',()=>{
  for(let i=0;i<rally.tracks.length;i++){
    const target=trial.limits[i];
    for(let j=0;j<target.length;j++){
      assert.equal(trial.medal(i,target[j]),3-j);
      assert.equal(trial.medal(i,target[j]+.001),2-j);
    }
    assert.equal(trial.medal(i,0),0);
  }
});
