/* ============================ the boat at the corniche ============================
   One rideable boat and one pier to board it from. The sea is a wall everywhere else: a car
   still cannot drive onto the water, and he can only walk out over it on the pier deck. That
   is deliberate. A hole in the water barrier everywhere would let a car be driven out to sea,
   which is worse than having no boat at all. */
STR.ar.boat='مركب';STR.en.boat='Boat';
STR.ar.boatBackToPier='رجّع المركب للرصيف الأول';STR.en.boatBackToPier='Bring the boat back to the pier first';
STR.ar.boatBoard='اركب المركب';STR.en.boatBoard='Board the boat';

/* the pier deck and the berth beside it. these numbers match the pier built in the world
   (005-world-constants, the sea block) and the boat spawned below. */
var BOAT_PIER={x0:464,x1:483,z0:-190,z1:-182,y:0.52};
var BOAT_BERTH={x0:483,x1:494,z0:-192,z1:-180};
var BOAT_SEA_Y=0.16;

function onPier(x,z){
  var p=BOAT_PIER;
  return x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1;
}
function boatAtBerth(c){
  var b=BOAT_BERTH;
  return c.x>=b.x0&&c.x<=b.x1&&c.z>=b.z0&&c.z<=b.z1;
}
/* the boat is a vehicle like any other, so enterCar, the camera and the driving HUD all work
   unchanged. what it does not have is wheels: updateBoat replaces the road physics below. */
function spawnBoat(){
  if(typeof cars==='undefined')return;
  for(var i=0;i<cars.length;i++)if(cars[i].boat)return;
  cars.push({x:488,z:-186,yaw:Math.PI/2,v:0,col:[0.94,0.95,0.97],variant:'boat',
             boat:true,parked:true,kind:'parked',dmg:0,_bob:0});
}
function updateBoat(c,dt){
  var v=inputVec(), f=v[0], s=v[1];
  if(typeof driveUI!=='undefined'&&driveUI)s=clamp(s+IN.steer,-1,1);
  var gear=(typeof GEAR!=='undefined')?GEAR:'D';
  var gIn=(IN.gas>0.04)?IN.gas:0;
  var gasIn=0, revIn=0;
  if(gear==='D'||gear==='S')gasIn=(gIn>0)?(0.12+0.88*Math.pow(gIn,1.4)):Math.max(0,f);
  else if(gear==='R')revIn=(gIn>0)?-gIn:Math.min(0,f);
  /* a hull is heavy: it pulls away slowly and coasts for a long time */
  c.v+=(gasIn+revIn)*9.5*dt;
  var bk=clamp(Math.max(+IN.brake||0,GP.brake||KEYS[' ']||((gear==='D'||gear==='S')&&f<0)?1:0),0,1);
  if(bk>0)c.v=Math.sign(c.v)*Math.max(0,Math.abs(c.v)-bk*7.5*dt);
  c.v*=Math.pow(0.88,dt);
  c.v=clamp(c.v,-5,17);
  c._st=lerp(c._st||0,s,1-Math.exp(-9*dt));
  if(Math.abs(c.v)>0.25){
    var turn=1.15*clamp(Math.abs(c.v)/8,0,1);
    c.yaw-=c._st*turn*dt*(c.v>0?1:-1);
  }
  var nx=c.x+Math.sin(c.yaw)*c.v*dt, nz=c.z+Math.cos(c.yaw)*c.v*dt;
  /* the sea is its road. land, the bridge and the edge of the world stop it, the water does not */
  var wet=onWater(nx,nz), berth=(nx>=BOAT_BERTH.x0&&nx<=BOAT_BERTH.x1&&nz>=BOAT_BERTH.z0&&nz<=BOAT_BERTH.z1);
  var solid=vehBlocked(nx,nz,1.55);
  /* the bridge towers stand in the water: the hull stops against them */
  var obs=(typeof window!=='undefined'&&window.BOAT_OBSTACLES)||[];
  for(var oi=0;oi<obs.length;oi++){
    var ob=obs[oi];
    if(Math.hypot(nx-ob.x,nz-ob.z)<ob.r+1.3){solid=true;break;}
  }
  var edge=(Math.abs(nx)>SPAN+168||Math.abs(nz)>SPAN+158);
  if((!wet&&!berth)||solid||edge){
    if(c.v>1.2&&typeof toast==='function'){/* a soft bump, not a crash: the hull just stops */}
    c.v*=0.2;
    return;
  }
  c.x=nx;c.z=nz;
  c._bob=(c._bob||0)+dt;
}
function drawBoat(c){
  var t=performance.now()*0.0016;
  var bob=Math.sin(t+(c._bob||0))*0.05+Math.sin(t*1.7)*0.02;
  var y=BOAT_SEA_Y+bob;
  var fx=Math.sin(c.yaw), fz=Math.cos(c.yaw);
  /* the hull is the game's own sailboat model - the one the Corniche scenery already uses - so
     the boat he drives has a real bow, a sheer line and a stern instead of a crate on the water.
     the wheelhouse is boxes on top of it, because a hull with nothing in it reads as a toy. */
  if(typeof BelalModels!=='undefined'&&BelalModels.place){
    BelalModels.place(DYN,'sailboat',c.x,y-0.55,c.z,c.yaw,1.35);
    /* the model's own sails are single quads and vanish edge-on, so the sail is drawn here as
       two thin plates across the hull: it is what makes the silhouette read as a boat. */
    DYN.box(c.x+fx*0.30,y+3.10,c.z+fz*0.30,1.90,3.10,0.07,c.yaw,0.97,0.94,0.84,0.06);
    DYN.box(c.x+fx*0.30,y+1.95,c.z+fz*0.30,1.92,0.30,0.08,c.yaw,0.80,0.22,0.20,0.06);
    DYN.box(c.x+fx*1.95,y+2.30,c.z+fz*1.95,1.05,2.30,0.06,c.yaw,0.96,0.95,0.90,0.06);
    DYN.box(c.x-fx*1.35,y+0.92,c.z-fz*1.35,1.28,0.60,1.70,c.yaw,0.90,0.91,0.94,0.12);
    DYN.box(c.x-fx*0.62,y+1.00,c.z-fz*0.62,1.06,0.42,0.14,c.yaw,0.34,0.50,0.66,0.55);
    DYN.box(c.x-fx*1.35,y+1.26,c.z-fz*1.35,1.34,0.10,1.78,c.yaw,0.16,0.26,0.42,0.16);
    DYN.box(c.x+fx*0.15,y+0.72,c.z+fz*0.15,1.10,0.10,2.60,c.yaw,0.70,0.52,0.33,0.04);
  }else{
    DYN.box(c.x,y+0.34,c.z,2.30,0.66,6.40,c.yaw,0.93,0.94,0.96,0.12);
    DYN.box(c.x,y+0.02,c.z,2.34,0.22,6.46,c.yaw,0.60,0.15,0.13,0.05);
    DYN.box(c.x+fx*3.55,y+0.34,c.z+fz*3.55,1.55,0.60,0.90,c.yaw,0.90,0.91,0.94,0.12);
    DYN.box(c.x-fx*1.05,y+0.98,c.z-fz*1.05,1.70,0.56,2.10,c.yaw,0.90,0.91,0.94,0.14);
  }
}
/* the sea used to be a flat sheet with a hard edge where the plane ended. these are a handful of
   foam lines that drift and bob around the camera: cheap, and it gives the water movement. */
var SEA_FOAM=[];
function seaFoamInit(){
  if(SEA_FOAM.length)return;
  var r=1234567;
  for(var i=0;i<26;i++){
    r=(r*1103515245+12345)&0x7fffffff;
    var a=(r%1000)/1000*Math.PI*2;
    r=(r*1103515245+12345)&0x7fffffff;
    var d=12+(r%1000)/1000*85;
    SEA_FOAM.push({x:Math.cos(a)*d,z:Math.sin(a)*d,w:1.4+(r%700)/1000*2.2,p:(r%628)/100});
  }
}
function drawSeaFoam(){
  if(typeof onWater!=='function')return;
  seaFoamInit();
  var t=performance.now()*0.001;
  for(var i=0;i<SEA_FOAM.length;i++){
    var f=SEA_FOAM[i];
    var x=cam.ex+f.x+Math.sin(t*0.35+f.p)*2.4, z=cam.ez+f.z+Math.cos(t*0.29+f.p)*2.4;
    if(!onWater(x,z))continue;
    var y=0.09+Math.sin(t*1.4+f.p)*0.035;
    DYN.box(x,y,z,f.w*1.6,0.04,0.55,f.p+t*0.05,0.88,0.95,0.99,0.5);
  }
}
spawnBoat();
