
/* ============================ pause menu entries and witnesses ============================ */
var _xtMobileMenu=mobileMenu;
mobileMenu=function(){
  var radio=XTRA.radioOff?local('مقفول','Off'):STATIONS[XTRA.radio].fm;
  var w=WX_NAMES[XTRA.weather];
  var extra='<button class="big blue" id="mRadio">'+local('الراديو','Radio')+' · <bdi>'+radio+'</bdi></button>'+
    '<button class="big blue" id="mWeather">'+local('الجو','Weather')+' · '+local(w[0],w[1])+'</button>'+
    '<div class="ovsub xtLine">🏮 '+local('الفوانيس','Lanterns')+' <bdi>'+lanternGot().length+'/'+lanternTotal()+'</bdi></div>';
  return _xtMobileMenu().replace(/<\/div>$/,extra+'</div>');
};
var _xtWireMenu=wireMenu;
wireMenu=function(){
  _xtWireMenu();
  if($('mRadio'))$('mRadio').onclick=function(){openMusic();};
  if($('mWeather'))$('mWeather').onclick=function(){
    var order=['auto','clear','rain','sand'];
    wxSet(order[(order.indexOf(XTRA.weather)+1)%order.length]);
    $('menuBtn').click();
  };
};
/* pulling a driver out of a car is a crime: the crime table lists it but nothing raised it.
   the driver he threw out is the witness, so the call takes a few seconds to land. */
var _xtEnterCar=enterCar;
enterCar=function(c){
  var stolen=c.kind==='traffic';
  _xtEnterCar(c);
  if(!stolen||!xtLive())return;
  var calls=CALLS.length;
  commitCrime('carjack');
  if(CALLS.length>calls)toast(local('صاحب العربية بيكلّم البوليس!','The owner is calling the police!'));
};
/* read-only view of the new systems, for tests */
window.GTA.extras=function(){
  return {
    lanterns:(lanternReady()||[]).map(function(l){return {id:l.id,x:l.x,z:l.z};}),
    got:lanternGot().slice(),
    money:G.money,
    weather:{kind:WX.kind,k:Math.round(WX.k*100)/100},
    bust:{t:Math.round(BUST.t*100)/100,freeze:Math.round(BUST.freeze*100)/100,near:bustNear(),boat:!!(P.car&&P.car.boat)},
    radio:{station:XTRA.radio,off:XTRA.radioOff,on:RAD.on,notes:RAD.notes},
    workshops:shops.filter(function(s){return s.key==='workshop';}).map(function(s){return {x:s.x,z:s.z,nx:s.nx,nz:s.nz};}),
    coupe:playerCoupe?{x:playerCoupe.x,z:playerCoupe.z,paint:playerCoupe.paint,kind:playerCoupe.kind}:null,
    onFoot:!P.car
  };
};
window.GTA.carTo=function(x,z,yaw){
  if(!P.car)return false;
  P.car.x=x;P.car.z=z;P.car.yaw=yaw||0;P.car.v=0;P.x=x;P.z=z;P.ry=P.car.yaw;cam.init=false;return true;
};
