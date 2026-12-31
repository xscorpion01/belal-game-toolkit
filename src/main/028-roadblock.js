/* ============================ roadblock ============================ */
/* A block is a place, not a timer: probe ahead along his heading, snap the probe to the
   nearest grid road, refuse the snap when the road bends away, then straddle the road so
   the cruisers cover both lanes instead of parking in one. */
var RB={on:null,cool:0,every:18};
function rbRoadAt(x,z){
  var nx=Math.round(x/SP)*SP, nz=Math.round(z/SP)*SP;
  var dx=Math.abs(x-nx), dz=Math.abs(z-nz);
  if(dx<=dz&&dx<=RW*0.9)return {x:nx,z:z,alongX:false};
  if(dz<dx&&dz<=RW*0.9)return {x:x,z:nz,alongX:true};
  return null;
}
function planRoadblock(dist){
  var fx=Math.sin(P.ry), fz=Math.cos(P.ry);
  for(var k=0;k<8;k++){
    var d=dist+k*14;
    var px=P.x+fx*d, pz=P.z+fz*d;
    if(Math.abs(px)>SPAN-24||Math.abs(pz)>SPAN-24)continue;
    var r=rbRoadAt(px,pz); if(!r)continue;
    /* a block on the crossing itself is a block in the middle of a junction: skip it */
    var gx=Math.abs(r.x-Math.round(r.x/SP)*SP), gz=Math.abs(r.z-Math.round(r.z/SP)*SP);
    if(gx<RW&&gz<RW)continue;
    if(blocked(r.x,r.z,2.4))continue;
    return r;
  }
  return null;
}
function clearRoadblock(){
  if(!RB.on)return;
  /* the officers that manned it go with it */
  for(var k=WANT.cops.length-1;k>=0;k--)if(WANT.cops[k].rb)WANT.cops.splice(k,1);
  for(var i=0;i<RB.on.cars.length;i++){
    var c=RB.on.cars[i];
    c.dead=1;c.kind='parked';c.parked=true;c.police=false;
  }
  RB.on=null;
}
function spawnRoadblock(){
  var r=planRoadblock(120);
  if(!r)return null;
  var faceYaw=Math.atan2(P.x-r.x,P.z-r.z);
  var off=RW*0.24, list=[];
  for(var i=-1;i<=1;i+=2){
    var cx=r.alongX?r.x:r.x+i*off;
    var cz=r.alongX?r.z+i*off:r.z;
    if(blocked(cx,cz,2.2))continue;
    var c={x:cx,z:cz,yaw:faceYaw,v:0,col:[0.94,0.95,0.98],variant:'sedan',parked:true,rb:true,
           kind:'police',police:true,cruise:0,stuck:0,rev:0,released:1};
    cars.push(c);WANT.police.push(c);list.push(c);
  }
  if(!list.length)return null;
  RB.on={x:r.x,z:r.z,cars:list,man:0,faceYaw:faceYaw};
  return RB.on;
}

function wantedTick(dt){
  WANT.blink+=dt;
  /* decay when he keeps out of sight */
  var nearCop=1e9;
  for(var i=0;i<WANT.police.length;i++){
    var c=WANT.police[i];
    if(c.dead)continue;
    var d=Math.hypot(c.x-P.x,c.z-P.z);
    if(d<nearCop)nearCop=d;
  }
  if(WANT.heli){var hd=Math.hypot(WANT.heli.x-P.x,WANT.heli.z-P.z);if(hd<nearCop)nearCop=hd;}
  WANT.quiet+=dt;
  if(WANT.heat>0&&WANT.quiet>14&&nearCop>52){
    WANT.heat=Math.max(0,WANT.heat-dt*0.55);
    updStars();
    if(WANT.heat<=0.01){WANT.heat=0;WANT.stars=0;showStars();clearPolice();}
  }
  if(!WANT.stars)return;
  /* how many cars are out */
  var want=WANT.stars<=1?1:(WANT.stars===2?2:(WANT.stars===3?3:4));
  var alive=0;
  for(var j=0;j<WANT.police.length;j++)if(!WANT.police[j].dead)alive++;
  WANT.spawnT=(WANT.spawnT||0)+dt;
  if(alive<want&&WANT.spawnT>1.1){WANT.spawnT=0;makePolice();}
  /* a block from three stars up: ahead of him, on a road, and never more than one */
  RB.cool-=dt;
  if(WANT.stars>=3&&!RB.on&&RB.cool<=0)RB.cool=spawnRoadblock()?RB.every:3;
  if(RB.on){
    var rbd=Math.hypot(RB.on.x-P.x,RB.on.z-P.z);
    if(!WANT.stars||rbd>260){clearRoadblock();}
    else if(!RB.on.man&&rbd<55){
      /* the officers come out when he is close enough for them to be a threat */
      for(var q=0;q<2&&q<RB.on.cars.length;q++){
        var base=RB.on.cars[q];
        var bx=base.x-Math.sin(RB.on.faceYaw)*2.4, bz=base.z-Math.cos(RB.on.faceYaw)*2.4;
        if(!blocked(bx,bz,0.5))WANT.cops.push({x:bx,z:bz,yaw:RB.on.faceYaw,down:0,ph:0,rb:1});
      }
      RB.on.man=1;
    }
  }
  /* pursuit */
  for(var k=0;k<WANT.police.length;k++){
    var pc=WANT.police[k];
    if(pc.dead||pc.kind!=='police'||pc.parked)continue;
    var dx=P.x-pc.x, dz=P.z-pc.z, dd=Math.hypot(dx,dz);
    /* box him in: far out, aim at a point ahead of him and off to one side, so the cruisers
       converge from both sides instead of queueing behind his bumper */
    var fw=(k%2)?1:-1;
    var bx=P.x+Math.sin(P.ry)*4+Math.cos(P.ry)*6.5*fw-pc.x;
    var bz=P.z+Math.cos(P.ry)*4-Math.sin(P.ry)*6.5*fw-pc.z;
    var wantYaw=(dd<7)?Math.atan2(dx,dz):Math.atan2(bx,bz);
    var diff=((wantYaw-pc.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;
    var turn=2.6*dt;
    pc.yaw+=clamp(diff,-turn,turn);
    var target=dd>14?26:(dd>8?14:0);
    if(pc.rev>0){pc.rev-=dt;pc.v=-8;}
    else pc.v=lerp(pc.v,target,1-Math.pow(0.05,dt));
    var nx=pc.x+Math.sin(pc.yaw)*pc.v*dt, nz=pc.z+Math.cos(pc.yaw)*pc.v*dt;
    if(blocked(nx,nz,1.6)||Math.abs(nx)>SPAN+26||Math.abs(nz)>SPAN+26){
      pc.stuck+=dt;
      if(pc.stuck>0.3){pc.rev=0.9;pc.stuck=0;pc.yaw+=1.3;}
      pc.v*=0.3;
    }else{pc.x=nx;pc.z=nz;pc.stuck=0;}
    /* watchdog: if a cruiser has not closed the gap in four seconds it is wedged somewhere
       off screen, so put it back on a clear approach instead of losing the chase */
    pc.wd=(pc.wd||0)+dt;
    if(pc.wd>4){
      var wasD=(pc.lastD===undefined)?1e9:pc.lastD;
      if(dd>wasD-2.0&&dd>26){
        var sp3=policeSpawnPoint();
        if(sp3){pc.x=sp3.x;pc.z=sp3.z;pc.yaw=sp3.yaw;pc.v=0;pc.rev=0;}
      }
      pc.lastD=dd;pc.wd=0;
    }
  }
  /* a cruiser that has stopped near him lets its officers out */
  for(var k3=0;k3<WANT.police.length;k3++){
    var pc3=WANT.police[k3];
    if(pc3.dead||pc3.kind!=='police'||pc3.released)continue;
    if(Math.hypot(pc3.x-P.x,pc3.z-P.z)<20&&Math.abs(pc3.v)<6&&WANT.cops.length<WANT.stars*2)spawnFootCop(pc3);
  }
  updFootCops(dt);
  /* the helicopter from 3 stars up */
  if(WANT.stars>=3){
    if(!WANT.heli)WANT.heli={x:P.x+Math.sin(P.ry)*26,z:P.z+Math.cos(P.ry)*26,y:13,yaw:P.ry+Math.PI,rot:0};
    var h=WANT.heli;
    var fx0=Math.sin(P.ry)*19, fz0=Math.cos(P.ry)*19;
    h.x=lerp(h.x,P.x+fx0,1-Math.pow(0.45,dt));
    h.z=lerp(h.z,P.z+fz0,1-Math.pow(0.45,dt));
    h.rot+=dt*22;
    h.yaw=Math.atan2(P.x-h.x,P.z-h.z);
  }else if(WANT.heli){WANT.heli=null;}
}
function drawPoliceBits(){
  var on=Math.floor(WANT.blink*6)%2;
  for(var i=0;i<WANT.police.length;i++){
    var c=WANT.police[i];
    if(c.dead)continue;
    var y=groundY(c.x,c.z), cy=Math.cos(c.yaw), sy=Math.sin(c.yaw);
    /* the sedan roof tops out at 1.17, so the bar sits ON it instead of floating 0.37 m
       above the car. the two lamps are side by side across the roof (offset along the
       car's own width axis) and flash red then blue; the old pair were offset along world
       x with no rotation, and their 0.9 specular washed both into one lavender block. */
    /* the roof's flat runs z -0.84..0.22 with its top at 1.171, so the bar is centred at
       z -0.42 and its base sits 3 mm into the roof. it used to sit at the car's centre,
       where its front edge hung over the windscreen and read as floating. */
    var bx=c.x-sy*0.42, bz=c.z-cy*0.42;
    DYN.box(bx,y+1.219,bz,0.88,0.09,0.34,c.yaw,0.10,0.10,0.12,0.05);
    var kr=on?1.0:0.30, kb=on?0.30:1.0;
    DYN.box(bx+cy*0.23,y+1.305,bz-sy*0.23,0.36,0.12,0.26,c.yaw,1.00*kr,0.07*kr,0.06*kr,0.0);
    DYN.box(bx-cy*0.23,y+1.305,bz+sy*0.23,0.36,0.12,0.26,c.yaw,0.09*kb,0.24*kb,1.00*kb,0.0);
  }
}
/* ---- foot cops: they get out of a stopped cruiser and come at him on foot ---- */
function spawnFootCop(c){
  var sx2=c.x+Math.cos(c.yaw)*1.6, sz2=c.z-Math.sin(c.yaw)*1.6;
  if(blocked(sx2,sz2,0.5)){sx2=c.x;sz2=c.z;}
  WANT.cops.push({x:sx2,z:sz2,yaw:c.yaw,down:0,ph:0});
  c.released=1;
}
function updFootCops(dt){
  for(var i=WANT.cops.length-1;i>=0;i--){
    var q=WANT.cops[i];
    var dx=P.x-q.x, dz=P.z-q.z, d=Math.hypot(dx,dz)||1;
    if(d>85||!WANT.stars){WANT.cops.splice(i,1);continue;}
    if(q.down>0){q.down-=dt;continue;}
    if(d>1.15){
      var sp2=3.5, nx=q.x+dx/d*sp2*dt, nz=q.z+dz/d*sp2*dt;
      if(!blocked(nx,nz,0.45)){q.x=nx;q.z=nz;}
      else if(!blocked(q.x+dz/d*sp2*dt,q.z-dx/d*sp2*dt,0.45)){q.x+=dz/d*sp2*dt;q.z-=dx/d*sp2*dt;}
      q.ph+=dt*9;
    }
    q.yaw=Math.atan2(dx,dz);
  }
}
function drawCops(){
  for(var i=0;i<WANT.cops.length;i++){
    var q=WANT.cops[i], y=groundY(q.x,q.z);
    if(q.down>0){
      downedBody(q.x,q.z,y,q.yaw,[0.13,0.16,0.28],[0.86,0.68,0.54],[0.10,0.08,0.06],[0.09,0.09,0.11],0);
      continue;
    }
    drawHeroAt(q.x,y,q.z,q.yaw,{tee:[0.16,0.22,0.44],teeD:[0.12,0.17,0.35],teeL:[0.22,0.29,0.54],
      trou:[0.13,0.14,0.18],trouD:[0.10,0.11,0.14],shoe:[0.08,0.08,0.10],shoeD:[0.05,0.05,0.07],
      hair:[0.13,0.10,0.08],hairL:[0.18,0.14,0.11],skin:[0.88,0.71,0.57],skinD:[0.80,0.63,0.50],skinL:[0.94,0.78,0.64]});
    DYN.box(q.x,y+1.80,q.z,0.26,0.09,0.27,q.yaw,0.10,0.14,0.30,0.25);
    DYN.box(q.x+Math.sin(q.yaw)*0.15,y+1.76,q.z+Math.cos(q.yaw)*0.15,0.24,0.05,0.14,q.yaw,0.06,0.09,0.22,0.25);
    shadowAt(q.x,q.z,0.8,0.8);
  }
}
function drawHeli(){
  var h=WANT.heli; if(!h)return;
  var cy=Math.cos(h.yaw), sy=Math.sin(h.yaw), y=h.y;
  /* body + cabin */
  DYN.box(h.x,y,h.z,3.2,2.2,5.4,h.yaw,0.20,0.24,0.32,0.30);
  DYN.box(h.x+sy*2.0,y-0.1,h.z+cy*2.0,2.6,1.7,2.0,h.yaw,0.24,0.34,0.46,0.45);
  DYN.box(h.x+sy*2.1,y-0.15,h.z+cy*2.1,1.5,0.9,0.5,h.yaw,0.10,0.16,0.26,0.6);
  /* tail boom + fin + tail rotor */
  DYN.box(h.x-sy*4.6,y+0.2,h.z-cy*4.6,0.55,0.55,5.4,h.yaw,0.22,0.26,0.34,0.25);
  DYN.box(h.x-sy*7.1,y+0.85,h.z-cy*7.1,0.28,1.9,1.1,h.yaw,0.26,0.32,0.42,0.2);
  DYN.box(h.x-sy*7.1,y+0.85,h.z-cy*7.1,0.12,0.16,2.1,h.yaw+0.6,0.14,0.16,0.20,0.3);
  /* skids */
  DYN.box(h.x+sy*0.9,y-0.95,h.z+cy*0.9,0.16,0.14,2.8,h.yaw,0.12,0.13,0.16,0.2);
  DYN.box(h.x-sy*0.9,y-0.95,h.z-cy*0.9,0.16,0.14,2.8,h.yaw,0.12,0.13,0.16,0.2);
  DYN.box(h.x,y-0.85,h.z,1.9,0.12,0.3,h.yaw,0.14,0.15,0.18,0.2);
  /* main rotor */
  var a=h.rot, L=6.0;
  DYN.box(h.x+Math.cos(a)*L,y+1.35,h.z+Math.sin(a)*L,L*2,0.10,0.26,a,0.10,0.11,0.14,0.3);
  DYN.box(h.x-Math.cos(a)*L,y+1.35,h.z-Math.sin(a)*L,L*2,0.10,0.26,a,0.10,0.11,0.14,0.3);
  DYN.box(h.x,y+1.25,h.z,0.55,0.35,0.55,a,0.28,0.30,0.34,0.3);
  /* flashing belly lights + searchlight */
  var on=Math.floor(WANT.blink*6)%2;
  DYN.box(h.x-sy*0.7,y-0.6,h.z-cy*0.7,0.5,0.3,0.5,h.yaw,on?1.0:0.30,on?0.2:0.2,on?0.2:1.0,0.9);
  DYN.box(h.x+sy*0.7,y-0.6,h.z+cy*0.7,0.5,0.3,0.5,h.yaw,on?0.3:1.0,on?0.2:0.2,on?1.0:0.2,0.9);
  DYN.box(h.x,y-0.95,h.z,0.7,0.3,0.7,h.yaw,1.0,0.97,0.74,0.95);
  /* light pool under it + a bright spot on him */
  var gy=groundY(h.x,h.z);
  DYN.box(h.x,gy+0.05,h.z,5.0,0.03,5.0,0,1.0,0.96,0.72,0.35);
  DYN.box(h.x,gy+0.07,h.z,2.8,0.03,2.8,0,1.0,0.99,0.88,0.5);
  DYN.box(P.x,groundY(P.x,P.z)+0.05,P.z,1.8,0.03,1.8,0,1.0,0.99,0.88,0.5);
}
