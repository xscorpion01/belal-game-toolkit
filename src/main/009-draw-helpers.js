/* ============================ draw helpers ============================ */
function shadowAt(x,z,sx,sz,yTop,tr,tg,tb,ta){
  /* a soft oval, not a plate. the world shader has one alpha for the whole pass, so a flat quad
     could never fade its own edge; the particle program carries the radial puff texture and a
     per-vertex alpha, so the shadow is drawn as a GROUND quad through that program instead.
     dark in the middle, nothing at the rim, and always darker than the pavement. */
  if(typeof PARTB==='undefined'||typeof PARTN==='undefined')return;
  if(PARTN+54>PARTB.length)return;
  /* the caller's own foot height, not groundY: on a raised pavement groundY is the road beneath
     it, so a quad placed from it sits INSIDE the slab and never shows. */
  var y=(typeof yTop==='number'&&isFinite(yTop))?yTop:(groundY(x,z)+0.035);
  var rx=Math.max(sx,sz)*0.74, rz=Math.max(sx,sz)*0.62;
  var Q=[[-1,-1,0,1],[1,-1,1,1],[1,1,1,0],[-1,-1,0,1],[1,1,1,0],[-1,1,0,0]];
  var a2=PARTB,o=PARTN;
  for(var i=0;i<6;i++){
    var q=Q[i];
    a2[o++]=x+rx*q[0]; a2[o++]=y; a2[o++]=z+rz*q[1];
    a2[o++]=q[2]; a2[o++]=q[3];
    a2[o++]=(tr===undefined?0.02:tr); a2[o++]=(tg===undefined?0.03:tg); a2[o++]=(tb===undefined?0.05:tb);
    a2[o++]=(ta===undefined?0.88:ta);
  }
  PARTN=o;
}
var MDRAW=[];
function pushMesh(name,x,y,z,yaw,sc,tint,amt,frame,dmg,sy){
  MDRAW.push([name,x,y,z,yaw,sc,tint,amt,frame,dmg||0,sy||0]);
}
/* variants map onto the CC0 model set */
var CAR_MODEL={sedan:'car_sedan',sport:'car_small',suv:'car_suv',van:'car_truck',pickup:'car_pickup',taxi:'car_taxi'};
function drawTukTuk(c){
  var y=groundY(c.x,c.z), cy=Math.cos(c.yaw), sy=Math.sin(c.yaw);
  /* local +z is the nose, local +x is the near side. the engine's own convention (see the wheel
     discs in drawCar) is wx=x+ox*cos+oz*sin, wz=z-ox*sin+oz*cos. an earlier version had the sin
     terms flipped, which mirrored every off-centre part and made the three-quarter view read as
     loose boxes that never met. */
  function L2(ox,oz){return [c.x+ox*cy+oz*sy, c.z-ox*sy+oz*cy];}
  function B(ox,oy,oz,sx,syy,sz,r,g,b,sp){
    var p=L2(ox,oz);
    DYN.box(p[0],y+oy,p[1],sx,syy,sz,c.yaw,r,g,b,sp||0.2);
  }
  var Y=c.col;
  /* ---- wheels: one in front of the nose and one each side at the back, all standing proud
     so the head-on view has something in it that a crate does not have ---- */
  var TY=0.32, TW=0.62;
  B(0,TY,1.22,0.22,TW,TW,0.08,0.08,0.10,0.10);              /* front, ahead of the nose */
  B(-0.60,TY,-0.70,0.22,TW,TW,0.08,0.08,0.10,0.10);
  B( 0.60,TY,-0.70,0.22,TW,TW,0.08,0.08,0.10,0.10);
  /* ---- floor pan and the lower body ---- */
  B(0,0.50,-0.02,1.10,0.12,2.10,0.15,0.16,0.18,0.15);
  B(0,0.64,-0.02,1.26,0.26,2.04,Y[0],Y[1],Y[2],0.32);
  /* ---- the nose: a narrow snout, lower than the cabin, stepping forward. this is the face. ---- */
  B(0,0.82,0.98,0.98,0.34,0.30,Y[0]*0.98,Y[1]*0.98,Y[2]*0.98,0.35);
  B(0,0.86,1.16,0.76,0.28,0.22,Y[0]*0.95,Y[1]*0.95,Y[2]*0.95,0.35);
  B(0,0.90,1.30,0.64,0.22,0.14,Y[0]*0.92,Y[1]*0.92,Y[2]*0.92,0.35);
  B(0,0.74,1.40,0.60,0.10,0.05,0.18,0.18,0.20,0.2);         /* bumper */
  B(0,0.95,1.388,0.44,0.22,0.04,0.10,0.10,0.12,0.2);        /* lamp surround */
  B(0,0.95,1.402,0.36,0.16,0.04,1.0,0.99,0.86,1.0);         /* headlight lens, dead centre */
  /* forks from the front wheel up to the bars, so the front end is one piece */
  B(-0.17,0.78,1.22,0.05,0.56,0.05,0.22,0.22,0.24,0.2);
  B( 0.17,0.78,1.22,0.05,0.56,0.05,0.22,0.22,0.24,0.2);
  B(0,1.14,1.30,0.80,0.05,0.05,0.16,0.16,0.18,0.2);         /* handlebar, above the nose */
  B(-0.35,1.14,1.28,0.06,0.12,0.06,0.30,0.30,0.32,0.2);     /* grips */
  B( 0.35,1.14,1.28,0.06,0.12,0.06,0.30,0.30,0.32,0.2);
  /* ---- windscreen, raked back over the nose, in a frame ---- */
  B(0,1.22,0.86,0.90,0.44,0.06,0.15,0.24,0.32,0.6);
  B(0,1.44,0.84,0.96,0.06,0.10,Y[0]*0.86,Y[1]*0.86,Y[2]*0.86,0.3);
  B(-0.46,1.22,0.86,0.06,0.46,0.08,Y[0]*0.88,Y[1]*0.88,Y[2]*0.88,0.25);
  B( 0.46,1.22,0.86,0.06,0.46,0.08,Y[0]*0.88,Y[1]*0.88,Y[2]*0.88,0.25);
  /* ---- cabin: panelled on the driver's side, open above the waist on the passenger side ---- */
  B(-0.52,1.02,-0.02,0.08,0.78,1.84,Y[0]*0.90,Y[1]*0.90,Y[2]*0.90,0.28);
  B(-0.56,1.18,0.34,0.02,0.32,0.78,0.17,0.25,0.31,0.5);
  B(-0.56,1.18,-0.66,0.02,0.32,0.60,0.17,0.25,0.31,0.5);
  B( 0.52,0.86,-0.02,0.08,0.28,1.84,Y[0]*0.94,Y[1]*0.94,Y[2]*0.94,0.28);
  B( 0.52,1.20,0.82,0.08,0.40,0.08,Y[0]*0.90,Y[1]*0.90,Y[2]*0.90,0.25);
  B( 0.52,1.20,-0.86,0.08,0.40,0.08,Y[0]*0.90,Y[1]*0.90,Y[2]*0.90,0.25);
  /* rear panel, bench, back rest, driver's seat */
  B(0,1.02,-0.94,1.10,0.78,0.08,Y[0]*0.90,Y[1]*0.90,Y[2]*0.90,0.28);
  B(0,0.74,-0.58,1.02,0.14,0.52,0.30,0.23,0.18,0.12);
  B(0,0.96,-0.88,1.02,0.32,0.10,0.32,0.25,0.20,0.12);
  B(0,0.78,0.30,0.48,0.14,0.38,0.28,0.22,0.18,0.12);
  B(0,0.72,-1.00,0.30,0.14,0.04,0.85,0.16,0.14,0.4);        /* rear light */
  /* ---- roof: sits on the cabin walls, overhangs them, with a lip ---- */
  B(0,1.44,-0.02,1.30,0.06,1.94,Y[0],Y[1],Y[2],0.3);
  B(0,1.50,-0.02,1.16,0.08,1.80,Y[0]*0.88,Y[1]*0.88,Y[2]*0.88,0.3);
  B(0,1.40,0.94,1.26,0.10,0.10,Y[0]*0.86,Y[1]*0.86,Y[2]*0.86,0.25);
  var RW3=[[0,1.22,0.22],[-0.60,-0.70,0.22],[0.60,-0.70,0.22]];
  for(var wi=0;wi<3;wi++){
    var wp=L2(RW3[wi][0],RW3[wi][1]);
    var sgn=RW3[wi][0]>0?1:(RW3[wi][0]<0?-1:1);
    DYN.disc(wp[0]+sgn*RW3[wi][2]*0.5*cy, y+TY, wp[1]-sgn*RW3[wi][2]*0.5*sy, TY*0.55, c.yaw, 10,
             0.42,0.43,0.46, 0.35, 0, sgn);
  }
  shadowAt(c.x,c.z,1.9,2.7);
}
/* the driver of the car the player is in. drawn from the main car loop rather than from
   drawCar, whose own dynamic geometry never reached the screen. */
function drawDriver(c){
  var y=groundY(c.x,c.z), vv=c.variant||'sedan';
  DRVCLIP=null;
  /* ---- the driver of the car the player is in ----
     he is not a lookalike built from boxes: this is the same man the player walks around as, from
     the same code. heroHead() builds his head and its face quad, HERO_BOX sends those boxes into
     the driver's buffer instead of the walking model's, and FACE_TGT sends the face quads there
     too, so the head, the hair and the face are يزن's own.

     the window band of a real car is short - the sedan's sill is at 0.80 m and its roof at 1.15,
     so a seated man's chin lands 7 cm above the sill and everything below that is hidden by the
     door. this renderer has no depth sort and the driver is drawn last, so a torso that runs below
     the sill would paint onto the door. he is therefore drawn inside a scissor rectangle taken
     from the window's own opening (DRVCLIP, projected in the draw pass), and the door edge cuts
     his chest exactly where the real one would. */
  if(!DRVROOF[vv]||c.kind==='pt')return;   /* public transport has its own cabin and no fitted seat */
  var cy3=Math.cos(c.yaw), sy3=Math.sin(c.yaw);
  var SEAT=DRVSEAT[vv]||[-0.40,0.10];
  var LX=SEAT[0], LZ=SEAT[1];
  /* the car mesh is drawn with a VERTICAL SCALE of BODYH[vv] (pushMesh passes it as `sy`), so a
     height measured off the model's raw vertices has to be multiplied by it before it means
     anything in the world. without this the rig sat a third of a metre low in every car and the
     scissor cut his chest at a line below the real sill. */
  var VSC=BODYH[vv]||1;
  var BELT=DRVBELT[vv]*VSC, ROOF=DRVROOF[vv]*VSC;
  var band=ROOF-BELT;
  /* the head is the walking model's, scaled to the window band it has to sit in */
  /* his head takes about 45% of the window band, which is what a seated man's head does in a
     real car; the rest of the band is chest. */
  /* the head size is PER MODEL, measured off that model's own window, not one number for five
     different cabins: the band*constant formula put the taxi and the truck within 5% of each other
     and the taxi's window is half the truck's, so the taxi's driver filled his window and the
     truck's sat in the middle of a big white one. DRVHS is the scale that makes the head take the
     same share of its own opening the sedan's does, measured in the render at each model's own
     camera. sedan 0.733 is the reference and is unchanged. */
  var DRVHS={sedan:0.733, small:0.733, suv:0.95, taxi:0.72, pickup:0.733, van:1.09};
  var DRVWD={sedan:1.00, small:1.00, suv:1.00, taxi:0.90, pickup:1.00, van:1.12};
  var sc=DRVHS[vv]||Math.min(0.95,Math.max(0.55,band*1.637));
  var wd=DRVWD[vv]||1;
  var headY=ROOF-0.050-0.169*sc;            /* crown just under the roof, with a gap that reads */
  var chin=headY-0.167*sc;
  function WX(dx,dz){ return c.x+cy3*(LX+dx)+sy3*(LZ+dz); }
  function WZ(dx,dz){ return c.z-sy3*(LX+dx)+cy3*(LZ+dz); }
  /* his tee, lifted twice: teeL landed at about 0.18 on screen, which is dark navy against dark
     glass. this is the same shirt at a value that survives the cabin's ambient. */
  var TEE=[0.115,0.115,0.145], TEET=[0.138,0.138,0.168];
  /* the cabin behind him: a seat back and headrest, his own width and no taller than his head */
  var SEATB=[0.295,0.270,0.232], SEATD=[0.225,0.198,0.170];
  /* AXES: WX(dx,dz)/WZ(dx,dz) take dx along the car's FORWARD axis and dz across it, so a body is
     deep in dx and wide in dz. the seat back and the torso were built the other way round (0.40 in
     dx, 0.24 in dz), which is a plate lying across the car with its face toward the windscreen -
     that is the tray the chest kept reading as. everything below is now deep fore-aft and wide
     across. */
  /* AXES, measured off the camera rather than assumed: with yaw 0 the side camera at c.x-3.3 looks
     along +x and shows the car's SIDE, so the car's length runs on z and WX(dx,..) is the axis
     ACROSS the car. a body is therefore wide in sx (shoulders) and shallow in sz (chest), and
     "behind the neck" is a minus in dz. getting these two swapped is what made the chest a plate
     lying across the cabin with its face at the windscreen. */
  var sbBot=BELT+0.05, sbTop=Math.min(headY-0.16,BELT+0.22);
  DRVB.box(WX(0,-0.26),y+(sbBot+sbTop)/2,WZ(0,-0.26),0.30,sbTop-sbBot,0.10,c.yaw,SEATB[0],SEATB[1],SEATB[2],0.16);
  DRVB.box(WX(0,-0.28),y+(sbTop+0.075),WZ(0,-0.28),0.18,0.15,0.10,c.yaw,SEATD[0],SEATD[1],SEATD[2],0.16);
  /* torso: wide across the car, shallow fore-aft, from below the sill up to just under the chin */
  var torsoTop=chin-0.058, torsoBot=BELT-0.26-(wd>1?(wd-1)*0.30:0);
  DRVB.box(WX(0,-0.02),y+(torsoBot+torsoTop)/2,WZ(0,-0.02),0.42*wd,torsoTop-torsoBot,0.26*wd,c.yaw,TEE[0],TEE[1],TEE[2],0.20);
  /* the shoulder line: one thin rim across the top of the chest, in a darker tee. a bare box top
     catches the sky at nearly twice the brightness of its own front face, and that lit plate is
     what kept reading as a shelf. the rim is the highest surface, so the bright top face belongs
     to a dark colour and the chest reads as a chest. */
  DRVB.box(WX(0,-0.02),y+(torsoTop+0.014),WZ(0,-0.02),0.425*wd,0.030,0.265*wd,c.yaw,TEE[0]*0.60,TEE[1]*0.60,TEE[2]*0.62,0.18);
  /* his head and face, from the walking model's own rig */
  var L={x:WX(0.02,0.045), z:WZ(0.02,0.045), y0:y+headY-HERO.headC, ry:c.yaw};
  HERO_BOX=function(px,py,pz,sx,sy,sz,ry,r,g,b,sp,rx){DRVB.box(px,py,pz,sx,sy,sz,ry,r,g,b,sp,rx);};
  FACE_TGT=DRVF;
  heroHead(L,0,sc);
  HERO_BOX=null; FACE_TGT=null;
  /* the window's opening, for the scissor: its own glass plane, sill and roof, front to back */
  DRVCLIP={cx:c.x,cz:c.z,yaw:c.yaw,gx:DRVGLASS[vv],belt:y+BELT+0.02,roof:y+ROOF,hz:Math.min(0.45,DRVWINZ[vv]),lz:LZ};
}
/* damage 0..1 from the physics goes through this curve so the first bump already shows and a
   wreck still reads as a car: full crumple at dmg 0.5, never past 0.85 */
function crashDmg(d){ return d<=0?0:Math.min(0.95,d*1.25); }
/* motorcycles parked along the kerbs, beside cars he can already find */
function spawnBikes(){
  var cols=[[0.84,0.15,0.13],[0.15,0.34,0.74],[0.18,0.18,0.20],[0.93,0.68,0.14],[0.22,0.60,0.42]];
  var n=0;
  for(var i=0;i<cars.length&&n<18;i+=6){
    var pc=cars[i];
    if(!pc||pc.kind!=='parked'||pc.variant==='bike')continue;
    /* park the bike on the tarmac, never out on the pavement: if there is room beside the
       car it goes beside it, otherwise nose to tail along the kerb */
    var SP2=66;
    var lat=Math.min(Math.abs(pc.x-Math.round(pc.x/SP2)*SP2),Math.abs(pc.z-Math.round(pc.z/SP2)*SP2));
    var bx,bz;
    if(lat+3.0<=5.45){
      bx=pc.x+Math.cos(pc.yaw)*3.0; bz=pc.z-Math.sin(pc.yaw)*3.0;
    }else{
      var sgn=(n%2)?1:-1;
      bx=pc.x-Math.sin(pc.yaw)*4.0*sgn; bz=pc.z+Math.cos(pc.yaw)*4.0*sgn;
    }
    var lat2=Math.min(Math.abs(bx-Math.round(bx/SP2)*SP2),Math.abs(bz-Math.round(bz/SP2)*SP2));
    if(lat2>5.45)continue;
    if(blocked(bx,bz,1.0))continue;
    cars.push({x:bx,z:bz,yaw:pc.yaw+(n%2?0.12:-0.10),v:0,col:cols[n%cols.length],
      variant:'bike',bike:true,parked:true,kind:'parked',lean:0,_spin:0});
    n++;
  }
  return n;
}
/* ---------------- motorcycles ----------------
   a proper bike, not a car with two wheels: forks, handlebars, a tank, a seat, a swinging
   arm, two spoked wheels that turn with the road, and a rider on it. the whole thing leans
   into a turn about the tyre contact line, so the silhouette changes as he steers. */
function drawBike(c){
  var y=groundY(c.x,c.z), cy=Math.cos(c.yaw), sy=Math.sin(c.yaw);
  var fallen=!!c.fallen;
  var lean=fallen?1.28:(c.lean||0);
  var cl=Math.cos(lean), sl=Math.sin(lean);
  /* local +z is the way the bike points, local +x is its right hand side */
  function L2(ox,oz){return [c.x+ox*cy+oz*sy, c.z-ox*sy+oz*cy];}
  function B(ox,oy,oz,sx,syy,sz,r,g,b,sp,rx){
    var lx=ox*cl-oy*sl, ly=ox*sl+oy*cl;
    var p=L2(lx,oz);
    DYN.boxZ(p[0],y+ly,p[1],sx,syy,sz,c.yaw,lean,r,g,b,sp||0.2,rx);
  }
  var Y=c.col||[0.80,0.16,0.14];
  var spin=c._spin||0;
  var CH=[0.30,0.31,0.34];
  /* a point in the bike's vertical plane: dy up from the ground, dz forward from the wheel */
  function WP(oz,dy,dz){
    var lx=-dy*sl, ly=dy*cl;
    var q=L2(lx,oz+dz);
    return [q[0],y+ly,q[1]];
  }
  /* wheel: tread chunks round the rim, six spokes and a two-tone hub, all rolled about the axle */
  function wheel(oz){
    var RC=0.32,i,a,w;
    for(i=0;i<14;i++){
      a=spin+i*0.4488;
      w=WP(oz,RC+RC*Math.cos(a),RC*Math.sin(a));
      DYN.boxZ(w[0],w[1],w[2],0.10,0.145,0.145,c.yaw,lean,0.09,0.09,0.11,0.10,a);
    }
    for(i=0;i<6;i++){
      a=spin+i*1.0472;
      w=WP(oz,RC,0);
      DYN.boxZ(w[0],w[1],w[2],0.035,0.05,0.34,c.yaw,lean,0.80,0.82,0.86,0.45,a);
    }
    w=WP(oz,RC,0);
    DYN.boxZ(w[0],w[1],w[2],0.11,0.11,0.11,c.yaw,lean,0.30,0.31,0.34,0.5);
    DYN.boxZ(w[0],w[1],w[2],0.06,0.06,0.06,c.yaw,lean,0.86,0.88,0.92,0.6);
  }
  wheel(0.70); wheel(-0.66);
  /* frame: spine under the tank, down tube, swingarm */
  B(0,0.72,0.26,0.09,0.09,0.50,0.17,0.17,0.19,0.35);
  B(0,0.52,0.02,0.08,0.08,0.50,0.17,0.17,0.19,0.30);
  B(0,0.46,-0.34,0.08,0.07,0.54,0.17,0.17,0.19,0.30);
  /* engine: a finned block */
  B(0,0.50,0.02,0.30,0.30,0.38,0.34,0.35,0.38,0.40);
  for(var f2=0;f2<3;f2++)B(0,0.40+f2*0.11,0.02,0.34,0.03,0.32,0.50,0.51,0.55,0.55);
  /* tank, seat, tail, tail light */
  B(0,0.76,0.20,0.30,0.22,0.42,Y[0],Y[1],Y[2],0.60);
  B(0,0.84,-0.16,0.26,0.10,0.34,0.13,0.13,0.15,0.12);
  B(0,0.80,-0.40,0.26,0.09,0.34,0.13,0.13,0.15,0.12);
  B(0,0.64,-0.60,0.22,0.08,0.30,Y[0]*0.88,Y[1]*0.88,Y[2]*0.88,0.40);
  B(0,0.72,-0.78,0.14,0.07,0.05,0.95,0.16,0.12,0.50);
  /* front end: two thin raked fork tubes, a lower slider each side at the axle,
     top yoke, headstock, fender, headlight */
  B(-0.11,0.80,0.49,0.048,0.45,0.048,0.42,0.44,0.48,0.75,-0.414);
  B( 0.11,0.80,0.49,0.048,0.45,0.048,0.42,0.44,0.48,0.75,-0.414);
  B(-0.11,0.49,0.625,0.072,0.38,0.072,0.26,0.27,0.30,0.60,-0.414);
  B( 0.11,0.49,0.625,0.072,0.38,0.072,0.26,0.27,0.30,0.60,-0.414);
  B(0,1.00,0.40,0.32,0.07,0.14,0.44,0.46,0.50,0.60);
  B(0,0.90,0.34,0.13,0.24,0.15,0.30,0.31,0.34,0.45);
  B(0,0.66,0.74,0.20,0.05,0.30,Y[0]*0.9,Y[1]*0.9,Y[2]*0.9,0.35);
  B(0,0.88,0.50,0.17,0.15,0.10,1.0,0.95,0.72,0.70);
  /* handlebar, grips, mirror stalks and mirrors */
  B(0,1.07,0.42,0.64,0.05,0.06,CH[0],CH[1],CH[2],0.55);
  B(-0.28,1.07,0.42,0.05,0.05,0.16,0.14,0.14,0.16,0.25);
  B( 0.28,1.07,0.42,0.05,0.05,0.16,0.14,0.14,0.16,0.25);
  B(-0.29,1.02,0.36,0.09,0.09,0.13,0.10,0.10,0.12,0.20);
  B( 0.29,1.02,0.36,0.09,0.09,0.13,0.10,0.10,0.12,0.20);
  B(-0.26,1.18,0.40,0.025,0.18,0.025,0.60,0.62,0.66,0.50);
  B( 0.26,1.18,0.40,0.025,0.18,0.025,0.60,0.62,0.66,0.50);
  B(-0.27,1.28,0.40,0.15,0.11,0.04,0.20,0.22,0.26,0.60);
  B( 0.27,1.28,0.40,0.15,0.11,0.04,0.20,0.22,0.26,0.60);
  /* swingarm stops at the rear axle, exhaust ends short of the tyre, foot pegs */
  B(0,0.44,-0.40,0.08,0.07,0.42,0.17,0.17,0.19,0.30);
  B(0.17,0.40,-0.28,0.075,0.075,0.40,0.40,0.41,0.44,0.75);
  B(-0.19,0.42,0.02,0.16,0.05,0.10,CH[0],CH[1],CH[2],0.30);
  B( 0.19,0.42,0.02,0.16,0.05,0.10,CH[0],CH[1],CH[2],0.30);
  /* the rider, only when he is on it: sitting down on the seat, elbows and knees bent */
  if(c===P.car&&!fallen){
    var skin=[0.82,0.62,0.46], shirt=[0.20,0.40,0.76], jeans=[0.20,0.24,0.38], boot=[0.12,0.12,0.14];
    B(0,0.88,-0.12,0.34,0.20,0.34,jeans[0],jeans[1],jeans[2],0.20);
    B(0,1.01,-0.07,0.34,0.22,0.30,shirt[0],shirt[1],shirt[2],0.25);
    B(0,1.20,-0.02,0.40,0.34,0.32,shirt[0],shirt[1],shirt[2],0.25);
    B(0,1.35,0.03,0.46,0.14,0.26,shirt[0],shirt[1],shirt[2],0.25);
    B(0,1.43,0.06,0.14,0.10,0.14,skin[0],skin[1],skin[2],0.20);
    B(0,1.50,0.08,0.22,0.22,0.22,skin[0],skin[1],skin[2],0.20);
    B(0,1.61,0.08,0.29,0.20,0.29,0.90,0.91,0.96,0.55);
    B(0,1.53,0.22,0.22,0.08,0.05,0.16,0.20,0.26,0.60);
    B(-0.245,1.23,0.105,0.13,0.24,0.14,shirt[0],shirt[1],shirt[2],0.25,-0.45);
    B( 0.245,1.23,0.105,0.13,0.24,0.14,shirt[0],shirt[1],shirt[2],0.25,-0.45);
    B(-0.27,1.13,0.17,0.13,0.13,0.14,shirt[0],shirt[1],shirt[2],0.25);
    B( 0.27,1.13,0.17,0.13,0.13,0.14,shirt[0],shirt[1],shirt[2],0.25);
    B(-0.28,1.09,0.275,0.12,0.12,0.26,shirt[0],shirt[1],shirt[2],0.25,0.36);
    B( 0.28,1.09,0.275,0.12,0.12,0.26,shirt[0],shirt[1],shirt[2],0.25,0.36);
    B(-0.29,1.04,0.37,0.11,0.11,0.13,skin[0],skin[1],skin[2],0.20);
    B( 0.29,1.04,0.37,0.11,0.11,0.13,skin[0],skin[1],skin[2],0.20);
    B(-0.17,0.77,0.01,0.15,0.15,0.30,jeans[0],jeans[1],jeans[2],0.20,0.68);
    B( 0.17,0.77,0.01,0.15,0.15,0.30,jeans[0],jeans[1],jeans[2],0.20,0.68);
    B(-0.20,0.67,0.13,0.16,0.16,0.16,jeans[0],jeans[1],jeans[2],0.20);
    B( 0.20,0.67,0.13,0.16,0.16,0.16,jeans[0],jeans[1],jeans[2],0.20);
    B(-0.20,0.565,0.095,0.14,0.24,0.15,jeans[0],jeans[1],jeans[2],0.20,0.30);
    B( 0.20,0.565,0.095,0.14,0.24,0.15,jeans[0],jeans[1],jeans[2],0.20,0.30);
    B(-0.19,0.44,0.06,0.14,0.10,0.26,boot[0],boot[1],boot[2],0.25);
    B( 0.19,0.44,0.06,0.14,0.10,0.26,boot[0],boot[1],boot[2],0.25);
  }
  shadowAt(c.x,c.z,1.4,2.1);
}
/* he comes off the bike instead of bouncing off the wall like a car does */
function bikeFall(c){
  if(c._fell)return;
  c._fell=1;c.fallen=true;c.v=0;c.kind='parked';c.parked=true;
  var dx=Math.cos(c.yaw)*1.15, dz=-Math.sin(c.yaw)*1.15;
  P.car=null;P.x=c.x+dx;P.z=c.z+dz;P.y=groundY(P.x,P.z);
  P.air=true;P.vy=3.4;P.sp=0;P.ry=c.yaw;
  cam.init=false;cam.yaw=c.yaw+Math.PI;
  setDriveUI(false);camShake(18);crashSfx(1.0);
  toast(t('bikeFall'));
  save();
}
/* the drawn body's own measurements, read off its vertices the first time it is asked for.
   drawCar appends ten floats a vertex (x,y,z, nx,ny,nz, r,g,b,a) into a buffer, so the body can
   be drawn into a scratch buffer and measured instead of guessed from a table. */
var CARBOX={};
function carBox(c){
  var k=c.vehicle==='mawg'?'mawg':(c.truck?'truck':'shell');
  if(CARBOX[k])return CARBOX[k];
  var r={f:1.98,b:-2.02,w:0.74,h:1.2};
  try{
    var buf={a:new Float32Array(600000),n:0,need:function(n){if(this.n+n>this.a.length){var b=new Float32Array(Math.max(this.a.length*2,this.n+n));b.set(this.a);this.a=b;}}};
    BelalModels.drawCar(buf,{x:0,z:0,yaw:0,col:[1,1,1],hood:false,vehicle:c.vehicle,truck:c.truck,rimAngle:0,_st:0},0,false,0);
    if(buf.n>0){
      var mnz=1e9,mxz=-1e9,mx=0,my=0;
      for(var i=0;i<buf.n;i+=10){
        var vx=buf.a[i],vy=buf.a[i+1],vz=buf.a[i+2];
        if(vz<mnz)mnz=vz; if(vz>mxz)mxz=vz;
        if(Math.abs(vx)>mx)mx=Math.abs(vx);
        if(vy>my)my=vy;
      }
      if(mxz>mnz)r={f:mxz,b:mnz,w:mx,h:my};
    }
  }catch(e){}
  CARBOX[k]=r;return r;
}
function drawCar(c){
  if(c.boat){drawBoat(c);return;}
  if(c.pt==='tuktuk'){drawTukTuk(c);return;}
  if(c.variant==='bike'){drawBike(c);return;}
  var y=groundY(c.x,c.z);
  var vv=c.variant||'sedan';
  /* a probe, not gameplay: counts which draw path the player's car took this frame, so a layer
     that draws nothing can be told apart from a layer that never runs. read window.__carDbg. */
  var _me=(c.kind==='player');
  var _DB=window.__carDbg=window.__carDbg||{frames:0,calls:0,corniche:0,plain:0,aids:0,nuts:0,varnt:'?'};
  if(_me){_DB.calls++;_DB.varnt=vv;}
  if(c.coastTaxi){
    BelalModels.place(DYN,'taxi',c.x,y,c.z,c.yaw);
    shadowAt(c.x,c.z,1.92,4.42);
  }else{
  /* one path for every body. the corniche coupe used to draw itself and return, so the car he
     drives was the only one on screen that never reached the detail pass below - no drawn glass,
     no drawn rim, and none of the parts added in later layers. body first, aids after. */
  if(c.corniche){if(_me)_DB.corniche++;
    BelalModels.drawCar(DYN,c,y,c===P.car&&(IN.brake||KEYS[' ']),NIGHT);
    shadowAt(c.x,c.z,2.12,4.45);
  }else{if(_me)_DB.plain++;
  var nm=CAR_MODEL[vv]||'car_sedan';
  pushMesh(nm,c.x,y,c.z,c.yaw,1,c.col,0.86,0,crashDmg(c.dmg||0),BODYH[vv]||1.35);
  shadowAt(c.x,c.z,1.72,4.10);
  }

  /* glass and wheels drawn as geometry: at 10 m on a phone the model's own windows and
     tyres vanish into the body colour. a dark band round the cabin and a light hub in the
     middle of each black tyre read at that distance. */
  var WH2=WH_CAR[c.corniche?'coupe':vv];
  if(WH2&&Math.hypot(c.x-cam.ex,c.z-cam.ez)<55){if(_me)_DB.aids++;
    var cy2=Math.cos(c.yaw), sy2=Math.sin(c.yaw);
    /* the glass sits inside each cabin at that model's own roof height, never on top of it */
    var GB=GLASS_BOX[vv]||[0.90,0.34,1.66,2.00];
    var dCam=Math.hypot(c.x-cam.ex,c.z-cam.ez);
    /* close up the model's own windows are perfectly legible, and a blended box sitting inside
       the cabin just fights them: it is a distance aid, so it only exists past 9 m. */
    /* the extra cabin band used to exist only past 9 m, so up close a car relied on its model's
       own windows - and some variants have none, which is the purple car with no glass at all.
       it is drawn at every distance now, except on the car he is sitting in or the booked car he
       is about to get into, where an opaque band would cover the driver drawn in the window. */
    var mineCar=(typeof P!=='undefined'&&c===P.car)||(typeof SUPER!=='undefined'&&SUPER&&SUPER.car===c);
    if((dCam>9.0||!mineCar)&&!c.corniche){
    /* pulled in from the cabin's own skin on every side: sitting flush with the roof edge made
       its top face z-fight with the model's window trim, which is the jagged dark line he saw
       running along the roof and the top of the windscreen. */
    var gz=(GLASS_Z[vv]||0);
    DYN.box(c.x+Math.sin(c.yaw)*gz, y+GB[0]-0.03, c.z+Math.cos(c.yaw)*gz, GB[2]-0.14, GB[1]-0.05, GB[3]-0.20, c.yaw, 0.07,0.08,0.11, 0.85);
    }
    /* the wheel face. the baked rim is painted with the BODY tint, so a red car came out with
       red rims and the wheel read as part of the body ("كل حاجة لونها أحمر"). a disc drawn here
       uses fixed colours that never come from c.col, so every car has the same dark alloy rim
       over its own black tyre. it is a disc, not a box: a box cannot be a wheel. */
    var RIMC=[0.30,0.31,0.34];
    for(var wi=0;wi<4;wi++){
      var lx=(wi%2)?WH2[0]:-WH2[0];
      var lz=(wi<2)?WH2[1]:WH2[2];
      var sgn=lx>0?1:-1;
      var face=WH2[4]||0.03;
      var hx=c.x+cy2*lx+sy2*lz+sgn*face*cy2, hz=c.z-sy2*lx+cy2*lz-sgn*face*sy2;
      /* the body is stretched taller, and the model's baked tyre stretches with it. a round
         tyre drawn over the corner covers it at the wheel's own radius, so the wheel stays round
         and the tyre keeps the size it always had. */
      if(!c.corniche){
        DYN.disc(hx, y+WH2[3], hz, WH2[3]*1.00, c.yaw, 12, 0.075,0.075,0.085, 0.10, 0, sgn);
        DYN.disc(hx+sgn*0.012*cy2, y+WH2[3], hz-sgn*0.012*sy2, WH2[3]*0.58, c.yaw, 10,
                 RIMC[0],RIMC[1],RIMC[2], 0.35, 0, sgn);
      }
      /* the nuts that hold the wheel on: five studs round the face, just proud of it */
      if(dCam<40){
        var NR=WH2[3]*0.30;
        for(var nj=0;nj<5;nj++){
          var na=nj*1.2566+0.31, c3=Math.cos(na), s3=Math.sin(na);
          DYN.box(hx+sgn*0.012*cy2+sy2*c3*NR, y+WH2[3]+s3*NR, hz-sgn*0.012*sy2+cy2*c3*NR,
                  0.042,0.042,0.030, c.yaw, 0.62,0.64,0.68, 0.35);
        }
      }
      /* the coupe's flank: a chrome handle on each door, and three vents behind each front wheel.
         the coupe's own handle is a charcoal bar at y 0.76, z -0.496, x +-1.05; chrome on top of
         it catches light at distance, where charcoal on a teal door is just a smudge. */
      if(c.corniche&&dCam<34){
        for(var sd=-1;sd<=1;sd+=2){
          DYN.box(c.x+cy2*(sd*1.062)+sy2*(-0.50), y+0.762, c.z-sy2*(sd*1.062)+cy2*(-0.50),
                  0.022,0.034,0.21, c.yaw, 0.72,0.74,0.78, 0.75);
          for(var vj=0;vj<3;vj++)
            DYN.box(c.x+cy2*(sd*1.058)+sy2*(0.90-vj*0.075), y+0.735, c.z-sy2*(sd*1.058)+cy2*(0.90-vj*0.075),
                    0.018,0.030,0.055, c.yaw, 0.07,0.07,0.08, 0.30);
        }
      }
      /* the coupe's wipers: two blades parked on the windscreen, one higher than the other,
         each with a short arm. only the coupe's screen has been measured. */
      if(c.corniche&&dCam<34){
        for(var wp=0;wp<2;wp++){
          var wA=(wp?0.075:-0.075), wY=(wp?1.012:0.982), wZ=(wp?0.995:1.035), wL=(wp?0.42:0.46);
          DYN.box(c.x+cy2*wA+sy2*wZ, y+wY, c.z-sy2*wA+cy2*wZ, wL, 0.026, 0.034, c.yaw+(wp?-0.09:0.11), 0.09,0.09,0.11, 0.60);
          var armX=wA+(wp?-wL*0.45:wL*0.45);
          DYN.box(c.x+cy2*armX+sy2*(wZ-0.055), y+wY+0.045, c.z-sy2*armX+cy2*(wZ-0.055), 0.030, 0.105, 0.030, c.yaw, 0.09,0.09,0.11, 0.60);
        }
      }
    }
  }
  }
  /* night: headlights, tail lights, and a cone of light on the road ahead */
  if(NIGHT>0.18&&!c.parked&&c.kind!=='parked'){
    var fx=Math.sin(c.yaw), fz=Math.cos(c.yaw), rx=Math.cos(c.yaw), rz=-Math.sin(c.yaw);
    /* layer 4: the lamp offsets used to be fixed numbers (1.98 m front, 2.02 m back) tuned on the
       coupe, and every body that is longer or shorter than the coupe wore its lamps inside its
       own body - the van had none you could see. the offsets now come from each drawn body's own
       vertices: draw the body once into a scratch buffer, take its own nose, tail and half width,
       and put the lenses on that surface. three bodies are drawn (coupe shell, the mawg, the
       trailer), so it is measured three times in total and cached. */
    var bx=carBox(c);
    var nose=bx.f-0.07, tail=bx.b+0.07, lw=Math.min(bx.w*0.84,0.98);
    for(var s2=-1;s2<=1;s2+=2){
      /* these are lit meshes, not glow sprites: night ambient is only 0.07, so a colour of 1.8
         came out at 0.13 and the lamps never showed. the vertex colour has to carry the light. */
      DYN.box(c.x+fx*nose+rx*s2*lw, y+0.62, c.z+fz*nose+rz*s2*lw, 0.34,0.20,0.14, c.yaw, 11.0,10.2,7.2, 0.85);
      DYN.box(c.x+fx*tail+rx*s2*(lw+0.04), y+0.66, c.z+fz*tail+rz*s2*(lw+0.04), 0.28,0.15,0.13, c.yaw, 7.0,0.60,0.35, 0.60);
    }
    /* the beam on the road: a near bright patch and a wider dimmer one ahead of it, so the
       shape reads as a cone from the front instead of a flat rectangle */
    /* three tapering segments rather than one rectangle: one wide box read as a white slab
       with hard edges. each is dimmer than the one before it, so the beam fades with distance. */
    /* layer 4: three rectangles of light read as a painted slab, because each one has a hard
       edge and a flat fill and the steps between them are visible. the beam is now a ladder of
       short segments that widen and fade with distance - ten steps instead of three, each one
       dimmer and wider than the last, so the falloff is smooth and the far end has no square
       cut. the near end starts at the bumper, not a metre out in the road. */
    var BSEG=26;
    for(var bs=0;bs<BSEG;bs++){
      var bt=bs/(BSEG-1), bd=2.0+bt*9.2;
      var bw=1.35+bt*3.0, bl=0.75+bt*0.6;
      var bf=Math.pow(1.0-bt,1.7);
      DYN.box(c.x+fx*bd, y+0.062-bt*0.006, c.z+fz*bd, bw,0.02,bl, c.yaw,
              (0.30+2.35*bf), (0.24+1.86*bf), (0.15+1.18*bf), 0.05);
    }
  }   /* inside the tyres: at 2.3 it stuck out past the wheel and read as a black flap */
}
/* ==========================================================================================
   A PERSON, built from primitives for anyone close enough to be looked at. The mesh is a
   single baked figure with no face and no build of its own: at 8 m it is a coloured shape,
   which is what he saw as "people who are not people". Inside 22 m the figure below is drawn
   instead, with a face (nose, brow, eyes, mouth), a torso that has shoulders, a chest and a
   waist, one of three builds, and that person's own clothing and skin colours.
   ========================================================================================== */
var SKINS=[[0.96,0.78,0.63],[0.88,0.68,0.50],[0.74,0.55,0.39],[0.58,0.42,0.30],[0.42,0.30,0.22]];
var HAIRS=[[0.16,0.12,0.10],[0.36,0.24,0.15],[0.52,0.38,0.22],[0.10,0.09,0.09],[0.62,0.58,0.55]];
function pedLook(pd){
  /* one look per person, fixed at spawn: two people are never the same figure twice */
  if(pd._look)return pd._look;
  var h=Math.abs(Math.sin(pd.x*12.9898+pd.z*78.233)*43758.5453);
  var f=h-Math.floor(h);
  var sk=SKINS[(f*SKINS.length)|0], hr=HAIRS[((f*97)%1*HAIRS.length)|0]||HAIRS[0];
  var b=pd.build===undefined?((f*7)|0)%3:pd.build;
  pd._look={skin:sk,hair:hr,build:b};
  return pd._look;
}
function drawPedBody(pd,y){
  var LK=pedLook(pd), SK=LK.skin, HR=LK.hair;
  var s=(pd.sz||1);
  var bd=LK.build;                       /* 0 slim, 1 average, 2 stocky */
  var wf=bd===0?0.86:(bd===2?1.16:1.0);  /* how wide he is */
  var lf=bd===0?1.04:(bd===2?0.93:1.0);  /* how long his legs are */
  var cy=Math.cos(pd.yaw), sy=Math.sin(pd.yaw);
  /* a stoop is a lean of everything above the waist, not a smaller person: the upper body goes
     forward and down by an amount that grows with height, so the shoulders round and the head
     comes out over the chest. it is what makes an old body read as old at phone size. */
  var ST=pd.stoop||0;
  function B(lx,ly,lz,sx,syy,sz,r,g,b,sp){
    var up=(ly>0.95)?(ly-0.95):0;
    var fz=lz+up*ST*1.35, fy=ly-up*ST*0.42;
    DYN.box(pd.x+(lx*cy+fz*sy)*s, y+fy*s, pd.z+(-lx*sy+fz*cy)*s,
            sx*s, syy*s, sz*s, pd.yaw, r,g,b, sp===undefined?0.16:sp);
  }
  var C=pd.col, CD=[C[0]*0.80,C[1]*0.80,C[2]*0.80];
  var TR=pd.tr||[0.28,0.30,0.36], TRD=pd.tr?[pd.tr[0]*0.75,pd.tr[1]*0.75,pd.tr[2]*0.75]:[0.21,0.23,0.28];
  var SH=[0.12,0.12,0.14];
  /* walk cycle: legs and arms swing from the same phase, opposite to each other */
  var ph=pd.ph*3.0, sw=Math.sin(ph)*0.42*Math.min(1,(pd.v||1.2)/1.6);
  var swing=sw*0.55;
  /* ---- legs: thigh, shin, shoe, each swung about the hip ---- */
  for(var lg=0;lg<2;lg++){
    var sgn=lg?1:-1, a=swing*sgn;
    var hz=Math.sin(a)*0.40, hx=sgn*0.135*wf;
    var kneeY=0.46*lf, hipY=0.90*lf;
    var kz=hz*1.5;
    B(hx,hipY-0.22*lf,hz*0.5,0.20*wf,0.46*lf,0.22, TR[0],TR[1],TR[2],0.14);
    B(hx,kneeY-0.20*lf,kz*0.55,0.17*wf,0.42*lf,0.19, TRD[0],TRD[1],TRD[2],0.14);
    B(hx,0.055,kz*0.75+0.05,0.18*wf,0.11,0.30, SH[0],SH[1],SH[2],0.2);
  }
  /* ---- torso: waist, chest, shoulders. three widths, not one slab ---- */
  var FW=pd.fem?1:0;   /* narrower shoulders and waist, so she is not him in silhouette */
  /* ---- hips and waist: narrower than the chest, so the torso has a shape ----
     FW was declared below this line, so the hips box was built with a NaN width and never drew -
     and every NaN box in the static buffer came from this same class of mistake. */
  B(0,0.92*lf,0,(0.44+0.035*FW)*wf,0.18,0.26, TR[0],TR[1],TR[2],0.14);
  /* the tee hem. FW used to be declared below this box, so its width was NaN and the box never
     drew at all: that is the strip of skin between the tee and the jeans. declared first, and
     the hem now runs down over the waistband so nothing shows at any angle. */
  B(0,1.065,0,(0.42-0.055*FW)*wf,0.20,0.255, CD[0],CD[1],CD[2],0.18);   /* hem 0.965-1.165, waistband top 1.01: a normal tee, no skin */
  B(0,1.20,0,0.46*wf,0.16,0.26, C[0],C[1],C[2],0.18);
  if(C[0]+C[1]+C[2]>0.55)   /* the fold of light is for a coloured tee: on black it read as a
                               grey stripe down the chest, so a dark tee gets no fold at all */
  B(0,1.19,0.128,0.085,0.30,0.012, C[0]*1.22+0.012,C[1]*1.22+0.012,C[2]*1.22+0.014,0.30);
  B(0,1.34,0,(0.52-0.055*FW)*wf,0.14,0.27, C[0],C[1],C[2],0.18);
  B(0,1.395,0,(0.58-0.145*FW)*wf,0.075,0.26, CD[0],CD[1],CD[2],0.16);   /* shoulders */
  B(-0.058,1.446,0,0.058,0.034,0.150, CD[0]*0.82,CD[1]*0.82,CD[2]*0.82,0.14);  /* collar, left */
  B( 0.058,1.446,0,0.058,0.034,0.150, CD[0]*0.82,CD[1]*0.82,CD[2]*0.82,0.14);  /* collar, right */
  B(0,1.418,0,0.062,0.026,0.140, CD[0]*0.74,CD[1]*0.74,CD[2]*0.74,0.12);      /* the notch between them */
  /* ---- arms: upper and fore, swung opposite the legs ---- */
  for(var ar=0;ar<2;ar++){
    var sgn2=ar?1:-1, aa=-swing*sgn2;
    var ax=sgn2*(0.32-0.045*FW)*wf, az=Math.sin(aa)*0.26;
    /* the sleeve is its own box, proud of the torso and set at a different depth, so the tee
       has a shoulder seam to read by instead of one flat black wall */
    B(ax,1.235,az*0.6,0.155,0.30,0.185, C[0]*0.94,C[1]*0.94,C[2]*0.94,0.16);
    B(ax*0.86,1.352,az*0.5,0.145,0.045,0.175, C[0]*0.78,C[1]*0.78,C[2]*0.78,0.12); /* seam */
    B(ax,0.98,az,0.13,0.30,0.15, SK[0],SK[1],SK[2],0.2);
    B(ax,0.83,az+0.02,0.12,0.10,0.13, SK[0]*0.95,SK[1]*0.95,SK[2]*0.95,0.2);
    if(pd.knife){
      /* a knife held up and forward. Axis-aligned boxes only, so the blade is a four-step
         stair that climbs away from the hand: dark grip, then grey metal narrowing to a
         point. From the front it reads as a spike rising in front of the chest. */
      B(ax,0.848,az+0.045,0.036,0.036,0.095, 0.145,0.115,0.095,0.25);   /* grip */
      B(ax,0.872,az+0.098,0.032,0.026,0.026, 0.34,0.34,0.36,0.30);      /* guard */
      B(ax,0.898,az+0.155,0.020,0.072,0.070, 0.50,0.53,0.58,0.75);
      B(ax,0.952,az+0.215,0.018,0.070,0.060, 0.55,0.58,0.63,0.78);
      B(ax,1.004,az+0.262,0.014,0.058,0.046, 0.62,0.65,0.70,0.82);
      B(ax,1.046,az+0.294,0.009,0.034,0.028, 0.70,0.73,0.78,0.85);      /* point */
    }
  }
  /* ---- neck and head ---- */
  B(0,1.47,0,0.145,0.17,0.145, SK[0]*0.92,SK[1]*0.92,SK[2]*0.92,0.2);
  var EY=(pd.eye||[0.28,0.50,0.76]);   /* iris colour: blue unless the person has another */
  var FM=pd.fem?1:0;   /* a softer head: narrower skull, bigger eyes, smaller nose and chin */
  B(0,1.60,0,0.25-0.050*FM,0.20,0.24, SK[0],SK[1],SK[2],0.2);        /* skull */
  B(0,1.712,-0.022,0.262,0.088,0.225, HR[0],HR[1],HR[2],0.14);  /* crown, behind the hairline */
  B(0,1.690,0.060,0.238,0.052,0.045, HR[0]*1.05,HR[1]*1.05,HR[2]*1.04,0.20); /* the sweep over the brow */
  B(0,1.645,-0.098,0.240,0.155,0.070, HR[0]*0.94,HR[1]*0.94,HR[2]*0.94,0.12); /* mass at the back */
  if(FM){                                                   /* a fall of hair down the back */
    B(0,1.60,-0.115,0.24,0.26,0.06, HR[0],HR[1],HR[2],0.12);
    B(-0.118,1.60,-0.01,0.045,0.30,0.19, HR[0]*0.97,HR[1]*0.97,HR[2]*0.97,0.12);
    B( 0.118,1.60,-0.01,0.045,0.30,0.19, HR[0]*0.97,HR[1]*0.97,HR[2]*0.97,0.12);
    B(0,1.44,-0.115,0.20,0.14,0.055, HR[0]*0.94,HR[1]*0.94,HR[2]*0.94,0.12);   /* hair past the nape */
  }
  B(0,1.66,-0.10,0.24,0.13,0.07, HR[0],HR[1],HR[2],0.14);   /* hair at the back */
  if(pd.scarf){
    /* a headscarf, drawn over the hair: crown, a fall each side of the face, and the ends over the
       shoulders. this is the shape that reads as an older woman at a glance, more than any colour. */
    var SC=pd.scarfCol||[0.30,0.26,0.36];
    B(0,1.742,-0.015,0.290,0.100,0.278, SC[0],SC[1],SC[2],0.16);
    B(0,1.700,-0.118,0.278,0.180,0.075, SC[0]*0.94,SC[1]*0.94,SC[2]*0.94,0.12);
    B(-0.146,1.585,-0.02,0.042,0.290,0.235, SC[0]*0.97,SC[1]*0.97,SC[2]*0.97,0.12);
    B( 0.146,1.585,-0.02,0.042,0.290,0.235, SC[0]*0.97,SC[1]*0.97,SC[2]*0.97,0.12);
    B(0,1.700,0.088,0.250,0.055,0.060, SC[0]*1.04,SC[1]*1.04,SC[2]*1.04,0.18);
    B(-0.108,1.430,-0.060,0.090,0.240,0.055, SC[0]*0.90,SC[1]*0.90,SC[2]*0.90,0.10);
    B( 0.108,1.430,-0.060,0.090,0.240,0.055, SC[0]*0.90,SC[1]*0.90,SC[2]*0.90,0.10);
  }
  if(pd.cap){
    /* a cap: crown over the hair, brim out over the brow, so the group reads at a distance */
    var CC=pd.capCol||[0.13,0.15,0.20];
    B(0,1.762,-0.01,0.272,0.062,0.262, CC[0],CC[1],CC[2],0.20);
    B(0,1.742,0.152,0.250,0.024,0.115, CC[0]*0.92,CC[1]*0.92,CC[2]*0.92,0.16);
  }
  /* the face: brow, eyes, nose and mouth on the +z side, so a person reads as a person */
  /* the skull's own front face is at z=+0.12: every feature has to stand proud of that
     surface or it is buried inside the head and the person reads as a blank ball */
  B(-0.062,1.650+0.004*FM,0.128,0.076-0.012*FM,0.026-0.010*FM,0.03, HR[0]*0.62,HR[1]*0.62,HR[2]*0.62,0.1); /* brow L */
  B( 0.062,1.650+0.004*FM,0.128,0.076-0.012*FM,0.026-0.010*FM,0.03, HR[0]*0.62,HR[1]*0.62,HR[2]*0.62,0.1); /* brow R */
  B(-0.055-0.002*FM,1.618,0.132,0.048+0.016*FM,0.038+0.013*FM,0.02, 0.97,0.97,0.95,0.35);   /* eye white */
  B( 0.055+0.002*FM,1.618,0.132,0.048+0.012*FM,0.038+0.010*FM,0.02, 0.97,0.97,0.95,0.35);
  /* iris and pupil: the iris colour is the person's own, the pupil a small dark dot in front */
  B(-0.055-0.002*FM,1.618,0.142,0.024,0.026+0.004*FM,0.018, EY[0],EY[1],EY[2],0.22);   /* iris */
  B( 0.055+0.002*FM,1.618,0.142,0.024,0.026+0.004*FM,0.018, EY[0],EY[1],EY[2],0.22);
  B(-0.055-0.002*FM,1.618,0.150,0.011,0.013,0.014, 0.07,0.06,0.05,0.10);   /* pupil */
  B( 0.055+0.002*FM,1.618,0.150,0.011,0.013,0.014, 0.07,0.06,0.05,0.10);
  /* no nose: the box stood proud of the face like a shelf. flat face, eyes/brows/mouth only. */
  /* closed mouth: one thin line, no opening and no red interior. the old open box read as a doll. */
  B(0,1.545,0.140,0.072-0.022*FM,0.009,0.016, 0.46,0.27,0.25,0.10);
  B(0,1.560,0.134,0.11-0.032*FM,0.012,0.02, SK[0]*0.90,SK[1]*0.88,SK[2]*0.86,0.1); /* chin line */
  /* form on the face: a lit forehead, a lit cheekbone each side, a shadowed jaw. one flat box
     face gives a head no shape at all, which is what made her read as a board with eyes. */
  B(0,1.678+0.004*FM,0.126,0.20-0.040*FM,0.030,0.016, SK[0]*1.045,SK[1]*1.045,SK[2]*1.035,0.30); /* forehead */
  B(-0.078,1.612,0.126,0.052,0.042,0.014, SK[0]*1.030,SK[1]*1.030,SK[2]*1.022,0.28);  /* cheekbone */
  B( 0.078,1.612,0.126,0.052,0.042,0.014, SK[0]*1.030,SK[1]*1.030,SK[2]*1.022,0.28);
  B(0,1.524,0.128,0.135-0.035*FM,0.026,0.014, SK[0]*0.885,SK[1]*0.870,SK[2]*0.855,0.16); /* jaw shadow */
  B(-0.125,1.60,0.06,0.02,0.09,0.05, SK[0]*0.94,SK[1]*0.94,SK[2]*0.94,0.15); /* ears */
  B( 0.125,1.60,0.06,0.02,0.09,0.05, SK[0]*0.94,SK[1]*0.94,SK[2]*0.94,0.15);
}
/* the far version of a person, drawn from the SAME look as the near one: his own skin, his own
   hair, his own shirt and trousers. it used to swap to a shared mesh model at 22 m, and that
   mesh carries its own baked face and clothes, so every pedestrian changed clothes and lost his
   face the moment he crossed that line. five boxes cost less than the mesh did. */
function drawPedFar(pd,y){
  var LK=pedLook(pd), SK=LK.skin, HR=LK.hair;
  var s=(pd.sz||1), C=pd.col||[0.5,0.5,0.55];
  var TR=pd.tr||[0.28,0.30,0.36];
  var cy=Math.cos(pd.yaw), sy=Math.sin(pd.yaw);
  function B(lx,ly,lz,sx,syy,sz,r,g,b,sp){
    DYN.box(pd.x+(lx*cy+lz*sy)*s, y+ly*s, pd.z+(-lx*sy+lz*cy)*s,
            sx*s, syy*s, sz*s, pd.yaw, r,g,b, sp===undefined?0.16:sp);
  }
  var swing=Math.sin(pd.ph*3.0)*0.22;
  B(-0.10,0.46+swing*0.18,0,0.18,0.86,0.20, TR[0],TR[1],TR[2],0.14);
  B( 0.10,0.46-swing*0.18,0,0.18,0.86,0.20, TR[0],TR[1],TR[2],0.14);
  B(0,1.16,0,0.42,0.62,0.26, C[0],C[1],C[2],0.16);
  B(0,1.50,0,0.34,0.13,0.22, SK[0],SK[1],SK[2],0.18);      /* neck and jaw, in his own skin */
  B(0,1.63,-0.01,0.26,0.24,0.24, SK[0],SK[1],SK[2],0.20);  /* head */
  B(0,1.72,-0.02,0.27,0.10,0.25, HR[0],HR[1],HR[2],0.16);  /* hair, his own colour */
}
function drawPed(pd){
  if(pd.mode==='gone')return;   /* the corner is cleared */
  var y=groundY(pd.x,pd.z);
  var near=1;
  if(typeof cam!=='undefined'&&cam&&cam.ex!==undefined)
    near=Math.hypot(pd.x-cam.ex,pd.z-cam.ez)<22?1:0;
  if(near){ drawPedBody(pd,y); }
  else{ drawPedFar(pd,y); }
  shadowAt(pd.x,pd.z,0.8,0.8);
}
function drawPlayer(){
  /* the free camera can end up inside the character; his own sleeve hanging in frame is worse
     than not seeing him, so skip the mesh when the camera is right on top of him */
  if(typeof FREE!=='undefined'&&FREE)return;   /* debug free camera: keep his own limbs out of the shot */
  /* when the shot is on somebody else, the player is not in it: the lens stands where he is, so his
     own head fills the left edge of every cast close-up. */
  /* the rule used to be "if somebody else is speaking, he is not drawn at all", from when the lens
     stood where he stood and his head filled every close-up. now that the lens is a real rig, that
     rule leaves the scene playing to an empty room: he is the subject of half these lines. so he
     is only left out when the camera is genuinely on top of him. */
  if(typeof QP!=='undefined'&&QP&&QP.on){
    var _w=(QP.who==='app')?'yazan':QP.who;
    if(_w&&_w!=='yazan'&&typeof cam!=='undefined'&&cam&&cam.ex!==undefined&&
       Math.hypot(cam.ex-P.x,cam.ez-P.z)<1.10)return;
  }
  if(typeof cam!=='undefined'&&cam&&cam.ex!==undefined){
    if(Math.hypot(cam.ex-P.x,cam.ez-P.z)<0.85&&Math.abs(cam.ey-P.y)<2.6)return;
  }
  var y=P.y;
  var sp=P.sp||0;
  var mode=sp>0.6?(sp>5.2?'run':'walk'):'idle';
  var ph=mode==='run'?(P.anim*1.35)|0:(mode==='walk'?(P.anim*1.5)|0:(P.anim*0.6)|0);
var HERO_DRAW=1;
  /* the hero body is always drawn in the file he gets. the harness can still switch it off to see
     the shipped model underneath, but that switch is removed by build.sh, so nothing in the shipped
     file can turn it off - same rule as the GTAH hooks. */
  if(typeof drawHero==='function'&&HERO_DRAW){drawHero();}
  else pushMesh('char_man',P.x,y,P.z,P.ry,1,[0.95,0.95,1.0],0.0,charFrame(mode,ph));
  if(typeof heroHeadOver==='function'&&window.HEAD_ON){heroHeadOver();}
  /* indoors the player's oval was the same 0.85 blob as on a pavement: a near-black hole on a
     lamp-lit wooden floor. smaller and brown in a room, unchanged outside. */
  if(typeof INDOOR!=='undefined'&&INDOOR)shadowAt(P.x,P.z,0.42,0.40,P.y0+0.010,0.26,0.16,0.09,0.52);
  else shadowAt(P.x,P.z,0.85,0.85);
  /* the staged cast, from the one place that is known to put an oval on the ground: his own.
     the cast is not drawn through the pedestrian path, and every attempt to shadow them there
     pushed quads that never reached the frame. */
  if(typeof QP!=='undefined'&&QP&&QP.on&&QP.cast){
    for(var _ck in QP.cast){
      var _cp=QP.cast[_ck];
      if(!_cp||_cp.x===undefined||_cp.mode==='gone')continue;
      if(_ck===(QP.who==='app'?'yazan':QP.who))continue;
      shadowAt(_cp.x,_cp.z,0.85,0.85);
    }
  }
  /* and the walkers, from the same site and for the same reason: the pedestrian draw path is the
     one that pushes shadow quads which never reach the frame. only bodies near the lens, so the
     buffer is not filled by people nobody can see. */
  if(typeof peds!=='undefined'&&typeof cam!=='undefined'&&cam&&cam.ex!==undefined){
    for(var _pi=0;_pi<peds.length;_pi++){
      var _pp=peds[_pi];
      if(!_pp||_pp.x===undefined||_pp.hold||_pp.mode==='gone')continue;
      if(Math.hypot(_pp.x-cam.ex,_pp.z-cam.ez)>26)continue;
      shadowAt(_pp.x,_pp.z,0.8,0.8);
    }
  }
  if(typeof drawHeld==='function')drawHeld();
}
/* ==========================================================================================
   THE PLAYER: a jointed figure built from primitives, so knees and elbows actually bend.
   Local frame: +z forward, +y up, feet on y0.  Every limb is a chain of segments that
   rotate about its joint, and the whole figure is yawed by L.ry at draw time.
   ========================================================================================== */
/* the shirt he is wearing. the clothes shop is the only thing that changes it, and it rides in
   the save, so the colour he picked is the colour he comes back in. */
var SHIRTS=[
  {n:'أسود',tee:[0.09,0.09,0.11],teeD:[0.055,0.055,0.07],teeL:[0.155,0.155,0.185]},
  {n:'أبيض',tee:[0.90,0.90,0.92],teeD:[0.74,0.74,0.77],teeL:[0.98,0.98,1.0]},
  {n:'أحمر',tee:[0.72,0.13,0.14],teeD:[0.52,0.08,0.09],teeL:[0.88,0.22,0.22]},
  {n:'أزرق',tee:[0.16,0.34,0.72],teeD:[0.10,0.24,0.54],teeL:[0.24,0.46,0.86]},
  {n:'أخضر',tee:[0.15,0.55,0.32],teeD:[0.09,0.40,0.22],teeL:[0.22,0.68,0.42]},
  {n:'أصفر',tee:[0.86,0.72,0.16],teeD:[0.66,0.54,0.10],teeL:[0.95,0.84,0.30]}
];
function applyShirt(){
  var i=(typeof G!=='undefined'&&G&&typeof G.shirt==='number')?G.shirt:0;
  var p=SHIRTS[((i%SHIRTS.length)+SHIRTS.length)%SHIRTS.length];
  HERO.tee=p.tee.slice();HERO.teeD=p.teeD.slice();HERO.teeL=p.teeL.slice();
}
var HERO={
  y0:0, ry:0, x:0, z:0,
  hip:0.92, knee:0.46, ankle:0.11,
  waist:1.04, chest:1.26, shoulder:1.40, neck:1.50,
  headC:1.678, top:1.79,
  skin:[0.97,0.79,0.64], skinD:[0.90,0.71,0.56], skinL:[1.00,0.86,0.73],
  hair:[0.325,0.245,0.185], hairL:[0.405,0.315,0.245],   /* plain mid brown, cooler, under the tan skin */
  tee:[0.09,0.09,0.11], teeD:[0.055,0.055,0.07], teeL:[0.155,0.155,0.185],   /* black tee */
  trou:[0.40,0.50,0.78], trouD:[0.31,0.40,0.65],   /* light blue jeans: 0.56/0.64/0.81 rendered grey under the key light */
  shoe:[0.15,0.15,0.17], shoeD:[0.10,0.10,0.12],
  white:[0.97,0.97,0.98], iris:[0.33,0.19,0.10], pupil:[0.05,0.04,0.04],
  lip:[0.68,0.38,0.36], lipD:[0.58,0.30,0.29], brow:[0.26,0.18,0.12]
};
/* place a box in the character's local frame: lx right, ly up from the feet, lz forward */
function hBox(L,lx,ly,lz,sx,sy,sz,rx,r,g,b,spec){
  var cy=Math.cos(L.ry), sy2=Math.sin(L.ry);
  /* same convention as the verified wheel/dent code: local +z -> (sin,cos), local +x -> (cos,-sin) */
  var bx=L.x+lx*cy+lz*sy2, by=L.y0+ly, bz=L.z-lx*sy2+lz*cy;
  /* HERO_BOX lets the same rig be emitted into another buffer: the driver in the car is the same
     man as the one on foot, built by the same code, not a lookalike made of boxes. */
  if(HERO_BOX){HERO_BOX(bx,by,bz,sx,sy,sz,L.ry,r,g,b,spec===undefined?0.18:spec,rx||0);return;}
  DYN.box(bx,by,bz,sx,sy,sz, L.ry, r,g,b, spec===undefined?0.18:spec, rx||0);
}
/* walk a segment: from a joint at (ly,lz) going down `len` at pitch `a` (positive = swings back) */
function hEnd(ly,lz,len,a){ var ca=Math.cos(a), sa=Math.sin(a); return [ly-len*ca, lz-len*sa]; }

/* ---------------------------------------------------------------- the head */
/* the face itself is a texture (FACETEX); this builds the head it sits on and lays the quad */
/* one vertical panel of the face: edge A at (ax,az) to edge B at (bx,bz), u across A->B */
function facePanel(L,ax,az,bx,bz,y0,y1,u0,u1,sh){
  var cy=Math.cos(L.ry), sy=Math.sin(L.ry);
  var TGT=FACE_TGT;
  if(TGT){TGT.need(9*6);}
  else if(FACEN+6>24) return;
  var P=[[ax,az,y1,u0],[bx,bz,y1,u1],[ax,az,y0,u0],[bx,bz,y1,u1],[bx,bz,y0,u1],[ax,az,y0,u0]];
  var B=TGT?TGT.a:FACEB;
  var o=TGT?TGT.n:FACEN*9;
  for(var i=0;i<6;i++){
    var q=P[i];
    B[o++]=L.x+q[0]*cy+q[1]*sy;
    B[o++]=L.y0+q[2];
    B[o++]=L.z-q[0]*sy+q[1]*cy;
    B[o++]=q[3];
    B[o++]=(q[2]===y1)?0:1;
    B[o++]=sh;B[o++]=sh;B[o++]=sh;
    B[o++]=1;
  }
  if(TGT) TGT.n+=6; else FACEN+=6;
}
/* the shirt mark: one flat quad on the chest, carrying the LOGOTEX pixels. Not a box: it has
   no depth, so it sits on the shirt instead of standing off it. */
var LOGB=new Float32Array(9*12), LOGN=0;
function logoQuad(L,y0,y1,hw,z){
  var cy=Math.cos(L.ry), sy=Math.sin(L.ry);
  if(LOGN+6>12) return;
  var P=[[-hw,z,y1,0],[hw,z,y1,1],[-hw,z,y0,0],[hw,z,y1,1],[hw,z,y0,1],[-hw,z,y0,0]];
  var o=LOGN*9;
  for(var i=0;i<6;i++){
    var q=P[i];
    LOGB[o++]=L.x+q[0]*cy+q[1]*sy;
    LOGB[o++]=L.y0+q[2];
    LOGB[o++]=L.z-q[0]*sy+q[1]*cy;
    LOGB[o++]=q[3];
    LOGB[o++]=(q[2]===y1)?0:1;
    LOGB[o++]=1;LOGB[o++]=1;LOGB[o++]=1;
    LOGB[o++]=1;
  }
  LOGN+=6;
}
/* the whole face: a flat middle and two cheek panels angled back, so a three-quarter view sees a
   cheek going round the corner instead of the edge of a plate */
function pushFaceQuad(L,w,y0,y1,z){
  if(!FACE_TGT) FACEN=0;
  var hw=w*0.5, cw=hw*0.80, cb=hw*0.80, d=0.028;
  facePanel(L,-cw,z, cw,z, y0,y1, 0.17,0.83, 1.00);
  facePanel(L,-hw,z-d, -cb,z, y0,y1, 0.00,0.17, 0.92);
  facePanel(L, cb,z, hw,z-d, y0,y1, 0.83,1.00, 0.92);
}
function heroHead(L,t,sc){
  sc=sc||1;
  var HC=HERO.headC;
  function hb(lx,ly,lz,sx,sy,sz,rx,r,g,b,spec){
    hBox(L, lx*sc, HC+(ly-HC)*sc, lz*sc, sx*sc, sy*sc, sz*sc, rx, r,g,b,spec);
  }
  var SK=HERO.skin, SKD=HERO.skinD, SKL=HERO.skinL, HA=HERO.hair, HAL=HERO.hairL;
  var FZ=0.104;          /* the face plane: the front-most thing on the head */
  var SKB=0.074;         /* the skull's own front, behind the cheek panels */
  /* skull: front pulled back behind the face panels, so no box corner cuts the cheek */
  hb(0,HC-0.004,SKB-0.076, 0.176,0.170,0.152,0, SK[0],SK[1],SK[2],0.22);
  /* cheeks and jaw, stepping in and back from the face plane */
  hb(0,HC-0.062,SKB-0.068, 0.158,0.098,0.140,0, SK[0]*0.99,SK[1]*0.98,SK[2]*0.97,0.20);
  hb(0,HC-0.124,SKB-0.060, 0.120,0.062,0.122,0, SK[0]*0.98,SK[1]*0.97,SK[2]*0.96,0.18);
  hb(0,HC-0.152,SKB-0.052, 0.086,0.030,0.100,0, SK[0]*0.97,SK[1]*0.96,SK[2]*0.95,0.16);
  /* side light: a thin lifted plane over each side of the skull, so the shadow side of the head
     reads as skin instead of a grey board */
  hb(-0.0885,HC-0.004,-0.012, 0.004,0.164,0.146,0, SKL[0]*1.85,SKL[1]*1.48,SKL[2]*1.20,0.10);
  hb( 0.0885,HC-0.004,-0.012, 0.004,0.164,0.146,0, SKL[0]*1.85,SKL[1]*1.48,SKL[2]*1.20,0.10);
  /* ears */
  /* ears: a lit plate proud of the side of the head with a darker fold on it, so it reads as an ear
     and never as a hole in the head */
  /* the ear sits IN the skull, not on it: at 0.096 with a 16 mm plate it read as a disc stuck to
     the side of the head from any three-quarter angle, which the ride's camera is the first shot
     in the game to use. it is now inside the skull's own half-width, with only a few millimetres
     proud, and set back so the jaw in front of it overlaps its lower half. */
  for(var e2=-1;e2<=1;e2+=2){
    hb(e2*0.086,HC-0.008,-0.004, 0.012,0.058,0.044,0, SKL[0]*1.62,SKL[1]*1.42,SKL[2]*1.24,0.12);
    hb(e2*0.090,HC-0.006,-0.002, 0.005,0.034,0.026,0, SKL[0]*1.08,SKL[1]*0.92,SKL[2]*0.80,0.10);
    hb(e2*0.082,HC-0.034,-0.010, 0.012,0.013,0.024,0, SKL[0]*1.30,SKL[1]*1.12,SKL[2]*1.00,0.10);
  }
  /* no nose box: it stood off the face like a shelf. the face panel's own painted bridge is
     flat and stays; eyes, brows and mouth only in geometry. */
  /* hair: one crown that follows the skull and breaks at the hairline, a dome on top, a nape, and
     short side pieces. No brim, no lid: the face panel's own top edge is the hairline. */
  hb(0,HC+0.086,-0.028, 0.182,0.110,0.176,-0.09, HA[0],HA[1],HA[2],0.16);
  hb(0,HC+0.140,-0.032, 0.180,0.030,0.172,-0.09, HA[0],HA[1],HA[2],0.16);
  hb(0,HC+0.158,-0.036, 0.146,0.022,0.140,-0.09, HA[0],HA[1],HA[2],0.16);
  hb(0.030,HC+0.132,0.030, 0.070,0.038,0.062,-0.34, HAL[0]*1.06,HAL[1]*1.06,HAL[2]*1.04,0.16);
  /* a lighter sweep over the front of the crown, so the hair reads as a mass with a lit side
     instead of a black box beside a brown one */
  hb(0,HC+0.094,0.050, 0.178,0.070,0.022,-0.06, HAL[0]*1.28,HAL[1]*1.28,HAL[2]*1.26,0.18);
  hb(0,HC+0.040,-0.086, 0.172,0.090,0.030,0, HA[0]*0.86,HA[1]*0.86,HA[2]*0.86,0.12);
  hb(0,HC-0.020,-0.106, 0.150,0.056,0.044,0, HA[0],HA[1],HA[2],0.14);
  /* the side pieces sat outside the skull at 2.1x brightness: a lit brown slab standing proud of
     the head in profile. they are inside the silhouette now and only a shade lifted. */
  hb(-0.086,HC+0.086,-0.028, 0.005,0.100,0.164,0, HA[0]*1.28,HA[1]*1.22,HA[2]*1.16,0.12);
  hb( 0.086,HC+0.086,-0.028, 0.005,0.100,0.164,0, HA[0]*1.28,HA[1]*1.22,HA[2]*1.16,0.12);
  for(var s2=-1;s2<=1;s2+=2){
    hb(s2*0.084,HC+0.052,0.026, 0.018,0.036,0.062,-0.10, HA[0],HA[1],HA[2],0.14);
    hb(s2*0.086,HC+0.030,-0.020, 0.014,0.040,0.080,0, HA[0],HA[1],HA[2],0.14);
  }
  /* neck: shorter and a touch wider, so the head sits on the shoulders */
  hb(0,HERO.neck-0.006,0.002, 0.100,0.084,0.098,0, SKD[0],SKD[1],SKD[2],0.14);
  /* the face itself */
  pushFaceQuad(L, 0.176*sc, HC+(HC-0.148-HC)*sc, HC+(0.100)*sc, (FZ-0.002)*sc);
}

/* ---------------------------------------------------------------- the body */
function heroBody(L,t){
  /* with the shadow map off indoors nothing sat under anybody and they read as cut-outs pasted on
     the floor. two flat plates at the feet, drawn in the body's own frame: the first attempt went
     into heroHead by mistake, where the head scale threw it below the floor and it showed up as a
     dark smear running off the edge of frame. */
  /* outdoors the soft oval under the feet: the scene's cast and the player are drawn through this
     body, and only the plain pedestrian path was asking for a shadow, which is why three people
     stood on a pavement with an oval under one of them. */
  if(!(typeof INDOOR!=='undefined'&&INDOOR)&&typeof shadowAt==='function'){
    shadowAt(L.x,L.z,0.86,0.86,L.y0+0.025);
  }
  if(typeof INDOOR!=='undefined'&&INDOOR&&!HERO_BOX){
    /* the plates are gone. a solid quad a couple of centimetres off the floor reads as a tile at
       any size, because it has an edge and an edge is a thing: two of them under his shoes put a
       spawn pad in every interior frame. the contact shadow is the radial puff instead, brown
       rather than near-black so it darkens the planks instead of punching a hole in them. */
  }
  var bob=0, lean=0;
  var sp=P.sp||0;
  var moving=sp>0.25;
  var ph=P.anim;
  /* gait: two legs in antiphase, knees bend on the back swing, arms opposite the legs */
  var sw=Math.sin(ph), sw2=Math.sin(ph+Math.PI);
  var amp=moving?Math.min(1,sp/6.0):0;
  var thA=0.62*sw*amp, thB=0.62*sw2*amp;
  var knA=0.12+0.95*Math.max(0,Math.sin(ph+1.55))*amp;
  var knB=0.12+0.95*Math.max(0,Math.sin(ph+1.55+Math.PI))*amp;
  var arA=-0.50*sw*amp, arB=-0.50*sw2*amp;
  var elA=0.30+0.45*Math.max(0,Math.sin(ph+0.6))*amp;
  var elB=0.30+0.45*Math.max(0,Math.sin(ph+0.6+Math.PI))*amp;
  if(!moving){ thA=0; thB=0; knA=0.06; knB=0.06; arA=0.04*Math.sin(ph*0.7); arB=-0.04*Math.sin(ph*0.7); elA=0.22; elB=0.22; }
  bob=Math.abs(Math.sin(ph))*0.028*amp;
  lean=0.045*amp;
  var yb=bob;                    /* whole figure lifts a touch on each step */
  /* --- trousers: hips and baggy legs --- */
  /* the pale band at his waist was the SHIPPED body's own shirt hem showing between the tee and the
     jeans: with the hero body switched off in the harness, that body alone has a grey-blue shirt, and its hips are wider than
     the 0.330 hip box that used to sit here, so a ring of it showed all the way round, at the width
     of the torso, in every pose. the hip box and the waistband now match the tee's own width, so
     nothing of the body underneath can show at the waist. */
  /* the jeans must be INSIDE the tee in all three directions, not just narrower than it. with the
     magenta test they showed as two strips across the belly: the hip box was 0.404 wide and 0.268
     deep against a tee of 0.398 by 0.262, so its front face sat 3 mm in front of the tee's. the
     depth was the half of it nobody would guess. both boxes are inside the tee now, and the hem
     band, which is the widest thing on the body at 0.442 by 0.286, covers their tops. */
  hBox(L,0,yb+0.985,0, 0.330,0.200,0.200,0, HERO.trou[0],HERO.trou[1],HERO.trou[2],0.16);
  hBox(L,0,yb+1.070,0, 0.334,0.110,0.204,0, HERO.trouD[0],HERO.trouD[1],HERO.trouD[2],0.14);
  var legs=[[-1,thA,knA],[1,thB,knB]];
  for(var i=0;i<2;i++){
    var s=legs[i][0], th=legs[i][1], kn=legs[i][2];
    var hx=s*0.088, hy=yb+HERO.hip, hz=0;
    var kp=hEnd(hy,hz,HERO.hip-HERO.knee,th);            /* knee */
    /* the thigh used to start at the hip, above the hem, so a forward swing pushed its top
       corner out through the front of the shirt. it starts 0.10 below the hip now: the hip box
       covers that 10 cm and the tee covers the hip box, so the leg can swing without showing. */
    var hs=hEnd(hy,hz,0.100,th);
    hBox(L,hx,(hs[0]+kp[0])/2,(hs[1]+kp[1])/2, 0.155,0.315,0.185,th, HERO.trou[0],HERO.trou[1],HERO.trou[2],0.16);
    var an=hEnd(kp[0],kp[1],HERO.knee-HERO.ankle,th+kn);  /* ankle */
    hBox(L,hx,(kp[0]+an[0])/2,(kp[1]+an[1])/2, 0.140,0.360,0.170,th+kn, HERO.trou[0]*0.97,HERO.trou[1]*0.97,HERO.trou[2]*0.98,0.16);
    /* shoe */
    hBox(L,hx,an[0]-0.020,an[1]+0.030, 0.145,0.085,0.250,0, HERO.shoe[0],HERO.shoe[1],HERO.shoe[2],0.30);
    hBox(L,hx,an[0]-0.055,an[1]+0.045, 0.150,0.035,0.262,0, HERO.shoeD[0],HERO.shoeD[1],HERO.shoeD[2],0.10);
  }
  /* --- sweatshirt: loose body, ribbed hem, collar --- */
  /* the tee hangs over the jeans. it used to stop at 1.069 while the waistband reaches 1.125, so
     8 cm of jeans showed above the hem and the shirt read as a crop top. the top edge and the fit
     are unchanged; only the bottom is lower, and the hem band with it. */
  hBox(L,0,yb+1.210,lean*0.4, 0.398,0.490,0.262,-lean*0.35, HERO.tee[0],HERO.tee[1],HERO.tee[2],0.14);
  /* the hem has to be the WIDEST thing at the waist, or the jeans reach the surface and show as a
     ring of trouser at the hem - which is the same complaint as the pale band, in blue. it is 0.442
     against the jeans' 0.406, so the tee overhangs them by 18 mm a side and nothing of the trousers
     can be seen above it. test: force HERO.trou to magenta and count magenta pixels above the hem. */
  /* the hem now runs from 0.960 up to 1.130, which is past the top of BOTH jeans boxes (hip 1.090,
     waistband 1.1275), and it is the widest and deepest thing on the body (0.442 by 0.286 against
     the tee's 0.398 by 0.262). that is what stops any of the trousers reaching the surface: the
     magenta test found the jeans showing 3 cm above a shorter hem no matter how narrow they were,
     because their top faces were above it. */
  hBox(L,0,yb+1.045,0.004, 0.442,0.170,0.286,0, HERO.teeD[0],HERO.teeD[1],HERO.teeD[2],0.12);
  hBox(L,0,yb+1.408,lean*0.5, 0.396,0.086,0.250,-lean*0.35, HERO.teeL[0],HERO.teeL[1],HERO.teeL[2],0.14);
  /* the mark: white on the black tee, reading at distance. mirrored on purpose, so it is a
     swoosh that is clearly not the real one. */
  /* a quarter larger again (main, 13:06): at gameplay distance the old mark read as a white
     slash before it read as a swoosh. same centre, 25% bigger in both directions. */
  /* the shirt mark was a flat quad carrying the logo texture, and it drew as a hard white
     parallelogram across his jacket from behind. it is off until the texture is right. */
  if(typeof HERO_SHIRT_MARK!=='undefined'&&HERO_SHIRT_MARK)logoQuad(L, yb+1.157, yb+1.362, 0.160, 0.134);
  hBox(L,0,yb+1.470,0.004, 0.144,0.052,0.146,0, HERO.teeD[0],HERO.teeD[1],HERO.teeD[2],0.12);
  /* --- arms: shoulder -> elbow -> hand --- */
  /* weapon out: both arms come up to the gun instead of swinging at his sides. one pair of
     arms for the whole body, drawn from the same shoulder anchors as always. */
  var armed=!!L.armed;
  if(armed){ arA=-1.05; elA=-0.55; arB=-1.24; elB=-0.16; }
  var arms=[[-1,arA,elA],[1,arB,elB]];
  for(var j=0;j<2;j++){
    var s2=arms[j][0], ar=arms[j][1], el=arms[j][2];
    var sx=s2*(armed?(s2<0?0.120:0.206):0.208), sy0=yb+HERO.shoulder, sz=lean*0.5;
    hBox(L,s2*(armed?(s2<0?0.118:0.196):0.196),sy0-0.010,sz, 0.106,0.104,0.236,ar*0.5, HERO.teeL[0],HERO.teeL[1],HERO.teeL[2],0.14);
    var eb=hEnd(sy0,sz,0.320,ar);
    hBox(L,sx,(sy0+eb[0])/2,(sz+eb[1])/2, 0.135,0.330,0.145,ar, HERO.tee[0],HERO.tee[1],HERO.tee[2],0.14);
    var wr=hEnd(eb[0],eb[1],0.300,ar+el);
    hBox(L,sx,(eb[0]+wr[0])/2,(eb[1]+wr[1])/2, 0.120,0.300,0.128,ar+el, HERO.tee[0]*0.96,HERO.tee[1]*0.96,HERO.tee[2]*0.97,0.14);
    /* cuff then hand */
    hBox(L,sx,wr[0]-0.010,wr[1], 0.108,0.040,0.115,ar+el, HERO.teeD[0],HERO.teeD[1],HERO.teeD[2],0.12);
    hBox(L,sx,wr[0]-0.075,wr[1]+0.008, 0.098,0.115,0.070,ar+el, HERO.skin[0],HERO.skin[1],HERO.skin[2],0.18);
  }
  heroHead(L,t);
}
/* ---------------------------------------------------------------------------------------
   FACE: the shipped model has a good head shape but eyes are two dark holes. These are the
   features drawn on top of it, measured off a close-up: eye line 1.668 m, eyes at +-0.0506,
   face plane about z +0.092 in the model's local frame.
   --------------------------------------------------------------------------------------- */
var FACE={eyeY:1.655, eyeX:0.043, offX:-0.006, plane:0.080, browY:1.684, freckY:1.618};
function heroFace(L){
  var F=(typeof window!=='undefined'&&window.GTAFACE)?window.GTAFACE:FACE, SK=HERO.skin, SKD=HERO.skinD;
  var z=F.plane, OX=F.offX||0;
  for(var s=-1;s<=1;s+=2){
    var ex=OX+s*F.eyeX, ey=F.eyeY;
    hBox(L,ex,ey,z-0.004, 0.030,0.021,0.008,0, HERO.white[0],HERO.white[1],HERO.white[2],0.10);
    hBox(L,ex,ey,z+0.002, 0.015,0.015,0.008,0, HERO.iris[0],HERO.iris[1],HERO.iris[2],0.40);
    hBox(L,ex,ey,z+0.006, 0.009,0.010,0.007,0, HERO.pupil[0],HERO.pupil[1],HERO.pupil[2],0.30);
    hBox(L,ex+0.003,ey+0.004,z+0.008, 0.004,0.004,0.004,0, 1,1,1,0.80);
    /* lash line along the top of the eye, with a flick at the outer corner */
    hBox(L,ex,ey+0.014,z+0.001, 0.038,0.006,0.008,0, 0.10,0.075,0.06,0.10);
    hBox(L,ex+s*0.016,ey+0.014,z-0.001, 0.011,0.004,0.008,-s*0.42, 0.10,0.075,0.06,0.10);
    /* eyebrow */
    hBox(L,ex-s*0.008,F.browY-0.002,z-0.004, 0.026,0.009,0.010,s*0.10, HERO.brow[0],HERO.brow[1],HERO.brow[2],0.10);
    hBox(L,ex+s*0.014,F.browY+0.002,z-0.006, 0.021,0.007,0.009,s*0.26, HERO.brow[0],HERO.brow[1],HERO.brow[2],0.10);
    /* freckles across the cheek */
    var FR=[[0.036,-0.026],[0.052,-0.022],[0.068,-0.032],[0.044,-0.040],[0.060,-0.046],[0.074,-0.042]];
    for(var f=0;f<FR.length;f++){
      hBox(L,s*FR[f][0],F.freckY+FR[f][1],z-0.004, 0.007,0.007,0.006,0, SKD[0]*0.84,SKD[1]*0.76,SKD[2]*0.76,0.02);
    }
  }
}
/* put the detailed head on the shipped model's body: scaled to cover the model's own head */
var HEAD_OVER={sc:1.30, y:-0.052};
function heroHeadOver(){
  var L={x:P.x,z:P.z,ry:P.ry,y0:P.y+(HEAD_OVER.y||0)};
  heroHead(L,0,HEAD_OVER.sc);
}
/* draw the same rig, face texture and all, at any spot with its own palette:
   used for the neighbours standing in the occupied flats */
function drawHeroAt(x,y,z,ry,pal){
  var sp0=P.sp,an0=P.anim,save={};
  for(var k in HERO)save[k]=HERO[k];
  HERO.x=x;HERO.z=z;HERO.y0=y;HERO.ry=ry;
  if(pal)for(var k2 in pal)HERO[k2]=pal[k2];
  P.sp=0;P.anim=0;
  HERO.armed=0;
  heroBody(HERO,0);
  for(var k3 in save)HERO[k3]=save[k3];
  P.sp=sp0;P.anim=an0;
}
function drawHero(){
  HERO.x=P.x; HERO.z=P.z; HERO.y0=P.y; HERO.ry=P.ry;
  HERO.armed=(typeof EQUIPPED!=='undefined'&&EQUIPPED>0&&!P.car&&!PTRIDE)?1:0;
  heroBody(HERO,0);
  HERO.armed=0;
}
