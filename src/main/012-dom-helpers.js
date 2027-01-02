/* ============================ DOM helpers ============================ */
var $=function(id){return document.getElementById(id);};
var elMoney=$('moneyVal'), elTask=$('task'), elHint=$('hint'), elToast=$('toast'), elOverlay=$('overlay'), elOvCard=$('ovCard');
var toastT=0, toastHideT=0;
function toast(msg){
  elToast.textContent=msg; elToast.classList.remove('hide'); elToast.style.opacity='1';
  clearTimeout(toastT);clearTimeout(toastHideT);
  toastT=setTimeout(function(){elToast.style.opacity='0';toastHideT=setTimeout(function(){elToast.classList.add('hide');},260);},1500);
}
function updMoney(){
  elMoney.textContent='$'+G.money.toLocaleString('en-US');
  $('money').classList.toggle('neg',G.money<0);
}
function setHint(txt){
  if(!txt||P.car&&(P.car.boat||txt===t('exit')||txt===t('drvPick')||txt===t('drvDrop'))){elHint.classList.add('hide');return;}
  elHint.textContent=txt; elHint.classList.remove('hide');
}
/* ---- the way into the story ------------------------------------------------------------------
   the prologue used to be invisible: it played once at boot and then waited on gates the player
   was never told about. this chip is on screen whenever the story is unfinished and no scene is
   playing, so there is always something to tap, on a cleared save or on an old one. */
var QP_GATE_TXT={
  A1M1:'وصّل اتنين من الركّاب عشان تكمّل القصة. قف عند العلامة واضغط على زر الركوب أو النزول.'
};
function qpStoryAt(){
  if(typeof G==='undefined'||!G)return null;
  if(!G.story)G.story={sc:'P1',rides:0};
  return G.story.sc||null;
}
function qpStoryCanPlay(sc){
  return !!(sc&&typeof QESSA_SCENES!=='undefined'&&QESSA_SCENES[sc]);
}
function qpStoryHud(){
  var chip=document.getElementById('storyChip'), txt=document.getElementById('storyTxt');
  if(!chip||!txt)return;
  lastCardUpdate();
  var sc=freeMode?null:qpStoryAt();
  var busy=(typeof QP!=='undefined'&&QP&&QP.on)||(typeof STORY!=='undefined'&&STORY&&STORY.on);
  var menu=document.getElementById('storyMenu');
  var open=menu&&!menu.classList.contains('hide');
  if(!sc||busy||open){chip.classList.add('hide');return;}
  chip.classList.remove('hide');
  if(lastPending()){
    txt.textContent=lastRide.phase==='drive'?local('آخر مشوار','Last ride'):local('طلب مفتوح','Open request');
    return;
  }
  txt.textContent=sc==='A1M1'?local('مشاوير ','Rides ')+G.story.rides+'/2':local('القصة','Story');
}
function qpStoryOpen(){
  if(lastPending()){lastPrompt();return;}
  var sc=qpStoryAt(), menu=document.getElementById('storyMenu');
  if(!menu)return;
  var body=document.getElementById('smBody'), go=document.getElementById('smGo'), sk=document.getElementById('smSkip');
  go.textContent=local('كمّل من هنا','Continue');
  if(sc==='A1M1'){
    body.textContent=local(QP_GATE_TXT.A1M1,'Drop off two passengers. Stop at each pin and tap Pick up or Drop off.')+' '+G.story.rides+'/2';
    go.textContent=DRV.on?local('كمّل المشوار','Resume fare'):local('استلم مشوار','Find a fare');
    go.classList.remove('hide');
    sk.classList.remove('hide');
  }else if(qpStoryCanPlay(sc)){
    body.textContent=G.goal?G.goal.t:G.qpNext?local('اتبع العلامة عشان تكمّل','Follow the pin to continue'):local('مشهد جاهز. كمّل من هنا.','The next scene is ready.');
    go.classList.remove('hide');
    sk.classList.add('hide');
  }else{
    body.textContent='القصة خلصت.';
    go.classList.add('hide');
    sk.classList.add('hide');
  }
  menu.classList.remove('hide');
  qpStoryHud();
}
function qpStoryGo(){
  var sc=qpStoryAt();
  var menu=document.getElementById('storyMenu');
  if(menu)menu.classList.add('hide');
  if(QP.on||STORY.on)return;
  if(sc==='A1M1'){startShift();return;}
  if(!qpStoryCanPlay(sc))return;
  qpStoryBoot();
}
function qpStorySkip(){
  if(typeof G==='undefined'||!G)return;
  if(!G.story)G.story={};
  /* the ride is not taken away from him: it stays a ride he can do. this is only the way past it
     for a player who does not want to, so the gate never becomes a wall. */
  if(!storyGate()||QP.on||STORY.on)return;
  shiftPrompt=false;
  if(DRV.on)drvStop();
  G.story.sc='A1M2';G.story.rides=0;
  if(typeof save==='function')save();
  var menu=document.getElementById('storyMenu');
  if(menu)menu.classList.add('hide');
  if(typeof qpPlay==='function')qpPlay('A1M2',qpAfterOf('A1M2'));
}
function qpStoryWire(){
  var chip=document.getElementById('storyChip');
  if(chip&&!chip._w){chip._w=1;chip.addEventListener('click',function(e){e.preventDefault();qpStoryOpen();});}
  var go=document.getElementById('smGo');
  if(go&&!go._w){go._w=1;go.addEventListener('click',function(e){e.preventDefault();qpStoryGo();});}
  var sk=document.getElementById('smSkip');
  if(sk&&!sk._w){sk._w=1;sk.addEventListener('click',function(e){e.preventDefault();qpStorySkip();});}
  var cl=document.getElementById('smClose');
  if(cl&&!cl._w){cl._w=1;cl.addEventListener('click',function(e){e.preventDefault();var m=document.getElementById('storyMenu');if(m)m.classList.add('hide');qpStoryHud();});}
  if(!qpStoryWire._t){qpStoryWire._t=setInterval(function(){qpStoryWire();qpStoryHud();},900);}
}
/* the task line and the waypoint chip say the same words when a guided objective is running, and
   the task line sits in the same row as the top buttons - on a phone it was sliced by them and
   half off the safe area. when the chip is up, the chip is the instruction; the line steps aside. */
function syncTaskVis(){
  if(!elTask)return;
  var chip=document.getElementById('wpChip');
  var chipOn=!!WP||!!(chip&&!chip.classList.contains('hide'));
  /* a running mission carries a clock, so its chip outranks the route chip: the objective used
     to vanish the moment the route was set, which is exactly when the countdown matters */
  var misOn=(typeof MIS!=='undefined'&&MIS&&MIS.on&&!MIS.parked);
  if(chipOn&&!misOn)elTask.classList.add('hide');
  else if(elTask.textContent)elTask.classList.remove('hide');
}
function setTask(txt){
  if(!txt){elTask.textContent='';elTask.classList.add('hide');return;}
  elTask.textContent=txt; elTask.classList.remove('hide');
  syncTaskVis();
}
function openOverlay(html){
  BelalMotor.quiet();elOvCard.innerHTML=html;
  elOvCard.classList.toggle('raceDialog',!!elOvCard.querySelector('.racePanel'));
  elOverlay.classList.remove('hide');NAVI=-1;
}
/* ---- menu navigation with the arrows + E: no tapping the screen needed ---- */
var NAVI=-1;
function navList(){
  if(!elOvCard||elOverlay.classList.contains('hide'))return [];
  var all=elOvCard.querySelectorAll('button,.row'), out=[];
  for(var i=0;i<all.length;i++){
    var e=all[i];
    if(e.disabled)continue;
    if(e.classList.contains('x'))continue;
    out.push(e);
  }
  return out;
}
function navPaint(){
  var L=navList();
  for(var i=0;i<L.length;i++)L[i].classList.toggle('navsel',i===NAVI);
  if(NAVI>=0&&L[NAVI]&&L[NAVI].scrollIntoView)L[NAVI].scrollIntoView({block:'nearest'});
}
function navMove(d){
  var L=navList();
  if(!L.length)return false;
  NAVI=NAVI<0?(d>0?0:L.length-1):(NAVI+d+L.length)%L.length;
  navPaint();
  return true;
}
function navConfirm(){
  var L=navList();
  if(NAVI>=0&&L[NAVI]){L[NAVI].click();return true;}
  return false;
}
function closeOverlay(){elOverlay.classList.add('hide');elOvCard.classList.remove('raceDialog');elOvCard.innerHTML='';stopMinigame();}

