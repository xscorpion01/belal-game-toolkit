/* ============================ buffers & state ============================ */
var staticBuf=gl.createBuffer(), dynBuf=gl.createBuffer(), shadBuf=gl.createBuffer(), skyBuf=gl.createBuffer(), partBuf=gl.createBuffer();
var DYN=new Buf(900*36*STRIDE);
/* the driver rides in his own buffer: the car is a mesh and paints over anything drawn earlier,
   so he is drawn after the mesh pass with the depth test off, which reads as a man behind
   tinted glass instead of a man the car swallows. */
var DRVB=new Buf(60*36*STRIDE);
var DRVF=new Buf(9*40);   /* the driver's face quads, drawn with the face texture over his head */
var SHAD=new Buf(60*36*STRIDE);

var P={x:0,z:0,y:0,ry:0,anim:0,sp:0,car:null,run:false,baseY:0,jy:0,vy:0,air:false};
var cars=[], peds=[];
/* Only the people and the traffic that can be seen are simulated. A walker past PED_ACT is
   frozen where he stands and picked up again when the player comes back; the same for traffic
   past CAR_ACT, which sits just beyond the draw distance. ACT carries what the last frame cost
   so the phone build can be measured instead of guessed at. */
var ACT={on:true,peds:0,pedsTotal:0,cars:0,carsTotal:0,pedMs:0,carMs:0};
/* the draw radius for traffic is 110 m, so simulating cars out to 380 m was paying for three
   and a half times the ring that can ever be on screen. 210 m keeps a car moving well before it
   comes into view and takes the per-frame traffic cost down with it. */
var PED_ACT=170, CAR_ACT=210;
/* ?act=0 simulates every walker and every car again, for comparing the cost */
ACT.on=!(typeof location!=='undefined'&&/[?&]act=0/.test(location.search));
var cam={yaw:Math.PI,pitch:0.30,dist:7.2,ex:0,ey:0,ez:0,tx:0,ty:0,tz:0,init:false};
var sunDir=[0.56,0.33,0.68];
(function normSun(){var l=Math.hypot(sunDir[0],sunDir[1],sunDir[2]);sunDir[0]/=l;sunDir[1]/=l;sunDir[2]/=l;})();
var FOG_NEAR=165, FOG_FAR=900;
/* the weather (part 047) narrows the view and greys the sky through this */
var WXCAP={k:0,near:0,far:0,over:0};
function wxNear(v){return WXCAP.k?v+(Math.min(v,WXCAP.near)-v)*WXCAP.k:v;}
function wxFar(v){return WXCAP.k?v+(Math.min(v,WXCAP.far)-v)*WXCAP.k:v;}
var FOG_COL=[0.815,0.840,0.880];
/* ---- time of day -------------------------------------------------------------------
   TOD is game hours 0..24. The sky, the sun direction, the fog and the world light all
   read from it, so the city gets dark while he plays instead of flipping a switch.
   ?tod=21.5 pins the hour (and freezes it) for reproducible frames. */
var TOD_Q=(function(){var m=/[?&]tod=([\d.]+)/.exec(location.search);return m?+m[1]:-1;})();
var TOD=(TOD_Q>=0?TOD_Q:8.4);
var TOD_RATE=(TOD_Q>=0?0:24/(20*60));
var NIGHT=0, DAYF=1, SKY_TOP=[0.07,0.26,0.68], SUN_COL=[1.0,0.88,0.66];
var MOON_DIR=[-0.42,0.58,-0.70];
var GAME_T=0;
function gameNow(){var d=new Date();d.setHours(Math.floor(TOD)%24,Math.floor((TOD-Math.floor(TOD))*60),0,0);return d;}
function todUpdate(dt){
  GAME_T+=dt;
  if(TOD_RATE>0)TOD=(TOD+dt*TOD_RATE)%24;
  var el=Math.sin((TOD-6.0)/12.0*Math.PI);
  DAYF=Math.max(0,Math.min(1,(el+0.10)/0.34));
  NIGHT=1-DAYF;
  var az=(TOD-6.0)/12.0*Math.PI;
  var ca=Math.cos(az), sa=Math.sin(az);
  var elr=el*1.15, ce=Math.cos(elr), se=Math.sin(elr);
  var sx=ca*ce, sy=se, sz=sa*ce;
  var l=Math.hypot(sx,sy,sz)||1;
  var ml=Math.hypot(MOON_DIR[0],MOON_DIR[1],MOON_DIR[2])||1;
  var w=NIGHT;
  sunDir[0]=sx/l*(1-w)+MOON_DIR[0]/ml*w;
  sunDir[1]=sy/l*(1-w)+MOON_DIR[1]/ml*w;
  sunDir[2]=sz/l*(1-w)+MOON_DIR[2]/ml*w;
  var dusk=Math.max(0,1-Math.abs(el)/0.34)*(1-NIGHT*0.75);
  FOG_COL[0]=0.815*(1-w)+0.055*w+dusk*0.16;
  FOG_COL[1]=0.840*(1-w)+0.065*w+dusk*0.07;
  FOG_COL[2]=0.880*(1-w)+0.105*w-dusk*0.04;
  SKY_TOP[0]=0.07*(1-w)+0.010*w+dusk*0.05;
  SKY_TOP[1]=0.26*(1-w)+0.018*w-dusk*0.06;
  SKY_TOP[2]=0.68*(1-w)+0.052*w-dusk*0.10;
  SUN_COL[0]=1.00*(1-w)+0.55*w+dusk*0.10;
  SUN_COL[1]=0.88*(1-w)+0.62*w-dusk*0.14;
  SUN_COL[2]=0.66*(1-w)+0.80*w-dusk*0.28;
}
/* four nearest street lamps for the pavement pools, refreshed a few times a second */
var LAMPU=new Float32Array(16);
var LAMP_T=0;
function lampUpdate(dt){
  LAMP_T-=dt; if(LAMP_T>0)return; LAMP_T=0.25;
  var best=[];
  for(var i=0;i<lamps.length;i++){
    var lp=lamps[i], dx=lp.x-P.x, dz=lp.z-P.z;
    best.push([dx*dx+dz*dz,lp.x,lp.z]);
  }
  best.sort(function(a,b){return a[0]-b[0];});
  for(var k=0;k<4;k++){
    var b=best[k];
    if(b){LAMPU[k*4]=b[1];LAMPU[k*4+1]=b[2];LAMPU[k*4+2]=5.2;LAMPU[k*4+3]=0.90;}
    else {LAMPU[k*4]=0;LAMPU[k*4+1]=0;LAMPU[k*4+2]=1;LAMPU[k*4+3]=0;}
  }
}

var CARCOL=[[0.88,0.16,0.14],[0.10,0.30,0.82],[0.94,0.94,0.96],[0.13,0.14,0.17],
            [0.98,0.76,0.10],[0.14,0.62,0.34],[0.62,0.22,0.72],[0.95,0.42,0.12],
            [0.16,0.62,0.66],[0.74,0.78,0.84],[0.52,0.10,0.16],[0.34,0.40,0.30],
            [0.86,0.30,0.52],[0.28,0.34,0.52],[0.99,0.88,0.36],[0.20,0.44,0.30]];
function carCol(variant,seed){
  if(variant==='taxi')return [0.99,0.80,0.10];
  return CARCOL[Math.abs(seed|0)%CARCOL.length];
}

var CARVAR=['sedan','sedan','suv','taxi','sport','van','pickup'];
/* half track, front axle z, rear axle z, wheel radius: measured off each model */
/* cabin glass: centre height, height, width, depth, per model, so it sits in the windows */
var GLASS_BOX={sedan:[0.80,0.28,1.38,1.34], small:[0.86,0.30,1.42,1.30],
  suv:[1.10,0.34,1.68,1.55], taxi:[0.80,0.28,1.38,1.34],
  /* van and pickup were the two whose band sat in the middle of the door instead of in the
     window: the van's own cabin runs 1.30 (belt) to 1.95 (roof) and the band was drawn 0.88-1.22,
     which is body panel. [centre, height, width, depth] from DRVBELT/DRVROOF with the model's own
     body scale (BODYH) applied: van 1.00 so unchanged, pickup 1.02. */
  van:[1.60,0.50,2.16,1.46], pickup:[1.6575,0.39,1.50,1.30]};
/* the van is a box truck: its cab is at the front and the cargo box behind it has no windows at
   all, so a band centred on the car lands inside the cargo box and is buried. this is the offset
   along the car's own forward axis, in metres, applied only where a model needs it. */
var GLASS_Z={van:1.62};
/* body height per model, a multiplier on the mesh's own height. the footprint, the wheels and
   everything he walks past are untouched: only the body grows, about the ground plane. */
var BODYH={sedan:1.21, small:1.11, suv:1.11, taxi:1.06, van:1.00, pickup:1.02};
/* cabin measurements taken off the models' own vertices, not off a picture: DRVROOF is the top
   of the cabin, DRVBELT the top of the door skin where the glass starts. sedan/taxi 1.15/0.78,
   small 1.25/0.87, suv 1.50/0.88, pickup 1.42/1.12, truck (cab) 2.02/1.30. the truck and the
   pickup are the only two the vertex profile could not settle on its own, because the cargo box
   and the bed are wider than the cab; they are checked against the render, not assumed. */
/* re-measured off the vertex profile (GTAH.prof) on 2026-12-25, bin by bin, in a slice through
   the driver's door. the roof is the topmost band where the body narrows to the cabin width; the
   belt is the top of the wide door band where the dark glass starts. sedan 0.78/1.15,
   taxi 0.78/1.30 (was 1.15, 15 cm low), small 0.87/1.25, suv 0.88/1.50,
   pickup 1.40/1.85 (was 1.12/1.42, 28 and 43 cm low), truck cab 1.30/1.95 (was 2.02). */
/* the roof each model actually has, measured off its own vertices (GTAH.prof, topmost bin):
   sedan 1.15, small 1.20, suv 1.55, taxi 1.20, van 1.95, pickup 1.85. the taxi was set to 1.30
   and the small car to 1.25, both above their own roofs, so the seated head was placed 5-10 cm
   above the cabin and came out through it - the roof he kept seeing his head through. */
var DRVROOF={sedan:1.15, small:1.20, suv:1.50, taxi:1.20, van:1.95, pickup:1.85};
var DRVBELT={sedan:0.78, small:0.87, suv:0.88, taxi:0.78, van:1.30, pickup:1.40};
var DRVCLIP=null;
/* the OUTER skin at the beltline (|x|) and half the front-to-back span of the side glazing.
   the skin, not the glass: the skin is nearer the camera, so its top edge is the line you see as
   the sill, and clipping to the inset glass plane lets his chest show on the door below it. */
var DRVGLASS={sedan:0.70, small:0.90, suv:1.01, taxi:0.88, van:1.24, pickup:1.09};
var DRVWINZ={sedan:1.05, small:0.95, suv:1.10, taxi:1.05, van:1.30, pickup:1.05};
var DRVSEAT={sedan:[-0.40,0.10], small:[-0.42,0.05], suv:[-0.48,0.15],
  taxi:[-0.42,0.10], van:[-0.60,0.55], pickup:[-0.52,0.35]};
/* the top of each model, measured off its own vertices, not read off a picture */
var WH_CAR={sedan:[0.74,1.22,-1.28,0.381], small:[0.775,1.18,-1.07,0.33],
  suv:[0.87,1.42,-1.36,0.40], taxi:[0.75,1.19,-1.32,0.33],
  /* the truck-bodied van and the pickup were re-measured off their own vertices: the old
     figures put the rim disc inside the body, so those two kept their body-coloured rims */
  van:[1.10,2.00,-1.90,0.52], pickup:[0.94,1.79,-1.33,0.42],
  /* the sport body IS the small car model, so it takes the small car's measured wheel */
  sport:[0.775,1.18,-1.07,0.33],
  /* the corniche coupe's own wheels, read out of game/models.js: x +-0.965, y 0.37,
     z +1.40 front / -1.44 rear, tyre radius 0.365 */
  coupe:[0.965,1.40,-1.44,0.365,0.20]};
function makeTraffic(){
  for(var i=0;i<84;i++){
    var ax=Math.random()<0.5?'x':'z';
    var dir=Math.random()<0.5?1:-1;
    var busy=Math.random()<0.58;
    var li;
    if(busy){
      li=((Math.random()*Math.ceil(GRID/3))|0)*3;
      if(li>GRID-1)li=GRID-1;
    }else{
      li=BelalMobile.sideStreet(GRID,i,Math.random);
    }
    var line=(li-HALF)*SP;
    var pos=rnd(-SPAN+10,SPAN-10);
    var cr=busy?rnd(11,19):rnd(4,8);
    cars.push({ax:ax,dir:dir,line:line,pos:pos,v:cr,cruise:cr,col:pick(CARCOL),
      variant:pick(CARVAR),x:0,z:0,yaw:0,parked:false,kind:'traffic',busy:busy});
  }
  /* kerbside parking all over the city: cars sit in the lane, a metre off the kerb */
  var placed=0, tries=0;
  while(placed<52&&tries<900){
    tries++;
    var axisX=Math.random()<0.5;
    var roadLine=(((Math.random()*GRID)|0)-HALF)*SP;
    var along=rnd(-SPAN+18,SPAN-18);
    var side=Math.random()<0.5?-1:1;
    var px2=axisX?along:roadLine+5.52*side;
    var pz2=axisX?roadLine+5.52*side:along;
    if(blocked(px2,pz2,2.6))continue;
    var tooClose=false;
    for(var cq=0;cq<cars.length;cq++){if(Math.hypot(cars[cq].x-px2,cars[cq].z-pz2)<6.5){tooClose=true;break;}}
    if(tooClose)continue;
    var vv2=CARVAR[(Math.random()*CARVAR.length)|0];
    cars.push({x:px2,z:pz2,yaw:axisX?(side>0?Math.PI*0.5:-Math.PI*0.5):(side>0?0:Math.PI),
      v:0,col:carCol(vv2,placed*7+3),variant:vv2,parked:true,kind:'parked'});
    placed++;
  }
  /* a row of kerbside cars right at the spawn so he can drive straight away */
  var KZ=-33;
  for(var kk=0;kk<12;kk++){
    var sideK=kk%2, off=(kk>>1);
    var vz=KZ-26+off*10.5;
    var vx=sideK?5.42:-5.42;
    var vv=CARVAR[(kk*3+1)%CARVAR.length];
    /* the spawn row is added last, so clear anything the kerbside loop already parked on
       these slots: two parked cars sharing a slot is what he saw as a jammed street */
    for(var ci=cars.length-1;ci>=0;ci--){
      var q3=cars[ci];
      if(!q3.parked||q3.variant==='bike')continue;
      if(Math.hypot(q3.x-vx,q3.z-vz)<7.0)cars.splice(ci,1);
    }
    cars.push({x:vx,z:vz,yaw:sideK?Math.PI:0,v:0,col:carCol(vv,kk*5+2),variant:vv,parked:true,kind:'parked'});
  }
  /* parked cars the player can drive */
  var spots=[[-1,-1],[1,-1],[-1,1],[1,1],[2,-2],[-2,2],[3,1],[-3,-1]];
  for(var j=0;j<spots.length;j++){
    var bx=spots[j][0], bz=spots[j][1];
    var cx=blkC((bx+3)%6), cz=blkC((bz+3)%6);
    var side=(j%4);
    var x=cx,z=cz;
    /* park them at the kerb, never out in the lane */
    if(side===0)z=cz-BLK/2-1.10; else if(side===1)z=cz+BLK/2+1.10;
    else if(side===2)x=cx-BLK/2-1.10; else x=cx+BLK/2+1.10;
    cars.push({x:x,z:z,yaw:(side<2)?Math.PI*0.5:0,
      v:0,col:carCol(pick(CARVAR),j*3+1),variant:pick(CARVAR),parked:true,kind:'parked'});
  }
  /* and the motorcycles, parked on the kerb beside them */
  spawnBikes();
  /* last pass: no two parked vehicles may share a box. whatever placed them, the earlier one
     keeps the slot and the duplicate goes, so a street can never open with a jam in it. */
  for(var di=cars.length-1;di>=0;di--){
    var dc=cars[di];
    if(!dc.parked)continue;
    for(var dj=0;dj<di;dj++){
      var dd2=cars[dj];
      if(!dd2.parked)continue;
      if(carsTouch(dc,dd2,0.25)){cars.splice(di,1);break;}
    }
  }
}
/* a fresh traffic spot that is well out of the player's way */
/* a lane spot in the ring around the player: close enough to fill the streets,
   far enough that a car never appears in front of him */
function trafficSpotFar(){
  var best=null,bd=-1,second=null,sd=-1;
  for(var k=0;k<18;k++){
    var ax=Math.random()<0.5?'x':'z';
    var li=(Math.random()*GRID)|0;
    var line=(li-HALF)*SP;
    var pos=rnd(-SPAN+10,SPAN-10);
    var x=ax==='x'?pos:line, z=ax==='x'?line:pos;
    var d=Math.hypot(x-P.x,z-P.z);
    if(d>bd){bd=d;best={ax:ax,line:line,pos:pos};}
    if(d>=80&&d<=190){second={ax:ax,line:line,pos:pos};sd=d;break;}
  }
  if(second){second.d=sd;return second;}
  best.d=bd;return best;
}
function syncTraffic(c){
  if(c.parked)return;
  if(c.ax==='x'){c.x=c.pos;c.z=c.line+(c.dir>0?LANE:-LANE);c.yaw=c.dir>0?Math.PI*0.5:-Math.PI*0.5;}
  else{c.z=c.pos;c.x=c.line+(c.dir>0?LANE:-LANE);c.yaw=c.dir>0?0:Math.PI;}
}
/* ---- traffic light state ---- */
var LT={t:0};
function lightCol(axis){
  var t=((LT.t%24)+24)%24;
  if(axis==='x')return t<9?'g':(t<11?'a':'r');
  return (t>=12&&t<21)?'g':((t>=21&&t<23)?'a':'r');
}
function junctionAhead(c){
  var n=(c.dir>0)?Math.ceil((c.pos+0.6)/SP)*SP:Math.floor((c.pos-0.6)/SP)*SP;
  if(Math.abs(n)>SPAN-6)return null;
  return Math.abs(n-c.pos);
}
/* is this patch of road clear of other traffic? */
function trafficClearAt(wx,wz,self,rad){
  var rr=(rad||3.9), r2=rr*rr;
  for(var j=0;j<cars.length;j++){
    var oc=cars[j];
    if(oc===self)continue;
    if(oc.kind!=='traffic'&&oc.kind!=='parked')continue;
    var dx=oc.x-wx, dz=oc.z-wz;
    /* a parked car sits 2.1 m off the lane centre. with the full 3.9 m circle it froze
       every traffic car that drove past the kerb, for ever. a tight circle still stops
       anyone parking on top of one. */
    var lim=oc.parked?1.9:rr;
    if(dx*dx+dz*dz<lim*lim)return false;
  }
  return true;
}
function trafficWorld(ax,line,pos,dir){
  return (ax==='x')?[pos,line+(dir>0?LANE:-LANE)]:[line+(dir>0?LANE:-LANE),pos];
}
function updateTraffic(dt){
  var t0=(typeof performance!=='undefined')?performance.now():0;
  var px=P.x, pz=P.z, r2=CAR_ACT*CAR_ACT, live=0;
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(c.kind!=='traffic')continue;
    if(c.hold)continue;   /* debug: a car pinned in place for a screenshot */
    if(ACT.on){var cdx=c.x-px, cdz=c.z-pz; if(cdx*cdx+cdz*cdz>r2)continue;}
    live++;
    /* ---- knocked out of its lane by a hit ----
       a car he hit used to be nudged 0.6 m along its lane and set to zero speed, so it froze in
       the road exactly where he hit it. now the impact gives it a velocity and a spin of its own:
       it is shoved along the line of the hit, slides, turns, scrubs speed off on the road and
       comes to rest off the lane. after a beat it straightens and drives back onto its lane. */
    if(c.knock){
      var kdt=Math.min(dt,0.05);
      var nkx=c.x+c.kx*kdt, nkz=c.z+c.kz*kdt;
      if(blockedWho(nkx,nkz,1.15)){c.kx*=-0.22;c.kz*=-0.22;}
      else{c.x=nkx;c.z=nkz;}
      c.yaw+=c.kyaw*kdt;
      var kd=Math.pow(0.035,kdt);
      c.kx*=kd; c.kz*=kd; c.kyaw*=Math.pow(0.015,kdt);
      c.kt=(c.kt||0)+kdt;
      c.v=0;
      if(c.kt>1.35){c.knock=false;c.rj=1.6;c.kx=0;c.kz=0;c.kyaw=0;c.kSide=0;}
      continue;
    }
    if(c.rj>0){
      /* drive back onto its lane: it slides over rather than snapping */
      var lw=trafficWorld(c.ax,c.line,c.pos,c.dir);
      var dxl=lw[0]-c.x, dzl=lw[1]-c.z, dl=Math.sqrt(dxl*dxl+dzl*dzl)||0.001;
      if(dl<0.30){c.rj=0;c.v=4.0;}
      else{
        var mvd=Math.min(dl,6.0*dt);
        c.x+=dxl/dl*mvd; c.z+=dzl/dl*mvd;
        c.yaw=Math.atan2(dxl,dzl);
        c.rj-=dt; c.v=0;
        if(c.rj<=0){c.x=lw[0];c.z=lw[1];c.rj=0;}
      }
      continue;
    }
    var prev=c.pos;
    /* when a frame is long (a hitch, or the software renderer in a test), a car at 12 m/s
       jumps metres in one step and lands inside the next car's keep-clear circle, and then
       nothing in the lane is allowed to move again. cap the step the lane advances by. */
    var sdt=Math.min(dt,0.05);
    c.pos+=c.dir*c.v*sdt;
    var node=Math.round(c.pos/SP)*SP;
    if(prev!==node&&Math.abs(c.pos-node)<c.v*dt*1.05){
      if(Math.random()<0.42){
        var oldLine=c.line, nAx=(c.ax==='x')?'z':'x', nDir=Math.random()<0.5?1:-1;
        var nw=trafficWorld(nAx,node,oldLine,nDir);
        if(trafficClearAt(nw[0],nw[1],c,5.2)){
          c.line=node; c.ax=nAx; c.pos=oldLine; c.dir=nDir;
        }
      }
    }
    /* keep clear of the player: brake when he is on the road ahead, stop just short of him */
    var ddx=P.x-c.x, ddz=P.z-c.z, dd=Math.hypot(ddx,ddz);
    var blocked=false, why='';
    if(dd<15){
      var fx=Math.sin(c.yaw), fz=Math.cos(c.yaw);
      var fwd=ddx*fx+ddz*fz, lat=Math.abs(-ddx*fz+ddz*fx);
      if(fwd>-1.5&&fwd<13&&lat<3.6){blocked=true;why='player';}
      if(dd<2.8){blocked=true;why='player';}
    }
    /* brake for a person on the road. a person has no lane to step out of, so traffic is the
       one that gives way: slow on approach, stop short, never drive over anybody. */
    if(!blocked&&typeof peds!=='undefined'){
      var fx3=Math.sin(c.yaw), fz3=Math.cos(c.yaw);
      for(var pj2=0;pj2<peds.length;pj2++){
        var pp=peds[pj2];
        if(pp.x===undefined)continue;
        var qx=pp.x-c.x, qz=pp.z-c.z;
        if(qx*qx+qz*qz>240)continue;
        var fw3=qx*fx3+qz*fz3, lt3=Math.abs(-qx*fz3+qz*fx3);
        if(fw3>0.3&&fw3<12.5&&lt3<2.9){
          blocked=true;why='ped';
          if(fw3<8.5)c.v=Math.min(c.v,Math.max(0,(fw3-4.4)*1.7));
          if(fw3<5.2)c.v=0;
          break;
        }
      }
    }
    /* brake for the car in front too: no more driving through each other */
    if(!blocked){
      var fx2=Math.sin(c.yaw), fz2=Math.cos(c.yaw);
      for(var j=0;j<cars.length;j++){
        if(j===i)continue;
        var oc2=cars[j];
        /* a parked car sits off the lane. counting it as "the car in front" froze the
           whole queue behind it for ever, which is what he saw as traffic stopped mid-road */
        /* a bike is solid even when it is parked: cars used to skip every parked object and
           drive straight through the motorcycles standing at the kerb. */
        if(oc2.parked&&oc2.variant!=='bike')continue;
        if(oc2.kind!=='traffic'&&oc2.kind!=='player'&&oc2.variant!=='bike')continue;
        var ox2=oc2.x-c.x, oz2=oc2.z-c.z;
        if(ox2*ox2+oz2*oz2>210)continue;
        var fw2=ox2*fx2+oz2*fz2, lt2=Math.abs(-ox2*fz2+oz2*fx2);
        if(fw2>0.4&&fw2<10.5&&lt2<2.6){
          blocked=true;why='car';
          /* close the last few metres by speed, not by the 30 m/s2 brake: the brake alone
             let a 7 m/s car creep into the one ahead and share its box for a frame */
          if(fw2<7.0)c.v=Math.min(c.v,Math.max(0,(fw2-5.2)*2.2));
          /* inside 5 m there is no room left to brake into: stop dead this frame rather than
             let two bodies share road for even one frame */
          if(fw2<5.4)c.v=0;
          break;
        }
      }
    }
    /* red light: stop at the line, never roll through it */
    var jd=junctionAhead(c);
    if(jd!==null){
      var lc=lightCol(c.ax);
      if(lc==='r'&&jd<12){blocked=true;why='light';}
      else if(lc==='a'&&jd<6){blocked=true;why='light';}
      if(jd<3.2&&lc!=='g'){c.pos=prev;c.v=0;}
    }
    if(blocked){c.v=Math.max(0,c.v-30*dt);}
    else if(c.v<(c.cruise||12)){c.v=Math.min(c.cruise||12,c.v+6*dt);}
    if(blocked&&dd<2.9){c.pos=prev;}   /* never push through him */
    /* and never finish a frame sharing road with another traffic car */
    var tw=trafficWorld(c.ax,c.line,c.pos,c.dir);
    var ovl=false;
    if(!trafficClearAt(tw[0],tw[1],c,3.9))ovl=true;
    else{
      var probe={x:tw[0],z:tw[1],yaw:c.yaw,variant:c.variant};
      for(var q2=0;q2<cars.length;q2++){
        var d2=cars[q2];
        if(d2===c||d2.kind!=='traffic')continue;
        if(Math.abs(d2.x-tw[0])>9||Math.abs(d2.z-tw[1])>9)continue;
        if(carsTouch(probe,d2,0.15)){
          ovl=true;
          /* and back it off along its own lane until the two bodies are clear. reverting the
             frame alone left a car frozen nose-deep in the one ahead at a red light. */
          c.pos-=c.dir*0.55;
          break;
        }
      }
    }
    if(ovl){c.pos=prev;c.v=Math.max(0,c.v-20*dt);why='overlap';}
    /* last word on people: whatever the lane maths did this frame, a car may not end it with
       its body over a person. back the car off and stop it. */
    if(!ovl){
      var pw=trafficWorld(c.ax,c.line,c.pos,c.dir);
      var pe=carExtent(c.variant), psy=Math.sin(c.yaw), pcy=Math.cos(c.yaw);
      for(var pj3=0;pj3<peds.length;pj3++){
        var pp3=peds[pj3];
        if(pp3.x===undefined)continue;
        if(Math.abs(pp3.x-pw[0])>4.2||Math.abs(pp3.z-pw[1])>4.2)continue;
        var qx3=pp3.x-pw[0], qz3=pp3.z-pw[1];
        var al3=qx3*psy+qz3*pcy, la3=qx3*pcy-qz3*psy;
        if(Math.abs(al3)<pe[0]+0.55&&Math.abs(la3)<pe[1]+0.55){
          c.pos=prev;c.v=0;why='ped';c.st=0;
          break;
        }
      }
    }
    /* ---- unstick: nothing may stand still in the road unless a red light holds it ---- */
    /* judge it on metres covered, not on the speed number: a car can sit at 1.6 m/s
       jittering against a neighbour and never actually get anywhere */
    if(c.sp===undefined||Math.abs(c.pos-c.sp)>0.9){c.sp=c.pos;c.st=0;}
    if(why==='light'||dd<16){c.sp=c.pos;c.st=0;}
    c.st=(c.st||0)+dt;
    c.stuck=c.st;
    if(c.stuck>2.4){
      /* look 6.4 m down the lane, not 4.2: a neighbour sitting 4.3 m ahead counted as
         "clear" and the car just drove back into it frame after frame */
      var ah=trafficWorld(c.ax,c.line,c.pos+c.dir*6.4,c.dir);
      if(dd>16&&trafficClearAt(ah[0],ah[1],c,4.4)){c.v=5.0;why='unstuck';}
      else if(dd>16){
        /* two cars can end up nose to tail inside each other's keep-clear circle, and then
           neither is ever allowed to move again. back off along the lane and go. */
        var bk=trafficWorld(c.ax,c.line,c.pos-c.dir*2.4,c.dir);
        if(trafficClearAt(bk[0],bk[1],c,3.4)){c.pos-=c.dir*2.4;c.v=3.0;why='backed';syncTraffic(c);}
        else if(dd>70){
          var su=trafficSpotFar();
          for(var rz4=0;rz4<5;rz4++){var sw4=trafficWorld(su.ax,su.line,su.pos,1);if(trafficClearAt(sw4[0],sw4[1],c,8.0))break;su=trafficSpotFar();}
          c.ax=su.ax;c.line=su.line;c.pos=su.pos;c.dir=Math.random()<0.5?1:-1;c.v=7;c.stuck=0;why='recycled';syncTraffic(c);
        }
      }
    }
    /* hard net: whatever the reason, nothing may stand still out of his sight for long.
       a queue behind a red light clears inside one light cycle, so it gets longer. */
    if(((c.stuck>5.0&&why!=='car')||c.stuck>14.0)&&dd>70){
      var sn=trafficSpotFar();
      for(var rz5=0;rz5<6;rz5++){var swn=trafficWorld(sn.ax,sn.line,sn.pos,1);if(trafficClearAt(swn[0],swn[1],c,9.0))break;sn=trafficSpotFar();}
      c.ax=sn.ax;c.line=sn.line;c.pos=sn.pos;c.dir=Math.random()<0.5?1:-1;c.v=8;c.stuck=0;why='recycled';c.rec=(c.rec||0)+1;syncTraffic(c);
    }
    c.nf=(c.nf||0)+1;
    c._why=why;
    /* recycle only when he cannot see it happen */
    if(dd>330){var spf=trafficSpotFar();for(var rz=0;rz<4;rz++){var sw=trafficWorld(spf.ax,spf.line,spf.pos,1);if(trafficClearAt(sw[0],sw[1],c,7.0))break;spf=trafficSpotFar();}c.ax=spf.ax;c.line=spf.line;c.pos=spf.pos;c.dir=Math.random()<0.5?1:-1;}
    if(c.pos>SPAN+30||c.pos<-SPAN-30){
      if(dd>95){c.dir*=-1;c.pos+=c.dir*9;}   /* turn round AND step back inside, or it flips every frame */
      else{var sp=trafficSpotFar();for(var rz2=0;rz2<4;rz2++){var sw2=trafficWorld(sp.ax,sp.line,sp.pos,1);if(trafficClearAt(sw2[0],sw2[1],c,7.0))break;sp=trafficSpotFar();}c.ax=sp.ax;c.line=sp.line;c.pos=sp.pos;c.dir=Math.random()<0.5?1:-1;}
    }
    syncTraffic(c);
    /* hard guard: two cars may never share the same space. the lane logic can still put one
       inside another - a flip at the end of a lane steps the car back 9 m with no clearance
       test, and a backed-off step can land on a car that has since moved - and then they sit
       inside each other for ever. if the body overlaps another car, put it back where it was
       this frame and stop it; it gets recycled from there. */
    if(!c.parked&&(c.kind==='traffic'||c.kind==='player')){
      var sx2=Math.abs(Math.sin(c.yaw))>0.5;
      var hx=sx2?2.1:0.95, hz=sx2?0.95:2.1;
      for(var q2=0;q2<cars.length;q2++){
        var oc3=cars[q2];
        if(oc3===c||oc3.parked)continue;
        if(oc3.kind!=='traffic'&&oc3.kind!=='player')continue;
        var gx=oc3.x-c.x, gz=oc3.z-c.z;
        if(gx*gx+gz*gz>40)continue;
        var sx3=Math.abs(Math.sin(oc3.yaw))>0.5;
        var hx3=sx3?2.1:0.95, hz3=sx3?0.95:2.1;
        if(Math.abs(gx)<hx+hx3&&Math.abs(gz)<hz+hz3){
          c.pos=prev;c.v=0;c.stuck=(c.stuck||0)+0.7;syncTraffic(c);break;
        }
      }
    }
  }
  /* last guard: if two traffic cars still share road, the one behind backs off.
     two cars that are both outside the simulated radius are frozen, so they cannot have moved
     into each other since the guard last ran on them: the pair costs nothing. */
  for(var a1=0;a1<cars.length;a1++){
    var ca=cars[a1];
    if(ca.kind!=='traffic'||ca.parked)continue;
    var farA=ACT.on&&((ca.x-px)*(ca.x-px)+(ca.z-pz)*(ca.z-pz)>r2);
    for(var b1=a1+1;b1<cars.length;b1++){
      var cb=cars[b1];
      if(cb.kind!=='traffic'||cb.parked)continue;
      if(farA&&(cb.x-px)*(cb.x-px)+(cb.z-pz)*(cb.z-pz)>r2)continue;
      var ddx2=cb.x-ca.x, ddz2=cb.z-ca.z, d2=Math.sqrt(ddx2*ddx2+ddz2*ddz2);
      if(d2<4.4){
        var push=4.4-d2;
        cb.pos-=cb.dir*push; cb.v=Math.max(0,cb.v*0.4);
        syncTraffic(cb);
      }
    }
  }
  ACT.cars=live;ACT.carsTotal=cars.length;
  if(t0)ACT.carMs=performance.now()-t0;
}
function makePeds(){
  for(var i=0;i<pedPaths.length;i++){
    var p=pedPaths[i];
    var n=3+((Math.random()*3)|0);   /* was 2-3 a path: the pavements read as empty */
    for(var k=0;k<n;k++){
      var pd={p:p,t:rnd(0,p.half*8),dir:Math.random()<0.5?1:-1,v:rnd(1.1,2.0),
        col:[rnd(0.2,0.9),rnd(0.2,0.9),rnd(0.2,0.9)],sz:rnd(0.90,1.08),tint:rnd(0.30,0.60),
        x:0,z:0,yaw:0,ph:Math.random()*6.28};
      var good=false;
      for(var tr=0;tr<24;tr++){
        var rr=pedPos(pd);
        if(typeof blocked!=='function'||!blocked(rr[0],rr[1],0.55)){good=true;break;}
        pd.t=rnd(0,p.half*8);
      }
      if(!good)continue;
      var r0=pedPos(pd);
      pd.x=r0[0];pd.z=r0[1];pd.yaw=r0[2]+(pd.dir<0?Math.PI:0);
      peds.push(pd);
    }
  }
}
function pedPos(pd){
  var h=pd.p.half, cx=pd.p.cx, cz=pd.p.cz;
  if(!(h>0))return [pd.x,pd.z,pd.yaw];
  var side=2*h, per=4*side, t=((pd.t%per)+per)%per;
  if(t<side)return [cx-h+t,cz-h,Math.PI*.5];
  t-=side;if(t<side)return [cx+h,cz-h+t,0];
  t-=side;if(t<side)return [cx+h-t,cz+h,-Math.PI*.5];
  return [cx-h,cz+h-(t-side),Math.PI];
}
/* is a car body in the way at this point? the same box test the cars use on each other,
   with a cheap distance reject first so this stays cheap with a hundred cars in the city */
function carBlocks(x,z,r){
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(c.dead)continue;
    var dx=x-c.x, dz=z-c.z;
    if(dx*dx+dz*dz>49)continue;
    var e=carExtent(c.variant);
    var sy=Math.sin(c.yaw), cy=Math.cos(c.yaw);
    var along=dx*sy+dz*cy, lat=dx*cy-dz*sy;
    if(Math.abs(along)<e[0]+r&&Math.abs(lat)<e[1]+r)return true;
  }
  return false;
}
function updatePeds(dt){
  for(var i=0;i<peds.length;i++){
    var pd=peds[i];
    if(pd.hold)continue;   /* debug: a person pinned in place for a close-up */
    pd.t+=pd.dir*pd.v*dt; pd.ph+=dt*6.5;
    var r=pedPos(pd);
    /* never walk through a building: edge along it, turn round, or stop and turn on the spot */
    if(typeof blocked==='function'&&(blocked(r[0],r[1],0.55)||carBlocks(r[0],r[1],0.45))){
      var ok=false;
      for(var k2=1;k2<=8;k2++){
        pd.t+=pd.dir*0.42;
        r=pedPos(pd);
        if(!blocked(r[0],r[1],0.55)&&!carBlocks(r[0],r[1],0.45)){ok=true;break;}
      }
      if(!ok){
        pd.dir*=-1;
        for(var k3=1;k3<=10;k3++){
          pd.t+=pd.dir*0.42;
          r=pedPos(pd);
          if(!blocked(r[0],r[1],0.55)&&!carBlocks(r[0],r[1],0.45)){ok=true;break;}
        }
      }
      if(!ok)r=null;
    }
    if(r){pd.x=r[0];pd.z=r[1];pd.yaw=r[2]+(pd.dir<0?Math.PI:0);pd.stuck=0;}
    else {pd.yaw+=1.8*dt;pd.stuck=(pd.stuck||0)+dt;}
  }
}

