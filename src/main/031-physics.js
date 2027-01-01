/* ============================ physics ============================ */
var blocked=BelalMobile.collisionGrid(colliders);
/* the same test plus the shop doors: a vehicle cannot cross a doorway, a person can */
function vehBlocked(x,z,r){
  if(blocked(x,z,r))return true;
  if(typeof DOORBLK==='undefined')return false;
  for(var i=0;i<DOORBLK.length;i++){
    var d=DOORBLK[i];
    if(x>d.x0-r&&x<d.x1+r&&z>d.z0-r&&z<d.z1+r)return true;
  }
  return false;
}
/* cars are boxes, not points: a car counts as hit only when the two bodies actually overlap.
   the old test took the NEAREST car anywhere and called anything inside 3.3 m a crash, so a
   car parked in the next bay registered as a collision every frame with nothing touching him. */
var CAREXT={sedan:[2.10,0.90],small:[1.85,0.92],suv:[2.17,1.09],taxi:[2.15,0.92],
  van:[2.85,1.47],pickup:[2.60,1.16],bike:[1.05,0.42],sport:[2.10,0.95]};
function carExtent(v){return CAREXT[v]||[2.10,0.95];}
/* how far a car's body reaches along a world direction. a fixed 3.3 m push-off used to be
   measured from the other car's centre, which is clear of a side hit and still overlapping a
   nose-to-nose one, so a head-on contact left the two bodies inside each other and the car
   stuck to the one it hit. the push-off is now the real reach of both bodies along the line
   between them, so it always ends outside the other car. */
function extAlong(car,ux,uz){
  var e=carExtent(car.variant), sy=Math.sin(car.yaw), cy=Math.cos(car.yaw);
  return Math.abs(ux*sy+uz*cy)*e[0]+Math.abs(ux*cy-uz*sy)*e[1];
}
function carsTouch(a,b,m){
  var ea=carExtent(a.variant), eb=carExtent(b.variant);
  var dx=b.x-a.x, dz=b.z-a.z;
  var sy=Math.sin(a.yaw), cy=Math.cos(a.yaw);
  var along=dx*sy+dz*cy, lat=dx*cy-dz*sy;
  var dyaw=b.yaw-a.yaw, cd=Math.abs(Math.cos(dyaw)), sd=Math.abs(Math.sin(dyaw));
  var bl=eb[0]*cd+eb[1]*sd, bw=eb[0]*sd+eb[1]*cd;
  return Math.abs(along)<ea[0]+bl+(m||0) && Math.abs(lat)<ea[1]+bw+(m||0);
}
/* the player is a body, not a point: a car is a box he cannot walk into. cars move, so this is
   tested against the live car list every frame instead of living in the static collider set. */
function carAt(x,z,r){
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(!c||c.dead)continue;
    if(typeof P!=='undefined'&&c===P.car)continue;
    var dx=x-c.x, dz=z-c.z;
    if(dx*dx+dz*dz>40)continue;
    var e=carExtent(c.variant), sy=Math.sin(c.yaw), cy=Math.cos(c.yaw);
    var along=dx*sy+dz*cy, lat=dx*cy-dz*sy;
    if(Math.abs(along)<e[0]+r&&Math.abs(lat)<e[1]+r)return c;
  }
  return null;
}
/* he used to weld to a car: the move was refused, then every direction was refused, so he stayed
   inside the body with his head through the roof. push him out along the shorter of the two axes
   instead, so he slides off the side of the car rather than sticking to it. */
function pushOutOfCar(c,r){
  var e=carExtent(c.variant), sy=Math.sin(c.yaw), cy=Math.cos(c.yaw);
  var dx=P.x-c.x, dz=P.z-c.z;
  var along=dx*sy+dz*cy, lat=dx*cy-dz*sy;
  var ox=(e[0]+r)-Math.abs(along), oy=(e[1]+r)-Math.abs(lat);
  if(ox<=0||oy<=0)return false;
  if(ox<oy)along+=(along<0?-1:1)*ox;
  else lat+=(lat<0?-1:1)*oy;
  P.x=c.x+along*sy+lat*cy;
  P.z=c.z+along*cy-lat*sy;
  return true;
}
/* which collider said no, and by how much. used by the impact log so a hit with nothing
   visible beside the car can be traced to the box that fired it. */
function blockedWho(x,z,r){
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    if(c.dis)continue;
    if(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r){
      var ox=Math.min(x-(c.x0-r),(c.x1+r)-x), oz=Math.min(z-(c.z0-r),(c.z1+r)-z);
      return {i:i,x0:+c.x0.toFixed(2),x1:+c.x1.toFixed(2),z0:+c.z0.toFixed(2),z1:+c.z1.toFixed(2),
              kind:c.kind||c.t||'', overlap:+Math.min(ox,oz).toFixed(2)};
    }
  }
  return null;
}
/* nearest point the player can stand on: used when a save or a spawn lands inside a wall */
function freeSpot(x,z){
  if(!blocked(x,z,0.45))return {x:x,z:z};
  for(var r=1;r<=14;r++){
    for(var a=0;a<16;a++){
      var ang=a/16*Math.PI*2;
      var nx=x+Math.cos(ang)*r*0.9, nz=z+Math.sin(ang)*r*0.9;
      if(INDOOR){
        var rr=(INDOOR.at||ROOM_AT[INDOOR.kind]);
        if(Math.abs(nx-rr.x)>INDOOR.w/2-1.0||Math.abs(nz-rr.z)>INDOOR.d/2-1.0)continue;
      }else if(nx<-SPAN-190||nx>SPAN+190||nz<-SPAN-190||nz>SPAN+190)continue;
      if(!blocked(nx,nz,0.45))return {x:nx,z:nz};
    }
  }
  return null;
}
var IMPLOG=[], KNOCKLOG=[];
var IN={jx:0,jy:0,run:false,brake:false,jump:false,gas:0,rev:0,steer:0,drift:false,nitro:false};
var NIT={tank:1,on:false};
var KEYS={};
function inputVec(){
  var f=0,s=0;
  if(!elOverlay.classList.contains('hide'))return [0,0];
  if(KEYS['w']||KEYS['arrowup'])f+=1;
  if(KEYS['s']||KEYS['arrowdown'])f-=1;
  if(KEYS['a']||KEYS['arrowleft'])s-=1;
  if(KEYS['d']||KEYS['arrowright'])s+=1;
  f+=(G.invStick?IN.jy:-IN.jy);
  s+=IN.jx;
  /* gamepad: axis 1 is -1 when pushed up, so it must be negated; deadzone so a
     phantom/phantom-zero pad can never drag the stick mapping around */
  if(GP.id!==null){
    if(Math.abs(GP.fy)>0.15)f+=-GP.fy;
    if(Math.abs(GP.fx)>0.15)s+=GP.fx;
  }
  var m=Math.hypot(f,s);
  if(m>1){f/=m;s/=m;}
  return [f,s];
}
var stairCool=0;
function updatePlayer(dt){
  /* the opening cutscene owns the screen: no walking, no driving, until it hands over */
  if(QP.on||STORY.on)return;
  if(PTRIDE){P.sp=0;return;}
  if(P.car){
    // Keep the fastest nitro step under 1.35 m, even at low frame rates.
    var steps=Math.max(1,Math.ceil(dt*60));
    for(var si=0;si<steps&&P.car;si++)updateCar(dt/steps);
    return;
  }
  var v=inputVec(), f=v[0], s=v[1];
  var running=IN.run||KEYS['shift']||GP.run;
  var sp=running?((typeof FIT!=='undefined'&&FIT.on)?8.8:7.4):4.1;
  var moving=(f!==0||s!==0);
  if(moving){
    var cy=Math.cos(cam.yaw), sy=Math.sin(cam.yaw);
    var dx=f*(-sy)+s*cy;
    var dz=f*(-cy)+s*(-sy);
    var l=Math.hypot(dx,dz)||1; dx/=l; dz/=l;
    sp*=Math.min(1,l);
    var step=sp*dt;
    var nx=P.x+dx*step, nz=P.z+dz*step;
    /* if we are somehow inside geometry, walk out instead of freezing */
    var inside=blocked(P.x,P.z,0.35);
    /* the sea stops him at the waterline, except on the pier deck, which is the one place he
       is meant to walk out over it */
    var wetX=onWater(nx,P.z)&&!(typeof onPier==='function'&&onPier(nx,P.z)), wetZ=onWater(P.x,nz)&&!(typeof onPier==='function'&&onPier(P.x,nz));
    /* a car is a solid body: if he is somehow inside one, come out first, then test each axis
       separately so a car's flank stops him on one axis and lets him slide along the other */
    var stuck=carAt(P.x,P.z,0.34);
    if(stuck)pushOutOfCar(stuck,0.34);
    var hitX=carAt(nx,P.z,0.34), hitZ=carAt(P.x,nz,0.34);
    if(inside||(!blocked(nx,P.z,0.5)&&!wetX&&!hitX))P.x=nx;
    if(inside||(!blocked(P.x,nz,0.5)&&!wetZ&&!hitZ))P.z=nz;
    if(INDOOR){
      /* inside a room the city clamp would fling the player back into the street */
      var rro=(INDOOR.at||ROOM_AT[INDOOR.kind]), rhw=INDOOR.w/2-0.9, rhd=INDOOR.d/2-0.9;
      P.x=clamp(P.x,rro.x-rhw,rro.x+rhw);
      P.z=clamp(P.z,rro.z-rhd,rro.z+rhd);
    }else{
      P.x=clamp(P.x,-SPAN-190,SPAN+190);
      P.z=clamp(P.z,-SPAN-190,SPAN+190);
    }
    P.ry=angLerp(P.ry,Math.atan2(dx,dz),1-Math.pow(0.0001,dt));
    P.anim+=dt*(running?13:8.4)*Math.min(1,l);
    P.sp=sp;
  }else{
    P.anim+=dt*2.2;P.sp=0;
  }
  /* jump: vertical velocity + gravity, lands back on the ground */
  if(IN.jump){IN.jump=false;doJump();}
  if(P.air){
    P.vy-=16.5*dt;
    P.jy+=P.vy*dt;
    if(P.jy<=0){P.jy=0;P.vy=0;P.air=false;}
  }
  var gy0=groundY(P.x,P.z), sy0=(typeof stairYAt==='function')?stairYAt(P.x,P.z):-1;
  if(sy0>gy0){P.baseY=sy0;gy0=sy0;}
  P.baseY=lerp(P.baseY,gy0,1-Math.pow(0.0001,dt));
  P.y=P.baseY+P.jy;
  if(stairCool>0)stairCool-=dt;
  if(INDOOR&&INDOOR.kind==='apartment'){
    if(P.y>2.05&&stairCool<=0&&(INDOOR.floor||0)<APT_N-1){stairCool=1.4;aptGo(1);}
  }
  if(INDOOR&&INDOOR.kind==='house'&&!INDOOR.up&&P.y>=1.95&&stairCool<=0){
    var ht2=INDOOR.src&&INDOOR.src.tier?INDOOR.src.tier:0;
    if(ht2>=2){stairCool=1.6;
      INDOOR.at=UPPER_AT;INDOOR.up=1;
      P.x=UPPER_AT.x;P.z=UPPER_AT.z+4.2;P.y=0.16;P.ry=Math.PI;P.sp=0;P.baseY=0.16;cam.init=false;
      roomChip(t('room_house')+' · '+t('floorLbl')+' 2');}
  }
}
function doJump(){
  if(P.car||P.air)return;
  P.air=true;P.vy=5.4;
}
/* how far the nearest solid thing is from this point: used only to let a wedged car back out */
function clearanceAt(x,z){
  var best=1e9;
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    var dx=(x<c.x0)?(c.x0-x):((x>c.x1)?(x-c.x1):0);
    var dz=(z<c.z0)?(c.z0-z):((z>c.z1)?(z-c.z1):0);
    var d=Math.sqrt(dx*dx+dz*dz);
    if(d<best)best=d;
  }
  return best;
}
function updateCar(dt){
  var c=P.car;
  /* the boat has no wheels and the sea is its road: it gets its own movement instead of the
     road physics below, and the driving HUD, camera and exit path stay exactly as they are. */
  if(c&&c.boat){
    updateBoat(c,dt);
    P.x=c.x;P.z=c.z;P.ry=c.yaw;P.baseY=BOAT_SEA_Y;P.jy=0;P.air=false;P.y=BOAT_SEA_Y;P.sp=Math.abs(c.v);
    return;
  }
  var v=inputVec(), f=v[0], s=v[1];
  /* analogue throttle: the pedal's travel sets the pull, 0..1.
     it has a floor: a thumb that lands at the bottom of the pedal must still move the car,
     at walking pace, or on a phone it just reads as broken. above the floor it ramps with travel. */
  var gIn=(IN.gas>0.04)?IN.gas:0;   /* the bottom of the bar is a real stop, not a creep */
  /* the gear is a real state, not a highlight: P and N give no drive at all, R drives backwards,
     D forwards, and S is the same forward drive with a higher ceiling. */
  var gear=(typeof GEAR!=='undefined')?GEAR:'D';
  var gasIn=0, revIn=0;
  if(gear==='D'||gear==='S'){ gasIn=(gIn>0)?(0.09+0.91*Math.pow(gIn,1.5)):Math.max(0,f); }
  else if(gear==='R'){ revIn=(gIn>0)?-gIn:Math.min(0,f); }
  if(driveUI)s=clamp(s+IN.steer,-1,1);
  var gt=c.vehicle==='mawg';
  c.v+=(gasIn+revIn)*(gear==='S'?38:30)*(c.truck&&Math.abs(c.v)<18?1.17:gt?1.105:1)*dt;
  if(c.corniche)c.rimAngle=((c.rimAngle||0)+c.v*dt/(c.truck?.468:.365))%(Math.PI*2);
  var bk=clamp(Math.max(+IN.brake||0, GP.brake||KEYS[' ']||((gear==='D'||gear==='S')&&f<0)?1:0),0,1);
  var drag=0.60+(0.012-0.60)*bk;
  if(gear==='P'){drag=0.02;c.v=0;}          /* park: the car does not roll under anything */
  if(IN.drift&&!bk&&gear!=='P')drag=0.86;
  if(bk>0)c.v=Math.sign(c.v)*Math.max(0,Math.abs(c.v)-bk*18*dt);
  c.v*=Math.pow(drag,dt);
  /* nitro: a tank he holds down. it pulls harder and lifts the ceiling, then has to refill. */
  var boosting=false;
  if((gear==='D'||gear==='S')&&NIT.on&&NIT.tank>0.02&&c.v>1.5){
    boosting=true;
    c.v+=26*dt;
    NIT.tank=Math.max(0,NIT.tank-0.34*dt);
  }else if(!NIT.on){
    NIT.tank=Math.min(1,NIT.tank+0.17*dt);
  }
  if($('drvNitro'))$('drvNitro').classList.toggle('empty',NIT.tank<0.02);
  /* S is the sport gear: the same forward drive with a higher ceiling and a faster pull */
  var vcap=boosting?((gear==='S')?80:71):((gear==='S')?64:52);
  if(gt)vcap+=5;
  c.v=clamp(c.v,-14,vcap);
  if(boosting&&c.v>0.5){
    /* ONE flame, and it is the cone in drawFlameCone. there used to be a second system here:
       a jet of particles laid behind the nozzle, each one a different colour from white through
       amber and orange to a dark red tail. two flames in two colour ramps on the same exhaust is
       what made it look silly. the cone is tight, deep orange with a hot core, and it follows the
       car exactly because it is drawn from the car's own transform. all this adds is a few hot
       embers falling off the tip, no colour of their own beyond the flame's. */
    var fy=groundY(c.x,c.z)+0.34;
    var sy2=Math.sin(c.yaw), cy2=Math.cos(c.yaw);
    var bx=c.x-sy2*2.34, bz=c.z-cy2*2.34;
    if(Math.random()<0.55)fxAdd(bx-sy2*(0.9+Math.random()*0.5),fy+0.10,bz-cy2*(0.9+Math.random()*0.5),
      -sy2*3.2+rnd(-0.5,0.5),rnd(0.5,1.1),-cy2*3.2+rnd(-0.5,0.5),
      rnd(0.10,0.18),rnd(0.06,0.11),1.0,0.58,0.16,0.35);
  }
  c._yr=0;
  c._st=lerp(c._st||0,s,1-Math.exp(-15*dt));
  if(Math.abs(c.v)>0.3){
    var spd=Math.abs(c.v);
    /* a bike steers quicker than a car and does not need speed to do it */
    var turn=2.3*clamp(spd/(c.bike?3.6:6),0,1)*(1-0.42*clamp(spd/(c.bike?52:40),0,1));
    if(c.bike)turn*=1.45;
    if(IN.drift)turn*=1.7;
    var dyaw=c._st*turn*dt*(c.v>0?1:-1);
    c.yaw-=dyaw;
    c._yr=dyaw/dt;                 /* radians per second, the drift smoke reads this */
  }
  /* the bike leans into the turn and stands up again when he straightens: the lean follows
     the yaw rate times the speed, so a slow turn is a small lean and a fast one is a big one */
  if(c.bike){
    var lt=clamp(-(c._yr||0)*Math.abs(c.v)*0.078,-0.44,0.44);
    if(!c.fallen)c.lean=(c.lean||0)+(lt-(c.lean||0))*(1-Math.pow(0.0012,dt));
    c._spin=(c._spin||0)+c.v*dt*2.9;
  }
  var nx=c.x+Math.sin(c.yaw)*c.v*dt, nz=c.z+Math.cos(c.yaw)*c.v*dt;
  /* the raised deck holds the car: it can only leave where the deck runs down
     (the two ramps and the bridge), so the parapets behave like real rails */
  var dNow=deckY(c.x,c.z), onDeck=(dNow>-1e8&&dNow>1.0&&P.y>dNow-1.9);
  function offDeck(x,z){ if(!onDeck)return false; var d=deckY(x,z); return !(d>-1e8)||d<dNow-1.1; }
  if(onDeck&&offDeck(nx,nz)){
    if(!offDeck(nx,c.z)){nz=c.z;}
    else if(!offDeck(c.x,nz)){nx=c.x;}
    else{nx=c.x;nz=c.z;c.v*=-0.20;}
  }
  /* 1.05 is the car's own half width plus a hand's width. 1.5 reached out past the kerb and
     flagged every lamp post, sign and kerb box he drove past as a wall he had hit. */
  var hitWall=vehBlocked(nx,nz,1.05), hitWater=onWater(nx,nz);
  /* already touching a wall: a blocked move used to stop the car dead in every direction, so a
     nose against a kerb left him pressing reverse and going nowhere. if he is inside the wall's
     skin, any move that gets him further out is allowed. */
  if(hitWall&&!hitWater&&vehBlocked(c.x,c.z,1.05)&&clearanceAt(nx,nz)>clearanceAt(c.x,c.z)+0.002)hitWall=false;
  /* the desert highway is outside the city wall, so the edge has to let him out there */
  var inDesert=(typeof inDesertZone==='function')&&inDesertZone(nx,nz);
  var hitEdge=!inDesert&&(Math.abs(nx)>SPAN+178||Math.abs(nz)>SPAN+178);
  if(hitEdge){nx=c.x;nz=c.z;c.v=0;}      /* the edge stops him; it is not a crash */
  var hit=hitWall||hitWater;
  /* car to car: real contact. the other car is solid, so he bumps off it. */
  var bump=null,bd2=1e9,bx2=0,bz2=0;
  var probe={x:nx,z:nz,yaw:c.yaw,variant:c.variant};
  for(var ci=0;ci<cars.length;ci++){
    var oc=cars[ci];
    if(oc===c||oc.dead)continue;
    if(!carsTouch(probe,oc,0.08))continue;
    var ddx2=nx-oc.x, ddz2=nz-oc.z, rr2=ddx2*ddx2+ddz2*ddz2;
    if(rr2<bd2){bd2=rr2;bump=oc;bx2=ddx2;bz2=ddz2;}
  }
  if(bump){
    var dl=Math.sqrt(bd2)||0.001, ux2=bx2/dl, uz2=bz2/dl;
    var need=extAlong(bump,ux2,uz2)+extAlong(c,ux2,uz2)+0.20;
    var px2=bump.x+ux2*need, pz2=bump.z+uz2*need;
    if(vehBlocked(px2,pz2,1.05)){px2=bump.x-ux2*need;pz2=bump.z-uz2*need;}
    if(!vehBlocked(px2,pz2,1.05)){c.x=px2;c.z=pz2;}
    else{ /* no clear side at all: back off along his own heading instead of staying inside it */
      var bx3=c.x-Math.sin(c.yaw)*1.4, bz3=c.z-Math.cos(c.yaw)*1.4;
      if(!blocked(bx3,bz3,1.05)){c.x=bx3;c.z=bz3;}
    }
    var rel=Math.abs(c.v);
    c.v=rel>6?-c.v*0.34:-c.v*0.10;
    if(rel>3.0){
      var hx=(c.x+bump.x)*0.5, hz=(c.z+bump.z)*0.5;
      impactFx(c,hx,hz,rel/20);
      camShake(rel);
      crashSfx(rel/18);
    }
    if(rel>5){
      carDamage(bump,Math.min(0.05,rel*0.002));
      /* the car he hit is knocked out of its lane: shoved along his heading and away from the
         contact, spun, then it settles off the road and drives back on. a parked car is only
         shoved sideways, because it has no lane to return to. */
      if(bump.kind==='traffic'||bump.kind==='desert'){
        var push=Math.min(1.0,rel/26);
        /* a head-on hit with almost no sideways component left the car spinning on the spot in
           its own lane. the shove is now along his heading AND hard to one side, so it ends up
           out of the driving lane instead of in the middle of the road. repeated bumps add to
           the shove rather than resetting it, so a second hit does not cancel the first. */
        /* the side is chosen on the FIRST contact and kept: a second touch used to pick the
           opposite side and cancel the first shove, so the car just sat there spinning. */
        var sideSign=bump.kSide||((ux2*Math.cos(c.yaw)-uz2*Math.sin(c.yaw))>=0?1:-1);
        bump.kSide=sideSign;
        var along=3.0+9.0*push, aside=3.5+6.5*push;
        var axx=Math.cos(c.yaw)*sideSign, azz=-Math.sin(c.yaw)*sideSign;
        bump.knock=true; bump.kt=0;
        KNOCKLOG.push({i:cars.indexOf(bump),rel:+rel.toFixed(1),kind:bump.kind});
        bump.kx=(bump.kx||0)+Math.sin(c.yaw)*along+axx*aside;
        bump.kz=(bump.kz||0)+Math.cos(c.yaw)*along+azz*aside;
        var kmag=Math.sqrt(bump.kx*bump.kx+bump.kz*bump.kz);
        if(kmag>24){bump.kx*=24/kmag;bump.kz*=24/kmag;}
        bump.kyaw=(Math.random()<0.5?-1:1)*(1.8+2.2*push);
        bump.v=0;
      }else if(bump.parked){
        bump.x+=ux2*0.35; bump.z+=uz2*0.35;
      }
    }
    IMPLOG.push({t:'car',rel:+rel.toFixed(1),dist:+Math.sqrt(bd2).toFixed(2),who:bump.variant+'/'+bump.kind,x:+c.x.toFixed(1),z:+c.z.toFixed(1)});
    if(c.bike&&rel>3.0){bikeFall(c);return;}
  }else if(hit){
    var rel2=Math.abs(c.v);
    IMPLOG.push({t:'wall',rel:+rel2.toFixed(1),wall:hitWall?blockedWho(nx,nz,1.5):null,
      water:hitWater,edge:hitEdge,x:+c.x.toFixed(1),z:+c.z.toFixed(1)});
    if(rel2>3.0){
      var hx2=c.x+Math.sin(c.yaw)*2.0, hz2=c.z+Math.cos(c.yaw)*2.0;
      impactFx(c,hx2,hz2,rel2/20);
      camShake(rel2);
      crashSfx(rel2/18);
    }
    c.v*=-0.22;
    if(c.bike&&rel2>3.2){bikeFall(c);return;}
  }else{c.x=nx;c.z=nz;}
  P.x=c.x;P.z=c.z;P.ry=c.yaw;P.baseY=groundY(c.x,c.z);P.jy=0;P.air=false;P.y=P.baseY;P.sp=Math.abs(c.v);
  if(Math.abs(c.v)<0.05)c.v=0;
}

