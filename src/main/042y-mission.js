/* ============================ the jobs ============================
   Two shapes, not one repeated: carry a car across town, or grab a bag and run it back
   against a tighter clock. Everything they use is already in the game - the waypoint and its
   arrow, the task chip, the parked cars, the shops as destinations on real streets - so this is
   the wiring that turns free roam into something that asks him to do a thing. */
STR.ar.misTitle='شغل: وصّل العربية';
STR.en.misTitle='Job: deliver the car';
STR.ar.misGoPick='روح للعربية';
STR.en.misGoPick='Get to the car';
STR.ar.misGetIn='اركب العربية';
STR.en.misGetIn='Get in the car';
STR.ar.misDeliver='وصّلها';
STR.en.misDeliver='Deliver it';
STR.ar.misDone='تم الشغل';
STR.en.misDone='Job done';
STR.ar.misTimeUp='الوقت خلص';
STR.en.misTimeUp='Out of time';
STR.ar.misWrecked='العربية باظت';
STR.en.misWrecked='The car is wrecked';
STR.ar.misWrongCar='دي مش العربية · ارجع للعربية';STR.en.misWrongCar='Wrong car · get back to it';
STR.ar.misPay='+$';
STR.en.misPay='+$';
/* the pickup: no car to fetch, just a bag with a clock on it */
STR.ar.misTitle2='شغل: هات الشنطة';
STR.en.misTitle2='Job: the pickup';
STR.ar.misGoBag='روح للشنطة';
STR.en.misGoBag='Get to the bag';
STR.ar.misGotBag='خدت الشنطة · اجرى بيها';
STR.en.misGotBag='Bag in hand · run it back';
STR.ar.misDropBag='وصّل الشنطة';
STR.en.misDropBag='Drop the bag';
/* the chase: a car that does not want to be caught */
STR.ar.misTitle3='شغل: لحّق العربية';
STR.en.misTitle3='Job: the chase';
STR.ar.misClose='قرّب منها';
STR.en.misClose='Close the gap';
STR.ar.misGotAway='العربية هربت';
STR.en.misGotAway='It got away';

var MIS={distPay:true,on:false,step:0,kind:'car',title:'',t:0,limit:0,car:null,target:null,from:null,to:null,pay:350,cool:0,offers:0,force:null,tight:70};
function misDist(x,z){var p=(typeof cityPos==='function')?cityPos():{x:P.x,z:P.z};return Math.hypot(p.x-x,p.z-z);}
function misPickCar(){
  var cand=[],sh=(typeof shops!=='undefined')?shops:[];
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(c.kind!=='parked'||c.pt||c.boat||c.police||c.dead)continue;
    cand.push(c);
    if(cand.length>40)break;
  }
  if(!cand.length||!sh.length)return false;
  var car=cand[Math.floor(Math.random()*cand.length)];
  var best=null,bd=1e9;
  for(var s=0;s<sh.length;s++){
    var d=Math.hypot(sh[s].x-car.x,sh[s].z-car.z);
    if(d>180&&d<420&&d<bd){bd=d;best=sh[s];}
  }
  if(!best)return false;
  MIS.car=car;MIS.from={x:car.x,z:car.z};MIS.to={x:best.x,z:best.z,key:best.key};
  return true;
}
function misPickBag(){
  var sh=(typeof shops!=='undefined')?shops:[];
  if(sh.length<2)return false;
  var me=(typeof cityPos==='function')?cityPos():{x:P.x,z:P.z};
  /* the bag is a couple of streets away, and the drop is a short run from it: close enough
     that seventy seconds is a real clock and not a formality */
  var from=null,bd=1e9;
  for(var i=0;i<sh.length;i++){
    var d=Math.hypot(sh[i].x-me.x,sh[i].z-me.z);
    if(d>90&&d<300&&d<bd){bd=d;from=sh[i];}
  }
  if(!from)return false;
  var to=null,td=1e9;
  for(var j=0;j<sh.length;j++){
    var dd=Math.hypot(sh[j].x-from.x,sh[j].z-from.z);
    if(dd>110&&dd<320&&dd<td){td=dd;to=sh[j];}
  }
  if(!to)return false;
  MIS.car=null;MIS.from={x:from.x,z:from.z,key:from.key};MIS.to={x:to.x,z:to.z,key:to.key};
  return true;
}
function misPickChase(){
  /* a car already driving the street, close enough to see and far enough to be worth chasing:
     it keeps its own lane and its own route, so nothing new has to be driven for it */
  var me=(typeof cityPos==='function')?cityPos():{x:P.x,z:P.z};
  var best=null,bd=1e9,slow=null,sd=1e9;
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(c.kind!=='traffic'||c.dead||c.knock||c.boat)continue;
    var d=Math.hypot(c.x-me.x,c.z-me.z);
    if(d<55||d>170)continue;
    /* a car sitting in a jam is not a chase: prefer one that is actually driving */
    if((c.v||0)>1.5){if(d<bd){bd=d;best=c;}}
    else if(d<sd){sd=d;slow=c;}
  }
  if(!best)best=slow;
  if(!best)return false;
  MIS.car=null;MIS.target=best;MIS.from={x:best.x,z:best.z};MIS.to=null;
  return true;
}
function misStart(){
  if(MIS.on)return false;
  var pick=MIS.offers%3;
  var kind=MIS.force||(pick===1?'car':(pick===2?'pickup':'chase'));
  MIS.force=null;
  if(kind==='car'){
    if(!misPickCar())return false;
    MIS.title=t('misTitle');MIS.limit=150;MIS.pay=350;
    setWaypoint(MIS.from.x,MIS.from.z,t('misGoPick'),true);
    setTask(MIS.title+' · '+t('misGoPick'));
  }else if(kind==='pickup'){
    if(!misPickBag())return false;
    /* the bag run pays more: the clock is tighter and it starts the moment he picks it up,
       so paying both the same would teach him there is no reason to prefer one */
    MIS.title=t('misTitle2');MIS.limit=0;MIS.pay=500;
    setWaypoint(MIS.from.x,MIS.from.z,t('misGoBag'),true);
    setTask(MIS.title+' · '+t('misGoBag'));
  }else{
    if(!misPickChase())return false;
    /* no waypoint on a moving car: it would be drawn to where the car was. the marker column
       rides with it and the chip carries the distance instead */
    MIS.title=t('misTitle3');MIS.limit=90;MIS.pay=450;
    clearWaypoint(true);
    setTask(MIS.title+' · '+t('misClose'));
  }
  MIS.on=true;MIS.step=1;MIS.kind=kind;MIS.t=0;
  toast(MIS.title);
  return true;
}
function misEnd(ok,why){
  if(!MIS.on)return;
  MIS.on=false;MIS.step=0;MIS.car=null;
  /* hand the car back to the street at the speed it had before the job */
  if(MIS.target){MIS.target.cruise=12;MIS.target=null;}
  clearWaypoint(true);
  setTask('');
  /* the offer comes back after a beat either way: a job that can only happen once is a demo,
     and a job that ends without the chip clearing leaves him holding a task he cannot finish */
  MIS.cool=ok?18:10;
  if(ok){
    /* the more he works, the better the jobs pay: a small bonus every five, capped, so the loop
       has a direction instead of paying the same forever */
    G.jobs=(G.jobs||0)+1;
    var bonus=Math.min(150,25*Math.floor(G.jobs/5));
    var paid=MIS.pay+bonus;
    if(MIS.distPay){
      var di=(MIS.to?distAt(MIS.to.x,MIS.to.z):-1);
      var mult=(di>=0)?DIST[di].pay:1;
      paid=Math.round(MIS.pay*mult)+bonus;
    }
    MIS.lastPay={base:MIS.pay,bonus:bonus,mult:(MIS.distPay?(MIS.to&&distAt(MIS.to.x,MIS.to.z)>=0?DIST[distAt(MIS.to.x,MIS.to.z)].pay:1):1),distPay:!!MIS.distPay,paid:paid};
    G.money+=paid;updMoney();save();
    toast(t('misDone')+' · '+t('misPay')+paid+(bonus?' · '+G.jobs:''));
  }else{
    toast(why||t('misTimeUp'));
  }
}
function updateMission(dt){
  if(!MIS.on){
    /* offered again after every job, win or lose, once he is back on his feet */
    if(MIS.cool>0)MIS.cool-=dt;
    if(MIS.cool<=0&&started&&!QP.on&&!STORY.on&&!INDOOR&&elOverlay.classList.contains('hide')){
      MIS.t=0;MIS.offers++;misStart();
    }
    return;
  }
  MIS.t+=dt;
  if(MIS.step===1){
    if(MIS.kind==='car'){
      if(!MIS.car||MIS.car.dead){misEnd(false,t('misWrecked'));return;}
      if(misDist(MIS.from.x,MIS.from.z)<7){
        MIS.step=2;
        /* no waypoint here on purpose: the car is at his feet, and a route set to something four
           metres away is cancelled by the arrival check the moment it is set. the marker column
           points at the car instead. */
        clearWaypoint(true);
        setTask(MIS.title+' · '+t('misGetIn'));
      }
      return;
    }
    if(MIS.kind==='chase'){
      if(!MIS.target||MIS.target.kind!=='traffic'||MIS.target.dead){misEnd(false,t('misGotAway'));return;}
      if(MIS.limit>0&&MIS.t>MIS.limit){misEnd(false,t('misGotAway'));return;}
      var gap=misDist(MIS.target.x,MIS.target.z);
      if(gap<10){misEnd(true);return;}
      /* if the car it picked has stalled at a light or behind a jam, get it moving again:
         a target that stands still is a pickup, not a chase */
      MIS.stall=(MIS.target.v||0)<0.5?(MIS.stall||0)+dt:0;
      if(MIS.stall>1.2){MIS.target.v=8.0;MIS.stall=0;}
      /* the street answers back: a car being chased floors it. the traffic sim already drives
         each car up to its own cruise speed, so the job raises that instead of fighting it */
      if(MIS.target.cruise===undefined)MIS.target.cruise=12;
      var want=gap<32?20:(gap<70?17:12);
      if(want>MIS.target.cruise)MIS.target.cruise=want;
      setTask(MIS.title+' · '+t('misClose')+' · '+Math.round(gap)+'م');
      return;
    }
    /* the pickup: walk or drive to the bag, then the clock starts on the way back */
    if(misDist(MIS.from.x,MIS.from.z)<6){
      MIS.step=2;MIS.t=0;MIS.limit=MIS.tight;
      setWaypoint(MIS.to.x,MIS.to.z,t('misDropBag'),true);
      setTask(MIS.title+' · '+t('misDropBag')+' · '+MIS.limit+'s');
      toast(t('misGotBag'));
    }
    return;
  }
  if(MIS.step===2){
    if(MIS.kind==='car'){
      if(!MIS.car||MIS.car.dead){misEnd(false,t('misWrecked'));return;}
      if(P.car&&P.car===MIS.car){
        MIS.step=3;MIS.t=0;
        setWaypoint(MIS.to.x,MIS.to.z,t('misDeliver'),true);
        setTask(MIS.title+' · '+t('misDeliver'));
      }
      return;
    }
    if(MIS.limit>0&&MIS.t>MIS.limit){misEnd(false,t('misTimeUp'));return;}
    if(misDist(MIS.to.x,MIS.to.z)<8){misEnd(true);return;}
    var left=Math.max(0,Math.ceil(MIS.limit-MIS.t));
    setTask(MIS.title+' · '+t('misDropBag')+' · '+left+'s');
    return;
  }
  if(MIS.step===3){
    if(!MIS.car||MIS.car.dead||(MIS.car.dmg||0)>0.95){misEnd(false,t('misWrecked'));return;}
    if(MIS.limit>0&&MIS.t>MIS.limit){misEnd(false,t('misTimeUp'));return;}
    if(P.car===MIS.car&&misDist(MIS.to.x,MIS.to.z)<8){misEnd(true);return;}
    var left3=Math.max(0,Math.ceil(MIS.limit-MIS.t));
    /* he can climb into any car he likes, but the job is that car: say so rather than leaving the
       chip asking for something the car he is sitting in cannot satisfy */
    var wrong=(P.car&&P.car!==MIS.car);
    setTask(MIS.title+' · '+(wrong?t('misWrongCar'):t('misDeliver'))+' · '+left3+'s');
  }
}
/* the objective marker: a pulsing blue column where he has to be next */
function misMarker(){
  if(!MIS.on)return;
  var x,z;
  if(MIS.kind==='chase'){if(!MIS.target)return;x=MIS.target.x;z=MIS.target.z;}
  else if(MIS.step===1){x=MIS.from.x;z=MIS.from.z;}
  else if(MIS.step===2&&MIS.kind==='car'){x=MIS.car.x;z=MIS.car.z;}
  else if(MIS.step===2){x=MIS.to.x;z=MIS.to.z;}
  else if(MIS.step===3){x=MIS.to.x;z=MIS.to.z;}
  else return;
  var tt=performance.now()*0.001, y=groundY(x,z), pulse=0.5+0.5*Math.sin(tt*3);
  DYN.box(x,y+1.4+pulse*0.5,z,1.0,1.0,1.0,tt*1.4,0.30,0.80,1.0,0.45);
  DYN.box(x,y+0.22,z,1.8,0.44,1.8,0,0.22,0.55,0.95,0.25);
  /* the bag itself, so there is something to pick up and not just a light on the pavement */
  if(MIS.kind==='pickup'&&MIS.step===1)DYN.box(x,y+0.26,z,0.46,0.52,0.30,tt*0.7,0.52,0.34,0.16,0.95);
}

/* ---------------- districts ----------------
   four quarters with names and a reason to cross between them: the south pays best because it is
   the far side of the map, the east pays least because it is on top of everything. the modifier
   is applied to the job's own pay and the loyalty bonus is added after it, so the two never
   multiply each other. */
var DIST=[
  {n:'الحي الشمالي',e:'North district',x0:-9999,x1:9999,z0:-9999,z1:-150,pay:1.00},
  {n:'الحي الجنوبي',e:'South district',x0:-9999,x1:9999,z0:150,z1:9999,pay:1.15},
  {n:'الحي الشرقي',e:'East district',x0:150,x1:9999,z0:-150,z1:150,pay:0.95},
  {n:'الحي الغربي',e:'West district',x0:-9999,x1:-150,z0:-150,z1:150,pay:1.10},
  {n:'وسط البلد',e:'Downtown',x0:-150,x1:150,z0:-150,z1:150,pay:1.05}
];
var DIST_NOW=-1;
function distAt(x,z){
  for(var i=0;i<DIST.length;i++){
    var d=DIST[i];
    if(x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1)return i;
  }
  return -1;
}
function updateDistrict(){
  var p=(typeof cityPos==='function')?cityPos():{x:P.x,z:P.z};
  var i=distAt(p.x,p.z);
  if(i===DIST_NOW)return;
  DIST_NOW=i;
  if(i>=0&&typeof started!=='undefined'&&started)toast(local(DIST[i].n,DIST[i].e));
}
