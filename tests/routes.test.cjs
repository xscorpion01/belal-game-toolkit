'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const rally=require('../game/rally.js');
const shift=require('../game/shift.js');
const read=name=>readFileSync(resolve(__dirname,'..',name),'utf8');
const kit=read('game/branch-choice.js');
const end=runInNewContext(kit+'\n'+read('game/last-ride.js')+'\nBelalLastRide');
const spots={mosque:{x:-20,z:-201},home:{x:-393,z:-217}};
const pass=(id,fps,control)=>{
  const run=rally.start(id);
  for(let i=0;i<fps*120&&!run.done;i++){
    const p=run.player,pad=run.path.pads[run.pad];
    const lane=pad&&pad.s-p.s<95?pad.lane:0;
    const steer=control?(lane-p.lane)*.3:0;
    rally.tick(run,1/fps,{gas:1,steer,nitro:control&&p.s%260<96});
    assert.ok(run.fuel>=0&&run.fuel<=1);
    for(const car of run.cars)assert.ok(car.v>=0&&Math.abs(car.lane)<=7.55);
  }
  assert.ok(run.done);
  return run;
};
test('the phone uses the repository branching toolkit unchanged',()=>{
  assert.equal(kit,read('js/09-branch-choice.js'));
});
test('deferred fare survives a reload and the second dawn changes its outcome',()=>{
  let job=end.create(spots);
  assert.equal(job.phase,'choice');
  assert.equal(job.answer('invalid'),false);
  assert.equal(job.defer(),true);
  assert.equal(job.defer(),false);
  assert.equal(job.tick(55,spots.home),null);
  assert.equal(job.dawn(),true);
  const saved=JSON.parse(JSON.stringify(job.snapshot()));
  assert.equal(saved.waited,1);
  job=end.create(spots,saved);
  assert.equal(job.waited,1);
  assert.equal(job.late(),false);
  assert.equal(job.gone(),false);
  assert.equal(job.dawn(),true);
  assert.equal(job.waited,2);
  assert.equal(job.gone(),true);
  job=end.create(spots,job.snapshot());
  assert.equal(job.late(),true);
  assert.equal(job.answer('mosque'),true);
  assert.equal(job.answer('home'),false);
  assert.equal(job.dawn(),false);
  assert.equal(job.tick(.033,{...spots.home,v:0}),null);
  assert.equal(job.tick(.033,{...spots.mosque,v:13}),null);
  assert.equal(job.tick(.033,{...spots.mosque,v:0}),'home');
  assert.equal(job.outcome.flags.requestClosed,false);
  assert.equal(job.tick(10,{...spots.mosque,v:0}),null);
  job.finish();
  const restored=end.create(spots,job.snapshot());
  assert.equal(restored.phase,'done');
  assert.ok(restored.outcome.flags.toldMother);
});
test('Amina can still be picked up after the first dawn, even after reloading',()=>{
  let job=end.create(spots);
  assert.ok(job.defer());
  assert.ok(job.dawn());
  job=end.create(spots,job.snapshot());
  assert.equal(job.gone(),false);
  assert.equal(job.waited,1);
  assert.ok(job.answer('mosque'));
  assert.equal(job.dawn(),false);
  assert.equal(job.tick(.025,{...spots.mosque,v:0}),'mosque');
  assert.equal(job.outcome.flags.requestClosed,true);
  job.finish();
  const restored=end.create(spots,job.snapshot());
  assert.equal(restored.outcome.id,'mosque');
  assert.equal(restored.waited,1);
});
test('v108 already reached endings survive the rule change, in-progress rides use two dawns',()=>{
  const old={phase:'scene',waited:1,branch:'mosque',outcome:'home'};
  const scene=end.create(spots,old);
  assert.equal(scene.phase,'scene');
  assert.ok(scene.outcome.flags.toldMother);
  scene.finish();
  assert.equal(end.create(spots,scene.snapshot()).outcome.id,'home');
  const driving=end.create(spots,{...old,phase:'drive'});
  assert.equal(driving.tick(.03,{...spots.mosque,v:0}),'mosque');
});
test('midnight alone never increments the number of missed dawns',()=>{
  assert.equal(end.crossedDawn(23.98,.01),false);
  assert.equal(end.crossedDawn(5.1999,5.2),true);
  assert.equal(end.crossedDawn(5.2,5.201),false);
  assert.equal(end.crossedDawn(23,6),true);
});
for(const branch of ['mosque','home']){
  test('the '+branch+' decision survives a reload while driving',()=>{
    let job=end.create(spots);
    job.defer();
    assert.ok(job.answer(branch));
    job=end.create(spots,job.snapshot());
    assert.equal(job.phase,'drive');
    assert.equal(job.tick(.01,{...spots[branch],v:1}),branch);
    assert.equal(job.outcome.flags.requestClosed,branch==='mosque');
    assert.equal(end.create(spots,job.snapshot()).phase,'scene');
  });
}
test('trip saves reject invalid input and omit transient car and NPC properties',()=>{
  const trip={on:true,st:'ride',fare:48,name:'حسن',from:{x:-3,z:-200,px:-7,pz:-200},
              to:{x:-3,z:42,name:'المحطة'}};
  trip.ped=trip;
  const car={x:-3,z:27,yaw:.4,v:20};
  const payload=shift.snapshot(trip,car,true);
  assert.equal(payload.to.len,242);
  assert.deepEqual(shift.read(JSON.parse(JSON.stringify(payload)),true),payload);
  assert.equal(shift.read(payload,false),null);
  assert.equal(payload.car.v,undefined);
  for(const value of [{st:'done'},{name:'<div>'},{fare:-50},{to:null},{car:{...car,x:NaN}},
      {car:{...car,yaw:Infinity}},{fare:1e30},{from:{...trip.from,pz:34}}])
    assert.equal(shift.read({...payload,...value},true),null);
  assert.equal(shift.snapshot(trip,{...car,dead:1},true),null);
});
test('rally controls are inactive while counting down or suspended',()=>{
  const a=rally.start();
  for(let i=0;i<20;i++)rally.tick(a,.1,{gas:1,nitro:true});
  assert.equal(a.player.s,0);
  assert.equal(a.fuel,1);
  assert.equal(rally.claim(a),null);
  const before=a.clock;
  for(const t of [0,-2,NaN,Infinity])rally.tick(a,t,{gas:1});
  assert.equal(before,a.clock);
  rally.tick(a,180);
  assert.ok(a.clock>before-.13);
});
for(const id of [0,1,2]){
  test('all positions and road normals on route '+id+' are finite and continuous',()=>{
    const path=rally.road(id);
    let prev=path.point(0);
    for(let i=1;i<=path.length;i++){
      const p=path.point(i);
      assert.ok(Object.values(p).every(Number.isFinite));
      const dist=Math.hypot(p.x-prev.x,p.z-prev.z);
      assert.ok(dist<1.01&&dist>.99);
      const left=path.point(i,-8),right=path.point(i,8);
      assert.ok(Math.abs(Math.hypot(right.x-left.x,right.z-left.z)-16)<.001);
      prev=p;
    }
    for(const pad of path.pads)assert.ok(pad.s<path.length&&Math.abs(pad.lane)<5);
  });
  test('opponents, throttle, track limits, pickup pads and paying once on route '+id,()=>{
    const idle=pass(id,60,false);
    const fast=pass(id,60,true);
    assert.ok(fast.time<idle.time&&fast.rank<idle.rank);
    assert.ok(fast.hits>=fast.path.pads.length*.7);
    const first=rally.claim(fast);
    assert.ok(first.unlock&&first.record&&first.reward>=260);
    assert.equal(rally.claim(fast),null);
    const slow=rally.claim(idle,first.table);
    assert.ok(!slow.unlock&&!slow.record);
    assert.deepEqual(slow.table,first.table);
    const t=fast.time;
    rally.tick(fast,.1,{gas:1});
    assert.equal(t,fast.time);
  });
  test('constant input produces the same elapsed result at 24, 30, 60 and 120 fps, route '+id,()=>{
    const times=[24,30,60,120].map(fps=>pass(id,fps,false).time);
    assert.ok(Math.max(...times)-Math.min(...times)<.0001);
  });
}
