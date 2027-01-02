
/* ============================ pause menu: the weather ============================ */
/* the weather changes by itself; this is the entry that lets him hold one. the radio and the
   lanterns get their own lines here when they are harvested. */
var _xtMobileMenu=mobileMenu;
mobileMenu=function(){
  var w=WX_NAMES[XTRA.weather];
  var radio=XTRA.radioOff?local('مقفول','Off'):STATIONS[XTRA.radio].fm;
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
