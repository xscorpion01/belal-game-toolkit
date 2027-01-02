'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {BelalMarina:m}=require('../game/marina.js');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');

function sail(i,step=1/60,stopAt=Infinity,record=m.read({best:[120]}),jet=true){
  const r=m.begin(i,record,true,jet);
  r.assist=true;
  const results=[];
  for(let k=0;k<Math.ceil(130/step)&&!r.done&&r.mask!==m.all&&r.time<stopAt;k++){
    const brake=m.needsStop(r)&&m.distance(r,m.target(r))<=12.2;
    const event=m.tick(r,{gas:1,brake},step);
    if(event)results.push([event,m.settle(record,r)]);
  }
  return {r,record,results};
}

test('older saves begin with an unlocked rescue boat, jet ski unlock comes only from aid',()=>{
  for(const bad of [undefined,null,23,'older',{best:[Infinity,-1,0],saves:{},mask:'63'}]){
    const d=m.read(bad);
    assert.deepEqual(d.best,[0,0,0]);
    assert.equal(m.begin(1,d,true,true),null);
    assert.equal(m.begin(3,d,true,true).jet,false);
    assert.equal(m.begin(2,d,false,true).jet,false);
    assert.ok(m.begin(0,d,false));
  }
  const a=sail(0,1/30,Infinity,m.read());
  assert.equal(a.results.at(-1)[1].unlock,true);
  assert.equal(a.record.best[0],a.r.time);
  assert.equal(m.begin(3,a.record,false,true).jet,true);
  assert.equal(m.begin(1,a.record,false,false).jet,true);
  assert.equal(sail(0,1/30,Infinity,a.record).results.at(-1)[1].unlock,false);
});

for(const [i,steps] of [[0,3],[1,14],[2,4]]){
  test(m.routes[i].id+' can be finished at three refresh rates without clipping a pylon or duplicating rewards',()=>{
    const times=[];
    for(const dt of [.08,1/30,1/60]){
      const {r,record,results}=sail(i,dt);
      assert.equal(r.next,steps);
      assert.equal(r.done,true);
      assert.equal(r.hits,0);
      assert.equal(results.length,steps);
      if(i===1)assert.equal(r.perfect,steps);
      assert.equal(results.at(-1)[0],'finish');
      assert.equal(results.at(-1)[1].reward,r.route.prize+40+(i===1?60:0));
      assert.equal(m.settle(record,r),null);
      assert.equal(m.tick(r,{gas:1},dt),null);
      assert.equal(record.saves[i],null);
      assert.equal(record.best[i],r.time);
      times.push(r.time);
    }
    assert.ok(Math.max(...times)-Math.min(...times)<1,times.join(','));
  });
}

test('throttle is required and assistance cannot board a passenger by itself',()=>{
  const r=m.begin(0,m.read());
  for(let k=0;k<120;k++)m.tick(r,{},.07);
  assert.equal(r.time,0);
  assert.equal(m.distance(r,m.berth),0);
  for(let k=0;k<310;k++)m.tick(r,{gas:1},.064);
  assert.equal(r.next,0);
  assert.equal(r.hold,0);
  assert.ok(m.distance(r,m.target(r))<=13);
  for(let k=0;k<6;k++)m.tick(r,{brake:true},.06);
  assert.ok(r.hold>.3);
  m.tick(r,{},.06);
  assert.equal(r.hold,0);
  for(let k=0;k<25;k++)m.tick(r,{brake:true},.06);
  assert.equal(r.next,1);
});

test('gates count swept crossings, misses stay active and only the centre gives boost',()=>{
  for(const off of [0,2.7,4,12.2]){
    const r=m.begin(1,m.read({best:[100]})),p=m.target(r);
    const a=r.yaw;
    r.x=p.x-1.5*Math.sin(a)+off*Math.cos(a);
    r.z=p.z-1.5*Math.cos(a)-off*Math.sin(a);
    m.tick(r,{},.074);
    assert.equal(r.next,0);
    r.v=31;
    const e=m.tick(r,{gas:1},.08);
    assert.equal(r.next,off<12?1:0);
    assert.equal(e,off<12?'gate':null);
    assert.equal(r.boost>1,off<2.75);
  }
});

test('jet and rescue boat can collect all packages in any order, exactly once',()=>{
  for(const jet of [true,false]){
    const {r,record,results}=sail(3,1/30,Infinity,m.read({best:[80]}),jet);
    assert.equal(r.mask,m.all);
    const prizes=results.filter(e=>e[0]==='parcel');
    assert.equal(prizes.length,6);
    assert.equal(prizes.reduce((sum,p)=>sum+p[1].reward,0),270);
    assert.equal(prizes.filter(p=>p[1].gold).length,1);
    assert.equal(m.target(r),null);
    assert.equal(m.settle(record,r),null);
    assert.equal(m.begin(3,m.read(record),false,true).mask,m.all);
    assert.equal(m.count(record.mask),6);
  }
  const r=m.begin(3,m.read());
  m.target(r);
  Object.assign(r,m.packages[3]);
  assert.equal(m.tick(r,{},.04),'parcel');
  assert.equal(r.mask,8);
});

test('boarding cannot be skipped by pausing and short sessions preserve every independent checkpoint',()=>{
  const d=m.read({best:[59]});
  for(const i of [0,1,2,3]){
    const {r}=sail(i,1/30,15,d);
    m.checkpoint(d,r);
    assert.ok(d.saves[i]);
  }
  const copied=m.read(JSON.parse(JSON.stringify(d)));
  copied.saves.forEach((s,i)=>{
    const r=m.begin(i,copied,true,s.jet);
    assert.equal(m.distance(s,r),0);
    assert.equal(s.time,r.time);
    assert.equal(s.next,r.next);
    assert.equal(s.perfect,r.perfect);
    assert.equal(r.v,0);
    assert.equal(r.hold,0);
    assert.equal(m.settle(copied,r),null);
    if(i!==3)assert.ok(sail(i,.034,Infinity,copied).r.done);
  });
  assert.ok(copied.saves[3]);
});

test('invalid coordinates and completed or locked checkpoints are ignored',()=>{
  const good={x:536,z:-286,yaw:0,next:1,time:13,hits:0};
  for(const v of [{x:-1},{x:Infinity},{yaw:NaN},{x:706,z:0},{x:532.5,z:0},{time:'12'},{time:-8},{next:3},{next:1.25}]){
    const d=m.read({saves:[{...good,...v},good]});
    assert.deepEqual(d.saves,[null,null,null,null]);
  }
});

test('high-speed jet cannot tunnel through columns and turning at rest frees a grounded boat',()=>{
  const r=m.begin(1,m.read({best:[67]}));
  r.x=572.5;r.z=-5;r.yaw=0;r.v=40;
  assert.equal(m.tick(r,{gas:1},.08),'impact');
  assert.ok(r.z<=-3.7);
  assert.equal(r.hits,1);
  for(let i=0;i<19;i++)m.tick(r,{steer:-1,brake:true},.05);
  for(let i=0;i<26;i++)m.tick(r,{gas:1},.05);
  assert.ok(Math.abs(r.x-572.5)>6);
  assert.equal(r.hits,1);
});

test('marine camera stays below the road deck and clear of the hull at all headings',()=>{
  const code=readFileSync(resolve(__dirname,'../game/marina-view.js'),'utf8');
  const view=runInNewContext(code+'\nBelalMarinaView',{BelalMarina:m});
  const cam={};
  for(const i of [0,1])for(const mode of [0,1,2]){
    const r=m.begin(i,m.read({best:[68]}));
    for(let a=-Math.PI;a<=Math.PI;a+=.21){
      Object.assign(r,{x:595,z:1,yaw:a});
      view.camera(r,cam,.08,0,mode,0);
      assert.ok(cam.ey<7);
      assert.ok(Math.hypot(cam.ex-r.x,cam.ez-r.z)>(i?2.6:3.51));
      assert.ok(view.wave(cam.ex,cam.ez,43)>.2);
    }
  }
});

test('jet rivals follow distinct lines, clear every gate and resume at the same race time',()=>{
  const d=m.read({best:[60]});
  const r=m.begin(1,d);
  const initial=JSON.stringify(r.rivals);
  for(let i=0;i<39;i++)m.tick(r,{},.05);
  assert.equal(JSON.stringify(r.rivals),initial);
  const mid=sail(1,.05,22.2,d).r;
  m.checkpoint(d,mid);
  const again=m.begin(1,m.read(JSON.parse(JSON.stringify(d))),true);
  assert.equal(again.rank,mid.rank);
  assert.deepEqual(again.rivals,mid.rivals);
  assert.notEqual(again.rivals[0].next,again.rivals[1].next);
  for(let i=0;i<60;i++)m.tick(again,{},.05);
  assert.equal(again.time,mid.time);
  assert.deepEqual(again.rivals,mid.rivals);
  m.tick(again,{brake:true},.05);
  for(let i=0;i<900;i++)m.tick(again,{},.05);
  assert.equal(again.rank,3);
  for(const rival of again.rivals){
    assert.equal(rival.hits,0);
    assert.equal(rival.next,14);
    assert.ok(rival.done);
    assert.ok(rival.time>50&&rival.time<60);
  }
  assert.ok(again.rivals[0].perfect>again.rivals[1].perfect);
});

test('each place has its own payout and a completed sprint cannot pay twice',()=>{
  for(const [delay,rank] of [[0,1],[4,2],[10,3]]){
    const data=m.read({best:[75]});
    const r=m.begin(1,data);
    r.assist=true;
    m.tick(r,{gas:1},.04);
    for(let k=0;k<delay*25;k++)m.tick(r,{brake:true},.04);
    for(let k=0;k<2000&&!r.done;k++)m.tick(r,{gas:1},.04);
    assert.ok(r.done);
    assert.equal(r.rank,rank);
    const prize=m.settle(data,r);
    assert.equal(prize.podium,30*(3-rank));
    assert.equal(prize.reward,220+prize.podium);
    assert.equal(m.settle(data,r),null);
  }
});
