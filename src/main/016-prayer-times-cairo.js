/* ============================ prayer times (Cairo) ============================ */
var PRAYER_LOC={lat:30.0444,lon:31.2357,name:'Cairo'};
var PRAYER_ORDER=['fajr','dhuhr','asr','maghrib','isha'];
function d2r(d){return d*Math.PI/180;}
function r2d(r){return r*180/Math.PI;}
function fixH(h){h=h%24;return h<0?h+24:h;}
function fix360(d){d=d%360;return d<0?d+360:d;}
function julianDay(y,m,d){
  if(m<=2){y-=1;m+=12;}
  var A=Math.floor(y/100), B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5;
}
function sunPos(jd){
  var D=jd-2451545.0;
  var g=fix360(357.529+0.98560028*D);
  var q=fix360(280.459+0.98564736*D);
  var L=fix360(q+1.915*Math.sin(d2r(g))+0.020*Math.sin(d2r(2*g)));
  var e=23.439-0.00000036*D;
  var RA=fixH(r2d(Math.atan2(Math.cos(d2r(e))*Math.sin(d2r(L)),Math.cos(d2r(L))))/15);
  var decl=r2d(Math.asin(Math.sin(d2r(e))*Math.sin(d2r(L))));
  var eq=fixH(q/15-RA); if(eq>12)eq-=24;
  return {decl:decl,eq:eq};
}
function sunAngleTime(angle,decl){
  var lat=PRAYER_LOC.lat;
  var num=-Math.sin(d2r(angle))-Math.sin(d2r(lat))*Math.sin(d2r(decl));
  var den=Math.cos(d2r(lat))*Math.cos(d2r(decl));
  var r=num/den;
  if(r>1||r<-1)return NaN;
  return r2d(Math.acos(r))/15;
}
function asrTime(decl){
  var lat=PRAYER_LOC.lat;
  var angle=-r2d(Math.atan(1/(1+Math.tan(d2r(Math.abs(lat-decl))))));
  return sunAngleTime(angle,decl);
}
function computePrayers(date){
  var y=date.getFullYear(), mo=date.getMonth()+1, da=date.getDate();
  var tz=-date.getTimezoneOffset()/60;
  var jd=julianDay(y,mo,da)-PRAYER_LOC.lon/(15*24);
  var sp=sunPos(jd);
  var dhuhr=12+tz-PRAYER_LOC.lon/15-sp.eq;
  var out={};
  function mk(h){
    if(!isFinite(h))return null;
    var ms=new Date(y,mo-1,da,0,0,0,0).getTime()+h*3600*1000;
    return new Date(ms);
  }
  out.fajr=mk(dhuhr-sunAngleTime(19.5,sp.decl));
  out.sunrise=mk(dhuhr-sunAngleTime(0.833,sp.decl));
  out.dhuhr=mk(dhuhr+0.0333);
  out.asr=mk(dhuhr+asrTime(sp.decl));
  out.maghrib=mk(dhuhr+sunAngleTime(0.833,sp.decl));
  out.isha=mk(dhuhr+sunAngleTime(17.5,sp.decl));
  return out;
}
function fmtT(d){
  if(!d)return '--:--';
  var h=d.getHours(), m=d.getMinutes();
  var ampm=LANG==='en';
  var hh=ampm?((h%12)||12):h;
  return (hh<10&&!ampm?'0':'')+hh+':'+(m<10?'0':'')+m+(ampm?(h<12?' AM':' PM'):'');
}
function dayKey(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function nextPrayer(ps){
  var now=gameNow().getTime();
  for(var i=0;i<PRAYER_ORDER.length;i++){
    var d=ps[PRAYER_ORDER[i]];
    if(d&&d.getTime()>now)return {key:PRAYER_ORDER[i],at:d};
  }
  var tm=computePrayers(new Date(Date.now()+86400000));
  return {key:'fajr',at:tm.fajr,tomorrow:true};
}
function currentSlot(ps){
  var now=gameNow().getTime(), cur='isha';
  for(var i=0;i<PRAYER_ORDER.length;i++){
    var d=ps[PRAYER_ORDER[i]];
    if(d&&d.getTime()<=now)cur=PRAYER_ORDER[i];
  }
  return cur;
}

