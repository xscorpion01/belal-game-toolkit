/* ============================ boot ============================ */
var DBG=/[?&](debug|fps)/.test(location.search);
if(DBG)$('fps').classList.remove('hide');
var built=false,building=false;
var buildLabelsByStage=[
  ['بنجهّز البيوت','Preparing interiors'],
  ['بنرسم الشوارع والعمارات','Building the city'],
  ['بنجهّز الصحرا والكورنيش','Preparing the desert and coast'],
  ['بنحمّل المجسّمات','Loading geometry'],
  ['بنجهّز الخريطة','Indexing the map'],
  ['بننزّل الناس والعربيات','Adding people and traffic']
];

/* The city lives in a ring of this many vertices by default; ?ring=0 keeps the whole map
   in one buffer, ?ring=N sizes the ring. */
var RING_DEFAULT=260000;
function ringVerts(){
  var m=/[?&]ring=(\d+)/.exec(location.search);
  if(!m)return RING_DEFAULT;
  var n=+m[1];
  if(!(n>=3000))return 0;
  return Math.min(n,600000);
}

function* worldSteps(){
  yield [0,0];
  STATIC=new BelalCityGeometry(Buf,STRIDE,BelalModels);
  priceIndex();
  buildRooms();
  yield [1,0];
  for(var part of buildCity())yield [1,part];
  if(typeof buildDistrictProps==='function')buildDistrictProps();
  if(typeof buildWaterTower==='function')buildWaterTower();
  yield [2,0];
  for(var part of buildDesert())yield [2,part*.91];
  if(freeMode)BelalCoast.build(STATIC,BelalModels,addBox,addCol,TEXID);
  yield [3,0];
  /* ?ring=N keeps only N vertices of the city in GPU memory and streams the tiles around the
     camera into them. ?ring=0 puts the whole map in one buffer, the way it worked before. */
  var ringCap=ringVerts();
  var index=(ringCap?BelalMobile.cityRingSteps(gl,STATIC,STRIDE,{verts:ringCap}):null)||
    BelalMobile.cityIndexSteps(gl,STATIC,STRIDE,staticBuf),next=index.next();
  while(!next.done){
    var f=next.value;
    yield f<.8?[3,f/.8]:[4,(f-.8)/.2];
    next=index.next();
  }
  cityTiles=next.value;
  if(cityTiles&&cityTiles.vertexBuffer)staticBuf=cityTiles.vertexBuffer;
  yield [5,0];
  buildJobs();
  makeTraffic();
  if(freeMode)cars.push({x:461,z:-301,v:0,yaw:Math.PI,col:[1,.71,.1],variant:'taxi',parked:true,kind:'parked',coastTaxi:true});
  if(typeof makeDesertTraffic==='function')makeDesertTraffic();
  makePeds();
  if(typeof makeGang==='function')makeGang();
  if(typeof makeKids==='function')makeKids();
  buildLabels();
}

function loadingStep(stage,part){
  var label=buildLabelsByStage[stage],track=$('buildTrack');
  var text=local(label[0],label[1]);
  if($('buildLabel').textContent!==text){
    $('buildLabel').textContent=text;
    $('buildCount').textContent=(stage+1)+' / '+buildLabelsByStage.length;
  }
  track.firstElementChild.style.transform='scaleX('+((stage+part)/buildLabelsByStage.length)+')';
  // Rounding 99.7% of the current stage up to the next stage makes
  // successive labels share one progress value. Only advance on entry.
  var complete=Math.min(99,Math.floor(part*100));
  track.setAttribute('aria-valuenow',(stage+complete/100).toFixed(2));
}

async function buildWorld(){
  if(built)return;
  var steps=worldSteps(),stage=-1,t0=performance.now(),paint=t0,worldSeed=WORLD_SEED>>>0;
  // Never leave the seeded stream installed while showing a loading frame.
  // Other callbacks can run at that point, including WebView lifecycle events.
  while(true){
    var savedRandom=Math.random,step;
    __wseed=worldSeed;
    try{Math.random=wrnd;step=steps.next();}
    finally{worldSeed=__wseed;Math.random=savedRandom;}
    if(step.done)break;
    if(step.value[0]!==stage||performance.now()-paint>=50){
      stage=step.value[0];
      loadingStep(stage,step.value[1]);
      await new Promise(function(done){requestAnimationFrame(function(){setTimeout(done,0);});});
      if(gl.isContextLost())throw Error('WebGL context lost during loading');
      paint=performance.now();
    }
  }
  built=true;
  console.log('world built in',Math.round(performance.now()-t0),'ms; verts',STATIC.n/STRIDE,'colliders',colliders.length);
}
var freeMode=false,starting=false;
function showLoadError(message){
  started=false;
  document.body.classList.remove('harborPick','chooseRally','transferring');
  $('start').classList.remove('hide','preparing');
  $('start').classList.add('interrupted');
  $('buildInfo').classList.add('hide');
  $('loadError').classList.remove('hide');
  $('loadStatus').textContent=message;
  var retry=$('retryLoad');
  retry.disabled=false;
  retry.textContent=local('إعادة التشغيل','Restart game');
  retry.onclick=function(){location.reload();};
  retry.focus();
}
async function startGame(loopRunning){
  if(building||started)return;
  building=true;
  $('start').classList.remove('hide');
  $('start').classList.add('preparing');
  $('buildInfo').classList.remove('hide');
  $('loadStatus').textContent='';
  $('start').querySelectorAll('button').forEach(function(b){b.disabled=true;});
  try{
    if(!PT.length)ptInit();
    await buildWorld();
    finishLaunch(loopRunning);
    quickSlot=null;
  }catch(error){
    console.error(error);
    showLoadError(gl.isContextLost()?local('الرسومات توقفت','Graphics stopped'):
      local('تعذّر تحميل المدينة','Could not load the city'));
  }finally{
    building=false;
    $('buildInfo').classList.add('hide');
    $('start').classList.remove('preparing');
  }
}
function finishLaunch(loopRunning){
  load();
  /* the save says what he left wrecked; the cars exist by now, so put them back */
  if(typeof restoreWrecks==='function')restoreWrecks();
  if(typeof applyShirt==='function')applyShirt();
  if(freeMode){
    spawnCoupe();
    if(shiftResume){resumeFare(shiftResume);shiftResume=null;}
  }
  updMoney();
  applyLang();
  if(window.__restored){
    window.__restored=false;
    toast((LANG==='ar'?'رجّعنا لك ':'Restored ')+'$'+START_MONEY.toLocaleString('en-US'));
  }
  $('start').classList.add('hide');
  resize();
  started=true;last=performance.now();
  /* the very first time he opens the game the story opens for him, before he can touch anything */
  if(!freeMode&&typeof qpFirstRun==='function'){
    if(G.goal||storyGate()||G.story.sc==='LastRide')qpFirstRun();
    else setTimeout(function(){qpFirstRun();},600);
  }
  setTimeout(checkRot,900);
  drawMap();
  if(!loopRunning)requestAnimationFrame(frame);
}
/* the start screen must already be in his saved language: read it before the first paint */
try{
  var __st=localStorage.getItem(SET_KEY);
  if(__st){var __d=JSON.parse(__st);if(__d&&(__d.lang==='en'||__d.lang==='ar'))LANG=__d.lang;}
  else{
    var __sv=localStorage.getItem(SAVE_KEY);
    if(__sv){var __d2=JSON.parse(__sv);if(__d2&&(__d2.lang==='en'||__d2.lang==='ar'))LANG=__d2.lang;}
  }
}catch(e){}
applyLang();
updStickBtn();
/* Mobile launch, short sessions and a separate free-drive save. */
var playerCoupe=null, hudTimer=0;
function local(ar,en){return LANG==='ar'?ar:en;}
function qualityName(){return BelalMobile.mode.name[LANG==='ar'?0:1];}
function launchLabels(){
  var saved=false;
  try{
    var slot=JSON.parse(localStorage.getItem('belalCity.v1'));
    saved=!!(slot&&!slot.fresh);
  }catch(e){}
  $('brand').innerHTML=local('شوارع <strong>بلال</strong>','Belal <strong>Streets</strong>');
  $('storyPlay').textContent=saved?local('كمّل القصة','Continue story'):local('ابدأ القصة','Story mode');
  $('roamText').textContent=local('جولة حرة','Free drive');
  $('rallyText').textContent=local('الرالي وضد الساعة','Rally & time trial');
  $('marinaText').textContent=local('المارينا','Marina');
  $('drvMarina').textContent=local('المارينا','Marina');
  $('transferText').textContent=local('نقل الحفظ','Transfer save');
  $('qualityText').textContent=qualityName();
  $('quality').setAttribute('aria-label',local('تغيير جودة الرسومات','Change graphics')+' · '+qualityName());
}
function startMode(roam){
  if(started||starting||building)return;
  starting=true;
  freeMode=roam;
  if(roam)SAVE_KEY=FREE_KEY;
  wantLandscape();
  ensureAudio();
  startGame(false);
}
$('btnPlay').addEventListener('click',function(){startMode(false);});
$('roam').addEventListener('click',function(){startMode(true);});
function readFreeSlot(){
  var data=null;
  try{data=JSON.parse(localStorage.getItem(FREE_KEY));}catch(e){}
  return data&&typeof data==='object'&&!Array.isArray(data)?data:{gift:1};
}
$('rallyBtn').addEventListener('click',function(){
  if(started||starting||building)return;
  quickSlot=readFreeSlot();
  try{
    var selected=Number(localStorage.getItem('belalCity.paint')||'1');
    if(Number.isInteger(selected)&&selected>=0&&selected<BelalModels.paints.length)quickPaint=selected;
  }catch(e){}
  rallyTable=BelalRally.records(quickSlot.rally);
  selectedCar=BelalRally.selected(quickSlot,rallyTable);
  document.body.classList.add('chooseRally');
  rallyMenu();
});
function nextQuality(){
  BelalMobile.cycle();
  scale=maxScale;lowT=0;fpsAcc=fpsN=0;SHADOW.cx=1e9;
  resize();launchLabels();
}
$('quality').onclick=nextQuality;
function steerLayout(){
  $('wheelWrap').style.display=BelalMobile.arrows?'none':'flex';
  $('drvSteer').style.display=BelalMobile.arrows?'flex':'none';
  $('steerL').textContent='❮';$('steerR').textContent='❯';
}
function releaseControls(){
  pedReleaseAll();
  if(stickId!==null)endStick({pointerId:stickId});
  dragId=null;
  for(var key in KEYS)KEYS[key]=false;
  $('wheel').dispatchEvent(new Event('resetwheel'));
  steerSet(0,false);
  driftOff();
  IN.nitro=NIT.on=false;
  $('drvNitro').classList.remove('on');
}
window.addEventListener('blur',releaseControls);
function parkSession(){
  if(!started)return;
  releaseControls();BelalMotor.quiet();
  if(marine&&!marine.done&&elOverlay.classList.contains('hide'))marinePause();
  if(rally&&!rally.done&&elOverlay.classList.contains('hide'))racePause();
  save();
}
window.addEventListener('pagehide',parkSession);
document.addEventListener('visibilitychange',function(){
  if(document.hidden)parkSession();
  else {lastFrame=last=performance.now();fpsAcc=fpsN=0;}
});
cvs.addEventListener('webglcontextlost',function(e){
  e.preventDefault();parkSession();
  showLoadError(local('الرسومات توقفت','Graphics stopped'));
});
cvs.addEventListener('webglcontextrestored',function(){location.reload();});
function paintCoupe(i){
  var p=BelalModels.paints[i];
  if(!p||!playerCoupe)return;
  playerCoupe.col=BelalModels.color(p.hex).map(function(v){return v/255;});
  playerCoupe.paint=i;
  try{localStorage.setItem('belalCity.paint',String(i));}catch(e){}
}
function spawnCoupe(){
  G.story={sc:null,rides:0};
  G.goal=G.qpNext=G.qpNextSpot=null;
  updateTraffic(0);
  var pos;
  for(var row=0;row<5&&!pos;row++){
    for(var j=0;j<9;j++){
      var x=-2.8-SP*row,z=-SP+12+j*5;
      if(vehBlocked(x,z,1.4)||onWater(x,z)||carAt(x,z,4.8))continue;
      pos={x:x,z:z};break;
    }
  }
  if(!pos){toast(local('اركب عربية من الشارع','Find a car nearby'));return;}
  playerCoupe={x:pos.x,z:pos.z,v:0,yaw:0,variant:'sport',kind:'parked',parked:true,corniche:true};
  var paint=0;
  try{paint=Number(localStorage.getItem('belalCity.paint'));}catch(e){}
  paintCoupe(Number.isInteger(paint)&&paint>=0&&paint<BelalModels.paints.length?paint:0);
  cars.push(playerCoupe);
  enterCar(playerCoupe);
  P.y=groundY(pos.x,pos.z);
  cam.init=false;cam.yaw=Math.PI;cam.pitch=.28;switchVehicle(selectedCar);
  toast(local('اسحب البنزين لفوق · اختار R للرجوع','Slide gas up · Select R to reverse'));
}
function mobileHud(dt){
  hudTimer-=dt;
  if(hudTimer>0)return;
  hudTimer=.08;
  var meter=$('driveMeter');
  var visible=!!P.car&&!QP.on&&!STORY.on;
  meter.classList.toggle('hide',!visible);
  if(visible){
    meter.firstElementChild.textContent=Math.round(Math.abs(P.car.v)*3.6);
    meter.querySelector('em').style.transform='scaleX('+NIT.tank+')';
  }
  var ride=$('rideAction');
  var pickup=visible&&drvNearPickup(), drop=visible&&drvAtDest();
  ride.classList.toggle('hide',!pickup&&!drop);
  if(pickup||drop)ride.textContent=Math.abs(P.car.v)>2.4?local('هدّي العربية','Slow down'):
    (pickup?local('ركّب الراكب','Pick up'):local('نزّل الراكب','Drop off'));
}
$('rideAction').onclick=function(){if(!drvPickup())drvDrop();};
/* A short, repeatable run. The car returns to the original street on cancel. */
var sprint=null, sprintReturn=null;
var BEST_KEY='belalCity.corniche.time';
function sprintBest(){
  try{
    var t=Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(t)&&t>0?t:0;
  }catch(e){return 0;}
}
function sprintTime(t){return t.toFixed(2)+local(' ث',' s');}
function raceMenu(){
  if(sprint){finishSprint(true);return;}
  if(!freeMode||P.car!==playerCoupe||!playerCoupe||P.car.dead||DRV.on||G.job||PTRIDE){
    closeOverlay();toast(local('ارجع للكوبيه وخلّص المشوار الأول','Finish any job and return to your coupe'));return;
  }
  var best=sprintBest();
  openOverlay('<section class="rideOffer raceCard" data-pause>'+
    '<div class="ovh"><h2>'+local('تحدّي الكورنيش','Corniche sprint')+'</h2><strong dir="ltr">592 m</strong></div>'+
    '<p>'+local('عدّي من الـ٨ بوابات بأسرع وقت. كل بوابة تفوّتها بتزوّد ٣ ثواني.','Drive through all 8 gates. Each miss adds 3 seconds.')+'</p>'+
    '<p>'+local('كل بوابة بـ ١٠ دولار، ومكافأة ٤٠ لو جمعتهم كلهم.','Earn $10 per gate and a $40 perfect run bonus.')+'</p>'+
    (best?'<p>'+local('أفضل وقت · ','Personal best · ')+sprintTime(best)+'</p>':'')+
    '<div class="choices"><button id="startRace" class="big">'+local('روح لخط البداية','Go to start')+'</button>'+
    '<button id="backRace" class="big gray">'+local('رجوع','Back')+'</button></div></section>');
  $('backRace').onclick=function(){$('menuBtn').click();};
  $('startRace').onclick=function(){
    if(sprint||P.car!==playerCoupe)return;
    var c=P.car;
    sprintReturn={x:c.x,z:c.z,yaw:c.yaw,y:P.y,wp:WP,nitro:NIT.tank};
    sprintBegin();
  };
}
function racePosition(x,z,y,yaw){
  releaseControls();
  var c=P.car;
  c.x=P.x=x;c.z=P.z=z;c.yaw=P.ry=yaw;
  c.v=c._st=c._yr=P.sp=0;
  P.y=y;cam.init=false;cam.yaw=yaw+Math.PI;cam.pitch=.26;cam.dist=8.2;
  gearSet('D');
  drawMap();
}
function sprintBegin(){
  closeOverlay();clearWaypoint(true);
  sprint=BelalCoast.begin();
  NIT.tank=1;
  document.body.classList.add('racing');
  racePosition(BelalCoast.center,BelalCoast.start,.19,0);
  $('raceHint').classList.remove('missed');
  $('raceHint').textContent=local('دوس بنزين عشان تبدأ','Press gas to start');
  $('raceHint').classList.remove('hide');
  $('raceClock').textContent='0.00';
  $('raceCount').textContent='0 / '+BelalCoast.gates.length;
  $('raceBar').style.transform='scaleX(0)';
  $('raceHud').classList.remove('hide');
}
function finishSprint(back){
  closeOverlay();
  sprint=null;document.body.classList.remove('racing');
  $('raceHud').classList.add('hide');
  $('raceHint').classList.add('hide');
  var origin=sprintReturn;sprintReturn=null;
  if(!origin)return;
  if(back&&P.car&&P.car===playerCoupe&&!P.car.dead){
    NIT.tank=origin.nitro;
    racePosition(origin.x,origin.z,origin.y,origin.yaw);
  }
  if(origin.wp){
    setWaypoint(origin.wp.x,origin.wp.z,origin.wp.name,true);
    if(origin.wp.jobPin&&WP)WP.jobPin=true;
  }
  save();
}
function sprintTick(dt){
  if(!sprint||sprint.done)return;
  if(!P.car||P.car!==playerCoupe||P.car.dead){finishSprint(false);return;}
  var run=sprint;
  if(Math.abs(P.x-BelalCoast.center)>14||P.z<BelalCoast.start-25){
    sprintBegin();
    toast(local('خرجت من المسار · جرّب تاني','Off course · Try again'));
    return;
  }
  var result=BelalCoast.tick(run,P.x,P.z,dt);
  var total=run.time+run.penalty;
  if(total>0){
    $('raceClock').textContent=total.toFixed(2);
    $('raceBar').style.transform='scaleX('+clamp((P.z-BelalCoast.start)/592,0,1)+')';
    if(!run.running){$('raceHint').classList.add('hide');run.running=true;}
  }
  if(!result)return;
  $('raceCount').textContent=run.hits+' / '+BelalCoast.gates.length;
  if(!result.done){
    $('raceHint').textContent=result.good?local('تمام  ✓','Gate  ✓'):local('فاتتك بوابة  +٣ ث','Missed  +3 s');
    $('raceHint').classList.toggle('missed',!result.good);
    $('raceHint').classList.remove('hide');
    var i=run.index;
    setTimeout(function(){if(sprint===run&&i===run.index)$('raceHint').classList.add('hide');},740);
    return;
  }
  P.car.v=0;
  releaseControls();
  var best=sprintBest(),record=!best||result.score<best;
  if(record){
    best=result.score;
    try{localStorage.setItem(BEST_KEY,String(best));}catch(e){}
  }
  G.money+=result.reward;updMoney();save();
  openOverlay('<section class="rideOffer raceCard" data-pause>'+
    '<div class="ovh"><h2>'+local('خط النهاية','Finish')+'</h2><strong dir="ltr">+$'+result.reward+'</strong></div>'+
    '<p>'+local('الوقت · ','Time · ')+sprintTime(result.score)+' · '+local('منها عقوبة ','including penalty ')+sprintTime(run.penalty)+'</p>'+
    '<p>'+local('البوابات · ','Gates · ')+'<bdi dir="ltr">'+run.hits+' / 8</bdi> · '+(record?local('رقم جديد!','New record!'):local('أفضل وقت · ','Best · ')+sprintTime(best))+'</p>'+
    '<div class="choices"><button class="big" id="raceAgain">'+local('جرّب تاني','Retry')+'</button>'+
    '<button class="big gray" id="raceCity">'+local('ارجع للمدينة','Return')+'</button></div>'+
    '<button class="big gray" id="raceHere">'+local('كمّل الجولة على الكورنيش','Keep driving here')+'</button></section>');
  $('raceAgain').onclick=sprintBegin;
  $('raceCity').onclick=function(){finishSprint(true);};
  $('raceHere').onclick=function(){finishSprint(false);};
}

// The city remains frozen while racing. A saved job in free drive can
// therefore be continued even when entering a race from the title screen.
var rally=null, rallyView=null, quickSlot=null, autoGas=true, rallyTank=1;
var quickPaint=1;
var rallyTable=BelalRally.records(),selectedCar='coupe',raceCamera=0,soloRace=false;
try{
  autoGas=localStorage.getItem('belalCity.autoGas')!=='0';
  var savedCamera=Number(localStorage.getItem('belalCity.raceCamera'));
  if(savedCamera===1||savedCamera===2)raceCamera=savedCamera;
}catch(e){}
function changeRaceCamera(){
  if(!rally||rally.done||!elOverlay.classList.contains('hide'))return;
  raceCamera=(raceCamera+1)%3;
  rally.camera=raceCamera;
  BelalRaceUI.camera(local,raceCamera);
  try{localStorage.setItem('belalCity.raceCamera',String(raceCamera));}catch(e){}
}
$('rCamera').onclick=changeRaceCamera;
function unlockedBarq(){return BelalRally.unlocked('barq',rallyTable);}
function switchVehicle(id){
  selectedCar=BelalRally.unlocked(id,rallyTable)?id:'coupe';
  if(!playerCoupe)return;
  playerCoupe.vehicle=selectedCar;
  playerCoupe.truck=selectedCar==='barq';
  playerCoupe.variant=playerCoupe.truck?'suv':'sport';
  cam.dist=playerCoupe.truck?9.2:8.2;
  cam.init=false;
}
function motorLabel(){
  return local('صوت المحرك','Engine sound')+' · '+(BelalMotor.enabled?local('شغال','On'):local('مقفول','Off'));
}
function connectMotor(btn){
  if(!btn)return;
  btn.textContent=motorLabel();
  btn.onclick=function(){
    if(BelalMotor.toggle())ensureAudio();
    btn.textContent=motorLabel();
  };
}
function rallyOptions(){
  connectMotor($('raceMotor'));
  $('autoGas').onclick=function(){
    autoGas=!autoGas;
    $('autoGas').setAttribute('aria-pressed',String(autoGas));
    document.body.classList.toggle('rallyAuto',!!rally&&autoGas);
    try{localStorage.setItem('belalCity.autoGas',autoGas?'1':'0');}catch(e){}
  };
  $('raceSteer').onclick=function(){
    BelalMobile.toggleSteer();steerLayout();
    $('raceSteer').textContent=BelalRaceUI.steerName(local);
  };
}
function rallyMenu(){
  if((!freeMode&&!quickSlot)||sprint||rally)return;
  releaseControls();
  var times=soloRace?BelalRally.tracks.map(function(track,id){
    return BelalTrial.load({id:id,length:track.length});
  }):[];
  openOverlay(BelalRaceUI.picker(local,rallyTable,autoGas,selectedCar,soloRace,times));
  elOvCard.scrollTop=0;
  $('gridRace').onclick=function(){if(soloRace){soloRace=false;rallyMenu();}};
  $('gridTrial').onclick=function(){if(!soloRace){soloRace=true;rallyMenu();}};
  garageAction($('pickCar'),function(){openGarage(true);});
  $('leaveRace').onclick=function(){
    closeOverlay();
    if(!built){
      if(started){started=false;location.reload();return;}
      quickSlot=null;selectedCar='coupe';rallyTable=BelalRally.records();
      document.body.classList.remove('chooseRally');
    }
  };
  BelalRally.tracks.forEach(function(track,i){
    $('route'+i).onclick=function(){beginRally(i);};
  });
  rallyOptions();
}
function quickStart(){
  starting=true;freeMode=true;SAVE_KEY=FREE_KEY;
  G.money=Number.isFinite(quickSlot.money)?quickSlot.money:START_MONEY;
  wantLandscape();ensureAudio();
  $('start').classList.add('hide');
  document.body.classList.remove('chooseRally');
  started=true;resize();setTimeout(checkRot,900);requestAnimationFrame(frame);
}
function beginRally(id){
  if(!built&&!started)quickStart();
  releaseControls();
  if(!rally)rallyTank=NIT.tank;
  rally=BelalRally.start(id,selectedCar,soloRace);
  rally.camera=raceCamera;
  if(soloRace)rally.trial=BelalTrial.begin(rally,BelalTrial.load(rally.path));
  BelalRaceUI.init(local,rally);
  try{
    if(!rallyView)rallyView=BelalRallyView.create(gl,rally.path,BelalModels,Buf,m4persp,m4look,m4mul);
    setDriveUI(true);
    NIT.tank=1;
    document.body.classList.add('inRally');
    document.body.classList.toggle('rallyAuto',autoGas);
    $('rallyHud').classList.remove('hide');
    $('driveMeter').classList.remove('hide');
    $('nitroTxt').textContent=local('نيترو','Nitro');
    $('thrTxt').textContent=local('بنزين','Gas');
    closeOverlay();resize();
    rallyFrame(0);
    last=lastFrame=performance.now();fpsAcc=fpsN=0;
  }catch(err){
    console.error(err);leaveRally();
    toast(local('تعذّر تحميل مسار الرالي','Could not load the rally track'));
  }
}
function leaveRally(choose){
  releaseControls();
  if(rallyView)rallyView.dispose();
  rally=rallyView=null;
  document.body.classList.remove('inRally','rallyAuto');
  $('rallyHud').classList.add('hide');
  NIT.tank=rallyTank;
  $('drvNitro').classList.toggle('empty',NIT.tank<.02);
  closeOverlay();
  setDriveUI(!!P.car);
  BelalMotor.quiet();
  if(choose===true){
    // Keep the existing animation loop paused on the picker, without
    // allocating city buffers or retaining the previous track's buffers.
    if(built){applyLang();gearSet(GEAR);resize();cam.init=false;hudTimer=0;mobileHud(0);}
    rallyMenu();return;
  }
  if(!built){
    started=false;
    startGame(true);
    return;
  }
  applyLang();gearSet(GEAR);resize();
  cam.init=false;hudTimer=0;mobileHud(0);
  last=lastFrame=performance.now();fpsAcc=fpsN=0;
  save();
}
function raceResume(){
  closeOverlay();
  last=lastFrame=performance.now();
}
function raceActions(){
  $('repeatRace').onclick=function(){beginRally(rally.path.id);};
  $('changeRace').onclick=function(){leaveRally(true);};
  $('returnCity').onclick=function(){leaveRally(false);};
}
function racePause(){
  if(!rally||rally.done)return;
  releaseControls();
  openOverlay(BelalRaceUI.pause(local,rally,autoGas));
  elOvCard.scrollTop=0;
  $('resumeRace').onclick=raceResume;
  raceActions();
  rallyOptions();
}
function rallyFrame(dt){
  if(rally.claimed)return;
  var vec=inputVec(),previousImpact=rally.flash;
  var braking=IN.brake>.05||GP.brake||KEYS[' ']||vec[0]<-.1;
  BelalRally.tick(rally,dt,{
    gas:braking?0:autoGas?1:Math.max(IN.gas,vec[0],0),
    steer:vec[1]+IN.steer,brake:braking,drift:IN.drift||KEYS['z'],
    nitro:NIT.on||KEYS.shift||GP.run
  });
  NIT.tank=rally.fuel;
  var accel=braking||rally.count?0:autoGas?1:Math.max(IN.gas,vec[0],0);
  BelalMotor.step(AC,rally.player.v,accel,rally.slip||braking,rally.push,rally.player.vehicle==='barq');
  if(BelalMotor.enabled&&rally.flash>previousImpact&&rally.flash>.1)crashSfx(.31);
  var label=autoGas?local('تلقائي','Auto'):local('بنزين','Gas');
  if($('thrTxt').textContent!==label)$('thrTxt').textContent=label;
  if(rally.trial)rally.trial.update();
  rallyView.draw(rally,playerCoupe?playerCoupe.paint:quickPaint,dt);
  BelalRaceUI.dashboard(local,rally);
  if(rally.done){
    if(rally.trial){
      var prize=rally.trial.finish();
      var stored=!prize.record||BelalTrial.store(prize.saved);
      openOverlay(BelalRaceUI.trialResult(local,rally,prize,stored));
    }else{
      var payout=BelalRally.claim(rally,rallyTable);
      rallyTable=payout.table;
      G.money+=payout.reward;updMoney();
      if(payout.unlock||payout.unlockGT){
        switchVehicle(payout.unlockGT?'mawg':'barq');
        if(!built)try{localStorage.setItem('belalCity.paint',String(quickPaint));}catch(e){}
      }
      save();
      openOverlay(BelalRaceUI.result(local,rally,payout));
    }
    releaseControls();
    elOvCard.scrollTop=0;
    raceActions();
  }
}

// On a rapid return from the 3D canvas Chrome can suppress the compatibility
// click, even after delivering a complete tap on the menu. Accept a stationary
// one-finger tap once. Leave scroll gestures and keyboard/mouse clicks native.
function garageAction(btn,action){
  var start=null;
  btn.onclick=action;
  btn.ontouchstart=function(e){start=e.touches.length===1?e.touches[0]:null;};
  function moved(touch){
    return !start||!touch||touch.identifier!==start.identifier||
      Math.hypot(touch.clientX-start.clientX,touch.clientY-start.clientY)>10;
  }
  btn.ontouchmove=function(e){
    if(e.touches.length!==1||moved(e.touches[0]))start=null;
  };
  btn.ontouchcancel=function(){start=null;};
  btn.ontouchend=function(e){
    var tap=!e.touches.length&&!moved(e.changedTouches[0]);
    start=null;
    if(!tap||!e.cancelable)return;
    e.preventDefault();action();
  };
}
var garageViewer=null,garageCar='coupe',garagePaint=0,garagePicker=false;
function garagePreview(){
  var name=garageCar,locked=!BelalRally.unlocked(name,rallyTable);
  $('gTitle').textContent=name==='coupe'?local('كوبيه الكورنيش','Corniche coupé'):BelalRaceUI.carName(local,name);
  $('gCoupe').setAttribute('aria-pressed',String(name==='coupe'));
  $('gTruck').setAttribute('aria-pressed',String(name==='barq'));
  $('gGT').setAttribute('aria-pressed',String(name==='mawg'));
  $('gApply').textContent=locked?local('افتحها في الرالي','Race to unlock'):
    garagePicker?local('اختار للسباق','Select car'):local('اركب العربية','Drive this car');
  var count=rallyTable.filter(function(row){return row.best;}).length;
  $('gHint').textContent=locked?(name==='barq'?local('كمّل أي سباق عشان تفتح برق','Finish a rally to unlock Barq'):
      local('كمّل مسارات الرالي','Complete rally courses')+' · '+count+' / 3'):
    (name==='barq'?local('انطلاقة قوية','Quick start'):name==='mawg'?local('سرعة أعلى','High top speed'):local('لفّات أسهل','Agile steering'))+
      ' · '+local('اسحب عشان تلف العربية','Drag to rotate');
  $('gPaint').querySelectorAll('button').forEach(function(b,i){
    b.setAttribute('aria-pressed',String(garagePaint===i));
  });
  garageViewer.show(name,garagePaint);
}
function hideGarage(returnToMenu){
  $('showroom').classList.add('hide');
  if(returnToMenu)elOverlay.classList.remove('hide');
  else closeOverlay();
  last=lastFrame=performance.now();
}
function openGarage(picker){
  garagePicker=picker===true;
  if((!garagePicker&&(!playerCoupe||P.car!==playerCoupe))||sprint||rally)return;
  // Preserve the pause menu and scroll position when previewing a car.
  elOverlay.classList.add('hide');releaseControls();BelalMotor.quiet();
  $('showroom').classList.remove('hide');
  garageCar=selectedCar;garagePaint=playerCoupe?playerCoupe.paint||0:quickPaint;
  $('gBack').textContent=local('رجوع','Back');
  $('gTruck').textContent=local('برق 4×4','Barq 4×4');
  $('gCoupe').textContent=local('كوبيه','Coupé');
  $('gGT').textContent=local('موج GT','Mawg GT');
  $('gCaption').textContent=local('جراج بلال','Garage');
  garageAction($('gBack'),function(){hideGarage(true);});
  $('gTruck').onclick=function(){garageCar='barq';garagePreview();};
  $('gCoupe').onclick=function(){garageCar='coupe';garagePreview();};
  $('gGT').onclick=function(){garageCar='mawg';garagePreview();};
  $('gLeft').onclick=function(){garageViewer.turn(-.54);};
  $('gRight').onclick=function(){garageViewer.turn(.54);};
  $('gApply').onclick=function(){
    hideGarage();
    if(!BelalRally.unlocked(garageCar,rallyTable)){soloRace=false;rallyMenu();return;}
    switchVehicle(garageCar);
    if(built){
      paintCoupe(garagePaint);save();
    }else if(quickSlot){
      quickPaint=garagePaint;
      quickSlot.vehicle=selectedCar;quickSlot.barq=selectedCar==='barq';
      try{
        localStorage.setItem('belalCity.paint',String(quickPaint));
        localStorage.setItem(FREE_KEY,JSON.stringify(quickSlot));
      }catch(e){}
    }
    if(garagePicker)rallyMenu();
  };
  $('gPaint').textContent='';
  BelalModels.paints.forEach(function(p,i){
    var btn=document.createElement('button');
    btn.setAttribute('aria-label',local(p.name,'Color '+(i+1)));
    btn.style.backgroundColor='#'+p.hex.toString(16).padStart(6,'0');
    btn.onclick=function(){garagePaint=i;garagePreview();};
    $('gPaint').appendChild(btn);
  });
  try{
    if(!garageViewer)garageViewer=BelalGarage.create($('gCanvas'));
    garagePreview();
  }catch(error){
    console.warn('Vehicle preview unavailable',error);
    hideGarage(true);
    toast(local('معاينة العربية مش متاحة على الجهاز ده','Vehicle preview unavailable'));
  }
}

function mobileMenu(){
  var text='<div class="pauseGrid">';
  if(playerCoupe&&P.car===playerCoupe){
    text+='<div id="garage">';
    if(!sprint)text+='<button id="mGarage">'+local('الجراج 3D','3D garage')+'</button>';
    BelalModels.paints.forEach(function(p,i){
      text+='<button style="background:#'+p.hex.toString(16).padStart(6,'0')+'" data-paint="'+i+
        '" aria-pressed="'+(playerCoupe.paint===i)+'" aria-label="'+local(p.name,'Color '+(i+1))+'"></button>';
    });
    text+='</div>';
  }
  text+='<button class="big" id="mResume">'+local('كمّل اللعب','Resume')+'</button>';
  if(jobAvailable())text+='<button class="big" id="mJobs">'+local('شغل الشارع','Street jobs')+'</button>';
  if(P.car&&P.car.boat)text+='<button class="big" id="mPier">'+local('ارجع للرصيف','Back to pier')+'</button>';
  if(freeMode&&!sprint)text+='<button class="big" id="mRally">'+local('الرالي وضد الساعة','Rally & time trial')+'</button>';
  if(freeMode&&!sprint&&!INDOOR&&!PTRIDE)text+='<button class="big" id="mMarina">'+local('المارينا','Marina')+'</button>';
  if(freeMode&&P.car===playerCoupe&&P.car&&!sprint&&unlockedBarq())
    text+='<button class="big" id="mTruck">'+(selectedCar==='barq'?local('اركب الكوبيه','Switch to coupe'):local('اركب برق 4×4','Drive Barq 4×4'))+'</button>';
  if(freeMode&&P.car===playerCoupe&&P.car&&!DRV.on)text+='<button class="big" id="mRace">'+(sprint?local('اخرج من التحدّي','Exit sprint'):local('تحدّي الكورنيش','Corniche sprint'))+'</button>';
  if(lastPending())text+='<button class="big" id="mLast">'+local('آخر مشوار','Last ride')+'</button>';
  if((freeMode||storyGate()||(lastPending()&&lastRide.phase==='waiting'))&&!sprint&&!(P.car&&P.car.boat))text+='<button class="big blue" id="mRide">'+(DRV.on?local('إلغاء الشغل','Stop driving jobs'):local('طلب مشوار','Find a fare'))+'</button>';
  text+='<button class="big blue" id="mQuality">'+local('الرسومات','Graphics')+' · '+qualityName()+'</button>';
  text+='<button class="big blue" id="mSteer">'+local('التوجيه','Steering')+' · '+(BelalMobile.arrows?local('أسهم','Arrows'):local('دركسيون','Wheel'))+'</button>';
  text+='<button class="big blue" id="mMotor"></button>';
  text+='<button class="big gray" id="mHome">'+local('حفظ ورجوع للبداية','Save and return to title')+'</button></div>';
  return text;
}
function wireMenu(){
  releaseControls();
  $('mResume').onclick=closeOverlay;
  connectMotor($('mMotor'));
  elOvCard.scrollTop=0;
  $('mQuality').onclick=function(){nextQuality();render();$('menuBtn').click();};
  $('mSteer').onclick=function(){BelalMobile.toggleSteer();steerLayout();$('menuBtn').click();};
  $('mHome').onclick=function(){save();location.reload();};
  if($('mRace'))$('mRace').onclick=raceMenu;
  if($('mRally'))$('mRally').onclick=rallyMenu;
  if($('mMarina'))$('mMarina').onclick=marinePicker;
  if($('mJobs'))$('mJobs').onclick=workBoard;
  if($('mPier'))$('mPier').onclick=boatReturnPanel;
  if($('mTruck'))$('mTruck').onclick=function(){switchVehicle(selectedCar==='barq'?'coupe':'barq');save();closeOverlay();};
  if($('mLast'))$('mLast').onclick=function(){closeOverlay();lastPrompt();};
  if($('mRide'))$('mRide').onclick=function(){closeOverlay();drvToggle();};
  if($('mGarage'))garageAction($('mGarage'),openGarage);
  if($('garage'))$('garage').onclick=function(e){
    if(!e.target.hasAttribute('data-paint'))return;
    paintCoupe(+e.target.getAttribute('data-paint'));closeOverlay();
  };
}

if($('stickBtn'))$('stickBtn').addEventListener('click',function(e){
  e.preventDefault();G.invStick=!G.invStick;saveSettings();updStickBtn();toast(t('stickNow'));
});
$('btnLang2').addEventListener('click',function(){LANG=LANG==='ar'?'en':'ar';applyLang();saveSettings();});
$('btnFs').addEventListener('click',function(){
  var el=document.documentElement;
  try{ if(el.requestFullscreen)el.requestFullscreen({navigationUI:'hide'}); }catch(e){}
  setTimeout(function(){resize();checkRot();},300);
});
$('menuBtn').addEventListener('click',function(){
  if(typeof BUST!=='undefined'&&BUST.freeze>0)return;
  if(rally){racePause();return;}
  var keys=Object.keys(G.items);
  var inv=keys.length?keys.map(function(k){return ti(k)+' x'+G.items[k];}).join(' · '):t('nothing');
  var h='<section class="pausePanel" data-pause><div class="ovh"><h2>'+t('menu')+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('money')+' <b dir="ltr" style="color:#8ef7a8">$'+G.money.toLocaleString()+'</b>'+
     (G.house?' · '+t('myHome')+' #'+G.house:'')+'</div>';
  h+=mobileMenu();
  h+='<div class="ovsub">'+t('inventory')+' · '+inv+'</div>';
  h+='<div class="pauseGrid"><button class="big blue" id="mPhone">'+t('phone')+'</button>';
  h+='<button class="big blue" id="mStick">'+t('stickInv')+': <b>'+(G.invStick?t('stickOn'):t('stickOff'))+'</b></button>';
  h+='<button class="big blue" id="mLang">'+t('lang')+'</button>';
  h+='<button class="big gray" id="mReset">'+t('reset')+'</button></div></section>';
  openOverlay(h);
  wireMenu();
  $('mPhone').onclick=function(){GTA.close();if(typeof openPhone==='function')openPhone();};
  $('mStick').onclick=function(){G.invStick=!G.invStick;saveSettings();updStickBtn();toast(t('stickNow'));$('menuBtn').click();};
  updStickBtn();
  $('mLang').onclick=function(){LANG=LANG==='ar'?'en':'ar';applyLang();saveSettings();$('menuBtn').click();};
  $('mReset').onclick=function(){
    if(sprint)return;
    var note=freeMode?
      local('هتمسح الجولة الحرة وتقدّم المارينا ونتايج الرالي وتسجيلات ضد الساعة. حفظ القصة هيفضل زي ما هو.','Reset free drive, marina progress, rally scores and time trial ghosts? Your story save will stay intact.'):
      local('هتبدأ القصة من الأول وهتفقد تقدمك فيها. حفظ الجولة الحرة هيفضل زي ما هو.','Reset all story progress? Your free drive save will stay intact.');
    openOverlay('<section class="rideOffer" data-pause><h2>'+t('reset')+'</h2><p>'+note+'</p>'+
      '<div class="choices"><button class="big" id="resetCancel">'+local('رجوع','Back')+'</button>'+
      '<button class="big gray" id="resetOK">'+local('امسح وابدأ من جديد','Reset this mode')+'</button></div></section>');
    $('resetCancel').onclick=function(){$('menuBtn').click();};
    $('resetOK').onclick=function(){
      try{
        // The explicit fresh slot prevents re-importing a legacy save after a reset.
        localStorage.setItem(SAVE_KEY,JSON.stringify({fresh:true,gift:1,money:START_MONEY,items:{}}));
        if(freeMode){
          localStorage.removeItem(BEST_KEY);
          BelalRally.tracks.forEach(function(_,i){localStorage.removeItem(BelalTrial.key(i));});
        }
      }catch(error){toast(local('تعذّر حفظ التغيير','Could not save the change'));return;}
      started=false;location.reload();
    };
  };
});

window.GTA={
  marina:marineStats,
  pierWater:function(){return {active:!!pierWater,static:coastFallback,aboard:!!(P.car&&P.car.boat)};},
  sprint:function(){return sprint?{index:sprint.index,hits:sprint.hits,time:sprint.time,penalty:sprint.penalty,done:sprint.done}:null;},
  mobileStats:function(){return {free:!!freeMode,city:cityTiles&&cityTiles.stats,car:!!(P.car&&P.car.corniche),quality:BelalMobile.mode.name[1],gear:GEAR,steering:IN.steer};},
  enterRoom:function(kind,src){enterInterior(kind,typeof src==='string'?{key:src,id:src}:(src||null));return !!INDOOR;},
  roomNow:function(){return INDOOR?{kind:INDOOR.kind,floor:INDOOR.floor,at:{x:INDOOR.at.x,z:INDOOR.at.z},src:(INDOOR.src?(INDOOR.src.key||INDOOR.src.id||''):''),x:Math.round(P.x*10)/10,z:Math.round(P.z*10)/10,up:INDOOR.up||0}:null;},
  buyState:function(){var b=document.getElementById('buyBtn');return {shown:!!b&&!b.classList.contains('hide'),text:b?b.textContent:'',target:(typeof buyTarget==='function'&&buyTarget())?buyTarget().price:0};},
  shadowOn:function(){return SHADOW.on;},
  colliders:function(){return colliders;},
  gY:function(x,z){return groundY(x,z);},
  apts:function(){return apartments.map(function(a){return {id:a.id,x:a.x,z:a.z,nx:a.nx,nz:a.nz};});},
  traffic:function(){return cars.filter(function(c){return c.kind==='traffic';}).map(function(c){return {x:c.x,z:c.z,yaw:c.yaw,v:c.v};});},
  deckAt:function(x,z){return deckY(x,z);},
  audioRms:function(){return (typeof auRms==='function')?auRms():{ready:false};},
  audioPlay:function(n){if(typeof auPlay==='function'){auPlay(n);return true;}return false;},
  audioOffline:function(){return (typeof auOfflineAll==='function')?auOfflineAll():Promise.resolve([]);},
  audioStack:function(){return (typeof auOfflineStack==='function')?auOfflineStack():Promise.resolve({});},
  audioMaster:function(v){if(typeof AU==='undefined')return null;if(v!==undefined){AU_LEVEL.master=v;if(AU.g)AU.g.master.gain.value=v;return v;}return AU_LEVEL.master;},
  audioBus:function(n,v){if(typeof AU==='undefined'||!AU.ready)return null;if(v!==undefined){AU_LEVEL[n]=v;if(AU.bus[n])AU.bus[n].gain.value=v;return AU_LEVEL[n];}return AU_LEVEL[n];},
  stairAt:function(x,z){return (typeof stairYAt==='function')?stairYAt(x,z):null;},
  stairBox:function(){return (typeof STAIR_HOUSE!=='undefined'&&STAIR_HOUSE)?{x0:STAIR_HOUSE.x0,x1:STAIR_HOUSE.x1,z0:STAIR_HOUSE.z0,z1:STAIR_HOUSE.z1,dir:STAIR_HOUSE.dir,rise:STAIR_HOUSE.rise}:null;},
  roomUp:function(){return INDOOR?(INDOOR.up?1:0):-1;},
  roomAt:function(){return INDOOR?{kind:INDOOR.kind,x:INDOOR.at?INDOOR.at.x:0,z:INDOOR.at?INDOOR.at.z:0,up:INDOOR.up?1:0}:null;},
  decks:function(){return DECKS.map(function(d){return {x0:d.x0,x1:d.x1,z0:d.z0,z1:d.z1,y:d.y,ramp:d.ramp||''};});},
  trafficDbg:function(){return cars.filter(function(c){return c.kind==='traffic';}).map(function(c){
    return {x:+c.x.toFixed(2),z:+c.z.toFixed(2),ax:c.ax,line:c.line,pos:+c.pos.toFixed(2),dir:c.dir,
      v:+c.v.toFixed(2),why:c._why||'',stuck:+(c.stuck||0).toFixed(2),
      dd:+Math.hypot(P.x-c.x,P.z-c.z).toFixed(1),jd:junctionAhead(c),lc:lightCol(c.ax),
      rec:c.rec||0,nf:c.nf||0,sp:c.sp,st:+(c.st||0).toFixed(2),
      near:(function(){var m=1e9;for(var q=0;q<cars.length;q++){var o2=cars[q];if(o2===c||o2.parked)continue;
        if(o2.kind!=='traffic'&&o2.kind!=='player')continue;var e=Math.hypot(o2.x-c.x,o2.z-c.z);if(e<m)m=e;}return +m.toFixed(2);})()};});},
  placeCar:function(x,z,yaw){if(P.car){P.car.x=x;P.car.z=z;P.car.yaw=yaw;P.car.v=0;P.x=x;P.z=z;}return !!P.car;},
  carGap:function(){var c=P.car;if(!c)return {gap:999,near:0};var g=1e9,n=0;
    for(var i=0;i<cars.length;i++){var o=cars[i];if(o===c)continue;
      var d=Math.hypot(o.x-c.x,o.z-c.z);if(d<60)n++;if(d<g)g=d;}
    return {gap:g,near:n,x:c.x,z:c.z,v:c.v};},
  lt:function(){return {t:+LT.t.toFixed(1),x:lightCol('x'),z:lightCol('z'),n:TJUNC.length};},
  roadBoxes:function(){ROADBOX.sort(function(a,b){return b.dep-a.dep;});return {n:ROADBOX.length,top:ROADBOX.slice(0,25)};},
  roadCheck:function(){var bad=[],tol=0.35,cen=0,deep=0,maxd=0;
    for(var i=0;i<colliders.length;i++){var c=colliders[i];
      if(c.int)continue;
      var cx=(c.x0+c.x1)/2, cz=(c.z0+c.z1)/2;
      for(var k=-HALF;k<=HALF;k++){var r=k*SP,dep=-1;
        if(c.x0<r+RW2-tol&&c.x1>r-RW2+tol){dep=Math.min(c.x1-(r-RW2),(r+RW2)-c.x0);bad.push({i:i,x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,axis:'z',road:r,depth:dep});}
        else if(c.z0<r+RW2-tol&&c.z1>r-RW2+tol){dep=Math.min(c.z1-(r-RW2),(r+RW2)-c.z0);bad.push({i:i,x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,axis:'x',road:r,depth:dep});}
        if(dep>=0){if(Math.abs(cx-r)<RW2-tol||Math.abs(cz-r)<RW2-tol)cen++;if(dep>4)deep++;if(dep>maxd)maxd=dep;break;}
      }}
    return {total:colliders.length,bad:bad.length,centreInRoad:cen,deepOver4:deep,maxDepth:+maxd.toFixed(2),sample:bad.slice(0,12)};},
  trees:function(){return trees.slice(0,40);},
  misNow:function(){return {on:MIS.on,parked:!!MIS.parked,auto:autoWork,step:MIS.step,kind:MIS.kind,title:MIS.title,offers:MIS.offers,t:+MIS.t.toFixed(1),car:!!MIS.car,tgt:MIS.target?{x:Math.round(MIS.target.x),z:Math.round(MIS.target.z),v:+((MIS.target.v||0)).toFixed(1)}:null,gap:MIS.target?Math.round(misDist(MIS.target.x,MIS.target.z)):null,
    carDead:MIS.car?!!MIS.car.dead:null,carKind:MIS.car?MIS.car.kind:null,pay:MIS.pay,
    from:MIS.from?{x:Math.round(MIS.from.x),z:Math.round(MIS.from.z)}:null,
    to:MIS.to?{x:Math.round(MIS.to.x),z:Math.round(MIS.to.z)}:null,task:(document.getElementById('task')||{}).textContent};},
  misStart:function(){return misStart();},
  misSet:function(o){o=o||{};if(o.limit!==undefined)MIS.limit=o.limit;if(o.cool!==undefined)MIS.cool=o.cool;if(o.tight!==undefined)MIS.tight=o.tight;if(o.force!==undefined)MIS.force=o.force;return {limit:MIS.limit,cool:MIS.cool,tight:MIS.tight,force:MIS.force};},
  pcarIdx:function(){for(var i=0;i<cars.length;i++)if(P.car&&cars[i]===P.car)return i;return -1;},
  misCarIdx:function(){for(var i=0;i<cars.length;i++)if(cars[i]===MIS.car)return i;return -1;},
  actNow:function(){return {on:ACT.on,peds:ACT.peds,pedsTotal:ACT.pedsTotal,cars:ACT.cars,carsTotal:ACT.carsTotal,pedMs:+ACT.pedMs.toFixed(2),carMs:+ACT.carMs.toFixed(2),pedAct:PED_ACT,carAct:CAR_ACT};},
  sweepInfo:function(){return {live:(cityTiles&&cityTiles.stats?cityTiles.stats.live:null),boxes:QP_SWEEP.n,hidden:(cityTiles&&typeof cityTiles.hiddenCount==='number')?cityTiles.hiddenCount:-1,hasHide:!!(cityTiles&&cityTiles.hide),keys:cityTiles?Object.keys(cityTiles):null};},
  crime:function(name){
    var before=WANT.heat, added=commitCrime(name);
    return {crime:name,added:added,heat:Math.round(WANT.heat*10)/10,stars:WANT.stars,before:Math.round(before*10)/10};
  },
  crimeTable:function(){var o={};for(var k in CRIME)o[k]=CRIME[k];return o;},
  crimeSeen:function(){return crimeSeen();},
  crimeState:function(){return {last:CRIME_LAST,count:CRIME_COUNT,heat:Math.round(WANT.heat*10)/10,stars:WANT.stars,
    calls:CALLS.length,callList:CALLS.map(function(c){return {crime:c.crime,t:+c.t.toFixed(2),x:Math.round(c.x),z:Math.round(c.z)};})};},
  crimeTick:function(s){crimeCallTick(s);return GTA.crimeState();},
  wantedSet:function(n){WANT.heat=Math.max(0,Math.min(10,n));startPursuit();updStars();if(!WANT.stars)clearPolice();return WANT.stars;},
  roadblock:function(){return RB.on?{x:RB.on.x,z:RB.on.z,cars:RB.on.cars.length,cops:WANT.cops.length}:null;},
  roadblockSpawn:function(){RB.cool=0;return spawnRoadblock()?{x:RB.on.x,z:RB.on.z,cars:RB.on.cars.length}:null;},
  policeState:function(){return {stars:WANT.stars,heat:Math.round(WANT.heat*10)/10,
    searching:WANT.searching,seconds:WANT.seconds,
    police:WANT.police.map(function(c){return {x:Math.round(c.x),z:Math.round(c.z),v:Math.round(c.v),yaw:Math.round(c.yaw*100)/100,dead:!!c.dead,rel:!!c.released};}),
    cops:WANT.cops.map(function(q){return {x:Math.round(q.x),z:Math.round(q.z),down:Math.round((q.down||0)*10)/10};}),
    heli:WANT.heli?{x:Math.round(WANT.heli.x),z:Math.round(WANT.heli.z)}:null};},
  knockNear:function(power){var best=null,bd=1e9;
    for(var i=0;i<peds.length;i++){var d=Math.hypot(peds[i].x-P.x,peds[i].z-P.z);if(d<bd){bd=d;best=peds[i];}}
    if(!best)return null;
    pedKnock(best,power||4.0,P.x,P.z);
    return {x:best.x,z:best.z,mode:best.mode,downT:best.downT,d:bd};},
  pedState:function(){var o=[];
    for(var i=0;i<peds.length;i++){var d=Math.hypot(peds[i].x-P.x,peds[i].z-P.z);
      if(d<30)o.push({x:Math.round(peds[i].x*10)/10,z:Math.round(peds[i].z*10)/10,mode:peds[i].mode||'walk',downT:Math.round((peds[i].downT||0)*100)/100});}
    return o;},
  kidsToggle:function(v){KIDS_DRAW=v?1:0;return KIDS_DRAW;},
  ballFreeze:function(v){BALL_FREEZE=v?1:0;return BALL_FREEZE;},
  vcount:function(){return {stat:Math.round(STATIC.n/STRIDE),dyn:Math.round(DYN.n/STRIDE)};},
  kidsInfo:function(){var w=0;for(var i=0;i<peds.length;i++)if(peds[i].kid)w++;
    return {games:GAMES.length,walkers:w,pitch:PITCH?{x:PITCH.x,z:PITCH.z,w:PITCH.w,d:PITCH.d}:null,
      balls:GAMES.map(function(g){return {x:Math.round(g.ball.x*10)/10,z:Math.round(g.ball.z*10)/10,v:Math.round(Math.hypot(g.ball.vx,g.ball.vz)*10)/10,y:Math.round(g.ball.y*100)/100};}),
      kids:GAMES.map(function(g){return g.kids.map(function(k){return {x:Math.round(k.x*10)/10,z:Math.round(k.z*10)/10,mode:k.mode};});})};},
  kidsWalkers:function(){var o=[];for(var i=0;i<peds.length;i++){var q=peds[i];if(q.kid)o.push({x:Math.round(q.x*10)/10,z:Math.round(q.z*10)/10});}return o;},
  jobsList:function(){var o=[];for(var i=0;i<jobs.length;i++)o.push({k:jobs[i].key,x:jobs[i].x,z:jobs[i].z});return o;},
  touchNow:function(){if(!P.car)return null;var c=P.car,o={touch:0,minD:1e9,who:''};
    var probe={x:c.x,z:c.z,yaw:c.yaw,variant:c.variant};
    for(var i=0;i<cars.length;i++){var q=cars[i];if(q===c||q.dead)continue;
      var d=Math.hypot(q.x-c.x,q.z-c.z);if(d<o.minD){o.minD=+d.toFixed(2);o.who=q.kind;}
      if(carsTouch(probe,q,0))o.touch++;}
    return o;},
  placeCar:function(x,z,yaw,v){if(!P.car)return 0;var c=P.car;c.x=x;c.z=z;c.yaw=yaw;c.v=v||0;P.x=x;P.z=z;P.ry=yaw;cam.init=false;return 1;},
  setV:function(v){if(P.car)P.car.v=v;return P.car?v:null;},
  seatProbe:function(){if(!P.car)return null;var c=P.car,vv=c.variant;
    var VSC=BODYH[vv]||1, y=groundY(c.x,c.z);
    var ROOF=y+((typeof DRVROOF!=='undefined'&&DRVROOF[vv])||1.15)*VSC;
    var maxY=-1e9,minY=1e9;
    for(var i=0;i<DRVB.n;i+=STRIDE){var yy=DRVB.a[i+1];if(yy>maxY)maxY=yy;if(yy<minY)minY=yy;}
    return {v:vv,roof:+ROOF.toFixed(3),top:+maxY.toFixed(3),bot:+minY.toFixed(3),over:+(maxY-ROOF).toFixed(3)};},
  setMyVariant:function(v){if(!P.car)return 0;P.car.variant=v;return 1;},
  probeAudio:function(k){var u=(typeof A1M1_DATA!=='undefined')&&A1M1_DATA[k];if(!u)return 0;
    window.__ad=window.__ad||{};var a=new Audio(u);
    a.onloadedmetadata=function(){window.__ad[k]=+a.duration.toFixed(2);};
    a.onerror=function(){window.__ad[k]='ERR';};return u.length;},
  audioDur:function(k){return (window.__ad||{})[k]||null;},
  probeAudio2:function(k){var u=QP_AUDIO[k];if(!u)return 0;window.__ad2=window.__ad2||{};
    var a=new Audio(u);a.onloadedmetadata=function(){window.__ad2[k]=+a.duration.toFixed(2);};
    a.onerror=function(){window.__ad2[k]='ERR';};return u.length;},
  audioDur2:function(k){return (window.__ad2||{})[k]||null;},
  durOf:function(k){return QP_DUR[k]===undefined?null:QP_DUR[k];},
  todNow:function(){return +TOD.toFixed(2);},
  qpForce:function(id){return qpPlay(id,null);},
  abSame:function(){var now=document.getElementById('btnAtk');return {same:window.__abRef===now,
    inDoc:!!(now&&document.body.contains(now)),pe:now?getComputedStyle(now).pointerEvents:'?',
    disp:now?getComputedStyle(now).display:'?'};},
  knockNearest:function(){var best=null,bd=1e9;
    for(var i=0;i<peds.length;i++){var pd=peds[i];if(pd.mode==='gone'||pd.x===undefined)continue;
      var d=Math.hypot(pd.x-P.x,pd.z-P.z);if(d<bd){bd=d;best=pd;}}
    if(!best)return 0;pedKnock(best,7.5,P.x,P.z,1);return 1;},
  pedAt:function(x,z){var best=null,bd=1e9;
    for(var i=0;i<peds.length;i++){var pd=peds[i];if(pd.mode==='gone'||pd.x===undefined)continue;
      var d=Math.hypot(pd.x-x,pd.z-z);if(d<bd){bd=d;best=pd;}}
    if(!best)return null;var LK=pedLook(best);
    var dc=Math.hypot(best.x-cam.ex,best.z-cam.ez);
    return {dist:+dc.toFixed(1),near:dc<22,skin:LK.skin.map(function(v){return +v.toFixed(2);}),
      hair:LK.hair.map(function(v){return +v.toFixed(2);}),build:LK.build,
      col:(best.col||[]).map(function(v){return +v.toFixed(2);}),sz:+(best.sz||1).toFixed(2)};},
  pedLookNow:function(){var best=null,bd=1e9;
    for(var i=0;i<peds.length;i++){var pd=peds[i];if(pd.mode==='gone'||pd.x===undefined)continue;
      var d=Math.hypot(pd.x-cam.ex,pd.z-cam.ez);if(d<bd){bd=d;best=pd;}}
    if(!best)return null;var LK=pedLook(best);
    return {d:+bd.toFixed(1),near:bd<22,skin:LK.skin.map(function(v){return +v.toFixed(2);}),
      hair:LK.hair.map(function(v){return +v.toFixed(2);}),build:LK.build,
      col:(best.col||[]).map(function(v){return +v.toFixed(2);}),sz:+(best.sz||1).toFixed(2),
      x:+best.x.toFixed(1),z:+best.z.toFixed(1)};},
  pedFace:function(){var best=null,bd=1e9;
    for(var i=0;i<peds.length;i++){var pd=peds[i];if(pd.mode==='gone'||pd.x===undefined)continue;
      var d=Math.hypot(pd.x-P.x,pd.z-P.z);if(d<bd){bd=d;best=pd;}}
    if(!best)return null;
    var fx=Math.sin(best.yaw),fz=Math.cos(best.yaw);
    var tx=P.x-best.x,tz=P.z-best.z,tl=Math.hypot(tx,tz)||1;
    return {mode:best.mode,yaw:+best.yaw.toFixed(2),dot:+((fx*tx+fz*tz)/tl).toFixed(2),d:+bd.toFixed(2),hp:best.hp};},
  pedNearPos:function(){var best=null,bd=1e9;
    for(var i=0;i<peds.length;i++){var pd=peds[i];if(pd.mode==='gone'||pd.x===undefined)continue;
      var d=Math.hypot(pd.x-P.x,pd.z-P.z);if(d<bd){bd=d;best=pd;}}
    return best?{x:+best.x.toFixed(1),z:+best.z.toFixed(1)}:null;},
  atkNow:function(){return {cool:+ATK.cool.toFixed(2),eq:EQUIPPED,fx:FX.length,indoor:!!INDOOR,ptride:!!PTRIDE,
    hint:(typeof hintFor==='function')?hintFor(findNear()):''};},
  atkTry:function(){doAttack();return {cool:+ATK.cool.toFixed(2),fx:FX.length};},
  drvNow:function(){return {on:DRV.on,st:DRV.st,name:DRV.name,fare:DRV.fare,
    ped:DRV.ped?{x:+DRV.ped.x.toFixed(1),z:+DRV.ped.z.toFixed(1),d:+Math.hypot(DRV.ped.x-P.x,DRV.ped.z-P.z).toFixed(1)}:null,
    to:DRV.to?{x:DRV.to.x,z:DRV.to.z,n:DRV.to.name,d:+Math.hypot(DRV.to.x-P.x,DRV.to.z-P.z).toFixed(1)}:null,
    paid:DRV.paid};},

  qpNow:function(){var L=(QESSA_SCENES[QP.id]||[])[QP.i]||null;
    return {on:QP.on,id:QP.id,i:QP.i,speaker:L?L.s:null,line:L?L.ar:null,seen:JSON.stringify(G.seen||{}),
      camY:+cam.ey.toFixed(1)};},
  qpSkip:function(){if(!QP.on)return 0;qpLine(QP.i+1);return QP.i;},
  cityMemory:function(){return {commands:STATIC.count,commandBytes:STATIC.bytes,
    scratchBytes:STATIC.batchSize*4,vertexBytes:STATIC.n*4};},
  posNow:function(){return {x:+P.x.toFixed(1),z:+P.z.toFixed(1),car:!!(P.car)};},
  /* the height the car actually drives on, sampled anywhere: the ramp's drawn surface and its
     driving surface are checked against each other with this. */
  deckY:function(x,z){return deckY(x,z);},
  worldStats:function(){return {verts:Math.round(STATIC.n/STRIDE),capVerts:Math.round(STATIC.n/STRIDE),
    cols:colliders.length,shops:shops.length,houses:houses.length,jobs:jobs.length,peds:peds.length,cars:cars.length,
    lbls:lbls.length,span:SPAN,sp:SP,blocks:GRID*GRID,staticMB:+(STATIC.n*4/1048576).toFixed(2)};},
  superNow:function(){var o={rides:SUPER_RIDES,story:STORY_FIRED};
    if(SUPER){o.phase=SUPER.phase;o.eta=+(SUPER.eta||0).toFixed(2);o.fare=SUPER.fare;
      o.driver=SUPER.driver&&SUPER.driver.n;o.dest=SUPER.dest&&SUPER.dest.name;
      o.car=!!SUPER.car;o.inCar=!!(SUPER.car&&P.car===SUPER.car);
      o.dist=SUPER.dest?Math.round(Math.hypot(SUPER.dest.x-P.x,SUPER.dest.z-P.z)):null;
      o.carDist=SUPER.car?+Math.hypot(SUPER.car.x-P.x,SUPER.car.z-P.z).toFixed(1):null;}
    else o.phase=null;
    o.ptride=PTRIDE?Math.round(Math.hypot(PTRIDE.x-P.x,PTRIDE.z-P.z)):null;
    return o;},
  setDmg:function(v){if(!P.car)return 0;P.car.dmg=v;return 1;},
  hintNow:function(){return hintFor(findNear());},
  nearType:function(){var n=findNear();return n?(n.type+(n.shop?':'+n.shop.key:'')):'none';},
  standPed:function(x,z){var b=null,bd=1e9;for(var i=0;i<peds.length;i++){var d=Math.hypot(peds[i].x-x,peds[i].z-z);if(d<bd){bd=d;b=peds[i];}}if(!b)return 0;b.hold=1;b.x=x;b.z=z;return 1;},
  pedClash:function(){var o=0,mn=1e9;for(var i=0;i<cars.length;i++){var c=cars[i];if(c.kind!=='traffic')continue;var sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),e=carExtent(c.variant);for(var j=0;j<peds.length;j++){var q=peds[j];var dx=q.x-c.x,dz=q.z-c.z;var al=Math.abs(dx*sy+dz*cy),la=Math.abs(dx*cy-dz*sy);var g=Math.max(al-e[0],la-e[1]);if(g<mn)mn=g;if(g<-0.05)o++;}}return {min:+mn.toFixed(2),over:o};},
  pedsNear:function(){var o=[];for(var i=0;i<peds.length;i++){var p=peds[i];var d=Math.hypot(p.x-P.x,p.z-P.z);if(d<40)o.push({x:p.x,z:p.z,yaw:p.yaw,dir:p.dir});}return o;},
  showcase:function(z0){
    cars.length=0; var vs=['sedan','sport','suv','taxi','van','pickup'];
    for(var i=0;i<6;i++){cars.push({x:-12.5+i*5.0,z:z0,yaw:Math.PI*0.5,v:0,col:CARCOL[i%CARCOL.length],variant:vs[i],parked:true,kind:'parked'});}
    return vs;
  },
  setVariant:function(i,v){if(cars[i])cars[i].variant=v;},
  testImpact:function(){if(!P.car)return null;var c=P.car;var hx=c.x+Math.sin(c.yaw)*2.0,hz=c.z+Math.cos(c.yaw)*2.0;impactFx(c,hx,hz,1.0);camShake(20);crashSfx(1.0);return {fx:FX.length,x:hx,z:hz};},
  bikeNow:function(){var c=P.car;if(!c||!c.bike)return null;return {lean:+(c.lean||0).toFixed(3),spin:+(c._spin||0).toFixed(2),fallen:!!c.fallen,v:+c.v.toFixed(2)};},
  bikeList:function(){var a=[];for(var i=0;i<cars.length;i++){if(cars[i].variant==='bike')a.push({i:i,x:cars[i].x,z:cars[i].z,yaw:cars[i].yaw,kind:cars[i].kind,fallen:!!cars[i].fallen});}return a;},
  carInfo:function(){if(!P.car)return null;var c=P.car;return {v:c.variant,kind:c.kind,dead:!!c.dead,dmg:c.dmg||0,spd:c.v,x:c.x,z:c.z};},
  setTOD:function(h){TOD=h;todUpdate(0);return TOD;},
  shadowCut:function(on){SHADOW_CUT=on?1:0;return SHADOW_CUT;},
  lampList:function(){var a=lamps.map(function(l){return {x:l.x,z:l.z,d:+Math.hypot(l.x-P.x,l.z-P.z).toFixed(1)};});a.sort(function(p,q){return p.d-q.d;});return a.slice(0,6);},
  carList:function(){return cars.map(function(c,i){return {i:i,v:c.variant,x:c.x,z:c.z,yaw:c.yaw,kind:c.kind};});},
  wsNow:function(){var w=atWorkshop();return {at:!!w,key:w?w.key:'',inCar:!!P.car,indoor:!!INDOOR,x:Math.round(P.x),z:Math.round(P.z),shop:w?{x:Math.round(w.x),z:Math.round(w.z)}:null};},
  nearNow:function(){var n=findNear();return n?{type:n.type,key:(n.shop&&n.shop.key)||(n.car&&n.car.kind)||'',d:n.d||0}:null;},
  hintNow:function(){return hintFor(findNear());},
  gotoShop:function(k){for(var i=0;i<shops.length;i++){if(shops[i].key===k){GTA.teleport(shops[i].x+1.5,shops[i].z+1.5);return {x:Math.round(shops[i].x),z:Math.round(shops[i].z)};}}return null;},
  hp:function(){return Math.round(HP.v);},
  heatTo:function(n){WANT.heat=Math.max(0,Math.min(10,n));if(WANT.heat>0)startPursuit();updStars();return {heat:WANT.heat,stars:WANT.stars};},
  misMult:function(v){MIS.distPay=!!v;return MIS.distPay;},
  placesNow:function(k){if(k){PL.k=k;plBuild();if(typeof plOpen==='function')plOpen();}var rows=plRows();return {k:PL.k,n:rows.length,first:rows[0]?{n:rows[0].n,x:Math.round(rows[0].x),z:Math.round(rows[0].z)}:null};},
  lastPay:function(){return MIS.lastPay||null;},
  misGap:function(){var t=MIS.to||MIS.from;var c=cityPos();return t?{gap:+misDist(t.x,t.z).toFixed(2),px:Math.round(c.x),pz:Math.round(c.z),to:{x:Math.round(t.x),z:Math.round(t.z)},step:MIS.step,on:MIS.on,di:(MIS.to?distAt(MIS.to.x,MIS.to.z):-1),mult:(MIS.to&&distAt(MIS.to.x,MIS.to.z)>=0?DIST[distAt(MIS.to.x,MIS.to.z)].pay:1),distPay:!!MIS.distPay}:null;},
  distNow:function(){var p=GTA.pos();var i=distAt(p.x,p.z);return {i:i,name:i>=0?DIST[i].n:'',pay:i>=0?DIST[i].pay:1};},
  jobsTo:function(n){G.jobs=Math.max(0,n|0);return G.jobs;},
  jobsNow:function(){return {jobs:G.jobs||0};},
  dressNow:function(){doDress();return {shirt:G.shirt,money:G.money};},
  waterAt:function(){return (typeof WATER_AT!=='undefined'&&WATER_AT)?{x:WATER_AT.x,z:WATER_AT.z}:null;},
  policeAt:function(){return (typeof POLICE_AT!=='undefined'&&POLICE_AT)?{x:Math.round(POLICE_AT.x),z:Math.round(POLICE_AT.z),nx:POLICE_AT.nx,nz:POLICE_AT.nz}:null;},
  paintShop:function(){for(var i=0;i<shops.length;i++)if(shops[i].key==='paint')return {x:shops[i].x,z:shops[i].z,nx:shops[i].nx,nz:shops[i].nz};return null;},
  paintShops:function(){var a=[];for(var i=0;i<shops.length;i++)if(shops[i].key==='paint')a.push({x:Math.round(shops[i].x),z:Math.round(shops[i].z)});return a;},
  paintNow:function(){doPaint();return {money:G.money,col:P.car?(P.car.col||null):null,at:!!atPaint(),inside:inPaint()};},
  paintCol:function(){return {col:P.car?(P.car.col||null):null,i:P.car?paintAt(P.car):-1,money:G.money,paints:PAINTS.length};},
  shirtNow:function(){return {i:G.shirt,n:SHIRTS[G.shirt].n,tee:HERO.tee.slice()};},
  mealNow:function(){doMeal();return {money:G.money,heat:WANT.heat,stars:WANT.stars};},
  workoutNow:function(){doWorkout();return FIT.t;},
  fitNow:function(){return {on:!!FIT.on,left:Math.max(0,Math.round(FIT.until-GAME_SEC)),work:Math.round(FIT.t*10)/10};},
  ageHot:function(sec){var n=0;for(var i=0;i<WANT.hot.length;i++){WANT.hot[i].t-=sec;n++;}return n;},
  markHotNow:function(){markHot();return (WANT.hot||[]).length;},
  hotNow:function(){return (WANT.hot||[]).map(function(h){return {x:Math.round(h.x),z:Math.round(h.z),age:Math.round(GAME_SEC-h.t)};});},
  shopClosedAt:function(i){var s=shops[i];return s?!!shopClosed(s):null;},
  openShopAt:function(i){var s=shops[i];if(!s)return null;openShop(s);return !elOverlay.classList.contains('hide');},
  wreckCar:function(i){if(!cars[i])return null;explodeCar(cars[i]);return cars[i].kind;},
  wrecks:function(){return (typeof WRECKS!=='undefined'?WRECKS.slice():[]);},
  carSet:function(i,k,v){if(cars[i]){cars[i][k]=v;return cars[i][k];}return null;},
  carDmg:function(i){return cars[i]?(cars[i].dmg||0):null;},
  boxes:function(){return DYN.n;},camNow:function(){return {d:+Math.hypot(cam.ex-P.x,cam.ez-P.z).toFixed(2),y:+cam.ey.toFixed(2),dist:+(cam.dist||0).toFixed(2)};},
  enterNear:function(){var b=null,bd=1e9;for(var i=0;i<cars.length;i++){var d=Math.hypot(cars[i].x-P.x,cars[i].z-P.z);if(d<bd){bd=d;b=cars[i];}}
    if(!b)return 0;if(b.pt){return 0;}enterCar(b);return 1;},
  gas:function(v){GASDBG=(v===undefined?1:clamp(v,0,1));return IN.gas;},
  speed:function(){return P.car?+(P.car.v||0).toFixed(2):null;},
  pedHits:function(){return P.car?(P.car._pedHits||0):-1;},
  holdCar:function(i,x,z,yaw){var c=cars[i];if(!c)return 0;
    c.hold=1;c.parked=false;c.kind='traffic';c.v=0;c.x=x;c.z=z;c.yaw=yaw;return 1;},
  unholdCar:function(i){var c=cars[i];if(!c)return 0;c.hold=0;return 1;},
  depthExt:function(){return !!gl.getExtension('WEBGL_depth_texture');},

  start:function(){if(typeof auInit==='function'){auInit();auKick();}startGame();}, close:closeOverlay, sleep:function(){toast(t('sleepMsg'));closeOverlay();},
  lang:function(){return LANG;},setLang:function(l){LANG=l;applyLang();},
  money:function(){return G.money;},setMoney:function(v){G.money=v;updMoney();},
  pos:function(){return {x:P.x,z:P.z,y:P.y,ry:P.ry,car:!!P.car};},
  hpV:function(){return {v:HP.v,inv:HP.inv,dead:HP.dead,t:HOSP.t,ind:!!INDOOR};},hp:function(v){HP.v=(v===undefined?100:v);updHP();},hurtP:function(a){hurtPlayer(a||25);},heal:function(){HP.v=100;updHP();},hosp:function(){goHospital();},hospPos:function(){return hospital;},
  teleport:function(x,z){P.x=x;P.z=z;P.y=groundY(x,z);cam.init=false;return {x:P.x,z:P.z};},
  freeCam:function(ex,ey,ez,tx,ty,tz){FREE=(ex===null)?null:{ex:ex,ey:ey,ez:ez,tx:tx,ty:ty,tz:tz};return !!FREE;},
  setCam:function(y,p){if(y!==undefined)cam.yaw=y;if(p!==undefined)cam.pitch=p;cam.init=false;},
  wheelRoll:function(){return cars.filter(function(c){return c.roll;}).slice(0,4).map(function(c){return {v:c.variant,roll:+(c.roll%6.283).toFixed(2),x:Math.round(c.x),z:Math.round(c.z)};});},
  wheelProbe:function(name,zc,zt){
    var M=MESH[name]; if(!M)return null;
    var a=(M.pos&&M.pos[0])||M.pb[0], nV=M.nV;
    var ymin=1e9,ymax=-1e9,xmin=1e9,xmax=-1e9,zmin=1e9,zmax=-1e9,n=0;
    for(var i=0;i<nV;i++){
      var x=a[i*3],y=a[i*3+1],z=a[i*3+2];
      if(Math.abs(z-zc)>zt)continue;
      if(y>1.25||Math.abs(x)<0.45)continue;
      n++;
      if(y<ymin)ymin=y; if(y>ymax)ymax=y;
      if(x<xmin)xmin=x; if(x>xmax)xmax=x;
      if(z<zmin)zmin=z; if(z>zmax)zmax=z;
    }
    return {n:n,cy:+((ymin+ymax)/2).toFixed(3),r:+((ymax-ymin)/2).toFixed(3),
      xin:+Math.min(Math.abs(xmin),Math.abs(xmax)).toFixed(3),xout:+Math.max(Math.abs(xmin),Math.abs(xmax)).toFixed(3),
      zc:+((zmin+zmax)/2).toFixed(3),zr:+((zmax-zmin)/2).toFixed(3)};
  },
  headProbe:function(){
    var M=MESH['char_man']; if(!M)return 'missing';
    var a=(M.pos&&M.pos[0])||M.pb[0], nV=M.nV;
    var head=[],minx=9,maxx=-9,miny=9,maxy=-9,maxz=-9;
    for(var i=0;i<nV;i++){var x=a[i*3],y=a[i*3+1],z=a[i*3+2];
      if(y>1.45){head.push([x,y,z]);
        if(y<miny)miny=y; if(y>maxy)maxy=y; if(x<minx)minx=x; if(x>maxx)maxx=x; if(z>maxz)maxz=z;}}
    var band=head.filter(function(q){return q[1]>1.66&&q[1]<1.76;});
    var zs=band.map(function(q){return q[2];}).sort(function(p,q){return q-p;});
    return {headY:[miny,maxy],headX:[minx,maxx],headZmax:maxz,bandTopZ:zs.slice(0,8),bandN:zs.length};
  },
  meshProbe:function(cutFrac,minX){
    var names=['car_sedan','car_small','car_suv','car_truck','car_pickup','car_taxi'];
    var res={};
    for(var ni=0;ni<names.length;ni++){
      var n=names[ni], M=MESH[n]; if(!M){res[n]='missing';continue;}
      var a=(M.pos&&M.pos[0])||M.pb[0], nV=M.nV;
      var miny=1e9,maxy=-1e9,minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;
      for(var i=0;i<nV;i++){var x=a[i*3],y=a[i*3+1],z=a[i*3+2];
        if(y<miny)miny=y; if(y>maxy)maxy=y; if(x<minx)minx=x; if(x>maxx)maxx=x; if(z<minz)minz=z; if(z>maxz)maxz=z;}
      var cut=miny+(maxy-miny)*(cutFrac||0.34), cl=[];
      for(var i2=0;i2<nV;i2++){
        var x2=a[i2*3],y2=a[i2*3+1],z2=a[i2*3+2];
        if(y2>cut)continue;
        var hit=null;
        if(Math.abs(x2)<(minX===undefined?0:minX))continue;
        for(var c=0;c<cl.length;c++){var d=Math.hypot(cl[c].x-x2,cl[c].z-z2);if(d<0.6){hit=cl[c];break;}}
        if(!hit){cl.push({x:x2,z:z2,n:1,minx:x2,maxx:x2,minz:z2,maxz:z2,miny:y2,maxy:y2});}
        else{hit.x=(hit.x*hit.n+x2)/(hit.n+1);hit.z=(hit.z*hit.n+z2)/(hit.n+1);hit.n++;
          hit.minx=Math.min(hit.minx,x2);hit.maxx=Math.max(hit.maxx,x2);
          hit.minz=Math.min(hit.minz,z2);hit.maxz=Math.max(hit.maxz,z2);
          hit.miny=Math.min(hit.miny,y2);hit.maxy=Math.max(hit.maxy,y2);}
      }
      res[n]={nV:nV,frames:M.nF,box:{x:[+minx.toFixed(2),+maxx.toFixed(2)],y:[+miny.toFixed(2),+maxy.toFixed(2)],z:[+minz.toFixed(2),+maxz.toFixed(2)]},
        cl:cl.filter(function(q){return q.n>8;}).map(function(q){return {n:q.n,x:+q.x.toFixed(2),z:+q.z.toFixed(2),
          w:+(q.maxx-q.minx).toFixed(2),h:+(q.maxy-q.miny).toFixed(2),d:+(q.maxz-q.minz).toFixed(2)};})};
    }
    return res;
  },
  partN:function(){return {n:PARTN,fx:FX.length,prog:!!progPart,gl:gl.getError(),
    v0:[PARTB[0],PARTB[1],PARTB[2],PARTB[3],PARTB[4],PARTB[5],PARTB[6],PARTB[7],PARTB[8]],
    v1:[PARTB[8],PARTB[9],PARTB[10],PARTB[11],PARTB[12],PARTB[13],PARTB[14],PARTB[15]],
    cam:[cam.ex,cam.ey,cam.ez],vp0:vp[0],vp15:vp[15]};},
  nitro:function(){return {tank:+NIT.tank.toFixed(2),on:NIT.on,v:P.car?+P.car.v.toFixed(2):0};},
  knockLog:function(){return KNOCKLOG.slice(-12);},
  audit:function(){
    var o={traffic:0,offLane:0,offMax:0,carCarTouch:0,bikeCarTouch:0,parkedOffRoad:0,list:[]};
    for(var i=0;i<cars.length;i++){
      var c=cars[i];
      if(c.kind==='traffic'){
        o.traffic++;
        var w=trafficWorld(c.ax,c.line,c.pos,c.dir);
        var off=Math.hypot(c.x-w[0],c.z-w[1]);
        if(off>0.6)o.offLane++;
        if(off>o.offMax)o.offMax=off;
        for(var j=0;j<cars.length;j++){
          if(j===i)continue;var d=cars[j];
          if(d.dead)continue;
          if(carsTouch(c,d,0)){
            if(d.variant==='bike'||c.variant==='bike')o.bikeCarTouch++; else {o.carCarTouch++;
              if(o.list.length<8)o.list.push({a:[+c.x.toFixed(1),+c.z.toFixed(1),c.variant,+c.v.toFixed(1)],b:[+d.x.toFixed(1),+d.z.toFixed(1),d.variant,+d.v.toFixed(1)],jd:junctionAhead(c),lc:lightCol(c.ax)});}
          }
        }
      }
      if(c.parked){
        var px=Math.abs(c.x), pz=Math.abs(c.z);
        var near=Math.min(Math.abs(c.x-Math.round(c.x/SP)*SP),Math.abs(c.z-Math.round(c.z/SP)*SP));
        if(near>6.9)o.parkedOffRoad++;
      }
    }
    return o;
  },
  desertStat:function(){return {n:(typeof DSTAT==='undefined')?0:DSTAT.n,dunes:(typeof DESERT==='undefined')?-1:DESERT.dunes,dropped:(typeof DESERT==='undefined')?-1:(DESERT.dropped||0),sample:(typeof DESERT==='undefined'||!DESERT.sample)?[]:DESERT.sample};},
  desertNow:function(){return (typeof DCARS==='undefined')?[]:DCARS.map(function(c){return {x:+c.x.toFixed(1),z:+c.z.toFixed(1),v:+c.v.toFixed(1),wait:+c.wait.toFixed(1),knock:!!c.knock,kx:+(c.kx||0).toFixed(1),kz:+(c.kz||0).toFixed(1),kt:+(c.kt||0).toFixed(2)};});},
  desertPut:function(i,x){if(typeof DCARS==='undefined'||!DCARS[i])return null;DCARS[i].x=x;DCARS[i].wait=0;return DCARS[i].x;},
  nitroOn:function(v){NIT.on=!!v;if(v)NIT.tank=1;return {on:NIT.on,tank:+NIT.tank.toFixed(2)};},
  laneOf:function(i){var c=cars[i];if(!c||c.ax===undefined)return null;
    var w=(c.ax==='x')?[c.pos,c.line+(c.dir>0?LANE:-LANE)]:[c.line+(c.dir>0?LANE:-LANE),c.pos];
    return {lx:+w[0].toFixed(2),lz:+w[1].toFixed(2),off:+Math.hypot(c.x-w[0],c.z-w[1]).toFixed(2),knock:!!c.knock,rj:+(c.rj||0).toFixed(2)};},
  pedal:function(){return {gas:+(IN.gas||0).toFixed(3),held:PED.gas&&PED.gas.on?1:0,brake:+(+IN.brake||0).toFixed(3),heldB:PED.brake&&PED.brake.on?1:0,rev:+(IN.rev||0).toFixed(3),heldR:PED.rev&&PED.rev.on?1:0,
    gasIn:(IN.gas>0)?+(0.09+0.91*Math.pow(IN.gas,1.5)).toFixed(3):0,
    v:P.car?+P.car.v.toFixed(2):0,fps:+FPS.toFixed(1)};},
  camInfo:function(){return {yaw:cam.yaw,pitch:cam.pitch,dist:cam.dist,ex:cam.ex,ey:cam.ey,ez:cam.ez};},
  interact:interact, lift:function(){return {mode:LIFT.mode,open:LIFT.open,carY:LIFT.carY,floor:(INDOOR&&INDOOR.kind==='apartment')?(INDOOR.floor||0):-1};}, liftGo:liftGo, openLift:openLift, near:function(){var n=findNear();return n?n.type+(n.shop?':'+n.shop.key:(n.job?':'+n.job.key:(n.house?':'+n.house.id:''))):'none';},
  shops:function(){return shops.map(function(s){return {k:s.key,x:s.x,z:s.z,nx:s.nx,nz:s.nz};});},
  houses:function(){return houses.map(function(h){return {id:h.id,x:h.x,z:h.z,p:h.price};});},
  jobs:function(){return jobs.map(function(j){return {k:j.key,x:j.x,z:j.z};});},
  cars:function(){return cars.filter(function(c){return c.parked&&!c.pt;}).map(function(c){return {x:c.x,z:c.z};});},
  gapStat:function(){
    /* the worst overlap between any two moving vehicles right now, in metres of body that
       share road. carsTouch answers yes/no; this says how deep. */
    var worst=0,pair=null,frames=0;
    for(var i=0;i<cars.length;i++){
      var a=cars[i]; if(a.kind!=='traffic')continue;
      var ea=carExtent(a.variant);
      for(var j=i+1;j<cars.length;j++){
        var b=cars[j]; if(b.kind!=='traffic')continue;
        if(Math.abs(a.x-b.x)>12||Math.abs(a.z-b.z)>12)continue;
        var eb=carExtent(b.variant);
        var dx=b.x-a.x, dz=b.z-a.z, sy=Math.sin(a.yaw), cy=Math.cos(a.yaw);
        var along=dx*sy+dz*cy, lat=dx*cy-dz*sy;
        var dy=b.yaw-a.yaw, cd=Math.abs(Math.cos(dy)), sd=Math.abs(Math.sin(dy));
        var bl=eb[0]*cd+eb[1]*sd, bw=eb[0]*sd+eb[1]*cd;
        var da=ea[0]+bl-Math.abs(along), dl=ea[1]+bw-Math.abs(lat);
        if(da>0&&dl>0){var pen=Math.min(da,dl);frames++;
          if(pen>worst){worst=pen;pair={a:a.variant,b:b.variant,ax:+a.x.toFixed(1),az:+a.z.toFixed(1),
            bx:+b.x.toFixed(1),bz:+b.z.toFixed(1),va:+a.v.toFixed(1),vb:+b.v.toFixed(1),pen:+pen.toFixed(2)};}}
      }
    }
    return {pairs:frames,worst:+worst.toFixed(2),pair:pair};
  },
  rideTest:function(i,tx,tz){var c=PT[i];if(!c)return null;PTRIDE={c:c,x:tx,z:tz,name:'test'};return {pt:c.pt,x:c.x,z:c.z};},
  rideState:function(){if(!PTRIDE)return null;var c=PTRIDE.c;
    return {pt:c.pt,x:+c.x.toFixed(2),z:+c.z.toFixed(2),yaw:+c.yaw.toFixed(3),
            fx:+Math.sin(c.yaw).toFixed(3),fz:+Math.cos(c.yaw).toFixed(3),v:+c.v.toFixed(2)};},
  ptList:function(){return PT.map(function(c,i){return {i:i,pt:c.pt,x:+c.x.toFixed(1),z:+c.z.toFixed(1)};});},
  staticNear:function(cx,cz,r){
    /* walk the static vertex buffer and list the boxes whose first vertex is near a point, so
       "is this geometry actually in the buffer" is a measurement and not a guess */
    var S=(typeof STRIDE!=='undefined')?STRIDE:0; if(!S)return null;
    var per=36*S, n=STATIC.n, out=[];
    for(var page of STATIC.batches(QP_HID)){
      var a=page.a;
      for(var o=(per-page.first%per)%per;o<page.n&&page.first+o+per<=n;o+=per){
        var px=a[o], py=a[o+1], pz=a[o+2];
        if(Math.abs(px-cx)<r&&Math.abs(pz-cz)<r){
          out.push({x:+px.toFixed(1),y:+py.toFixed(1),z:+pz.toFixed(1),
                    col:[+a[o+6].toFixed(2),+a[o+7].toFixed(2),+a[o+8].toFixed(2)]});
          if(out.length>=10)break;
        }
      }
      if(out.length>=10)break;
    }
    return {stride:S,boxes:Math.floor(n/per),near:out.length,sample:out};
  },
  staticRegion:function(x0,x1,z0,z1){
    var S=STRIDE, cnt=0, minY=1e9, maxY=-1e9, cols={}, texs={};
    var xr=[1e9,-1e9], zr=[1e9,-1e9], maxAt=null, fac=[];
    for(var page of STATIC.batches(QP_HID)){
      var a=page.a;
      for(var i=0;i+S<=page.n;i+=S){
        var vx=a[i], vy=a[i+1], vz=a[i+2];
        if(vx<x0||vx>x1||vz<z0||vz>z1)continue;
        cnt++;
        if(vy<minY)minY=vy;
        if(vy>maxY){maxY=vy;maxAt={x:+vx.toFixed(1),y:+vy.toFixed(1),z:+vz.toFixed(1)};}
        if(vx<xr[0])xr[0]=vx; if(vx>xr[1])xr[1]=vx;
        if(vz<zr[0])zr[0]=vz; if(vz>zr[1])zr[1]=vz;
        var c=a[i+6].toFixed(2)+'/'+a[i+7].toFixed(2)+'/'+a[i+8].toFixed(2);
        cols[c]=(cols[c]||0)+1;
        var e=Math.round(a[i+9]/8); texs[e]=(texs[e]||0)+1;
        if((e===13||e===14)&&fac.length<24&&vy>8)fac.push([+vx.toFixed(0),+vy.toFixed(0),+vz.toFixed(0)]);
      }
    }
    var ca=[];for(var k in cols)ca.push([k,cols[k]]);ca.sort(function(p,q){return q[1]-p[1];});
    return {cnt:cnt,minY:+minY.toFixed(2),maxY:+maxY.toFixed(2),maxAt:maxAt,
            x:[+xr[0].toFixed(1),+xr[1].toFixed(1)],z:[+zr[0].toFixed(1),+zr[1].toFixed(1)],
            cols:ca.slice(0,4),texs:texs,fac:fac};
  },
  camSnap:function(){try{cam.init=false;}catch(e){}return {ex:+cam.ex.toFixed(1),ez:+cam.ez.toFixed(1),ey:+cam.ey.toFixed(1)};},
  phoneOpen:function(){openPhone();return true;},
  phoneClose:function(){closePhone();return true;},
  phoneApp:function(k){if(typeof appOpen!=='function')return 'no-appOpen';return appOpen(k);},
  phoneApps:function(){return (typeof REALAPPS==='undefined')?null:REALAPPS;},
  phoneTap:function(k){if(typeof phApp==='function'){phApp(k);return PHONE.screen;}return null;},
  phoneIcons:function(){var out=[];var s=document.getElementById('phScreen');if(!s)return out;
    var b=s.querySelectorAll('.phapp');for(var i=0;i<b.length;i++)out.push(b[i].getAttribute('data-k'));
    return out;},
  kidsBad:function(rr){
    /* how many street-game kids are standing inside a building right now */
    var bad=0,n=0,worst=null;
    if(typeof GAMES==='undefined'||typeof blocked!=='function')return {kids:0,bad:0};
    for(var i=0;i<GAMES.length;i++){
      var g=GAMES[i];
      for(var j=0;j<g.kids.length;j++){
        var k=g.kids[j]; n++;
        if(blocked(k.x,k.z,rr||0.20)){bad++; if(!worst)worst={x:+k.x.toFixed(1),z:+k.z.toFixed(1)};}
      }
    }
    return {kids:n,bad:bad,worst:worst};
  },
  peds:function(){return peds.map(function(q,i){return {i:i,x:+q.x.toFixed(2),z:+q.z.toFixed(2),
    yaw:+q.yaw.toFixed(2),sz:+(q.sz||1).toFixed(2),build:pedLook(q).build,
    col:q.col.map(function(v){return +v.toFixed(2);})};});},
  pedHold:function(i,x,z,yaw){var q=peds[i];if(!q)return null;q.hold=true;q.x=x;q.z=z;q.yaw=yaw;return {x:q.x,z:q.z,yaw:q.yaw};},
  pedFree:function(i){var q=peds[i];if(!q)return null;q.hold=false;return true;},
  parkList:function(){var SP=66,out=[],ov=[];
    for(var i=0;i<cars.length;i++){var c=cars[i];if(!c.parked)continue;
      var off=Math.min(Math.abs(c.x-Math.round(c.x/SP)*SP),Math.abs(c.z-Math.round(c.z/SP)*SP));
      out.push({i:i,x:+c.x.toFixed(2),z:+c.z.toFixed(2),v:c.variant,k:c.kind,off:+off.toFixed(2)});
      for(var j=i+1;j<cars.length;j++){var d=cars[j];if(!d.parked)continue;
        if(carsTouch(c,d,0.35))ov.push({a:i,b:j,ka:c.variant,kb:d.variant,ax:+c.x.toFixed(1),az:+c.z.toFixed(1),bx:+d.x.toFixed(1),bz:+d.z.toFixed(1)});}}
    return {n:out.length,offRoad:out.filter(function(o){return o.off>5.6;}),overlaps:ov,all:out};},
  pt:function(){return PT.map(function(c){return {pt:c.pt,x:c.x,z:c.z,v:c.v,yaw:c.yaw};});},
  ptPose:function(i,x,z,yaw){var c=PT[i];if(!c)return null;c.x=x;c.z=z;c.yaw=yaw;c.lx=x;c.lz=z;return {x:c.x,z:c.z,yaw:c.yaw};},
  input:IN, keys:KEYS, inv:function(){return {jx:IN.jx,jy:IN.jy,inv:G.invStick,f:inputVec()[0],s:inputVec()[1],padId:GP.id,padFy:GP.fy,padFx:GP.fx};},
  setInv:function(v){G.invStick=!!v;updStickBtn();}, cam:cam, fps:function(){return FPS;},scale:function(){return scale;},
  overlayOpen:function(){return !elOverlay.classList.contains('hide');},
  mapOpen:function(){return BMO.open;},openMap:openMap,closeMap:closeMap,bmXY:function(x,z){return {x:BMM.ox+x*BMM.sc,y:BMM.oy+z*BMM.sc};},
  setWaypoint:function(x,z,n){setWaypoint(x,z,n);return WP?{x:WP.x,z:WP.z,d:WP.d,name:WP.name,path:WP.path}:null;},
  clearWaypoint:function(){clearWaypoint(true);},wp:function(){return WP?{x:WP.x,z:WP.z,d:Math.round(WP.d),name:WP.name,pts:WP.path.length}:null;},
  job:function(){return G.job;},state:function(){return {money:G.money,items:G.items,house:G.house,job:G.job,lang:LANG,prayed:G.prayed,praySlots:G.praySlots};},
  mosques:function(){return mosques.map(function(m){return {id:m.id,x:m.x,z:m.z,nx:m.nx,nz:m.nz};});},
  prayerTimes:function(){var p=computePrayers(new Date()),o={};for(var i=0;i<PRAYER_ORDER.length;i++){o[PRAYER_ORDER[i]]=p[PRAYER_ORDER[i]]?p[PRAYER_ORDER[i]].toISOString():null;}return o;},
  nextPrayer:function(){var n=nextPrayer(computePrayers(new Date()));return {key:n.key,at:n.at?n.at.toISOString():null};},
  currentSlot:function(){return currentSlot(computePrayers(new Date()));},
  prayNow:function(s){doPray(s||currentSlot(computePrayers(new Date())));},
  openMosque:function(i){openMosque(mosques[i||0]);},
  indoor:function(){return INDOOR?INDOOR.kind:null;},
  enter:function(k,s){enterInterior(k||'shop',s||{key:'supermarket'});},
  leave:function(){exitInterior();},
  props:function(){return roomProps.map(function(p){return {type:p.type,x:p.x,z:p.z};});},
  cart:function(){return {cart:CART,total:cartTotal()};},
  openShelf:function(){openShelf(INDOOR&&INDOOR.src||{key:'supermarket'});},
  openCashier:openCashier,
  adhanTest:function(k){showAdhan(k||'dhuhr',computePrayers(new Date()).dhuhr);},
  chime:chime,
  clickE:function(){interact();},
  openTV:function(){openTV();}, tvCh:function(d){tvCh(d||1);},tvSet:function(i){TV.ch=((i|0)%5+5)%5;tvRender();return TV.ch;}, tvOn:function(){return TV.open;},
  props:function(x,z,rad){var o=[];for(var i=0;i<roomProps.length;i++){var R=roomProps[i];
    var dx=R.x-x,dz=R.z-z;if(dx*dx+dz*dz<=(rad*rad))o.push({t:R.type,x:Math.round(R.x*10)/10,z:Math.round(R.z*10)/10,r:R.r});}return o;},
  atk:function(){doAttack();}, face:function(a){P.ry=a;},
  heliPos:function(){return WANT.heli?{x:Math.round(WANT.heli.x),z:Math.round(WANT.heli.z),y:Math.round(WANT.heli.y)}:null;}, dbgFx:function(){return FX.length;},
  cop:function(dx,dz){var c=makePolice();if(c){c.x=P.x+(dx||14);c.z=P.z+(dz||-8);c.yaw=Math.atan2(P.x-c.x,P.z-c.z);c.v=6;}return c?{x:Math.round(c.x),z:Math.round(c.z)}:null;},
  wanted:function(v){if(v!==undefined)onChaos(v);return {heat:Math.round(WANT.heat*10)/10,stars:WANT.stars,police:WANT.police.length,heli:!!WANT.heli};},
  hurt:function(a){var b=null,bd=1e9;for(var i=0;i<cars.length;i++){var d=Math.hypot(cars[i].x-P.x,cars[i].z-P.z);if(d<bd){bd=d;b=cars[i];}}if(b)carDamage(b,a||0.3);return b?{d:bd,dmg:b.dmg,dead:!!b.dead,dents:(b.dents||[]).length}:null;}, chaos:function(){return {fx:FX.length,rk:ATK.rockets.length,dmg:P.car?(P.car.dmg||0):0,dents:P.car?((P.car.dents||[]).length):0,sp:P.car?P.car.v:0};},
  pedModes:function(){var m={};for(var i=0;i<peds.length;i++){var k=peds[i].mode||'walk';m[k]=(m[k]||0)+1;}return m;},
  carNear:function(){var b=null,bd=1e9;for(var i=0;i<cars.length;i++){var d=Math.hypot(cars[i].x-P.x,cars[i].z-P.z);if(d<bd){bd=d;b=cars[i];}}return b?{d:bd,x:b.x,z:b.z,dmg:b.dmg||0,dead:!!b.dead}:null;},
  equip:function(i){equipWeapon(i|0);}, phone:function(){openPhone();},
  blockedAt:function(x,z){return blocked(x,z,0.45);},
  whoAt:function(x,z,r){return blockedWho(x,z,r===undefined?1.5:r);},
  impLog:function(){return IMPLOG;},
  impClear:function(){IMPLOG.length=0;return IMPLOG.length;},
  colliderList:function(r){var out=[],R=r===undefined?1.5:r;for(var i=0;i<colliders.length;i++){var c=colliders[i];if(c.dis)continue;out.push([i,+c.x0.toFixed(1),+c.x1.toFixed(1),+c.z0.toFixed(1),+c.z1.toFixed(1),c.kind||c.t||'']);}return out;},
  freeSpotAt:function(x,z){return freeSpot(x,z);}
};
/* ---------------- chaos layer: wrap the core loops ---------------- */
var _audUpdatePlayer=updatePlayer; updatePlayer=function(dt){_audUpdatePlayer(dt);if(typeof auStepTick==='function')auStepTick(dt);};
var _coreUpdatePlayer=updatePlayer; updatePlayer=function(dt){_coreUpdatePlayer(dt);pushOutOfCars();chaosTick(dt);};
var _coreUpdatePeds=updatePeds; updatePeds=function(dt){chaosPeds(dt);if(typeof gangTick==='function')gangTick(dt);};
var _coreDrawPed=drawPed; drawPed=function(pd){drawPedChaos(pd);};
var _coreDrawCar=drawCar; carBaseDraw=_coreDrawCar; drawCar=function(c){drawCarChaos(c);};
var _coreDrawMarkers=drawMarkers; drawMarkers=function(){_coreDrawMarkers();fxDraw();};
var _coreUpdateCar=updateCar; updateCar=function(dt){
  var c=P.car;
  if(!c){_coreUpdateCar(dt);return;}
  var px=c.x,pz=c.z,pv=c.v;
  _coreUpdateCar(dt);
  /* a person is solid to the car. the car used to pass straight through them, which is what he
     reported. now the car is slowed by the hit and the pedestrian goes down. */
  if(P.car===c&&Math.abs(c.v)>1.2){
    var cc=Math.cos(c.yaw), ss=Math.sin(c.yaw);
    for(var pi=0;pi<peds.length;pi++){
      var pd=peds[pi];
      if(pd.mode==='dead')continue;
      var dx2=pd.x-c.x, dz2=pd.z-c.z;
      var al2=dx2*ss+dz2*cc, la2=dx2*cc-dz2*ss;
      if(Math.abs(al2)<2.35&&Math.abs(la2)<1.15){
        pedKnock(pd,2.2+Math.abs(c.v)*0.18,c.x,c.z,2);
        c._pedHits=(c._pedHits||0)+1;
        var sgn2=(la2>0?1.35:-1.35);
        var px3=pd.x+sgn2*cc, pz3=pd.z-sgn2*ss;
        if(!blocked(px3,pz3,0.4)){pd.x=px3;pd.z=pz3;}
        c.v*=0.82;
        camShake(Math.min(10,Math.abs(c.v)*0.4));
      }
    }
  }
  /* the old rule damaged the car whenever it wanted to move and did not: a kerb, a clamp or a
     slow frame all read as a crash he never had, which is the health drain he described.
     damage now comes only from the impact branches, where something was actually hit. */
};
(function(){
  var ab=$('btnAtk');
  if(ab){
    var fire=function(e){if(e&&e.preventDefault)e.preventDefault();doAttack();};
    window.__abRef=ab;
    ab.addEventListener('pointerdown',fire);
    ab.addEventListener('touchstart',fire,{passive:false});
  }
  window.addEventListener('keydown',function(e){if(started&&!rally&&!marine&&(e.key==='f'||e.key==='F'))doAttack();});
})();
console.log('Belal Streets v117-marina ready');
/* ---- Android system back / Escape -------------------------------------------------------
   The APK's onBackPressed calls window.GTABack(): true means it closed something and the
   activity stays, false means nothing was open and the activity may finish. history.pushState
   is refused on a file:// page (origin null), so the second line of defence is a location hash
   sentinel: going back over it is a same-document hashchange, not a navigation. Escape does the
   same for a keyboard. The previous version swallowed every error in try/catch and returned
   false, which is how a dead back button looked like a working one: failures are logged now.
   This block must stay INSIDE the game's IIFE, or closeOverlay/PHONE/INDOOR are out of scope. */
(function(){
  function ovEl(){return document.getElementById('overlay');}
  var SENTINEL=0;
  function arm(){
    /* the APK serves assets/www on https://game.local/, so a real pushState entry is allowed
       and back over it is a same-document popstate. on a plain file:// load (origin null)
       pushState is refused, and only then do we fall back to a hash entry. */
    try{history.pushState({gta:1},'');SENTINEL++;return;}catch(e){}
    try{if(location.hash!=='#g')location.hash='#g';}catch(e){}
  }
  function openPanel(){
    if(!$('showroom').classList.contains('hide'))return 'garage';
    var e=ovEl();
    if(e&&!e.classList.contains('hide'))return 'overlay';
    if(BMO.open)return $('bmPlaces').classList.contains('hide')?'map':'places';
    if(!$('storyMenu').classList.contains('hide'))return 'storyMenu';
    if(typeof PHONE!=='undefined'&&PHONE&&PHONE.open)return 'phone';
    if(typeof INDOOR!=='undefined'&&INDOOR)return 'indoor';
    if(typeof TV!=='undefined'&&TV&&TV.open)return 'tv';
    return '';
  }
  function closeTop(){
    if($('transferClose')){transferClose();return true;}
    if($('seaClose')){$('seaClose').click();return true;}
    if($('workBack')){$('workBack').click();return true;}
    if(marine){
      if(marine.done)marineLeave();
      else if(elOverlay.classList.contains('hide'))marinePause();
      else marineResume();
      return true;
    }
    if(rally){
      if(rally.done)leaveRally();
      else if(elOverlay.classList.contains('hide'))racePause();
      else raceResume();
      return true;
    }
    var p=openPanel();
    if(!p)return false;
    try{
      if(p==='overlay'&&$('leaveRace')){$('leaveRace').click();return true;}
      if(p==='overlay'&&$('finalLater')){$('finalLater').click();return true;}
      if(p==='garage'){$('gBack').click();return true;}
      if(p==='places'){plClose();return true;}
      if(p==='map'){closeMap();return true;}
      if(p==='storyMenu'){$('smClose').click();return true;}
      if(p==='overlay'&&sprint&&sprint.done){finishSprint(false);return true;}
      if(p==='overlay'||p==='tv'){closeOverlay();return true;}
      if(p==='phone'){closePhone();return true;}
      if(p==='indoor'){exitInterior();return true;}
    }catch(err){try{console.warn('[back] could not close '+p+': '+(err&&err.message||err));}catch(e2){}}
    return false;
  }
  window.GTABack=function(){if(closeTop())return true;if(started)save();return false;};
window.LastRideDebug={start:function(){lastStart(null);},ride:function(){return lastRide;},tick:function(dt){lastTick(dt);lastCardUpdate();},
  card:lastCardText,phase:function(){return lastRide?lastRide.phase:null;},
  shown:function(){var e=document.getElementById('lastCard');return e?e.style.display:'none';}};
  window.GTABackState=openPanel;
  window.addEventListener('popstate',function(){if(closeTop())arm();});
  window.addEventListener('hashchange',function(){if(closeTop())arm();});
  window.addEventListener('keydown',function(e){
    if(e.key==='Escape'||e.keyCode===27){if(closeTop())e.preventDefault();}
  });
  arm();
})();
