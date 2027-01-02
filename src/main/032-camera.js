/* ============================ camera ============================ */
var AIM=false;
var SHAKE={t:0,d:0.36,m:0};
function camShake(speed){
  var m=Math.min(0.62,0.06+speed*0.030);
  if(m>SHAKE.m*Math.max(0,SHAKE.t/SHAKE.d)){SHAKE.m=m;SHAKE.t=SHAKE.d;SHAKE.d=0.30+Math.min(0.22,speed*0.008);}
}
function toggleAim(){
  AIM=!AIM;
  var b=$('aimBtn'); if(b){if(AIM)b.classList.add('on');else b.classList.remove('on');}
  var r=$('reticle'); if(r){if(AIM)r.classList.remove('hide');else r.classList.add('hide');}
}
var FREE=null;   /* debug only: {ex,ey,ez,tx,ty,tz} pins the lens, used by the test scripts */
function updateCamera(dt){
  if(FREE){cam.ex=FREE.ex;cam.ey=FREE.ey;cam.ez=FREE.ez;cam.tx=FREE.tx;cam.ty=FREE.ty;cam.tz=FREE.tz;cam.init=true;return;}
  if(AIM&&(P.car||INDOOR||PTRIDE))toggleAim();
  if(P.car&&P.car.boat){
    // Keep the full stern in view, including at full reverse. A car-sized
    // chase camera sits almost inside the 16 m hull.
    var yacht=P.car;
    if(dragId===null)cam.yaw=angLerp(cam.yaw,yacht.yaw+Math.PI,1-Math.exp(-5.2*dt));
    var angle=clamp(cam.pitch+.135,.28,.69);
    var range=24+Math.min(3,Math.abs(yacht.v)*.18);
    var follow=cam.init?1-Math.exp(-10*dt):1;
    var x=yacht.x-Math.sin(cam.yaw)*4.4,z=yacht.z-Math.cos(cam.yaw)*4.4;
    cam.tx=lerp(cam.tx,x,follow);cam.tz=lerp(cam.tz,z,follow);
    cam.ty=2.6;cam.ex=cam.tx+Math.sin(cam.yaw)*Math.cos(angle)*range;
    cam.ez=cam.tz+Math.cos(cam.yaw)*Math.cos(angle)*range;
    cam.ey=cam.ty+Math.sin(angle)*range;cam.init=true;
    return;
  }
  /* aim is the only first-person state: the eye sits at his head and looks along his facing,
     so the reticle is on the world ahead instead of on his own back. */
  if(AIM&&!P.car&&!INDOOR&&!PTRIDE){
    var fpx=Math.sin(P.ry), fpz=Math.cos(P.ry);
    var fpey=P.y+1.58;
    var fex=P.x+fpx*0.16, fez=P.z+fpz*0.16;
    if(!cam.init){cam.ex=fex;cam.ey=fpey;cam.ez=fez;cam.tx=fex+fpx*24;cam.ty=fpey;cam.tz=fez+fpz*24;cam.init=true;}
    var fk=1-Math.pow(0.00002,dt);
    cam.ex=lerp(cam.ex,fex,fk);cam.ey=lerp(cam.ey,fpey,fk);cam.ez=lerp(cam.ez,fez,fk);
    cam.tx=lerp(cam.tx,fex+fpx*24,fk);cam.ty=lerp(cam.ty,fpey,fk);cam.tz=lerp(cam.tz,fez+fpz*24,fk);
    if(SHAKE.t>0){SHAKE.t-=dt;var fk2=Math.max(0,SHAKE.t/Math.max(0.001,SHAKE.d));var ak=SHAKE.m*fk2*fk2;
      cam.ey+=(Math.random()-0.5)*ak*0.5;cam.ty+=(Math.random()-0.5)*ak*0.5;if(SHAKE.t<=0)SHAKE.m=0;}
    return;
  }
  if(P.car&&dragId===null){
    cam.yaw=angLerp(cam.yaw,P.car.yaw+Math.PI,1-Math.exp(-5.8*dt));
  }
  var tx=P.x,ty=P.y+1.45,tz=P.z;
  if(P.car){tx=P.car.x;ty=groundY(P.car.x,P.car.z)+(P.car.bike?1.25:1.7);tz=P.car.z;}
  var want=P.car?(P.car.bike?5.8:9.4):(INDOOR?6.2:(AIM?3.9:7.4));
  cam.dist=lerp(cam.dist,want,1-Math.pow(0.02,dt));
  var cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  var dx=Math.sin(cam.yaw)*cp,dy=sp,dz=Math.cos(cam.yaw)*cp;
  var dEff=cam.dist;
  if(!INDOOR){
    /* pull camera in if a building is in the way */
    var steps=7;
    for(var i=1;i<=steps;i++){
      var k=i/steps;
      var px=tx+dx*cam.dist*k, pz=tz+dz*cam.dist*k;
      if(blocked(px,pz,0.45)){dEff=cam.dist*Math.max(0.40,(k-0.14));break;}
    }

  }
  if(P.car&&dEff<(P.car.bike?3.4:5.2))dEff=(P.car.bike?3.4:5.2);   /* boom floor: the lens never ends up inside the car body */
  var ex=tx+dx*dEff, ey=ty+dy*dEff, ez=tz+dz*dEff;
  if(!INDOOR&&dEff<cam.dist*0.75)ey+=(cam.dist-dEff)*0.75;
  /* never let the lens end up inside traffic: a taxi crossing between the lens and the car
     used to swallow the camera, and you saw the road through its backfaces. shrink the boom
     along its own ray until the lens is clear of every car except the one we are chasing */
  if(!INDOOR){
    var HITCAR=function(){
      var i2,q,ox,oz,cq,sq,lx2,lz2,hy;
      for(i2=0;i2<cars.length;i2++){
        q=cars[i2];
        if(!q||q.dead||q===P.car)continue;
        ox=ex-q.x;oz=ez-q.z;
        if(ox*ox+oz*oz>70)continue;
        cq=Math.cos(q.yaw);sq=Math.sin(q.yaw);
        lx2=ox*cq-oz*sq;lz2=ox*sq+oz*cq;
        hy=ey-groundY(q.x,q.z);
        if(Math.abs(lx2)<1.18&&Math.abs(lz2)<2.45&&hy>-0.30&&hy<1.80)return true;
      }
      if(typeof WANT!=='undefined'&&WANT&&WANT.police){
        for(i2=0;i2<WANT.police.length;i2++){
          q=WANT.police[i2];
          if(!q||q.dead)continue;
          ox=ex-q.x;oz=ez-q.z;
          if(ox*ox+oz*oz>70)continue;
          cq=Math.cos(q.yaw);sq=Math.sin(q.yaw);
          lx2=ox*cq-oz*sq;lz2=ox*sq+oz*cq;
          hy=ey-groundY(q.x,q.z);
          if(Math.abs(lx2)<1.18&&Math.abs(lz2)<2.45&&hy>-0.30&&hy<1.80)return true;
        }
      }
      return false;
    };
    var tries2=0,FLOORC=P.car?5.2:2.6;
    while(dEff>FLOORC&&tries2<14&&HITCAR()){
      dEff=Math.max(FLOORC,dEff-0.55);
      ex=tx+dx*dEff;ey=ty+dy*dEff;ez=tz+dz*dEff;tries2++;
    }
  }
  if(AIM&&!INDOOR){
    var rxv=Math.cos(cam.yaw), rzv=-Math.sin(cam.yaw);
    ex+=rxv*1.05; ez+=rzv*1.05; ey+=0.20;
  }
  if(INDOOR){
    var ro=(INDOOR.at||ROOM_AT[INDOOR.kind]);
    var hw=INDOOR.w/2-1.0, hd=INDOOR.d/2-1.0;
    /* shrink the boom along its own ray until the camera sits inside the room */
    var maxT=dEff;
    if(dx>1e-4)maxT=Math.min(maxT,(ro.x+hw-tx)/dx); else if(dx<-1e-4)maxT=Math.min(maxT,(ro.x-hw-tx)/dx);
    if(dz>1e-4)maxT=Math.min(maxT,(ro.z+hd-tz)/dz); else if(dz<-1e-4)maxT=Math.min(maxT,(ro.z-hd-tz)/dz);
    maxT=Math.max(1.7,maxT);
    dEff=Math.min(dEff,maxT);
    ex=tx+dx*dEff; ey=ty+dy*dEff; ez=tz+dz*dEff;
    /* never let the lens end up inside the player's back */
    if(dEff<3.0)ey+=(3.0-dEff)*0.60;
    ey=Math.min(ey,INDOOR.h-0.40);
    ex=Math.max(ro.x-hw,Math.min(ro.x+hw,ex));
    ez=Math.max(ro.z-hd,Math.min(ro.z+hd,ez));
  }
  ey=Math.max(ey,groundY(ex,ez)+0.7);
  if(!cam.init){cam.ex=ex;cam.ey=ey;cam.ez=ez;cam.tx=tx;cam.ty=ty;cam.tz=tz;cam.init=true;}
  var kk=1-Math.exp(-(P.car?12:8)*dt);
  cam.ex=lerp(cam.ex,ex,kk);cam.ey=lerp(cam.ey,ey,kk);cam.ez=lerp(cam.ez,ez,kk);
  var k2=1-Math.pow(1e-7,dt);
  cam.tx=lerp(cam.tx,tx,k2);cam.ty=lerp(cam.ty,ty,k2);cam.tz=lerp(cam.tz,tz,k2);
  /* the jolt after a hit: a decaying shake on the lens, strongest on the frame of contact */
  if(SHAKE.t>0){
    SHAKE.t-=dt;
    var f=Math.max(0,SHAKE.t/Math.max(0.001,SHAKE.d));
    var a=SHAKE.m*f*f;
    cam.ex+=(Math.random()-0.5)*a*1.6;
    cam.ey+=(Math.random()-0.5)*a*1.1;
    cam.ez+=(Math.random()-0.5)*a*1.6;
    cam.tx+=(Math.random()-0.5)*a*0.5;
    cam.ty+=(Math.random()-0.5)*a*0.5;
    if(SHAKE.t<=0)SHAKE.m=0;
  }
}

