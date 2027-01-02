
/* ============================ arrest ============================ */
/* police who reach him now take him in: an officer beside him on foot, or a car held still
   while they surround it. he pays a fine by the star, and comes out downtown with his car. */
var BUST={t:0,freeze:0,fine:0};
/* how long he has at this range, 0 when nobody is close enough */
function bustNear(){
  var i,q,c;
  if(P.car){
    /* nobody is pulled out of a boat: releasing him would put it on a road */
    if(P.car.boat||Math.abs(P.car.v)>3.2)return 0;
    for(i=0;i<WANT.cops.length;i++){q=WANT.cops[i];if(q.down<=0&&Math.hypot(q.x-P.x,q.z-P.z)<3.4)return 2.2;}
    for(i=0;i<WANT.police.length;i++){c=WANT.police[i];
      if(!c.dead&&Math.abs(c.v)<6&&Math.hypot(c.x-P.x,c.z-P.z)<4.4)return 2.2;}
  }else{
    for(i=0;i<WANT.cops.length;i++){q=WANT.cops[i];if(q.down<=0&&Math.hypot(q.x-P.x,q.z-P.z)<1.7)return 1.3;}
  }
  return 0;
}
function bustBar(k){
  var b=$('bustBar');
  if(!b){
    if(!k)return;
    b=xtEl('div','bustBar');xtEl('span',null,null,b);xtEl('em',null,null,xtEl('i',null,null,b));
  }
  b.classList.toggle('show',k>0);
  if(k>0){
    b.firstChild.textContent=local('الشرطة بتقبض عليك… اهرب!','You are being arrested. Move!');
    b.querySelector('em').style.transform='scaleX('+Math.min(1,k)+')';
  }
}
function bustTick(dt){
  if(BUST.freeze>0){
    BUST.freeze-=dt;
    if(BUST.freeze<=0)bustRelease();
    return;
  }
  if(!xtLive()||!WANT.stars||HP.dead||INDOOR||PTRIDE||sprint||!elOverlay.classList.contains('hide')){
    BUST.t=0;bustBar(0);return;
  }
  var need=bustNear();
  if(need){
    BUST.t+=dt/need;
    if(BUST.t>=1){bustNow();return;}
  }else BUST.t=Math.max(0,BUST.t-dt*1.6);
  bustBar(BUST.t);
}
function bustNow(){
  BUST.t=0;BUST.freeze=3.0;
  BUST.fine=Math.min(Math.max(0,G.money),100+150*WANT.stars);
  releaseControls();bustBar(0);
  if(P.car)P.car.v=0;
  P.sp=0;HP.inv=5;
  if(typeof misEnd==='function')misEnd(false,local('اتقبض عليك · الشغل ضاع','Busted · the job is off'));
  document.body.classList.add('busted');
  xtBanner(local('اتقبض عليك!','BUSTED'),
    local('غرامة $'+BUST.fine,'$'+BUST.fine+' fine'),'police',3000);
}
/* the nearest free lane to the station exit, for the car he was arrested in */
function bustParkSpot(s){
  var rx=Math.round(s.x/SP)*SP, rz=Math.round(s.z/SP)*SP, best=null, bd=1e9, i, k;
  var offs=[0,5,-5,10,-10,16,-16];
  for(i=0;i<offs.length;i++){
    var tries=[[rx+3.4,s.z+offs[i],0],[rx-3.4,s.z+offs[i],Math.PI],[s.x+offs[i],rz+3.4,-Math.PI/2],[s.x+offs[i],rz-3.4,Math.PI/2]];
    for(k=0;k<tries.length;k++){
      var x=tries[k][0], z=tries[k][1], d=Math.hypot(x-s.x,z-s.z);
      if(d>=bd||d<2.5||vehBlocked(x,z,1.4)||onWater(x,z)||carAt(x,z,3.6))continue;
      best={x:x,z:z,yaw:tries[k][2]};bd=d;
    }
  }
  return best;
}
/* a chase that ends this way still marks the street, as one that times out does */
function xtAftermath(){if(typeof markHot==='function'&&WANT.wasActive){markHot();WANT.wasActive=false;}}
/* calls still being made would bring the stars straight back */
function xtDropCalls(){
  for(var i=0;i<CALLS.length;i++)if(CALLS[i].ped&&CALLS[i].ped.mode==='calling')CALLS[i].ped.mode='walk';
  CALLS.length=0;
}
function bustRelease(){
  BUST.freeze=0;
  document.body.classList.remove('busted');
  var car=P.car;
  if(car){forceOnFoot();car.kind='parked';car.parked=true;car.v=0;}
  if(DRV.on)drvToggle();
  xtAftermath();
  WANT.heat=0;WANT.stars=0;WANT.quiet=0;WANT.searching=false;showStars();clearPolice();xtDropCalls();
  /* out of the station he was taken to, on the pavement in front of it, and only if there is no
     station at all does he fall back to the old downtown spot */
  var s=(typeof POLICE_AT!=='undefined'&&POLICE_AT)?{x:POLICE_AT.x+POLICE_AT.nx*1.4,z:POLICE_AT.z+POLICE_AT.nz*1.4,ry:Math.atan2(-POLICE_AT.nx,-POLICE_AT.nz)}:downtownSpot();
  P.x=s.x;P.z=s.z;P.ry=s.ry;P.y=groundY(P.x,P.z);P.baseY=P.y;P.jy=0;P.air=false;P.sp=0;
  cam.yaw=P.ry+Math.PI;cam.init=false;
  if(car){
    var p=bustParkSpot(s);
    if(p){car.x=p.x;car.z=p.z;car.yaw=p.yaw;}
  }
  G.money-=BUST.fine;updMoney();
  HP.inv=2.6;
  save();
  toast(car?local('خرجت من القسم. عربيتك جنبك.','Released. Your car is parked close by.'):
    local('خرجت من القسم.','Released.'));
}
/* the world holds still around him while the banner is up */
var _bustUpdatePlayer=updatePlayer;
updatePlayer=function(dt){if(BUST.freeze>0)return;_bustUpdatePlayer(dt);};
var _bustWantedTick=wantedTick;
wantedTick=function(dt){if(BUST.freeze>0){WANT.blink+=dt;return;}_bustWantedTick(dt);};
var _bustHpTick=hpTick;
hpTick=function(dt){if(BUST.freeze<=0)_bustHpTick(dt);bustTick(dt);};
