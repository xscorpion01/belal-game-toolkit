
/* ============================ pause menu: the weather ============================ */
/* the weather changes by itself; this is the entry that lets him hold one. the radio and the
   lanterns get their own lines here when they are harvested. */
var _xtMobileMenu=mobileMenu;
mobileMenu=function(){
  var w=WX_NAMES[XTRA.weather];
  var extra='<button class="big blue" id="mWeather">'+local('الجو','Weather')+' · '+local(w[0],w[1])+'</button>';
  return _xtMobileMenu().replace(/<\/div>$/,extra+'</div>');
};
var _xtWireMenu=wireMenu;
wireMenu=function(){
  _xtWireMenu();
  if($('mWeather'))$('mWeather').onclick=function(){
    var order=['auto','clear','rain','sand'];
    wxSet(order[(order.indexOf(XTRA.weather)+1)%order.length]);
    $('menuBtn').click();
  };
};
