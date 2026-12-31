/* ===================== the wheel: one finger, no lifting ===================== */
(function(){
  var w=$('wheel');
  if(!w)return;
  var on=false, last=0, ang=0, MAXA=2.35;
  function angleOf(e){
    var r=w.getBoundingClientRect();
    return Math.atan2(e.clientY-(r.top+r.height/2), e.clientX-(r.left+r.width/2));
  }
  function paint(){w.style.transform='rotate('+(ang*57.2958).toFixed(1)+'deg)';}
  w.addEventListener('pointerdown',function(e){
    e.preventDefault();on=true;last=angleOf(e);
    try{w.setPointerCapture(e.pointerId);}catch(err){}
  });
  w.addEventListener('pointermove',function(e){
    if(!on)return;e.preventDefault();
    var a=angleOf(e), d=a-last;
    while(d>Math.PI)d-=Math.PI*2; while(d<-Math.PI)d+=Math.PI*2;
    last=a;
    ang=Math.max(-MAXA,Math.min(MAXA,ang+d));
    /* the road wheels turn with the rim, not with the finger's distance from the middle */
    IN.steer=Math.max(-1,Math.min(1,ang/1.9));
    paint();
  });
  function release(){
    if(!on)return;on=false;ang=0;IN.steer=0;
    w.style.transition='transform .20s ease';paint();
    setTimeout(function(){w.style.transition='transform .04s linear';},220);
  }
  w.addEventListener('pointerup',release);
  w.addEventListener('pointercancel',release);
  w.addEventListener('lostpointercapture',release);
  w.addEventListener('resetwheel',release);
  w.addEventListener('pointerleave',function(){if(on)release();});
})();
$('drvDrift').addEventListener('pointerdown',function(e){e.preventDefault();try{this.setPointerCapture(e.pointerId);}catch(err){}IN.drift=true;this.classList.add('on');});
function driftOff(){IN.drift=false;$('drvDrift').classList.remove('on');}
$('drvDrift').addEventListener('pointerup',driftOff);
$('drvDrift').addEventListener('pointercancel',driftOff);
$('drvDrift').addEventListener('lostpointercapture',driftOff);
$('drvExit').addEventListener('click',function(){exitCar();});

function applyLang(){
  document.documentElement.lang=LANG;
  document.documentElement.dir=LANG==='ar'?'rtl':'ltr';
  $('startSub').textContent=t('sub');
  $('hpLbl').textContent=t('hp');
  $('mapWrap').setAttribute('aria-label',t('map'));
  $('menuBtn').setAttribute('aria-label',t('menu'));
  $('steerL').setAttribute('aria-label',local('شمال','Left'));
  $('steerR').setAttribute('aria-label',local('يمين','Right'));

  launchLabels();
  qpStoryHud();
  if($('mapBtnTxt'))$('mapBtnTxt').textContent=t('map');
  $('btnLang2').textContent=local('English','العربية');
  var bnum=String(BUILD).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[+d];});
  var vtxt=(typeof APPVER!=='undefined'&&APPVER)?APPVER:((LANG==='ar'?'نسخة ':'v')+bnum);
  $('ver').textContent=vtxt;
  $('startVer').textContent=vtxt;
  if($('stickBtnTxt'))$('stickBtnTxt').textContent=G.invStick?t('stickOn'):t('stickOff');
  $('btnEk').textContent=LANG==='ar'?'تفاعل':'Use';
  $('musicTxt').textContent=t('music');
  lastPrayerCheck=-1e6;
  if($('thrTxt'))$('thrTxt').textContent=t('gas');
  if($('brkTxt'))$('brkTxt').textContent=t('brake');
  if($('driftTxt'))$('driftTxt').textContent=t('drift');
  if($('nitroTxt'))$('nitroTxt').textContent=t('nitro');
  if($('revTxt'))$('revTxt').textContent=t('reverse');
  if($('drvExitTxt'))$('drvExitTxt').textContent=t('exitShort');
  $('rotTxt').textContent=t('hintRot');
  $('btnFs').textContent=t('fullscreen');
  updMoney();
  refreshLabels();
  if(!elOverlay.classList.contains('hide'))closeOverlay();
}

