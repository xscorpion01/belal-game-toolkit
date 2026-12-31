/* ================= public transport: tuk-tuk, minibus ================= */
var PT=[], PTRIDE=null;
var PT_SPOTS=[[-99,-60],[6,60],[-33,-99],[60,6],[99,-33],[-60,99]];
function ptInit(){
  var kinds=['minibus','tuktuk','minibus','tuktuk','minibus','tuktuk'];
  var BUSCOL=[[0.94,0.95,0.97],[0.22,0.44,0.86],[0.86,0.24,0.22],[0.24,0.66,0.42],[0.98,0.82,0.20]];
  var TUKCOL=[[0.98,0.78,0.12],[0.90,0.28,0.22],[0.20,0.62,0.40]];
  for(var i=0;i<PT_SPOTS.length;i++){
    var k=kinds[i], ax=(i%2)?'x':'z', lane=3.4;
    /* park on a real lane: the fixed coordinate snaps to a road centre line */
    var sx=PT_SPOTS[i][0], sz=PT_SPOTS[i][1];
    if(ax==='x'){ sz=Math.round(sz/SP)*SP+lane; }
    else { sx=Math.round(sx/SP)*SP+lane; }
    var c={x:sx,z:sz,yaw:ax==='x'?Math.PI*0.5:0,v:0,axis:ax,dir:1,
      col:k==='minibus'?BUSCOL[i%BUSCOL.length]:TUKCOL[i%TUKCOL.length],
      variant:k==='minibus'?'van':'taxi',parked:true,kind:'pt',pt:k,
      fare:k==='minibus'?15:8,
      lx:sx,ly:3.0,lz:sz};
    cars.push(c); PT.push(c);
  }
}
function ptName(k){return k==='minibus'?t('minibus'):t('tuktuk');}
function ptDests(){
  var out=[{name:t('downtown'),x:0,z:0}];
  if(mosques.length)out.push({name:t('mosque'),x:mosques[0].x,z:mosques[0].z});
  function firstShop(key){for(var i=0;i<shops.length;i++)if(shops[i].key===key)return shops[i];return null;}
  var sm=firstShop('supermarket'),cl=firstShop('clothes'),cf=firstShop('cafe');
  if(sm)out.push({name:t('supermarket'),x:sm.x,z:sm.z});
  if(cl)out.push({name:t('clothes'),x:cl.x,z:cl.z});
  if(cf)out.push({name:t('cafe'),x:cf.x,z:cf.z});
  return out;
}
function ptFare(c,dist){return (c.pt==='minibus'?10:5)+Math.round(dist*0.06);}
function openTransport(c){
  var ds=ptDests();
  var h='<div class="ovh"><h2>'+ptName(c.pt)+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('pickDest')+'</div>';
  for(var i=0;i<ds.length;i++){
    var d=Math.round(Math.hypot(ds[i].x-c.x,ds[i].z-c.z));
    h+='<button class="big blue ptgo" data-i="'+i+'">'+ds[i].name+' · '+d+t('m')+' · $'+ptFare(c,d)+'</button>';
  }
  h+='<button class="big gray" onclick="GTA.close()">'+t('cancel')+'</button>';
  openOverlay(h);
  var bs=document.querySelectorAll('#ovCard .ptgo');
  for(var k=0;k<bs.length;k++)bs[k].onclick=function(){
    var i=+this.getAttribute('data-i'), d=ds[i];
    var fare=ptFare(c,Math.round(Math.hypot(d.x-c.x,d.z-c.z)));
    if(G.money<fare){toast(t('noMoney'));return;}
    G.money-=fare;updMoney();save();
    closeOverlay();
    PTRIDE={c:c,x:d.x,z:d.z,name:d.name};
    toast(ptName(c.pt)+' · $'+fare+' · '+d.name);
    setTask(t('ridingTo')+' '+d.name);
  };
}
/* a public-transport vehicle is 2.2 m wide and about 5 m long. it used to move with no test at
   all, so a microbus drove through cars and, once he got out, straight through a mosque wall.
   this is the one test both of its movement paths use. */
function ptClear(c,nx,nz){
  if(typeof blocked==='function'&&blocked(nx,nz,1.7))return false;
  /* the booked سوبر car is the one vehicle that does not queue behind traffic: it started 22 m
     away and took 25 s to reach him, crawling behind a stopped lane. it still refuses buildings
     and kerbs, so it drives the streets and never through them; it just weaves past the other
     cars instead of waiting for them. */
  if(c.kind!=='super'){
    for(var i=0;i<cars.length;i++){
      var o=cars[i];
      if(o===c||o.dead)continue;
      var dx=o.x-nx, dz=o.z-nz;
      if(dx*dx+dz*dz<10.5)return false;     /* 3.2 m: close enough to touch */
    }
  }
  return true;
}
function updatePT(dt){
  for(var i=0;i<PT.length;i++){
    var c=PT[i];
    if(PTRIDE&&PTRIDE.c===c)continue;
    var dp=Math.hypot(c.x-P.x,c.z-P.z);
    if(dp<11){c.v=Math.max(0,c.v-16*dt);}
    else if(c.v<7){c.v=Math.min(7,c.v+5*dt);}
    if(!c.axis){c.axis=(i%2)?'x':'z';c.dir=c.dir||1;}
    if(c.v>0.05){
      var step=c.dir*c.v*dt, nx2=c.x, nz2=c.z;
      if(c.axis==='x'){nx2=c.x+step;c.yaw=c.dir>0?Math.PI*0.5:-Math.PI*0.5;}
      else{nz2=c.z+step;c.yaw=c.dir>0?0:Math.PI;}
      if(nx2>SPAN*0.8||nx2<-SPAN*0.8||nz2>SPAN*0.8||nz2<-SPAN*0.8){
        c.dir*=-1;c.v=0;c.parked=true;
      }else if(!ptClear(c,nx2,nz2)){
        /* something is in the way: stop and turn round rather than drive through it */
        c.v=0;c.dir*=-1;c.parked=true;
      }else{c.x=nx2;c.z=nz2;}
    }
    c.parked=(c.v<0.5);
    c.lx=c.x;c.ly=3.0;c.lz=c.z;
  }
}
function updateTransport(dt){
  /* the booked car is not driven to him any more. it appears at the kerb when the countdown on
     the phone runs out, stopped, and he gets in with E the way he gets into any other car. the
     moment he is in it the ride to the destination starts, which is the leg that always worked. */
  if(typeof superTick==='function')superTick(dt);
  if(typeof SUPER!=='undefined'&&SUPER&&SUPER.phase==='here'&&P.car===SUPER.car){
    SUPER.phase='ride';
    PTRIDE={c:SUPER.car,x:SUPER.dest.x,z:SUPER.dest.z,name:SUPER.dest.name,path:null,pi:1};
    if(typeof toast==='function')toast(t('ridingTo')+' '+SUPER.dest.name);
    if(typeof setTask==='function')setTask(t('ridingTo')+' '+SUPER.dest.name);
  }
  if(!PTRIDE)return;
  var c=PTRIDE.c;
  var dx=PTRIDE.x-c.x, dz=PTRIDE.z-c.z;
  var dist=Math.hypot(dx,dz);
  if(dist<4.0){
    PTRIDE=null;setTask('');toast(t('arrived2'));
    if(typeof SUPER!=='undefined'&&SUPER&&SUPER.car===c){
      toast(t('superArrived'));
      SUPER=null;
      /* the scene is not a button and not a menu entry: it is what the app does to him after the
         second completed ride. the first ride is an ordinary ride and stays one. */
      if(typeof SUPER_RIDES!=='undefined'){
        SUPER_RIDES++;
        /* the count of completed rides lives in the save, so his second ride is his second ride
           even across sessions, and the story ride arrives once and only once. */
        if(typeof G!=='undefined'&&G.story&&G.story.sc==='A1M1'&&!STORY_FIRED){
          G.story.rides=(G.story.rides||0)+1;
          if(typeof save==='function')save();
          if(G.story.rides>=2){
            STORY_FIRED=true;
            setTimeout(function(){if(typeof storyPlay==='function')storyPlay();},1500);
          }
        }
      }
    }
    /* he was sitting in the car for this leg, so the ride ends by putting him out beside it */
    if(P.car===c)P.car=null;
    P.x=c.x+1.6;P.z=c.z;P.y=groundY(P.x,P.z);
    P.ry=c.yaw;cam.yaw=c.yaw+Math.PI;cam.init=false;
    return;
  }
  var sp=Math.min(14,7+dist*0.05);
  /* drive the streets, not through the buildings */
  if(!PTRIDE.path){PTRIDE.path=buildRoute(c.x,c.z,PTRIDE.x,PTRIDE.z);PTRIDE.pi=1;}
  while(PTRIDE.pi<PTRIDE.path.length-1&&Math.hypot(PTRIDE.path[PTRIDE.pi][0]-c.x,PTRIDE.path[PTRIDE.pi][1]-c.z)<4.0)PTRIDE.pi++;
  var wp=PTRIDE.path[Math.min(PTRIDE.pi,PTRIDE.path.length-1)];
  var vx=wp[0]-c.x, vz=wp[1]-c.z, vd=Math.hypot(vx,vz)||1;
  if(vd<0.4){vx=dx;vz=dz;vd=Math.hypot(vx,vz)||1;}
  /* the same test while he is riding: it drives the streets, never through them */
  var sx2=vx/vd*sp*dt, sz2=vz/vd*sp*dt;
  if(typeof SUPER!=='undefined'&&SUPER&&SUPER.car===c){
    /* he is in the car and this is a ride, not a drive: the same tight radius the booked car
       has always used, so it cannot enter a building but it always gets him there */
    /* THE CAR MOVED, NOT "A BRANCH PASSED". the first recovery only ran when every axis was
       blocked, and the third branch always passes when the blocked axis has no component: the car
       sat still for ever with stuck reading zero, because sliding zero metres down z counted as
       progress. progress is now measured, not assumed. */
    var ox=c.x, oz=c.z;
    if(!blocked(c.x+sx2,c.z+sz2,0.9)){c.x+=sx2;c.z+=sz2;c.v=sp;}
    else if(!blocked(c.x+sx2,c.z,0.9)){c.x+=sx2;c.v=sp*0.6;}
    else if(!blocked(c.x,c.z+sz2,0.9)){c.z+=sz2;c.v=sp*0.6;}
    else{c.v=0;}
    var moved=Math.hypot(c.x-ox,c.z-oz);
    if(moved<Math.max(0.004,sp*dt*0.10)){
      PTRIDE.stuck=(PTRIDE.stuck||0)+dt;
      /* a fresh route is cheap and it is the first thing to try: the waypoint it was aiming at
         may be behind the thing it is now against */
      if(PTRIDE.stuck>0.5)PTRIDE.path=null;
      /* then one step sideways off the corner it clipped, which is what a corner needs */
      if(PTRIDE.stuck>=1.2&&!PTRIDE.tried){
        /* steer round it, at growing widths: a clipped corner needs half a metre, a skip across
           the lane needs three, and the first offset that is clear both where it lands and two
           metres further on is the one that actually gets past. */
        var pl=Math.hypot(vx,vz)||1, qx=-vz/pl, qz=vx/pl;
        var OFFS=[1.4,2.6,3.8,5.0];
        for(var oi=0;oi<OFFS.length&&!PTRIDE.tried;oi++){
          for(var sg2=-1;sg2<=1;sg2+=2){
            var dxo=qx*OFFS[oi]*sg2, dzo=qz*OFFS[oi]*sg2;
            if(blocked(c.x+dxo,c.z+dzo,0.9))continue;
            if(blocked(c.x+dxo+vx/vd*2.0,c.z+dzo+vz/vd*2.0,0.9))continue;
            c.x+=dxo;c.z+=dzo;PTRIDE.tried=1;break;
          }
        }
        PTRIDE.path=null;
      }
      /* and then it stops pretending. four seconds is long enough for a route and a sidestep and
         short enough that he is not left sitting in a car that is going nowhere. no teleporting
         the car to a grid line: that only drove it backwards into the same corner again. */
      if(PTRIDE.stuck>=4.0){
        var nc=PTRIDE.c;
        PTRIDE=null;
        if(typeof SUPER!=='undefined'&&SUPER&&SUPER.car===nc)SUPER=null;
        if(typeof P!=='undefined'&&P.car===nc)P.car=null;
        var bx=nc.x, bz=nc.z;
        if(!blocked(nc.x+1.6,nc.z,0.5))bx=nc.x+1.6;
        else if(!blocked(nc.x-1.6,nc.z,0.5))bx=nc.x-1.6;
        else if(!blocked(nc.x,nc.z+1.6,0.5))bz=nc.z+1.6;
        P.x=bx;P.z=bz;P.y=groundY(P.x,P.z);P.sp=0;cam.init=false;
        if(typeof setTask==='function')setTask('');
        if(typeof toast==='function')toast(t('superStuck'));
        if(typeof save==='function')save();
        return;
      }
    } else {PTRIDE.stuck=0;PTRIDE.tried=0;}
  }
  else if(ptClear(c,c.x+sx2,c.z+sz2)){c.x+=sx2;c.z+=sz2;c.v=sp;}
  else if(ptClear(c,c.x+sx2,c.z)){c.x+=sx2;c.v=sp*0.6;}
  else if(ptClear(c,c.x,c.z+sz2)){c.z+=sz2;c.v=sp*0.6;}
  else{c.v=0;}
  /* the body's forward is (sin yaw, cos yaw) in this engine, so the yaw that faces the way it
     is actually moving is atan2(vx,vz). it was atan2(-vz,vx), which is the maths angle from the
     x axis with y flipped: exactly 90 degrees off, and mirrored, so every vehicle he rode -
     tuk-tuk, microbus, anything on a route - travelled sideways with its nose down the street
     across his direction of travel. */
  c.yaw=Math.atan2(vx,vz);
  /* on the way to pick him up the car moves and he does not: he is standing on the pavement
     waiting, and dragging him along behind the car would be the whole ride happening without him */
  if(typeof SUPER!=='undefined'&&SUPER&&SUPER.car===c&&SUPER.phase==='come'){return;}
  P.x=c.x; P.z=c.z; P.y=groundY(c.x,c.z); P.sp=0;
}
