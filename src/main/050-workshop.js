
/* ============================ workshop: repair and respray ============================ */
/* the workshop was a repair on the action key, which a driver on a touch screen does not have.
   now it has a button and a short menu, and a respray that loses the police. */
var RESPRAY=200, sprayHiss=null;
function sprayWatched(){
  var i,o;
  for(i=0;i<WANT.police.length;i++){o=WANT.police[i];if(!o.dead&&Math.hypot(o.x-P.x,o.z-P.z)<30)return true;}
  for(i=0;i<WANT.cops.length;i++){o=WANT.cops[i];if(Math.hypot(o.x-P.x,o.z-P.z)<22)return true;}
  return false;
}
function respray(){
  var c=P.car;
  if(!c||G.money<RESPRAY)return;
  G.money-=RESPRAY;updMoney();
  if(c===playerCoupe){
    var next=((playerCoupe.paint||0)+1+Math.floor(Math.random()*(BelalModels.paints.length-1)))%BelalModels.paints.length;
    paintCoupe(next);
  }else{
    var col=c.col||[0.5,0.5,0.5];
    c.col=[col[2]*0.8+Math.random()*0.2,col[0]*0.8+Math.random()*0.2,col[1]*0.8+Math.random()*0.2];
  }
  var lost=WANT.stars>0;
  if(lost)xtAftermath();
  WANT.heat=0;WANT.stars=0;WANT.quiet=0;WANT.searching=false;showStars();clearPolice();xtDropCalls();
  ensureAudio();
  if(AC){
    var len=(AC.sampleRate*0.9)|0, b=AC.createBuffer(1,len,AC.sampleRate), d=b.getChannelData(0);
    for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
    var s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain();
    s.buffer=b;f.type='highpass';f.frequency.value=2600;g.gain.value=0.14;
    s.connect(f);f.connect(g);g.connect(AC.destination);s.start();
  }
  save();
  xtBanner(local('رشّة جديدة','Fresh paint'),
    lost?local('الشرطة مش هتعرف العربية','The police lost you'):local('لون جديد','New colour'),'gold',2200);
}
function sprayMenu(){
  var c=P.car;if(!c)return;
  var dmg=c.dmg||0, price=repairPrice(dmg), fine=dmg<0.02, seen=WANT.stars>0&&sprayWatched();
  var h='<section id="sprayPanel" class="rideOffer" data-pause><h2>'+local('ورشة المعلم','The workshop')+'</h2><p>'+
    (seen?local('الشرطة شايفاك. ابعد عنهم شوية وتعالى.','The police can see you. Shake them first.'):
      WANT.stars?local('رشّة جديدة تمسح المطلوبية.','A respray clears your wanted level.'):
      local('تصليح أو لون جديد للعربية.','Repairs, or a new colour.'))+
    '</p><div class="choices"><button class="big" id="spFix"'+(fine||G.money<price?' disabled':'')+'>'+
    (fine?local('العربية سليمة','No damage'):local('صلّح','Repair')+' · $'+price)+'</button>'+
    '<button class="big blue" id="spPaint"'+(seen||G.money<RESPRAY?' disabled':'')+'>'+local('رش','Respray')+' · $'+RESPRAY+'</button>'+
    '<button class="big gray" id="spBack">'+local('رجوع','Back')+'</button></div></section>';
  releaseControls();
  if(c)c.v=0;
  openOverlay(h);
  $('spFix').onclick=function(){closeOverlay();_sprayDoRepair();save();};
  $('spPaint').onclick=function(){closeOverlay();respray();};
  $('spBack').onclick=closeOverlay;
}
/* 7 m from the door left a car in the near lane out of reach; a driver now gets 11 */
atWorkshop=function(){
  var r=P.car?11:7;
  for(var i=0;i<shops.length;i++){
    var s=shops[i];
    if(s.key==='workshop'&&Math.hypot(s.x-P.x,s.z-P.z)<r)return s;
  }
  return null;
};
var _sprayDoRepair=doRepair;
doRepair=function(){
  if(!atWorkshop())return false;
  if(!P.car){toast(t('needCar'));return true;}
  sprayMenu();
  return true;
};
$('sprayBtn')||xtEl('button','sprayBtn','hide');
$('sprayBtn').onclick=function(){if(P.car&&atWorkshop())sprayMenu();};
var _sprayHud=mobileHud;
mobileHud=function(dt){
  _sprayHud(dt);
  var b=$('sprayBtn'), show=!!P.car&&!INDOOR&&!QP.on&&!STORY.on&&Math.abs(P.car.v)<7&&!!atWorkshop();
  b.classList.toggle('hide',!show);
  document.body.classList.toggle('atShop',show);
  if(show){var l='🔧 '+local('ورشة المعلم','Workshop');if(b.textContent!==l)b.textContent=l;}
};
