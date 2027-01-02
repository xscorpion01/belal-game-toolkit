/* ============================ state ============================ */
var START_MONEY=7000;
var G={money:START_MONEY,shirt:0,jobs:0,gift7000:1,items:{},house:null,apts:{},job:null,saveT:0,prayed:0,praySlots:{},adhan:{},invStick:false,
  /* where he is in the story, in the save: sc is the scene he is due to play next (null when
     the story is finished), rides counts his completed app rides across sessions. */
  story:{sc:'P1',rides:0},goal:null};
/* one fixed save slot: it must never change with the file name or the build number */
/* the wrecks he left behind: a short list that rides in the save, so the street still shows what
   he did to it after the game is closed. capped, because this is a memory, not a log. */
var WRECKS=[], SAVED_WRECKS=[];
var SAVE_KEY='belalCity.v1', FREE_KEY='belalCity.free.v1';
var SET_KEY='belalCity.settings.v2';
var LEGACY_KEYS=['gta6ar_v1','gta6ar_v2','gta6ar','belalCity','belal_gta1','belalCity.v0','gta6ar_v3'];
function savePayload(){
  var sx=(INDOOR&&RETURN_POS)?RETURN_POS.x:P.x, sz=(INDOOR&&RETURN_POS)?RETURN_POS.z:P.z;
    /* the armed drive gate rides in the save too. it did not, and the story pointer had already
     moved on to the scene the gate was waiting for, so closing the game mid-drive and coming back
     played that scene at his spawn: the drive he was doing was skipped and the waypoint he was
     following was gone. */
  var qp=(G.qpNext&&G.qpNextSpot)?{n:G.qpNext,need:G.qpNextNeed,at:G.qpNextAt,sp:G.qpNextSpot}:null;
  /* the seed rides in the save from now on. the city is seeded, but a position written before
     that change was written against a city that no longer exists, so the coordinates alone say
     nothing about where he is now. */
  return {money:G.money,gift:G.gift7000,items:G.items,house:G.house,apts:G.apts,x:sx,z:sz,seed:WORLD_SEED,prayed:G.prayed,praySlots:G.praySlots,adhan:G.adhan,seen:G.seen,story:G.story,goal:G.goal,qp:qp,v:7,
    finale:freeMode?undefined:lastRide?lastRide.snapshot(P.car):lastSave,
    rally:freeMode?rallyTable:undefined,barq:freeMode?selectedCar==='barq':undefined,
    vehicle:freeMode?selectedCar:undefined,
    marina:freeMode?harborRecords:undefined,
    shift:shiftResume||BelalShift.snapshot(DRV,P.car,storyGate()),clock:marine?landTime:QP.on?QP.todWas:STORY.on?STORY.todWas:TOD,
    wrecks:WRECKS.length?WRECKS.slice(-10):undefined,shirt:G.shirt||0,jobs:G.jobs||0};
}
function saveSettings(){
  try{localStorage.setItem(SET_KEY,JSON.stringify({invStick:G.invStick,lang:LANG}));}catch(e){}
}
function loadSettings(){
  var got=false;
  try{
    var s=localStorage.getItem(SET_KEY);
    if(s){var d=JSON.parse(s);
      if(typeof d.invStick==='boolean'){G.invStick=d.invStick;got=true;}
      if(d.lang==='ar'||d.lang==='en'){LANG=d.lang;got=true;}
    }
  }catch(e){}
  return got;
}
function save(){
  if(marine)BelalMarina.checkpoint(harborRecords,marine);
  // Quick starts do not build the city. Only merge changes made here.
  // Keep the original position, active fare, clock, garage and other modes.
  if(!built){
    if(quickSlot&&freeMode&&(marine||(rally&&rally.claimed&&!rally.solo))){
      quickSlot.money=G.money;
      if(marine)quickSlot.marina=harborRecords;
      else{
        quickSlot.rally=rallyTable;quickSlot.barq=selectedCar==='barq';
        quickSlot.vehicle=selectedCar;
      }
      delete quickSlot.fresh;
      try{localStorage.setItem(FREE_KEY,JSON.stringify(quickSlot));}catch(e){}
    }
    return;
  }
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(savePayload()));}catch(e){}
  saveSettings();
}
/* read any older save slot so money and progress are never lost */
function findLegacySave(){
  var best=null,bestScore=-1;
  try{
    var keys=LEGACY_KEYS.slice();
    for(var i=0;i<localStorage.length;i++){
      var k=localStorage.key(i);
      if(!k||k===SAVE_KEY||k===FREE_KEY)continue;
      if(keys.indexOf(k)<0&&!/gta|belal|city/i.test(k))continue;
      if(keys.indexOf(k)<0)keys.push(k);
    }
    for(var j=0;j<keys.length;j++){
      if(keys[j]===SAVE_KEY)continue;
      var raw=null;
      try{raw=localStorage.getItem(keys[j]);}catch(e){}
      if(!raw)continue;
      var d=null;try{d=JSON.parse(raw);}catch(e){continue;}
      if(!d||typeof d!=='object')continue;
      if(typeof d.money!=='number'&&!d.items&&!d.house)continue;
      var score=(typeof d.money==='number'?d.money:0)+(d.house?5000:0)+((d.items&&Object.keys(d.items).length)||0)*200;
      if(score>bestScore){bestScore=score;best=d;}
    }
  }catch(e){}
  return best;
}
function applySave(d){
  if(d&&typeof d.shirt==='number')G.shirt=d.shirt;
  if(d&&typeof d.jobs==='number')G.jobs=d.jobs;
  SAVED_WRECKS=(d&&d.wrecks&&d.wrecks.length)?d.wrecks.slice(-10):[];
  /* load() writes the save again a few lines later, before the cars exist; without this the
     wrecks would be dropped from the save on the very reload that was meant to keep them */
  WRECKS=SAVED_WRECKS.slice();
  if(!d)return false;
  if(typeof d.money==='number'&&isFinite(d.money))G.money=d.money;
  if(d.gift)G.gift7000=1;
  if(d.items&&typeof d.items==='object')G.items=d.items;
  if(d.house)G.house=d.house;
  if(typeof d.prayed==='number')G.prayed=d.prayed;
  if(d.praySlots)G.praySlots=d.praySlots;
  if(d.apts&&typeof d.apts==='object')G.apts=d.apts;
  if(d.adhan)G.adhan=d.adhan;
  if(d.seen&&typeof d.seen==='object')G.seen=d.seen;
  /* his place in the story survives a closed tab: an older save has no story key, and gets
     the opening, which is where a player who has never finished it belongs. */
  if(d.story&&typeof d.story==='object'&&typeof d.story.sc!=='undefined'){
    G.story={sc:d.story.sc,rides:(typeof d.story.rides==='number')?d.story.rides:0};
    /* a save from before the prologue was written has the street scene as its next step: the
       drive into the city goes in front of it, once, for him as well */
    if(G.story.sc==='A1M0'&&!(G.seen&&G.seen.P1))G.story.sc='P1';
  }
  if(d.goal&&typeof d.goal==='object'&&d.goal.t&&Number.isFinite(d.goal.x)&&Number.isFinite(d.goal.z))G.goal=d.goal;
  if(d.qp&&d.qp.n&&d.qp.sp&&typeof d.qp.sp.x==='number'){
    G.qpNext=d.qp.n;
    G.qpNextNeed=(typeof d.qp.need==='number')?d.qp.need:0;
    G.qpNextAt=(d.qp.at&&typeof d.qp.at.x==='number')?d.qp.at:{x:P.x,z:P.z};
    G.qpNextSpot={x:d.qp.sp.x,z:d.qp.sp.z,r:(d.qp.sp.r||12)};
  }
  /* settings from an older combined save: migrate once, then they live in SET_KEY */
  if(!window.__settingsLoaded){
    if(typeof d.invStick==='boolean')G.invStick=d.invStick;
    if(d.lang==='ar'||d.lang==='en')LANG=d.lang;
  }
  /* WHERE HE STARTS. he asked for one thing plainly: he opens the game and he is downtown, not
     somewhere he does not recognise. so the saved position is not restored any more - the save
     still carries it, but the spawn is the shop street in the middle of the city, every launch.
     the saved coordinates could not be trusted anyway: a save written before the city was seeded
     was written against a city that no longer exists, and the walk clamp lets him 190 m past the
     last road, so a save made out there put him in empty ground with nothing to walk to.
     the one exception is an armed drive gate: that one is a live errand with a spot of its own. */
  var sp0=null;
  G.story.rides=Math.max(0,Math.min(2,Math.floor(G.story.rides||0)));
  if(freeMode){rallyTable=BelalRally.records(d.rally);selectedCar=BelalRally.selected(d,rallyTable);}
  if(freeMode)harborRecords=BelalMarina.read(d.marina);
  if(TOD_Q<0&&Number.isFinite(d.clock)&&d.clock>=0&&d.clock<24)TOD=d.clock;
  if(!freeMode){
    if(d.finale&&typeof d.finale==='object')lastSave=d.finale;
    else if(!G.story.sc&&G.seen&&G.seen.A4M1){
      // People who saw the original ending can answer the new request on their own time.
      G.story.sc='LastRide';lastSave={phase:'waiting'};
    }
  }
  if((freeMode||storyGate()||G.story.sc==='LastRide')&&d.seed===WORLD_SEED)shiftResume=BelalShift.read(d.shift,storyGate());
  if(d.goal&&d.seed===WORLD_SEED&&Number.isFinite(d.x)&&Number.isFinite(d.z)&&!freeMode)
    sp0={x:d.x,z:d.z};
  else if(d.qp&&d.qp.at&&typeof d.qp.at.x==='number'&&isFinite(d.qp.at.x)&&isFinite(d.qp.at.z))
    sp0={x:d.qp.at.x,z:d.qp.at.z};
  else if(typeof downtownSpot==='function')sp0=downtownSpot();
  if(sp0){P.x=sp0.x;P.z=sp0.z;P.y=(typeof groundY==='function')?groundY(sp0.x,sp0.z):P.y;
    P.ry=(typeof sp0.ry==='number')?sp0.ry:0;
    /* the lens has to start behind him, or he opens the game looking at a shop door over his
       own shoulder while his body faces the other way */
    if(typeof cam!=='undefined'&&cam){cam.yaw=P.ry+Math.PI;cam.init=false;}}
  else if(typeof d.x==='number'&&isFinite(d.x)&&typeof d.z==='number'&&isFinite(d.z)){P.x=d.x;P.z=d.z;}
  return true;
}
function load(){
  window.__settingsLoaded=loadSettings();
  var d=null,readable=false;
  try{var s=localStorage.getItem(SAVE_KEY);if(s){d=JSON.parse(s);readable=true;}}catch(e){d=null;}
  if(!d&&!freeMode){var lg=findLegacySave();if(lg){d=lg;readable=true;}}
  if(d)applySave(d);
  /* a player with no save at all starts in the same place: the shop street, not the middle of a
     crossroads, which is where the bare default put him */
  else if(typeof downtownSpot==='function'){
    var dn=downtownSpot();
    P.x=dn.x;P.z=dn.z;P.y=(typeof groundY==='function')?groundY(dn.x,dn.z):0;
    P.ry=(typeof dn.ry==='number')?dn.ry:0;
    if(typeof cam!=='undefined'&&cam){cam.yaw=P.ry+Math.PI;cam.init=false;}
  }
  /* his 7,000 back, once, on the save he already has. the flag rides in the save, so it fires on
     the next launch and never again; a brand-new player still starts on the normal 7,000 and is
     not handed a second one. */
  if(d&&!d.gift&&!freeMode){
    G.money=(typeof G.money==='number'&&isFinite(G.money)?G.money:0)+7000;
    G.gift7000=1;
    try{localStorage.setItem('belalCity.floor','1');localStorage.setItem('belalCity.restored','1');}catch(e){}
    if(typeof save==='function')save();
  }
  /* his balance must read 7,000: top it up once, whatever the old record says */
  if(!freeMode&&(!d||!d.gift)&&(typeof G.money!=='number'||!isFinite(G.money)||G.money<START_MONEY)){
    var top=false;
    try{top=!localStorage.getItem('belalCity.floor');}catch(e){top=true;}
    if(top){
      G.money=START_MONEY;
      try{localStorage.setItem('belalCity.floor','1');}catch(e){}
      window.__restored=true;
    }
  }
  /* nothing usable anywhere, or a save with no balance: give his money back exactly once */
  if(d&&readable&&!freeMode&&!d.gift&&(!isFinite(G.money)||G.money<=0)){
    var once=false;
    try{once=!localStorage.getItem('belalCity.restored');}catch(e){once=true;}
    if(once){
      G.money=START_MONEY;
      try{localStorage.setItem('belalCity.restored','1');}catch(e){}
      window.__restored=true;
    }
  }
  if(d)save();                          /* migrate straight into the fixed slot */
  /* a saved spot can end up inside a building after the city grows: move to the nearest open ground */
  /* never load back inside an interior block: those rooms live far off the map */
  if(Math.abs(P.z)>1150||Math.abs(P.x)>1150){P.x=0;P.z=-33;P.y=groundY(P.x,P.z);}
  var fs=(typeof freeSpot==='function')?freeSpot(P.x,P.z):null;
  if(fs){P.x=fs.x;P.z=fs.z;}
  if(typeof updMoney==='function')updMoney();
}

