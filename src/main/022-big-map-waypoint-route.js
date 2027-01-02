/* ============================ big map + waypoint route ============================ */
STR.ar.map='الخريطة';STR.ar.goHere='روح هنا';STR.ar.pointOnMap='نقطة على الخريطة';STR.ar.routeSet='المسار اشتغل';STR.ar.clearRoute='إلغاء المسار';STR.ar.youHere='أنت هنا';STR.ar.route='المسار';STR.en.map='Map';STR.en.goHere='Go here';STR.en.pointOnMap='Point on the map';STR.en.routeSet='Route set';STR.en.clearRoute='Clear route';STR.en.youHere='You are here';STR.en.route='Route';
var WP=null, BMO={open:false,sel:null}, wpT=0;
function roadSnap(v){
  var k=Math.round(v/SP);
  if(k>HALF)k=HALF; if(k<-HALF)k=-HALF;
  return k*SP;
}
function segLen(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1]);}
function pathLen(p){var d=0;for(var i=1;i<p.length;i++)d+=segLen(p[i-1],p[i]);return d;}
/* route on the street grid: leg to the nearest road, along the roads, then to the target */
// Project both ends onto their nearest street. Route between intersections
// so a passenger across two blocks no longer sends the player through a shop.
function buildRoute(sx,sz,tx,tz){
  function project(x,z){
    var a=roadSnap(x),b=roadSnap(z);
    if(freeMode&&x>(SPAN+BelalCoast.center)*.5)a=BelalCoast.center;
    return Math.abs(x-a)<Math.abs(z-b)?{v:true,x:a,z:z}:{v:false,x:x,z:b};
  }
  var s=project(sx,sz),t=project(tx,tz),points=[[sx,sz],[s.x,s.z]];
  if(Math.hypot(sx-tx,sz-tz)<10||Math.abs(sx-tx)+Math.abs(sz-tz)<12)return [[sx,sz],[tx,tz]];
  if(s.v!==t.v){
    points.push(s.v?[s.x,t.z]:[t.x,s.z]);
  }else if(s.v?s.x!==t.x:s.z!==t.z){
    var best=Infinity,turn=0;
    for(var j=-HALF;j<=HALF;j++){
      var line=j*SP;
      var d=Math.abs(line-(s.v?s.z:s.x))+Math.abs(line-(s.v?t.z:t.x));
      if(d<best){best=d;turn=line;}
    }
    if(s.v)points.push([s.x,turn],[t.x,turn]);
    else points.push([turn,s.z],[turn,t.z]);
  }
  points.push([t.x,t.z],[tx,tz]);
  var out=[points[0]];
  for(var i=1;i<points.length;i++)if(segLen(out[out.length-1],points[i])>.1)out.push(points[i]);
  return out;
}

function reRoute(force){
  if(!WP)return;
  if(!force&&Math.hypot(P.x-WP.sx,P.z-WP.sz)<2)return;
  WP.path=buildRoute(P.x,P.z,WP.x,WP.z);
  WP.sx=P.x;WP.sz=P.z;
  WP.d=pathLen(WP.path);
}
function setWaypoint(x,z,name,silent){
  WP={x:x,z:z,name:name||t('pointOnMap'),path:null,d:0,sx:1e9,sz:1e9};
  reRoute(true);updWpChip();
  if(!silent)toast(t('routeSet'));
}
function clearWaypoint(silent){
  WP=null;updWpChip();
  if(!silent)toast(t('routeClear'));
}
function updWpChip(){
  var c=$('wpChip');if(!c)return;
  if(!WP){c.classList.add('hide');if(typeof syncTaskVis==='function')syncTaskVis();return;}
  c.classList.toggle('hide',!BMO.open&&!INDOOR);
  if(typeof syncTaskVis==='function')syncTaskVis();
  $('wpTxt').textContent=WP.name+' · '+Math.round(WP.d||0)+' '+t('m');
}
/* ---- purple route on the ground: ribbon + chevrons + destination pin ---- */
function qpPinGlow(x,z,rad){
  if(typeof PARTB==='undefined'||typeof PARTN==='undefined')return;
  if(PARTN+54>PARTB.length)return;
  var gy=(typeof groundY==='function')?groundY(x,z):0;
  var Q=[[-1,-1,0,1],[1,-1,1,1],[1,1,1,0],[-1,-1,0,1],[1,1,1,0],[-1,1,0,0]];
  var o=PARTN;
  for(var i=0;i<6;i++){
    var q=Q[i];
    PARTB[o++]=x+rad*q[0]; PARTB[o++]=gy+0.045; PARTB[o++]=z+rad*q[1];
    PARTB[o++]=q[2]; PARTB[o++]=q[3];
    PARTB[o++]=0.62; PARTB[o++]=0.34; PARTB[o++]=0.90; PARTB[o++]=0.55;
  }
  PARTN=o;
}
function drawRoute(){
  if(typeof STORY!=='undefined'&&STORY.on)return;   /* no driving in a cutscene, and the line paints over people */
  if(!WP||!WP.path||WP.path.length<2||INDOOR)return;
  var path=WP.path, y=.133;
  /* the ribbon was the loudest thing on a pale street: a step down in brightness and saturation,
     same shape, same pulse, so it reads as the way to go rather than as the subject of the shot.
     the destination pin keeps its own colour, because the pin is the point. */
  var pc=[0.60,0.33,0.86], ac=[0.86,0.72,1.00];
  for(var i=1;i<path.length;i++){
    var ax=path[i-1][0],az=path[i-1][1],bxx=path[i][0],bzz=path[i][1];
    var dx=bxx-ax,dz=bzz-az,L=Math.hypot(dx,dz);
    if(L<0.6)continue;
    if(Math.min(ax,bxx)>P.x+155||Math.max(ax,bxx)<P.x-155||Math.min(az,bzz)>P.z+155||Math.max(az,bzz)<P.z-155)continue;
    y=coastStreet((ax+bxx)*.5,(az+bzz)*.5)?.23:.133;
    var ux=dx/L,uz=dz/L,ry=Math.atan2(ux,uz);
    DYN.box((ax+bxx)/2,y,(az+bzz)/2,1.55,0.02,L,ry,pc[0],pc[1],pc[2],0.30);
    var n=Math.max(1,Math.round(L/8));
    for(var k=1;k<=n;k++){
      var f=k/(n+1),cx=ax+dx*f,cz=az+dz*f;
      if(Math.abs(cx-P.x)>115||Math.abs(cz-P.z)>115)continue;
      y=coastStreet(cx,cz)?.23:.133;
      var px=-uz,pz=ux;
      for(var s=-1;s<=1;s+=2){
        DYN.box(cx+px*0.52*s-ux*0.30,y+0.004,cz+pz*0.52*s-uz*0.30,0.34,0.02,1.15,ry-s*0.85,ac[0],ac[1],ac[2],0.45);
      }
    }
  }
  /* destination pin: pole + flag + glow disc */
  var tx=WP.x,tz=WP.z;
  y=groundY(tx,tz)+.1;
  DYN.box(tx,y+1.30,tz,0.16,2.60,0.16,0,1.05,0.80,1.25,0.5);
  DYN.box(tx+0.55,y+2.20,tz,1.15,0.72,0.90,0,1.00,0.42,1.15,0.55);
  /* the base was two flat squares: a hard-edged pink mat on the grass, the same shape we took out
     from under every character. the glow is a ground quad through the particle program now, which
     carries the radial puff texture and a per-vertex alpha, so it fades at the rim. the pole and
     the flag are what the player finds it by; this only warms the ground under them. */
  qpPinGlow(tx,tz,1.75);
}
/* ---- big map screen ---- */
var bmCv=$('bmCanvas'), bmCtx=bmCv?bmCv.getContext('2d'):null;
var BMM={sc:1,ox:0,oy:0,w:1,h:1};
function bmLayout(){
  if(!bmCv)return;
  var dpr=Math.min(window.devicePixelRatio||1,2);
  var w=window.innerWidth,h=window.innerHeight;
  bmCv.width=Math.round(w*dpr);bmCv.height=Math.round(h*dpr);
  bmCv.style.width=w+'px';bmCv.style.height=h+'px';
  var pad=18, ext=2*SPAN+RW*2;
  BMM.sc=Math.min((w-pad*2)/(ext+(freeMode?88:0)),(h-pad*2-64)/ext);
  BMM.ox=w/2-(freeMode?30*BMM.sc:0);BMM.oy=h/2+5;BMM.w=w;BMM.h=h;
  bmCtx.setTransform(dpr,0,0,dpr,0,0);
}
function bX(x){return BMM.ox+x*BMM.sc;}
function bZ(z){return BMM.oy+z*BMM.sc;}
function bmDraw(){
  if(!bmCtx||!BMO.open)return;
  var c=bmCtx,w=BMM.w,h=BMM.h,s=BMM.sc;
  /* clearRect obeys the current transform, so a transform left behind by an earlier draw meant
     the clear only covered part of the canvas and the previous frame stayed on it: the home name
     came out drawn twice, one copy a few pixels off the other, and no amount of redrawing shifted
     it. the transform is reset before the clear, so the whole canvas is cleared every time. */
  c.setTransform(1,0,0,1,0,0);
  c.clearRect(0,0,w,h);
  c.fillStyle='#0b1120';c.fillRect(0,0,w,h);
  /* ground */
  c.fillStyle='#16203a';
  c.fillRect(bX(-SPAN-RW),bZ(-SPAN-RW),(2*SPAN+2*RW)*s,(2*SPAN+2*RW)*s);
  if(freeMode){
    c.fillStyle='#18363b';
    c.fillRect(bX(SPAN+RW),bZ(-SPAN-RW),57*s,(2*SPAN+2*RW)*s);
    c.fillStyle='#146384';
    c.fillRect(bX(466),bZ(-SPAN-RW),29*s,(2*SPAN+2*RW)*s);
  }
  /* blocks */
  c.fillStyle='#22304e';
  for(var i=0;i<GRID-1;i++)for(var j=0;j<GRID-1;j++){
    var cx=(i-HALF+0.5)*SP, cz=(j-HALF+0.5)*SP, bw=(SP-RW)*s;
    c.fillRect(bX(cx)-bw/2,bZ(cz)-bw/2,bw,bw);
  }
  /* roads */
  c.strokeStyle='#33456b';c.lineWidth=Math.max(2,RW*s);
  c.beginPath();
  for(var g=0;g<GRID;g++){
    var p=(g-HALF)*SP;
    c.moveTo(bX(-SPAN-RW),bZ(p));c.lineTo(bX(freeMode?BelalCoast.center:SPAN+RW),bZ(p));
    c.moveTo(bX(p),bZ(-SPAN-RW));c.lineTo(bX(p),bZ(SPAN+RW));
  }
  c.stroke();
  if(freeMode){
    c.strokeStyle='#45cfc0';c.beginPath();
    c.moveTo(bX(BelalCoast.center),bZ(-SPAN));c.lineTo(bX(BelalCoast.center),bZ(SPAN));c.stroke();
    c.fillStyle='#ffd599';
    for(var coastZ of [-229,265]){
      c.beginPath();c.arc(bX(BelalCoast.center),bZ(coastZ),4,0,Math.PI*2);c.fill();
    }
  }
  /* route (confirmed, or a preview of the tapped point) */
  var prev=null;
  if(BMO.sel&&!WP)prev=buildRoute(P.x,P.z,BMO.sel.x,BMO.sel.z);
  if(prev&&prev.length>1){
    c.save();c.setLineDash([9,7]);c.strokeStyle='#c084fc';c.lineWidth=5;c.lineJoin='round';c.lineCap='round';
    c.beginPath();c.moveTo(bX(prev[0][0]),bZ(prev[0][1]));
    for(var pq=1;pq<prev.length;pq++)c.lineTo(bX(prev[pq][0]),bZ(prev[pq][1]));
    c.stroke();c.restore();
    c.save();c.translate(bX(BMO.sel.x),bZ(BMO.sel.z));
    c.fillStyle='#c084fc';c.strokeStyle='#fff';c.lineWidth=2;
    c.beginPath();c.arc(0,-4,9,0,6.3);c.fill();c.stroke();c.restore();
  }
  if(WP&&WP.path&&WP.path.length>1){
    c.save();
    c.strokeStyle='#b982ff';c.lineWidth=Math.max(3.5,7*Math.min(1.4,s*1.1));
    c.lineJoin='round';c.lineCap='round';
    c.shadowColor='#a855f7';c.shadowBlur=14;
    c.beginPath();c.moveTo(bX(WP.path[0][0]),bZ(WP.path[0][1]));
    for(var q=1;q<WP.path.length;q++)c.lineTo(bX(WP.path[q][0]),bZ(WP.path[q][1]));
    c.stroke();c.restore();
  }
  /* POIs */
  var dotScale=clamp(s*1.22,.38,1);
  function dot(x,z,col,r){
    c.fillStyle=col;c.beginPath();c.arc(bX(x),bZ(z),r*dotScale,0,6.3);c.fill();
  }
  /* ---- marks ------------------------------------------------------------------------------
     every place used to be the same round dot, so the map read as confetti: a house you cannot
     enter, a mosque and a shop all weighed the same. the things he navigates by are drawn as
     shapes now - a bag, a dome, a case - and the houses, which are the most numerous and the
     least interesting, drop back to a small neutral tick so the shapes stand out. */
  function glyph(kind,col,r){
    c.lineWidth=Math.max(1.1,r*0.26);c.strokeStyle='rgba(9,14,26,.85)';c.fillStyle=col;
    c.beginPath();
    if(kind==='shop'){
      c.rect(-r*0.72,-r*0.30,r*1.44,r*1.30);c.fill();c.stroke();
      c.beginPath();c.arc(0,-r*0.30,r*0.46,Math.PI,0);c.stroke();
    }else if(kind==='mosque'){
      c.arc(0,-r*0.12,r*0.70,Math.PI,0);c.closePath();c.fill();c.stroke();
      c.beginPath();c.rect(-r*0.86,r*0.18,r*1.72,r*0.72);c.fill();c.stroke();
    }else if(kind==='job'){
      c.rect(-r*0.82,-r*0.26,r*1.64,r*1.14);c.fill();c.stroke();
      c.beginPath();c.rect(-r*0.30,-r*0.62,r*0.60,r*0.36);c.stroke();
    }else if(kind==='home'){
      c.moveTo(0,-r*0.98);c.lineTo(r*0.88,-r*0.10);c.lineTo(r*0.56,-r*0.10);
      c.lineTo(r*0.56,r*0.86);c.lineTo(-r*0.56,r*0.86);c.lineTo(-r*0.56,-r*0.10);
      c.lineTo(-r*0.88,-r*0.10);c.closePath();c.fill();c.stroke();
    }else{
      c.arc(0,0,r*0.58,0,6.3);c.fill();c.stroke();
    }
  }
  function mark(kind,x,z,col){
    var mr=Math.max(5.0,7.4*dotScale);
    c.save();c.translate(bX(x),bZ(z));glyph(kind,col,mr);c.restore();
  }
  for(var sh=0;sh<shops.length;sh++)mark('shop',shops[sh].x,shops[sh].z,shopCol(shops[sh].key));
  /* houses: a small neutral tick, not a landmark */
  for(var hh=0;hh<houses.length;hh++)dot(houses[hh].x,houses[hh].z,G.house===houses[hh].id?'#7fd4ff':'rgba(150,178,196,.42)',Math.max(2.4,3.0*dotScale));
  /* what he owns gets a light blue mark with its name on it, pinned to the place he bought. it is
     read from the save every time the map is drawn, so it is there in every session, not only the
     one he bought it in. */
  function ownedMark(x,z){
    c.save();c.translate(bX(x),bZ(z));glyph('home','#7fd4ff',Math.max(6.5,9.4*dotScale));c.restore();
    c.save();c.strokeStyle='rgba(232,247,255,.95)';c.lineWidth=2.4;
    c.beginPath();c.arc(bX(x),bZ(z),Math.max(7,12*dotScale),0,6.3);c.stroke();c.restore();
    c.save();c.font='700 13px sans-serif';c.textAlign='center';
    c.textBaseline='middle';c.lineJoin='round';
    /* a pill instead of an outlined word: the five-pixel stroke round a 13px connected Arabic
       word was drawing a second, offset copy of it - the name read as two words on top of each
       other. a filled pill with plain white text has nothing to double. */
    var tx=bX(x), ty=bZ(z)-Math.max(15,26*dotScale);
    var nm=t('home'), tw=c.measureText(nm).width;
    c.fillStyle='rgba(9,14,26,.82)';
    c.beginPath();
    var pw=tw*0.5+8, ph=10;
    c.moveTo(tx-pw+3,ty-ph);c.lineTo(tx+pw-3,ty-ph);c.quadraticCurveTo(tx+pw,ty-ph,tx+pw,ty-ph+3);
    c.lineTo(tx+pw,ty+ph-3);c.quadraticCurveTo(tx+pw,ty+ph,tx+pw-3,ty+ph);
    c.lineTo(tx-pw+3,ty+ph);c.quadraticCurveTo(tx-pw,ty+ph,tx-pw,ty+ph-3);
    c.lineTo(tx-pw,ty-ph+3);c.quadraticCurveTo(tx-pw,ty-ph,tx-pw+3,ty-ph);
    c.closePath();c.fill();
    c.fillStyle='#eaf4ff';c.fillText(nm,tx,ty);c.restore();
  }
  for(var hh2=0;hh2<houses.length;hh2++)if(G.house&&G.house===houses[hh2].id)ownedMark(houses[hh2].x,houses[hh2].z);
  if(typeof apartments!=='undefined')for(var ap2=0;ap2<apartments.length;ap2++){
    var A2=apartments[ap2];
    if(G.apts&&G.apts[A2.id])ownedMark(A2.x,A2.z);
  }
  /* the family flat is home from the first minute, whether or not he has bought anything */
  if(typeof apartments!=='undefined'&&apartments[0])ownedMark(apartments[0].x,apartments[0].z);
  for(var mq=0;mq<mosques.length;mq++)mark('mosque',mosques[mq].x,mosques[mq].z,PCOL.mosque);
  for(var jb=0;jb<jobs.length;jb++)mark('job',jobs[jb].x,jobs[jb].z,PCOL.job);
  if(G.job)mark('job',G.job.x,G.job.z,G.job.key==='taxi'?'#ffd633':'#5aff8d');
  /* waypoint pin */
  if(WP){
    c.save();c.translate(bX(WP.x),bZ(WP.z));
    c.fillStyle='#c084fc';c.strokeStyle='#ffffff';c.lineWidth=2;
    c.beginPath();c.arc(0,-4,10,0,6.3);c.fill();c.stroke();
    c.beginPath();c.moveTo(-6,2);c.lineTo(6,2);c.lineTo(0,14);c.closePath();c.fill();
    c.restore();
  }
  /* the destination's name, as a shaped DOM pill over its pin */
  var bd=$('bmDest');
  if(bd){
    if(WP&&WP.name){bd.classList.remove('hide');bd.textContent=WP.name;
      bd.style.left=bX(WP.x).toFixed(1)+'px';bd.style.top=bZ(WP.z).toFixed(1)+'px';}
    else bd.classList.add('hide');
  }
  /* player arrow */
  var px=bX(P.x),pz=bZ(P.z);
  c.save();c.translate(px,pz);c.rotate(-P.ry+Math.PI);
  c.fillStyle='#ffffff';c.strokeStyle='#0b1120';c.lineWidth=1.5;
  c.beginPath();c.moveTo(0,-11);c.lineTo(8,9);c.lineTo(0,4);c.lineTo(-8,9);c.closePath();c.fill();c.stroke();
  c.restore();
  /* legend, only where there is room beside the map */
  var mapW=(2*(SPAN+RW)+(freeMode?88:0))*s;
  if(w-mapW>240){
    var lx=(w-mapW)/2>120?24:w-mapW-190, ly=h*0.5-70;
    var items=[[PCOL.shop,t('shop'),'shop'],[PCOL.hyper,t('tabHyper'),'shop'],[PCOL.house,t('house'),'tick'],
               [PCOL.mosque,t('mosque'),'mosque'],[PCOL.job,t('job'),'job'],[PCOL.route,t('route'),'route'],
               [PCOL.you,t('youHere'),'you']];
    c.textAlign='left';c.font='13px system-ui,sans-serif';
    for(var li=0;li<items.length;li++){
      var iy=ly+li*30, lk=items[li][2];
      c.save();c.translate(lx+9,iy);
      if(lk==='tick'){c.fillStyle='rgba(150,178,196,.55)';c.beginPath();c.arc(0,0,3.4,0,6.3);c.fill();}
      else if(lk==='route'){c.strokeStyle=items[li][0];c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(-7,0);c.lineTo(7,0);c.stroke();}
      else if(lk==='you'){c.fillStyle='#fff';c.strokeStyle='#0b1120';c.lineWidth=1.4;c.beginPath();
        c.moveTo(0,-8);c.lineTo(6,7);c.lineTo(0,3);c.lineTo(-6,7);c.closePath();c.fill();c.stroke();}
      else glyph(lk,items[li][0],7.4);
      c.restore();
      c.fillStyle='rgba(255,255,255,.82)';c.fillText(items[li][1],lx+26,iy+5);
    }
  }
  /* 100 m scale bar */
  c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=2;
  var sbx0=18,sby0=h-16,sbl=100*s;
  c.beginPath();c.moveTo(sbx0,sby0);c.lineTo(sbx0+sbl,sby0);
  c.moveTo(sbx0,sby0-5);c.lineTo(sbx0,sby0+5);
  c.moveTo(sbx0+sbl,sby0-5);c.lineTo(sbx0+sbl,sby0+5);c.stroke();
  c.fillStyle='rgba(255,255,255,.55)';c.font='11px system-ui,sans-serif';c.textAlign='left';
  c.fillText('100 '+t('m'),sbx0+sbl+8,sby0+4);
}
function openMap(){
  if(sprint)return;
  if(!bmCv)return;
  releaseControls();
  BMO.open=true;
  $('bm').classList.remove('hide');
  bmLayout();reRoute(true);bmDraw();
  $('bmHint').textContent=t('tapPlace');
  $('bmTitle').textContent=t('map');
  $('bmClear').textContent=local('إلغاء المسار','Clear route');
  $('bmPlacesBtn').textContent=t('places');
  $('bmClose').textContent=t('close');
  $('bmGo').textContent=t('goHere');
  $('bmCancel').textContent=t('cancel');
  if(WP)$('bmClear').classList.remove('hide');else $('bmClear').classList.add('hide');
}
function closeMap(){
  BMO.open=false;BMO.sel=null;
  if(typeof plClose==='function')plClose();
  $('bm').classList.add('hide');
  $('bmCard').classList.add('hide');
}
function bmPick(cx,cy){
  var r=bmCv.getBoundingClientRect();
  var x=(cx-r.left-BMM.ox)/BMM.sc, z=(cy-r.top-BMM.oy)/BMM.sc;
  if(x< -SPAN-RW||x>(freeMode?488:SPAN+RW)||Math.abs(z)>SPAN+RW)return;
  /* snap to a nearby place if the tap landed on one */
  var best=null,bd=18;
  if(freeMode&&x>SPAN+RW)best={x:BelalCoast.center,z:clamp(z,-SPAN,SPAN),name:t('coast')};
  function tryP(px2,pz2,nm){var d=Math.hypot(px2-x,pz2-z);if(d<bd){bd=d;best={x:px2,z:pz2,name:nm};}}
  for(var i=0;i<shops.length;i++)tryP(shops[i].x,shops[i].z,t(shops[i].key));
  for(var j=0;j<houses.length;j++)tryP(houses[j].x,houses[j].z,t('house')+' #'+houses[j].id);
  for(var m=0;m<mosques.length;m++)tryP(mosques[m].x,mosques[m].z,t('mosque'));
  for(var k=0;k<jobs.length;k++)tryP(jobs[k].x,jobs[k].z,t(jobs[k].key));
  if(!best)best={x:x,z:z,name:t('pointOnMap')};
  BMO.sel=best;
  var d0=Math.round(pathLen(buildRoute(P.x,P.z,best.x,best.z)));
  $('bmName').textContent=best.name;
  $('bmDist').textContent=t('route')+': '+d0+' '+t('m');
  $('bmCard').classList.remove('hide');
  bmDraw();
}
(function wireMap(){
  var mw=$('mapWrap'), mb=$('mapBtn');
  var last=0;
  function tap(e){
    var now=Date.now();
    if(now-last<450)return;
    last=now;
    if(e&&e.preventDefault)e.preventDefault();
    openMap();
  }
  if(mw){
    mw.style.pointerEvents='auto';
    mw.addEventListener('touchend',tap,{passive:false});
    mw.addEventListener('click',tap);
  }
  if(mb){
    mb.addEventListener('touchend',tap,{passive:false});
    mb.addEventListener('click',tap);
  }
  if(bmCv){
    bmCv.addEventListener('pointerdown',function(e){
      e.preventDefault();
      bmPick(e.clientX,e.clientY);
    });
  }
  if($('bmClose'))$('bmClose').addEventListener('click',function(e){e.preventDefault();closeMap();});
  if($('bmGo'))$('bmGo').addEventListener('click',function(e){
    e.preventDefault();
    if(!BMO.sel)return;
    setWaypoint(BMO.sel.x,BMO.sel.z,BMO.sel.name);
    closeMap();
  });
  if($('bmCancel'))$('bmCancel').addEventListener('click',function(e){
    e.preventDefault();BMO.sel=null;$('bmCard').classList.add('hide');bmDraw();
  });
  if($('bmClear'))$('bmClear').addEventListener('click',function(e){
    e.preventDefault();clearWaypoint();$('bmClear').classList.add('hide');bmDraw();
  });
  if($('wpX'))$('wpX').addEventListener('click',function(e){e.preventDefault();clearWaypoint();});
  window.addEventListener('resize',function(){if(BMO.open){bmLayout();bmDraw();}});
})();

