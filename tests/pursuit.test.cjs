'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const code=name=>readFileSync(resolve(__dirname,'../src/main',name+'.js'),'utf8');
const roadblock=code('028-roadblock'),wanted=code('027-wanted-system');
const interaction=code('015-interaction');
function scenario(){
  const world={P:{x:0,z:0,ry:0,car:null},cars:[],peds:[],STR:{ar:{},en:{}},
    SP:66,SPAN:396,RW:13,INDOOR:null,freeMode:true,$:()=>null,
    clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),lerp:(a,b,t)=>a+(b-a)*t,
    blocked:()=>false,onWater:(x,z)=>x>466&&Math.abs(z)<556,
    inDesertZone:(x,z)=>z<-380&&z>-905&&Math.abs(x)<1040,
    setDriveUI(){},toast(){},t(){}};
  runInNewContext(wanted+'\n'+roadblock+'\n'+
    interaction.slice(interaction.indexOf('function enterCar('),interaction.indexOf('function forceOnFoot(')),world);
  return world;
}
function tick(w,n){
  for(let i=0;i<Math.round(n*20);i++)w.wantedTick(.05);
}

test('the only active block is removed cleanly as heat drops or distance grows',()=>{
  const w=scenario(),parked={kind:'parked'};
  w.cars.push(parked);
  w.onChaos(5);
  tick(w,.1);
  const b=w.RB.on;
  assert.equal(b.cars.length,2);
  assert.equal(w.spawnRoadblock(),b);
  assert.equal(w.cars.length,3);
  w.P.z=b.z-25;
  tick(w,.1);
  assert.equal(w.WANT.cops.length,2);
  const civilian={x:0,z:0};
  w.WANT.cops.push(civilian);
  w.WANT.heat=3;w.updStars();
  assert.equal(w.RB.on,null);
  assert.deepEqual(w.cars,[parked]);
  assert.equal(w.WANT.police.length,0);
  assert.equal(w.WANT.cops.length,1);
  assert.equal(w.WANT.cops[0],civilian);
  w.P.z=0;
  for(let i=0;i<500;i++){
    assert.ok(w.spawnRoadblock());
    w.clearRoadblock();
  }
  assert.deepEqual(w.cars,[parked]);
  assert.equal(w.WANT.police.length,0);
});

test('a car taken from a roadblock is no longer a pursuer and stays drivable',()=>{
  const w=scenario();
  w.onChaos(6);
  tick(w,.1);
  const c=w.RB.on.cars[0];
  w.enterCar(c);
  assert.equal(w.RB.on.cars.length,1);
  assert.ok(!w.WANT.police.includes(c)&&!c.police&&!c.rb);
  w.clearPolice();
  assert.deepEqual(w.cars,[c]);
  assert.equal(w.P.car,c);
  assert.equal(c.kind,'player');
  assert.ok(!c.parked&&!c.dead);
});

test('escape from five stars without a helicopter tracking an invisible target',()=>{
  const w=scenario();
  w.onChaos(10);
  tick(w,.1);
  assert.equal(w.WANT.stars,5);
  assert.ok(w.WANT.heli);
  // All four ground units are far away. No random reinforcements.
  w.clearRoadblock();
  for(let i=0;i<4;i++){
    const car={x:-128,z:20*i,kind:'police',parked:true,released:1};
    w.WANT.police.push(car);w.cars.push(car);
  }
  w.P.x=452;w.P.z=300;
  tick(w,7);
  assert.ok(w.WANT.searching&&w.WANT.seconds>0);
  assert.ok(w.WANT.heli.x<100);
  const left=w.WANT.seconds;
  tick(w,11);
  assert.ok(w.WANT.heat<10&&w.WANT.seconds<left);
  assert.equal(w.RB.on,null);
  tick(w,16);
  assert.equal(w.WANT.stars+w.WANT.heat+w.WANT.seconds,0);
  assert.equal(w.WANT.heli,null);
  assert.equal(w.WANT.searching,false);
  assert.equal(w.WANT.police.length+w.cars.length,0);
});

test('cover breaks sight, but a visible officer or a new incident interrupts the timer',()=>{
  const w=scenario();
  w.WANT.police.push({x:0,z:20,kind:'police',parked:true,released:1});
  w.onChaos(2);
  tick(w,6);
  assert.equal(w.WANT.searching,false);
  w.blocked=(x,z)=>z>8&&z<12;
  tick(w,1);
  assert.ok(w.WANT.searching);
  w.WANT.cops.push({x:0,z:4,down:0,ph:0});
  tick(w,.5);
  assert.equal(w.WANT.searching,false);
  w.WANT.cops[0].down=10;
  tick(w,.4);
  assert.ok(w.WANT.searching);
  w.onChaos(.2);
  assert.equal(w.WANT.searching,false);
  assert.equal(w.WANT.quiet+w.WANT.seconds,0);
  assert.ok(w.pursuitArea(452,-255));
  assert.ok(!w.pursuitArea(470,-255));
  assert.ok(w.pursuitArea(-700,-640));
  assert.ok(!w.pursuitArea(-2000,-640));
});
