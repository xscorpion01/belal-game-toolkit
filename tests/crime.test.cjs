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
  const api=runInNewContext(table+'\n({commitCrime,crimeSeen,CRIME,CRIME_COOL})',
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

test('a crime with no witness does not count, and one with a witness does',()=>{
  const quiet=scene();
  assert.equal(quiet.api.commitCrime('kill_ped'),0,'nobody was there to see it');
  assert.equal(quiet.WANT.heat,0);
  const seen=scene({peds:[{x:5,z:0,mode:'walk'}]});
  assert.equal(seen.api.commitCrime('kill_ped'),2);
  assert.equal(seen.WANT.heat,2);
  /* a crime that never needs a witness counts in an empty street */
  const cop=scene();
  assert.equal(cop.api.commitCrime('kill_cop'),4);
  assert.equal(cop.WANT.heat,4);
  /* indoors nobody sees anything, except a crime that never needs a witness */
  const inside=scene({peds:[{x:5,z:0,mode:'walk'}],indoor:true});
  assert.equal(inside.api.commitCrime('hit_ped'),0);
  assert.equal(inside.api.commitCrime('kill_cop'),4);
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
  const s2=scene({peds:[{x:3,z:0,mode:'walk'}]});
  assert.equal(s2.api.commitCrime('hit_ped'),1);
  assert.equal(s2.api.commitCrime('hit_ped'),1);
  assert.equal(s2.WANT.heat,2);
});

test('heat never goes past the top of the scale',()=>{
  const s=scene();
  for(let i=0;i<10;i++) s.api.commitCrime('kill_cop');
  assert.equal(s.WANT.heat,10);
});
