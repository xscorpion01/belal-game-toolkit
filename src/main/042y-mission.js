/* ============================ the first real mission ============================
   A job with an objective, a marker, a clock, a fail state and a payoff. Everything it uses is
   already in the game - the waypoint and its arrow, the task chip, the parked cars, the shops as
   destinations on real streets - so this is the wiring that turns free roam into something that
   asks him to do a thing. */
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

var MIS={on:false,step:0,t:0,limit:0,car:null,from:null,to:null,pay:350,cool:0,offers:0};
function misDist(x,z){var p=(typeof cityPos==='function')?cityPos():{x:P.x,z:P.z};return Math.hypot(p.x-x,p.z-z);}
function misStart(){
  if(MIS.on)return false;
  /* the pickup is a real parked car on a real street; the drop is a shop door a few streets
     away, so the drive is on roads the player already knows how to use */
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
  MIS.on=true;MIS.step=1;MIS.t=0;MIS.limit=150;MIS.car=car;
  MIS.from={x:car.x,z:car.z};MIS.to={x:best.x,z:best.z,key:best.key};
  setWaypoint(MIS.from.x,MIS.from.z,t('misGoPick'),true);
  setTask(t('misTitle')+' · '+t('misGoPick'));
  toast(t('misTitle'));
  return true;
}
function misEnd(ok,why){
  if(!MIS.on)return;
  MIS.on=false;MIS.step=0;MIS.car=null;
  clearWaypoint(true);
  setTask('');
  /* the offer comes back after a beat either way: a job that can only happen once is a demo,
     and a job that ends without the chip clearing leaves him holding a task he cannot finish */
  MIS.cool=ok?18:10;
  if(ok){
    G.money+=MIS.pay;updMoney();save();
    toast(t('misDone')+' · '+t('misPay')+MIS.pay);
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
    if(!MIS.car||MIS.car.dead){misEnd(false,t('misWrecked'));return;}
    if(misDist(MIS.from.x,MIS.from.z)<7){
      MIS.step=2;
      /* no waypoint here on purpose: the car is at his feet, and a route set to something four
         metres away is cancelled by the arrival check the moment it is set. the marker column
         points at the car instead. */
      clearWaypoint(true);
      setTask(t('misTitle')+' · '+t('misGetIn'));
    }
    return;
  }
  if(MIS.step===2){
    if(!MIS.car||MIS.car.dead){misEnd(false,t('misWrecked'));return;}
    if(P.car&&P.car===MIS.car){
      MIS.step=3;MIS.t=0;
      setWaypoint(MIS.to.x,MIS.to.z,t('misDeliver'),true);
      setTask(t('misTitle')+' · '+t('misDeliver'));
    }
    return;
  }
  if(MIS.step===3){
    if(!MIS.car||MIS.car.dead||(MIS.car.dmg||0)>0.95){misEnd(false,t('misWrecked'));return;}
    if(MIS.limit>0&&MIS.t>MIS.limit){misEnd(false,t('misTimeUp'));return;}
    if(P.car===MIS.car&&misDist(MIS.to.x,MIS.to.z)<8){misEnd(true);return;}
    var left=Math.max(0,Math.ceil(MIS.limit-MIS.t));
    /* he can climb into any car he likes, but the job is that car: say so rather than leaving the
       chip asking for something the car he is sitting in cannot satisfy */
    var wrong=(P.car&&P.car!==MIS.car);
    setTask(t('misTitle')+' · '+(wrong?t('misWrongCar'):t('misDeliver'))+' · '+left+'s');
  }
}
/* the objective marker: a pulsing blue column where he has to be next */
function misMarker(){
  if(!MIS.on)return;
  var x,z;
  if(MIS.step===1){x=MIS.from.x;z=MIS.from.z;}
  else if(MIS.step===2){x=MIS.car.x;z=MIS.car.z;}
  else if(MIS.step===3){x=MIS.to.x;z=MIS.to.z;}
  else return;
  var tt=performance.now()*0.001, y=groundY(x,z), pulse=0.5+0.5*Math.sin(tt*3);
  DYN.box(x,y+1.4+pulse*0.5,z,1.0,1.0,1.0,tt*1.4,0.30,0.80,1.0,0.45);
  DYN.box(x,y+0.22,z,1.8,0.44,1.8,0,0.22,0.55,0.95,0.25);
}
