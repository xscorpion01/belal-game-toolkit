/* ==================== Marina on the Corniche =======================
   The land simulation stays parked. No driver, waypoint, clock or job
   is transferred to the boat when boarding or leaving the marina. */
var marine=null,harborView=null,landTime=0,landCamera=null;
var harborRecords=BelalMarina.read(),harborPickerJet=false,seaCam=0;
var oceanKeys={seaLeft:null,seaRight:null,seaGas:null,seaStop:null};
var seaOrbit=0,seaSaving=0;
function clearHelm(){
  for(var id in oceanKeys){
    oceanKeys[id]=null;
    $(id).classList.remove('down');
  }
  releaseControls();
  BelalMotor.quiet();
}
Object.keys(oceanKeys).forEach(function(id){
  var el=$(id);
  el.addEventListener('pointerdown',function(e){
    if(!marine||marine.done||oceanKeys[id]!==null||!elOverlay.classList.contains('hide'))return;
    e.preventDefault();
    oceanKeys[id]=e.pointerId;
    el.classList.add('down');
    try{el.setPointerCapture(e.pointerId);}catch(ignore){}
  });
  function up(e){
    if(oceanKeys[id]!==e.pointerId)return;
    oceanKeys[id]=null;
    el.classList.remove('down');
  }
  el.addEventListener('pointerup',up);
  el.addEventListener('pointercancel',up);
  el.addEventListener('lostpointercapture',up);
});
window.addEventListener('blur',function(){if(marine)clearHelm();});
$('drvMarina').onclick=function(){
  if(started&&freeMode&&P.car&&P.car.boat&&!marine&&!sprint&&!rally){
    releaseControls();marinePicker();
  }
};
$('marinaBtn').onclick=function(){
  if(started||starting||building)return;
  quickSlot=readFreeSlot();
  harborRecords=BelalMarina.read(quickSlot.marina);
  harborPickerJet=!!(harborRecords.best[0]&&(!harborRecords.saves[3]||harborRecords.saves[3].jet));
  marinePicker();
};
function marinePicker(){
  if(marine)save();
  if(built)clearHelm();
  function list(){
    openOverlay(BelalHarborUI.picker(local,harborRecords,harborPickerJet));
    document.body.classList.add('harborPick');
    elOvCard.scrollTop=0;
    $('seaClose').onclick=function(){
      document.body.classList.remove('harborPick');
      if(marine&&!marine.done)marinePause();
      else if(marine)marineResult();
      else if(built)$('menuBtn').click();
      else{quickSlot=null;closeOverlay();}
    };
    $('seaCraft').onclick=function(){harborPickerJet=!harborPickerJet;list();};
    BelalMarina.routes.forEach(function(route,i){
      $('seaRoute'+i).onclick=function(){
        if(!BelalMarina.allowed(harborRecords,i)||building)return;
        document.body.classList.remove('harborPick');
        closeOverlay();
        if(!built&&!started)quickStart();
        marineBegin(i,true,harborPickerJet);
      };
    });
  }
  list();
}
function marineBegin(i,resume,jet){
  if(marine)save();
  var next=BelalMarina.begin(i,harborRecords,resume,jet);
  if(!next)return;
  if(!marine){
    landTime=TOD;
    landCamera=Object.assign({},cam);
  }
  clearHelm();
  closeOverlay();
  document.body.classList.remove('harborPick');
  marine=next;
  try{
    if(pierWater){pierWater.dispose();pierWater=null;}
    if(!harborView)harborView=BelalMarinaView.create(gl,Buf,SPAN-396);
    else harborView.reset();
    seaOrbit=0;seaSaving=0;
    if(!resume)harborRecords.saves[i]=null;
    TOD=next.route.hour;
    todUpdate(0);
    if(i===1){
      // Golden hour. Keep a warm sky on the return leg as well.
      SKY_TOP=[.314,.325,.632];FOG_COL=[.985,.658,.442];
      SUN_COL=[1,.743,.348];sunDir=[-.91,.26,.329];
    }
    document.body.classList.add('onWater');
    BelalHarborUI.start(local,marine);
    marineFrame(0);
    last=lastFrame=performance.now();
    save();
  }catch(error){
    console.error('Marina unavailable',error);
    marineLeave();
    toast(local('تعذّر تشغيل المارينا','Marina is unavailable'));
  }
}
function marineLeave(){
  if(!marine)return;
  clearHelm();
  save();
  if(harborView)harborView.dispose();
  harborView=marine=null;
  $('seaHud').classList.add('hide');
  document.body.classList.remove('onWater','harborPick');
  closeOverlay();
  TOD=landTime;todUpdate(0);SHADOW.cx=1e9;
  Object.assign(cam,landCamera);landCamera=null;
  if(!built){started=false;startGame(true);return;}
  drawMap();last=lastFrame=performance.now();
}
function marineAssist(){
  if(!marine||marine.done||!elOverlay.classList.contains('hide')||(marine.i===3&&marine.mask===BelalMarina.all))return;
  marine.assist=!marine.assist;
  BelalHarborUI.assistance(local,marine);
  BelalHarborUI.message(marine,marine.assist?local('توجيه تلقائي · دوس بنزين','Steer assist · Hold gas'):
    local('توجيه يدوي','Manual steering'));
}
function marineCamera(){
  if(!marine||!elOverlay.classList.contains('hide'))return;
  seaCam=(seaCam+1)%3;seaOrbit=0;
}
function marineResume(){
  clearHelm();closeOverlay();
  last=lastFrame=performance.now();
}
function marineOptions(){
  $('seaReturn').onclick=marineLeave;
  $('seaList').onclick=marinePicker;
  if($('seaRetry'))$('seaRetry').onclick=function(){marineBegin(marine.i,false,marine.jet);};
  if($('seaDock'))$('seaDock').onclick=function(){marineBegin(3,false,marine.jet);};
  if($('seaNext'))$('seaNext').onclick=function(){marineBegin(1,false,true);};
  elOvCard.scrollTop=0;
}
function marinePause(){
  if(!marine||marine.done)return;
  clearHelm();save();
  openOverlay(BelalHarborUI.panel(local,marine,null));
  marineOptions();
  $('seaContinue').onclick=marineResume;
  connectMotor($('seaEngine'));
  $('seaQuality').textContent=qualityName();
  $('seaQuality').onclick=function(){
    nextQuality();render();
    $('seaQuality').textContent=qualityName();
  };
}
function marineResult(){
  if(!marine||!marine.prize)return;
  clearHelm();
  openOverlay(BelalHarborUI.panel(local,marine,marine.prize));
  marineOptions();
}
$('seaPause').onclick=marinePause;
$('seaCamera').onclick=marineCamera;
$('seaHelp').onclick=marineAssist;
function marineFrame(dt){
  var r=marine;
  if(!r||r.done||!elOverlay.classList.contains('hide'))return;
  var left=oceanKeys.seaLeft!==null||KEYS.a||KEYS.arrowleft;
  var right=oceanKeys.seaRight!==null||KEYS.d||KEYS.arrowright;
  var gas=oceanKeys.seaGas!==null||KEYS.w||KEYS.arrowup?1:Math.max(0,-GP.fy);
  var brake=oceanKeys.seaStop!==null||KEYS.s||KEYS.arrowdown||KEYS[' ']||GP.brake||GP.fy>.3;
  var steer=clamp((left?1:0)-(right?1:0)-GP.fx,-1,1);
  var event=BelalMarina.tick(r,{steer:steer,gas:gas,brake:brake},dt);
  var hud=BelalHarborUI;
  if(event){
    var award=BelalMarina.settle(harborRecords,r);
    if(award){
      G.money+=award.reward;
      updMoney();
      if(event==='finish'){
        r.prize=award;
        if(award.unlock)harborPickerJet=true;
      }else{
        hud.message(r,award.gold?local('فتحت اللون الدهبي!','Gold paint unlocked!'):'+$'+award.reward);
        hud.assistance(local,r);
      }
    }else if(event==='rescue')hud.message(r,local('الراكب معانا ✓','Passenger aboard ✓'));
    else if(event==='gate'&&r.boost>1.7)hud.message(r,local('في النص! · دفعة سرعة','Perfect gate · Boost'),1.1);
    else if(event==='impact')hud.message(r,local('لفّ وابعد عن الحاجز','Steer clear of obstacles'),1.3);
    r.chartAt=0;
  }
  seaSaving+=dt;
  if(event||seaSaving>=3){seaSaving=0;save();}
  if(dragId===null)seaOrbit*=Math.exp(-4*dt);
  BelalMarinaView.camera(r,cam,dt,SPAN-396,seaCam,seaOrbit);
  if(dt&&!r.done)BelalMotor.step(AC,r.v,brake?0:gas,false,r.boost>.08,!r.jet,true);
  render();
  hud.update(local,r);
  if(r.done)marineResult();
}
// Diagnostics have no movement, reward or unlock controls.
function marineStats(){
  var r=marine;
  if(!r)return null;
  var p=BelalMarina.target(r);
  return {i:r.i,jet:r.jet,x:r.x,z:r.z,v:r.v,yaw:r.yaw,next:r.next,
    mask:r.mask,assist:r.assist,elapsed:r.elapsed,time:r.time,hold:r.hold,
    hits:r.hits,boost:r.boost,perfect:r.perfect,done:r.done,goal:p?{x:p.x,z:p.z}:null,
    rank:r.rank,rivals:r.rivals&&r.rivals.map(function(q){return {x:q.x,z:q.z,next:q.next,done:q.done};}),
    camera:seaCam,stats:harborView&&harborView.stats()};
}
