/* ============================ places list + navigation arrow ============================ */
/* one colour per kind, decided with the main agent: shops pink, houses green, mosque turquoise,
   jobs blue, hypermarket pale yellow, route purple. orange is retired from the map entirely, and
   the hypermarket yellow is a cold pale one on purpose so it cannot read as orange on a phone in
   daylight. */
var PCOL={shop:'#ff7ab8',hyper:'#fff3a8',house:'#5ae1a0',mosque:'#66e0b8',job:'#7aaaff',route:'#a855f7',you:'#ffffff'};
function shopCol(k){return k==='hypermarket'?PCOL.hyper:PCOL.shop;}
STR.ar.coast='الكورنيش';STR.en.coast='Corniche';
STR.ar.places='الأماكن';STR.en.places='Places';
STR.ar.tabShops='المتاجر';STR.en.tabShops='Shops';
STR.ar.tabHouses='البيوت';STR.en.tabHouses='Houses';
STR.ar.tabMosque='المسجد';STR.en.tabMosque='Mosque';
STR.ar.tabDist='الأحياء';STR.en.tabDist='Districts';
STR.ar.tabJobs='الوظايف';STR.en.tabJobs='Jobs';
STR.ar.tabHyper='هايبر ماركت';STR.en.tabHyper='Hypermarket';
STR.ar.pickPlace='اختار مكان والمسار هيتحدد';STR.en.pickPlace='Pick a place and the route is set';
var PL={k:'shop',built:false};
function plRows(){
  var out=[],i;
  if(PL.k==='coast'&&freeMode){
    [[-186,local('رصيف المركب','Boat pier')],[-324,local('خط البداية','Start line')],[-229,local('الفنار الجنوبي','South lighthouse')],[265,local('الفنار الشمالي','North lighthouse')]].forEach(function(entry){
      out.push({x:BelalCoast.center,z:entry[0],n:entry[1],d:Math.hypot(BelalCoast.center-P.x,entry[0]-P.z),c:'#57f4dd'});
    });
  }else if(PL.k==='shop'||PL.k==='hyper'){
    for(i=0;i<shops.length;i++){
      var s=shops[i], hyper=s.key==='hypermarket';
      if(PL.k==='hyper'&&!hyper)continue;
      if(PL.k==='shop'&&hyper)continue;
      out.push({x:s.x,z:s.z,n:t(s.key),d:Math.hypot(s.x-P.x,s.z-P.z),c:hyper?PCOL.hyper:PCOL.shop});
    }
  }else if(PL.k==='dist'){
    /* a district you can navigate to, so the map has regions instead of a field of shops */
    for(i=0;i<DIST.length;i++){
      var d1=DIST[i];
      var cx=Math.max(-420,Math.min(420,(d1.x0+d1.x1)/2));
      var cz=Math.max(-420,Math.min(420,(d1.z0+d1.z1)/2));
      out.push({x:cx,z:cz,n:local(d1.n,d1.e),d:Math.hypot(cx-P.x,cz-P.z),c:'#ffd166'});
    }
  }else if(PL.k==='house'){
    var best=null,bd=1e9;
    for(i=0;i<houses.length;i++){
      if(G.house&&houses[i].id===G.house){best={h:houses[i],d:0};bd=-1;break;}
      var d0=Math.hypot(houses[i].x-P.x,houses[i].z-P.z);
      if(d0<bd){bd=d0;best={h:houses[i],d:d0};}
    }
    if(best)out.push({x:best.h.x,z:best.h.z,n:t('house'),d:best.d,c:PCOL.house});
  }else if(PL.k==='mosque'){
    var bm2=null,bd2=1e9;
    for(i=0;i<mosques.length;i++){
      var dm=Math.hypot(mosques[i].x-P.x,mosques[i].z-P.z);
      if(dm<bd2){bd2=dm;bm2=mosques[i];}
    }
    if(bm2)out.push({x:bm2.x,z:bm2.z,n:t('mosque'),d:bd2,c:PCOL.mosque});
  }else if(PL.k==='job'){
    for(i=0;i<jobs.length;i++)out.push({x:jobs[i].x,z:jobs[i].z,n:t(JOB_INFO[jobs[i].key].name),d:Math.hypot(jobs[i].x-P.x,jobs[i].z-P.z),c:PCOL.job});
  }
  out.sort(function(a,b){return a.d-b.d;});
  return out;
}
function plBuild(){
  var tabs=$('plTabs'), list=$('plList');
  if(!tabs||!list)return;
  var kinds=[['dist','tabDist'],['shop','tabShops'],['hyper','tabHyper'],['house','tabHouses'],['mosque','tabMosque'],['job','tabJobs']];
  if(freeMode)kinds.splice(1,0,['coast','coast']);
  var th='';
  for(var i=0;i<kinds.length;i++)th+='<button class="pltab'+(PL.k===kinds[i][0]?' on':'')+'" data-k="'+kinds[i][0]+'">'+t(kinds[i][1])+'</button>';
  tabs.innerHTML=th;
  var rows=plRows(),lh='';
  for(var j=0;j<rows.length;j++){
    var r=rows[j];
    lh+='<div class="plrow" data-x="'+r.x+'" data-z="'+r.z+'" data-n="'+r.n.replace(/"/g,'')+'"><i style="background:'+r.c+'"></i><b>'+r.n+'</b><span>'+Math.round(r.d)+' '+t('m')+'</span></div>';
  }
  if(!rows.length)lh='<div class="plrow"><b>—</b></div>';
  list.innerHTML=lh;
  var tb=tabs.querySelectorAll('.pltab');
  for(var q=0;q<tb.length;q++)tb[q].addEventListener('click',function(e){e.preventDefault();PL.k=this.getAttribute('data-k');plBuild();});
  var rr=list.querySelectorAll('.plrow');
  for(var w2=0;w2<rr.length;w2++)rr[w2].addEventListener('click',function(e){
    e.preventDefault();
    var x=parseFloat(this.getAttribute('data-x')),z=parseFloat(this.getAttribute('data-z'));
    if(isNaN(x)||isNaN(z))return;
    setWaypoint(x,z,this.getAttribute('data-n'));
    closeMap();
  });
}
function plOpen(){
  var p2=$('bmPlaces'); if(!p2)return;
  p2.classList.remove('hide');
  $('bmHint').classList.add('hide');
  plBuild();
}
function plClose(){
  var p2=$('bmPlaces'); if(!p2)return;
  p2.classList.add('hide');
  $('bmHint').classList.remove('hide');
}
(function wirePlaces(){
  var b2=$('bmPlacesBtn');
  if(b2)b2.addEventListener('click',function(e){
    e.preventDefault();
    var p2=$('bmPlaces');
    if(p2&&!p2.classList.contains('hide'))plClose(); else plOpen();
  });
})();
/* the arrow he follows while driving: bearing to the destination, and the distance left along the
   route. it sits at the top centre, between the two thumbs. */
var NAV={t:0};
function navTick(dt){
  var el=$('navArrow'); if(!el)return;
  var wc=$('wpChip');
  if(!WP||BMO.open||INDOOR){
    if(!el.classList.contains('hide')){el.classList.add('hide');updWpChip();}
    return;
  }
  el.classList.remove('hide');
  if(wc&&!wc.classList.contains('hide'))wc.classList.add('hide');   /* the arrow already says it */
  // Yaw 0 faces +Z. Look at the next turn, not through the buildings.
  var dx=WP.x-P.x, dz=WP.z-P.z, targetX=dx, targetZ=dz;
  if(WP.path)for(var j=1;j<WP.path.length;j++){
    var x=WP.path[j][0]-P.x,z=WP.path[j][1]-P.z;
    if(Math.hypot(x,z)>9){targetX=x;targetZ=z;break;}
  }
  var rel=(P.car?P.ry:cam.yaw+Math.PI)-Math.atan2(targetX,targetZ);
  rel=Math.atan2(Math.sin(rel),Math.cos(rel));
  var svg=el.querySelector('svg');
  if(svg)svg.style.transform='rotate('+(rel*180/Math.PI).toFixed(1)+'deg)';
  var d=Math.round(Math.hypot(dx,dz));
  if(WP.path&&WP.path.length>1)d=Math.round(Math.hypot(P.x-WP.path[1][0],P.z-WP.path[1][1])+WP.d-segLen(WP.path[0],WP.path[1]));
  if($('navTxt').textContent!==WP.name)$('navTxt').textContent=WP.name;
  var distance=Math.max(0,d)+' '+t('m');
  if($('navDist').textContent!==distance)$('navDist').textContent=distance;
}
