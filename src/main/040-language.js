/* ============================ language ============================ */
/* ---------------- driving controls: steering left, analogue pedals right ---------------- */
var driveUI=false;
var THR={gas:0,brake:0,rev:0,id:null,bid:null};
function pedalSet(which,v){
  v=clamp(v,0,1);
  /* the fill AND a white marker at its top AND the number, so what he sees on the pedal is
     exactly the number the car is using */
  var pc=(v*100).toFixed(1)+'%', n=Math.round(v*100)+'%';
  if(which==='gas'){THR.gas=v;IN.gas=v;
    $('thrFill').style.height=pc;$('thrMark').style.bottom=pc;$('thrMark').style.opacity=v>0.02?'0.9':'0';
    $('thrTxt').textContent=t('gas');$('thrPct').textContent=v>0.02?n:'';$('thr').classList.toggle('on',v>0.02);}
  else if(which==='rev'){THR.rev=v;IN.rev=v;
    $('revFill').style.height=pc;$('revMark').style.bottom=pc;$('revMark').style.opacity=v>0.02?'0.9':'0';
    $('revTxt').textContent=t('reverse');$('revPct').textContent=v>0.02?n:'';$('revP').classList.toggle('on',v>0.02);}
  else{THR.brake=v;IN.brake=v>0.02?v:false;
    $('brkFill').style.height=pc;$('brkMark').style.bottom=pc;$('brkMark').style.opacity=v>0.02?'0.9':'0';
    $('brkTxt').textContent=t('brake');$('brkPct').textContent=v>0.02?n:'';$('brkP').classList.toggle('on',v>0.02);}
}
function pedalFromY(el,which,e){
  var r=el.getBoundingClientRect();
  /* clamped at both ends: a finger above the top of the bar is full, below the bottom is zero,
     and sliding past either end can neither release it nor reset it */
  pedalSet(which,clamp((r.bottom-e.clientY)/r.height,0,1));
}
/* THE PEDALS ARE SLIDERS, NOT BUTTONS.
   He asked for the volume button: finger stays down, drag up and it rises, drag down and it
   falls, stop moving and it holds, and he never has to lift. So each bar follows the finger's
   height 1:1 inside its own travel, clamped at both ends, and keeps tracking through pointer
   capture when the finger leaves the bar, which is most of the time.
   The freeze from the latch stays, and now covers all three bars: the value is zeroed the
   moment the finger is gone, by every event that can mean gone, and again every frame by
   checking that the capture is still alive, because the event may never arrive. */
var PED={};
var GASDBG=-1;
function pedRelease(which){
  var st=PED[which];if(!st)return;
  st.on=false;st.id=null;st.v=0;
  THR[which]=null;
  pedalSet(which,0);
}
function pedReleaseAll(){pedRelease('gas');pedRelease('brake');pedRelease('rev');}
function wirePedal(id,which){
  var el=$(id),st={on:false,id:null,el:el,v:0};
  PED[which]=st;
  el.addEventListener('pointerdown',function(e){
    e.preventDefault();
    /* the pointer id lives on the bar's own state. it used to live in THR, and pedalSet wrote
       the VALUE into the same field a moment later, so the release check compared a float
       against a pointer id, never matched, and the bar kept its last value for ever - that is
       the reverse and the brake that sometimes would not let go. */
    st.on=true;st.id=e.pointerId;st.v=0;
    if(which==='gas')GASDBG=-1;
    try{el.setPointerCapture(e.pointerId);}catch(err){}
    pedalFromY(el,which,e);
  });
  el.addEventListener('pointermove',function(e){
    if(!st.on||e.pointerId!==st.id)return;
    pedalFromY(el,which,e);
  });
  function rel(e){
    if(e&&e.pointerId!==undefined&&st.id!==null&&e.pointerId!==st.id)return;
    pedRelease(which);
  }
  el.addEventListener('pointerup',rel);
  el.addEventListener('pointercancel',rel);
  el.addEventListener('lostpointercapture',rel);
  el.addEventListener('pointerleave',function(e){if(e.pointerType==='touch')rel(e);});
}
function pedTick(){
  /* belt and braces for all three: if the capture is gone, the finger is gone */
  for(var k in PED){
    var st=PED[k];
    if(st.on&&(st.id===null||!st.el.hasPointerCapture(st.id)))pedRelease(k);
  }
  /* and nothing may keep a value no finger is holding */
  if(!PED.gas.on){
    if(GASDBG>=0){if(IN.gas!==GASDBG)pedalSet('gas',GASDBG);}
    else if(IN.gas!==0)pedalSet('gas',0);
  }
  if(!PED.brake.on&&IN.brake)pedalSet('brake',0);
  if(!PED.rev.on&&IN.rev)pedalSet('rev',0);
}
wirePedal('thr','gas');
wirePedal('brkP','brake');
wirePedal('revP','rev');
window.addEventListener('blur',pedReleaseAll);
document.addEventListener('visibilitychange',function(){
  if(document.hidden){pedReleaseAll(); if(typeof auSleep==='function')auSleep();}
  else if(typeof auReturn==='function'){auReturn();}   /* resumes only if nothing else is playing */
});
function steerSet(dir,on){
  IN.steer=on?dir:0;
  $('steerL').classList.toggle('on',on&&dir<0);
  $('steerR').classList.toggle('on',on&&dir>0);
}
function wireSteer(id,dir){
  var el=$(id);
  el.addEventListener('pointerdown',function(e){e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch(err){}steerSet(dir,true);});
  el.addEventListener('pointerup',function(){steerSet(dir,false);});
  el.addEventListener('pointercancel',function(){steerSet(dir,false);});
  el.addEventListener('pointerleave',function(){if(IN.steer===dir)steerSet(dir,false);});
}
function setDriveUI(on){
  on=!!on;
  document.body.classList.toggle('cityBoat',!!(on&&P.car&&P.car.boat));
  document.body.classList.toggle('boatTasks',!!(on&&P.car&&P.car.boat&&freeMode));
  if(driveUI===on)return;
  driveUI=on;
  $('drvExitTxt').textContent=t('exitShort');
  document.body.classList.toggle("atWheel",on);
  releaseControls();

  steerLayout();
  $('driveMeter').classList.toggle('hide',!on);
  $('drvL').classList.toggle('hide',!on);
  $('drvR').classList.toggle('hide',!on);
  if(on)gearSet('D');
  $('acts').classList.toggle('hide',on);
  $('dpad').classList.toggle('hide',on);
  $('topright').classList.toggle('driving',on);
  $('stickZone').style.display=on?'none':'';
  if(on)$('stickBase').classList.add('hide');
  if(!on){pedalSet('gas',0);pedalSet('brake',0);pedalSet('rev',0);steerSet(0,false);IN.drift=false;$('drvDrift').classList.remove('on');
    NIT.on=false;IN.nitro=false;if($('drvNitro'))$('drvNitro').classList.remove('on');}
}
(function(){
  var nb=$('drvNitro');
  function down(e){if(e&&e.preventDefault)e.preventDefault();if(NIT.tank<0.02)return;NIT.on=true;IN.nitro=true;nb.classList.add('on');}
  function up(){NIT.on=false;IN.nitro=false;nb.classList.remove('on');}
  nb.addEventListener('pointerdown',down);
  nb.addEventListener('pointerup',up);
  nb.addEventListener('pointercancel',up);
  nb.addEventListener('pointerleave',up);
  nb.addEventListener('lostpointercapture',up);
})();
wireSteer('steerL',-1);
wireSteer('steerR',1);
