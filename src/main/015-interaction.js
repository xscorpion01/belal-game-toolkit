/* ============================ interaction ============================ */
var near=null, nearHint='';
/* the gym is a shop interior with its own room: the room is chosen by the shop's key, so that
   is what says he is in the gym, not the kind of building he walked into */
function inClothes(){return !!(INDOOR&&INDOOR.kind==='shop'&&INDOOR.src&&INDOOR.src.key==='clothes');}
function inRest(){return !!(INDOOR&&INDOOR.kind==='shop'&&INDOOR.src&&INDOOR.src.key==='restaurant');}
function inGym(){return !!(INDOOR&&INDOOR.kind==='shop'&&INDOOR.src&&INDOOR.src.key==='gym');}
function inPaint(){return !!(INDOOR&&INDOOR.kind==='shop'&&INDOOR.src&&INDOOR.src.key==='paint');}
function findNear(){
  var best=null,bd=1e9;
  if(INDOOR){
    for(var rp=0;rp<roomProps.length;rp++){
      var R=roomProps[rp],dr=Math.hypot(R.x-P.x,R.z-P.z);
      if(R.type==='aptbuy'&&!aptBuyOpen())continue;
      if(dr<R.r&&dr<bd){bd=dr;best=R;}
    }
    return best;
  }
  if(P.car){return {type:'exit',d:0};}
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(c.kind==='player')continue;
    var d=Math.hypot(c.x-P.x,c.z-P.z);
    var rr=c.boat?7.0:(c.parked?4.2:5.0);   /* the boat is moored a few metres off the pier end */
    if(d<rr&&d<bd){bd=d;best={type:'car',car:c};}
  }
  for(var s=0;s<shops.length;s++){
    var sh=shops[s];var ds=Math.hypot(sh.x-P.x,sh.z-P.z);
    if(ds<3.6&&ds<bd){bd=ds;best={type:'shop',shop:sh};}
  }
  for(var h=0;h<houses.length;h++){
    var hs=houses[h];var dh=Math.hypot(hs.x-P.x,hs.z-P.z);
    if(dh<3.6&&dh<bd){bd=dh;best={type:'house',house:hs};}
  }
  for(var ap=0;ap<apartments.length;ap++){
    var aa=apartments[ap];var da=Math.hypot(aa.x-P.x,aa.z-P.z);
    if(da<4.0&&da<bd){bd=da;best={type:'apartment',apt:aa};}
  }
  for(var m2=0;m2<mosques.length;m2++){
    var mq=mosques[m2];var dm=Math.hypot(mq.x-P.x,mq.z-P.z);
    if(dm<3.8&&dm<bd){bd=dm;best={type:'mosque',mosque:mq};}
  }
  for(var j=0;j<jobs.length;j++){
    var jb=jobs[j];var dj=Math.hypot(jb.x-P.x,jb.z-P.z);
    if(dj<3.6&&dj<bd){bd=dj;best={type:'job',job:jb};}
  }
  return best;
}
/* the delivery hand-in. a delivery is finished when he reaches the shop the order is for, inside it
   as well as outside: the job target is a point on the street, and the shop's own record is the only
   thing that says which building he is standing in. without this the only thing a shelf offered was
   "press E to look at the shelf", so a delivery could never be finished from inside the shop. */
function deliveryHere(){
  if(!G.job||G.job.key!=='delivery')return false;
  var cp=cityPos();
  if(Math.hypot(G.job.x-cp.x,G.job.z-cp.z)<5.0)return true;
  if(typeof INDOOR!=='undefined'&&INDOOR&&INDOOR.kind==='shop'&&INDOOR.src){
    var sx=INDOOR.src.x,sz=INDOOR.src.z;
    if(sx!==undefined&&sz!==undefined&&Math.hypot(G.job.x-sx,G.job.z-sz)<12)return true;
  }
  return false;
}
function deliverNow(){
  if(!deliveryHere())return;
  var pay=JOB_INFO[G.job.key].pay;
  G.money+=pay;updMoney();save();
  toast(t('jobDone')+' +$'+pay);
  G.job=null;updTask();
}
/* ---- ورشة سيارات: repair by damage, and it will not serve him on foot ----
   the price follows the damage, not a flat fee: a scraped door is cheap, a wreck is not.
   refused on foot on purpose - the workshop has nothing to fix unless he brings a car. */
function atWorkshop(){
  /* proximity, not findNear(): in a car the nearest thing is the car itself, so the old
     findNear() check meant the workshop was never in reach while he was sitting in the very
     car he wanted repaired. */
  if(typeof shops==='undefined')return null;
  for(var i=0;i<shops.length;i++){
    var s=shops[i];
    if(s.key!=='workshop')continue;
    if(Math.hypot(s.x-P.x,s.z-P.z)<7.0)return s;
  }
  return null;
}
function repairPrice(dmg){return Math.max(60,Math.round(dmg*9000/10)*10);}
function repairHere(){
  var c=P.car;
  if(!c)return false;
  var dmg=c.dmg||0;
  if(dmg<0.02)return false;
  return G.money>=repairPrice(dmg);
}
function doRepair(){
  var n=atWorkshop();
  if(!n)return false;
  if(!P.car){toast(t('needCar'));return true;}
  var dmg=P.car.dmg||0;
  if(dmg<0.02){toast(t('carFine'));return true;}
  var price=repairPrice(dmg);
  if(G.money<price){toast(t('noMoney')+' · $'+price);return true;}
  G.money-=price;
  P.car.dmg=0; P.car.dents=[]; if(P.car.hp!==undefined)P.car.hp=1;
  if(typeof updMoney==='function')updMoney();
  toast(t('repaired')+' · -$'+price);
  return true;
}
/* ---- الدوكو: خدمة موجودة في حي واحد بس ----
   the workshop fixes what is broken; this changes how the car looks, which is the thing he asks
   for the moment he has a car he likes. one spray per press, and the colour always moves to the
   next one in the catalogue, so two presses never leave the car looking the same. */
var PAINT_PRICE=150;
var PAINTS=[
  {c:[0.88,0.16,0.14],n:'أحمر',e:'Red'},
  {c:[0.10,0.30,0.82],n:'أزرق',e:'Blue'},
  {c:[0.94,0.94,0.96],n:'أبيض',e:'White'},
  {c:[0.13,0.14,0.17],n:'أسود',e:'Black'},
  {c:[0.98,0.76,0.10],n:'دهبي',e:'Gold'},
  {c:[0.14,0.62,0.34],n:'أخضر',e:'Green'},
  {c:[0.62,0.22,0.72],n:'بنفسجي',e:'Purple'},
  {c:[0.95,0.42,0.12],n:'برتقالي',e:'Orange'}
];
function atPaint(){
  if(typeof shops==='undefined')return null;
  for(var i=0;i<shops.length;i++){
    var s=shops[i];
    if(s.key!=='paint')continue;
    if(Math.hypot(s.x-P.x,s.z-P.z)<7.5)return s;
  }
  return null;
}
/* which catalogue colour the car is wearing now, or -1 if it is wearing anything else */
function paintAt(c){
  if(!c||!c.col)return -1;
  for(var i=0;i<PAINTS.length;i++){
    var p=PAINTS[i].c;
    if(Math.abs(p[0]-c.col[0])<0.03&&Math.abs(p[1]-c.col[1])<0.03&&Math.abs(p[2]-c.col[2])<0.03)return i;
  }
  return -1;
}
function doPaint(){
  if(!P.car){toast(t('paintFoot'));return true;}
  if(G.money<PAINT_PRICE){toast(t('paintNo')+' · $'+PAINT_PRICE);return true;}
  var c=P.car, i=(paintAt(c)+1)%PAINTS.length;
  G.money-=PAINT_PRICE;updMoney();
  c.col=PAINTS[i].c.slice();
  /* a stolen taxi draws from its own fixed livery, not from c.col: the spray takes the livery
     off, otherwise the money leaves his pocket and the car does not change colour */
  if(c.variant==='taxi')c.variant=null;
  save();
  toast(t('paintDone')+' · '+local(PAINTS[i].n,PAINTS[i].e));
  return true;
}
function hintFor(n){
  /* on a delivery at its shop the action is the hand-in, and the shelf is not offered at all */
  if(deliveryHere())return t('handIn');
  /* driver mode outranks everything else he could do at that spot */
  if(typeof drvNearPickup==='function'&&drvNearPickup())return t('drvPick');
  if(typeof drvAtDest==='function'&&drvAtDest())return t('drvDrop');
  /* at the workshop the repair outranks everything else he could do here */
  if(atWorkshop()&&!INDOOR){
    if(!P.car)return t('workshopFoot');
    var wd=P.car.dmg||0;
    return wd<0.02?t('carFine'):(t('repair')+' · $'+repairPrice(wd));
  }
  /* الدوكو: نفس شكل الورشة، لأنه بيبقى سايق وقت ما يحتاجه. موجود في حي واحد بس */
  if(atPaint()&&!INDOOR){
    if(P.car)return t('paintSpray')+' · $'+PAINT_PRICE;
    /* on foot: at the door the plain enter prompt wins, so he can see he may walk in. only
       further out does it say the spraying needs the car */
    var pn=findNear();
    if(!pn||pn.type!=='shop')return t('paintFoot');
  }
  /* the gym is the one room whose equipment is the point: standing anywhere in it offers
     the workout, and the door still wins when he is on it */
  if(inGym()&&(!n||n.type!=='exit'))return t('gymTrain');
  if(inRest()&&(!n||n.type!=='exit'))return t('restMeal');
  if(inClothes()&&(!n||n.type!=='exit'))return t('dressTry');
  if(inPaint()&&(!n||n.type!=='exit'))return t('paintFoot');
  if(!n)return '';
  if(n.type==='exit'&&P.car&&P.car.boat)return boatAtBerth(P.car)?t('exit'):local('ارجع للرصيف','Back to pier');
  if(n.type==='exit')return INDOOR?t('exitHint'):t('exit');
  if(n.type==='car'&&n.car.boat)return t('boatBoard');
  if(n.type==='car')return n.car.pt?(ptName(n.car.pt)+' · '+t('ride')):t('ride');
  if(n.type==='shop')return t('enter')+' · '+t(n.shop.key);
  if(n.type==='house')return G.house===n.house.id?t('yourHouse'):t('buyHouse');
  if(n.type==='job')return t('work')+' · '+t(JOB_INFO[n.job.key].name);
  if(n.type==='mosque')return t('mosqueIn');
  if(n.type==='apartment')return t('enter')+' · '+t('apartment');
  if(n.type==='elevator')return t('elevator')+' · '+t('goUp');
  if(n.type==='stairs')return t('stairs')+' · '+t('goUp');
  if(n.type==='aptbuy')return aptBuyOpen()?(t('aptForSale')+' · '+t('aptBuy')):'';
  if(n.type==='stairsUp')return t('stairs')+' · '+t('goUp');
  if(n.type==='stairsDown')return t('stairs')+' · '+t('goDown');
  if(n.type==='exit')return t('exitHint');
  if(n.type==='shelf')return t('shelfHint');
  if(n.type==='cashier')return t('cashierHint');
  if(n.type==='work')return t('workHere');
  if(n.type==='mihrab')return t('mihrabHint');
  if(n.type==='bed')return t('bedHint');
  if(n.type==='tv')return t('tvHint');
  return '';
}
function interact(){
  if(deliveryHere()){deliverNow();return;}
  if(typeof drvPickup==='function'&&drvPickup())return;
  if(typeof drvDrop==='function'&&drvDrop())return;
  if(!INDOOR&&atWorkshop()&&P.car&&doRepair())return;
  if(!INDOOR&&atPaint()&&P.car&&doPaint())return;
  var n=findNear();
  if(INDOOR&&(!n||n.type==='exit')){
    if(nearRoomExit(7.0)){exitInterior();return;}
    if(!n){if(inGym()){doWorkout();return;}if(inRest()){doMeal();return;}if(inClothes()){doDress();return;}if(inPaint()){doPaint();return;}return;}
  }
  if(!n)return;
  if(INDOOR){
    if(n.type==='exit'){exitInterior();return;}
    if(n.type==='shelf'){openShelf(INDOOR.src||{key:'supermarket'});return;}
    if(n.type==='cashier'){openCashier();return;}
    if(n.type==='work'){openJob({key:'restaurant'});return;}
    if(n.type==='mihrab'){openMosque(INDOOR.src||{});return;}
    if(n.type==='bed'){
      if(INDOOR&&INDOOR.kind==='house'&&(!G.house||!INDOOR.src||G.house!==INDOOR.src.id)){toast(t('previewOnly'));return;}
      G.prayed=G.prayed||0;toast(t('slept'));save();return;}
    if(n.type==='tv'){openTV();return;}
    if(n.type==='elevator'){openLift();return;}
    if(n.type==='aptdoor'){var DD=n.door;DD.target=(DD.target>0.5)?0:1;return;}
    if(n.type==='stairs'){aptGo(1);return;}
    if(n.type==='aptbuy'){if(aptBuyOpen())openAptBuy();return;}
    if(n.type==='stairsUp'){
      var ht=INDOOR.src&&INDOOR.src.tier?INDOOR.src.tier:0;
      if(ht<2){toast(t('noStairs'));return;}
      INDOOR.at=UPPER_AT;INDOOR.up=1;
      P.x=UPPER_AT.x;P.z=UPPER_AT.z+4.2;P.y=0.16;P.ry=Math.PI;P.sp=0;cam.init=false;
      roomChip(t('room_house')+' · '+t('floorLbl')+' 2');
      return;
    }
    if(n.type==='stairsDown'){
      INDOOR.at=ROOM_AT.house;INDOOR.up=0;
      var hr=ROOM_AT.house;
      P.x=hr.x-6.6;P.z=hr.z+2.2;P.y=0.16;P.ry=Math.PI;P.sp=0;cam.init=false;
      roomChip(t('room_house'));
      return;
    }
    return;
  }
  if(n.type==='exit'){exitCar();return;}
  if(n.type==='car'){if(n.car.pt){openTransport(n.car);return;}enterCar(n.car);return;}
  if(n.type==='shop'){enterInterior('shop',n.shop);return;}
  if(n.type==='house'){if(G.house===n.house.id){enterInterior('house',n.house);}else{openHouse(n.house);}return;}
  if(n.type==='job'){openJob(n.job);return;}
  if(n.type==='mosque'){enterInterior('mosque',n.mosque);return;}
  if(n.type==='apartment'){enterInterior('apartment',n.apt);return;}
}
function enterCar(c){
  var stolen=(c.kind==='traffic');
  if(c.police)takeCruiser(c);
  if(c.boat){
    cam.init=false;cam.yaw=c.yaw+Math.PI;
    parkJob();
    if(WP&&WP.z===-186&&WP.x===BelalCoast.center)clearWaypoint(true);
  }
  P.car=c;c.parked=false;c.v=0;c.kind='player';
  if(c.bike){c.fallen=false;c._fell=0;c.lean=0;}
  P.x=c.x;P.z=c.z;P.ry=c.yaw;
  setDriveUI(true);
  if(stolen){
    var dx=Math.cos(c.yaw)*2.0, dz=-Math.sin(c.yaw)*2.0;
    peds.push({p:{cx:c.x+dx,cz:c.z+dz,half:9},t:0,dir:1,v:rnd(1.2,1.9),
      col:[rnd(0.2,0.9),rnd(0.2,0.9),rnd(0.2,0.9)],sz:rnd(0.92,1.06),tint:0.45,
      x:c.x+dx,z:c.z+dz,yaw:c.yaw+Math.PI,ph:Math.random()*6.28});
    toast(t('carStolen'));
    save();
  }else{
    toast(t('ride'));
  }
}
/* every way he can stop being in a car has to hand control back to his feet: the wreck,
   the hospital, a respawn. one call, so no path can leave him holding the driving HUD with
   no car under him. */
function forceOnFoot(){
  P.car=null; P.sp=0;
  IN.gas=0; IN.brake=false; IN.drift=false; IN.rev=false; IN.nitro=false;
  if(typeof NIT!=='undefined')NIT.on=false;
  setDriveUI(false);
  var bb=$('btnBrake'); if(bb)bb.classList.add('hide');
  var dn=$('drvNitro'); if(dn)dn.classList.remove('on');
  var dd=$('drvDrift'); if(dd)dd.classList.remove('on');
}
function exitCar(){
  var c=P.car;if(!c)return;
  if(c.boat){
    /* he cannot step off a boat in the middle of the sea: the water would refuse the step and
       leave him stuck in the hull. the berth is the only place it makes sense. */
    if(!boatAtBerth(c)){boatReturnPanel();return;}
    moorBoat(c);
    c.parked=true;c.v=0;c.kind='parked';
    P.x=BOAT_PIER.x1-1.6;P.z=(BOAT_PIER.z0+BOAT_PIER.z1)/2;P.y=BOAT_PIER.y;P.baseY=BOAT_PIER.y;
    P.car=null;P.sp=0;P.ry=Math.PI/2;cam.yaw=-Math.PI/2;cam.init=false;
    setDriveUI(false);
    releaseControls();BelalMotor.quiet();
    return;
  }
  c.parked=true;c.v=0;c.kind='parked';
  var nx=c.x+Math.cos(c.yaw)*2.2, nz=c.z-Math.sin(c.yaw)*2.2;
  if(blocked(nx,nz,0.5)){nx=c.x-Math.cos(c.yaw)*2.2;nz=c.z+Math.sin(c.yaw)*2.2;}
  if(blocked(nx,nz,0.5)){nx=c.x;nz=c.z+2.4;}
  P.x=nx;P.z=nz;P.y=groundY(nx,nz);P.car=null;P.sp=0;
  /* face the way the car was pointing and put the camera behind him, or "up" feels backwards */
  P.ry=c.yaw;cam.yaw=c.yaw+Math.PI;cam.init=false;
  setDriveUI(false);
}
