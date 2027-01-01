'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');

const source=readFileSync(resolve(__dirname,'..','src/main/027-wanted-system.js'),'utf8');
const table=source.slice(source.indexOf('var CRIME={'),source.indexOf('function onChaos(a){'));

function scene(opts){
  opts=opts||{};
  const WANT={heat:0,stars:0,quiet:0,police:[],cops:[],heli:null,blink:0,searching:false};
  const P={x:0,z:0};
  const peds=opts.peds||[];
  const police=opts.police||[];
  WANT.police=police; WANT.cops=opts.cops||[];
  let clock=1000;
  const perf={now:()=>clock*1000};
  const api=runInNewContext(table+'\n({commitCrime,crimeSeen,crimeCallTick,queueCall,CALLS,CRIME,CRIME_COOL})',
    {WANT,P,peds,INDOOR:!!opts.indoor,onChaos:(a)=>{WANT.heat=Math.min(10,(WANT.heat||0)+a);},
     performance:perf,Math});
  return {api,WANT,P,peds,advance:(s)=>{clock+=s;}};
}

test('the crime table maps each crime to heat, a witness rule and a cooldown',()=>{
  const s=scene();
  const t=s.api.CRIME;
  for(const k of ['shot_fired','hit_ped','kill_ped','kill_cop','explosion','rob_store','hit_cop','attack_helicopter']){
    assert.ok(t[k],'missing '+k);
    assert.ok(t[k].heat>0&&t[k].heat<=4,'heat out of range: '+k);
    assert.equal(typeof t[k].witness,'boolean');
    assert.equal(typeof t[k].cool,'number');
  }
  /* two heat is one star in this game, so no single crime should empty the scale */
  for(const k in t) assert.ok(t[k].heat<=4,'a crime worth more than two stars at once: '+k);
});

test('nobody seeing a crime means no crime, and a walker has to call it in',()=>{
  const quiet=scene();
  assert.equal(quiet.api.commitCrime('kill_ped'),0,'nobody was there to see it');
  assert.equal(quiet.WANT.heat,0);

  /* a walker sees it: the crime is worth 2, but it lands when the call connects, not before */
  const seen=scene({peds:[{x:5,z:0,mode:'walk'}]});
  assert.equal(seen.api.commitCrime('kill_ped'),2);
  assert.equal(seen.WANT.heat,0,'the call has not connected yet');
  assert.equal(seen.api.CALLS.length,1);
  const delay=seen.api.CALLS[0].t;
  assert.ok(delay>=3&&delay<=10,'a call should take a few seconds, not be instant');
  assert.equal(seen.peds[0].mode,'calling','the caller stops to make the call');
  seen.api.crimeCallTick(delay+0.1);
  assert.equal(seen.WANT.heat,2);
  assert.equal(seen.peds[0].mode,'walk','and goes back to walking afterwards');

  /* an officer who sees it answers at once */
  const cop=scene({cops:[{x:10,z:0,down:0}]});
  assert.equal(cop.api.commitCrime('hit_ped'),1);
  assert.equal(cop.WANT.heat,1,'a cop on the spot needs no phone call');

  /* already wanted: the report is immediate */
  const hot=scene({peds:[{x:5,z:0,mode:'walk'}]});
  hot.WANT.stars=2;
  assert.equal(hot.api.commitCrime('hit_ped'),1);
  assert.equal(hot.WANT.heat,1);

  /* a crime that never needs a witness counts in an empty street */
  const alone=scene();
  assert.equal(alone.api.commitCrime('kill_cop'),4);
  assert.equal(alone.WANT.heat,4);

  /* indoors nobody sees anything, except a crime that never needs a witness */
  const inside=scene({peds:[{x:5,z:0,mode:'walk'}],indoor:true});
  assert.equal(inside.api.commitCrime('hit_ped'),0);
  assert.equal(inside.api.commitCrime('kill_cop'),4);
});

test('the delay is spread, not one fixed number',()=>{
  const s=scene({peds:[{x:5,z:0,mode:'walk'}]});
  const times=[];
  for(let i=0;i<40;i++) times.push(s.api.queueCall('hit_ped',1,null,0,0));
  const min=Math.min(...times), max=Math.max(...times);
  assert.ok(max-min>2,'the delay should vary by seconds, not milliseconds');
  assert.ok(min>=3&&max<=10);
});

test('repeats inside the cooldown are free, and the cooldown starts over after it',()=>{
  const s=scene();
  assert.equal(s.api.commitCrime('hit_cop'),1);
  assert.equal(s.api.commitCrime('hit_cop'),0,'second hit inside 8 s');
  s.advance(5);
  assert.equal(s.api.commitCrime('hit_cop'),0,'still inside 8 s');
  s.advance(4);
  assert.equal(s.api.commitCrime('hit_cop'),1,'cooldown over');
  /* a crime with no cooldown counts every time */
  const s2=scene({cops:[{x:8,z:0,down:0}]});
  assert.equal(s2.api.commitCrime('hit_ped'),1);
  assert.equal(s2.api.commitCrime('hit_ped'),1);
  assert.equal(s2.WANT.heat,2);
});

test('heat never goes past the top of the scale',()=>{
  const s=scene();
  for(let i=0;i<10;i++) s.api.commitCrime('kill_cop');
  assert.equal(s.WANT.heat,10);
});
