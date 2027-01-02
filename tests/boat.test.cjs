// The city yacht shares the pedals and the gear lever with the cars.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = name => readFileSync(join(__dirname, '..', 'src/main', name + '.js'), 'utf8');
const sea = source('005-world-constants').match(/^function onWater\(.*$/m)[0];
const boat = source('042z-boat');
function world(span = 396) {
  const exit = { textContent: '' }, messages = [];
  const w = {
    SPAN:span, cars:[], P:{}, STR:{ar:{},en:{}}, GEAR:'D', GAME_SEC:0,
    IN:{brake:0,gas:1,steer:0}, GP:{brake:0}, KEYS:{}, driveUI:true,
    window:{BOAT_OBSTACLES:[]}, inputVec:()=>[0,0], vehBlocked:()=>false,
    clamp:(x,min,max)=>Math.min(max,Math.max(min,x)), lerp:(a,b,t)=>a+(b-a)*t,
    local:(_,en)=>en, t:key=>key, $:()=>exit, toast:msg=>messages.push(msg),
    messages,exit
  };
  runInNewContext(sea+'\n'+boat,w);
  w.P.car=w.cars[0];
  w.tick=(seconds,fps=60)=>{
    for(let n=0;n<Math.round(fps*seconds);n++){
      w.GAME_SEC+=1/fps;
      w.updateBoat(w.P.car,1/fps);
    }
  };
  return w;
}

test('the yacht spawns once and always returns within reach of the deck',()=>{
  for(const span of [396,528]){
    const w=world(span), c=w.P.car;
    w.spawnBoat();
    assert.equal(w.cars.length,1);
    assert.ok(w.boatAtBerth(c));
    assert.ok(w.onWater(c.x,c.z) && !w.onPier(c.x,c.z));
    const initial=c.x;
    w.tick(3);
    assert.ok(c.x>initial+20 && !w.boatAtBerth(c));
    assert.match(w.exit.textContent,/Pier/);
    w.moorBoat(c);
    assert.ok(w.boatAtBerth(c) && w.onPier(c.x-6,c.z));
    assert.equal(c.v,0);
    assert.equal(c.x,initial);
  }
});

test('the sea boundary contains the boat, gives one warning and permits reverse',()=>{
  for(const fps of [20,30,60,120]){
    const w=world(), c=w.P.car;
    w.tick(30,fps);
    const edge=c.x;
    assert.ok(edge<=w.SPAN+492 && edge>w.SPAN+491);
    assert.equal(w.messages.length,1);
    w.GEAR='R';
    w.tick(2,fps);
    assert.ok(c.x<edge-6 && c.v<0);
    w.IN.gas=0;w.IN.brake=1;
    w.tick(1,fps);
    assert.equal(Math.abs(c.v),0);
  }
});

test('the bridge stops the hull before the tower and the helm responds in reverse',()=>{
  const w=world(), c=w.P.car;
  w.window.BOAT_OBSTACLES.push({x:c.x+25,z:c.z,r:2.7});
  w.tick(6);
  assert.ok(c.x<=w.window.BOAT_OBSTACLES[0].x-4);
  assert.equal(w.messages.length,1);
  const heading=c.yaw;
  w.GEAR='R';w.IN.steer=1;
  w.tick(1);
  assert.ok(c.yaw>heading && c.v<0);
  assert.ok(!w.onPier(c.x,c.z));
});

test('park and neutral never engage the propeller and braking clears drift',()=>{
  for(const gear of ['P','N']){
    const w=world(), c=w.P.car, x=c.x;
    w.GEAR=gear;
    w.tick(3);
    assert.equal(c.x,x);
    assert.equal(c.v,0);
    w.GEAR='S';w.tick(3);
    assert.ok(c.v>0 && c.v<=17);
    w.IN.gas=0;w.IN.brake=1;w.tick(3);
    assert.equal(Math.abs(c.v),0);
  }
});
