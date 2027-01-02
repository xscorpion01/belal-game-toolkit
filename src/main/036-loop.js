/* ============================ loop ============================ */
var DT=0.016;
/* time the game has actually been played, in seconds. it only moves when the world does, so a
   paused menu or a locked phone does not spend a window that exists for him to experience */
var GAME_SEC=0;
var last=0, fpsAcc=0, fpsN=0, FPS=60, scale=1, maxScale=1, lowT=0, started=false, labelT=0;
function resize(){
  var dpr=window.devicePixelRatio||1;
  var quality=BelalMobile.mode;
  cssW=window.innerWidth;cssH=window.innerHeight;
  var r=Math.min(dpr,quality.dpr,Math.sqrt(quality.pixels/Math.max(1,cssW*cssH)))*(rally?Math.max(.82,scale):scale);
  var w=Math.max(2,Math.round(cssW*r)), h=Math.max(2,Math.round(cssH*r));
  if(cvs.width!==w||cvs.height!==h){cvs.width=w;cvs.height=h;}
}
function frame(now){
  requestAnimationFrame(frame);
  if(!started||document.hidden)return;
  var target=BelalMobile.mode.fps;
  if(now-lastFrame < 1000/target-0.8)return;
  lastFrame=now-((now-lastFrame+0.8)%(1000/target)-0.8);
  if(BMO.open||!$('showroom').classList.contains('hide')||!$('storyMenu').classList.contains('hide')||(!elOverlay.classList.contains('hide')&&elOvCard.querySelector('[data-pause]'))){
    BelalMotor.quiet();last=now;return;
  }
  var elapsed=(now-last)/1000,dt=elapsed;last=now;
  if(doorCool>0)doorCool-=dt;
  if(!isFinite(dt)||dt<=0)dt=0.016;
  if(dt>0.08)dt=0.08;
  DT=dt;
  if(!marine&&!rally)GAME_SEC+=dt;
  fpsAcc+=elapsed;fpsN++;
  if(fpsAcc>0.5){FPS=Math.round(fpsN/fpsAcc);fpsAcc=0;fpsN=0;
    if(DBG)$('fps').textContent=FPS+' fps · '+Math.round(scale*100)+'% · '+Math.round((cityTiles?cityTiles.stats.submitted:0)/1000)+'k';
    if(FPS<target*.67){lowT++;}else{lowT=0;}
    /* the drop needs 38 and the climb needed 56, so a phone sitting between them fell and could
       never come back: it walked down to the 60% floor and stayed there for the session. the
       climb threshold now sits a comfortable margin above the drop threshold, and resize only
       runs when the scale actually changed. */
    if(lowT>=2&&scale>0.6){var ns=Math.max(0.6,scale-0.12);if(ns!==scale){scale=ns;resize();}lowT=0;}
    else if(FPS>=target*.90&&scale<maxScale){var nu=Math.min(maxScale,scale+0.06);if(nu!==scale){scale=nu;resize();}}
  }
  if(marine){pollGamepad(dt);marineFrame(dt);return;}
  if(rally){pedTick();pollGamepad(dt);rallyFrame(dt);return;}
  todUpdate(dt);
  lampUpdate(dt);
  pedTick();
  pollGamepad(dt);
  updatePlayer(dt);
  if(P.car&&!QP.on&&!STORY.on&&!PHONE.open&&elOverlay.classList.contains('hide')){
    var throttle=Math.max(IN.gas,KEYS.w||KEYS.arrowup?1:0,-GP.fy);
    BelalMotor.step(AC,P.car.v,throttle,IN.drift||IN.brake>.6,NIT.on&&NIT.tank>.02,P.car.truck||P.car.boat,!!P.car.boat);
  }else BelalMotor.quiet();
  if(typeof updateLift==='function')updateLift(dt);
  if(typeof updateAptDoors==='function')updateAptDoors(dt);
  LT.t+=dt;
  checkDoors();
  updateTraffic(dt);
  if(typeof crimeCallTick==='function')crimeCallTick(dt);
  if(typeof updateDesert==='function')updateDesert(dt);
  updatePT(dt);
  updateTransport(dt);
  updatePeds(dt);
  updateFit(dt);
  updateDistrict();
  if(typeof updateMission==='function')updateMission(dt);
  if(typeof updateKids==='function')updateKids(dt);
  hpTick(dt);
  updateCamera(dt);
  if(typeof storyTick==='function')storyTick(dt);
  if(typeof qpTick==='function')qpTick(dt);
  if(typeof qpGateTick==='function')qpGateTick();
  if(typeof qpGoalTick==='function')qpGoalTick();
  lastTick(dt);
  if(typeof drvTick==='function')drvTick(dt);
  if(sprint)sprintTick(dt);
  tickMinigame(dt);
  checkJob();
  prayerTick(now);
  mobileHud(dt);
  var n=findNear();
  /* the hint is recomputed when the TEXT changes, not only when the nearby object changes: on a
     delivery the hand-in has to appear the moment he is inside the shop, and there may be no
     object at all under him there, so the old test never fired. */
  var hintNow=hintFor(n);
  if(n!==near||hintNow!==nearHint){near=n;nearHint=hintNow;setHint(hintNow);}
  if(G.job)updTask();
  render();
  updateLabels();
  mapT+=dt; if(mapT>0.066){mapT=0;drawMap();}   /* the radar turns with him: twice the refresh keeps it smooth */
  if(typeof navTick==='function')navTick(dt);
  if(WP){wpT+=dt;if(wpT>0.35){wpT=0;reRoute(false);updWpChip();
    if(!DRV.on&&!G.goal&&!(lastPending()&&lastRide.phase==='drive')&&Math.hypot(P.x-WP.x,P.z-WP.z)<5){toast(t('arrived3'));clearWaypoint(true);}}}

  if(lastShow&&elOverlay.classList.contains('hide')){lastShow=false;lastPrompt();}
  if(shiftPrompt&&elOverlay.classList.contains('hide')){
    shiftPrompt=false;offerShift();
  }
  G.saveT+=dt; if(G.saveT>(DRV.on?3:12)){G.saveT=0;save();}
}

