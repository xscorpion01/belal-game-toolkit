/* ============================ chaos: attack, reactions, car damage ============================ */
STR.ar.smokeG='قنبلة دخان';STR.en.smokeG='Smoke bomb';
STR.ar.stunG='قنبلة صوت';STR.en.stunG='Pop grenade';
STR.ar.rocket='صاروخ كرتون';STR.en.rocket='Toy rocket';
STR.ar.punch='لكمة';STR.en.punch='Punch';
STR.ar.hit='خبطته';STR.en.hit='Bumped it';
STR.ar.wreck='العربية باظت';STR.en.wreck='The car is wrecked';

WPN.push({k:'smokeG',col:'#9aa7bd',ic:'<circle cx="12" cy="12" r="7.4"/><circle cx="9.4" cy="9.4" r="2.2" fill="#0b1120"/>'},
         {k:'stunG',col:'#facc15',ic:'<path d="M12 2.2 9.2 11H13l-1 10.8L19 9.6h-4l1-7.4z"/>'},
         {k:'rocket',col:'#ef4444',ic:'<path d="M12 2.4c3 3.2 4.2 7 4.2 10.2v2.6L12 18.6l-4.2-3.4v-2.6C7.8 9.4 9 5.6 12 2.4z"/><path d="M8.6 18.8 6 22.4h12l-2.6-3.6z"/>'});

var ATK={cool:0,rockets:[]};
var carBaseDraw=null;
var FX=[];

function fxAdd(x,y,z,vx,vy,vz,life,size,r,g,b,grav){
  if(FX.length>260)return;
  FX.push({x:x,y:y,z:z,vx:vx,vy:vy,vz:vz,l:life,ml:life,s:size,c:[r,g,b],g:grav||0});
}
function fxUpdate(dt){
  for(var i=FX.length-1;i>=0;i--){
    var p=FX[i];
    p.l-=dt;
    if(p.l<=0){FX.splice(i,1);continue;}
    p.vy-=p.g*dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.y<0.1){p.y=0.1;p.vy*=-0.3;p.vx*=0.7;p.vz*=0.7;}
  }
}
/* every particle is a quad turned to face the camera, with the soft round puff on it.
   it grows as it ages and fades out at the end of its life, so smoke reads as smoke and
   flame reads as flame instead of a cube. */
var PARTFOG=[0.72,0.78,0.86];
function pushBillboard(x,y,z,s,r,g,b,a){
  if(PARTN+48>PARTB.length)return;
  var dx=cam.ex-x, dz=cam.ez-z;
  var L=Math.sqrt(dx*dx+dz*dz)||1;
  var rx=dz/L*0.5*s, rz=-dx/L*0.5*s;      /* right vector on the ground plane */
  var uy=0.5*s;
  var a2=PARTB, o=PARTN;
  /* two triangles: (-r,-u)(+r,-u)(+r,+u) / (-r,-u)(+r,+u)(-r,+u) */
  var P=[[-1,-1,0,1],[1,-1,1,1],[1,1,1,0],[-1,-1,0,1],[1,1,1,0],[-1,1,0,0]];
  for(var i=0;i<6;i++){
    var q=P[i];
    a2[o++]=x+rx*q[0]; a2[o++]=y+uy*q[1]; a2[o++]=z+rz*q[0];
    a2[o++]=q[2]; a2[o++]=q[3];
    a2[o++]=r; a2[o++]=g; a2[o++]=b; a2[o++]=a;
  }
  PARTN=o;
}
/* ---------- the nitro flame: one continuous cone, not a stack of blocks ---------- */
var FLAME={on:false,x:0,y:0,z:0,yaw:0,len:3.2,r:0.62};
function pushVert(x,y,z,r,g,b,a){
  if(PARTN+9>PARTB.length)return;
  var o=PARTN;
  PARTB[o++]=x;PARTB[o++]=y;PARTB[o++]=z;
  PARTB[o++]=0.5;PARTB[o++]=0.5;
  PARTB[o++]=r;PARTB[o++]=g;PARTB[o++]=b;PARTB[o++]=a;
  PARTN=o;
}
function flameCol(t){
  /* THREE stops, not seven: a hot pale core at the nozzle, deep orange through the body, and an
     ember orange-red at the tip. it used to run white-yellow, amber, orange, red, dark red and a
     near-black tail, which at speed read as a rainbow with black smoke in it. real exhaust flame
     is one colour family, brightest where it leaves the pipe. */
  var K=[[1.00,0.97,0.84],[1.00,0.62,0.14],[0.86,0.30,0.05]];
  var f=Math.min(0.999,t)*(K.length-1), i=f|0, u=f-i;
  var a=K[i], b=K[Math.min(K.length-1,i+1)];
  return [a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u, a[2]+(b[2]-a[2])*u];
}
function drawFlameCone(){
  if(!FLAME.on)return;
  var N=13, SEG=10;
  var cy=Math.cos(FLAME.yaw), sy=Math.sin(FLAME.yaw);
  var fx2=sy, fz=cy;                       /* forward */
  var R=FLAME.r, L=FLAME.len;
  var ring=[];                              /* ring[i] = array of [x,y,z,cr,cg,cb,a] */
  for(var i=0;i<=N;i++){
    var t=i/N;
    /* widest just behind the nozzle, then a taper to nothing at the tip */
    var shape=Math.pow(1-t,1.15)*(0.58+0.48*Math.sin(Math.PI*Math.min(1,t*1.9)));
    var wob=0.88+Math.random()*0.24;        /* per-frame irregularity */
    var rr=Math.max(0.02,R*shape*wob);
    var cc=flameCol(t);
    var al=Math.pow(1-t,0.75)*0.95*(0.92+Math.random()*0.16);
    var ax=FLAME.x-fx2*(t*L), az=FLAME.z-fz*(t*L);
    var ay=FLAME.y-t*0.14+(Math.random()-0.5)*0.02;
    var arr=[];
    for(var j=0;j<SEG;j++){
      var ang=j/SEG*Math.PI*2+Math.random()*0.05;
      arr.push([ax+Math.cos(ang)*rr, ay+Math.sin(ang)*rr*0.92, az+Math.sin(ang)*rr*0.6,
        cc[0],cc[1],cc[2],al]);
    }
    ring.push(arr);
  }
  for(var i2=0;i2<N;i2++){
    for(var j2=0;j2<SEG;j2++){
      var j3=(j2+1)%SEG;
      var a0=ring[i2][j2], a1=ring[i2][j3], b0=ring[i2+1][j2], b1=ring[i2+1][j3];
      pushVert(a0[0],a0[1],a0[2],a0[3],a0[4],a0[5],a0[6]);
      pushVert(a1[0],a1[1],a1[2],a1[3],a1[4],a1[5],a1[6]);
      pushVert(b1[0],b1[1],b1[2],b1[3],b1[4],b1[5],b1[6]);
      pushVert(a0[0],a0[1],a0[2],a0[3],a0[4],a0[5],a0[6]);
      pushVert(b1[0],b1[1],b1[2],b1[3],b1[4],b1[5],b1[6]);
      pushVert(b0[0],b0[1],b0[2],b0[3],b0[4],b0[5],b0[6]);
    }
  }
}
function fxDraw(){
  drawPoliceBits();drawCops();drawHeli();
  PARTN=0;
  for(var i=0;i<FX.length;i++){
    var p=FX[i],k=p.l/p.ml;                 /* k: 1 at birth, 0 at death */
    var s=p.s*(0.55+1.25*(1-k));            /* grows as it ages */
    var a=Math.min(1,k*2.2)*0.62;           /* quick fade in, then fade out; low peak so they blend */
    /* buoyant puffs (negative gravity) are the tyre smoke: they fade out with height as well,
       so the plume dissolves into the air instead of ending as a grey blob on the ground */
    if(p.g<0)a*=Math.max(0,Math.min(1,1-(p.y-0.7)/4.4));
    pushBillboard(p.x,p.y,p.z,s,p.c[0],p.c[1],p.c[2],a);
  }
  drawFlameCone();
}
function puff(x,y,z,n,size,r,g,b,spread,up,life,grav){
  for(var i=0;i<n;i++){
    fxAdd(x+rnd(-0.35,0.35),y+rnd(-0.2,0.5),z+rnd(-0.35,0.35),
      rnd(-spread,spread),rnd(up*0.4,up),rnd(-spread,spread),
      life*rnd(0.7,1.25),size*rnd(0.7,1.35),r,g,b,grav===undefined?1.4:grav);
  }
}

/* ---------------- pedestrians: walk / flee / return / down / get up ---------------- */
function pedFlee(pd){
  if(pd.mode==='down')return;
  pd.mode='flee'; pd.fleeT=0;
}
/* a pedestrian has health. a hit knocks them down, they get up, they come back at him, and
   enough hits put them down for good. cartoon: no blood, they go down and stay down. */
function pedKnock(pd,power,fx0,fz0,dmg){
  if(pd.hp===undefined)pd.hp=3;
  if(pd.mode==='dead')return;
  pd.hp-=(dmg===undefined?1:dmg);
  var dx=pd.x-fx0, dz=pd.z-fz0, l=Math.hypot(dx,dz)||1;
  pd.ph=0;
  if(pd.hp<=0){pd.mode='dead';pd.downT=1e9;if(typeof commitCrime==='function')commitCrime('kill_ped');pd.kx=dx/l*power*0.5;pd.kz=dz/l*power*0.5;pd.yaw=Math.atan2(-dx,-dz);return;}
  pd.mode='down'; pd.downT=1.5+power*0.24; pd.kx=dx/l*power; pd.kz=dz/l*power;
  /* he stumbles backwards facing the man who hit him, not feet first in the direction he
     happened to be walking: the model's forward is (sin yaw, cos yaw), and (dx,dz) points away
     from the hit, so the yaw that faces the hit is the opposite of it. */
  pd.yaw=Math.atan2(-dx,-dz);
  pd.angry=1;
}
var pedFrame=0;
function chaosPeds(dt){
  pedFrame++;
  var armed=EQUIPPED>0;
  var _t0=(typeof performance!=='undefined')?performance.now():0;
  ACT.pedsTotal=peds.length; ACT.peds=0;
  for(var i=0;i<peds.length;i++){
    var pd=peds[i];
    if(pd.hold)continue;   /* debug: a person pinned in place for a close-up */
    if(pd.mode==='gone')continue;   /* the corner is cleared: they are not in the world */
    if(!pd.mode)pd.mode='walk';
    var d=Math.hypot(pd.x-P.x,pd.z-P.z);
    if(pd.mode==='gang'){
      /* hunched on the corner, shifting their weight, until he steps into their ground */
      pd.ph+=dt*1.3;
      if(!INDOOR&&d<18){pd.mode='fight';pd.swingT=rnd(0.15,0.9);}
      continue;
    }
    if(pd.mode==='calling'){
      /* on the phone: he stops and talks, then goes back to walking when the call connects */
      pd.ph+=dt*2.2;
      continue;
    }
    if(pd.mode==='walk'){
      // Walkers outside interaction range run one in four frames, but keep
      // the time between updates. Story actors and fights stay full rate.
      if(d>90&&((pedFrame+i)&3)){pd.waitDt=(pd.waitDt||0)+dt;continue;}
      ACT.peds++;
      var elapsed=dt+(pd.waitDt||0);
      pd.waitDt=0;
      var previous=pd.t;
      pd.t+=pd.dir*pd.v*elapsed;
      var r=pedPos(pd);
      if(blocked(r[0],r[1],.42)||(d<35&&carBlocks(r[0],r[1],.36))){
        pd.t=previous;pd.dir=-pd.dir;pd.yaw+=Math.PI;
      }else{
        pd.ph+=elapsed*6.5;
        pd.x=r[0];pd.z=r[1];pd.yaw=r[2]+(pd.dir<0?Math.PI:0);
      }
      if(!INDOOR&&armed&&d<11)pedFlee(pd);
    }else if(pd.mode==='flee'){
      pd.fleeT+=dt; pd.ph+=dt*13;
      var ax=pd.x-P.x, az=pd.z-P.z, al=Math.hypot(ax,az)||1;
      var nx=pd.x+ax/al*3.9*dt, nz=pd.z+az/al*3.9*dt;
      if(!blocked(nx,nz,0.45)){pd.x=nx;pd.z=nz;}
      else if(!blocked(pd.x+az/al*3.9*dt,pd.z-ax/al*3.9*dt,0.45)){pd.x+=az/al*3.9*dt;pd.z-=ax/al*3.9*dt;}
      pd.yaw=Math.atan2(ax,az);
      if(pd.fleeT>7.5&&d>16)pd.mode='return';
    }else if(pd.mode==='return'){
      pd.ph+=dt*7;
      var pp=pedPos(pd), bx=pp[0]-pd.x, bz=pp[1]-pd.z, bl=Math.hypot(bx,bz);
      if(bl<0.6){pd.mode='walk';continue;}
      pd.x+=bx/bl*2.6*dt; pd.z+=bz/bl*2.6*dt; pd.yaw=Math.atan2(bx,bz);
      if(!INDOOR&&armed&&d<9)pedFlee(pd);
    }else if(pd.mode==='down'){
      pd.downT-=dt;
      pd.x+=pd.kx*dt; pd.z+=pd.kz*dt;
      pd.kx*=Math.pow(0.02,dt); pd.kz*=Math.pow(0.02,dt);
      if(pd.downT<=0){pd.mode='getup'; pd.upT=0.7;}
    }else if(pd.mode==='getup'){
      pd.upT-=dt;
      if(pd.upT<=0){
        /* someone he has hit gets up and comes back at him, so the fight is a fight */
        if(pd.angry&&!INDOOR&&d<42){pd.mode='fight';pd.swingT=0.5;}
        else{pd.mode='flee'; pd.fleeT=0;}
      }
    }else if(pd.mode==='fight'){
      pd.ph+=dt*7;
      var fx=pd.x-P.x, fz=pd.z-P.z, fl=Math.hypot(fx,fz)||1;
      if(fl>1.45){var gsp=pd.gang?3.9:3.4; var sx=pd.x-fx/fl*gsp*dt, sz=pd.z-fz/fl*gsp*dt;
        if(!blocked(sx,sz,0.45)){pd.x=sx;pd.z=sz;}}
      /* fx,fz points from the player TO the ped, and the model's forward is (sin yaw, cos yaw),
         so yaw=atan2(fx,fz) turned his face away from the man he was walking at: he retreated
         feet first. he faces the player now, which is also the way he is moving. */
      pd.yaw=Math.atan2(-fx,-fz);
      pd.swingT=(pd.swingT||0)-dt;
      if(fl<1.7&&pd.swingT<=0){
        pd.swingT=pd.knife?1.05:1.25;
        hurtPlayer(pd.knife?13:6);   /* a knife is a real weapon: 13 a swing, not a shove */
        puff(pd.x,P.y+1.15,pd.z,4,0.10,1.0,0.95,0.9,0.5,0.3,0.2,0.1);
      }
      if(fl>24)pd.mode='return';
    }else if(pd.mode==='dead'){
      pd.x+=pd.kx*dt; pd.z+=pd.kz*dt; pd.kx*=Math.pow(0.02,dt); pd.kz*=Math.pow(0.02,dt);
    }
  }
  if(_t0)ACT.pedMs=performance.now()-_t0;
}
/* the corner empties when they are all down, and fills again three minutes later */
function gangTick(dt){
  if(!GANG.members.length)return;
  var up=0;
  for(var i=0;i<GANG.members.length;i++){
    var m=GANG.members[i];
    /* only a man who is down for good counts: getting up again is not being cleared */
    if(m.mode!=='dead'&&m.mode!=='gone')up++;
  }
  if(!GANG.cleared&&up===0){
    GANG.cleared=1;GANG.cool=180;
    for(var j=0;j<GANG.members.length;j++)GANG.members[j].mode='gone';
  }
  if(GANG.cleared){
    GANG.cool-=dt;
    if(GANG.cool<=0){
      GANG.cleared=0;
      for(var k=0;k<GANG.members.length;k++){
        var g=GANG.members[k];
        g.mode='gang';g.hp=4;g.angry=1;g.downT=0;g.swingT=0;
        g.x=GANG.corner.x+Math.cos(k)*rnd(0.7,2.6);
        g.z=GANG.corner.z+Math.sin(k)*rnd(0.7,2.6);
      }
    }
  }
}
/* ---------------- the lying body ----------------
   One deliberate pose, shared by knocked-down peds and downed officers. Every part sits on
   the same ground plane (base at y+0.02) inside one silhouette: pelvis, torso, chest, neck,
   a head turned to one side with the hair on the skull, two arms with elbows and hands, two
   legs with knees and shoes. The old version was a scatter of loose boxes that read as a
   pile of crates at 3x. */
function downedBody(x,z,y,yaw,C,skinC,hairC,shoeC,lift){
  var cy=Math.cos(yaw), sy=Math.sin(yaw), up=lift||0;
  var skin=skinC||[0.88,0.71,0.57], hair=hairC||[0.16,0.12,0.09], shoe=shoeC||[0.13,0.13,0.16];
  var sh=[C[0],C[1],C[2]], pt=[C[0]*0.76,C[1]*0.76,C[2]*0.80];
  function B(lx,lz,ang,sx,sy2,sz,r,g,b,sp,yb){
    var a=yaw+ang;
    DYN.box(x+lx*cy+lz*sy, y+up+(yb||0)+sy2*0.5+0.02, z-lx*sy+lz*cy, sx,sy2,sz, a, r,g,b,
      sp===undefined?0.10:sp);
  }
  function S(jx,jz,ang,len,wid,hgt,r,g,b,sp){
    var dx2=Math.sin(ang)*len, dz2=Math.cos(ang)*len;
    B(jx+dx2*0.5, jz+dz2*0.5, ang, wid, hgt, len, r,g,b, sp);
    return [jx+dx2, jz+dz2];
  }
  /* trunk, the head end toward +z */
  B(0,-0.04,0, 0.40,0.26,0.34, pt[0],pt[1],pt[2],0.12);
  B(0,0.26,0, 0.44,0.28,0.36, sh[0],sh[1],sh[2],0.10);
  B(0,0.56,0, 0.48,0.26,0.24, sh[0],sh[1],sh[2],0.10);
  B(0,0.68,0, 0.24,0.20,0.24, skin[0],skin[1],skin[2],0.14);
  /* head turned to his left, hair lying on the skull */
  B(0.04,0.80,0.55, 0.23,0.23,0.23, skin[0],skin[1],skin[2],0.14);
  B(-0.01,0.79,0.55, 0.21,0.09,0.21, hair[0],hair[1],hair[2],0.10,0.14);
  /* arms: shoulder -> elbow -> wrist -> hand */
  for(var s2=-1;s2<=1;s2+=2){
    var e=S(s2*0.25,0.55, s2*1.05, 0.32,0.14,0.15, sh[0],sh[1],sh[2],0.10);
    var w=S(e[0],e[1], s2*1.95, 0.30,0.13,0.14, sh[0],sh[1],sh[2],0.10);
    B(w[0],w[1], s2*1.95, 0.13,0.12,0.16, skin[0],skin[1],skin[2],0.14);
  }
  /* legs: hip -> knee -> ankle -> shoe, splayed in a clear V */
  for(var s3=-1;s3<=1;s3+=2){
    var k2=S(s3*0.12,-0.20, Math.PI-s3*0.18, 0.44,0.18,0.20, pt[0],pt[1],pt[2],0.10);
    var a2=S(k2[0],k2[1], Math.PI-s3*0.24, 0.42,0.16,0.17, pt[0],pt[1],pt[2],0.10);
    B(a2[0],a2[1], Math.PI-s3*0.24, 0.17,0.13,0.19, shoe[0],shoe[1],shoe[2],0.25);
  }
  shadowAt(x,z,1.6,1.2);
}
function drawPedChaos(pd){
  var y=groundY(pd.x,pd.z);
  if(pd.mode==='down'||pd.mode==='getup'){
    /* k lifts him off the ground during the getup so he pushes up instead of snapping upright */
    var k=0;
    if(pd.mode==='getup')k=Math.max(0,Math.min(1,1-(pd.upT||0)/0.7));
    downedBody(pd.x,pd.z,y,pd.yaw,pd.col,null,null,null,k*0.55);
    return;
  }
  /* near people are drawn as the jointed box rig (drawPedBody): the CC0 mesh is a male
     low-poly body with one flat tint, which up close reads as a dark faceless figure. far
     people stay the cheap mesh. */
  /* the same lift-out the staged shots use: a body this close to the lens is a slab in the frame,
     and this pass had no near test at all, which is how a cube-headed mesh figure stood a metre
     from the camera in seven frames. */
  var dcx=pd.x-cam.ex, dcz=pd.z-cam.ez;
  if(pd.mode==='gone')return;
  var _subj=(typeof QP!=='undefined'&&QP.cast)?QP.cast[(QP.who==='app')?'yazan':QP.who]:null;
  if(typeof QP!=='undefined'&&QP.on&&pd!==_subj&&(dcx*dcx+dcz*dcz)<12.25)return;
  var near=(dcx*dcx+dcz*dcz)<420;
  if(near){ drawPedBody(pd,y); }
  else{
    var mode=(pd.mode==='flee'||pd.mode==='return'||pd.mode==='getup')?'run':'walk';
    pushMesh('char_man',pd.x,y,pd.z,pd.yaw,(pd.sz||1),pd.col,(pd.tint||0.42),charFrame(mode,(pd.ph*3.2)|0));
  }
  /* the oval is drawn centrally, from drawPlayer, because this path's quads never reached the
     frame; a second call here would stack two shadows on the same body. */
}

/* ---------------- impact response ---------------- */
/* sparks, dust and a dent at the point of contact; the camera jolt lives in the loop */
function impactFx(c,px,pz,strength){
  var s=Math.max(0.12,Math.min(1,strength));
  /* there is no auCrash in this file and there never was: the call sat behind a typeof guard, so
     it silently did nothing and every crash in the game has been mute. the sound already exists
     as a case in auSound, so the call goes to the player that is actually defined. */
  if(typeof auPlay==='function')auPlay('crash');
  var y=groundY(px,pz)+0.55;
  /* a short bright flash first, so the hit reads even at phone size on a single frame */
  fxAdd(px,y,pz,0,0,0,0.12+s*0.06,0.90+s*0.70,1.0,0.92,0.60,0);
  fxAdd(px,y,pz,0,0,0,0.20+s*0.10,0.52+s*0.40,1.0,0.72,0.24,0);
  var n=Math.round(8+s*14);
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2, sp=2.4+s*6.0;
    fxAdd(px+rnd(-0.2,0.2), y+rnd(-0.2,0.3), pz+rnd(-0.2,0.2),
      Math.cos(a)*sp*rnd(0.4,1.0), rnd(0.7,3.0)*s+0.4, Math.sin(a)*sp*rnd(0.4,1.0),
      rnd(0.26,0.50)+s*0.16, rnd(0.09,0.16)+s*0.05, 1.0,0.84,0.40, 6.5);
  }
  puff(px,y,pz,Math.round(2+s*4),0.16+s*0.10,0.58,0.58,0.60,1.4+s*1.6,0.7,0.5+s*0.3,0.7);
  if(c)carDamage(c,Math.min(0.09,0.012+s*0.05));
}
/* ---------------- car damage ---------------- */
function carDamage(c,amt){
  if(!c||c.dead)return;
  c.dmg=Math.min(1,(c.dmg||0)+amt);
  if(!c.dents)c.dents=[];
  if(c.dents.length<18){
    var side=Math.random()<0.5?1:-1;
    /* flank only: a nose or tail patch has no flat panel to sit on, and it was the other
       half of the floating-box bug */
    c.dents.push({f:rnd(-1.45,1.45),s:side,y:rnd(0.42,0.78),sz:rnd(0.26,0.44)});
  }
  if(c.dmg>=1)explodeCar(c);
}
function explodeCar(c){
  if(c.dead)return;
  c.dead=true; c.v=0;
  var y=groundY(c.x,c.z)+0.7;
  fxAdd(c.x,y+0.5,c.z,0,0,0,0.16,1.9,1.0,0.92,0.45,0);
  puff(c.x,y,c.z,60,0.17,1.0,0.58,0.16,7.0,2.6,0.75,2.8);
  puff(c.x,y+0.4,c.z,34,0.14,1.0,0.85,0.32,5.0,2.2,0.6,2.2);
  puff(c.x,y,c.z,34,0.20,0.26,0.27,0.30,5.4,1.8,2.8,0.5);
  if(P.car===c){forceOnFoot();P.x=c.x+2.4;P.z=c.z+1.4;P.y=groundY(P.x,P.z);
    toast(t('wreck'));}
  if(!P.car&&typeof hurtPlayer==='function'){
    var pd=Math.hypot(P.x-c.x,P.z-c.z);
    if(pd<8.5)hurtPlayer(16+(8.5-pd)*4.2);
  }
  if(c.kind==='traffic'||c.kind==='parked'){
    for(var i=0;i<2;i++){
      var ax=c.x+rnd(-2,2), az=c.z+rnd(-2,2);
      peds.push({p:{cx:ax,cz:az,half:9},t:0,dir:1,v:rnd(1.4,2.0),mode:'flee',fleeT:0,ph:0,
        col:[rnd(0.2,0.9),rnd(0.2,0.9),rnd(0.2,0.9)],sz:rnd(0.92,1.06),tint:0.45,x:ax,z:az,yaw:0});
    }
  }
  c.kind='wreck'; c.parked=true;
  /* remember it, so closing the game does not clean up after him */
  if(typeof WRECKS!=='undefined'){
    WRECKS.push({x:+c.x.toFixed(2),z:+c.z.toFixed(2),yaw:+(c.yaw||0).toFixed(3),variant:c.variant||'sedan'});
    if(WRECKS.length>10)WRECKS.shift();
    if(typeof save==='function')save();
  }
  if(typeof commitCrime==='function')commitCrime('wreck_car');
}
function drawCarChaos(c){
  if(c.dead){
    var y=groundY(c.x,c.z);
    var wy=Math.cos(c.yaw), wx=Math.sin(c.yaw);
    DYN.box(c.x,y+0.46,c.z,1.98,0.90,4.10,c.yaw,0.21,0.17,0.14,0.02);
    DYN.box(c.x,y+0.99,c.z-wy*0.35,1.72,0.62,2.20,c.yaw,0.27,0.23,0.19,0.02);
    DYN.box(c.x,y+0.34,c.z+wy*0.65,1.62,0.44,1.30,c.yaw,0.13,0.11,0.10,0.02);
    DYN.box(c.x+wx*0.90,y+0.62,c.z+wy*0.90,0.10,0.42,2.6,c.yaw,0.42,0.40,0.38,0.02);
    DYN.box(c.x-wx*0.90,y+0.62,c.z-wy*0.90,0.10,0.42,2.6,c.yaw,0.42,0.40,0.38,0.02);
    DYN.box(c.x,y+1.32,c.z,0.9,0.14,1.1,c.yaw,0.30,0.28,0.26,0.02);
    shadowAt(c.x,c.z,2.2,4.4);
    if(Math.random()<0.35)puff(c.x+rnd(-0.25,0.25),y+0.58,c.z+rnd(-0.25,0.25),1,0.17,0.26,0.26,0.28,0.18,0.9,1.7,0.25);
    if(Math.random()<0.10)puff(c.x+rnd(-0.3,0.3),y+0.52,c.z+rnd(-0.3,0.3),1,0.13,1.0,0.52,0.12,0.2,0.8,0.5,0.3);
    return;
  }
  if(carBaseDraw)carBaseDraw(c); else drawCar(c);
  var y2=groundY(c.x,c.z), cy=Math.cos(c.yaw), sy=Math.sin(c.yaw);
  /* ---- wheels: the baked model wheels never turn, so they get a spinning spoke overlay.
     positions and radii were measured out of each model's own vertices (GTA.meshProbe),
     not guessed: front z, rear z, half track x, radius. ---- */
  var WH={
    sedan:[0.74,1.22,-1.28,0.381,0.086], small:[0.775,1.18,-1.07,0.33],
    suv:[0.87,1.42,-1.36,0.40], taxi:[0.75,1.19,-1.32,0.33]
    /* pickup and the truck-bodied van keep their own chunky tyres: their wheel centres
       could not be measured cleanly off the model, and a disc inside a big knobbly tyre
       read worse than the tyre itself, so they are left alone rather than guessed at. */
  };
  var wh=c.corniche?null:WH[c.variant];
  var wroll=c.roll||0;
  var wv=(c.kind==='player')?c.v:((c.v!==undefined)?c.v:0);
  if(wh)wroll+=wv*DT/wh[3];
  c.roll=wroll;
  /* wheels further than this are a few pixels across: skip them and keep the frame budget */
  /* the spinning wheel overlay is GONE for good: a drawn-on tyre can drift out of
     alignment with the baked wheel and showed as a black wedge under the arch.
     the baked wheel is the wheel. */
  /* the flame is placed HERE, in the draw, so it can never lag the car by a frame */
  if(P.car===c&&typeof NIT!=='undefined'&&NIT.on&&NIT.tank>0.02&&c.v>1.5){
    FLAME.on=true;
    FLAME.x=c.x-sy*2.02; FLAME.z=c.z-cy*2.02;
    FLAME.y=y2+0.50; FLAME.yaw=c.yaw;
    FLAME.len=1.30+Math.min(0.40,c.v/130);   /* shorter: it was 2.10-2.85 m, a jet longer than the car */
    FLAME.r=0.22+Math.min(0.09,c.v/220);     /* and narrower, so it reads as flame from a pipe */
  }
  /* NO dent geometry. a dent patch is a flat box, and a flat box cannot follow a curved body
     panel: it z-fights into a speckled band where it lies flush and reads as a separate cube
     where the panel curves away. damage already shows through the body tint (crashDmg), the
     smoke, the fire and the handling, so the boxes are gone for good. */
  /* drift smoke: from the two rear contact patches, by slip angle, not by throttle.
     slip comes from how fast the car is rotating against how fast it is going, so a hard
     turn at speed smokes a little and a handbrake drift smokes a lot. */
  if(P.car===c&&!c.air){
    var spd2=Math.abs(c.v);
    var yr=c._yr||0;                                   /* radians per second, set in updateCar */
    var slip=Math.min(1.6,Math.max(0,Math.abs(yr)*spd2/9));
    if(IN.drift&&spd2>3.0)slip=Math.max(slip,0.55+Math.min(0.45,spd2/40));
    /* hard braking smokes too, and it smokes from the front wheels as well as the back */
    var braking=((+IN.brake)||0)>0.55&&spd2>7.0;
    if((slip>0.30&&spd2>4.0)||braking){
      var amt=braking?Math.max(0.35,Math.min(0.80,spd2/26)):Math.min(1,(slip-0.30)/1.0);
      var nEm=Math.max(4,Math.min(7,Math.round(amt*4.2+DT*30)));
      for(var we=0;we<nEm;we++){
        var side=(we%2)?1:-1;
        /* braking: the two locked wheels at the front; drifting: the two driven wheels at the back */
        var fwd=braking?1.25:-1.20;
        var wx=c.x+cy*0.86*side-sy*fwd, wz=c.z-sy*0.86*side-cy*fwd;
        /* rubber smoke comes off the contact patch and stays low: it is thrown out sideways
           from the tyre and lags behind the car, it does not climb. it used to rise at 1.5-2.5
           m/s with buoyancy on top, so the plume sat above and behind the car and read as a
           speed puff. now it leaves the tyre at 0.2-0.5 m/s upward, spreads outward from the
           wheel and falls back, so it trails along the road from the rear wheels. */
        fxAdd(wx+rnd(-0.10,0.10), y2+0.06+rnd(0,0.06), wz+rnd(-0.10,0.10),
          rnd(-0.22,0.22)-sy*c.v*0.11+cy*side*rnd(0.20,0.70),
          rnd(0.18,0.50),
          rnd(-0.22,0.22)-cy*c.v*0.11-sy*side*rnd(0.20,0.70),
          rnd(1.05,1.55), rnd(0.55,0.95), 0.72,0.73,0.76, 0.30);
      }
    }
  }
  /* exhaust: one small puff from the tailpipe, only while the throttle is open.
     nothing at idle, nothing when parked, nothing from the front of the car. */
  if(P.car===c){
    var thr=(IN.gas>0)?IN.gas:(IN.drift?0:0);
    if(thr>0.04){
      /* emit by time, not by frame, so the puff is the same at 12 fps and 45 */
      if(Math.random()<Math.min(1,(0.18+thr*0.55)*Math.max(0.4,DT*55))){
        var eX=c.x-sy*2.45+cy*0.55, eZ=c.z-cy*2.45-sy*0.55;
        puff(eX,y2+0.46,eZ,1,0.26+0.14*thr,0.66,0.67,0.70,0.12,0.50,0.42,-0.05);
      }
    }
  }
}


/* ================= عرسان الجنة: a gang that holds a corner =================
   He asked for a group that is not scenery: a corner they own, six or seven of them, a knife
   that hurts, and a fight he can lose. They stand hunched until he walks into their ground,
   then they all come at once. When they are all down the corner empties for three minutes. */
var GANG={corner:null,members:[],cleared:0,cool:0};
function gangSpot(){
  /* a free patch of street, searched outward from a point a few blocks from his start, so the
     corner is somewhere he can walk to and never inside a building */
  for(var d=18;d<170;d+=6){
    for(var a=0;a<6.283;a+=0.42){
      var x=Math.cos(a)*d, z=64+Math.sin(a)*d*0.55;
      if(typeof blocked==='function'&&blocked(x,z,1.9))continue;
      return {x:x,z:z};
    }
  }
  return {x:0,z:64};
}
function makeGang(){
  var s=gangSpot(); GANG.corner=s;
  for(var i=0;i<7;i++){
    var a=i/7*6.283;
    var pd={p:{cx:s.x,cz:s.z,half:2},t:0,dir:1,v:0.9,sz:rnd(0.94,1.04),tint:0.45,
      x:s.x+Math.cos(a)*rnd(1.4,3.6), z:s.z+Math.sin(a)*rnd(1.4,3.6), yaw:a+Math.PI,
      ph:Math.random()*6.28, mode:'gang',gang:1,hp:4,cap:1,knife:1,angry:1,
      col:[0.10,0.11,0.13],tr:[0.15,0.18,0.29],
      _look:{skin:[0.90,0.76,0.62],hair:[0.10,0.09,0.08],build:i%2?0:1}};
    peds.push(pd); GANG.members.push(pd);
  }
  for(var b2=0;b2<3;b2++){
    cars.push({x:s.x+Math.cos(b2*2.1+0.7)*4.4,z:s.z+Math.sin(b2*2.1+0.7)*4.4,yaw:b2*2.1,
               v:0,col:[0.17,0.17,0.21],variant:'bike',parked:true,kind:'parked'});
  }
}
/* ---------------- attack ---------------- */
function attackDir(){
  var dx=Math.sin(P.ry), dz=Math.cos(P.ry);
  if(P.car){dx=Math.sin(P.car.yaw);dz=Math.cos(P.car.yaw);}
  return [dx,dz];
}

/* where the reticle is pointing: march the aim line out and stop at the first car, person or
   wall. this is what makes the aim state real instead of a decorative crosshair. */
function aimHit(){
  var dx=Math.sin(P.ry), dz=Math.cos(P.ry), maxT=48;
  for(var t=1.4;t<maxT;t+=0.30){
    var x=P.x+dx*t, z=P.z+dz*t;
    for(var i=0;i<cars.length;i++){
      var c=cars[i];
      if(!c||c.dead||c===P.car)continue;
      if(Math.abs(c.x-x)<1.30&&Math.abs(c.z-z)<1.30)return {x:x,z:z,y:groundY(x,z)+0.95,car:c,t:t};
    }
    for(var j=0;j<peds.length;j++){
      var q=peds[j];
      if(!q)continue;
      if(Math.hypot(q.x-x,q.z-z)<0.60)return {x:x,z:z,y:groundY(x,z)+1.05,ped:q,t:t};
    }
    if(blocked(x,z,0.20))return {x:x,z:z,y:groundY(x,z)+1.15,t:t};
  }
  return {x:P.x+dx*maxT,z:P.z+dz*maxT,y:groundY(P.x+dx*maxT,P.z+dz*maxT)+1.0,t:maxT};
}

function doAttack(){
  if(ATK.cool>0||PTRIDE)return;
  /* indoors used to return with nothing at all: he pressed attack in a shop or in his flat,
     nothing happened, and the weapon looked broken. it says why now. */
  if(INDOOR){
    if(typeof toast==='function')toast(t('noWeaponsIndoors'));
    ATK.cool=0.5;
    return;
  }
  var __k=EQUIPPED>0?WPN[EQUIPPED].k:'punch';
  ATK.cool=__k==='rifle'?0.16:(__k==='pistol'?0.26:(__k==='shotgun'?0.72:(EQUIPPED>0?0.5:0.32)));
  var d=attackDir(), dx=d[0], dz=d[1];
  var ox=P.x+dx*0.9, oz=P.z+dz*0.9, oy=P.y+1.1;
  var kind=EQUIPPED>0?WPN[EQUIPPED].k:'punch';
  if(kind==='punch'){
    if(typeof auPlay==='function')auPlay('punch');   /* auPunch was never defined either */
    puff(ox,oy,oz,5,0.14,1.0,1.0,1.0,0.9,0.4,0.25,0.2);
    for(var i=0;i<peds.length;i++){
      var pd=peds[i];
      var ax=pd.x-P.x, az=pd.z-P.z, al=Math.hypot(ax,az);
      if(al<2.6&&(ax*dx+az*dz)/al>0.15){pedKnock(pd,7.5,P.x,P.z,1);if(typeof commitCrime==='function')commitCrime('hit_ped');}
    }
    for(var c2=0;c2<cars.length;c2++){
      var cc=cars[c2];
      if(Math.hypot(cc.x-P.x,cc.z-P.z)<2.9&&!cc.dead){carDamage(cc,0.05);}
    }
    return;
  }
  if(kind==='rpg'||kind==='grenade'||kind==='rocket'){
    ATK.rockets.push({x:ox,y:P.y+1.25,z:oz,dx:dx,dz:dz,t:0,g:kind==='grenade'});
    return;
  }
  if(typeof auPlay==='function')auPlay('shot');
  var dist=kind==='shotgun'?7:(kind==='pistol'?10:(kind==='rifle'?14:9));
  /* ---- muzzle flash + tracer, so the shot is visible at phone size ---- */
  var mx=P.x+dx*0.62, mz=P.z+dz*0.62, my=P.y+1.36;
  fxAdd(mx,my,mz,0,0,0,0.15,0.62,1.0,0.94,0.62,0);
  fxAdd(mx,my,mz,0,0,0,0.22,0.34,1.0,0.86,0.42,0);
  puff(mx,my,mz,4,0.10,1.0,0.90,0.60,1.7,1.0,0.22,0.9);
  /* a bright streak along the line of the shot, spaced so it reads at phone size */
  var nTr=kind==='shotgun'?4:3, sp0=kind==='shotgun'?2.0:2.6;
  for(var tb=0;tb<nTr;tb++){
    var dd2=sp0*(tb+1);
    fxAdd(mx+dx*dd2,my,mz+dz*dd2,dx*26,0,dz*26,0.12,0.55,1.0,0.95,0.72,0);
  }
  /* a brighter impact spark where the shot lands */
  var ix2=P.x+dx*dist, iz2=P.z+dz*dist, iy2=groundY(ix2,iz2)+1.0;
  fxAdd(ix2,iy2,iz2,0,0.6,0,0.24,0.48,1.0,0.92,0.66,1.6);
  var AH=(typeof AIM!=='undefined'&&AIM&&!P.car&&!PTRIDE&&typeof aimHit==='function')?aimHit():null;
  var tx,tz,ty;
  if(AH){tx=AH.x;tz=AH.z;ty=AH.y;}else{tx=P.x+dx*dist;tz=P.z+dz*dist;ty=groundY(tx,tz);}
  if(kind==='shotgun'){
    puff(tx,ty+1.0,tz,14,0.20,1.0,0.86,0.55,3.4,2.2,0.5,1.0);
    for(var s1=0;s1<peds.length;s1++){var q1=peds[s1];if(Math.hypot(q1.x-tx,q1.z-tz)<4.4)pedKnock(q1,4.6,tx,tz);}
  }else if(kind==='pistol'){
    puff(tx,ty+1.0,tz,7,0.13,1.0,0.92,0.62,2.4,1.8,0.35,1.0);
    for(var s2=0;s2<peds.length;s2++){var q2=peds[s2];if(Math.hypot(q2.x-tx,q2.z-tz)<2.8)pedKnock(q2,4.2,tx,tz);}
  }else if(kind==='rifle'){
    puff(tx,ty+1.0,tz,8,0.14,1.0,0.90,0.58,2.6,1.9,0.35,1.0);
    for(var s3=0;s3<peds.length;s3++){var q3=peds[s3];if(Math.hypot(q3.x-tx,q3.z-tz)<3.2)pedKnock(q3,4.0,tx,tz);}
  }else if(kind==='smokeG'){
    for(var s=0;s<26;s++)fxAdd(tx+rnd(-0.5,0.5),ty+rnd(0.2,1.2),tz+rnd(-0.5,0.5),rnd(-0.7,0.7),rnd(0.1,0.8),rnd(-0.7,0.7),rnd(2.6,4.2),rnd(0.4,0.85),0.62,0.64,0.68,0.25);
    for(var p2=0;p2<peds.length;p2++){if(Math.hypot(peds[p2].x-tx,peds[p2].z-tz)<7)pedFlee(peds[p2]);}
  }else if(kind==='stunG'){
    puff(tx,ty+1.0,tz,18,0.30,1.0,0.92,0.35,4.5,3.2,0.55,1.2);
    for(var p3=0;p3<peds.length;p3++){
      var q=peds[p3];
      if(Math.hypot(q.x-tx,q.z-tz)<6){if(Math.random()<0.5)pedKnock(q,4.0,tx,tz);else pedFlee(q);}
    }
  }else if(kind==='watergun'||kind==='balloon'){
    puff(tx,ty+1.0,tz,14,0.22,0.35,0.65,1.0,3.0,2.6,0.7,1.0);
    for(var p4=0;p4<peds.length;p4++){var q4=peds[p4];if(Math.hypot(q4.x-tx,q4.z-tz)<3.4)pedKnock(q4,3.0,tx,tz);}
  }else if(kind==='paint'){
    puff(tx,ty+1.0,tz,16,0.24,0.95,0.28,0.62,3.2,2.4,0.8,1.0);
    for(var p5=0;p5<peds.length;p5++){var q5=peds[p5];if(Math.hypot(q5.x-tx,q5.z-tz)<3.0)pedKnock(q5,2.6,tx,tz);}
  }else{
    puff(tx,ty+1.0,tz,10,0.18,0.95,0.92,0.80,2.6,2.0,0.5,1.0);
    for(var p6=0;p6<peds.length;p6++){var q6=peds[p6];if(Math.hypot(q6.x-tx,q6.z-tz)<2.6)pedKnock(q6,2.2,tx,tz);}
  }
  if(AH&&AH.car&&!AH.car.dead)carDamage(AH.car,kind==='rocket'?0.5:0.10);
  for(var c3=0;c3<cars.length;c3++){
    var cc3=cars[c3];
    if(cc3.dead)continue;
    if(Math.hypot(cc3.x-tx,cc3.z-tz)<3.2)carDamage(cc3,kind==='rocket'?0.5:0.06);
  }
}
function chaosTick(dt){
  if(ATK.cool>0)ATK.cool-=dt;
  fxUpdate(dt);
  wantedTick(dt);
  /* rockets */
  for(var i=ATK.rockets.length-1;i>=0;i--){
    var r=ATK.rockets[i];
    r.t+=dt;
    r.x+=r.dx*30*dt; r.z+=r.dz*30*dt;
    if(Math.random()<0.6)fxAdd(r.x,r.y,r.z,rnd(-0.3,0.3),rnd(-0.1,0.4),rnd(-0.3,0.3),0.45,0.16,1.0,0.75,0.3,0);
    var boom=r.t>1.6||blocked(r.x,r.z,0.6);
    if(!boom){
      for(var c=0;c<cars.length;c++){var cc=cars[c];if(!cc.dead&&Math.hypot(cc.x-r.x,cc.z-r.z)<2.6){boom=true;break;}}
    }
    if(boom){
      var by=groundY(r.x,r.z)+0.8;
      if(r.g){
        puff(r.x,by,r.z,26,0.15,1.0,0.72,0.30,5.0,2.4,0.6,2.2);
        puff(r.x,by,r.z,18,0.20,0.34,0.34,0.36,4.2,2.0,2.2,0.5);
        for(var pg=0;pg<peds.length;pg++){var qg=peds[pg];if(Math.hypot(qg.x-r.x,qg.z-r.z)<5.5)pedKnock(qg,6.5,r.x,r.z);}
        for(var cg=0;cg<cars.length;cg++){var ccg=cars[cg];if(!ccg.dead&&Math.hypot(ccg.x-r.x,ccg.z-r.z)<4)carDamage(ccg,0.35);}
        if(typeof commitCrime==='function')commitCrime('explosion');
        ATK.rockets.splice(i,1);
        continue;
      }
      puff(r.x,by,r.z,48,0.16,1.0,0.58,0.18,6.4,2.8,0.8,2.6);
      puff(r.x,by,r.z,26,0.13,1.0,0.92,0.45,4.4,2.4,0.6,2.0);
      puff(r.x,by,r.z,14,0.34,0.30,0.30,0.34,4.0,2.2,2.4,0.4);
      for(var p=0;p<peds.length;p++){var q=peds[p];if(Math.hypot(q.x-r.x,q.z-r.z)<6)pedKnock(q,8,r.x,r.z);}
      for(var c2=0;c2<cars.length;c2++){var cc2=cars[c2];if(!cc2.dead&&Math.hypot(cc2.x-r.x,cc2.z-r.z)<4.6)carDamage(cc2,0.6);}
      if(typeof commitCrime==='function')commitCrime('explosion');
      ATK.rockets.splice(i,1);
    }
  }
  /* parked / traffic cars near the player smoke when damaged */
  for(var k=0;k<cars.length;k++){
    var cc3=cars[k];
    if(cc3.dead||!cc3.dmg)continue;
    if(Math.hypot(cc3.x-P.x,cc3.z-P.z)>120)continue;
  }
}
/* solid cars: the player cannot walk through one */
function pushOutOfCars(){
  if(P.car||INDOOR)return;
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    var dx=P.x-c.x, dz=P.z-c.z;
    if(dx*dx+dz*dz>49)continue;
    var cy=Math.cos(c.yaw), sy=Math.sin(c.yaw);
    var f=dx*sy+dz*cy, s=dx*cy-dz*sy;
    var hf=2.30, hs=1.15;
    if(c.dead){hf=2.10;hs=1.05;}
    var rf=hf+0.42, rs=hs+0.42;
    if(Math.abs(f)<rf&&Math.abs(s)<rs){
      var pf=rf-Math.abs(f), ps=rs-Math.abs(s);
      if(pf<ps){
        f=f>=0?rf:-rf;
        P.x=c.x+f*sy+s*cy; P.z=c.z+f*cy-s*sy;
      }else{
        s=s>=0?rs:-rs;
        P.x=c.x+f*sy+s*cy; P.z=c.z+f*cy-s*sy;
      }
    }
  }
}

/* put back the cars he totalled before the last save: same spot, same car, still burnt, and
   nothing fresh is allowed to spawn on top of one */
function restoreWrecks(){
  var list=(typeof SAVED_WRECKS!=='undefined'&&SAVED_WRECKS)?SAVED_WRECKS:[];
  for(var i=0;i<list.length;i++){
    var w=list[i];
    if(!w||!isFinite(w.x)||!isFinite(w.z))continue;
    for(var k=cars.length-1;k>=0;k--){
      var c=cars[k];
      /* his own car is left alone: it is spawned at his feet, and taking it out from under him
         to make room for a wreck is worse than the overlap */
      if(c.dead||c.kind==='player')continue;
      if(Math.hypot(c.x-w.x,c.z-w.z)<5.5)cars.splice(k,1);
    }
    cars.push({x:w.x,z:w.z,yaw:w.yaw||0,variant:w.variant||'sedan',kind:'wreck',parked:true,
      dead:true,v:0,dmg:1,col:[0.24,0.20,0.17]});
    if(typeof WRECKS!=='undefined'&&WRECKS.indexOf(w)<0)WRECKS.push(w);
  }
  SAVED_WRECKS=[];
}
