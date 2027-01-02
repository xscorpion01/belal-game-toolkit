/* ================= act 1, mission 1: a super ride ================= */
var A1M1_LINES=[
 {s:"app",ar:"طلب جديد. راكب واحد. من شارع تسعة لكورنيش النيل.",en:"New request. One passenger. Street 9 to the Nile Corniche."},
 {s:"yazan",ar:"كورنيش؟ تمام. ده أحسن مشوار النهاردة.",en:"Corniche? Good. Best run of the day."},
 {s:"app",ar:"الراكب مستنيك. دقيقتين.",en:"Passenger is waiting. Two minutes."},
 {s:"yazan",ar:"الساعة حداشر بالليل... مين بيمشي على الكورنيش دلوقتي؟",en:"Eleven at night... who walks the Corniche now?"},
 {s:"app",ar:"الراكب: تيا. تقييم أربعة فاصل تسعة.",en:"Passenger: Tia. Rating 4.9."},
 {s:"yazan",ar:"أربعة وتسعة؟ يارب تكون بتتكلم كلام مفهوم.",en:"4.9? Hope she talks sense."},
 {s:"tia",ar:"إنت يزن؟",en:"You Yazan?"},
 {s:"yazan",ar:"أيوه. إنت تيا؟",en:"Yes. You Tia?"},
 {s:"tia",ar:"لأ، أنا سلمى. تيا بتبعتني.",en:"No, I am Salma. Tia sends me."},
 {s:"yazan",ar:"...طيب. اقفلي الباب بالراحة، الباب ده تعبان.",en:"...Okay. Close it gently, that door is tired."},
 {s:"tia",ar:"معلش. ده بقاله كام سنة؟",en:"Sorry. How old is it?"},
 {s:"yazan",ar:"أكتر مني.",en:"Older than me."},
 {s:"tia",ar:"يعني أقدم منك؟ ده بيشرح كتير.",en:"So it is older than you? That explains a lot."},
 {s:"yazan",ar:"إحنا لسه في أول دقيقة.",en:"We are one minute in."},
 {s:"tia",ar:"أنا ببدأ بدري.",en:"I start early."},
 {s:"app",ar:"مكالمة واردة.",en:"Incoming call."},
 {s:"tia",ar:"ألو؟ أيوه يا فندم، أنا في الطريق. لأ، مفيش تأخير خالص. تمام. معالي الوزير عارف.",en:"Hello? Yes sir, I am on my way. No, no delay at all. Fine. His Excellency knows."},
 {s:"yazan",ar:"...معالي الوزير.",en:"...His Excellency."},
 {s:"tia",ar:"لأ يا فندم، الملف على مكتب سيادته من الصبح. أيوه. تمام.",en:"No sir, the file has been on his desk since morning. Yes. Fine."},
 {s:"yazan",ar:"أنا بوصّل وزيرة ومش واخد بالي.",en:"I am driving a minister and did not notice."},
 {s:"tia",ar:"آسفة. الشغل.",en:"Sorry. Work."},
 {s:"yazan",ar:"وزير؟",en:"A minister?"},
 {s:"tia",ar:"مش وزير.",en:"Not a minister."},
 {s:"yazan",ar:"إنت لسه بتقولي معالي الوزير.",en:"You just said His Excellency."},
 {s:"tia",ar:"ده أسلوب كلام. بابا بيقول كده لما بيكلم حد مهم.",en:"It is a way of talking. Dad says it when he is on with someone important."},
 {s:"yazan",ar:"وبابا بيعرف الوزير؟",en:"And dad knows the minister?"},
 {s:"tia",ar:"بابا بيعرف كل الناس. ده شغله.",en:"Dad knows everyone. It is his job."},
 {s:"yazan",ar:"...تمام.",en:"...Okay."},
 {s:"app",ar:"وصلت الوجهة.",en:"Arrived at destination."},
 {s:"tia",ar:"خلاص، هنا كفاية.",en:"That is fine, here is enough."},
 {s:"yazan",ar:"الكورنيش كله هنا.",en:"The whole Corniche is here."},
 {s:"tia",ar:"أنا بحب أمشي آخر الشارع.",en:"I like walking the far end of the street."},
 {s:"yazan",ar:"بالليل؟",en:"At night?"},
 {s:"tia",ar:"بالليل أحسن. الهوا بارد والدنيا فاضية.",en:"Night is better. The air is cool and the street is empty."},
 {s:"yazan",ar:"خدي بالك من نفسك.",en:"Take care of yourself."},
 {s:"tia",ar:"إنت كمان. شكراً يا يزن.",en:"You too. Thanks, Yazan."},
 {s:"app",ar:"الرحلة اكتملت. الحساب: ثمانية عشر جنيه.",en:"Trip complete. Fare: eighteen pounds."},
 {s:"yazan",ar:"معالي الوزير...",en:"His Excellency..."},
 {s:"app",ar:"مكالمة واردة. الراكب: تيا.",en:"Incoming call. Passenger: Tia."},
 {s:"yazan",ar:"...نسيتي تليفونك.",en:"...You left your phone."},
];

/* ---- the scene player: letterbox, subtitles, audio, tap to skip ---- */
var STORY={on:false,i:0,tia:null,t:0,lines:[],bx:0,bz:0,timer:0,el:null};
function storyEls(){
  if(STORY.el)return STORY.el;
  var mk=function(id,css){var d=document.createElement('div');d.id=id;d.style.cssText=css;document.body.appendChild(d);return d;};
  var top=mk('lbTop','position:fixed;left:0;right:0;top:0;height:0;background:#000;z-index:70;transition:height .3s ease;pointer-events:none');
  var bot=mk('lbBot','position:fixed;left:0;right:0;bottom:0;height:0;background:#000;z-index:70;transition:height .3s ease;pointer-events:none');
  var box=mk('subBox','position:fixed;left:8px;right:8px;bottom:14%;z-index:71;text-align:center;pointer-events:none;font-family:inherit');
  var ar=mk('subAr','display:inline-block;background:rgba(0,0,0,.58);color:#fff;font-size:19px;line-height:1.45;padding:7px 15px;border-radius:11px;direction:rtl;max-width:92%');
  var en=mk('subEn','display:block;margin-top:6px;color:#d3dae6;font-size:12px;text-shadow:0 1px 2px #000');
  box.appendChild(ar);box.appendChild(en);
  var skip=mk('storySkip','position:fixed;left:0;right:0;top:0;bottom:0;z-index:72;display:none');
  skip.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();storySkip();},true);
  STORY.el={top:top,bot:bot,box:box,ar:ar,en:en,skip:skip};
  return STORY.el;
}
function storyScene(i){ return i<6?1:(i<15?2:(i<28?3:(i<37?4:5))); }
function storyOn(){ return STORY.on; }
/* traffic must not drive through a dialogue. at storyStart every moving car is frozen and
   anything within 25 m of the scene is sent back down its lane out of shot; storyEnd puts
   every one of them back exactly where it was. */
function storyTrafficOff(){
  STORY.cars=[];
  var scene=QP.on?QP:STORY;
  var mx=scene.bx+1.5, mz=scene.bz+0.35;
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(c.kind!=='traffic'&&c.kind!=='desert'&&c.kind!=='parked')continue;
    if(c===P.car)continue;                     /* never move the player's own car */
    STORY.cars.push([c,c.v,c.pos,c.ax,c.line,c.dir,c.x,c.z]);
    var near=Math.hypot(c.x-mx,c.z-mz)<25;
    if(near&&c.parked){
      c.x+=60;c.z+=60;                          /* parked: shift it clear, restore on storyEnd */
    }else if(near){
      c.pos=c.dir>0?(-SPAN-25):(SPAN+25);       /* moving: back down its lane, out of shot */
      if(typeof syncTraffic==='function')syncTraffic(c);
    }
    c.v=0;
  }
}
function storyTrafficOn(){
  if(!STORY.cars)return;
  for(var i=0;i<STORY.cars.length;i++){
    var r=STORY.cars[i],c=r[0];
    c.v=r[1];c.pos=r[2];c.ax=r[3];c.line=r[4];c.dir=r[5];c.x=r[6];c.z=r[7];
    if(typeof syncTraffic==='function'&&c.kind!=='parked')syncTraffic(c);
  }
  STORY.cars=null;
}
function storyStart(){
  var E=storyEls();
  /* A1M1 is the same night as A1M0 and A1M2: the clock is pinned here too, or the ride plays in
     broad daylight while the line says eleven at night. */
  if(typeof TOD!=='undefined'){
    STORY.todWas=TOD;STORY.todRateWas=TOD_RATE;
    TOD=23.10;TOD_RATE=0;
    if(typeof todUpdate==='function')todUpdate(0);
  }
  STORY.on=true;STORY.i=0;STORY.t=0;
  STORY.bx=P.x;STORY.bz=P.z;
  P.ry=0;                                  /* he faces the kerb where she is standing */
  E.top.style.height='9%';E.bot.style.height='9%';
  /* the HUD and the floating labels are gameplay furniture: in a cutscene they sit on top of
     the shot and the subtitle. hidden by name, restored on storyEnd. */
  releaseControls();
  STORY.hud=[];
  ['hud','labels','fps','reticle','acts','dpad','drvL','drvR','stickZone','stickBase','driveMeter','musicBtn','rideAction'].forEach(function(id){
    var el=document.getElementById(id);
    if(el){STORY.hud.push([el,el.style.display]);el.style.display='none';}
  });
  E.skip.style.display='block';sceneButtons(true);
  E.ar.textContent='';E.en.textContent='';
  STORY.tia=storyTia();
  storyTrafficOff();
  if(typeof qpClearWalkers==='function')qpClearWalkers(STORY.bx,STORY.bz);
  storyLine(0);
}
function storyTia(){
  var t={p:{half:0},t:0,dir:1,v:0,hold:true,col:[0.10,0.10,0.13],sz:0.95,tint:0.5,
         x:STORY.bx+3.1,z:STORY.bz+1.7,yaw:2.70,ph:0};
  t._look={skin:[0.94,0.81,0.68],hair:[0.90,0.78,0.47],build:0};   /* fair toward beige, blonde */
  t.eye=[0.28,0.50,0.76];        /* blue */
  t.fem=1;
  t.col=[0.07,0.07,0.09];        /* black tee */
  t.tr=[0.60,0.66,0.78];         /* light wash jeans */
  if(typeof qpPavement==='function'){var pv=qpPavement(t.x,t.z);t.x=pv.x;t.z=pv.z;}
  t.yaw=Math.atan2(STORY.bx-t.x,STORY.bz-t.z);   /* she looks at him, not at the wall */
  peds.push(t);
  return t;
}
function storyLine(i){
  var E=STORY.el;
  if(i>=A1M1_LINES.length){storyEnd();return;}
  STORY.i=i;
  var L=A1M1_LINES[i], key='l'+('0'+(i+1)).slice(-2);
  /* cut to the face of whoever is speaking, the way the player does it for the later scenes:
     him for his line, her for hers, and on him for the app's own line */
  /* the taxi has its own rig now: his lines are shot through the windscreen from the bonnet,
     hers from the pavement. */
  if(typeof qpShotAt==='function'){
    STORY.free=1;
    STORY.who=L.s;
    /* every line moves the lens, so the sweep is re-armed for each one */
    if(typeof QP!=='undefined')QP.swept=0;
    if(L.s==='app'){
      /* the app's line is the phone: put it in his hand and shoot it */
      var ph=(typeof qpPhoneInCar==='function')?qpPhoneInCar():null;
      if(ph&&typeof qpProp==='function')qpProp(ph.x,ph.y,ph.z,'phone');
      if(typeof qpScreenShow==='function')qpScreenShow(L.ar);
      if(typeof qpShotAtProp==='function'&&typeof QP_PROP!=='undefined'&&QP_PROP)qpShotAtProp();
      else qpShotAt('yazan');
    }else{
      if(typeof qpPropClear==='function')qpPropClear();
      if(typeof qpScreenHide==='function')qpScreenHide();
      qpShotAt(L.s==='tia'?'tia':'yazan');
    }
  }
  E.ar.textContent=L.ar; E.en.textContent=L.en;
  var d=A1M1_DUR[key]||3;
  clearTimeout(STORY.timer);
  try{
    if(STORY.au){STORY.au.pause();}
    STORY.au=new Audio((typeof A1M1_DATA!=='undefined'&&A1M1_DATA[key])||A1M1_AUDIO[key]);
    STORY.au.volume=1;
    STORY.au.play().catch(function(){});
  }catch(e){}
  STORY.timer=setTimeout(function(){ if(STORY.on)storyLine(STORY.i+1); }, Math.round(d*1000)+420);
}
function storySkip(){
  if(!STORY.on)return;
  if(STORY.au){try{STORY.au.pause();}catch(e){}}
  clearTimeout(STORY.timer);
  storyLine(STORY.i+1);
}
function storyEnd(){
  if(!STORY.on)return;
  sceneButtons(false);
  var E=STORY.el;STORY.on=false;QP.fov=null;
  clearTimeout(STORY.timer);
  if(STORY.au){try{STORY.au.pause();}catch(e){}STORY.au=null;}
  E.top.style.height='0';E.bot.style.height='0';
  E.ar.textContent='';E.en.textContent='';
  E.skip.style.display='none';
  (STORY.hud||[]).forEach(function(pr){pr[0].style.display=pr[1];});
  STORY.hud=null;
  /* she got out and left her phone on the seat: the next scene opens on it, so the prop is put
     where the seat is while the car is still there to hold it. */
  if(typeof qpProp==='function'&&typeof P!=='undefined'&&P.car){
    var pc=P.car, prx=Math.cos(pc.yaw), prz=-Math.sin(pc.yaw);
    qpProp(pc.x+prx*0.45,(typeof groundY==='function'?groundY(pc.x,pc.z):0)+0.70,pc.z+prz*0.45,'phone');
  }
  var actor=peds.indexOf(STORY.tia);
  if(actor!==-1)peds.splice(actor,1);
  STORY.tia=null;
  storyTrafficOn();
  if(typeof qpStaticRestore==='function'){try{qpStaticRestore();}catch(e){}}
  if(typeof qpRestoreWalkers==='function')qpRestoreWalkers();
  if(STORY.todWas!==undefined){TOD=STORY.todWas;TOD_RATE=STORY.todRateWas;STORY.todWas=undefined;
    if(typeof todUpdate==='function')todUpdate(0);}
  cam.init=false;
  /* A1M1 is the ride that A1M0 hands into; when it ends the story carries on to the phone, and
     the save says so before the phone rings: a closed tab between the ride and the call resumes
     at the call instead of sending him back out on the Corniche. */
  if(typeof G!=='undefined'&&G.story)G.story.sc='A1M2';
  if(typeof save==='function')save();
  if(!freeMode&&typeof qpAfterA1M1==='function')qpAfterA1M1();
}
function storyCam(sc,from,to,tgt,k){
  var a=from,b=to,x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,z=a[2]+(b[2]-a[2])*k;
  cam.ex=STORY.bx+x;cam.ey=y;cam.ez=STORY.bz+z;
  cam.tx=STORY.bx+tgt[0];cam.ty=tgt[1];cam.tz=STORY.bz+tgt[2];
  cam.init=true;
}
window.storyFree=function(ex,ey,ez,tx,ty,tz){STORY.free=1;cam.ex=ex;cam.ey=ey;cam.ez=ez;cam.tx=tx;cam.ty=ty;cam.tz=tz;cam.init=true;};
window.vergeProbe=function(){
  var t=STORY.tia; if(!t)return null;
  var x=t.x,z=t.z, ax=Math.abs(x-Math.round(x/SP)*SP), az=Math.abs(z-Math.round(z/SP)*SP);
  return {x:+x.toFixed(2),z:+z.toFixed(2),ax:+ax.toFixed(2),az:+az.toFixed(2),
    onRoad:onRoad(x,z),gy:+groundY(x,z).toFixed(3),RW2:RW2,BLK:BLK,SP:SP,
    hold:!!t.hold,mode:t.mode,px:+P.x.toFixed(2),pz:+P.z.toFixed(2),
    pax:+Math.abs(P.x-Math.round(P.x/SP)*SP).toFixed(2),paz:+Math.abs(P.z-Math.round(P.z/SP)*SP).toFixed(2)};
};
window.whoPos=function(){return {p:[+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2),+P.ry.toFixed(2)],t:STORY.tia?[+STORY.tia.x.toFixed(2),+STORY.tia.z.toFixed(2),+STORY.tia.yaw.toFixed(2)]:null};};
/* Dialogue is shot at eye height and close: the camera sits 2.5-3.2 m in front of whoever is
   speaking, a little off to one side so the other one's shoulder is in the frame, and looks at
   the speaker's head. The old hand-placed cameras were 5-8 m back and 1.6-2.9 m up, which framed
   the sky over their heads and made the pair fill a sixth of the frame. */
function storyCamSpk(i,sc,k){
  var L=A1M1_LINES[i]||{},tia=STORY.tia;
  if(L.s==='yazan'||L.s==='tia')STORY.spk=L.s;   /* the app's own lines hold the last speaker */
  var spk=(STORY.spk==='tia')?tia:P;
  var oth=(spk===tia)?P:tia;
  var ax=spk.x,az=spk.z,bx=oth.x,bz=oth.z;
  var dx=ax-bx,dz=az-bz,dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
  var px=-dz,pz=dx;
  var d=(sc===1?3.1:(sc===4?2.7:2.55));
  var off=(sc===1?0.35:0.42);
  var ex=ax+dx*d+px*off, ez=az+dz*d+pz*off;
  var hy=(spk===tia?1.50:1.54);
  cam.ex=ex;cam.ey=1.56;cam.ez=ez;
  cam.tx=ax;cam.ty=hy;cam.tz=az;
  cam.init=true;
}
function storyTick(dt){
  if(!STORY.on)return;
  /* she gets in at line ten and stays in the car: before that she is at the window, after it she
     is sitting beside him and the shot finds her there. */
  if(STORY.tia&&STORY.i>=9&&typeof P!=='undefined'&&P.car){
    /* she is inside now: a standing body parked on the seat sticks out through the roof, so she
       comes off the street for the rest of the ride and the cabin reads as occupied by the fact
       that she is no longer standing in the road. */
    STORY.tia.mode='gone';
  }else if(STORY.tia&&STORY.i<9&&STORY.tia.mode==='gone'){STORY.tia.mode='walk';}
  if(typeof qpSweepWalkers==='function'&&typeof STORY.bx==='number'){
    var sx=STORY.bx, sz=STORY.bz;
    if(typeof P!=='undefined'&&P.car){sx=P.car.x;sz=P.car.z;}
    qpSweepWalkers(sx,sz);
  }
  if(typeof qpApplyShot==='function')qpApplyShot();
  STORY.t+=dt;
  if(STORY.free)return;
  var i=STORY.i, sc=storyScene(i);
  var first=(sc===1?0:sc===2?6:sc===3?15:sc===4?28:37);
  var last =(sc===1?6:sc===2?15:sc===3?28:sc===4?37:40);
  var k=Math.max(0,Math.min(1,(i-first)/Math.max(1,last-first)));
  k=k*0.75+0.25*Math.min(1,STORY.t/6);      /* a slow drift even on one line */
  /* hand-placed per scene, as composed. two numbers only since the rule-based pass lost the
     composition: every camera at 1.55, and pulled 25% in toward its own target. */
  if(sc===1)storyCam(sc,[2.925,1.55,2.375],[2.55,1.55,2.075],[0,1.26,0.2],k);
  else if(sc===2)storyCam(sc,[2.075,1.55,-1.175],[1.625,1.55,-1.575],[1.25,1.50,0.55],k);
  else if(sc===3)storyCam(sc,[0.10,1.55,1.8625],[0.05,1.55,1.675],[1.25,1.38,0.55],k);
  else if(sc===4)storyCam(sc,[4.925,1.55,-3.125],[4.325,1.55,-2.675],[1.1,1.05,0.1],k);
  else cam.init=false;
}
/* the page's script scope is closed, so the story engine hands itself to window for testing
   and for the phone/UI to call it by name */
window.storyTiaMove=function(dx,dz){if(!STORY.tia)return null;STORY.tia.x+=dx;STORY.tia.z+=dz;return [STORY.tia.x,STORY.tia.z];};
window.storyDebug=function(){
  var t=STORY.tia, o={tia:t?{x:+t.x.toFixed(2),z:+t.z.toFixed(2),hold:!!t.hold,fem:!!t.fem,col:t.col,hair:t._look&&t._look.hair}:null,
    cam:{ex:+cam.ex.toFixed(2),ez:+cam.ez.toFixed(2),tx:+cam.tx.toFixed(2),tz:+cam.tz.toFixed(2)},near:[]};
  for(var i=0;i<peds.length;i++){var q=peds[i];var d=Math.hypot(q.x-cam.ex,q.z-cam.ez);
    if(d<7)o.near.push({d:+d.toFixed(2),x:+q.x.toFixed(1),z:+q.z.toFixed(1),hold:!!q.hold,fem:!!q.fem});}
  return o;
};
/* the way in. the engine was built and never wired to anything, so the only way to see the
   scene was a console. this is what the phone's story button calls. it refuses to start on top
   of a running scene, and storyEnd puts the HUD and the traffic back by itself. */
function storyPlay(){
  if(STORY.on){if(typeof toast==='function')toast(t('storyBusy'));return false;}
  if(typeof closePhone==='function')closePhone();
  if(typeof closeOverlay==='function')closeOverlay();
  storyStart();
  return true;
}
window.storyPlay=storyPlay;
window.STORY=STORY;window.storyStart=storyStart;window.storyLine=storyLine;
window.storySkip=storySkip;window.storyOn=storyOn;
window.A1M1_AUDIO=A1M1_AUDIO;window.A1M1_DUR=A1M1_DUR;window.A1M1_LINES=A1M1_LINES;
/* ================= driver mode =================
   The job the whole story is about: the app sends him a passenger, he drives to the kerb where
   they are standing, they get in, he drives them where they asked, and he is paid when they step
   out. Everything here rides on the systems that already exist - the phone for the switch, the
   hint and the E button for the two actions, the task chip for what he is meant to be doing. */
var DRV={on:false,st:null,ped:null,to:null,fare:0,name:'',cool:0,paid:0};

function drvDests(){
  var out=[],i;
  for(i=0;i<jobs.length;i++)out.push({name:t(JOB_INFO[jobs[i].key].name),x:jobs[i].x,z:jobs[i].z});
  for(i=0;i<mosques.length;i++)out.push({name:t('mosque'),x:mosques[i].x,z:mosques[i].z});
  for(i=0;i<shops.length;i+=7)out.push({name:t(shops[i].key),x:shops[i].x,z:shops[i].z});
  return out;
}
/* a person waiting at a kerb: the nearest pavement spot to him that is not inside anything */
// Find a reachable stop on the road, with the passenger on the pavement.
function rideStop(x,z,axis,side) {
  var road=Math.round((axis?x:z)/SP)*SP;
  var along=axis?z:x;
  if(Math.abs(road)>SPAN||Math.abs(along)>SPAN-8||Math.abs(along-Math.round(along/SP)*SP)<10)return null;
  var lane=road+side*3.1, kerb=road+side*(RW2+1.1);
  var px=axis?kerb:along,pz=axis?along:kerb;
  var rx=axis?lane:along,rz=axis?along:lane;
  if(vehBlocked(rx,rz,1.18)||onWater(rx,rz)||blocked(px,pz,.37)||onWater(px,pz))return null;
  return {x:rx,z:rz,px:px,pz:pz};
}
function drvKerbSpot(){
  var c=P.car,dx=Math.sin(c.yaw),dz=Math.cos(c.yaw),axis=Math.abs(dz)>=Math.abs(dx);
  var side=(axis?dz:-dx)>0?-1:1;
  for(var d=22;d<=75;d+=3){
    var p=rideStop(c.x+dx*d,c.z+dz*d,axis,side);
    if(p&&!carAt(p.x,p.z,2.6))return p;
  }
  for(var j=0;j<24;j++){
    var a=j*Math.PI/12;
    var spot=rideStop(c.x+Math.cos(a)*36,c.z+Math.sin(a)*36,j%2,side);
    if(spot&&Math.hypot(c.x-spot.x,c.z-spot.z)>12&&!carAt(spot.x,spot.z,2.6))return spot;
  }
}
/* The last request stays on the phone until the player chooses a route.
   On reload the toolkit rebuilds its state from the durable decision. */
var lastRide=null,lastSave=null,lastHour=0,lastShow=false;
function lastPending(){return !!(!freeMode&&lastRide&&lastRide.phase!=='done');}
function lastStop(place){
  if(!place)return null;
  var axis=Math.abs(place.nx)>.5;
  var side=(axis?place.nx:place.nz)>0?-1:1;
  for(var d=0;d<36;d+=3){
    for(var sign of [-1,1]){
      var p=rideStop(place.x+(axis?0:d*sign),place.z+(axis?d*sign:0),axis,side);
      if(p)return {x:p.x,z:p.z};
    }
  }
  return null;
}
function lastCar(loc){
  if(P.car&&(P.car.bike||P.car.dead))exitCar();
  if(!P.car){
    if(!shiftTaxi||shiftTaxi.dead){
      shiftTaxi={x:-194.9,z:-91,yaw:Math.PI,v:0,kind:'parked',parked:true,
        col:[1,.71,.1],variant:'taxi',coastTaxi:true};
      cars.push(shiftTaxi);
    }
    enterCar(shiftTaxi);
  }
  var valid=loc&&Number.isFinite(loc.x)&&Math.abs(loc.x)<550&&
    Number.isFinite(loc.z)&&Math.abs(loc.z)<550&&Number.isFinite(loc.yaw);
  shiftPark(P.car,valid?loc:{x:-194.9,z:-91,yaw:Math.PI});
  releaseControls();gearSet('D');
}
function lastName(){
  return lastRide.branch==='home'?local('البيت','Home'):local('الجامع الكبير','Grand mosque');
}
function lastPin(){
  var goal=lastRide.target;
  if(!goal)return;
  setWaypoint(goal.x,goal.z,lastName(),true);
  setTask(local('قف عند العلامة','Stop at the pin'));
}
function lastPrompt(){
  if(!lastPending()||QP.on||STORY.on)return;
  if(DRV.on||G.job||PTRIDE||INDOOR){
    toast(local('ارجع للشارع وخلّص الشغل الحالي الأول','Finish your current job and return to the street'));
    return;
  }
  if(lastRide.phase==='drive'){
    if(!P.car)lastCar(null);
    lastPin();return;
  }
  if(lastRide.phase==='scene'){lastScene();return;}
  releaseControls();
  var title=local('آخر مشوار','The last fare');
  var status=lastCardText();
  openOverlay('<section data-pause class="lastPanel">'+
    '<div class="ovh"><h2>'+title+'</h2><small>'+local('طلب مفتوح','Open request')+'</small></div>'+
    '<p>'+status+'</p><h3>'+local('الجامع الكبير ولا البيت؟','Grand mosque or home?')+'</h3>'+
    '<div class="courseList"><button class="big" id="finalMosque">'+local('الجامع الكبير','Grand mosque')+
    '</button><button class="big" id="finalHome">'+local('البيت','Home')+'</button></div>'+
    '<button class="big gray" id="finalLater">'+local('سيب الطلب مفتوح','Keep this request open')+'</button></section>');
  elOvCard.scrollTop=0;
  function choose(branch){
    if(!lastRide.answer(branch))return;
    closeOverlay();
    if(!P.car||P.car.bike)lastCar(null);
    lastPin();qpStoryHud();save();
    toast(local('قف عند العلامة عشان تكمّل','Come to a stop at your pin'));
  }
  $('finalMosque').onclick=function(){choose('mosque');};
  $('finalHome').onclick=function(){choose('home');};
  $('finalLater').onclick=function(){
    lastRide.defer();lastHour=TOD;closeOverlay();save();qpStoryHud();
    toast(local('الطلب محفوظ في التليفون','Request saved in your phone'));
  };
}
function lastScene(){
  if(QP.on||!lastRide||!lastRide.outcome)return;
  var home=lastRide.outcome.id==='home';
  if(P.car){P.car.v=0;exitCar();}
  if(home){
    var house=apartments[0];
    if(house){P.x=house.x;P.z=house.z;P.y=groundY(P.x,P.z);}
  }else{
    P.x=lastRide.target.x;P.z=lastRide.target.z;P.y=groundY(P.x,P.z);
  }
  clearWaypoint(true);setTask('');save();
  qpPlay(home?'END_HOME':'END_MOSQUE',null);
}
function lastStart(record){
  if(freeMode)return;
  if(INDOOR)exitInterior();
  G.story.sc='LastRide';
  var home=lastStop(apartments[0])||{x:-392.9,z:-217.75};
  var mosque=null,score=Infinity;
  for(var item of mosques){
    var dest=lastStop(item);
    if(!dest||dest.x<-160)continue;
    var error=Math.abs(Math.abs(dest.x+194.9)+Math.abs(dest.z+91)-300);
    if(error<score){score=error;mosque=dest;}
  }
  var spots={home:home,mosque:mosque||{x:-19.75,z:-201.1}};
  // Destinations come from this seeded map. Never accept arbitrary saved waypoints.
  lastRide=BelalLastRide.create(spots,record);
  if(lastRide.phase==='done'){G.story.sc=null;return;}
  if(lastRide.phase==='scene'){lastScene();return;}
  if(!record){TOD=BelalLastRide.dawnHour;todUpdate(0);}
  lastHour=TOD;
  lastCar(record&&record.car);
  if(lastRide.phase==='drive')lastPin();
  if(lastRide.phase==='waiting'&&shiftResume){resumeFare(shiftResume);shiftResume=null;}
  if(lastRide.phase==='choice')lastShow=true;
  qpStoryHud();save();
}
function lastComplete(){
  if(!lastPending())return;
  lastRide.finish();
  G.story.sc=null;
  var closed=lastRide.outcome.flags.requestClosed;
  var line=closed?local('تم الوصول · مشوار أبوك اكتمل','Arrived · Your father’s fare is complete'):
    local('رجعت البيت · الطلب لسه مفتوح','You went home · The request is still open');
  save();qpStoryHud();releaseControls();
  openOverlay('<section data-pause class="lastPanel ending">'+
    '<h2>'+local('آخر مشوار','The last fare')+'</h2><p>'+line+'</p>'+
    '<button id="returnAfter" class="big">'+local('كمّل في المدينة','Continue exploring')+'</button>'+
    '<button id="tryEnding" class="big gray">'+local('جرّب قرار تاني','Replay the choice')+'</button></section>');
  elOvCard.scrollTop=0;
  $('returnAfter').onclick=closeOverlay;
  $('tryEnding').onclick=function(){closeOverlay();lastStart(null);};
}
/* كارت الطلب المفتوح: الاسم بيفضل لحد الفجر التاني، وبعدها الكارت بيرجع
   زي ما يزن لقاه على التليفون — راكبة ومسافة، ومفيش اسم. (docs/14-act-three.md) */
var lastCardKey=null;
function lastCardText(){
  if(!lastRide)return '';
  return lastRide.gone()?local('راكبة واحدة. من شارع تسعة للجامع الكبير.','One passenger. From Street Nine to the Grand Mosque.')
                           :local('أمينة مستنية في القاعة.','Amina is waiting in the hall.');
}
function lastCardUpdate(){
  var show=!!(lastRide&&lastRide.phase==='waiting');
  var key=show?LANG+':'+lastRide.waited:'';
  if(lastCardKey===key)return;
  lastCardKey=key;
  $('storyChip').classList.toggle('openFare',show);
  $('lastCard').style.display=show?'block':'none';
  if(!show)return;
  $('lastLine').textContent=lastCardText();
  $('lastDawn').textContent=lastRide.waited?local('فجر ','Dawn ')+lastRide.waited:local('الليلة','Tonight');
}

function lastTick(dt){
  if(!lastPending()||QP.on||STORY.on)return;
  if(lastRide.phase==='waiting'&&BelalLastRide.crossedDawn(lastHour,TOD)){
    lastRide.dawn();save();qpStoryHud();
  }
  lastHour=TOD;
  if(lastRide.phase!=='drive'||INDOOR||PTRIDE)return;
  if(!WP)lastPin();
  if(lastRide.tick(dt,P.car)){lastScene();return;}
  if(P.car&&Math.hypot(P.car.x-lastRide.target.x,P.car.z-lastRide.target.z)<12)
    setTask(local('فرمل عند العلامة','Brake at the pin'));
}

var shiftResume=null, shiftTaxi=null, shiftPrompt=false;
function storyGate(){return !freeMode&&G.story&&G.story.sc==='A1M1';}
function shiftPark(car,pos){
  // Restore at a standstill. A different traffic light cycle may have put an NPC on this exact spot.
  var d, c=Math.cos(pos.yaw),s=Math.sin(pos.yaw);
  for(d=0;d<=32;d+=4){
    var x=pos.x-s*d,z=pos.z-c*d;
    if(vehBlocked(x,z,1.15)||onWater(x,z)||carAt(x,z,2.5))continue;
    car.x=x;car.z=z;car.yaw=pos.yaw;break;
  }
  car.v=0;
  P.x=car.x;P.z=car.z;P.ry=car.yaw;P.y=groundY(P.x,P.z);
  cam.yaw=P.ry+Math.PI;cam.pitch=.26;cam.dist=8.2;cam.init=false;
}
function resumeFare(saved){
  if(!saved||!P.car)return false;
  shiftPark(P.car,saved.car);
  startFare(saved);
  toast(local('كمّل مشوار '+saved.name,'Resumed trip with '+saved.name));
  return true;
}
function startShift(){
  if(!storyGate()||STORY.on||QP.on||INDOOR||PTRIDE||G.job)return false;
  if(!P.car||P.car.bike||P.car.dead){
    if(P.car)exitCar();
    if(!shiftTaxi||shiftTaxi.dead){
      var second=G.story.rides>0;
      shiftTaxi={x:-3.1,z:second?-46:-311,yaw:0,v:0,kind:'parked',parked:true,
        col:[1,.71,.1],variant:'taxi',coastTaxi:true};
      cars.push(shiftTaxi);
    }
    enterCar(shiftTaxi);
    shiftPark(shiftTaxi,{x:shiftTaxi.x,z:shiftTaxi.z,yaw:shiftTaxi.yaw});
  }
  if(G.story.rides>=2){STORY_FIRED=true;return storyPlay();}
  if(DRV.on){farePin();return true;}
  var restored=shiftResume;
  shiftResume=null;
  if(!resumeFare(restored))shiftPrompt=true;
  qpStoryHud();
  return true;
}
function offerShift(){
  if(!storyGate()||DRV.on||QP.on||STORY.on||!P.car||P.car.bike||G.job||PTRIDE)return;
  var second=G.story.rides===1;
  var from=drvKerbSpot(),to;
  if(!from)return drvRequest();
  // Give new drivers a clear first route running down the same avenue as their pickup.
  var axis=Math.abs(Math.cos(P.car.yaw))>.7, dir=(axis?Math.cos(P.car.yaw):Math.sin(P.car.yaw))>0?1:-1;
  for(var i=0;i<13&&!to;i++){
    var dist=(second?274:226)-i*6;
    to=rideStop(from.x+(axis?0:dir*dist),from.z+(axis?dir*dist:0),axis,axis?-dir:dir);
  }
  if(!to)return drvRequest();
  to.name=second?local('آخر الشارع','End of the avenue'):local('وسط البلد','Downtown');
  to.len=Math.round(Math.hypot(to.x-from.x,to.z-from.z));
  return presentFare(from,to,second?local('هدى','Hoda'):local('حسن','Hassan'),Math.round(20+to.len*.13));
}
function farePin(){
  var picking=DRV.st==='pickup', point=picking?DRV.from:DRV.to;
  var name=picking?DRV.name:DRV.to.name;
  setWaypoint(point.x,point.z,name,true);
  setTask(t(picking?'drvGoPick':'drvTakeTo')+' '+name);
}
function startFare(ride){
  if(DRV.on||!P.car||P.car.boat)return;
  parkJob();
  DRV.on=true;DRV.from=ride.from;DRV.to=ride.to;DRV.name=ride.name;DRV.fare=ride.fare;DRV.st=ride.st;
  if(DRV.st==='pickup'){
    var f=DRV.from;
    DRV.ped={p:{half:0},t:0,dir:1,v:0,hold:true,col:[.94,.57,.22],sz:1,tint:.45,
      x:f.px,z:f.pz,yaw:Math.atan2(f.x-f.px,f.z-f.pz),ph:0};
    peds.push(DRV.ped);
  }
  farePin();
  save();
}

function drvToggle(){
  if(DRV.on){drvStop();return false;}
  if(storyGate())return startShift();
  return drvRequest();
}
function removePassenger(){
  if(!DRV.ped)return;
  var index=peds.indexOf(DRV.ped);
  if(index!==-1)peds.splice(index,1);
  DRV.ped=null;
}
function drvStop(){
  removePassenger();
  DRV.on=false;DRV.st=null;DRV.to=DRV.from=null;
  clearWaypoint(true);setTask('');
  save();toast(t('drvOff'));
}
function drvRequest(){
  if(sprint||(lastPending()&&lastRide.phase!=='waiting'))return false;
  if(DRV.on||!P.car||P.car.bike||P.car.boat||P.car.dead){
    toast(local('اركب عربية الأول','Get into a car first'));return false;
  }
  if(G.job||G.goal||G.qpNext||QP.on||STORY.on||PTRIDE){
    toast(local('خلّص المهمة الحالية الأول','Finish the current job first'));return false;
  }
  var from=drvKerbSpot(),choices=[];
  if(from)drvDests().forEach(function(d){
    var axis=Math.abs(d.x-Math.round(d.x/SP)*SP)<Math.abs(d.z-Math.round(d.z/SP)*SP);
    var cross=axis?d.x:d.z;
    var side=cross>=Math.round(cross/SP)*SP?1:-1;
    var to=rideStop(d.x,d.z,axis,side);
    if(!to)return;
    var len=Math.abs(to.x-from.x)+Math.abs(to.z-from.z);
    if(len<130||len>480)return;
    to.name=d.name;to.len=Math.round(len);choices.push(to);
  });
  if(!choices.length){toast(local('قرّب من شارع وسط البلد وجرّب تاني','Try again on a downtown street'));return false;}
  var to=pick(choices),fare=Math.round(12+to.len*.12);
  var nm=pick(local(['سيد','منى','كريم','هشام','نورا','عمر','سلمى'],['Sayed','Mona','Karim','Hesham','Nora','Omar','Salma']));
  return presentFare(from,to,nm,fare);
}
function presentFare(from,to,nm,fare){
  var title=storyGate()?local('المشوار ','Fare ')+(G.story.rides+1)+'/2':local('طلب مشوار','Ride request');
  var pickup=Math.round(Math.hypot(P.x-from.x,P.z-from.z));
  releaseControls();
  openOverlay('<section data-pause class="rideOffer"><div class="ovh"><h2>'+title+'</h2><strong dir="ltr">$'+fare+'</strong></div>'+
    '<p>'+nm+' · '+local('على بعد ','Pick up in ')+pickup+local(' متر',' m')+'</p>'+
    '<p>'+local('الوجهة · ','Destination · ')+to.name+' · '+to.len+local(' متر تقريبًا',' m approx.')+'</p>'+
    '<div class="choices"><button id="acceptRide" class="big">'+local('اقبل','Accept')+'</button>'+
    '<button id="passRide" class="big gray">'+local('مش دلوقتي','Decline')+'</button></div></section>');
  $('passRide').onclick=closeOverlay;
  $('acceptRide').onclick=function(){
    if(DRV.on||!P.car)return;
    closeOverlay();
    startFare({from:from,to:to,name:nm,fare:fare,st:'pickup'});
    toast(local('قف جنب الراكب واضغط ركّب الراكب','Stop at the pin and tap Pick up'));
  };
  return true;
}
function drvNearPickup(){
  return !!(P.car&&!P.car.bike&&DRV.on&&DRV.st==='pickup'&&Math.hypot(DRV.from.x-P.x,DRV.from.z-P.z)<6);
}
function drvAtDest(){
  return !!(P.car&&!P.car.bike&&DRV.on&&DRV.st==='ride'&&Math.hypot(DRV.to.x-P.x,DRV.to.z-P.z)<8);
}
function drvPickup(){
  if(!drvNearPickup())return false;
  if(Math.abs(P.car.v)>2.4){toast(local('هدّي العربية','Slow down'));return true;}
  removePassenger();
  DRV.st='ride';
  farePin();save();
  toast(t('drvIn'));return true;
}
function drvDrop(){
  if(!drvAtDest())return false;
  if(Math.abs(P.car.v)>2.4){toast(local('هدّي العربية','Slow down'));return true;}
  DRV.on=false;DRV.st=null;DRV.to=DRV.from=null;
  G.money+=DRV.fare;DRV.paid+=DRV.fare;
  var gate=storyGate()&&!STORY_FIRED;
  if(gate)G.story.rides=Math.min(2,G.story.rides+1);
  updMoney();save();setTask('');clearWaypoint(true);qpStoryHud();
  toast(t('drvPaid')+' · $'+DRV.fare);
  if(gate){
    P.car.v=0;releaseControls();
    if(G.story.rides===2){STORY_FIRED=true;storyPlay();}
    else shiftPrompt=true;
  }
  return true;
}
function drvTick(){
  if(!DRV.on)return;
  if(!P.car||P.car.dead){drvStop();return;}
  var target=DRV.st==='pickup'?DRV.from:DRV.to;
  if(!WP&&Math.hypot(target.x-P.x,target.z-P.z)>9)
    setWaypoint(target.x,target.z,DRV.st==='pickup'?DRV.name:DRV.to.name,true);
}

var lastFrame=0;
