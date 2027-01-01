/* ============================ wanted system ============================ */
STR.ar.wanted='مطلوب';STR.en.wanted='Wanted';
var WANT={heat:0,stars:0,quiet:0,police:[],cops:[],heli:null,blink:0,
  searching:false,lastX:0,lastZ:0,sightT:0,seconds:0};
var POLICE_QUIET=14,HEAT_DECAY=.55;
function updStars(){
  var st=Math.min(5,Math.ceil(WANT.heat/2));
  if(st!==WANT.stars){WANT.stars=st;showStars();
    if(st<3&&typeof clearRoadblock==='function')clearRoadblock();
  }
}
function showStars(){
  var e=$('stars'); if(!e)return;
  if(!WANT.stars){e.classList.add('hide');return;}
  var s='';
  for(var i=0;i<5;i++)s+='<b aria-hidden="true" class="'+(i<WANT.stars?'on':'')+'">★</b>';
  e.classList.toggle('searching',WANT.searching);
  if(WANT.searching)s+='<span dir="ltr">'+WANT.seconds+'s</span>';
  e.setAttribute('aria-label',WANT.searching?
    local('بعيد عن نظر الشرطة، فاضل ','Out of sight, ')+WANT.seconds+local(' ثانية',' seconds left'):
    t('wanted')+' '+WANT.stars+'/5');
  e.innerHTML=s; e.classList.remove('hide');
}
// The helicopter is visual support. Following the player at a fixed offset
// must not count as an eyewitness forever. Ground units check the street.
function policeCanSee(unit,range){
  var dx=P.x-unit.x,dz=P.z-unit.z,d2=dx*dx+dz*dz;
  if(d2>range*range)return false;
  if(d2<9)return true;
  var slices=Math.ceil(Math.sqrt(d2)/2);
  for(var j=1;j<slices;j++){
    var t0=j/slices;
    if(blocked(unit.x+dx*t0,unit.z+dz*t0,.18))return false;
  }
  return true;
}
function pursuitSeen(){
  if(INDOOR)return false;
  for(var i=0;i<WANT.police.length;i++){
    var c=WANT.police[i];
    if(!c.dead&&c.kind==='police'&&policeCanSee(c,52))return true;
  }
  for(var k=0;k<WANT.cops.length;k++){
    var q=WANT.cops[k];
    if(!q.down&&policeCanSee(q,30))return true;
  }
  return false;
}
function startPursuit(){
  WANT.quiet=0;WANT.sightT=0;WANT.wasActive=true;
  if(!INDOOR){WANT.lastX=P.x;WANT.lastZ=P.z;WANT.lastOk=true;}
  if(WANT.searching){
    WANT.searching=false;WANT.seconds=0;
    showStars();
  }
}
function trackPursuit(dt){
  WANT.quiet+=dt;
  WANT.sightT-=dt;
  if(WANT.sightT<=0){
    WANT.sightT=.2;
    var seen=pursuitSeen();
    if(seen){
      WANT.lastX=P.x;WANT.lastZ=P.z;WANT.lastOk=true;
      if(WANT.searching){WANT.searching=false;WANT.seconds=0;showStars();}
    }else if(WANT.quiet>=4){
      WANT.searching=true;
    }
  }
  if(!WANT.searching)return;
  if(WANT.quiet>POLICE_QUIET){
    WANT.heat=Math.max(0,WANT.heat-dt*HEAT_DECAY);
    updStars();
    if(!WANT.stars){
      /* the chase is over, but the street does not forget it in the same second: the spot where
         the police last had him stays hot, and the shops around it keep their shutters down for
         a few minutes. a city that forgets the moment the stars go out is scenery, not a place */
      /* only a pursuit that actually ran leaves an aftermath. this branch is also reached when
         nothing was going on at all, and marking that hot would shut shops for no reason */
      if(WANT.wasActive){markHot();WANT.wasActive=false;}
      clearPolice();return;
    }
  }
  var seconds=Math.ceil(Math.max(0,POLICE_QUIET-WANT.quiet)+WANT.heat/HEAT_DECAY);
  if(WANT.seconds!==seconds){WANT.seconds=seconds;showStars();}
}
/* ---------- the crime table ----------
   What a crime is worth, whether anyone has to see it, and how long repeats of the same crime
   are ignored. heat runs 0..10 and a star is 2 heat, so 2 = one star, 4 = two stars.

   Design taken from the leonida project (MIT), numbers rebalanced for this game's heat scale:
   a crime that needs a witness only counts when somebody is there to see it, or when the
   police are already after him. Repeats inside the cooldown are free, so ramming a cruiser
   eight times in a second does not empty the city of police. */
var CRIME={
  shot_fired:            {heat:1, witness:true,  cool:0,  label:['إطلاق نار','Gunfire']},
  hit_ped:               {heat:1, witness:true,  cool:0,  label:['ضرب واحد','Hitting someone']},
  kill_ped:              {heat:2, witness:true,  cool:0,  label:['قتل واحد','Killing someone']},
  wreck_car:             {heat:1, witness:true,  cool:0,  label:['تخريب عربية','Wrecking a car']},
  explosion:             {heat:4, witness:true,  cool:0,  label:['انفجار','Explosion']},
  carjack:               {heat:2, witness:true,  cool:0,  label:['خطف عربية','Carjacking']},
  rob_ped:               {heat:2, witness:true,  cool:0,  label:['سرقة واحد','Robbing someone']},
  rob_store:             {heat:4, witness:false, cool:0,  label:['سرقة محل','Robbing a shop']},
  kill_cop:              {heat:4, witness:false, cool:0,  label:['قتل شرطي','Killing a cop']},
  hit_cop:               {heat:1, witness:false, cool:8,  label:['ضرب شرطي','Hitting a cop']},
  hit_cop_vehicle:       {heat:1, witness:false, cool:8,  label:['خبط عربية شرطة','Hitting a police car']},
  steal_police_vehicle:  {heat:4, witness:false, cool:5,  label:['سرقة عربية شرطة','Stealing a police car']},
  attack_helicopter:     {heat:2, witness:false, cool:6,  label:['ضرب الهليكوبتر','Attacking the helicopter']}
};
var CRIME_COOL={}, CRIME_LAST='', CRIME_COUNT=0;
/* ---- aftermath ---- */
var SHOP_SHUT=240, SHOP_SHUT_R=110;
WANT.hot=[];
function markHot(){
  /* lastX/lastZ only mean something once a pursuit has actually put them there */
  var x,z;
  if(typeof WANT.crimeX==='number'){x=WANT.crimeX;z=WANT.crimeZ;}
  else if(WANT.lastOk){x=WANT.lastX;z=WANT.lastZ;}
  else {x=P.x;z=P.z;}
  WANT.hot.push({x:x,z:z,t:(typeof GAME_SEC==='number')?GAME_SEC:crimeClock()});
  if(WANT.hot.length>3)WANT.hot.shift();
}
function shopClosed(s){
  if(!s||!WANT.hot||!WANT.hot.length)return false;
  var now=(typeof GAME_SEC==='number')?GAME_SEC:crimeClock();
  for(var i=WANT.hot.length-1;i>=0;i--){
    var h=WANT.hot[i];
    if(!h||now-h.t>SHOP_SHUT)continue;
    if(Math.hypot(s.x-h.x,s.z-h.z)<SHOP_SHUT_R)return true;
  }
  return false;
}
function crimeClock(){return (typeof performance!=='undefined'&&performance.now)?performance.now()/1000:Date.now()/1000;}
/* who saw it: an officer looking at him answers at once, a walker has to decide to call, and
   the call takes time, which is the window the player gets to leave. */
function copWitness(){
  for(var k=0;k<WANT.cops.length;k++){
    var q=WANT.cops[k];
    if(!q.down&&Math.hypot(q.x-P.x,q.z-P.z)<=45)return q;
  }
  for(var j=0;j<WANT.police.length;j++){
    var c=WANT.police[j];
    if(!c.dead&&Math.hypot(c.x-P.x,c.z-P.z)<=45)return c;
  }
  return null;
}
function pedWitness(){
  var best=null, bd=28*28;
  for(var i=0;i<peds.length;i++){
    var pd=peds[i];
    if(pd.mode==='gone'||pd.mode==='dead'||pd.mode==='down')continue;
    var dx=pd.x-P.x, dz=pd.z-P.z, d2=dx*dx+dz*dz;
    if(d2<bd){bd=d2;best=pd;}
  }
  return best;
}
function crimeSeen(){return !!(copWitness()||pedWitness())||WANT.stars>0;}

/* a call in flight: the crime's heat lands when it connects, at the place it happened */
var CALLS=[];
function callDelay(){return (typeof rnd==='function')?rnd(3.2,9.0):3.2+Math.random()*5.8;}
function queueCall(name,heat,ped,x,z){
  CALLS.push({crime:name,heat:heat,t:callDelay(),x:x,z:z,ped:ped||null});
  if(ped&&ped.mode==='walk')ped.mode='calling';
  return CALLS[CALLS.length-1].t;
}
function crimeCallTick(dt){
  for(var i=CALLS.length-1;i>=0;i--){
    var c=CALLS[i];
    c.t-=dt;
    if(c.t>0)continue;
    CALLS.splice(i,1);
    if(c.ped&&c.ped.mode==='calling')c.ped.mode='walk';
    /* the police go to where it happened, not to where he is now */
    WANT.lastX=c.x; WANT.lastZ=c.z;
    onChaos(c.heat);
  }
}
/* Returns the heat the crime is worth: 0 when nobody saw it or when it is on cooldown.
   A crime an officer saw, or one that needs no witness, lands immediately; a walker's report
   lands after the call. */
function commitCrime(name){
  var c=CRIME[name];
  if(!c)return 0;
  var now=crimeClock();
  if(c.cool&&CRIME_COOL[name]&&now-CRIME_COOL[name]<c.cool)return 0;
  CRIME_COOL[name]=now;
  CRIME_LAST=name;
  CRIME_COUNT++;
  /* where it happened, not where he ended up: the aftermath belongs to the street he did it in */
  WANT.crimeX=P.x; WANT.crimeZ=P.z;
  if(!c.witness){onChaos(c.heat);return c.heat;}
  if(INDOOR)return 0;
  if(copWitness()||WANT.stars>0){onChaos(c.heat);return c.heat;}
  var ped=pedWitness();
  if(!ped)return 0;
  queueCall(name,c.heat,ped,P.x,P.z);
  return c.heat;
}

function onChaos(a){
  WANT.heat=Math.min(10,(WANT.heat||0)+a);
  startPursuit();
  updStars();
}
function pursuitArea(x,z){
  if(onWater(x,z))return false;
  if(Math.abs(x)<=SPAN+26&&Math.abs(z)<=SPAN+26)return true;
  if(freeMode&&x>SPAN+26&&x<SPAN+68&&Math.abs(z)<=SPAN+26)return true;
  return inDesertZone(x,z);
}
function policeSpawnPoint(){
  /* close enough to arrive, and with a clear run at him: the old 55-95 m ring dropped the
     cruisers behind buildings where they wedged and never reached the player */
  for(var k=0;k<40;k++){
    var ang=Math.random()*6.283, d=rnd(28,48);
    var x=P.x+Math.cos(ang)*d, z=P.z+Math.sin(ang)*d;
    if(blocked(x,z,2.2))continue;
    if(blocked((x+P.x)/2,(z+P.z)/2,1.9))continue;
    if(blocked((x*0.75+P.x*0.25),(z*0.75+P.z*0.25),1.9))continue;
    if(!pursuitArea(x,z))continue;
    return {x:x,z:z,yaw:Math.atan2(P.x-x,P.z-z)};
  }
  return null;
}
function makePolice(){
  var sp=policeSpawnPoint(); if(!sp)return null;
  var c={x:sp.x,z:sp.z,yaw:sp.yaw,v:0,col:[0.94,0.95,0.98],variant:'sedan',parked:false,
         kind:'police',police:true,cruise:26,stuck:0,rev:0};
  cars.push(c);WANT.police.push(c);return c;
}
function takeCruiser(c){
  // A car the player is driving must stop tracking and damaging its owner.
  var i=WANT.police.indexOf(c);
  if(i>=0)WANT.police.splice(i,1);
  if(c.rb&&RB.on){
    var j=RB.on.cars.indexOf(c);
    if(j>=0)RB.on.cars.splice(j,1);
    if(!RB.on.cars.length)clearRoadblock();
  }
  c.rb=false;c.police=false;
}
function clearPolice(){
  if(typeof clearRoadblock==='function')clearRoadblock();
  RB.cool=0;
  for(var i=0;i<WANT.police.length;i++){
    var c=WANT.police[i];
    c.police=false;
    if(c===P.car||c.kind==='player')continue;
    if(c.dead||Math.hypot(c.x-P.x,c.z-P.z)>52){
      var idx=cars.indexOf(c);
      if(idx>=0)cars.splice(idx,1);
    }else{c.kind='parked';c.parked=true;c.v=0;}
  }
  WANT.police.length=0;WANT.cops.length=0;WANT.heli=null;
  WANT.spawnT=0;WANT.searching=false;WANT.sightT=0;WANT.seconds=0;
}
