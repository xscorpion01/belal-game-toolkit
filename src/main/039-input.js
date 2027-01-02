/* ============================ input ============================ */
window.addEventListener('keydown',function(e){
  if(e.target===$('transferCode'))return;
  var k=e.key.toLowerCase();
  KEYS[k]=true;
  if(!$('showroom').classList.contains('hide'))return;
  if(marine&&elOverlay.classList.contains('hide')){
    if(k==='c'&&!e.repeat)marineCamera();
    if(k==='h'&&!e.repeat)marineAssist();
    if(k!=='escape')e.preventDefault();
    return;
  }
  if(rally&&elOverlay.classList.contains('hide')){
    if(k==='c'&&!e.repeat)changeRaceCamera();
    if(k!=='escape')e.preventDefault();
    return;
  }
  if(k==='e'&&elOverlay.classList.contains('hide'))interact();
  if(k===' '&&!P.car&&elOverlay.classList.contains('hide'))doJump();
  if(k==='r'&&P.car&&!e.repeat&&elOverlay.classList.contains('hide'))gearSet(GEAR==='R'?'D':'R');
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].indexOf(k)>=0)e.preventDefault();
  if(!elOverlay.classList.contains('hide')){
    if(k==='arrowup'){navMove(-1);return;}
    if(k==='arrowdown'){navMove(1);return;}
    if(k==='enter'||k==='e'){if(navConfirm())return;}
  }
});
window.addEventListener('keyup',function(e){KEYS[e.key.toLowerCase()]=false;});
window.addEventListener('blur',function(){for(var k in KEYS)KEYS[k]=false;});

var stick=$('stickBase'), stickKnob=$('stickKnob'), stickZone=$('stickZone');
var stickId=null, sx0=0, sy0=0, R=52;
stickZone.addEventListener('pointerdown',function(e){
  e.preventDefault();
  if(stickId!==null)return;
  document.body.classList.add('movingStick');
  stickId=e.pointerId;sx0=e.clientX;sy0=e.clientY;
  stick.style.left=sx0+'px';stick.style.top=sy0+'px';
  stick.classList.remove('hide');
  stickKnob.style.transform='translate(-50%,-50%)';
  IN.jx=0;IN.jy=0;
  try{stickZone.setPointerCapture(e.pointerId);}catch(err){}
});
stickZone.addEventListener('pointermove',function(e){
  if(e.pointerId!==stickId)return;
  var dx=e.clientX-sx0, dy=e.clientY-sy0;
  var d=Math.hypot(dx,dy);
  if(d>R){dx=dx/d*R;dy=dy/d*R;}
  var strength=clamp((d/R-0.1)/0.9,0,1), length=Math.min(R,d)||1;
  IN.jx=dx/length*strength;IN.jy=dy/length*strength;
  stickKnob.style.transform='translate(calc(-50% + '+dx.toFixed(1)+'px),calc(-50% + '+dy.toFixed(1)+'px))';
});
function endStick(e){
  if(e.pointerId!==stickId)return;
  document.body.classList.remove('movingStick');
  stickId=null;IN.jx=0;IN.jy=0;stick.classList.add('hide');
}
stickZone.addEventListener('pointerup',endStick);
stickZone.addEventListener('pointercancel',endStick);
stickZone.addEventListener('lostpointercapture',endStick);

var dragId=null,dx0=0,dy0=0;
cvs.addEventListener('pointerdown',function(e){
  if(dragId!==null)return;
  dragId=e.pointerId;dx0=e.clientX;dy0=e.clientY;
  try{cvs.setPointerCapture(e.pointerId);}catch(err){}
});
cvs.addEventListener('pointermove',function(e){
  if(e.pointerId!==dragId)return;
  var dx=e.clientX-dx0, dy=e.clientY-dy0;
  dx0=e.clientX;dy0=e.clientY;
  if(marine){seaOrbit=BelalMarina.turn(seaOrbit-dx*.008);return;}
  cam.yaw-=dx*0.0055;
  cam.pitch=clamp(cam.pitch+dy*0.004,-0.12,1.15);
});
function endDrag(e){if(e.pointerId===dragId)dragId=null;}
cvs.addEventListener('pointerup',endDrag);
cvs.addEventListener('pointercancel',endDrag);
cvs.addEventListener('lostpointercapture',endDrag);

$('btnE').addEventListener('click',function(){interact();});
if($('exitBtn'))$('exitBtn').addEventListener('click',function(e){e.preventDefault();exitInterior();});
if($('musicBtn'))$('musicBtn').addEventListener('click',function(e){e.preventDefault();if(typeof openMusic==='function')openMusic();});
(function(){
  var jb=$('btnJump');
  var fire=function(e){if(e&&e.preventDefault)e.preventDefault();doJump();};
  jb.addEventListener('pointerdown',fire);
  jb.addEventListener('touchstart',fire,{passive:false});
})();
$('btnRun').addEventListener('click',function(){IN.run=!IN.run;this.style.background=IN.run?'rgba(70,120,220,.85)':'rgba(20,26,48,.72)';});
$('btnBrake').addEventListener('pointerdown',function(e){e.preventDefault();IN.brake=true;});
$('btnBrake').addEventListener('pointerup',function(){IN.brake=false;});
$('btnBrake').addEventListener('pointercancel',function(){IN.brake=false;});

window.addEventListener('resize',function(){resize();checkRot();if(driveUI)gearSet(GEAR);});
window.addEventListener('orientationchange',function(){
  setTimeout(function(){resize();checkRot();},180);
  setTimeout(function(){resize();},520);
});
document.addEventListener('fullscreenchange',function(){setTimeout(resize,120);checkRot();});

