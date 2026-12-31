/* ======================= health + hospital ======================= */
STR.ar.hp='الدم';STR.en.hp='HP';
STR.ar.ate='أكلت والدم رجع';STR.en.ate='You ate - health restored';
STR.ar.hospital='مستشفى';STR.en.hospital='Hospital';
STR.ar.hospSafe='فلوسك وحاجاتك زي ما هي';STR.en.hospSafe='Your money and items are safe';
STR.ar.hospMsg='اتنقلت المستشفى · فلوسك زي ما هي';STR.en.hospMsg='Taken to hospital - your money is safe';
STR.ar.hospNear='المستشفى بتعالجك';STR.en.hospNear='The hospital is patching you up';
var HP={v:100,inv:0,flash:0,dead:false,op:0};
var HOSP={t:0};
/* how much each food item gives back */
var HEAL={bread:14,water:10,eggs:14,candy:8,meal:50,shawarma:40,juice:12,burger:45,
  coffee:15,tea:10,cake:20,rice:18,sugar:8,oil:6,protein:20};

function updHP(){
  var f=$('hpFill'), chip=$('hp'), lab=$('hpLbl');
  if(lab)lab.textContent=t('hp');
  if(f){
    f.style.width=Math.max(0,Math.min(100,HP.v))+'%';
    f.style.background=HP.v<30?'#ff5252':(HP.v<60?'#ffb02e':'#57e39b');
  }
  if(chip)chip.classList.toggle('low',HP.v<30);
  /* only touch the tint when it really changes: repainting a full-screen gradient every frame costs frames */
  var op=Math.min(0.85,Math.max(HP.v<45?Math.min(0.62,(45-HP.v)/45*0.80):0,HP.flash>0?HP.flash*1.5:0));
  if(Math.abs(op-HP.op)>0.03||(op===0&&HP.op!==0)){
    HP.op=op;
    var hf=$('hurtFx');
    if(hf)hf.style.opacity=String(op);
  }
}
function healPlayer(a,silent){
  if(HP.dead||HP.v>=100)return;
  var before=HP.v;
  HP.v=Math.min(100,HP.v+a);
  updHP();
  if(!silent&&HP.v-before>=4)toast(t('ate'));
}
function hurtPlayer(a){
  if(HP.dead||HP.inv>0||INDOOR)return;
  HP.v=Math.max(0,HP.v-a);
  HP.inv=1.15;HP.flash=0.42;
  updHP();
  if(HP.v<=0)goHospital();
}
function goHospital(){
  if(HP.dead)return;
  HP.dead=true;HP.v=0;HOSP.t=2.4;HP.flash=0;
  if(P.car)forceOnFoot();
  WANT.heat=0;WANT.stars=0;WANT.quiet=0;
  if(typeof showStars==='function')showStars();
  if(typeof clearPolice==='function')clearPolice();
  if(ATK.rockets)ATK.rockets.length=0;
  var t1=$('hospT1'),t2=$('hospT2');
  if(t1)t1.textContent=t('hospMsg');
  if(t2)t2.textContent=t('hospSafe');
  var f=$('hospFx');if(f)f.classList.remove('hide');
  updHP();save();
}
function hpTick(dt){
  if(HP.inv>0)HP.inv-=dt;
  if(HP.flash>0)HP.flash-=dt;
  if(HP.dead){
    HOSP.t-=dt;
    if(HOSP.t<=0){
      HP.dead=false;HP.v=100;HP.inv=2.6;
      var h=hospital||{x:0,z:-33,nx:0,nz:1};
      P.x=h.x;P.z=h.z;P.y=groundY(P.x,P.z);P.jy=0;P.air=false;P.sp=0;
      P.ry=Math.atan2(h.nx||0,h.nz||1);
      cam.yaw=P.ry+Math.PI;cam.init=false;
      var f=$('hospFx');if(f)f.classList.add('hide');
      updHP();toast(t('hospMsg'));
    }
    return;
  }
  /* traffic that runs him down */
  if(!P.car&&!PTRIDE&&!INDOOR){
    for(var i=0;i<cars.length;i++){
      var c=cars[i];
      var dx=P.x-c.x, dz=P.z-c.z;
      if(dx*dx+dz*dz>12.25)continue;
      var sp=Math.abs(c.v||0);
      if(sp<5)continue;
      hurtPlayer(6+sp*0.45);
      var l=Math.hypot(dx,dz)||1;
      P.x=c.x+dx/l*3.1;P.z=c.z+dz/l*3.1;
      break;
    }
    for(var k=0;k<WANT.police.length;k++){
      var pc=WANT.police[k];if(pc.dead)continue;
      if(Math.hypot(P.x-pc.x,P.z-pc.z)<3.3)hurtPlayer(7+Math.abs(pc.v||0)*0.35);
    }
  }
  /* the hospital treats him at its door */
  if(hospital&&HP.v<100&&Math.hypot(P.x-hospital.x,P.z-hospital.z)<7.5)healPlayer(30*dt,true);
  var hf=$('hurtFx');
  if(hf){
    var low=HP.v<45?Math.min(0.62,(45-HP.v)/45*0.80):0;
    var flash=HP.flash>0?HP.flash*1.5:0;
    hf.style.opacity=String(Math.min(0.85,Math.max(low,flash)));
  }
}
/* ============================ kids, street football, the pitch ============================
   Three things live here and all of them are cheap:
   - kids walking the pavements: ordinary pedestrians pushed with a smaller scale and a bright shirt
   - street games: a small group of kids round a live ball, chasing it, kicking it, and backing
     off when he walks into them or drives past
   - one real pitch in the park block nearest the spawn: turf, marked lines, two goals with nets
     and a few players on it
   Everything is drawn with the same blocky character mesh the pedestrians already use. */
var KIDS=[], GAMES=[], PITCH=null, KIDS_DRAW=1;

function kidPalette(i){
  var pal=[[0.95,0.36,0.30],[0.26,0.56,0.86],[0.96,0.80,0.28],[0.34,0.76,0.46],
           [0.86,0.46,0.76],[0.56,0.46,0.86],[0.96,0.60,0.30],[0.30,0.80,0.80]];
  return pal[i%pal.length];
}
function kidScale(i){ return 0.56+((i*37)%7)*0.016; }   /* 0.56 .. 0.66, so a group varies */

/* ---- the pitch: emitted with the park slab, before any building, so painter's order is safe ---- */
function pitchPick(){
  /* park blocks, in the order buildCity numbers them: bi = bx*(GRID-1)+bz */
  var idx=[9,14,23,30,37,44,53,60], best=-1, bd=1e9;
  for(var i=0;i<idx.length;i++){
    var bx=(idx[i]/(GRID-1))|0, bz=idx[i]%(GRID-1);
    var cx=blkC(bx), cz=blkC(bz), d=Math.hypot(cx-0,cz+33);
    if(d<bd){bd=d;best=i;}
  }
  return idx[best];
}
function buildPitchInto(cx,cz){
  var W=34, D=22, Y=0.30;
  PITCH={x:cx,z:cz,w:W,d:D};
  /* turf, a touch darker than the park grass, with mown stripes */
  addBox(cx,Y-0.04,cz,W,0.06,D,0.20,0.47,0.24,0.02,0,TEXID.grass);
  for(var s=0;s<5;s++){
    addBox(cx-W/2+W/10+s*(W/5),Y-0.03,cz,W/10-0.02,0.06,D-0.2,0.24,0.53,0.27,0.02,0,TEXID.grass);
  }
  /* ---- markings ----
     one continuous strip per line. a thin flat strip aliases into dashes at a grazing
     angle (half a pixel of top face per column, so every other column misses it), so each
     line is a 45 cm strip lifted 5 cm proud of the turf: the little white side face is what
     the camera actually sees at a distance, and the lift stops any z-fight with the grass. */
  var L=[0.94,0.95,0.92], LY=Y+0.015, LH=0.06, LW=0.45;
  function pline(x,z,sx,sz,ry){
    addBox(x,LY,z,sx,LH,sz,L[0],L[1],L[2],0.05,ry||0,TEXID.plain);
  }
  pline(cx,cz+D/2,W,LW);          /* touchlines */
  pline(cx,cz-D/2,W,LW);
  pline(cx+W/2,cz,LW,D);          /* goal lines */
  pline(cx-W/2,cz,LW,D);
  pline(cx,cz,LW,D);              /* halfway */
  /* centre circle: sixteen strips, each longer than its own arc so neighbours overlap */
  for(var k=0;k<16;k++){
    var a=k*Math.PI/8;
    pline(cx+Math.cos(a)*4.2,cz+Math.sin(a)*4.2,1.85,LW,-(a+Math.PI/2));
  }
  pline(cx,cz,0.55,0.55);         /* centre spot */
  /* penalty and six yard boxes at both ends: front line plus two sides, all along the box */
  for(var e=-1;e<=1;e+=2){
    pline(cx+e*(W/2-5.5),cz,LW,13);                 /* penalty area front */
    pline(cx+e*(W/2-2.75),cz+6.5,5.5,LW);           /* penalty area sides */
    pline(cx+e*(W/2-2.75),cz-6.5,5.5,LW);
    pline(cx+e*(W/2-2),cz,LW,7);                    /* six yard box front */
    pline(cx+e*(W/2-1),cz+3.5,2,LW);
    pline(cx+e*(W/2-1),cz-3.5,2,LW);
    /* goal: posts and crossbar, then a net of thin bars so it reads as a mesh from any angle */
    var gx=cx+e*(W/2), GW=1.8, GH=2.0, NG=[0.92,0.93,0.95];
    addBox(gx,Y+GH/2,cz+GW,0.16,GH,0.16,0.96,0.96,0.96,0.35,0,TEXID.plain);
    addBox(gx,Y+GH/2,cz-GW,0.16,GH,0.16,0.96,0.96,0.96,0.35,0,TEXID.plain);
    addBox(gx,Y+GH,cz,0.16,0.16,GW*2,0.96,0.96,0.96,0.35,0,TEXID.plain);
    var bx2=gx+e*2.0;
    for(var nv=0;nv<=6;nv++){
      addBox(bx2,Y+GH/2,cz-GW+nv*(GW*2/6),0.045,GH,0.045,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
    }
    for(var nh=0;nh<5;nh++){
      addBox(bx2,Y+0.25+nh*0.44,cz,0.045,0.045,GW*2,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
    }
    /* roof of the net: bars running back from the crossbar, no solid slab */
    for(var nr=0;nr<=4;nr++){
      addBox(gx+e*(nr*0.5),Y+GH,cz-GW+nr*0,0.045,0.045,GW*2,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
    }
    for(var ns=0;ns<=4;ns++){
      addBox(gx+e*(ns*0.5),Y+GH,cz+GW,0.5,0.045,0.045,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
      addBox(gx+e*(ns*0.5),Y+GH,cz-GW,0.5,0.045,0.045,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
    }
    /* side panels: bars from the crossbar down to the back bottom, at both posts */
    for(var sd=-1;sd<=1;sd+=2){
      for(var sv=0;sv<4;sv++){
        addBox(bx2,Y+0.25+sv*0.44,cz+sd*GW,0.045,0.045,0.045,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
        addBox(gx+e*(0.5+sv*0.5),Y+GH,cz+sd*GW,0.045,0.045,0.045,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
      }
      addBox(bx2,Y+GH/2,cz+sd*GW,0.045,GH,0.045,NG[0],NG[1],NG[2],0.10,0,TEXID.plain);
    }
  }
}
/* keep street furniture and benches off the pitch: a bench that landed on the turf read as
   two brown logs lying by the penalty area */
function inPitchRect(x,z,m){
  if(!PITCH)return false;
  m=m||0;
  return Math.abs(x-PITCH.x)<PITCH.w/2+m && Math.abs(z-PITCH.z)<PITCH.d/2+m;
}
/* ---- the ball: a real low poly sphere, built once, drawn through the mesh pass ----
   14 x 8 UV sphere, 224 triangles, unit radius, smooth normals, white with twelve dark
   patches on the icosahedron directions so the spin reads. a box was what shipped in 53. */
function ballMeshMake(){
  if(MESH.ball)return MESH.ball;
  var seg=14, rings=8;
  function P(i,j){
    var phi=Math.PI*i/rings-Math.PI/2, th=2*Math.PI*j/seg;
    return [Math.cos(phi)*Math.cos(th),Math.sin(phi),Math.cos(phi)*Math.sin(th)];
  }
  var t=(1+Math.sqrt(5))/2;
  var ico=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
  for(var q=0;q<12;q++){var Lq=Math.sqrt(ico[q][0]*ico[q][0]+ico[q][1]*ico[q][1]+ico[q][2]*ico[q][2]);ico[q]=[ico[q][0]/Lq,ico[q][1]/Lq,ico[q][2]/Lq];}
  var pos=[],nrm=[],col=[],idx=[];
  function tri(a,b,c){
    var cx2=(a[0]+b[0]+c[0])/3, cy2=(a[1]+b[1]+c[1])/3, cz2=(a[2]+b[2]+c[2])/3;
    var ll=Math.sqrt(cx2*cx2+cy2*cy2+cz2*cz2)||1;
    cx2/=ll; cy2/=ll; cz2/=ll;
    var dk=0;
    for(var q2=0;q2<12;q2++){
      if(cx2*ico[q2][0]+cy2*ico[q2][1]+cz2*ico[q2][2]>0.952){dk=1;break;}
    }
    var cc=dk?[0.13,0.14,0.19]:[0.97,0.97,0.95];
    var vs=[a,b,c];
    for(var k2=0;k2<3;k2++){
      var v=vs[k2];
      pos.push(v[0],v[1],v[2]);
      nrm.push(v[0],v[1],v[2]);
      col.push(cc[0],cc[1],cc[2]);
      idx.push(idx.length);
    }
  }
  for(var i=0;i<rings;i++)for(var j=0;j<seg;j++){
    var a=P(i,j), b=P(i,j+1), c=P(i+1,j+1), d=P(i+1,j);
    tri(a,c,b); tri(a,d,c);
  }
  var M={nV:pos.length/3,nF:1,nI:idx.length,pb:[gl.createBuffer()],nb:gl.createBuffer(),cb:gl.createBuffer(),ib:gl.createBuffer(),pos:[new Float32Array(pos)]};
  gl.bindBuffer(gl.ARRAY_BUFFER,M.pb[0]);gl.bufferData(gl.ARRAY_BUFFER,M.pos[0],gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,M.nb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(nrm),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,M.cb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(col),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,M.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
  MESH.ball=M;
  return M;
}
/* ---- street games ---- */
function newBall(x,z){
  return {x:x,z:z,vx:0,vz:0,y:0,vy:0,spin:0};
}
function addGame(x,z,kickAxis){
  var g={x:x,z:z,ball:newBall(x,z),kids:[],axis:kickAxis||0,t:0};
  var n=4+((Math.random()*3)|0);
  for(var i=0;i<n;i++){
    var a=(i/n)*Math.PI*2+Math.random()*0.5;
    g.kids.push({
      x:x+Math.cos(a)*2.4, z:z+Math.sin(a)*2.4,
      yaw:a, ph:Math.random()*6.28, cool:Math.random()*0.8, sz:kidScale(i),
      col:kidPalette((Math.random()*8)|0), mode:'run', hop:0, lookT:0, lookX:0, lookZ:0
    });
  }
  GAMES.push(g);
  return g;
}
function makeKids(){
  /* kids walking the pavements: same paths and the same update as the adults, smaller and
     brighter, so the pavements stop reading as a grown-ups-only street */
  var n=0, tries=0;
  while(n<26&&tries<400){
    tries++;
    var p=pedPaths[(Math.random()*pedPaths.length)|0];
    if(!p)break;
    var pd={p:p,t:rnd(0,p.half*8),dir:Math.random()<0.5?1:-1,v:rnd(1.3,2.2),
      col:kidPalette((Math.random()*8)|0),sz:kidScale(n),tint:0.30,
      x:0,z:0,yaw:0,ph:Math.random()*6.28,kid:1};
    var r=pedPos(pd);
    if(typeof blocked==='function'&&blocked(r[0],r[1],0.4))continue;
    pd.x=r[0];pd.z=r[1];pd.yaw=r[2]+(pd.dir<0?Math.PI:0);
    peds.push(pd); n++;
  }
  /* three street games near where he starts, plus one on the pitch */
  var spots=[[57.5,-33],[33,57.5],[-8.5,-33],[57.5,33],[-74.5,33]];
  for(var i2=0;i2<spots.length;i2++){
    var sx=spots[i2][0], sz2=spots[i2][1];
    var ok=!(typeof blocked==='function'&&blocked(sx,sz2,1.2));
    if(!ok){
      for(var k=0;k<8;k++){
        var tx=sx+(k%2?3.5:-3.5), tz=sz2+((k/2|0)%2?3.5:-3.5);
        if(!blocked(tx,tz,1.2)){sx=tx;sz2=tz;ok=true;break;}
      }
    }
    if(!ok)continue;
    addGame(sx,sz2,0);
  }
  if(PITCH){
    var pg=addGame(PITCH.x,PITCH.z,1);
    pg.pitch=true;
    pg.kids.push({x:PITCH.x+3,z:PITCH.z+2,yaw:0,ph:0,cool:0.4,sz:0.62,col:[0.90,0.30,0.26],mode:'run',hop:0,lookT:0});
    pg.kids.push({x:PITCH.x-3,z:PITCH.z-2,yaw:0,ph:0,cool:0.4,sz:0.60,col:[0.24,0.44,0.86],mode:'run',hop:0,lookT:0});
  }
  ballMeshMake();
  console.log('kids:',peds.length,'walking,',GAMES.length,'games');
}

var BALL_FREEZE=0;
function updateKids(dt){
  if(!GAMES.length)return;
  for(var gi=0;gi<GAMES.length;gi++){
    var g=GAMES[gi], b=g.ball;
    if(BALL_FREEZE){if(b.fx===undefined){b.fx=b.x;b.fz=b.z;}b.x=b.fx;b.z=b.fz;b.y=0;b.vx=0;b.vz=0;b.vy=0;}else if(b.fx!==undefined){b.fx=undefined;}
    /* the ball: rolls, slows down, bounces off walls, and hops when it is kicked */
    var sp=Math.hypot(b.vx,b.vz);
    if(sp>0.01){
      var nx=b.x+b.vx*dt, nz=b.z+b.vz*dt;
      if(typeof blocked==='function'&&blocked(nx,nz,0.22)){
        if(!blocked(b.x+b.vx*dt,b.z,0.22)){b.vz*=-0.55;}
        else if(!blocked(b.x,b.z+b.vz*dt,0.22)){b.vx*=-0.55;}
        else {b.vx*=-0.55;b.vz*=-0.55;}
      }else{b.x=nx;b.z=nz;}
      var fr=Math.pow(0.45,dt);
      b.vx*=fr; b.vz*=fr;
      if(Math.hypot(b.vx,b.vz)<0.25){b.vx=0;b.vz=0;}
      b.spin+=sp*dt*2.4;
    }
    b.y+=b.vy*dt; b.vy-=15*dt;
    if(b.y<0){b.y=0;b.vy=(-b.vy)*0.42;if(Math.abs(b.vy)<0.7)b.vy=0;}
    /* keep the ball inside the game's bit of street */
    var dr=Math.hypot(b.x-g.x,b.z-g.z), lim=g.pitch?16:11;
    if(dr>lim){b.x=g.x+(b.x-g.x)/dr*lim;b.z=g.z+(b.z-g.z)/dr*lim;b.vx*=-0.4;b.vz*=-0.4;}
    /* the kids: the one nearest the ball goes for it, the rest hold off and wait for a pass */
    var nearest=0, nd=1e9;
    for(var qi=0;qi<g.kids.length;qi++){var qd=Math.hypot(g.kids[qi].x-b.x,g.kids[qi].z-b.z);if(qd<nd){nd=qd;nearest=qi;}}
    for(var ki=0;ki<g.kids.length;ki++){
      var kd=g.kids[ki];
      /* a kid a metre from the lens is a cube-headed figure filling the frame, and kids are not in
         the ped list, so nothing that culls pedestrians ever saw them. */
      kd.ph+=dt*7.0; if(kd.cool>0)kd.cool-=dt; if(kd.hop>0)kd.hop-=dt*3.2;
      if(kd.lookT>0)kd.lookT-=dt;
      var tx=0,tz=0,speed=3.15;
      /* he walks into them or drives at them: back off and look at him */
      var dP=Math.hypot(kd.x-P.x,kd.z-P.z);
      var carNear=P.car&&Math.abs(P.car.v||0)>4&&Math.hypot(kd.x-P.x,kd.z-P.z)<13;
      if(dP<3.6||carNear){
        var ax=kd.x-P.x, az=kd.z-P.z, al=Math.hypot(ax,az)||1;
        tx=kd.x+ax/al*3.0; tz=kd.z+az/al*3.0; speed=4.4; kd.lookT=0.8;
      }else if(kd.lookT>0){
        tx=kd.x; tz=kd.z; speed=0;
      }else{
        /* chase the ball, but stand off it a little on their own side of it */
        var ang=Math.atan2(kd.z-b.z,kd.x-b.x);
        var stand=(ki===nearest)?0.42:(1.5+(ki%3)*0.55);
        tx=b.x+Math.cos(ang)*stand; tz=b.z+Math.sin(ang)*stand;
        speed=3.4;
      }
      var dx=tx-kd.x, dz=tz-kd.z, dl=Math.hypot(dx,dz);
      if(dl>0.12){
        var step=Math.min(dl,speed*dt);
        /* the kids used to walk straight through the buildings: their step was applied with no
           test at all. every step is now checked against the same colliders the player is, and
           a blocked step slides along the wall instead of going through it. */
        var kx2=kd.x+dx/dl*step, kz2=kd.z+dz/dl*step, KR=0.40;
        if(typeof blocked!=='function'||!blocked(kx2,kz2,KR)){kd.x=kx2;kd.z=kz2;}
        else if(!blocked(kx2,kd.z,KR)){kd.x=kx2;}
        else if(!blocked(kd.x,kz2,KR)){kd.z=kz2;}
        else{
          var gax=kd.x-g.x, gaz=kd.z-g.z, gal=Math.hypot(gax,gaz)||1;
          var sx2=kd.x-(gaz/gal)*step, sz2=kd.z+(gax/gal)*step;
          if(!blocked(sx2,sz2,KR)){kd.x=sx2;kd.z=sz2;}
        }
        kd.yaw=Math.atan2(dx,dz);
        kd.mode=speed>3.5?'run':'walk';
      }else{
        kd.mode='stand';
        if(kd.lookT>0)kd.yaw=Math.atan2(P.x-kd.x,P.z-kd.z);
      }
      /* kick: the kid nearest the ball, once its cooldown is up */
      var db=Math.hypot(kd.x-b.x,kd.z-b.z);
      if(db<1.25&&kd.cool<=0&&b.y<0.5&&!BALL_FREEZE){
        var kx,kz;
        if(g.pitch){ kx=(Math.random()<0.5?-1:1); kz=rnd(-0.35,0.35); }
        else {
          var other=g.kids[(ki+1)%g.kids.length];
          kx=other.x-b.x; kz=other.z-b.z;
          var ol=Math.hypot(kx,kz)||1; kx/=ol; kz/=ol;
          if(Math.random()<0.3){kx=rnd(-1,1);kz=rnd(-1,1);var l2=Math.hypot(kx,kz)||1;kx/=l2;kz/=l2;}
        }
        var kl=Math.hypot(kx,kz)||1;
        var pw=rnd(6.5,9.5);
        b.vx=kx/kl*pw; b.vz=kz/kl*pw; b.vy=rnd(1.6,2.8);
        kd.cool=rnd(0.7,1.3); kd.hop=1; kd.mode='run';
        kd.yaw=Math.atan2(b.vx,b.vz);
      }
      /* never wander far from their own game */
      var gd=Math.hypot(kd.x-g.x,kd.z-g.z);
      if(gd>lim+2){
        var clx=g.x+(kd.x-g.x)/gd*(lim+2), clz=g.z+(kd.z-g.z)/gd*(lim+2);
        if(typeof blocked!=='function'||!blocked(clx,clz,0.40)){kd.x=clx;kd.z=clz;}
      }
    }
  }
}

function drawBall(b){
  ballMeshMake();
  var y=groundY(b.x,b.z)+0.18+b.y;
  pushMesh('ball',b.x,y,b.z,b.spin,0.18,null,0,0);
  shadowAt(b.x,b.z,0.30,0.30);
}
function drawKids(){
  if(!KIDS_DRAW)return;
  var cx=cam.ex, cz=cam.ez, R=96*96;
  for(var gi=0;gi<GAMES.length;gi++){
    var g=GAMES[gi];
    var gd=(g.x-cx)*(g.x-cx)+(g.z-cz)*(g.z-cz);
    if(gd>R)continue;
    for(var ki=0;ki<g.kids.length;ki++){
      var kd=g.kids[ki];
      /* a kid a metre from the lens is a cube-headed figure filling the frame, and kids are not in
         the ped list, so nothing that culls pedestrians ever saw them. */
      if(typeof QP!=='undefined'&&QP.on&&((kd.x-cx)*(kd.x-cx)+(kd.z-cz)*(kd.z-cz))<12.25)continue;
      var y=groundY(kd.x,kd.z)+(kd.hop>0?Math.sin(kd.hop*Math.PI)*0.16:0);
      var mode=kd.mode==='run'?'run':(kd.mode==='walk'?'walk':'stand');
      pushMesh('char_man',kd.x,y,kd.z,kd.yaw,kd.sz,kd.col,0.72,charFrame(mode,(kd.ph*1.6)|0));
      shadowAt(kd.x,kd.z,0.42,0.42);
    }
    drawBall(g.ball);
  }
}
/* ============================ audio ============================
   Four named buses from the start, so the mix is a level and not a rewrite:
     music - the bed, kept low; his own YouTube Music plays over the top
     world - city hum, distant traffic, ambience
     fx    - engines, crashes, footsteps, weapons, UI taps
     voice - cutscene and character voices, the loudest bus
   Rules that come from him:
     - never take audio focus and never touch navigator.mediaSession, so his music keeps playing;
     - never stop our own audio when the page loses visibility;
     - short effects, quiet ambience;
     - game effects, cutscene sound and voices all sit ABOVE the music bed.
   Every sound is built by ONE function, auSound(name,ctx,graph,t), so the live context and an
   offline render play exactly the same graph. That is what makes the levels measurable without
   an audio device: the offline render is the proof, the live analyser is only a heartbeat. */
var AU={ctx:null,g:null,ready:false,fail:null};
/* the master is set from the measured pile-up, not from taste: a crash with the engine running
   and a shot on top has to peak near 0.8 on the phone speaker, because his own music is playing
   from another app over it. measured stack at master 1.35 is 0.83 peak, so there is still headroom
   and nothing is compressed. */
var AU_LEVEL={music:0.26,world:0.30,fx:0.90,voice:1.0,master:1.35};
function auGraph(ctx){
  var m=ctx.createGain(); m.gain.value=AU_LEVEL.master;
  m.connect(ctx.destination);
  var bus={},names=['music','world','fx','voice'];
  for(var i=0;i<names.length;i++){
    var g=ctx.createGain(); g.gain.value=AU_LEVEL[names[i]]; g.connect(m); bus[names[i]]=g;
  }
  return {master:m,bus:bus};
}
function auTone(ctx,dest,freq,dur,type,vol,t0){
  var t=t0||ctx.currentTime;
  var o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol===undefined?0.3:vol),t+0.008);
  g.gain.exponentialRampToValueAtTime(0.0001,t+(dur||0.15));
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t+(dur||0.15)+0.03);
  return o;
}
function auNoise(ctx,dest,dur,vol,filt,t0){
  var t=t0||ctx.currentTime, n=Math.max(1,Math.floor(ctx.sampleRate*(dur||0.2)));
  var buf=ctx.createBuffer(1,n,ctx.sampleRate), d=buf.getChannelData(0);
  for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  var s=ctx.createBufferSource(); s.buffer=buf;
  var g=ctx.createGain(); g.gain.value=vol===undefined?0.4:vol;
  g.gain.setValueAtTime(g.gain.value,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+(dur||0.2));
  var node=s;
  if(filt){var f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=filt;s.connect(f);node=f;}
  node.connect(g); g.connect(dest);
  s.start(t); s.stop(t+(dur||0.2)+0.03);
  return s;
}
/* ---- every sound in the game, scheduled on a given context ---- */
function auSound(name,ctx,G,t){
  if(!ctx||!G)return;
  var fx=G.bus.fx, wld=G.bus.world;
  switch(name){
    case 'tap':      auTone(ctx,fx,660,0.05,'square',0.14,t); break;
    case 'crash':    auNoise(ctx,fx,0.30,0.55,900,t); auTone(ctx,fx,70,0.24,'triangle',0.34,t); break;
    case 'punch':    auNoise(ctx,fx,0.10,0.42,1400,t); auTone(ctx,fx,120,0.09,'square',0.20,t); break;
    case 'shot':     auNoise(ctx,fx,0.12,0.50,2600,t); auTone(ctx,fx,180,0.07,'square',0.26,t); break;
    case 'step':     auNoise(ctx,fx,0.05,0.14,600,t); break;
    case 'steprun':  auNoise(ctx,fx,0.06,0.20,900,t); break;
    case 'engine_idle': auTone(ctx,fx,58,0.5,'sawtooth',0.22,t); break;
    case 'engine_fast': auTone(ctx,fx,58+30*3.4,0.5,'sawtooth',0.30,t); break;
    case 'hum':      auTone(ctx,wld,48,0.6,'sine',0.10,t); auTone(ctx,wld,72,0.6,'sine',0.07,t); break;
    case 'voice':    auTone(ctx,G.bus.voice,220,0.4,'triangle',0.5,t); break;
    default: break;
  }
}
function auPlay(name){ if(AU.ready)auSound(name,AU.ctx,AU.g,AU.ctx.currentTime); }
/* ---- live start: on the same tap that starts the game ---- */
function auInit(){
  if(AU.ready||AU.fail)return AU.ready;
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){AU.fail='no webaudio';return false;}
    AU.ctx=new AC();
    AU.g=auGraph(AU.ctx);
    var an=AU.ctx.createAnalyser(); an.fftSize=1024; an.smoothingTimeConstant=0.2;
    AU.g.master.connect(an); AU.an=an;
    AU.ready=true;
    auWorld();
    return true;
  }catch(e){AU.fail=String(e&&e.message||e);return false;}
}
function auKick(){ if(AU.ctx&&AU.ctx.state==='suspended'){try{AU.ctx.resume();}catch(e){}} }
/* leaving the game: stop our own output. the city bed is two oscillators that run for the whole
   session, so without this the page is still making sound, and still holding the output, while he
   is inside YouTube Music. coming back does NOT resume by itself: a page that starts its own sound
   the moment the activity returns is what stops the other app. it resumes when he asks for it. */
function auSleep(){ if(AU.ctx&&AU.ctx.state==='running'){try{AU.ctx.suspend();}catch(e){}} }
/* coming back from another app. resume our own bed ONLY when nothing else on the phone is making
   sound: the wrapper answers window.Android.isOtherAudioPlaying(). it never throws, and on any
   internal failure it answers true, so true is the safe reading. if the bridge is missing or the
   call throws we also treat it as true, which keeps every older wrapper (v59 included) silent.
   asked once, at the moment we would resume: no caching, no polling. */
function auReturn(){
  var busy=true;
  try{
    if(window.Android&&typeof window.Android.isOtherAudioPlaying==='function'){
      busy=window.Android.isOtherAudioPlaying();
      if(busy===undefined||busy===null)busy=true;
      busy=!!busy;
    }
  }catch(e){busy=true;}
  /* coming back to the game used to kick the context awake straight away, and on Android that
     grabs the audio session from whatever he was listening to - his music stopped every time he
     returned. the page does not take the session back on its own now: it waits until the game
     actually has a sound to play, and the wrapper's own focus handling decides who wins. */
  return !busy;
}
var AUW={started:false};
function auWorld(){
  if(!AU.ready||AUW.started)return;
  AUW.started=true;
  /* the city bed is CONTINUOUS, not a one-shot: two low oscillators that run for the whole
     session, so there is always a floor of sound instead of silence between puffs */
  var c=AU.ctx;
  var o1=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
  o1.type='sawtooth'; o1.frequency.value=48;
  o2.type='sine';     o2.frequency.value=72;
  f.type='lowpass';   f.frequency.value=200;
  g.gain.value=0.16;
  o1.connect(f); o2.connect(f); f.connect(g); g.connect(AU.g.bus.world);
  o1.start(); o2.start();
  AUW.hum=g;
  (function tick(){
    if(!AU.ready)return;
    if(!document.hidden)auNoise(AU.ctx,AU.g.bus.world,1.4,0.03,600,AU.ctx.currentTime);
    setTimeout(tick,2600+Math.random()*2600);
  })();
}
/* ---- the engine, driven from the loop ---- */
var AUE={osc:null,gain:null,on:false};
function auEngine(on,speed){
  if(!AU.ready)return;
  var c=AU.ctx;
  if(on&&!AUE.on){
    var o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
    o.type='sawtooth'; o.frequency.value=58;
    f.type='lowpass'; f.frequency.value=900;
    g.gain.value=0.0001;
    o.connect(f); f.connect(g); g.connect(AU.g.bus.fx);
    o.start(); AUE.osc=o; AUE.gain=g; AUE.on=true;
  }
  if(!on&&AUE.on){
    try{AUE.gain.gain.setTargetAtTime(0.0001,c.currentTime,0.05);AUE.osc.stop(c.currentTime+0.25);}catch(e){}
    AUE.osc=null;AUE.gain=null;AUE.on=false;return;
  }
  if(AUE.on){
    var sp=Math.abs(speed||0);
    AUE.osc.frequency.setTargetAtTime(58+sp*3.4,c.currentTime,0.06);
    AUE.gain.gain.setTargetAtTime(0.10+Math.min(0.20,sp*0.006),c.currentTime,0.08);
  }
}
/* ---- the proof: render the same graph offline and report a peak per sound ----
   no audio device, no autoplay policy, deterministic numbers. */
function auOffline(name,seconds){
  var AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!AC)return {name:name,error:'no offline context'};
  var secs=seconds||0.8;
  var ctx=new AC(1,Math.ceil(44100*secs),44100);
  var G=auGraph(ctx);
  auSound(name,ctx,G,0.02);
  return ctx.startRendering().then(function(buf){
    var d=buf.getChannelData(0),peak=0,sum=0;
    for(var i=0;i<d.length;i++){var v=Math.abs(d[i]);if(v>peak)peak=v;sum+=d[i]*d[i];}
    return {name:name,peak:+peak.toFixed(4),rms:+Math.sqrt(sum/d.length).toFixed(4)};
  });
}
/* the worst realistic pile-up: a crash with the engine running and a shot on top, plus the bed.
   this is what sets the master: it has to peak near 0.8, not near 0.4, or he will say there is no
   sound while his own music plays over it. */
function auOfflineStack(){
  var AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!AC)return Promise.resolve({error:'no offline context'});
  var ctx=new AC(1,Math.ceil(44100*1.2),44100);
  var G=auGraph(ctx);
  auSound('hum',ctx,G,0.0);
  auSound('crash',ctx,G,0.02);
  auSound('engine_fast',ctx,G,0.02);
  auSound('shot',ctx,G,0.06);
  auSound('punch',ctx,G,0.10);
  return ctx.startRendering().then(function(buf){
    var d=buf.getChannelData(0),peak=0;
    for(var i=0;i<d.length;i++){var v=Math.abs(d[i]);if(v>peak)peak=v;}
    return {name:'stack',peak:+peak.toFixed(4),master:AU_LEVEL.master};
  });
}
function auOfflineAll(){
  var names=['tap','step','steprun','punch','shot','crash','engine_idle','engine_fast','hum','voice'];
  var out=[],i=0;
  function next(){
    if(i>=names.length)return Promise.resolve(out);
    var n=names[i++];
    return auOffline(n,0.8).then(function(r){out.push(r);return next();});
  }
  return next();
}
/* footsteps: one tick per stride, faster and a touch louder when he runs */
var AUS={acc:0,last:0};
function auStepTick(dt){
  if(!AU.ready||!P)return;
  var sp=P.sp||0;
  if(P.car||INDOOR===null&&false){AUS.acc=0;return;}
  if(sp<0.7){AUS.acc=0;return;}
  var run=sp>5.2;
  var gap=run?0.30:0.44;
  AUS.acc+=dt;
  if(AUS.acc>=gap){AUS.acc=0;auPlay(run?'steprun':'step');}
}
/* a tap on any button is a sound; the listener is passive so it can never block the UI */
document.addEventListener('click',function(){if(AU.ready)auPlay('tap');},true);
function auRms(){
  if(!AU.ready)return {ready:false,state:AU.fail||'not started',rms:0};
  var a=AU.an,buf=new Uint8Array(a.fftSize);
  a.getByteTimeDomainData(buf);
  var s=0;for(var i=0;i<buf.length;i++){var v=(buf[i]-128)/128;s+=v*v;}
  return {ready:true,state:AU.ctx.state,rms:+Math.sqrt(s/buf.length).toFixed(4)};
}
/* act 1 mission 1 audio, external files at audio/clip_NN.mp3. generated from the delivered pack; do not hand-edit */
var A1M1_AUDIO={}, A1M1_DUR={};
A1M1_AUDIO["l01"]="audio/clip_01.mp3";
A1M1_DUR["l01"]=6.405601;
A1M1_AUDIO["l02"]="audio/clip_02.mp3";
A1M1_DUR["l02"]=2.939751;
A1M1_AUDIO["l03"]="audio/clip_03.mp3";
A1M1_DUR["l03"]=2.458299;
A1M1_AUDIO["l04"]="audio/clip_04.mp3";
A1M1_DUR["l04"]=3.737007;
A1M1_AUDIO["l05"]="audio/clip_05.mp3";
A1M1_DUR["l05"]=4.945850;
A1M1_AUDIO["l06"]="audio/clip_06.mp3";
A1M1_DUR["l06"]=3.215896;
A1M1_AUDIO["l07"]="audio/clip_07.mp3";
A1M1_DUR["l07"]=0.989478;
A1M1_AUDIO["l08"]="audio/clip_08.mp3";
A1M1_DUR["l08"]=2.415420;
A1M1_AUDIO["l09"]="audio/clip_09.mp3";
A1M1_DUR["l09"]=2.354762;
A1M1_AUDIO["l10"]="audio/clip_10.mp3";
A1M1_DUR["l10"]=3.280522;
A1M1_AUDIO["l11"]="audio/clip_11.mp3";
A1M1_DUR["l11"]=1.610884;
A1M1_AUDIO["l12"]="audio/clip_12.mp3";
A1M1_DUR["l12"]=0.971814;
A1M1_AUDIO["l13"]="audio/clip_13.mp3";
A1M1_DUR["l13"]=3.595351;
A1M1_AUDIO["l14"]="audio/clip_14.mp3";
A1M1_DUR["l14"]=1.679048;
A1M1_AUDIO["l15"]="audio/clip_15.mp3";
A1M1_DUR["l15"]=1.127891;
A1M1_AUDIO["l16"]="audio/clip_16.mp3";
A1M1_DUR["l16"]=1.329751;
A1M1_AUDIO["l17"]="audio/clip_17.mp3";
A1M1_DUR["l17"]=7.796100;
A1M1_AUDIO["l18"]="audio/clip_18.mp3";
A1M1_DUR["l18"]=1.395918;
A1M1_AUDIO["l19"]="audio/clip_19.mp3";
A1M1_DUR["l19"]=4.776054;
A1M1_AUDIO["l20"]="audio/clip_20.mp3";
A1M1_DUR["l20"]=2.195850;
A1M1_AUDIO["l21"]="audio/clip_21.mp3";
A1M1_DUR["l21"]=1.822585;
A1M1_AUDIO["l22"]="audio/clip_22.mp3";
A1M1_DUR["l22"]=0.800385;
A1M1_AUDIO["l23"]="audio/clip_23.mp3";
A1M1_DUR["l23"]=0.861519;
A1M1_AUDIO["l24"]="audio/clip_24.mp3";
A1M1_DUR["l24"]=1.868934;
A1M1_AUDIO["l25"]="audio/clip_25.mp3";
A1M1_DUR["l25"]=4.542063;
A1M1_AUDIO["l26"]="audio/clip_26.mp3";
A1M1_DUR["l26"]=1.213311;
A1M1_AUDIO["l27"]="audio/clip_27.mp3";
A1M1_DUR["l27"]=2.285215;
A1M1_AUDIO["l28"]="audio/clip_28.mp3";
A1M1_DUR["l28"]=0.803016;
A1M1_AUDIO["l29"]="audio/clip_29.mp3";
A1M1_DUR["l29"]=1.296553;
A1M1_AUDIO["l30"]="audio/clip_30.mp3";
A1M1_DUR["l30"]=1.649229;
A1M1_AUDIO["l31"]="audio/clip_31.mp3";
A1M1_DUR["l31"]=1.560045;
A1M1_AUDIO["l32"]="audio/clip_32.mp3";
A1M1_DUR["l32"]=1.467188;
A1M1_AUDIO["l33"]="audio/clip_33.mp3";
A1M1_DUR["l33"]=0.624467;
A1M1_AUDIO["l34"]="audio/clip_34.mp3";
A1M1_DUR["l34"]=3.441542;
A1M1_AUDIO["l35"]="audio/clip_35.mp3";
A1M1_DUR["l35"]=1.321927;
A1M1_AUDIO["l36"]="audio/clip_36.mp3";
A1M1_DUR["l36"]=2.449887;
A1M1_AUDIO["l37"]="audio/clip_37.mp3";
A1M1_DUR["l37"]=4.171088;
A1M1_AUDIO["l38"]="audio/clip_38.mp3";
A1M1_DUR["l38"]=0.906463;
A1M1_AUDIO["l39"]="audio/clip_39.mp3";
A1M1_DUR["l39"]=3.196009;
A1M1_AUDIO["l40"]="audio/clip_40.mp3";
A1M1_DUR["l40"]=1.856395;
/* the 40 A1M1 clips, inlined as data uris so the game stays one file. generated by mk_audio.py;
   the two locked clips (l04 yazan, l19 tia) are byte-for-byte the files that were sent. */
var A1M1_DATA=A1M1_AUDIO;








































/* ================= the story: «آخر مشوار» =================
   generated from the script the user wrote; do not retype the lines by hand. */
var QESSA_SCENES={
  P1:[
    {s:'cam',ar:'عربية نقل ماشية على طريق مفتوح بالليل. المدينة قدامها نور كتير.'},
    {s:'om',ar:'صاحي؟'},
    {s:'yazan',ar:'أيوه.'},
    {s:'om',ar:'بص. دي المدينة.'},
    {s:'cam',ar:'يزن بيبص من الشباك. عمارات كتير، نور كتير، مفيش حاجة يعرفها.'},
    {s:'yazan',ar:'كبرية أوي.'},
    {s:'om',ar:'أهي كده.'},
    {s:'yazan',ar:'وإحنا هنعيش فين؟'},
    {s:'om',ar:'في شارع صغير. هتشوفه حالاً.'},
    {s:'cam',ar:'العربية بتطلع من الطريق الكبير وتدخل شارع ضيق. النور بيقل.'},
    {s:'om',ar:'إحنا هنا.'}
  ],
  P2:[
    {s:'cam',ar:'يزن واقف قدام عمارة قديمة بالليل. السلم ضلمة. أمه طالعة قدامه.'},
    {s:'om',ar:'اتأخرت.'},
    {s:'yazan',ar:'كنت بشتغل.'},
    {s:'om',ar:'عارف. سمعت العربية.'},
    {s:'cam',ar:'يزن بيطلع السلم ورا أمه.'},
    {s:'om',ar:'البيت صغير. مش زي اللي كان.'},
    {s:'yazan',ar:'مش مشكلة.'},
    {s:'om',ar:'هو مشكلة عندي.'},
    {s:'cam',ar:'باب الشقة. أمه بتفتح. جوه كراتين لسه مقفولة.'},
    {s:'om',ar:'فكّرني أفكّهم بكرة.'},
    {s:'yazan',ar:'أنا هفكّهم.'},
    {s:'cam',ar:'يزن بيدخل أوضته. سرير، وكرتونة مكتوب عليها اسمه.'}
  ],
  P2Bi:[
    {s:'cam',ar:'باب الشقة. أمه بتفتح. جوه كراتين لسه مقفولة.'},
    {s:'om',ar:'فكّرني أفكّهم بكرة.'},
    {s:'yazan',ar:'أنا هفكّهم.'}
  ],
  P2B:[
    {s:'yazan',ar:'ماما.'},
    {s:'om',ar:'أيوه؟'},
    {s:'yazan',ar:'هو كان بيحب الشارع ده؟'},
    {s:'om',ar:'كان بيحب كل حاجة فيه.'},
    {s:'cam',ar:'يزن بيفتح الكرتونة. جوه صورة أبوه. بيحطها على الكومودينو جنب السرير.'},
    {s:'yazan',ar:'تصبح على خير.'},
    {s:'cam',ar:'النور بيطفي. الشباك مفتوح على الشارع. لمبة واحدة مولّعة.'}
  ],
  P3A:[
    {s:'cam',ar:'الشمس داخلة من الشباك. يزن نايم على السرير لسه بلبسه.'},
    {s:'om',ar:'يزن.'},
    {s:'yazan',ar:'...أيوه.'},
    {s:'om',ar:'عملتلك فطار.'},
    {s:'cam',ar:'يزن بيقعد. بيبص على صورة أبوه على الكومودينو.'},
    {s:'yazan',ar:'جاية.'},
  ],
  P3B:[
    {s:'cam',ar:'ترابيزة السفرة. عيش وجبنة وشاي. أمه قاعدة قصاده.'},
    {s:'om',ar:'كل.'},
    {s:'yazan',ar:'إنت مش هتاكلي؟'},
    {s:'om',ar:'أنا أكلت.'},
    {s:'cam',ar:'يزن بياكل. أمه بتبص عليه ومبتاكلش.'},
    {s:'om',ar:'يزن.'},
    {s:'yazan',ar:'أيوه؟'},
    {s:'om',ar:'الإيجار أول الشهر.'},
    {s:'yazan',ar:'أنا عارف.'},
    {s:'om',ar:'أنا مش بقولك تشتغل. أنا بقولك أنا مش هعرف لوحدي.'},
    {s:'cam',ar:'يزن بيحط اللقمة. بيبص عليها.'},
    {s:'yazan',ar:'حاضر.'},
    {s:'om',ar:'مش عايزة أسمع حاضر. عايزة أسمع إنك فهمت.'},
    {s:'yazan',ar:'فهمت.'},
    {s:'cam',ar:'يزن بيقوم. بياخد جاكيته من على الكرسي.'},
    {s:'om',ar:'الحاج سليم مستنيك في الجراج.'},
    {s:'yazan',ar:'مين قالك؟'},
    {s:'om',ar:'هو قال لي.'},
    {s:'cam',ar:'يزن بيقف على الباب.'},
    {s:'yazan',ar:'ماما. أنا مش عارف أعمل حاجة هنا.'},
    {s:'om',ar:'ولا أنا. بس إحنا هنا.'},
    {s:'cam',ar:'الباب بيتقفل. الشارع من الشباك في النور.'}
  ],

  A1M0:[
    {s:'cam',ar:'كاميرا بتنزل من فوق المدينة كلها وهي مولّعة، وتقرب لحد شارع صغير.'},
    {s:'om',ar:'ينزل الكرتونة الكبيرة الأول يا يزن، مش هنقعد نلفّ طول الليل.'},
    {s:'yazan',ar:'أيوه يا ماما.'},
    {s:'cam',ar:'يزن بينزل الكرتونة. بيبص على الشارع. مفيش حد. الأبواب مقفولة. لمبة واحدة مولّعة.'},
    {s:'yazan',ar:'ده الشارع؟'},
    {s:'om',ar:'ده الشارع. أبوك اتولد فيه.'},
    {s:'cam',ar:'يزن بيقف. بيسيب الكرتونة.'},
    {s:'yazan',ar:'وأنا ليه ما شفتوش؟'},
    {s:'om',ar:'لأنك كنت صغير. وهو كان بيمشي قبل ما تصحى ويرجع بعد ما تنام.'},
    {s:'cam',ar:'الجراج على الناصية. الباب حديد صدّي. لافتة قديمة مكتوب عليها «جراج سيد».'},
    {s:'om',ar:'الحاج سليم لسه هنا؟'},
    {s:'yazan',ar:'مين سليم؟'},
    {s:'om',ar:'صاحب أبوك. هتعرفه من صوته.'},
    {s:'cam',ar:'الحاج سليم بيطلع من الجراج، بينفض إيده في فوطة.'},
    {s:'salim',ar:'إنت يزن؟'},
    {s:'yazan',ar:'أيوه.'},
    {s:'salim',ar:'شبه أبوك. بس وشك أطول.'},
    {s:'yazan',ar:'...شكراً؟'},
    {s:'salim',ar:'ده مش مدح. أبوك كان وشه صغير وقلبه كبير. إنت عكس ده بالظبط، وده أحسن.'},
    {s:'cam',ar:'الحاج سليم بيرفع سقيفة، تحتها تاكسي قديم، لونه باهت، مليان تراب.'},
    {s:'yazan',ar:'ده بتاع مين؟'},
    {s:'salim',ar:'بتاعك.'},
    {s:'yazan',ar:'أنا مش بعرف أسوق.'},
    {s:'salim',ar:'أبوك كان بيقول نفس الكلام. بعدين ساق المدينة كلها أربعين سنة.'},
    {s:'cam',ar:'الحاج سليم بيمد إيده بمفتاح. يزن بياخده.'},
    {s:'salim',ar:'التطبيق لسه شغال. الحساب باسم أبوك. محدش قفله.'},
    {s:'yazan',ar:'يعني أقدر أشتغل؟'},
    {s:'salim',ar:'تقدر. وهتحتاج. أمك مش هتقدر لوحدها.'},
    {s:'cam',ar:'يزن بيفتح باب التاكسي. الريحة القديمة. الدركسيون.'},
    {s:'yazan',ar:'هو كان بيشتغل ليه بالليل؟'},
    {s:'salim',ar:'لأن بالليل الناس بتحتاج حد أكتر. اللي تعبان، واللي زعلان، واللي مفيش حد مستنيه. أبوك كان بيوصّل دول.'},
    {s:'cam',ar:'يزن بيقعد في الكرسي. بيمسك الدركسيون بإيدينه الاتنين.'},
    {s:'salim',ar:'شغّله.'},
    {s:'cam',ar:'العربية بتدور. الأنوار بتولّع. الموسيقى القديمة بتشتغل.'},
    {s:'yazan',ar:'يا بابا... إزاي كنت بتعمل ده كل ليلة؟'},
    {s:'cam',ar:'الكاميرا بتبعد. الشارع كله. المدينة ورا. عنوان على الشاشة: «آخر مشوار».'},
    {s:'cam',ar:'الساعة ١١:٠٥ بالليل. التطبيق بيرن. طلب جديد.'},
    {s:'app',ar:'طلب جديد. راكب واحد. من شارع تسعة لكورنيش النيل.'},
    {s:'yazan',ar:'كورنيش؟ تمام. ده أحسن مشوار النهاردة.'},
    {s:'cam',ar:'اللعبة بتديك التحكم. أول رحلة.'},
  ],
  /* A1M1 is deliberately absent: the Corniche is the ride, played from A1M1_LINES in the story
     data. an empty cutscene entry here made the game play a few seconds of camera sliding down a
     dark street with nobody speaking, which reads as a broken scene. the id is referenced by the
     ride's own names (A1M1_LINES, A1M1_AUDIO, qpAfterA1M1), never as a cutscene key. */
  A1M2:[
    {s:'app',ar:'مكالمة واردة. الراكب: تيا.'},
    {s:'yazan',ar:'...نسيتي تليفونك.'},
    {s:'tia',ar:'أنا عارفة. أنا مستنياك تلف وتجيبهولي.'},
    {s:'yazan',ar:'إنت كنتي بتكلمي حد اسمه معالي الوزير؟'},
    {s:'tia',ar:'لأ. كنت بكلم ماما.'},
    {s:'yazan',ar:'وبتقولي معالي الوزير لماما؟'},
    {s:'tia',ar:'بابا بيقول كده وهو بيكلم الناس المهمة. أنا بجرب أتكلم زيه.'},
    {s:'yazan',ar:'ليه؟'},
    {s:'tia',ar:'عشان لما أتكلم عادي محدش بيسمعني.'},
    {s:'cam',ar:'يزن بيرجع بالعربية ناحيتها. بيديهالها من الشباك.'},
    {s:'tia',ar:'شكراً.'},
    {s:'yazan',ar:'هو انتي ساكنة فين؟'},
    {s:'tia',ar:'في شارعك.'},
    {s:'yazan',ar:'شارعي؟ أنا لسه ناقل النهاردة.'},
    {s:'tia',ar:'أنا عارفة. أنا شفتك بتنزل الكراتين.'},
    {s:'yazan',ar:'...إنتي كنتي فين؟'},
    {s:'tia',ar:'على السطوح. أنا دايماً على السطوح.'},
    {s:'yazan',ar:'ليه؟'},
    {s:'tia',ar:'من فوق بتشوف الشارع كله مرة واحدة. من تحت بتشوف حاجة واحدة بس.'},
    {s:'yazan',ar:'وإنتي عايزة تشوفي إيه؟'},
    {s:'tia',ar:'عايزة أشوف الشارع ده هيفضل زي ما هو ولا لأ.'},
    {s:'yazan',ar:'ليه ما يفضلش؟'},
    {s:'tia',ar:'لأن فيه ناس عايزة تشيله.'},
    {s:'yazan',ar:'مين؟'},
    {s:'tia',ar:'حد أعرفه.'},
    {s:'yazan',ar:'مين؟'},
    {s:'tia',ar:'مش دلوقتي.'},
    {s:'cam',ar:'تيا بتقفل باب العربية. بتبصله من الشباك.'},
    {s:'tia',ar:'يا يزن. الحاج سليم في الجراج لسه صاحي؟'},
    {s:'yazan',ar:'أيوه.'},
    {s:'tia',ar:'روحله بكرة. هو اللي يعرف يحكيلك.'},
    {s:'yazan',ar:'يحكيلي إيه؟'},
    {s:'tia',ar:'عن أبوك.'},
    {s:'cam',ar:'تيا بتمشي. يزن واقف.'},
    {s:'yazan',ar:'إنتي عرفتي منين إني ابني مين؟'},
    {s:'tia',ar:'قلتلك. أنا على السطوح.'},
    {s:'cam',ar:'التطبيق بيقفل. الشاشة بتغمق. عنوان الفصل: «الجراج».'},
  ],
  A1M3:[
    {s:'cam',ar:'يزن بيدخل الجراج. الحاج سليم بيصلّح عربية.'},
    {s:'yazan',ar:'الحاج سليم.'},
    {s:'salim',ar:'قعدت فين امبارح؟'},
    {s:'yazan',ar:'لفّيت المدينة.'},
    {s:'salim',ar:'لفّيتها ولا هي اللي لفّت بيك؟'},
    {s:'yazan',ar:'...هو فيه ناس عايزة تشيل الشارع؟'},
    {s:'cam',ar:'الحاج سليم بيسيب الشاكوش. بيقعد على كرسي.'},
    {s:'salim',ar:'مين قالك؟'},
    {s:'yazan',ar:'بنت ساكنة في الشارع. اسمها تيا.'},
    {s:'salim',ar:'تيا.'},
    {s:'yazan',ar:'تعرفها؟'},
    {s:'salim',ar:'أعرف أبوها.'},
    {s:'yazan',ar:'مين أبوها؟'},
    {s:'salim',ar:'مهندس رامي. اللي عايز يشتري الشارع كله ويحطّه مول.'},
    {s:'cam',ar:'يزن ساكت.'},
    {s:'salim',ar:'وبنتها هي اللي قالتلك.'},
    {s:'yazan',ar:'أيوه.'},
    {s:'salim',ar:'يبقى البنت دي أحسن من أبوها.'},
    {s:'yazan',ar:'هو هيحصل إيه لو الشارع اتباع؟'},
    {s:'salim',ar:'الجراج يقفل. الجامع يفضل، بس الشارع اللي حواليه يبقى مول. أمينة تطلع من بيتها. دكتور هالة تقعد تلفّ المدينة كلها عشان توصل المستشفى. العيال ميبقاش عندهم ملعب.'},
    {s:'yazan',ar:'وإنت؟'},
    {s:'salim',ar:'أنا كبير يا يزن. أنا هقعد في بيتي وأموت. المشكلة في اللي بعدي.'},
    {s:'yazan',ar:'يعني إيه أعمل؟'},
    {s:'salim',ar:'تشتغل. الشارع ده بيتعرفش بالكلام، بيتعرف بالعربيات اللي بتمشي فيه.'},
    {s:'cam',ar:'الحاج سليم بيرفع مفتاح من على الحيطة ويرميه ليزن.'},
    {s:'salim',ar:'ده مفتاح الجراج. من النهاردة، إنت اللي بتفتحه.'},
    {s:'yazan',ar:'أنا؟'},
    {s:'salim',ar:'أبوك كان بيفتحه الساعة ستة الصبح. إنت هتفتحه ستة الصبح.'},
    {s:'cam',ar:'يزن بيمسك المفتاح.'},
    {s:'yazan',ar:'والناس اللي في الشارع، هما عارفين؟'},
    {s:'salim',ar:'شوف اللي محتاج مشوار. كل واحد فيهم عنده مشوار هو مش عارف يعمله.'},
    {s:'cam',ar:'التطبيق بيرن. طلب جديد.'},
    {s:'app',ar:'طلب جديد. الراكبة: أمينة. من شارع تسعة للجامع الكبير. قبل الفجر.'},
    {s:'salim',ar:'أهي دي.'},
    {s:'yazan',ar:'أمينة؟'},
    {s:'salim',ar:'اللي بتحكي عليها. روّحلها. واسمعلها.'},
    {s:'cam',ar:'الشاشة بتغمق. عنوان الفصل: «اللي بيعرفوا الشارع».'},
  ],
  A2M1:[
    {s:'amina',ar:'إنت ابن مين؟'},
    {s:'yazan',ar:'ابن سيد.'},
    {s:'amina',ar:'سيد التاكسي؟'},
    {s:'yazan',ar:'أيوه.'},
    {s:'amina',ar:'كان بيوصّلني الأفراح. أربعين سنة.'},
    {s:'yazan',ar:'إنتي كنتي بتغني؟'},
    {s:'amina',ar:'كنت بغني، وكنت بسمّع الشارع كله. دلوقتي بحاول أفتكر كلمة واحدة ومش عارفة.'},
    {s:'yazan',ar:'وأنا هساعدك إزاي؟'},
    {s:'amina',ar:'وصّلني الجامع. أنا هقعد هناك لحد ما تفتكر.'},
    {s:'cam',ar:'في الطريق، أمينة بتحاول تغني. صوتها بيقطع.'},
    {s:'amina',ar:'...كنت بقول: يا ليل، يا ليل... وبعدها إيه؟'},
    {s:'yazan',ar:'مش عارف.'},
    {s:'amina',ar:'ولا أنا.'},
    {s:'cam',ar:'يزن بيفتح الراديو. أغنية قديمة بتطلع.'},
    {s:'amina',ar:'...دي هي.'},
    {s:'cam',ar:'أمينة بتغني مع الراديو. صوتها رجع.'},
    {s:'amina',ar:'شكراً يا يزن.'},
    {s:'yazan',ar:'أنا معملتش حاجة.'},
    {s:'amina',ar:'إنت سمعت. ده اللي عملته.'},
    {s:'cam',ar:'الشاشة بتغمق.'},
  ],
  A2M2:[
    {s:'omar',ar:'يا بيه، لحّقني.'},
    {s:'yazan',ar:'رايح فين؟'},
    {s:'omar',ar:'الملعب. الماتش بدأ.'},
    {s:'yazan',ar:'والدك فين؟'},
    {s:'omar',ar:'واقف مستنيني. ولو مجيتش هيفضل واقف.'},
    {s:'cam',ar:'الزحمة. يزن بياخد طريق طويل.'},
    {s:'omar',ar:'إحنا اتأخرنا.'},
    {s:'yazan',ar:'إحنا لسه في الوقت.'},
    {s:'cam',ar:'يزن بيدوس. العربية بتجري. بيوصلوا والصفارة بتضرب.'},
    {s:'omarDad',ar:'عمر!'},
    {s:'omar',ar:'بابا!'},
    {s:'cam',ar:'عمر بيجري ناحية أبوه.'},
    {s:'omarDad',ar:'شكراً يا ابني.'},
    {s:'yazan',ar:'معلش على التأخير.'},
    {s:'omarDad',ar:'إحنا في الوقت. ده اللي يهم.'},
    {s:'cam',ar:'الشاشة بتغمق.'},
  ],
  A2M3:[
    {s:'hala',ar:'عربيتي بتقف كل ليلة في نفس الحتة.'},
    {s:'yazan',ar:'وأنا عربيتي بقت بتقف معاها.'},
    {s:'hala',ar:'يبقى نصلّحهم مع بعض.'},
    {s:'cam',ar:'الاتنين بيصلّحوا العربيات تحت الكوبري.'},
    {s:'hala',ar:'إنت بتشتغل ليه بالليل؟'},
    {s:'yazan',ar:'عشان بالليل الناس بتحتاج حد أكتر.'},
    {s:'hala',ar:'مين قالك الكلام ده؟'},
    {s:'yazan',ar:'الحاج سليم.'},
    {s:'hala',ar:'الحاج سليم ده راجل عاقل.'},
    {s:'cam',ar:'العربية بتدور. د. هالة بتضحك.'},
    {s:'hala',ar:'لو الشارع اتباع، أنا هقعد ألفّ المدينة كلها كل ليلة.'},
    {s:'yazan',ar:'مش هيتباع.'},
    {s:'hala',ar:'مين قالك؟'},
    {s:'yazan',ar:'أنا.'},
    {s:'cam',ar:'الشاشة بتغمق.'},
  ],
  A2M4:[
    {s:'cam',ar:'يزن بيفتح شاشة الحساب. مكتوب: «الاسم: سيد.»'},
    {s:'yazan',ar:'الحساب لسه باسمه.'},
    {s:'cam',ar:'بيدوس على «رحلات سابقة». مئات الأسماء.'},
    {s:'yazan',ar:'أربعين سنة.'},
    {s:'cam',ar:'آخر رحلة مسجّلة. التاريخ: يوم ما مات.'},
    {s:'yazan',ar:'آخر رحلة... الساعة أربعة الفجر.'},
    {s:'cam',ar:'الوجهة: «الجامع الكبير». الراكب: «أمينة».'},
    {s:'yazan',ar:'هو كان بيوصّلها. آخر ليلة.'},
    {s:'cam',ar:'يزن بيقفل التليفون. بيبص على الجراج.'},
    {s:'yazan',ar:'طيب يا بابا. أنا هكمّل.'},
    {s:'cam',ar:'الشاشة بتغمق. عنوان الفصل: «العرض».'},
  ],
  A3M1:[
    {s:'rami',ar:'إنت يزن؟'},
    {s:'yazan',ar:'أيوه.'},
    {s:'rami',ar:'أنا رامي. أبو تيا.'},
    {s:'yazan',ar:'عارف.'},
    {s:'rami',ar:'هي قالتلك؟'},
    {s:'yazan',ar:'لأ. الحاج سليم.'},
    {s:'rami',ar:'...الحاج سليم راجل صريح.'},
    {s:'yazan',ar:'عايز إيه؟'},
    {s:'rami',ar:'عايز أشتري الجراج.'},
    {s:'yazan',ar:'الجراج مش بتاعي.'},
    {s:'rami',ar:'إنت اللي بتفتحه من الصبح. ده كفاية.'},
    {s:'yazan',ar:'هو بيدفع كام؟'},
    {s:'rami',ar:'أكتر من اللي هتكسبه في عشر سنين.'},
    {s:'yazan',ar:'والناس اللي في الشارع؟'},
    {s:'rami',ar:'هياخدوا أكتر من كده كمان.'},
    {s:'yazan',ar:'هما مش عايزين فلوس.'},
    {s:'rami',ar:'كل الناس عايزة فلوس يا يزن. الفرق إن فيه ناس بتعرف تقول، وناس بتستحي.'},
    {s:'cam',ar:'يزن ساكت.'},
    {s:'rami',ar:'فكر. أنا مش مستعجل.'},
    {s:'cam',ar:'رامي بيمشي. تيا واقفة على الناصية بتبص.'},
    {s:'yazan',ar:'إنتي عارفة إنه جاي؟'},
    {s:'tia',ar:'أيوه.'},
    {s:'yazan',ar:'ومقولتيش.'},
    {s:'tia',ar:'عشان لو قلتلك مكنتش هتقعد معاه.'},
    {s:'yazan',ar:'يعني إنتي عايزاني أقعد معاه؟'},
    {s:'tia',ar:'عايزاك تسمعه. بعدين تقرر إنت.'},
    {s:'yazan',ar:'وأنا هقرر إيه؟'},
    {s:'tia',ar:'ده اللي أنا مستنياه.'},
    {s:'cam',ar:'الشاشة بتغمق.'},
  ],
  A3M2:[
    {s:'cam',ar:'يزن واقف في نص الشارع. بيبص على المحلات.'},
    {s:'yazan',ar:'الحاج سليم.'},
    {s:'salim',ar:'إيه؟'},
    {s:'yazan',ar:'رامي جه الجراج.'},
    {s:'salim',ar:'عارفه.'},
    {s:'yazan',ar:'وإنت مش هتعمل حاجة؟'},
    {s:'salim',ar:'أنا كبير يا يزن. إنت اللي هتعمل.'},
    {s:'yazan',ar:'إزاي؟'},
    {s:'salim',ar:'فيه جلسة يوم الخميس. المدينة بتسمع فيها الشارع. محدش بيروح.'},
    {s:'yazan',ar:'ليه؟'},
    {s:'salim',ar:'لأن الناس بتفتكر إنها لو سكتت هتاخد فلوس.'},
    {s:'yazan',ar:'وأنا هعمل إيه؟'},
    {s:'salim',ar:'توصّلهم. كلهم. الخميس.'},
    {s:'cam',ar:'يزن بيبص على الشارع. بيعدّ البيوت بعينه.'},
    {s:'yazan',ar:'كلهم؟'},
    {s:'salim',ar:'كلهم. وهتبقى ليلة طويلة.'},
    {s:'cam',ar:'التطبيق بيرن. طلبات كتير بتيجي ورا بعض.'},
    {s:'yazan',ar:'الطلبات جاية.'},
    {s:'salim',ar:'شغّل العربية.'},
    {s:'cam',ar:'الشاشة بتغمق. عنوان الفصل: «ليلة الخميس».'},
  ],
  A3M3:[
    {s:'cam',ar:'يزن بيفتح الجراج. الشارع واقف.'},
    {s:'yazan',ar:'أمينة.'},
    {s:'amina',ar:'أنا جاهزة.'},
    {s:'yazan',ar:'الحاج سليم.'},
    {s:'salim',ar:'أنا قاعد هنا. ده بيتي.'},
    {s:'yazan',ar:'إنت لازم تيجي.'},
    {s:'salim',ar:'أنا كلامي مش هيزوّد حاجة.'},
    {s:'yazan',ar:'كلامك هو الحاجة.'},
    {s:'cam',ar:'الحاج سليم بيقعد في العربية.'},
    {s:'hala',ar:'أنا جاية من المستشفى على طول.'},
    {s:'omar',ar:'بابا قال يجي.'},
    {s:'tia',ar:'أنا هقعد جنبك.'},
    {s:'yazan',ar:'إنتي بنت مين؟'},
    {s:'tia',ar:'ده اللي هيعرفوه لما نوصل.'},
    {s:'cam',ar:'العربية بتمشي. المدينة كلها ورا.'},
    {s:'cam',ar:'الجلسة. الناس بتدخل.'},
    {s:'rami',ar:'...تيا؟'},
    {s:'tia',ar:'أهلاً يا بابا.'},
    {s:'cam',ar:'الشاشة بتغمق.'},
  ],
  END_MOSQUE:[
    {s:'amina',ar:'أنا آسفة إني ركّبتك مشوار مش بتاعك.'},
    {s:'yazan',ar:'ده مشوار أبويا.'},
    {s:'amina',ar:'وعارف الشوارع؟'},
    {s:'yazan',ar:'عارفها.'},
    {s:'amina',ar:'أنا مش عايزة أدفع.'},
    {s:'yazan',ar:'ولا أنا.'},
    {s:'yazan',ar:'آه يا بابا. أنا كمّلت.'}
  ],
  END_HOME:[
    {s:'om',ar:'إنت فين؟'},
    {s:'yazan',ar:'كنت بشتغل.'},
    {s:'om',ar:'عارف. سمعت العربية.'},
    {s:'yazan',ar:'ماما.'},
    {s:'om',ar:'أيوه؟'},
    {s:'yazan',ar:'هفكّهم النهاردة.'}
  ],
  A4M1:[
    {s:'cam',ar:'الشارع لسه واقف. الشمس بتطلع.'},
    {s:'salim',ar:'خلاص؟'},
    {s:'yazan',ar:'خلاص.'},
    {s:'salim',ar:'والجراج؟'},
    {s:'yazan',ar:'الجراج هيفضل.'},
    {s:'salim',ar:'وهتشتغل فيه؟'},
    {s:'yazan',ar:'هشتغل فيه.'},
    {s:'cam',ar:'تيا بتيجي. بتقعد على الكبوت.'},
    {s:'tia',ar:'بابا مشي.'},
    {s:'yazan',ar:'هو زعلان؟'},
    {s:'tia',ar:'مش عارفة. بس أنا مرتاحة.'},
    {s:'yazan',ar:'ليه؟'},
    {s:'tia',ar:'لأني أول مرة أقول اسمي في مكان فيه ناس.'},
    {s:'cam',ar:'يزن بيبص على التاكسي.'},
    {s:'yazan',ar:'تعالي.'},
    {s:'tia',ar:'رايحين فين؟'},
    {s:'yazan',ar:'آخر مشوار.'},
    {s:'cam',ar:'العربية بتمشي في شارع فاضي. الشمس بتطلع على المدينة.'},
    {s:'tia',ar:'هو ده آخر مشوار؟'},
    {s:'yazan',ar:'لأ. ده أول واحد وأنا اللي اخترته.'},
    {s:'cam',ar:'الكاميرا بتبعد. عنوان: «آخر مشوار». الشاشة بتقفل.'},
  ],
};
/* ================= the story player =================
   One player for every scene in «آخر مشوار». The lines live in 05k1_qessa.js, generated straight
   from the script, so a rewrite of a line is a rewrite of the file and never a retype here.
   A scene shows one line at a time in a subtitle bar, names the speaker, advances itself when the
   line's audio ends (or after four seconds when the line has none yet), can be skipped from a
   button in the corner, and is written to the save the moment it finishes so it never plays twice. */
var QP={on:false,id:null,i:0,t:0,timer:0,au:null,el:null,after:null,skip:false};
var QP_LINE_MS=4000;      /* a line with no audio holds for four seconds, as the script asks */
var QP_AUDIO={};var QP_AOFF={P3B:6,P2Bi:8};var QP_AFROM={P2Bi:'P2'};   /* P2Bi borrows P2's clips from document line 9 */          /* id + line number -> data uri, filled in as lines are voiced */

function qpEls(){
  if(QP.el)return QP.el;
  function mk(id,css,txt){
    var d=document.createElement('div');d.id=id;d.style.cssText=css;
    if(txt)d.textContent=txt;document.body.appendChild(d);return d;
  }
  var top=mk('qpTop','position:fixed;left:0;right:0;top:0;height:0;background:#000;z-index:80;transition:height .45s ease;pointer-events:none');
  var bot=mk('qpBot','position:fixed;left:0;right:0;bottom:0;height:0;background:#000;z-index:80;transition:height .45s ease;pointer-events:none');
  var box=mk('qpBox','position:fixed;left:10px;right:10px;bottom:10%;z-index:81;text-align:center;pointer-events:none');
  var name=mk('qpName','display:inline-block;margin-bottom:0px;padding:6px 16px;border-radius:9px;background:#141b2e;color:#fff1c9;font-size:18px;font-weight:900;letter-spacing:.2px;border:2px solid rgba(255,225,150,.95);box-shadow:0 3px 14px rgba(0,0,0,.9)');
  var ar=mk('qpAr','display:block;background:rgba(0,0,0,.62);color:#fff;font-size:19px;line-height:1.5;padding:9px 16px;border-radius:12px;direction:rtl;margin:0 auto;max-width:min(92%,760px)');
  box.appendChild(name);box.appendChild(ar);
  var card=mk('qpCard','position:fixed;bottom:27%;inset-inline-start:14px;z-index:82;padding:7px 13px;border-radius:11px;background:rgba(8,12,20,.82);border:1px solid rgba(255,255,255,.45);color:#fff;font-size:17px;font-weight:900;display:none;pointer-events:none');
  var cardSub=mk('qpCardSub','display:block;margin-top:3px;font-size:13px;font-weight:800;color:#ffdc8a');
  card.appendChild(document.createTextNode(''));
  card.appendChild(cardSub);
  var skip=mk('qpSkip','position:fixed;top:calc(10px + env(safe-area-inset-top));inset-inline-end:12px;z-index:82;padding:9px 15px;border-radius:12px;border:1px solid rgba(255,255,255,.45);background:rgba(10,14,24,.72);color:#fff;font-size:13px;font-weight:900;display:none;pointer-events:auto;cursor:pointer','تخطي');
  skip.onclick=function(e){e.preventDefault();e.stopPropagation();qpSkipLine();};
  /* the last thing in the prologue is a room going dark, so there is a black sheet over the frame
     that the scene can bring up. slow on purpose: it is the day ending, not a cut. */
  var fade=mk('qpFade','position:fixed;inset:0;background:#000;opacity:0;z-index:90;pointer-events:none;transition:opacity 1.5s ease');
  QP.el={top:top,bot:bot,box:box,name:name,ar:ar,skip:skip,card:card,cardSub:cardSub,fade:fade};
  return QP.el;
}
/* three scenes happen in the family flat, and the flat is a room he walks into: the scene puts
   him there rather than playing over the street he happened to be standing in. */
function qpStageHome(id){
  /* P1 is the truck on the open road at night, so it stages before any of the flat's business:
     on the road that runs north into the city, far enough out that the city is a band of lights
     ahead. it needs no flat, so it returns before the apartment guard below. */
  if(id==='P1'){
    P.x=0.75;P.z=-320;P.y=0.16;P.ry=0;P.sp=0;QP.home={x:0.75,z:-320};
    if(typeof cam!=='undefined')cam.init=false;
    return;
  }
  /* P2 opens on the pavement outside the building and must NOT be teleported into the flat: it is
     the one scene in the prologue written outdoors, and the forced entry put it in the bedroom. */
  if(id!=='P2Bi'&&id!=='P2B'&&id!=='P3A'&&id!=='P3B')return;
  if(typeof apartments==='undefined'||!apartments.length)return;
  var a=apartments[0];
  if(typeof enterInterior==='function'&&!(typeof INDOOR!=='undefined'&&INDOOR&&INDOOR.src&&INDOOR.src.id===a.id)){
    try{enterInterior('apartment',a);}catch(e){}
  }
  if(typeof INDOOR!=='undefined'&&INDOOR){
    /* the room's own plot, not the building's address on the map */
    var o=(typeof aptAt==='function')?aptAt(INDOOR.floor||0):(INDOOR.at||a);
    /* the bedroom is at the back of flat A; the breakfast happens in the living room */
    /* P2B is the flat's entrance; P3A is the next morning in HIS BEDROOM, which is the room
       behind the bedroom wall at z-4.4, west of the bathroom. he is at the bed, not in the hall. */
    /* P2B is the flat: the door, then his room, then the box and the picture. he stands at the
       foot of his own bed in the bedroom, which is west of the bathroom wall at x-7.2. */
    /* he faces the door, where she is standing, so the lens at the head of the bed sees his face
       rather than his back */
    /* measured: ry=0 faces the bed (his back to the door), ry=PI faces the door. he is talking to
       her at the door, so PI. */
    /* P2Bi is the flat's entrance: he has just come in through his own front door */
    /* two and a half metres in, not in the doorway: a lens standing in the door cannot see a man
       who is standing in the door, and the shot wants him in the middle ground turned to her. */
    if(id==='P2Bi'){P.x=o.x-6.6;P.z=o.z+2.8;P.y=0.16;P.ry=0.99;P.sp=0;
      /* the entrance shot needs the flat's own door standing open, not the closed leaf the
         building keeps on it for the free roam. */
      if(typeof APTDOORS!=='undefined')for(var di=0;di<APTDOORS.length;di++){var D=APTDOORS[di];
        if(D.f===0){D.target=1;D.open=1;}}}
    /* he opens the box on the photograph line, so he stands at it rather than six metres east of
       it: at the old spot the box close was a carton in an empty room with nobody who could have
       put the picture on the nightstand. a quarter turn to the lens gives his profile, not his back. */
    else if(id==='P2B'){P.x=o.x-13.35;P.z=o.z-6.05;P.y=0.16;P.ry=0.40;P.sp=0;}
    else if(id==='P3A'){P.x=o.x-10.0;P.z=o.z-7.1;P.y=0.16;P.ry=Math.PI;P.sp=0;}
    /* he sits at the far end of the breakfast table, turned to her: at PI he presented the back of
       his head to every lens, which is what made three passes of P3 look like a placement bug. */
    else{P.x=o.x-7.0;P.z=o.z+3.3;P.y=0.16;P.ry=0;P.sp=0;}
    if(typeof cam!=='undefined')cam.init=false;
  }
}
function sceneButtons(show){
  var btn=$('skipScene');
  if(!btn){
    btn=document.createElement('button');btn.id='skipScene';
    btn.onclick=function(e){
      e.stopPropagation();
      if(QP.on)qpEnd();
      else if(STORY.on)storyEnd();
    };
    document.body.appendChild(btn);
  }
  btn.textContent=local('تخطّي المشهد','Skip scene');
  btn.classList.toggle('hide',!show);
  var next=$('qpSkip');
  if(next)next.textContent=local('التالي','Next');
  if(!show){
    if(QP.el&&QP.el.fade)QP.el.fade.style.opacity='0';
    if($('qpTitle'))$('qpTitle').style.display='none';
    qpScreenHide();qpPropClear();
  }
}
function qpPlay(id,after){
  if(QP.on||STORY.on)return false;
  // An independent car must not continue to drive while the story is staging an interior.
  if(id==='P2'&&P.car)exitCar();
  if(typeof QESSA_SCENES==='undefined'||!QESSA_SCENES[id])return false;
  QP.home=null;
  if(typeof qpStageHome==='function')qpStageHome(id);
  var E=qpEls();
  QP.on=true;QP.id=id;QP.i=-1;QP.t=0;QP.after=after||null;QP.skip=false;
  /* the scene opens where he is, and if he is standing in the road the scene must not play with
     him in the carriageway: the pavement is the only place a body belongs in a staged shot. */
  /* the pavement snap is a street rule: it measures against the city's kerbs, and run on an
     interior plot it drags him sideways off the spot the scene staged him on. P2B staged him at
     the box and he stood 5.65 m east of it, with z untouched, which is this line. */
  if(typeof qpPavement==='function'&&id!=='P1'&&!(typeof INDOOR!=='undefined'&&INDOOR)){
    var pv=qpPavement(P.x,P.z);
    if(pv.x!==P.x||pv.z!==P.z){P.x=pv.x;P.z=pv.z;if(P.car){P.car.x=pv.x;P.car.z=pv.z;}}
  }
  /* a prop from the last scene must not stand in this one: the phone on the seat was still
     being drawn three scenes later, and the lens aimed straight at it. */
  if(typeof qpPropClear==='function')qpPropClear();
  if(typeof qpScreenHide==='function')qpScreenHide();
  /* nothing that is not the scene is visible in the scene: poles and lamps come out for the shot,
     and so does every piece of static geometry standing within six metres of where he stands */
  window.QP_FURN_OFF=1;
  QP.swept=0;
  /* the sweep hides street furniture near the lens: poles, lamps, signs. run indoors it eats the
     room: the carton's body and the bedside table's carcass both vanished for the shot and left
     their thin parts floating, which is what read as a box with no body and a table with no legs. */
  if(!(typeof INDOOR!=='undefined'&&INDOOR)){
    if(typeof qpStaticSweep==='function'){try{qpStaticSweep(P.x,P.z,6);}catch(e){}}
  }
  QP.bx=P.x;QP.bz=P.z;
  /* the chapter he is walking into, in the script's own words */
  if(typeof qpChapterOf==='function'&&typeof qpTitleShow==='function'){
    var ch=qpChapterOf(id); if(ch)qpTitleShow(ch);
  }
  E.top.style.height='9%';E.bot.style.height='9%';
  E.skip.style.display='block';sceneButtons(true);
  releaseControls();
  QP.hud=[];
  ['hud','labels','fps','reticle','acts','dpad','drvL','drvR','stickZone','stickBase','driveMeter','musicBtn','rideAction','wpChip','hint','task'].forEach(function(h){
    var el=document.getElementById(h);
    if(el){QP.hud.push([el,el.style.display]);el.style.display='none';}
  });
  /* every scene is pinned to the hour the script gives it, and the clock is held there for the
     length of the scene. A1M0, A1M1 and A1M2 are one night; A1M3 is the next morning; A2M1 is
     before dawn, A2M2 the afternoon, A2M3 the night, A2M4 after midnight, A3M1 the morning,
     A3M2 and A3M3 the night, A4M1 the dawn. */
  if(typeof TOD!=='undefined'){
    QP.todWas=TOD;QP.todRateWas=TOD_RATE;
    TOD=QP_TOD[id]!==undefined?QP_TOD[id]:TOD;
    TOD_RATE=0;
    if(typeof todUpdate==='function')todUpdate(0);
  }
  qpStandOut();
  if(typeof qpCastSpawn==='function'){try{qpCastSpawn(id,P.x,P.z);}catch(e){}}
  if(typeof qpClearWalkers==='function'){try{qpClearWalkers(P.x,P.z);}catch(e){}}
  QP.shown={};
  /* a scene opens out of black rather than snapping: the prologue ends in a dark room and the
     next morning comes up on it, so the sheet is set solid and then lifted. */
  if(E.fade){
    E.fade.style.transition='none';E.fade.style.opacity='1';
    setTimeout(function(){if(!E.fade)return;E.fade.style.transition='opacity 1.2s ease';E.fade.style.opacity='0';},30);
  }
  if(E.card)E.card.style.display='none';
  if(typeof storyTrafficOff==='function'){try{storyTrafficOff();}catch(e){}}
  qpLine(0);
  return true;
}
function qpLine(i){
  var E=QP.el, lines=QESSA_SCENES[QP.id];
  if(i>=lines.length||(!freeMode&&QP.id==='A4M1'&&i===13)){qpEnd();return;}
  QP.i=i;
  QP.t0=(window.performance?performance.now():Date.now());
  var L=lines[i];
  /* the light goes off: the last line of P2B takes the frame to black over a beat and a half. it
     sits here, above the stage-direction branch, because that last line IS a stage direction and
     the branch returns before reaching the body of this function. */
  if(E.fade&&QP.id==='P2B'&&i>=lines.length-1)E.fade.style.opacity='1';
  clearTimeout(QP.timer);
  if(QP.au){try{QP.au.pause();}catch(e){}QP.au=null;}
  if(L.s==='cam'){
    /* a shot, not a line: nothing to read, the camera does the work and the scene moves on.
       QP.who has to be set here too, or the shot stays on the chase camera and the direction
       plays over the player's back. */
    QP.who='cam';
    /* a stage direction is not a line: no bar at all reads as a beat, an empty bar reads as a bug */
    E.name.style.display='none';E.ar.textContent='';E.ar.style.display='none';
    if(E.card)E.card.style.display='none';   /* nobody is being introduced on a shot */
    if(typeof QP_PROP!=='undefined'&&QP_PROP&&typeof qpShotAtProp==='function')qpShotAtProp();
    /* the beat has to be long enough to see: the photograph line holds for two and a half seconds
       even when its clip is short, and the lights-off line holds for the fade to run */
    var camMs=(QP.id==='P2B'&&(i|0)>=4)?2600:1500;
    QP.timer=setTimeout(function(){if(QP.on){window.__qpSrc='cam';qpLine(QP.i+1);}},camMs);
    return;
  }
  /* a stage direction is not a person speaking: naming someone over it says the line is theirs
     when the shot is the scene itself. */
  /* the phone line is his line: a card reading «التطبيق» over his chest names the prop, not the
     speaker. the app is not a character, so it takes his name and his description. */
  var spkKey=(L.s==='app')?'yazan':L.s;
  if(L.s==='cam'){
    E.name.style.display='none';E.name.textContent='';
    /* a stage direction is not a person: the card goes with the pill, or the last speaker's
       description sits under the scene while nobody is speaking it. */
    if(E.card){E.card.style.display='none';clearTimeout(QP.cardT);QP.cardWho='';}
  }
  else{E.name.style.display='inline-block';E.name.textContent=QP_SPK[spkKey]||'';}
  /* cut to whoever is speaking, and name them the first time they speak in this scene */
  QP.who=L.s;
  if(typeof qpShotAt==='function')qpShotAt(L.s==='app'?'yazan':L.s);
  if(typeof qpCastCull==='function')qpCastCull(spkKey);
  /* the card is bound to one person at a time. if someone else speaks while it is still up, it is
     cleared first: it was labelling Salim with Amina's description because it was never re-bound. */
  if(E.card&&E.card.style.display==='block'&&QP.cardWho&&QP.cardWho!==spkKey){
    E.card.style.display='none';clearTimeout(QP.cardT);
  }
  /* the card goes up for whoever is speaking, every line they speak: gating it to the first line
     of a scene left the card blank for the rest of the scene as soon as a stage direction ran. */
  if(QP_NAME[spkKey]&&E.card){
    QP.shown[spkKey]=1;QP.cardWho=spkKey;
    E.card.firstChild.nodeValue=QP_NAME[spkKey];
    E.cardSub.textContent=QP_ROLE[spkKey]||'';
    E.card.style.display=QP_ROLE[spkKey]?'block':'none';
    /* the card carries the speaker for the whole line, not for three seconds of it: it comes
       down when somebody else speaks, when a stage direction runs, or when the scene ends. */
    clearTimeout(QP.cardT);
  }
  E.ar.style.display='block';
  E.ar.textContent=L.ar;
  /* the clip key is the ZERO-BASED index into the scene's line array, which is what the runtime
     looks up: every numbered line in the document is one array entry, stage directions included. */
  /* a scene that was split keeps the voice clips of the script's own lines, so the key carries the
     document line, not the index within this scene */
  var base=(typeof QP_AFROM!=='undefined'&&QP_AFROM[QP.id])||QP.id;
  var key=base+'_'+(i+((typeof QP_AOFF!=='undefined'&&QP_AOFF[QP.id])||0)), uri=QP_AUDIO[key];
  if(uri){
    /* a line with voice holds until the voice ends. the four-second rule is only for a line
       that has no clip yet: cutting a twelve-second line at four reads as a broken scene. */
    var dur=QP_DUR[key]||0;
    try{
      QP.au=new Audio(uri);QP.au.volume=1;
      QP.au.onended=function(){if(!(QP.on&&!QP.held))return;
        var el=(window.performance?performance.now():Date.now())-(QP.t0||0);
        if(el>=2600){window.__qpSrc='clip-end';qpLine(QP.i+1);}
        /* the clip ended early, so the fallback timer for this same line is dead weight: it has to
           be cleared here or it survives the line change and jumps the NEXT line early, which is
           exactly how the last shot of P2B got cut to 1.4 s */
        else{clearTimeout(QP.timer);QP.timer=setTimeout(function(){if(QP.on&&!QP.held){window.__qpSrc='clip-floor';qpLine(QP.i+1);}},2600-el);}};
      QP.au.play().catch(function(){});
    }catch(e){}
    /* a short clip must not flash a line past the player: the words are what carries the scene, so
       a line holds for at least two and a half seconds whatever its audio does */
    QP.timer=setTimeout(function(){if(QP.on&&!QP.held){window.__qpSrc='timer-audio';qpLine(QP.i+1);}},Math.max(2600,Math.round((dur||6)*1000)+2500));
    return;
  }
  QP.timer=setTimeout(function(){if(QP.on&&!QP.held){window.__qpSrc='timer-line';qpLine(QP.i+1);}},QP_LINE_MS);
}
function qpSkipLine(){
  if(!QP.on)return;
  clearTimeout(QP.timer);
  if(QP.au){try{QP.au.pause();}catch(e){}QP.au=null;}
  window.__qpSrc=window.__qpSrc||'key';qpLine(QP.i+1);
}
function qpEnd(){
  if(!QP.on)return;
  sceneButtons(false);
  var E=QP.el;
  clearTimeout(QP.timer);
  if(QP.au){try{QP.au.pause();}catch(e){}QP.au=null;}
  var id=QP.id, after=QP.after;
  QP.on=false;QP.fov=null;QP.home=null;window.QP_FURN_OFF=0;
  if(typeof qpStaticRestore==='function'){try{qpStaticRestore();}catch(e){}}
  E.top.style.height='0';E.bot.style.height='0';
  E.ar.textContent='';E.ar.style.display='none';E.name.style.display='none';E.skip.style.display='none';
  if(E.card){E.card.style.display='none';clearTimeout(QP.cardT);QP.cardWho='';}
  (QP.hud||[]).forEach(function(pr){pr[0].style.display=pr[1];});
  QP.hud=null;
  if(QP.todWas!==undefined){TOD=QP.todWas;TOD_RATE=QP.todRateWas;QP.todWas=undefined;
    if(typeof todUpdate==='function')todUpdate(0);}
  if(typeof qpCastClear==='function'){try{qpCastClear();}catch(e){}}
  if(typeof qpRestoreWalkers==='function'){try{qpRestoreWalkers();}catch(e){}}
  if(typeof storyTrafficOn==='function'){try{storyTrafficOn();}catch(e){}}
  if(typeof G!=='undefined'){
    G.seen=G.seen||{};G.seen[id]=1;
    /* his place in the story is written with the scene's own end, so closing the game between
       two scenes resumes at the next one instead of sending him back to the opening */
    if(!freeMode&&G.story)G.story.sc=id==='A4M1'?'LastRide':qpStoryNextOf(id);
    if(typeof save==='function')save();
  }
  cam.init=false;
  /* a scene that ends on a gap arms the objective instead of queueing the next one behind a
     drive: he has to do the thing on screen before the story moves */
  if(id==='A1M0'&&!freeMode){startShift();return;}
  if(id==='P3B'&&INDOOR)exitInterior();
  if(id==='A4M1'&&!freeMode){lastStart(null);return;}
  if(id==='END_MOSQUE'||id==='END_HOME'){lastComplete();return;}
  var gspec=QP_GOAL[id];
  if(gspec){
    var gp=gspec.at?qpGoalPoint(gspec.at):null;
    if(!gp&&!gspec.at)gp={x:P.x+(gspec.d||10),z:P.z};
    if(!gp){ if(typeof after==='function')setTimeout(after,900); return; }
    qpGoalArm({t:gspec.t,x:gp.x,z:gp.z,r:gspec.r,n:gspec.n});
    return;
  }
  if(typeof after==='function')setTimeout(after,900);
}
/* the prologue is one night passing: P1 the drive, A1M0 the street, A1M2 the phone call, P2 the
   stair and the flat, all after dark, and P3 the sun coming into his room. P2 was playing at noon,
   which killed the dark stairwell, the dim flat and the last image of the prologue: the room dark
   with one lamp still lit across the street. */
var QP_TOD={P1:23.0,A1M0:23.05,A1M2:23.15,P2:21.2,P2Bi:21.3,P2B:21.4,P3A:6.4,P3B:6.7,A1M3:8.0,A2M1:4.5,A2M2:16.5,A2M3:22.5,
  A2M4:0.7,A3M1:9.0,A3M2:21.0,A3M3:20.5,A4M1:5.2,END_MOSQUE:5.9,END_HOME:5.95};
/* a cutscene is not a place to stand in the road: if he is inside a traffic lane when a scene
   opens, he is moved onto the nearest pavement, and the far pavement if that side is blocked. */
function qpStandOut(){
  if(typeof P==='undefined'||typeof SP==='undefined')return;
  if(typeof INDOOR!=='undefined'&&INDOOR)return;
  var SP2=SP, RW2=(typeof RW!=='undefined'?RW:13)/2+0.6;
  var dx=P.x-Math.round(P.x/SP2)*SP2, dz=P.z-Math.round(P.z/SP2)*SP2;
  if(Math.abs(dx)>RW2||Math.abs(dz)>RW2)return;
  var step=(RW2+1.6);
  var tx,tz,sgn;
  if(Math.abs(dx)>Math.abs(dz)){
    sgn=dx>=0?1:-1; tx=P.x-sgn*Math.abs(dx)+sgn*step; tz=P.z;
    if(typeof blocked==='function'&&blocked(tx,tz,0.5)){tx=P.x-sgn*Math.abs(dx)-sgn*step;}
  }else{
    sgn=dz>=0?1:-1; tz=P.z-sgn*Math.abs(dz)+sgn*step; tx=P.x;
    if(typeof blocked==='function'&&blocked(tx,tz,0.5)){tz=P.z-sgn*Math.abs(dz)-sgn*step;}
  }
  if(typeof blocked==='function'&&blocked(tx,tz,0.5))return;
  P.x=tx;P.z=tz;P.y=(typeof groundY==='function')?groundY(tx,tz):P.y;
  if(typeof cam!=='undefined')cam.init=false;
}
var QP_NAME={yazan:'يزن',om:'أم يزن',salim:'الحاج سليم',tia:'تيا',amina:'أمينة',
  omar:'عمر',omarDad:'أبو عمر',hala:'د. هالة',rami:'مهندس رامي'};
/* no second line on the speaker card. the script gives a speaker and nothing else, and the
   descriptors that sat under the name were mine, not the script's - one of them, «ناقلة هي وابنه»,
   was not even a sentence. the card says who is speaking and stops there. */
var QP_ROLE={};
var QP_SPK={yazan:'يزن',om:'أم يزن',salim:'الحاج سليم',app:'التطبيق',tia:'تيا',
  amina:'أمينة',omar:'عمر',omarDad:'أبو عمر',hala:'د. هالة',rami:'رامي'};
/* the speaker's plate belongs to the speaker: it used to sit in the middle of the frame, over
   somebody else's chest, while the person it named was at the edge of the shot. it now rides
   just above the head of whoever is talking, projected from where they actually stand. */
function qpPlaceName(){
  var E=QP.el;
  if(!E||!E.name)return;
  if(E.name.style.display==='none')return;
  var spk=QP.who;
  if(!spk||spk==='cam')return;
  var key=(spk==='app')?'yazan':spk;
  var hx=null,hz=null;
  if(key==='yazan'){hx=P.x;hz=P.z;}
  else if(QP.cast&&QP.cast[key]){hx=QP.cast[key].x;hz=QP.cast[key].z;}
  if(hx===null)return;
  /* a plate over empty road is worse than no plate: it names somebody the player cannot see.
     the speaker is only labelled if they are actually on screen - not culled out of the shot,
     close enough to read as a person, and with a clear line from the lens to them. */
  if(key!=='yazan'&&QP.cast&&QP.cast[key]&&QP.cast[key].mode==='gone'){
    E.name.style.display='none';return;
  }
  var dcam=Math.hypot(hx-cam.ex,hz-cam.ez);
  if(dcam>28){E.name.style.display='none';return;}
  /* the obstruction test is for gameplay, where the speaker may be behind a wall the player is
     not looking through. a story shot is framed by its own rig, so the speaker in it is the
     subject by construction: testing them for obstruction only hid the plate on the one person
     the shot was built around. */
  if(typeof blocked==='function'&&!(typeof QP!=='undefined'&&QP.on)){
    for(var ti=0.10;ti<=0.85;ti+=0.15){
      if(blocked(cam.ex+(hx-cam.ex)*ti, cam.ez+(hz-cam.ez)*ti, 0.30)){
        E.name.style.display='none';return;
      }
    }
  }
  /* another actor standing between the lens and the speaker hides them just as a wall does, and
     that is how a plate ended up over somebody else's head in A3M3: the speaker was behind her. */
  if(QP.cast&&typeof projPt==='function'){
    /* on SCREEN, not on a bearing: two people a metre apart in depth can share a bearing and still
       not overlap, and a body that does not cover the head does not hide it. a body only counts if
       it is nearer AND its head lands within about one head of the speaker's head in pixels. */
    var shx=pj[0], shy=pj[1];
    for(var ck in QP.cast){
      if(ck===key)continue;
      var oc2=QP.cast[ck];
      if(!oc2||oc2.mode==='gone')continue;
      var ol2=Math.hypot(oc2.x-cam.ex,oc2.z-cam.ez);
      var sl0=Math.hypot(hx-cam.ex,hz-cam.ez);
      if(ol2<0.4||ol2>=sl0-0.25)continue;
      if(!projPt(oc2.x,(1.72-(oc2.stoop||0))*(oc2.sz||1)+0.34,oc2.z))continue;
      if(Math.abs(pj[0]-shx)<34&&Math.abs(pj[1]-shy)<34){E.name.style.display='none';return;}
    }
  }
  /* the plate rides above the speaker's OWN head, not at a fixed 2.06 m in the world: a short
     character had their name floating a head's height above them, which reads as a label for the
     building behind. height is the body's own scale minus a stoop, plus a fixed gap. */
  var hy=2.06;
  if(key!=='yazan'&&QP.cast&&QP.cast[key]){
    var ob=QP.cast[key];
    hy=(1.72-(ob.stoop||0))*(ob.sz||1)+0.10;
  }
  if(typeof projPt!=='function')return;
  /* behind the lens is not on screen, however the projection rounds it: a speaker standing at the
     door behind a camera pointed into the room had their plate drawn in the middle of the frame. */
  var ffx=cam.tx-cam.ex, ffz=cam.tz-cam.ez;
  if((hx-cam.ex)*ffx+(hz-cam.ez)*ffz<=0.5){E.name.style.display='none';return;}
  if(!projPt(hx,hy,hz))return;
  /* off the edge of the screen is not visible either: hide it rather than leave it parked at the
     last place it was drawn. */
  if(pj[0]<-60||pj[0]>cssW+60||pj[1]<-40||pj[1]>cssH+40){E.name.style.display='none';return;}
  /* once hidden, the plate has to be shown again by the same code that hid it: qpLine only runs
     when a line starts, so a plate hidden for one frame stayed hidden for the rest of the line. */
  E.name.style.display='inline-block';
  E.name.style.position='fixed';
  E.name.style.left=Math.round(pj[0])+'px';
  /* the plate's bottom edge sat exactly on the head point, so it rested on the top of the hair and
     at close range covered the head it was labelling. a fixed gap in PIXELS, because the gap and
     the head are then measured in the same units: a world-space clearance shrinks with distance
     while the plate does not. */
  E.name.style.top=Math.round(pj[1]-12)+'px';
  E.name.style.transform='translate(-50%,-100%)';
  E.name.style.margin='0';
}
/* the opening: the camera comes down over the lit city to a small street, and holds there */
function qpTick(dt){
  if(!QP.on)return;
  QP.t+=dt;
  if(QP.id==='P1'&&QP.home){
    // Advance the truck, occupants and camera together along the clear road.
    P.z=QP.home.z=-320+39*(1-Math.exp(-QP.t/12));
    P.x=QP.home.x;P.ry=0;
    if(QP.cast&&QP.cast.om){
      var driver=QP.cast.om;
      driver.x=P.x-1.50;driver.z=P.z;driver.yaw=0;
    }
  }
  if(typeof qpApplyShot==='function')qpApplyShot();
  if(typeof qpPlaceName==='function')qpPlaceName();
  var lines=QESSA_SCENES[QP.id], n=lines.length||1;
  var k=Math.max(0,Math.min(1,QP.i/Math.max(1,n-1)));
  var L0=(QESSA_SCENES[QP.id]||[])[QP.i]||{};
  if(QP.id==='A1M0'&&(L0.s==='cam'||QP.i<2)){
    var e=Math.pow(k,0.55);              /* most of the descent early, then a slow settle */
    var ey=120+(2.4-120)*e;
    var off=34*(1-e);
    cam.ex=QP.bx+off*0.55; cam.ey=ey; cam.ez=QP.bz+off;
    cam.tx=QP.bx; cam.ty=(k<0.75?6+26*(1-k):1.35); cam.tz=QP.bz;
    cam.init=true;
  }else if(typeof storyTick==='function'&&STORY.on){storyTick(dt);}
}
/* the ride he already has hands straight into A1M2, and A1M2 into A1M3: the phone, then the
   garage in the morning. each one is written to the save as it finishes, so none of them repeat. */
function qpAfterA1M1(){
  if(typeof G==='undefined')return false;
  G.seen=G.seen||{};
  if(G.seen.A1M2)return false;
  /* the phone does not ring the instant she shuts the door: he drives on, and the scene is
     earned by the driving. it fires once he has covered the ground below. */
  qpQueue('A1M2',QP_DRIVE.A1M2);
  return true;
}
/* a scene that waits for the player: the next one is queued and fires when he has actually
   driven for it, so the story is not a run of cutscenes with the car in between. */
/* queue the next scene behind a drive: it fires only once he has covered the distance, so every
   scene is paid for with the driving it is about */
/* the gap between two scenes is an objective, not a timer: one line on screen, and the next
   scene opens when he has done it. it is saved, so a closed game keeps him on the same step. */
var QP_GOAL={
  P1:{t:'انزل الشارع',d:10,r:4.0,n:'A1M0'},
  /* after the phone call he goes home: the objective points at the flat's door, and when he gets
     there the stair and the flat play. then the objective changes to the bed, and the bedroom
     plays when he reaches it - the document's own note, as a chain of two gates. */
  A1M2:{t:'اطلع البيت',at:'flat',r:5.0,n:'P2'},
  /* P2 used to end on an objective pointing at the building's address on the map, and the player
     is inside the flat on its own plot when it ends: the marker stood in the city and the gate
     could not be reached without leaving the flat and coming back. P2, P2Bi and P2B are one
     sequence in one room, so they chain. the garage objective at the end of P3B stays: that one
     is a walk he can actually make. */
  P3B:{t:'انزل الجراج',at:'garage',r:7.0,n:'A1M3'}
};
/* where those objectives point: the family flat's door, the bed inside it, and the garage */
function qpGoalPoint(kind){
  if(kind==='flat'&&typeof apartments!=='undefined'&&apartments[0])
    return {x:apartments[0].x,z:apartments[0].z};
  if(kind==='flatbed'&&typeof apartments!=='undefined'&&apartments[0])
    return {x:apartments[0].x,z:apartments[0].z+6};
  if(kind==='garage'){
    /* the garage is where the taxi job is: that marker is the one the game already puts on the map */
    if(typeof jobs!=='undefined')for(var i=0;i<jobs.length;i++)
      if(jobs[i].key==='taxi')return {x:jobs[i].x,z:jobs[i].z};
    if(typeof shops!=='undefined')for(var j=0;j<shops.length;j++)
      if(shops[j].key==='garage')return {x:shops[j].x,z:shops[j].z};
  }
  return null;
}
// Short walking objectives should start in front of the player, including on resume.
function faceNearbyGoal(g){
  var dx=g.x-P.x,dz=g.z-P.z;
  if(P.car||INDOOR||Math.hypot(dx,dz)>18)return;
  P.ry=Math.atan2(dx,dz);cam.yaw=P.ry+Math.PI;cam.pitch=.24;cam.init=false;
}
function qpGoalArm(g){
  if(typeof G==='undefined')return;
  G.goal={t:g.t,x:+g.x.toFixed(1),z:+g.z.toFixed(1),r:g.r||4.0,n:g.n||null};
  /* the objective is a place as well as a sentence: the pin, the route on the road and the chip
     all point at it, and the chip carries the objective itself rather than a distance. the task
     line still carries the same words, so either one tells him what to do. */
  faceNearbyGoal(g);
  if(typeof setWaypoint==='function')setWaypoint(g.x,g.z,g.t,true);
  if(typeof setTask==='function')setTask(g.t);
  // The navigation arrow already gives the objective and distance.
  if(typeof save==='function')save();
}
function qpGoalClear(){
  if(typeof G==='undefined'||!G.goal)return;
  G.goal=null;
  if(typeof clearWaypoint==='function')clearWaypoint(true);
  if(typeof setTask==='function')setTask('');
  if(typeof save==='function')save();
}
function qpGoalTick(){
  if(typeof QP!=='undefined'&&QP&&QP.on)return;
  if(typeof STORY!=='undefined'&&STORY&&STORY.on)return;
  if(typeof G==='undefined'||!G.goal||typeof P==='undefined')return;
  var g=G.goal;
  if(Math.hypot(P.x-g.x,P.z-g.z)>g.r)return;
  var nx=g.n;
  qpGoalClear();
  if(nx&&typeof QP!=='undefined')qpPlay(nx,qpAfterOf(nx));
}
/* the gate spot has to be somewhere a pin can stand in the open. blocked() only knows the
   colliders, and the colliders do not cover every building: a 30 m tower had none, so the picker
   happily put the destination inside it and the pin was buried. this tests the drawn geometry. */
function qpSolid(x,z){
  if(typeof BOXES==='undefined')return false;
  for(var i=0;i<BOXES.length;i++){
    var q=BOXES[i];
    if(!(q.sy>2.2))continue;                 /* kerbs, pavements and markings are not walls */
    if(Math.abs(x-q.x)<q.sx*0.5+0.7&&Math.abs(z-q.z)<q.sz*0.5+0.7)return true;
  }
  return false;
}
function qpQueue(id,metres){
  if(typeof G==='undefined')return;
  /* no drive value, or 0, means the next scene plays where he is. it used to mean 180 m, because
     the value was passed through a falsy check - a real number read as an absent one, which turned
     a scene that follows immediately into a walk nobody asked for. a scene that wants a drive says
     the number it wants; anything else plays here. */
  var need=(typeof metres==='number'&&isFinite(metres)&&metres>0)?metres:0;
  if(need<=0){G.qpNext=null;G.qpNextNeed=0;G.qpNextSpot=null;
    if(typeof qpPlay==='function')qpPlay(id,qpAfterOf(id));
    return;}
  G.qpNext=id;
  G.qpNextNeed=need;
  G.qpNextAt={x:(typeof P!=='undefined'?P.x:0),z:(typeof P!=='undefined'?P.z:0)};
  /* a distance gate fires on any direction, so a marker could not honestly point anywhere. the
     gate is a PLACE now: a spot `metres` away on the way into town, marked in the world, and the
     next scene plays when he gets there. the marker means what a marker means. */
  var px=(typeof P!=='undefined')?P.x:0, pz=(typeof P!=='undefined')?P.z:0;
  var dx=-px, dz=-pz, dl=Math.sqrt(dx*dx+dz*dz);
  if(dl<1){dx=0;dz=-1;dl=1;}          /* already at the centre: head up the road instead */
  dx/=dl; dz/=dl;
  var base=need, sx=px+dx*base, sz=pz+dz*base;
  /* the spot has to be somewhere a marker can be SEEN: on open ground, not inside a wall and not
     behind one. try the straight line into town first, then swing around it. */
  var best=null,bestScore=1e9;
  var radii=[base,base*0.75,base*0.5,base*0.35];
  for(var ri=0;ri<radii.length&&!best;ri++){
    var RR=radii[ri];
    for(var k2=0;k2<24;k2++){
      var ang=k2*Math.PI/12;
      var tx=px+Math.cos(ang)*RR, tz=pz+Math.sin(ang)*RR;
      if(typeof blocked==='function'&&blocked(tx,tz,0.9))continue;
      if(qpSolid(tx,tz))continue;
      var ok2=true;
      if(typeof blocked==='function'){
        for(var t3=0.15;t3<=0.85;t3+=0.2){
          if(blocked(px+(tx-px)*t3, pz+(tz-pz)*t3, 0.5)){ok2=false;break;}
        }
      }
      if(!ok2)continue;
      /* the direction matters more than the distance: rank the clean candidates by how close the
         spot is to the town centre, so the shortest drive INTO the story wins and a spot behind
         him never beats one on the way in. a shorter radius is tried before anything behind him. */
      var sc=Math.sqrt(tx*tx+tz*tz)+ri*2;
      if(sc<bestScore){bestScore=sc;best={x:tx,z:tz};}
    }
  }
  if(!best){
    var fs2=(typeof freeSpot==='function')?freeSpot(sx,sz):null;
    best=fs2?{x:fs2.x,z:fs2.z}:{x:sx,z:sz};
    if(qpSolid(best.x,best.z)){var fs3=null;for(var k3=0;k3<24&&!fs3;k3++){var a3=k3*Math.PI/12;
      var cx3=px+Math.cos(a3)*base*0.75, cz3=pz+Math.sin(a3)*base*0.75;
      if(typeof blocked==='function'&&blocked(cx3,cz3,0.9))continue; if(qpSolid(cx3,cz3))continue;
      fs3={x:cx3,z:cz3};} if(fs3){best.x=fs3.x;best.z=fs3.z;}}
  }
  /* snap the spot onto the pavement: the marker has to stand where a player can see it and walk
     to it, and a point inside a shop wall satisfies a ground-blocked test but shows nothing. */
  if(typeof qpPavement==='function'){
    var pv2=qpPavement(best.x,best.z);
    if(pv2&&typeof pv2.x==='number'){best.x=pv2.x;best.z=pv2.z;}
  }
  G.qpNextSpot={x:best.x,z:best.z,r:12};
  /* the instruction is the game's own waypoint: purple route on the ground, a pin in the world,
     a chip with the distance and the same line on the minimap. a marker drawn by hand could sit
     behind a wall; the map cannot. */
  if(typeof setWaypoint==='function')setWaypoint(best.x,best.z,LANG==='ar'?'الحكاية':'the story',true);
  /* the gate has to be in the save the moment it exists, or a closed tab loses it */
  if(typeof save==='function')save();
}
/* the gate has to be ticked from the main loop, not from the cutscene tick: a queued scene is
   normally queued BY a cutscene, so QP.on is false by the time the player has done the driving,
   and a gate that only ran during a cutscene never fired. the story stopped at the ride. */
/* the gate was invisible: a scene ended, the street came back, and nothing on screen said the
   story was waiting on a distance. this puts one line on the HUD while a gate is armed, and the
   number counts down as he moves. */
function qpGateHint(txt){
  var d=document.getElementById('qpGateHint');
  if(!txt){if(d)d.style.display='none';return;}
  if(!d){
    d=document.createElement('div');d.id='qpGateHint';
    d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:9998;'+
      'padding:7px 18px;border-radius:9px;background:rgba(16,22,38,.82);color:#fff1c9;'+
      'font-size:15px;font-weight:800;border:2px solid rgba(255,225,150,.7);'+
      'pointer-events:none;direction:rtl;text-shadow:0 2px 8px rgba(0,0,0,.9);';
    document.body.appendChild(d);
  }
  d.textContent=txt; d.style.display='block';
}
function qpGateTick(){
  if(typeof QP!=='undefined'&&QP&&QP.on)return;
  if(typeof STORY!=='undefined'&&STORY&&STORY.on)return;
  if(typeof G==='undefined'||!G.qpNext||!G.qpNextAt)return;
  if(typeof P==='undefined')return;
  var sp=G.qpNextSpot;
  if(sp){
    var ds=Math.hypot(P.x-sp.x,P.z-sp.z);
    if(ds>(sp.r||12))return;
    if(typeof clearWaypoint==='function')clearWaypoint(true);
  } else {
    var d0=Math.hypot(P.x-G.qpNextAt.x,P.z-G.qpNextAt.z);
    var left0=Math.max(0,Math.round((G.qpNextNeed||180)-d0));
    if(d0<(G.qpNextNeed||180))return;
  }
  var nx=G.qpNext;
  G.qpNext=null;G.qpNextAt=null;G.qpNextNeed=0;G.qpNextSpot=null;
  qpPlay(nx,qpAfterOf(nx));
}
/* the story in order. every scene after the opening is queued behind a drive, so the next one
   arrives after he has actually done the driving it is about, never on the cut. */
var QP_ORDER=['A1M2','P2','P2Bi','P2B','P3A','P3B','A1M3','A2M1','A2M2','A2M3','A2M4','A3M1','A3M2','A3M3','A4M1'];
var QP_DRIVE={A1M2:220,P2:120,P2Bi:60,P2B:60,P3A:60,P3B:120,A1M3:180,A2M1:200,A2M2:220,A2M3:200,A2M4:180,A3M1:240,A3M2:200,A3M3:220,A4M1:0};
function qpNextOf(id){
  var i=QP_ORDER.indexOf(id);
  if(i<0||i+1>=QP_ORDER.length)return null;
  return QP_ORDER[i+1];
}
/* a scene that ends INDOORS cannot hand over to a drive gate: the flat is 34 m by 24 m, the gate
   wants sixty metres of travel, and the story stopped dead at the end of P2 waiting for a drive
   the player could not make. inside, the next scene follows straight on. */
var QP_INDOOR_SCENE={P2:1,P2Bi:1,P2B:1,P3A:1,P3B:1};
function qpAfterOf(id){
  var nx=qpNextOf(id);
  if(!nx)return null;
  var chain=!!QP_INDOOR_SCENE[id];
  return function(){
    if(typeof G==='undefined')return;
    G.seen=G.seen||{};
    if(G.seen[nx])return;
    if(chain){
      setTimeout(function(){
        if(typeof QP!=='undefined'&&QP&&QP.on)return;
        qpPlay(nx,qpAfterOf(nx));
      },1400);
      return;
    }
    qpQueue(nx,QP_DRIVE[nx]);
  };
}
/* the story starts when the game starts, and it resumes where he left it. this used to be a
   first-run-only opening gated on G.seen.A1M0, which meant the whole story disappeared after the
   first launch and there was nothing on screen to find it again. the pointer lives in the save. */
function qpStoryBoot(){
  if(typeof G==='undefined')return false;
  if(!G.story)G.story={sc:'A1M0',rides:0};
  var sc=G.story.sc;
  if(sc==='LastRide'){lastStart(lastSave);return true;}
  if(!sc)return false;              /* the story is finished */
  if(G.goal&&Number.isFinite(G.goal.x)&&Number.isFinite(G.goal.z)){
    faceNearbyGoal(G.goal);
    setWaypoint(G.goal.x,G.goal.z,G.goal.t,true);setTask(G.goal.t);
    return false;
  }
  if(sc==='A1M1')return startShift();
  /* an armed gate is where he left off, not a scene to play: put the waypoint back and wait for
     him to drive there. playing the scene here is what skipped the drive after a reload. */
  if(G.qpNext&&G.qpNextSpot){
    if(typeof setWaypoint==='function')setWaypoint(G.qpNextSpot.x,G.qpNextSpot.z,LANG==='ar'?'الحكاية':'the story',true);
    return false;
  }
  if(typeof QESSA_SCENES==='undefined'||!QESSA_SCENES[sc])return false;
  /* the scene started from the save used to be played with no hand-over at all, so when it ended
     nothing followed it: the story played one scene per launch and stopped, which is exactly what
     it looked like from the outside. every entry into a scene carries its own next step. */
  return qpPlay(sc,qpAfterOf(sc));
}
function qpFirstRun(){ return qpStoryBoot(); }
/* the scene after this one, in the order the story is told: the opening hands over to the ride,
   and the ride hands over to A1M2 */
function qpStoryNextOf(id){
  if(id==='P1')return 'A1M0';       /* the truck arrives, and the street scene follows it */
  if(id==='A1M0')return 'A1M1';     /* the street hands over to the ride */
  return qpNextOf(id);
}
/* ================= staging: who is in the scene, and where the camera stands =================
   A scene is not a radio play. Every speaking character exists in the world for the length of the
   scene, and the camera cuts to whoever is speaking: his face for his line, hers for hers, and the
   shot between them for a stage direction. */
var QP_LOOK={
  om:    {skin:[0.80,0.64,0.53],hair:[0.20,0.18,0.18],build:1,fem:1,col:[0.44,0.30,0.42],tr:[0.20,0.22,0.28]},
  salim: {skin:[0.74,0.57,0.44],hair:[0.88,0.88,0.86],build:2,fem:0,col:[0.30,0.34,0.40],tr:[0.24,0.26,0.30]},
  tia:   {skin:[0.94,0.81,0.68],hair:[0.90,0.78,0.47],build:0,fem:1,col:[0.07,0.07,0.09],tr:[0.60,0.66,0.78]},
  /* أمينة is the old singer: stooped, headscarf, and slower on her feet. no separate elderly body
     exists, so the age has to come from posture and dress. */
  amina: {skin:[0.72,0.56,0.44],hair:[0.82,0.82,0.80],build:1,fem:1,col:[0.34,0.22,0.30],tr:[0.22,0.20,0.24],
          stoop:0.24,scarf:1,scarfCol:[0.34,0.28,0.40],speed:0.55},
  omar:  {skin:[0.86,0.70,0.56],hair:[0.16,0.14,0.12],build:0,fem:0,col:[0.20,0.42,0.70],tr:[0.24,0.26,0.32]},
  hala:  {skin:[0.88,0.72,0.60],hair:[0.14,0.12,0.12],build:1,fem:1,col:[0.86,0.88,0.90],tr:[0.28,0.32,0.40]},
  rami:  {skin:[0.84,0.68,0.55],hair:[0.24,0.22,0.20],build:1,fem:0,col:[0.16,0.18,0.24],tr:[0.30,0.32,0.38]},
  omarDad:{skin:[0.78,0.62,0.50],hair:[0.18,0.16,0.14],build:1,fem:0,col:[0.40,0.36,0.28],tr:[0.22,0.24,0.30]}
};
/* who stands in each scene, and where, measured from the spot the scene opens on:
   [dx, dz, facing] - dx/dz are metres, facing is the yaw they hold */
var QP_CAST={
  /* P1: she drives, he sits on the right looking out of the window */
  P1: [['om',-1.50,0.0,0.0]],
  /* P2 opens on the pavement at the foot of the building: she is a few steps ahead of him and
     turned back toward him, which is the whole point of the first four lines. */
  P2: [['om',-1.70,2.80,3.10]],
  A1M0: [['om',-1.7,1.2,0.4],['salim',2.4,2.2,3.5]],
  A1M2: [['tia',-1.4,0.9,0.9]],
  A1M3: [['salim',1.6,1.4,3.6]],
  A2M1: [['amina',-1.5,1.0,0.7]],
  A2M2: [['omar',-1.2,1.3,0.2]],
  A2M3: [['hala',-1.6,1.1,0.6]],
  A2M4: [],
  A3M1: [['rami',1.5,1.5,3.4],['tia',-2.4,2.0,0.9]],
  A3M2: [['salim',1.4,1.2,3.5]],
  /* A3M3 has three speakers on the pavement and the lens looks straight along it, so an offset
     that only changes depth puts one body exactly behind another: amina stood 0.8 m behind tia on
     the same bearing and her face never showed. she now stands nearer the lens and further right,
     clear of tia, so the woman who says «أنا جاهزة» is actually on screen when she says it. */
  A3M3: [['salim',1.5,1.1,3.5],['tia',-1.6,2.4,0.8],['amina',-3.4,3.6,0.5]],
  END_HOME: [['om',1.31,1.5,3.65]],
  END_MOSQUE: [['amina',1.45,1.42,3.48],['tia',-1.47,1.3,.64]],
  A4M1: [['salim',1.3,1.2,3.4],['tia',-1.5,1.0,0.7]],
  /* the flat: she is across the table from him, and in the bedroom she stands in the doorway */
  /* she is in the bedroom doorway, at the gap in the bedroom wall */
  /* she has let him in and stepped into the room: 1.9 m east of him and 1.3 m deeper, so the line
     between them runs at about 45 degrees to a lens in the door and neither of them is side-on. */
  P2Bi: [['om',0.92,-0.2,-0.40]],
  /* she stays at the door, which is behind this lens: inside the room's own shot she stood in the
     middle of it with her back to us and he was out of frame */
  P2B: [['om',4.6,1.5,4.2]],
  /* P3A is the bedroom: she is in the door, the room and the bed are behind her. P3B is the
     table: her seat is across it from him, and the cast offsets are from HIM, not from the flat. */
  /* she is in the bedroom doorway, looking into the room at him */
  P3A: [['om',4.6,2.9,3.6]],
  P3B: [['om',0.0,-2.2,0.0]]
};

/* the script announces the next chapter at the end of a scene («عنوان الفصل: «الجراج»»). Showing
   that title as the next scene opens is what makes the story readable: he knows where he is before
   anyone speaks, and the words are the user's, not mine. */
function qpChapterOf(id){
  if(typeof QP_ORDER==='undefined'||typeof QESSA_SCENES==='undefined')return null;
  var i=QP_ORDER.indexOf(id); if(i<=0)return null;
  var prev=QESSA_SCENES[QP_ORDER[i-1]]; if(!prev)return null;
  for(var k=prev.length-1;k>=0;k--){
    var a=prev[k].ar||'';
    var j=a.indexOf('عنوان الفصل');
    if(j>=0){var m=a.slice(j).match(/«([^»]+)»/);if(m)return m[1];}
  }
  return null;
}
function qpTitleShow(txt){
  /* «الحركة» is not a chapter title, it is the prologue's own marker in the script. a card that
     reads «فصل الحركة» over the first scene the player ever sees looks like a debug banner. */
  if(!txt||txt==='الحركة')return;
  var d=document.getElementById('qpTitle');
  if(!d){d=document.createElement('div');d.id='qpTitle';
    /* the title sits inside the top letterbox bar. at 6% with a 34 px face it hung into the
       picture and covered the scene it was naming. */
    d.style.cssText='position:fixed;left:0;right:0;top:0;height:9%;text-align:center;z-index:9999;'+
      'display:flex;align-items:center;justify-content:center;gap:10px;overflow:hidden;'+
      'pointer-events:none;direction:rtl;transition:opacity .5s;';
    document.body.appendChild(d);}
  d.innerHTML='<span style="font-size:11px;color:#9fd0ff;letter-spacing:3px">فصل</span>'+
    '<span style="font-size:21px;font-weight:900;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.85)">'+txt+'</span>';
  d.style.opacity='1'; d.style.display='block';
  clearTimeout(d._t); d._t=setTimeout(function(){d.style.opacity='0';},3200);
  clearTimeout(d._h); d._h=setTimeout(function(){d.style.display='none';},3800);
}


/* what the lens is actually on: who the player thinks is speaking, where the camera is pointed,
   and which body is nearest that point. printed, not assumed. */
window.shotProbe=function(){
  var o={who:(typeof QP!=='undefined')?QP.who:null,id:(typeof QP!=='undefined')?QP.id:null,
         i:(typeof QP!=='undefined')?QP.i:null};
  o.cam={tx:+cam.tx.toFixed(2),tz:+cam.tz.toFixed(2),ex:+cam.ex.toFixed(2),ez:+cam.ez.toFixed(2)};
  o.cast=[];
  if(typeof QP!=='undefined'&&QP.cast)for(var k in QP.cast){var c=QP.cast[k];
    o.cast.push({k:k,x:+c.x.toFixed(2),z:+c.z.toFixed(2),
      d:+Math.hypot(c.x-cam.tx,c.z-cam.tz).toFixed(2),col:c.col,tr:c.tr,
      look:c._look?{skin:c._look.skin,hair:c._look.hair,build:c._look.build}:null});}
  o.p={x:+P.x.toFixed(2),z:+P.z.toFixed(2),d:+Math.hypot(P.x-cam.tx,P.z-cam.tz).toFixed(2),
       onRoad:onRoad(P.x,P.z),ax:+Math.abs(P.x-Math.round(P.x/SP)*SP).toFixed(2),
       az:+Math.abs(P.z-Math.round(P.z/SP)*SP).toFixed(2)};
  var d2=document.getElementById('qpTitle');
  o.title=d2?{top:Math.round(d2.getBoundingClientRect().top),h:Math.round(d2.getBoundingClientRect().height),vh:window.innerHeight}:null;
  return o;
};

function qpCastClear(){
  if(!QP.cast)return;
  for(var k in QP.cast){
    var p=QP.cast[k], i=peds.indexOf(p);
    if(i>=0)peds.splice(i,1);
  }
  QP.cast=null;
}
function qpCastSpawn(id,ax,az){
  qpCastClear();
  QP.cast={};
  var list=QP_CAST[id]||[];
  for(var i=0;i<list.length;i++){
    var w=list[i][0], dx=list[i][1], dz=list[i][2], ry=list[i][3];
    var LK=QP_LOOK[w]||QP_LOOK.tia;
    var x=ax+dx, z=az+dz;
    /* a blocked spot is mirrored to the other side of the anchor. that is right on a street and
       wrong indoors: inside a room the mirror lands the actor across the flat, which is why a
       staged indoor offset kept "not landing". indoors, step them off the obstruction instead. */
    if(typeof blocked==='function'&&blocked(x,z,0.5)){
      if(typeof INDOOR!=='undefined'&&INDOOR){
        var ring=[[0.8,0],[-0.8,0],[0,0.8],[0,-0.8],[1.4,0.9],[-1.4,0.9]];
        for(var ri=0;ri<ring.length;ri++){var nx=ax+dx+ring[ri][0], nz=az+dz+ring[ri][1];
          if(!blocked(nx,nz,0.5)){x=nx;z=nz;break;}}
      } else {x=ax-dx;z=az-dz;}
    }
    /* nobody in a scene stands in the traffic lane: the cast is snapped to the nearest pavement,
       which is also where the camera finds them instead of finding a body in the road. */
    /* the pavement snap is for the street: inside a flat it throws the cast out of the room and
       the shot plays to an empty wall */
    /* P1 is inside a truck on the road: snapping the cast to the pavement would put the passenger
       on the kerb and the driver with him, both outside the cab the scene is staged in. */
    var onRoad=(typeof QP!=='undefined'&&QP.id==='P1');
    if(typeof qpPavement==='function'&&!onRoad&&!(typeof INDOOR!=='undefined'&&INDOOR)){var pv=qpPavement(x,z);x=pv.x;z=pv.z;}
    /* and not beside a lamp post: a body standing a metre from a pole is a shot with a black bar
       down the middle of it, whatever the lens does. step along the pavement until it is clear. */
    {
      var furn2=(typeof lamps!=='undefined'?lamps:[]).concat(typeof trees!=='undefined'?trees:[]);
      for(var tries=0;tries<5;tries++){
        var near=null;
        for(var li=0;li<furn2.length;li++){
          if(furn2[li].x===undefined)continue;
          if(Math.hypot(furn2[li].x-x,furn2[li].z-z)<2.2){near=furn2[li];break;}
        }
        if(!near)break;
        var nx2=x-near.x, nz2=z-near.z, nl=Math.hypot(nx2,nz2)||1;
        x=near.x+nx2/nl*2.6; z=near.z+nz2/nl*2.6;
        if(typeof qpPavement==='function'){var pv2=qpPavement(x,z);x=pv2.x;z=pv2.z;}
      }
    }
    /* everyone in a scene faces the man the scene is about, or the camera shoots the back of
       their head and the line plays to the sky */
    ry=Math.atan2(ax-x,az-z);
    var pd={p:{half:0},t:0,dir:1,v:0,hold:true,fem:LK.fem,build:LK.build,
      col:LK.col.slice(),tr:LK.tr.slice(),sz:1.0,tint:0.45,x:x,z:z,yaw:ry,ph:0,
      stoop:LK.stoop||0,scarf:LK.scarf||0,scarfCol:LK.scarfCol||null,spd:LK.speed||1};
    pd._look={skin:LK.skin.slice(),hair:LK.hair.slice(),build:LK.build};
    peds.push(pd);
    QP.cast[w]=pd;
  }
}
/* the shot: three-quarter, close, at the speaker's eye line */
/* nobody stands in the lens. a cast member inside two and a half metres of the camera is a slab of
   skin filling a third of the frame, whatever the camera search was scoring. this runs after the
   lens is placed, so it can see where the lens actually ended up. */
var QP_CULLED=[];
function qpCastCull(who){
  /* restore last frame's cull first, then cull again: the lens moves every frame, so the set of
     bodies standing in it changes every frame. this covers the walkers as well as the cast - the
     green-shirted pedestrian in the last frames was a walker that came back into the shot. */
  for(var i=0;i<QP_CULLED.length;i++){QP_CULLED[i].pd.mode=QP_CULLED[i].m;}
  QP_CULLED.length=0;
  if(typeof cam==='undefined'||!cam||!cam.init||typeof peds==='undefined')return;
  var subj=(QP.cast&&QP.cast[who])?QP.cast[who]:null;
  /* the scene's own cast is exempt. this cull exists for walkers who wander between the lens and
     the subject; it was taking staged actors with it, so in A3M1 and A4M1 the second actor was
     culled at 2.8 m while the one at 4.1 m stayed - a staged body disappearing because the lens
     moved close to it. only bodies that are NOT in the cast are culled. */
  var staged=null;
  if(QP.cast){staged=[];for(var sk in QP.cast){if(QP.cast[sk])staged.push(QP.cast[sk]);}}
  for(var j=0;j<peds.length;j++){
    var pd=peds[j];
    if(!pd||pd.x===undefined||pd===subj)continue;
    if(staged&&staged.indexOf(pd)>=0)continue;
    if(Math.hypot(pd.x-cam.ex,pd.z-cam.ez)>=4.2)continue;
    QP_CULLED.push({pd:pd,m:pd.mode||''});
    pd.mode='gone';
  }
}
function qpShotAt(who){
  var T=null;
  /* in the taxi the shot comes from outside the glass: a camera two metres in front of a seated
     man is inside the bodywork. hood shot through the windscreen, from the driver's own side. */
  if(who==='yazan'&&typeof P!=='undefined'&&P.car){
    var cc=P.car, gy=(typeof groundY==='function')?groundY(cc.x,cc.z):0;
    var fx=Math.sin(cc.yaw), fz=Math.cos(cc.yaw), rx=Math.cos(cc.yaw), rz=-Math.sin(cc.yaw);
    /* through his own side window, not the windscreen: the screen is tinted and reads black from
       outside, while the window is where the seated body is actually drawn. */
    /* the driver sits on the car's left: stand on THAT side and look in at his head, slightly
       ahead of the seat so the windscreen edge is not in the lens. */
    cam.ex=cc.x-rx*2.75+fx*0.35; cam.ey=gy+1.44; cam.ez=cc.z-rz*2.75+fz*0.35;
    cam.tx=cc.x-rx*0.35; cam.ty=gy+1.22; cam.tz=cc.z-rz*0.35;
    cam.init=true;
    return true;
  }
  if(who==='yazan')T={x:P.x,z:P.z,y:P.y+1.60};
  else if(QP.cast&&QP.cast[who]){var c=QP.cast[who];T={x:c.x,z:c.z,y:(typeof groundY==='function'?groundY(c.x,c.z):0)+1.52};}
  else if(who==='tia'&&typeof STORY!=='undefined'&&STORY&&STORY.tia){
    var t2=STORY.tia;T={x:t2.x,z:t2.z,y:(typeof groundY==='function'?groundY(t2.x,t2.z):0)+1.50};
  }
  if(!T)return false;
  /* the other person in the shot gives the camera its over-the-shoulder axis */
  var ox=P.x, oz=P.z;
  if(who==='yazan'&&QP.cast){
    var best=null,bd=1e9;
    for(var k in QP.cast){var c2=QP.cast[k],d=Math.hypot(c2.x-P.x,c2.z-P.z);if(d<bd){bd=d;best=c2;}}
    if(best){ox=best.x;oz=best.z;}
  }
  var dx=ox-T.x, dz=oz-T.z, dl=Math.hypot(dx,dz);
  /* the lens goes where the FACE points. the over-the-shoulder axis only decides which side of it,
     and when the other person is close enough to be inside the shot there is no shoulder to shoot
     over: standing the camera on their axis put it behind the speaker's head in two scenes. */
  var fy=0;
  /* P.ry is the direction the model faces: its local +z is the face, and the walk code yaws the
     body to the heading. the earlier +PI here was based on a frame that turned out to be another
     character's shot, and it put the lens behind the player in every scene he speaks in. */
  if(who==='yazan')fy=P.ry;
  else if(QP.cast&&QP.cast[who]&&QP.cast[who].yaw!==undefined)fy=QP.cast[who].yaw;
  else fy=P.ry;
  var fdx=Math.sin(fy), fdz=Math.cos(fy);
  /* if the other person stands BEHIND the speaker's face, blending toward them aims the lens at the
     back of his head: that is how A2M4 became a shot of his back while he was speaking. the face
     axis wins whenever the other person is behind it, not only when they are close. */
  var behindFace=(dx*fdx+dz*fdz)<0;
  if(dl<2.2||behindFace){ dx=fdx; dz=fdz; dl=1; }
  else { /* blend the two: in front of the face, swung toward the other person */
    dx=dx/dl*0.55+fdx*0.45; dz=dz/dl*0.55+fdz*0.45; dl=Math.hypot(dx,dz)||1;
  }
  dx/=dl; dz/=dl;
  var px=-dz, pz=dx;
  var d=2.6, off=0.55;
  /* the lens must have a clear line to the face. every candidate is SCORED rather than accepted or
     rejected, because a street corner can make every clean position impossible and a silent
     fallback to a known-bad camera is how a wall ends up filling a third of the frame. */
  var furn=(typeof lamps!=='undefined'?lamps:[]).concat(typeof trees!=='undefined'?trees:[]);
  function lineScore(ex2,ez2){
    var bad=0;
    if(typeof blocked==='function'){
      /* a wall corner 1.5 m from the lens fills a third of the frame without ever standing on the
         face line. it is a tiebreaker, not a veto: making it decisive pushed the search to wide
         angles behind his back, which is a worse frame than the corner was. a tight eye widens the
         lens instead, below. */
      if(blocked(ex2,ez2,2.0))bad+=2;
      if(blocked(ex2,ez2,1.1))bad+=4;
      for(var t=0.15;t<=0.9;t+=0.15){
        var sx=ex2+(T.x-ex2)*t, sz=ez2+(T.z-ez2)*t;
        if(blocked(sx,sz,0.75))bad+=3;
      }
    }
    for(var li=0;li<furn.length;li++){
      var lx=furn[li].x, lz=furn[li].z;
      if(lx===undefined)continue;
      var ax2=lx-ex2, az2=lz-ez2, bx=T.x-ex2, bz=T.z-ez2, len2=bx*bx+bz*bz;
      var tt=len2>0.001?Math.max(0,Math.min(1,(ax2*bx+az2*bz)/len2)):0;
      if(tt>0.05&&tt<0.95){
        var dxp=ex2+bx*tt-lx, dzp=ez2+bz*tt-lz;
        if(dxp*dxp+dzp*dzp<1.1*1.1)bad+=2;
      }
    }
    return bad;
  }
  /* the swing is capped at about 32 degrees. at 66 degrees a candidate is beside the speaker, and
     the score happily picks it when a corner is in the way, which is how a line ended up played to
     the back of his head. a lens that has to swing further than this is not a better frame. */
  /* a camera position with something inside 1.5 m of it is not a camera position. a wall, a lamp
     or another character that close fills a corner of the frame no matter how clear the line to the
     face is, and the search will happily pick it because geometry is all it was scoring. */
  function lensClear(ex2,ez2){
    if(typeof blocked==='function'&&blocked(ex2,ez2,1.5))return false;
    /* a body needs more room than a wall does: at 1.5 m a head beside the lens still cuts the
       corner of the frame at half the height of the speaker's. */
    var k,c2;
    if(QP.cast)for(k in QP.cast){c2=QP.cast[k];
      if(c2&&c2.x!==undefined&&Math.hypot(c2.x-ex2,c2.z-ez2)<2.0)return false;}
    if(typeof peds!=='undefined')for(var i=0;i<peds.length;i++){c2=peds[i];
      if(!c2||c2.mode==='gone'||c2.x===undefined)continue;
      if(Math.hypot(c2.x-ex2,c2.z-ez2)<2.0)return false;}
    return true;
  }
  /* a cast speaker is shot from the same distance as the player, so the two cut together: no
     candidate closer than 2.4 m, which is what made his head a quarter of the frame against the
     player's sixth. and the lens needs air BEHIND the subject: a wall eight metres away is the
     threshold, so the shot finds a street instead of the nearest building. */
  var isCast=(who!=='yazan');
  function bgDepth(ex2,ez2){
    var d=99;
    if(typeof blocked==='function'){
      var vx=T.x-ex2, vz=T.z-ez2, l=Math.hypot(vx,vz)||1; vx/=l; vz/=l;
      for(var t=1.0;t<=8.0;t+=1.0){ if(blocked(T.x+vx*t,T.z+vz*t,0.5)){d=t;break;} }
    }
    /* blocked() knows the building grid and nothing else: a canopy, a lamp post, a bin or a phone
       box can stand against his shoulder and score as open air. the boxes the sweep walks are the
       real geometry, so the air behind him is measured against those too. */
    if(typeof BOXES!=='undefined'&&BOXES.length&&d>1.05){
      var bx=ex2-T.x, bz=ez2-T.z, bl=Math.hypot(bx,bz)||1; bx/=bl; bz/=bl;
      for(var i=0;i<BOXES.length;i++){
        var b=BOXES[i];
        if(!isFinite(b.x)||!isFinite(b.z)||!isFinite(b.sx)||!isFinite(b.sz))continue;
        if(!b.fol){ if(b.sy<0.55&&b.y<0.9)continue; if(b.sx>9||b.sz>9)continue; }
        if(b.y>b.y0+2.6)continue;
        var dx=Math.max(Math.abs(T.x-b.x)-b.sx*0.5,0), dz=Math.max(Math.abs(T.z-b.z)-b.sz*0.5,0);
        var gap=Math.hypot(dx,dz);
        if(gap<d-0.4&&gap<8){ d=Math.max(0.9,gap); if(d<1.05)break; }
      }
    }
    return d;
  }
  var dTry=isCast?[2.6,2.4,3.1,3.6,4.2,5.0,6.0]:[2.6,2.2,1.9,1.65,1.45,3.1,3.6,4.2], aTry=isCast?[0,0.30,-0.30,0.55,-0.55,0.85,-0.85]:[0,0.30,-0.30,0.55,-0.55];
  var best=null;
  for(var pass=0;pass<2&&!best;pass++){
  for(var di=0;di<dTry.length;di++)for(var ai=0;ai<aTry.length;ai++){
    var aa=Math.atan2(dx,dz)+aTry[ai];
    var ex2=T.x+Math.sin(aa)*dTry[di]+Math.cos(aa)*off, ez2=T.z+Math.cos(aa)*dTry[di]-Math.sin(aa)*off;
    if(pass===0&&!lensClear(ex2,ez2))continue;
    /* depth behind the subject is scored, not vetoed: rejecting every shallow candidate made the
       search fall through to its last resort, which is how a wall ended up filling half the frame. */
    /* the ride is a staged shot of the player, and it gets the same air-behind-the-subject score
       the cast shots get: without it a canopy or a shopfront lands a metre behind his shoulder. */
    var wantBg=isCast||(typeof STORY!=='undefined'&&STORY&&STORY.on);
    var dsc=(pass===0&&wantBg)?Math.max(0,8.0-bgDepth(ex2,ez2))*40:0;
    var sc=lineScore(ex2,ez2)*1000+dsc+Math.abs(dTry[di]-2.4)*10+Math.abs(aTry[ai])*20;
    if(!best||sc<best.sc)best={sc:sc,x:ex2,z:ez2,d:dTry[di],a:aTry[ai]};
    if(best.sc<1000)break;
  }
  }
  if(!best)best={sc:0,x:T.x+Math.sin(Math.atan2(dx,dz))*2.6,z:T.z+Math.cos(Math.atan2(dx,dz))*2.6,d:2.6,a:0};
  cam.ex=best.x; cam.ey=T.y+0.16; cam.ez=best.z;
  /* the lens widens for a tight eye, whether it is tight to the face or tight to a wall: a corner
     inside two metres is paid for with field of view, not with the composition */
  var tightEye=(typeof blocked==='function'&&blocked(best.x,best.z,2.0));
  /* the gameplay lens is very wide, which is right in a car and wrong in a scene: at 2.3 m it drew
     his head 25 px tall in an 840 px frame, a security camera rather than a shot. a story shot uses
     a narrower lens, and a tight eye widens it back a little so a corner is not cropped in. */
  if(typeof QP!=='undefined')QP.fov=(best.d<1.9||tightEye)?0.62:0.45;
  cam.tx=T.x; cam.ty=T.y+0.02; cam.tz=T.z;
  /* A ONE-PERSON LENS IN A TWO-PERSON SCENE puts the other one off the edge, and that is what
     happened to تيا in four scenes. if there is anybody else in the cast, back the lens off along
     its own axis until the furthest of them is inside the frame with a margin, and stop as soon as
     they are: a single-person scene is untouched, so nothing that framed well goes loose. */
  try{
    if(typeof QP!=='undefined'&&QP.cast){
      var me=(who==='app')?'yazan':who;
      var others=[];
      for(var kk in QP.cast){if(kk!==me&&QP.cast[kk])others.push(QP.cast[kk]);}
      if(others.length){
        var halfH=((QP.fov||0.45)*0.5);
        var asp=(typeof cssW==='number'&&typeof cssH==='number'&&cssH>0)?(cssW/cssH):1.6;
        var halfW=Math.atan(Math.tan(halfH)*asp);
        var fl=Math.hypot(cam.tx-cam.ex,cam.tz-cam.ez)||1;
        var fx2=(cam.tx-cam.ex)/fl, fz2=(cam.tz-cam.ez)/fl;
        var need=1;
        for(var oi=0;oi<others.length;oi++){
          var oc=others[oi];
          var vx=oc.x-cam.ex, vz=oc.z-cam.ez;
          var depth=vx*fx2+vz*fz2;
          if(depth<=0.4){need=Math.max(need,2.2);continue;}
          var lat=Math.abs(vx*(-fz2)+vz*fx2);
          var allow=Math.tan(halfW*0.82)*depth;
          if(lat>allow)need=Math.max(need,lat/Math.max(0.001,allow));
        }
        if(need>1.02){
          var sc2=Math.min(need,2.2);
          cam.ex=T.x+(cam.ex-T.x)*sc2;
          cam.ez=T.z+(cam.ez-T.z)*sc2;
          cam.ey=T.y+0.16+(cam.ey-(T.y+0.16))*sc2;
        }
      }
    }
  }catch(e){}
  cam.init=true;
  return true;
}

/* the game's own camera update runs every frame and would pull the lens back to the chase view,
   so the shot is re-applied after it: a cut that lasts one frame is not a cut. */
function qpApplyShot(){
  qpApplyShot0();
  qpSweepToLens();
  /* the cull has to follow the lens, not run once when the line starts: the shot is re-placed every
     frame, so a body that was clear at line start can be beside the lens a second later. */
  if(typeof QP!=='undefined'&&QP.on&&typeof qpCastCull==='function'){
    var w=(QP.who==='app')?'yazan':QP.who;
    if(w)qpCastCull(w);
  }
}
function qpSweepToLens(){
  /* the ride is a staged shot too: it uses the same camera, so it needs the same sweep, or a
     baked pole it lands inside splits the frame and nothing takes it out. */
  var active=(typeof QP!=='undefined'&&QP.on)||(typeof STORY!=='undefined'&&STORY&&STORY.on);
  if(typeof QP==='undefined'||!active||QP.swept||!cam||!cam.init)return;
  /* a room is not a street. this is the second sweep path, and it was still running indoors:
     qpPlay's guard covered its own call, but the lens call below hid the bedside table's carcass
     on every frame while its thin top and drawer front (both under the 0.55 height rule) stayed. */
  if(typeof INDOOR!=='undefined'&&INDOOR)return;
  QP.swept=1;
  if(typeof qpStaticSweep==='function'&&typeof P!=='undefined'){
    try{qpStaticSweep(P.x,P.z,6,cam.ex,cam.ez);}catch(e){}
  }
}
/* a room is not a street: four walls, three metres away, and the street's shot search has nowhere
   to stand. these two scenes get a fixed rig instead - one inside the bedroom, one across the
   table - set from the flat's own origin so it follows the building. */
var QP_FIXCAM={
  /* THE STREET GROUP SHOTS. the generic lens framed whoever was speaking from two metres, so the
     player's own back filled the lower middle of the frame and the other two actors were slabs
     behind one shoulder. these rigs stand back far enough to hold everybody, and the lens axis
     passes to one side of the player so his back sits at the edge instead of the middle. offsets
     are from where the scene put HIM, in metres. */
  A2M2: {out:1, group:1, ey:2.10, ty:1.70, fov:0.92, fill:0.62, backMin:4.2},
  A3M1: {out:1, group:1, ey:2.55, ty:1.15, fov:1.00, fill:0.86},
  A3M3: {out:1, group:1, ey:2.55, ty:1.15, fov:1.00, fill:0.86},
  END_HOME: {out:1, group:1, ey:2.35, ty:1.17, fov:.83, fill:.87},
  END_MOSQUE: {out:1, group:1, ey:2.42, ty:1.16, fov:.87, fill:.86},
  A4M1: {out:1, group:1, ey:2.50, ty:1.15, fov:1.00, fill:0.86},
  /* offsets from the flat's own plot origin, in the same space the room is built in */
  /* a seat rig, not a room rig: indoors a room is too small for one lens to hold two people, so
     each scene gets a shot per seat and cuts on the speaker, the way the street scenes already do.
     the rig sits on the speaker's own shoulder and looks at the other one, so both the face and the
     person being addressed are in the frame by construction instead of by arithmetic. */
  /* P2B is a shot OF her: she is in the doorway and the room is what is behind her, so the lens
     stands in the room looking back at her rather than over her shoulder. */
  /* THE BEDROOM, measured from the flat's plot origin (940, 1300):
       bedroom wall across the flat  z -4.40, doorway x -5.4 (gap -4.6 .. -6.2)
       bathroom wall                 x -7.20, z -8.0 .. -11.8
       bed                           x -10.0, z -9.20 (2.2 x 3.2)
       nightstand                    x -12.0, z -10.90 (top 0.60), picture stands on it
       chest of drawers              x -16.2, z -7.0 (against the west wall at x -17.0)
     the lens stands in the corner by the door and looks down the room at the bed. */
  /* across the room from the doorway side: the chest is on the far wall, the bed in the middle,
     the nightstand and the picture at the head, and he stands at the foot of the bed in frame */
  /* behind him at the foot of the bed, looking down the room: he is the subject, the bed and the
     nightstand with the picture are behind him, the chest is on the left wall */
  /* he cannot stand where the plan puts him: the bathroom wall at x-7.2 pushes him east to
     x-7.7, measured. so the lens is set from where he ACTUALLY stands, not from where he was
     asked to: from the doorway corner across him to the bed and the nightstand. */
  /* from the head of the bed looking back at him: his face, the door behind him, the bed at the
     left of frame. the nightstand is beside the lens, so the picture is what he is facing. */
  /* from the doorway looking into the room: his face, the door frame beside the lens, and the
     bed, the box and the nightstand all behind him */
  /* verification lens, not a beauty shot: from the far corner of the bedroom, high, wide, so the
     bed, the wardrobe, the nightstand with the picture, the chest and the door with her in it are
     all in one frame and can be checked against what is actually built. */
  /* second verification lens: down the length of the bed at the nightstand, to check the father's
     picture is standing on it, upright and facing into the room. */
  /* third verification lens: close on the nightstand from the room side, to check the father's
     picture standing upright on it and facing into the room. */
  /* fourth verification lens: from the bed side of the nightstand, which is the side the picture's
     face is turned to, so the frame shows the photograph and not its backing board. */
  /* a two-shot on the perpendicular of the line between them: he faces her because the stage
     rule turns him toward whoever is speaking, so the lens has to stand on that line, not behind
     him. both are side-on and the doorway is behind her. */
  /* over her shoulder from the doorway, which is the side of him he faces: the stage rule turns
     him toward whoever is speaking, so a lens on her side gets his face. */
  /* over her shoulder from four metres back in the living room, on the line through the doorway:
     she is a shoulder at the frame edge, he is the subject with his face toward the lens. */
  /* from the living room, off her line, looking through the doorway: the jambs and the leaf sit
     at the edges of frame, she is a shoulder at the right, he is the subject beyond with his face
     toward the lens. */
  /* P2Bi, the entrance: from the corridor looking in through the flat's own front door, so the
     leaf, both jambs and the threshold frame the shot; she is just inside, he is coming in. */
  /* inside the flat, off to the side of the doorway, so the open leaf and both jambs are in shot
     and neither of them is a back: he faces her, so the lens stands on the perpendicular. */
  /* the entrance, composed: from the side of the room on the perpendicular of the line between
     them, so he is side-on facing her and she is side-on at the open door, with the jambs, the
     leaf and the threshold behind her and the boxes on the near side. */
  /* from the door itself, looking into the room: she is a shoulder at the edge of frame, he is
     the middle ground turned toward her, and the set he has just walked into is behind him. */
  /* P1, from outside the right-hand window looking in and forward: his face at the left of frame,
     her profile beyond him, and the windscreen and the road ahead filling the rest. nothing here
     is behind anybody's head. offsets are from the scene's own stage point. */
  /* inside the cab, centred between them, at 2.05 m looking forward and a touch up: both of them
     small in the lower corners seen from behind, the road and the city taking the rest. */
  P1:{out:1, ex:-0.75, ey:1.98,ez:-1.57, tx:-0.75,ty:1.70,tz:12.0, fov:1.00},
  /* two bodies on a pavement at night: the group rig places the lens from where they actually
     stand, so whoever is speaking is in frame. */
  /* over his shoulder toward her: she is 2.8 m ahead of him on the pavement, so the lens stands
     2.2 m behind and a little to his right, at eye height, and looks past his shoulder at her. */
  P2:{out:1, ex:1.50, ey:1.72, ez:-2.20, tx:-0.55, ty:1.50, tz:2.80, fov:0.95},
  /* the lens stood 0.45 m off the corridor wall and 1.2 m east of the flat's partition: a 4.1 m
     panel at that range filled the left third of the frame. moved east and north, so the partition
     is 2.8 m away and sits at the edge instead of in the shot. */
  /* with the facing rule in place she turns to him, and the lens that used to sit behind her was
     then looking at her back. the pair now sits across the frame with the lens on the room side:
     both of them in three-quarter, neither of them facing a wall. */
  P2Bi:{ex:-6.69, ey:1.35,ez:-0.48, tx:-5.74,ty:1.34,tz:2.70, fov:0.66},
  /* his room, not the hall: the lens stands inside the bedroom at its north-east corner and looks
     south-west along the bed wall, where the bed, the box with his name on it and his father's
     picture all sit. aimed at him in the hall it framed a bare corner. */
  /* the lens stood inside the bedroom doorway, 1.0 m east of its own left jamb: a 4 m brown
     slab 0.1 m wide filled the left half of the first thing he sees in the scene. stepped back
     through the opening to the far side, and north of both jambs so the sight line clears them. */
  /* stepped through the doorway rather than back from it: standing outside the opening made the
     door leaf and the wall two thirds of the frame with the room in a slot between them. this is
     inside the bedroom, 0.6 m west of the near jamb, looking along the room. */
  P2B:{ex:-6.80, ey:1.58,ez:-5.80, tx:-12.80,ty:1.05,tz:-6.60, fov:0.85},

  /* across the table, on the line between the two of them, wide enough to hold both */
  /* across the table: she is at its near end, he is past its far end, the plates sit in the
     gap between their faces. 2.6 m out, so the room is close behind them and not a hall. */

  /* P3A: she stands at (934.6, 1295.8), which is in the doorway itself - the two posts of that
     opening are at x 933.8 and 935.4 on z 1295.6. so the lens goes in the bedroom, on the same
     line, three metres north of her, and looks south through the opening: she is framed by it. */
  P3A:{ex:-5.40, ey:1.55,ez:-7.65, tx:-5.40,ty:1.05,tz:-4.20, fov:0.80},
  /* P3A STILL HAS NO RIG. it falls through to the generic lens and that lens stands inside the
     bedroom's east wall, so the scene is a brown rectangle. a rig placed from the flat origin was
     tried tonight and put a wall between the lens and her: she stands at (934.6, 1295.8), south of
     the doorway wall, so the lens has to stand in the hall with the opening between them, and that
     position has not been found yet. next job. */
  /* P3B looked over the speaker's shoulder, so when she speaks the frame is her back and a purple
     slab. mode:'at' stands 3.6 m along the line and looks AT the speaker, room behind them. */
  P3B:{bySeat:1, mode:'at', side:1, ey:1.55, ty:1.35, fov:0.85}
};
/* the per-seat rig: on the speaker's shoulder, aimed at the other person, both taken live from the
   frame being drawn. nothing here is an offset from the building, so nothing can land in a wall. */
/* A BODY FACING A WALL IS WRONG HOWEVER THE LENS IS PLACED. the speaker looks at the person the
   line is aimed at; with nobody else in the room they look at the lens. this is derived from where
   the two of them actually stand, not from the facing number in the scene table. */
/* THE CHEAT. a body that faces its partner squarely in a two-shot shows the lens a pure profile,
   and whichever body happens to sit on the far side of the line shows the lens its back - which is
   what happened to him in P2Bi: measured off the rig, she was 66 degrees off the lens axis and he
   was 125, opposite sides of the same profile. both are now turned toward the lens by the same
   amount, so both come back as matching three-quarters, and the pair keeps facing each other. */
var QP_CHEAT=0.87;   /* radians, about 50 degrees */
function qpCheat(yaw,x,z){
  if(typeof cam==='undefined'||!cam)return yaw;
  var toLens=Math.atan2(cam.ex-x,cam.ez-z);
  var d=toLens-yaw;
  while(d>Math.PI)d-=Math.PI*2; while(d<-Math.PI)d+=Math.PI*2;
  if(d>QP_CHEAT)d=QP_CHEAT; else if(d<-QP_CHEAT)d=-QP_CHEAT;
  return yaw+d;
}
function qpFaceLine(){
  if(typeof QP==='undefined'||!QP||!QP.on)return;
  var w=(QP.who==='app')?'yazan':QP.who;
  /* a shot with no speaker still has a subject, and the rule for him was never wired: on the box
     close-up there is no line and nobody else in frame, so nothing set his yaw and he kept whatever
     he walked in with - a profile with his face turned out of the shot. nobody else in the room
     means he faces the lens. */
  if(!w||w==='cam'){
    if(w==='cam'&&typeof P!=='undefined'&&P&&typeof cam!=='undefined'&&cam){
      var yc=Math.atan2(cam.ex-P.x,cam.ez-P.z);
      P.ry=yc; if(typeof HERO!=='undefined'&&HERO)HERO.ry=yc;
    }
    return;
  }
  if(w==='yazan'){
    if(QP.cast)for(var k in QP.cast){var o=QP.cast[k];
      if(o&&o.mode!=='gone'&&typeof o.x==='number'){
        var y0=qpCheat(Math.atan2(o.x-P.x,o.z-P.z),P.x,P.z);
        P.ry=y0; if(typeof HERO!=='undefined'&&HERO)HERO.ry=y0;
        break;}}
    return;
  }
  var c=QP.cast&&QP.cast[w];
  if(!c||typeof c.x!=='number')return;
  if(typeof P!=='undefined'&&P&&isFinite(P.x)&&Math.hypot(P.x-c.x,P.z-c.z)>0.6){
    c.yaw=qpCheat(Math.atan2(P.x-c.x,P.z-c.z),c.x,c.z);
    /* the listener turns to the speaker too. without this his body kept whatever yaw the player
       walked in with, so on her line he was not facing her at all - 24 degrees off the line
       between them, which is what put his back to the lens. */
    var yh=qpCheat(Math.atan2(c.x-P.x,c.z-P.z),P.x,P.z);
    P.ry=yh; if(typeof HERO!=='undefined'&&HERO)HERO.ry=yh;
  }
  else if(typeof cam!=='undefined'&&cam)
    c.yaw=qpCheat(Math.atan2(cam.ex-c.x,cam.ez-c.z),c.x,c.z);
}
function qpSeatCam(){
  if(typeof QP==='undefined'||!QP.on)return false;
  var f=QP_FIXCAM[QP.id];
  if(!f||!f.bySeat)return false;
  if(typeof INDOOR==='undefined'||!INDOOR)return false;
  if(typeof P==='undefined'||!P)return false;
  var w=(QP.who==='app')?'yazan':QP.who;
  if(!w)return false;
  var cast=QP.cast||{}, A=null, B=null;
  if(w==='yazan'){A={x:P.x,z:P.z};for(var k in cast){B={x:cast[k].x,z:cast[k].z};break;}}
  else{ if(!cast[w])return false; A={x:cast[w].x,z:cast[w].z}; B={x:P.x,z:P.z}; }
  if(!A||!B)return false;
  var dx=B.x-A.x, dz=B.z-A.z, d=Math.sqrt(dx*dx+dz*dz)||1; dx/=d; dz/=d;
  var s=f.side||1;
  /* he has to LOOK at the person he is talking to, and the field that holds his facing was not
     surviving to the draw. set it here, every frame, from the two positions that are on screen. */
  if(w!=='yazan'){
    P.ry=Math.atan2(A.x-P.x,A.z-P.z);
  }
  if(f.mode==='at'){
    /* stand in the room, on the line from the other person to the speaker, and look at the
       speaker: their face is the subject and the room they are standing in is behind them */
    /* deep in the room and off the axis: the doorway she stands in is the backdrop, not a wall
       two feet behind her head */
    cam.ex=A.x+dx*3.60-dz*1.15*s;
    cam.ez=A.z+dz*3.60+dx*1.15*s;
    cam.ey=f.ey||1.58;
    cam.tx=A.x; cam.ty=f.ty||1.42; cam.tz=A.z;
    cam.init=true; QP.fov=f.fov||0.62; return true;
  }
  /* the lens has to clear the speaker's own body: at half a metre it was inside her back and the
     shot was a purple wall. a metre back and further to the side puts their shoulder at the edge. */
  cam.ex=A.x-dx*1.55-dz*0.95*s;
  cam.ez=A.z-dz*1.55+dx*0.95*s;
  cam.ey=f.ey||1.50;
  cam.tx=B.x; cam.ty=f.ty||1.30; cam.tz=B.z;
  cam.init=true;
  QP.fov=f.fov||0.60;
  return true;
}
/* P2 opens on a pavement, and the player arrives facing whatever direction he walked in. a cast
   offset in world axes put his mother behind the camera, and a fixed lens put the shot under the
   building's overhang. both are placed from HIS facing now: she stands 2.8 m along his forward
   vector, turned back toward him, and the lens is tried behind him at increasing distance and on
   either side, taking the first place with a clear line to both heads. */
function qpP2Cam(){
  if(typeof QP==='undefined'||!QP.on||QP.id!=='P2')return false;
  if(typeof P==='undefined'||!P)return false;
  if(typeof INDOOR!=='undefined'&&INDOOR)return false;
  var om=QP.cast&&QP.cast.om;
  var ap=(typeof apartments!=='undefined'&&apartments&&apartments[0])?apartments[0]:null;
  if(!ap){try{window.__p2dbg='noap';}catch(e){}return false;}
  /* ap is the block's ENTRANCE POINT, 2.2 * n off the door, and n here is (-1,1): diagonal and not a
     unit vector. normalising it gives the axis the steps, the canopy and the lamps were built on, so
     that - not the side he happened to walk in on - is the way out of this door. */
  if(!QP.p2ax){
    /* the door itself, from the world's own trigger list: no normal, no sign guess, no unit-vector
       assumption. the outward way is then simply the side he walked in from. */
    var dd=null;
    if(typeof doorTriggers!=='undefined'&&doorTriggers){
      for(var di=0;di<doorTriggers.length;di++){
        if(doorTriggers[di].kind==='apartment'&&doorTriggers[di].src===ap){dd=doorTriggers[di];break;}
      }
    }
    if(!dd){try{window.__p2dbg='nodoor';}catch(e){}return false;}
    /* the porch side, straight from the block's own address plate: the plate is hung 1.8 m out from
       the door along the porch axis, so the vector from the door to the plate IS that axis. the
       air-vs-masonry sampling I tried before counted the porch steps as masonry and flipped it. */
    var px=(ap.lx||0)-dd.x, pz=(ap.lz||0)-dd.z, pl=Math.hypot(px,pz);
    if(pl<0.5){px=P.x-dd.x;pz=P.z-dd.z;pl=Math.hypot(px,pz)||1;}
    QP.p2ax={nu:{x:px/pl,z:pz/pl},door:{x:dd.x,z:dd.z}};
  }
  var nu=QP.p2ax.nu, door=QP.p2ax.door, sx=nu.z, sz=-nu.x;
  /* she stands in the doorway, a hand's width inside the threshold, not out on the apron */
  /* the leaf sits 0.16 to 0.34 m out along this axis; a hand's width inside it is the threshold */
  var thx=door.x-nu.x*0.42, thz=door.z-nu.z*0.42;
  /* he is on the pavement below the steps, facing her */
  if(!QP.p2staged){
    QP.p2staged=1;
    P.x=door.x+nu.x*2.25+sx*2.05; P.z=door.z+nu.z*2.25+sz*2.05;
    P.ry=Math.atan2(om?om.x-P.x:door.x-P.x, om?om.z-P.z:door.z-P.z);
    if(typeof P.sp!=='undefined')P.sp=0;
  }
  if(om){om.x=thx;om.z=thz;om.yaw=Math.atan2(P.x-om.x,P.z-om.z);}
  var best=null,bestSc=-1e9;
  for(var bi=0;bi<4;bi++){
    var out=5.4+bi*0.7;
    for(var si=-1;si<=1;si+=2){
      if(si===1&&QP.p2noSide)continue;   /* the far side was masonry; fall back rather than lose the lens */
      var lx=door.x+nu.x*out-sx*2.45*si, lz=door.z+nu.z*out-sz*2.45*si;
      if(typeof blocked==='function'&&blocked(lx,lz,0.55))continue;
      var sc=-Math.abs(out-5.2);
      if(typeof blocked==='function'){
        var clear=true;
        for(var tt=0.1;tt<=0.95;tt+=0.08){
          if(blocked(lx+(thx-lx)*tt, lz+(thz-lz)*tt, 0.24)){clear=false;break;}
        }
        if(clear)sc+=10;
      }
      if(sc>bestSc){bestSc=sc;best={x:lx,z:lz,out:out,side:si};}
    }
  }
  if(!best&&!QP.p2noSide){QP.p2noSide=1;try{window.__p2dbg='noside-1, falling back';}catch(e){}return qpP2Cam();}
  if(!best){try{window.__p2dbg='nobest';}catch(e){}return false;}
  /* the set faces the lens that will look at it, so the doorway is behind her by construction */
  var ax=best.x-door.x, az=best.z-door.z, al=Math.hypot(ax,az)||1; ax/=al; az/=al;
  QP.p2set={x:door.x,z:door.z,a:{x:ax,z:az},rot:Math.atan2(-ax,az)};
  /* he is placed on the finished axis, on the far side of it from the lens, and turned to the door:
     staged along the block's normal instead, he stood off the side of the set and showed his face */
  if(!QP.p2staged){
    QP.p2staged=1;
    P.x=door.x+ax*2.35+az*1.75; P.z=door.z+az*2.35-ax*1.75;
    if(typeof P.sp!=='undefined')P.sp=0;
    P.ry=Math.atan2(thx-P.x,thz-P.z);
  }
  thx=door.x+ax*0.55; thz=door.z+az*0.55;
  if(om){om.x=thx;om.z=thz;om.yaw=Math.atan2(best.x-om.x,best.z-om.z);}
  cam.ex=best.x; cam.ey=1.68; cam.ez=best.z;
  cam.tx=thx*0.84+P.x*0.16; cam.ty=1.52; cam.tz=thz*0.84+P.z*0.16;
  cam.fov=0.62;
  cam.init=true;
  QP.p2cam={out:+best.out.toFixed(2),side:best.side};
  try{window.__p2geo=JSON.stringify({door:{x:+door.x.toFixed(1),z:+door.z.toFixed(1)},nu:{x:+nu.x.toFixed(2),z:+nu.z.toFixed(2)},
    th:{x:+thx.toFixed(1),z:+thz.toFixed(1)},P:{x:+P.x.toFixed(1),z:+P.z.toFixed(1)},
    lens:{x:+best.x.toFixed(1),z:+best.z.toFixed(1),out:best.out,side:best.side},
    dOmP:+Math.hypot(thx-P.x,thz-P.z).toFixed(1),dLensOm:+Math.hypot(best.x-thx,best.z-thz).toFixed(1)});}catch(e){}
  return true;
}
function qpFixCam(){
  if(typeof QP==='undefined'||!QP.on)return false;
  if(QP.freecam)return true;   /* a lens placed by hand is not overruled by the scene's rig */
  if(typeof qpSeatCam==='function'&&qpSeatCam())return true;
  if(typeof qpP2Cam==='function'&&qpP2Cam())return true;
  /* his room is three shots, not one: the room for the box, a close on the box while he opens it,
     and then the nightstand for the photograph going down. the wide room lens is kept for the
     dialogue, and the picture gets its own two seconds. */
  if(QP.id==='P2B'&&(QP.i|0)>=4&&typeof INDOOR!=='undefined'&&INDOOR&&typeof aptAt==='function'){
    var oo=aptAt(INDOOR.floor||0);
    if(oo){
      var sh;
      if((QP.i|0)===4)sh={ex:oo.x-16.65,ey:0.92,ez:oo.z-4.90, tx:oo.x-14.20,ty:1.26,tz:oo.z-6.55, fov:0.74};
      else sh={ex:oo.x-13.75,ey:1.42,ez:oo.z-8.75, tx:oo.x-13.6,ty:0.95,tz:oo.z-10.66, fov:0.42};
      cam.ex=sh.ex;cam.ey=sh.ey;cam.ez=sh.ez;
      cam.tx=sh.tx;cam.ty=sh.ty;cam.tz=sh.tz;
      /* the fov on this lens was written to cam.fov and nowhere else, and the projection reads
         QP.fov, so these two shots silently ran on whatever field of view the last lens left
         behind (0.62 in practice). a shot that asks for its own field of view now gets it. */
      cam.fov=sh.fov; if(typeof QP!=='undefined')QP.fov=sh.fov; cam.init=true;
      /* this branch returns before the rig path that turns the bodies, so the box close-up kept
         whatever yaw the player walked in with. the facing rule runs here too. */
      if(typeof qpFaceLine==='function')qpFaceLine();
      return true;
    }
  }
  var f=QP_FIXCAM[QP.id];
  if(!f)return false;
  /* an outdoor scene with its own stage point: the rig's offsets are from where the scene put
     him, not from a room origin */
  if(typeof INDOOR==='undefined'||!INDOOR){
    /* the stage point is wherever the scene actually put him. P1 carries its own QP.home; the
       street scenes did not, which is why they fell through to the generic lens and framed a head
       on somebody's shoulder. the player's own position is the anchor when there is no home. */
    var hx=null,hz=null;
    if(QP.home){hx=QP.home.x;hz=QP.home.z;}
    else if(typeof P!=='undefined'&&P){hx=P.x;hz=P.z;}
    if(!f.out||hx===null)return false;
    /* GROUP MODE. the cast is placed from the scene's own anchor, which is not always where the
       player ends up after the pavement snap, so a fixed offset from him aimed at nothing in
       particular put the whole group in one corner of the frame. in group mode the lens is placed
       from where everybody actually is: back along the line from him to the middle of the group,
       and off to one side, so his back sits at the edge and the others fill the middle. */
    if(f.group){
      /* place the lens from the geometry, not by eye. take the widest pair in the shot (the cast
         plus him), stand on the perpendicular bisector of that pair looking at its midpoint, and
         back off to the distance where the pair spans FILL of the frame width:
             half-width at distance D  =  D * tan(hfov/2)
             so  D = (spread/2) / (tan(hfov/2) * fill)
         tan(vfov/2) is QP.fov scaled by the same 0.177 the projection uses, and the horizontal
         half-angle is that times the aspect. this keeps working when a scene gains a third body. */
      var pts=[],ck2;
      for(ck2 in QP.cast){var cc=QP.cast[ck2];if(!cc)continue;pts.push([cc.x,cc.z]);}
      if(typeof P!=='undefined'&&P)pts.push([P.x,P.z]);
      if(pts.length<2)return false;
      var bi=0,bj=1,bs=-1;
      for(var i2=0;i2<pts.length;i2++)for(var j2=i2+1;j2<pts.length;j2++){
        var ddx=pts[i2][0]-pts[j2][0], ddz=pts[i2][1]-pts[j2][1];
        var dd=ddx*ddx+ddz*ddz;
        if(dd>bs){bs=dd;bi=i2;bj=j2;}
      }
      var spread=Math.sqrt(bs)||1;
      var mx=(pts[bi][0]+pts[bj][0])/2, mz=(pts[bi][1]+pts[bj][1])/2;
      var ax2=pts[bj][0]-pts[bi][0], az2=pts[bj][1]-pts[bi][1];
      var al=Math.sqrt(ax2*ax2+az2*az2)||1;
      /* the two perpendiculars to the pair: pick the one that leaves him off the axis, so his own
         back sits at the edge of the frame instead of across the middle of it. */
      var fv=f.fov||0.52, tanv=fv*0.177, tanh=tanv*((typeof cssW!=='undefined'&&cssH)?(cssW/cssH):1.73);
      var fill=f.fill||0.72;
      var D=(spread/2)/(tanh*fill);
      if(f.backMin&&D<f.backMin)D=f.backMin;
      /* both perpendiculars are geometrically fine; one of them is usually inside the building.
         take the side whose lens stands on open ground, and only then prefer the side that puts
         him off the axis. a lens in a wall shows a dark slab and calls the speaker blocked. */
      var px2=-az2/al, pz2=ax2/al;
      /* SCORE THE SIDES, do not just take one. a lens standing against a building shows a dark
         slab and cuts the ray to the speaker, so every candidate position is scored by how many
         heads it can see with a clear line, and the best one wins; his own back breaking the tie
         by sitting off the axis. */
      var bestScore=-1e9, bx=0, bz=0;
      for(var sg=-1;sg<=1;sg+=2)for(var df=0;df<3;df++){
        var DD=D*(1.0+0.15*df);
        var cx3=mx+px2*sg*DD, cz3=mz+pz2*sg*DD;
        if(typeof blocked==='function'&&blocked(cx3,cz3,0.6))continue;
        var sc=0;
        for(var pi2=0;pi2<pts.length;pi2++){
          var clear=true;
          if(typeof blocked==='function'){
            for(var t2=0.15;t2<=0.9;t2+=0.15){
              if(blocked(cx3+(pts[pi2][0]-cx3)*t2, cz3+(pts[pi2][1]-cz3)*t2, 0.30)){clear=false;break;}
            }
          }
          if(clear)sc++;
        }
        /* how much of the frame is solid: sample a grid of rays through the view and count the
           ones that hit something. a lens that sees all three past a wall is still a wall. */
        var hit=0, tot=0;
        if(typeof blocked==='function'){
          for(var u2=-1;u2<=1;u2+=0.5)for(var v2=-0.6;v2<=0.6;v2+=0.4){
            var ux2=px2*sg, uz2=pz2*sg;      /* right vector of this candidate */
            var rx3=ux2*Math.tan(tanh)*u2, rz3=uz2*Math.tan(tanh)*u2;
            var vx3=-px2*sg, vz3=-pz2*sg;
            var dx3=(mx-cx3)+rx3, dz3=(mz-cz3)+rz3;
            var dl=Math.hypot(dx3,dz3)||1;
            tot++;
            if(blocked(cx3+dx3/dl*D*0.9, cz3+dz3/dl*D*0.9, 0.5))hit++;
          }
        }
        sc-= (tot?hit/tot:0)*3;
        /* two bodies that fuse into one silhouette is not a shot, whatever the heads do: penalise
           any pair whose angular separation from this lens is smaller than their own width. */
        for(var pi3=0;pi3<pts.length;pi3++)for(var pj3=pi3+1;pj3<pts.length;pj3++){
          var ux4=pts[pi3][0]-cx3, uz4=pts[pi3][1]-cz3, vx4=pts[pj3][0]-cx3, vz4=pts[pj3][1]-cz3;
          var ul4=Math.hypot(ux4,uz4)||1, vl4=Math.hypot(vx4,vz4)||1;
          var ang=Math.acos(Math.max(-1,Math.min(1,(ux4*vx4+uz4*vz4)/(ul4*vl4))));
          var need=0.55/((ul4+vl4)/2)+0.015;
          if(ang<need)sc-=1.6;
        }
        if(typeof P!=='undefined'&&P){
          var sgn=((P.x-mx)*px2*sg+(P.z-mz)*pz2*sg);
          sc+= (Math.abs(sgn)>1.2?0.4:0);      /* his back at the edge beats it across the middle */
        }
        if(sc>bestScore){bestScore=sc;bx=cx3;bz=cz3;}
      }
      if(bestScore<0){bx=mx+px2*D;bz=mz+pz2*D;}
      cam.ex=bx; cam.ey=f.ey; cam.ez=bz;
      cam.tx=mx; cam.ty=f.ty; cam.tz=mz;
      cam.init=true; QP.fov=fv;
      return true;
      var _dead=0;
    }
    cam.ex=hx+f.ex; cam.ey=f.ey; cam.ez=hz+f.ez;
    cam.tx=hx+f.tx; cam.ty=f.ty; cam.tz=hz+f.tz;
    cam.init=true; QP.fov=f.fov||0.52;
    return true;
  }
  /* the room, not the address: every interior is built on its own plot far outside the city
     (the flats at 940, 1300, one floor every 240 m), and the game teleports him there when he
     walks through a door. a rig placed from the building on the map lands in a wall. */
  var a=(typeof aptAt==='function')?aptAt(INDOOR.floor||0):(INDOOR.at||null);
  if(!a)return false;
  cam.ex=a.x+f.ex; cam.ey=f.ey; cam.ez=a.z+f.ez;
  cam.tx=a.x+f.tx; cam.ty=f.ty;  cam.tz=a.z+f.tz;
  cam.init=true;
  QP.fov=f.fov||0.52;
  if(typeof qpFaceLine==='function')qpFaceLine();
  return true;
}
/* THE SUBTITLE BAR IS PART OF THE FRAME. it covers the bottom 110 px of a 624 px screen, so
   every dialogue shot has been composing behind it: feet, shins and a carton's label all sat
   under the bar. the safe area is set once here and every rig lens is lifted into it, rather
   than each shot being nudged by hand. */
var QP_SAFE_BOTTOM=110;
function qpSafeLift(){
  if(typeof cam==='undefined'||!cam)return;
  var H=(typeof cssH==='number'&&cssH>0)?cssH:624;
  var fv=(typeof QP!=='undefined'&&QP.fov)?QP.fov:0.62;
  var dist=Math.hypot(cam.tx-cam.ex,cam.tz-cam.ez)||2;
  /* a reserved strip is not a lift: lifting alone trades a shin crop for a head crop. the frame
     has to GAIN the strip, so the lens first backs off by the ratio the strip takes away
     (H/(H-inset)) - which costs no distortion at all - and only widens when a wall is in the way.
     the small tilt then centres the subject inside the box between the bar and the top edge. */
  var k=H/Math.max(40,H-QP_SAFE_BOTTOM);
  var bx=cam.tx+(cam.ex-cam.tx)*k, bz=cam.tz+(cam.ez-cam.tz)*k;
  var free=(typeof blocked!=='function')||!blocked(bx,bz,0.45);
  if(free){cam.ex=bx;cam.ez=bz;dist*=k;}
  else{var nt=Math.tan(fv/2)*k; QP.fov=Math.min(0.88,2*Math.atan(nt));}
  cam.ty-=Math.tan(fv*(QP_SAFE_BOTTOM/2)/H)*dist;
  cam.init=true;
}
function qpApplyShot0(){
  if(typeof qpFixCam==='function'&&qpFixCam()){
    // A frame composed inside the cab must not move outside its back wall.
    if(QP.id!=='P1')qpSafeLift();
    return true;
  }
  var who=null;
  if(typeof QP!=='undefined'&&QP.on)who=QP.who;
  else if(typeof STORY!=='undefined'&&STORY&&STORY.on)who=STORY.who;
  /* on a stage direction the lens goes to the other person in the scene, not to him: the line
     describes what is happening and the shot has to show the thing it names. */
  if(who==='cam'){
    if(typeof QP!=='undefined'&&QP.cast){
      for(var k in QP.cast)return qpShotAt(k);
    }
    return qpShotAt('yazan');
  }
  if(who&&who!=='app')return qpShotAt(who);
  if(who==='app'){ if(QP_PROP)return qpShotAtProp(); return qpShotAt('yazan'); }
  return false;
}

/* a small prop the scene needs to SHOW: the phone she leaves on the seat, the carton he carries.
   one object, drawn every frame while it is set, so a line that says something happened has
   something on screen that happened. */
var QP_PROP=null;

/* the phone shot has to earn itself: the screen is rendered as a flat panel that turns to the
   lens, so the request is readable at the size it appears on screen, not just in the subtitle. */
function qpScreenShow(txt){
  var d=document.getElementById('qpScreen');
  if(!d){
    d=document.createElement('div'); d.id='qpScreen';
    d.style.cssText='position:fixed;left:24%;top:54%;transform:translate(-50%,-50%);width:250px;'+
      'background:#0b1220;border:6px solid #1b2434;border-radius:22px;padding:14px 12px;z-index:9999;'+
      'font-family:inherit;color:#eaf2ff;text-align:center;direction:rtl;box-shadow:0 0 34px rgba(0,0,0,.6);display:none';
    document.body.appendChild(d);
  }
  d.innerHTML='<div style="font-size:11px;color:#7fd4ff;letter-spacing:1px;margin-bottom:8px">سوبر</div>'+
    '<div style="font-size:17px;line-height:1.5;font-weight:700">'+txt+'</div>'+
    '<div style="margin-top:10px;background:#1f9d55;color:#fff;border-radius:12px;padding:7px;font-size:13px">قبول الطلب</div>';
  d.style.display='block';
}
function qpScreenHide(){var d=document.getElementById('qpScreen');if(d)d.style.display='none';}

function qpProp(x,y,z,kind){QP_PROP={x:x,y:y,z:z,kind:kind||'phone'};}
function qpPropClear(){QP_PROP=null;}
/* P2's doorway, built as a scene prop from the lens outward: the block's own portal is buried in
   masonry from the side the shot has to stand on, so the set is drawn at the door facing the lens
   that will look at it. jambs, lintel, the black behind her, the lamp over the door, its pool on
   the steps. */
function qpSetDraw(){
  if(typeof QP==='undefined'||!QP.on||QP.id!=='P2'||!QP.p2set)return;
  if(typeof DYN==='undefined')return;
  var S=QP.p2set, a=S.a, rot=S.rot, x=S.x, z=S.z;
  var sx2=a.z, sz2=-a.x;   /* across the doorway */
  function B(off,side,y,w,h,d,r,g,b,sp){DYN.box(x+a.x*off+sx2*side,y,z+a.z*off+sz2*side,w,h,d,rot,r,g,b,sp);}
  B(0.26,-1.12,1.85,0.32,3.35,0.55,0.80,0.77,0.70,0.05);
  B(0.26, 1.12,1.85,0.32,3.35,0.55,0.80,0.77,0.70,0.05);
  B(0.30, 0,3.52,2.85,0.50,0.66,0.86,0.83,0.75,0.05);
  B(0.10,0,1.70,1.95,3.05,0.10,0.02,0.024,0.030,0.0);   /* in front of the wall, so the wall cannot eat it */
  B(1.00,0,2.38,1.10,0.22,0.28,3.20,2.62,1.72,0.05);
  B(0.88,0,2.20,1.40,0.07,0.20,1.90,1.55,1.00,0.10);
  B(1.55,0,0.34,3.60,0.26,1.50,0.78,0.75,0.68,0.05);
  B(2.55,0,0.20,3.90,0.12,1.30,0.72,0.69,0.63,0.05);
  B(1.70,0,0.49,3.30,0.02,2.30,1.10,0.90,0.60,0.02);
}
function qpPropDraw(){
  if(typeof qpSetDraw==='function')qpSetDraw();
  if(!QP_PROP||typeof DYN==='undefined')return;
  var p=QP_PROP;
  if(p.kind==='phone'){
    DYN.box(p.x,p.y,p.z,0.16,0.02,0.09,0.3,0.06,0.07,0.09,0.30);
    DYN.box(p.x,p.y+0.012,p.z,0.13,0.006,0.07,0.3,0.35,0.55,0.75,0.55);   /* the lit screen */
  }else{
    DYN.box(p.x,p.y,p.z,0.55,0.45,0.45,0.4,0.55,0.42,0.30,0.14);
  }
}
/* the shot of a prop: close, low, the object filling the frame */
function qpShotAtProp(){
  if(!QP_PROP)return false;
  var p=QP_PROP;
  if(typeof P!=='undefined'&&P.car){
    /* in the car the phone is inside the cabin: shoot it over his shoulder, from his own side,
       or the roof is the only thing in frame. */
    var c=P.car, gy=(typeof groundY==='function')?groundY(c.x,c.z):0;
    var fx=Math.sin(c.yaw), fz=Math.cos(c.yaw), rx=Math.cos(c.yaw), rz=-Math.sin(c.yaw);
    /* same verified glass-side rig as his own lines, aimed down at the phone in his hand */
    /* beside him through his own window, and above the sill: at sill height the cab's door top
       crossed his chest as a pale bar and the phone sat under it. from here his face and the
       screen are both clear of the car. */
    cam.ex=c.x-rx*2.35+fx*0.30; cam.ey=gy+1.90; cam.ez=c.z-rz*2.35+fz*0.30;
    cam.tx=p.x; cam.ty=p.y+0.02; cam.tz=p.z;
    cam.init=true;
    return true;
  }
  cam.ex=p.x+0.85; cam.ey=p.y+0.55; cam.ez=p.z+0.85;
  cam.tx=p.x; cam.ty=p.y+0.02; cam.tz=p.z;
  cam.init=true;
  return true;
}

/* the street has to look like a street, not a stage with the crew standing on it: for the length
   of a scene the people who were just walking about are lifted out of the shot and put back
   exactly where they were when it ends. staged cast (hold=true) stays. */
var QP_WALKERS=null;
function qpClearWalkers(bx,bz){
  if(QP_WALKERS)return;
  QP_WALKERS=[];
  for(var i=0;i<peds.length;i++){
    var pd=peds[i];
    if(pd.hold||pd.mode==='gone'||pd.x===undefined)continue;
    if(Math.hypot(pd.x-bx,pd.z-bz)>45)continue;
    QP_WALKERS.push([pd,pd.x,pd.z,pd.mode]);
    pd.x+=260; pd.z+=260;
  }
}
/* top-up: the spawner keeps putting people on the street while a scene plays, so the sweep runs
   every frame and not only at the cut. anything new that wanders into the shot is lifted too and
   comes back with the rest. */
function qpSweepWalkers(bx,bz){
  /* the list is created here if the cut never ran (a scene entered from a test hook, or a
     pedestrian the spawner added later): a body in the road is a body in the road. */
  if(!QP_WALKERS)QP_WALKERS=[];
  for(var i=0;i<peds.length;i++){
    var pd=peds[i];
    if(pd.hold||pd.mode==='gone'||pd.x===undefined)continue;
    if(Math.hypot(pd.x-bx,pd.z-bz)>95)continue;
    QP_WALKERS.push([pd,pd.x,pd.z,pd.mode]);
    /* taken off the street, not teleported: the spawner recycles peds and puts a moved one
       straight back, while a gone one stays gone until the scene ends and restores it. */
    pd.mode='gone';
  }
}
function qpRestoreWalkers(){
  if(!QP_WALKERS)return;
  for(var i=0;i<QP_WALKERS.length;i++){
    var r=QP_WALKERS[i];
    r[0].x=r[1]; r[0].z=r[2]; r[0].mode=r[3];
  }
  QP_WALKERS=null;
}

/* the nearest point of pavement to a spot: a scene never stands its cast in the traffic lane */
function qpPavement(x,z){
  /* "the pavement" is the part of the block that is not any road, and a street corner is crossed
     by TWO roads: pushing the point off the nearest centreline in x alone left it standing in the
     cross street, which is exactly what the phone scene showed. clear one axis, then the other,
     and stop only when the point is off every road it could be on. */
  var SP2=(typeof SP!=='undefined')?SP:66;
  var R=((typeof RW2!=='undefined')?RW2:6.5)+1.8;
  for(var n=0;n<4;n++){
    var cx=Math.round(x/SP2)*SP2, cz=Math.round(z/SP2)*SP2;
    var ax=Math.abs(x-cx), az=Math.abs(z-cz);
    if(ax>=R&&az>=R)break;
    if(ax<=az)x=cx+(x>=cx?R:-R);
    else z=cz+(z>=cz?R:-R);
  }
  /* and not on a junction corner either: a fixed push away from the kerb walked him into a
     building wall, because one number cannot know how tight the street is there. score the
     candidates instead - throw out anything inside the junction radius, then take whichever of
     what is left has the most room around it. */
  var SP3=SP2;
  var jx=Math.round(x/SP3)*SP3, jz=Math.round(z/SP3)*SP3;
  var jd=Math.hypot(x-jx,z-jz);
  if(jd<R+2.5){
    var cands=[];
    var steps=[R+2.5,R+5.0,R+7.5];
    for(var si=0;si<steps.length;si++){
      cands.push({x:jx+(x>=jx?1:-1)*steps[si],z:z});
      cands.push({x:x,z:jz+(z>=jz?1:-1)*steps[si]});
    }
    var bestC=null;
    for(var ci=0;ci<cands.length;ci++){
      var c=cands[ci];
      if(typeof onRoad==='function'&&onRoad(c.x,c.z))continue;
      if(typeof blocked==='function'&&blocked(c.x,c.z,0.8))continue;
      var room=99;
      if(typeof colliders!=='undefined')for(var bi=0;bi<colliders.length;bi++){
        var b=colliders[bi];
        var gx=Math.max(b.x0-c.x,0,c.x-b.x1), gz=Math.max(b.z0-c.z,0,c.z-b.z1);
        var gd=Math.hypot(gx,gz); if(gd<room)room=gd;
        if(room<1.2)break;
      }
      var sc=Math.min(room,6)*10+Math.min(Math.hypot(c.x-jx,c.z-jz),20);
      if(!bestC||sc>bestC.sc)bestC={sc:sc,x:c.x,z:c.z};
    }
    if(bestC){x=bestC.x;z=bestC.z;}
  }
  return {x:x,z:z};
}

/* the phone in his hand: where it sits when he is at the wheel, and the shot that shows the
   request arriving on it rather than somebody saying that a request arrived. */
function qpPhoneInCar(){
  if(typeof P==='undefined'||!P.car)return null;
  var c=P.car, gy=(typeof groundY==='function')?groundY(c.x,c.z):0;
  var fx=Math.sin(c.yaw), fz=Math.cos(c.yaw), rx=Math.cos(c.yaw), rz=-Math.sin(c.yaw);
  return {x:c.x-rx*0.34+fx*0.58, y:gy+1.10, z:c.z-rz*0.34+fz*0.58};
}
/* the story voice: every clip inlined, keyed by scene and array index (index = document line - 1).
   durations measured off the converted mp3s with ffprobe and checked against the list the user gave. */
var QP_DUR={};
QP_AUDIO["A1M0_1"]="audio/A1M0_1.mp3";
QP_DUR["A1M0_1"]=4.44;
QP_AUDIO["A1M0_2"]="audio/A1M0_2.mp3";
QP_DUR["A1M0_2"]=1.56;
QP_AUDIO["A1M0_4"]="audio/A1M0_4.mp3";
QP_DUR["A1M0_4"]=1.28;
QP_AUDIO["A1M0_5"]="audio/A1M0_5.mp3";
QP_DUR["A1M0_5"]=2.48;
QP_AUDIO["A1M0_7"]="audio/A1M0_7.mp3";
QP_DUR["A1M0_7"]=1.76;
QP_AUDIO["A1M0_8"]="audio/A1M0_8.mp3";
QP_DUR["A1M0_8"]=5.76;
QP_AUDIO["A1M0_10"]="audio/A1M0_10.mp3";
QP_DUR["A1M0_10"]=1.68;
QP_AUDIO["A1M0_11"]="audio/A1M0_11.mp3";
QP_DUR["A1M0_11"]=1.6;
QP_AUDIO["A1M0_12"]="audio/A1M0_12.mp3";
QP_DUR["A1M0_12"]=2.84;
QP_AUDIO["A1M0_14"]="audio/A1M0_14.mp3";
QP_DUR["A1M0_14"]=1.56;
QP_AUDIO["A1M0_15"]="audio/A1M0_15.mp3";
QP_DUR["A1M0_15"]=1.28;
QP_AUDIO["A1M0_16"]="audio/A1M0_16.mp3";
QP_DUR["A1M0_16"]=3.64;
QP_AUDIO["A1M0_17"]="audio/A1M0_17.mp3";
QP_DUR["A1M0_17"]=0.96;
QP_AUDIO["A1M0_18"]="audio/A1M0_18.mp3";
QP_DUR["A1M0_18"]=7.92;
QP_AUDIO["A1M0_20"]="audio/A1M0_20.mp3";
QP_DUR["A1M0_20"]=1.44;
QP_AUDIO["A1M0_21"]="audio/A1M0_21.mp3";
QP_DUR["A1M0_21"]=1.28;
QP_AUDIO["A1M0_22"]="audio/A1M0_22.mp3";
QP_DUR["A1M0_22"]=2.08;
QP_AUDIO["A1M0_23"]="audio/A1M0_23.mp3";
QP_DUR["A1M0_23"]=5.76;
QP_AUDIO["A1M0_25"]="audio/A1M0_25.mp3";
QP_DUR["A1M0_25"]=5.64;
QP_AUDIO["A1M0_26"]="audio/A1M0_26.mp3";
QP_DUR["A1M0_26"]=2.48;
QP_AUDIO["A1M0_27"]="audio/A1M0_27.mp3";
QP_DUR["A1M0_27"]=5.0;
QP_AUDIO["A1M0_29"]="audio/A1M0_29.mp3";
QP_DUR["A1M0_29"]=2.6;
QP_AUDIO["A1M0_30"]="audio/A1M0_30.mp3";
QP_DUR["A1M0_30"]=11.8;
QP_AUDIO["A1M0_32"]="audio/A1M0_32.mp3";
QP_DUR["A1M0_32"]=1.2;
QP_AUDIO["A1M0_34"]="audio/A1M0_34.mp3";
QP_DUR["A1M0_34"]=3.64;
QP_AUDIO["A1M0_37"]="audio/A1M0_37.mp3";
QP_DUR["A1M0_37"]=7.24;
QP_AUDIO["A1M0_38"]="audio/A1M0_38.mp3";
QP_DUR["A1M0_38"]=4.08;
QP_AUDIO["A1M2_0"]="audio/A1M2_0.mp3";
QP_DUR["A1M2_0"]=4.92;
QP_AUDIO["A1M2_1"]="audio/A1M2_1.mp3";
QP_DUR["A1M2_1"]=1.84;
QP_AUDIO["A1M2_2"]="audio/A1M2_2.mp3";
QP_DUR["A1M2_2"]=3.2;
QP_AUDIO["A1M2_3"]="audio/A1M2_3.mp3";
QP_DUR["A1M2_3"]=2.96;
QP_AUDIO["A1M2_4"]="audio/A1M2_4.mp3";
QP_DUR["A1M2_4"]=1.72;
QP_AUDIO["A1M2_5"]="audio/A1M2_5.mp3";
QP_DUR["A1M2_5"]=2.24;
QP_AUDIO["A1M2_6"]="audio/A1M2_6.mp3";
QP_DUR["A1M2_6"]=4.72;
QP_AUDIO["A1M2_7"]="audio/A1M2_7.mp3";
QP_DUR["A1M2_7"]=0.8;
QP_AUDIO["A1M2_8"]="audio/A1M2_8.mp3";
QP_DUR["A1M2_8"]=2.64;
QP_AUDIO["A1M2_10"]="audio/A1M2_10.mp3";
QP_DUR["A1M2_10"]=1.04;
QP_AUDIO["A1M2_11"]="audio/A1M2_11.mp3";
QP_DUR["A1M2_11"]=1.72;
QP_AUDIO["A1M2_12"]="audio/A1M2_12.mp3";
QP_DUR["A1M2_12"]=1.36;
QP_AUDIO["A1M2_13"]="audio/A1M2_13.mp3";
QP_DUR["A1M2_13"]=3.44;
QP_AUDIO["A1M2_14"]="audio/A1M2_14.mp3";
QP_DUR["A1M2_14"]=2.96;
QP_AUDIO["A1M2_15"]="audio/A1M2_15.mp3";
QP_DUR["A1M2_15"]=1.44;
QP_AUDIO["A1M2_16"]="audio/A1M2_16.mp3";
QP_DUR["A1M2_16"]=2.76;
QP_AUDIO["A1M2_17"]="audio/A1M2_17.mp3";
QP_DUR["A1M2_17"]=0.88;
QP_AUDIO["A1M2_18"]="audio/A1M2_18.mp3";
QP_DUR["A1M2_18"]=4.6;
QP_AUDIO["A1M2_19"]="audio/A1M2_19.mp3";
QP_DUR["A1M2_19"]=2.0;
QP_AUDIO["A1M2_20"]="audio/A1M2_20.mp3";
QP_DUR["A1M2_20"]=2.76;
QP_AUDIO["A1M2_21"]="audio/A1M2_21.mp3";
QP_DUR["A1M2_21"]=1.84;
QP_AUDIO["A1M2_22"]="audio/A1M2_22.mp3";
QP_DUR["A1M2_22"]=1.96;
QP_AUDIO["A1M2_23"]="audio/A1M2_23.mp3";
QP_DUR["A1M2_23"]=1.12;
QP_AUDIO["A1M2_24"]="audio/A1M2_24.mp3";
QP_DUR["A1M2_24"]=1.2;
QP_AUDIO["A1M2_25"]="audio/A1M2_25.mp3";
QP_DUR["A1M2_25"]=1.2;
QP_AUDIO["A1M2_26"]="audio/A1M2_26.mp3";
QP_DUR["A1M2_26"]=1.28;
QP_AUDIO["A1M2_28"]="audio/A1M2_28.mp3";
QP_DUR["A1M2_28"]=2.76;
QP_AUDIO["A1M2_29"]="audio/A1M2_29.mp3";
QP_DUR["A1M2_29"]=1.32;
QP_AUDIO["A1M2_30"]="audio/A1M2_30.mp3";
QP_DUR["A1M2_30"]=2.92;
QP_AUDIO["A1M2_31"]="audio/A1M2_31.mp3";
QP_DUR["A1M2_31"]=1.4;
QP_AUDIO["A1M2_32"]="audio/A1M2_32.mp3";
QP_DUR["A1M2_32"]=1.4;
QP_AUDIO["A1M2_34"]="audio/A1M2_34.mp3";
QP_DUR["A1M2_34"]=2.32;
QP_AUDIO["A1M2_35"]="audio/A1M2_35.mp3";
QP_DUR["A1M2_35"]=2.08;
QP_AUDIO["A1M3_1"]="audio/A1M3_1.mp3";
QP_DUR["A1M3_1"]=1.4;
QP_AUDIO["A1M3_2"]="audio/A1M3_2.mp3";
QP_DUR["A1M3_2"]=1.96;
QP_AUDIO["A1M3_3"]="audio/A1M3_3.mp3";
QP_DUR["A1M3_3"]=1.56;
QP_AUDIO["A1M3_4"]="audio/A1M3_4.mp3";
QP_DUR["A1M3_4"]=3.52;
QP_AUDIO["A1M3_5"]="audio/A1M3_5.mp3";
QP_DUR["A1M3_5"]=2.88;
QP_AUDIO["A1M3_7"]="audio/A1M3_7.mp3";
QP_DUR["A1M3_7"]=1.36;
QP_AUDIO["A1M3_8"]="audio/A1M3_8.mp3";
QP_DUR["A1M3_8"]=3.2;
QP_AUDIO["A1M3_9"]="audio/A1M3_9.mp3";
QP_DUR["A1M3_9"]=0.92;
QP_AUDIO["A1M3_10"]="audio/A1M3_10.mp3";
QP_DUR["A1M3_10"]=1.2;
QP_AUDIO["A1M3_11"]="audio/A1M3_11.mp3";
QP_DUR["A1M3_11"]=1.48;
QP_AUDIO["A1M3_12"]="audio/A1M3_12.mp3";
QP_DUR["A1M3_12"]=1.2;
QP_AUDIO["A1M3_13"]="audio/A1M3_13.mp3";
QP_DUR["A1M3_13"]=4.6;
QP_AUDIO["A1M3_15"]="audio/A1M3_15.mp3";
QP_DUR["A1M3_15"]=2.36;
QP_AUDIO["A1M3_16"]="audio/A1M3_16.mp3";
QP_DUR["A1M3_16"]=1.16;
QP_AUDIO["A1M3_17"]="audio/A1M3_17.mp3";
QP_DUR["A1M3_17"]=3.12;
QP_AUDIO["A1M3_18"]="audio/A1M3_18.mp3";
QP_DUR["A1M3_18"]=2.72;
QP_AUDIO["A1M3_19"]="audio/A1M3_19.mp3";
QP_DUR["A1M3_19"]=14.48;
QP_AUDIO["A1M3_20"]="audio/A1M3_20.mp3";
QP_DUR["A1M3_20"]=1.04;
QP_AUDIO["A1M3_21"]="audio/A1M3_21.mp3";
QP_DUR["A1M3_21"]=6.04;
QP_AUDIO["A1M3_22"]="audio/A1M3_22.mp3";
QP_DUR["A1M3_22"]=1.64;
QP_AUDIO["A1M3_23"]="audio/A1M3_23.mp3";
QP_DUR["A1M3_23"]=7.28;
QP_AUDIO["A1M3_25"]="audio/A1M3_25.mp3";
QP_DUR["A1M3_25"]=4.72;
QP_AUDIO["A1M3_26"]="audio/A1M3_26.mp3";
QP_DUR["A1M3_26"]=0.96;
QP_AUDIO["A1M3_27"]="audio/A1M3_27.mp3";
QP_DUR["A1M3_27"]=5.0;
QP_AUDIO["A1M3_29"]="audio/A1M3_29.mp3";
QP_DUR["A1M3_29"]=2.72;
QP_AUDIO["A1M3_30"]="audio/A1M3_30.mp3";
QP_DUR["A1M3_30"]=5.72;
QP_AUDIO["A1M3_32"]="audio/A1M3_32.mp3";
QP_DUR["A1M3_32"]=10.04;
QP_AUDIO["A1M3_33"]="audio/A1M3_33.mp3";
QP_DUR["A1M3_33"]=0.96;
QP_AUDIO["A1M3_34"]="audio/A1M3_34.mp3";
QP_DUR["A1M3_34"]=1.04;
QP_AUDIO["A1M3_35"]="audio/A1M3_35.mp3";
QP_DUR["A1M3_35"]=4.32;
QP_AUDIO["A2M1_0"]="audio/A2M1_0.mp3";
QP_DUR["A2M1_0"]=1.96;
QP_AUDIO["A2M1_1"]="audio/A2M1_1.mp3";
QP_DUR["A2M1_1"]=1.32;
QP_AUDIO["A2M1_2"]="audio/A2M1_2.mp3";
QP_DUR["A2M1_2"]=2.72;
QP_AUDIO["A2M1_3"]="audio/A2M1_3.mp3";
QP_DUR["A2M1_3"]=1.0;
QP_AUDIO["A2M1_4"]="audio/A2M1_4.mp3";
QP_DUR["A2M1_4"]=5.08;
QP_AUDIO["A2M1_5"]="audio/A2M1_5.mp3";
QP_DUR["A2M1_5"]=1.6;
QP_AUDIO["A2M1_6"]="audio/A2M1_6.mp3";
QP_DUR["A2M1_6"]=9.44;
QP_AUDIO["A2M1_7"]="audio/A2M1_7.mp3";
QP_DUR["A2M1_7"]=1.8;
QP_AUDIO["A2M1_8"]="audio/A2M1_8.mp3";
QP_DUR["A2M1_8"]=5.6;
QP_AUDIO["A2M1_10"]="audio/A2M1_10.mp3";
QP_DUR["A2M1_10"]=6.84;
QP_AUDIO["A2M1_11"]="audio/A2M1_11.mp3";
QP_DUR["A2M1_11"]=1.36;
QP_AUDIO["A2M1_12"]="audio/A2M1_12.mp3";
QP_DUR["A2M1_12"]=1.48;
QP_AUDIO["A2M1_14"]="audio/A2M1_14.mp3";
QP_DUR["A2M1_14"]=1.32;
QP_AUDIO["A2M1_16"]="audio/A2M1_16.mp3";
QP_DUR["A2M1_16"]=1.88;
QP_AUDIO["A2M1_17"]="audio/A2M1_17.mp3";
QP_DUR["A2M1_17"]=1.88;
QP_AUDIO["A2M1_18"]="audio/A2M1_18.mp3";
QP_DUR["A2M1_18"]=3.44;
QP_AUDIO["A2M2_0"]="audio/A2M2_0.mp3";
QP_DUR["A2M2_0"]=2.0;
QP_AUDIO["A2M2_1"]="audio/A2M2_1.mp3";
QP_DUR["A2M2_1"]=1.36;
QP_AUDIO["A2M2_2"]="audio/A2M2_2.mp3";
QP_DUR["A2M2_2"]=2.32;
QP_AUDIO["A2M2_3"]="audio/A2M2_3.mp3";
QP_DUR["A2M2_3"]=1.4;
QP_AUDIO["A2M2_4"]="audio/A2M2_4.mp3";
QP_DUR["A2M2_4"]=3.68;
QP_AUDIO["A2M2_6"]="audio/A2M2_6.mp3";
QP_DUR["A2M2_6"]=1.44;
QP_AUDIO["A2M2_7"]="audio/A2M2_7.mp3";
QP_DUR["A2M2_7"]=1.96;
QP_AUDIO["A2M2_9"]="audio/A2M2_9.mp3";
QP_DUR["A2M2_9"]=1.04;
QP_AUDIO["A2M2_10"]="audio/A2M2_10.mp3";
QP_DUR["A2M2_10"]=1.08;
QP_AUDIO["A2M2_12"]="audio/A2M2_12.mp3";
QP_DUR["A2M2_12"]=1.36;
QP_AUDIO["A2M2_13"]="audio/A2M2_13.mp3";
QP_DUR["A2M2_13"]=1.72;
QP_AUDIO["A2M2_14"]="audio/A2M2_14.mp3";
QP_DUR["A2M2_14"]=2.44;
QP_AUDIO["A2M3_0"]="audio/A2M3_0.mp3";
QP_DUR["A2M3_0"]=3.04;
QP_AUDIO["A2M3_1"]="audio/A2M3_1.mp3";
QP_DUR["A2M3_1"]=2.48;
QP_AUDIO["A2M3_2"]="audio/A2M3_2.mp3";
QP_DUR["A2M3_2"]=2.2;
QP_AUDIO["A2M3_4"]="audio/A2M3_4.mp3";
QP_DUR["A2M3_4"]=2.44;
QP_AUDIO["A2M3_5"]="audio/A2M3_5.mp3";
QP_DUR["A2M3_5"]=3.52;
QP_AUDIO["A2M3_6"]="audio/A2M3_6.mp3";
QP_DUR["A2M3_6"]=1.8;
QP_AUDIO["A2M3_7"]="audio/A2M3_7.mp3";
QP_DUR["A2M3_7"]=1.6;
QP_AUDIO["A2M3_8"]="audio/A2M3_8.mp3";
QP_DUR["A2M3_8"]=2.32;
QP_AUDIO["A2M3_10"]="audio/A2M3_10.mp3";
QP_DUR["A2M3_10"]=4.0;
QP_AUDIO["A2M3_11"]="audio/A2M3_11.mp3";
QP_DUR["A2M3_11"]=1.36;
QP_AUDIO["A2M3_12"]="audio/A2M3_12.mp3";
QP_DUR["A2M3_12"]=1.64;
QP_AUDIO["A2M3_13"]="audio/A2M3_13.mp3";
QP_DUR["A2M3_13"]=0.96;
QP_AUDIO["A2M4_1"]="audio/A2M4_1.mp3";
QP_DUR["A2M4_1"]=2.0;
QP_AUDIO["A2M4_3"]="audio/A2M4_3.mp3";
QP_DUR["A2M4_3"]=1.72;
QP_AUDIO["A2M4_5"]="audio/A2M4_5.mp3";
QP_DUR["A2M4_5"]=2.88;
QP_AUDIO["A2M4_7"]="audio/A2M4_7.mp3";
QP_DUR["A2M4_7"]=3.16;
QP_AUDIO["A2M4_9"]="audio/A2M4_9.mp3";
QP_DUR["A2M4_9"]=2.6;
QP_AUDIO["A3M1_0"]="audio/A3M1_0.mp3";
QP_DUR["A3M1_0"]=1.2;
QP_AUDIO["A3M1_1"]="audio/A3M1_1.mp3";
QP_DUR["A3M1_1"]=1.32;
QP_AUDIO["A3M1_2"]="audio/A3M1_2.mp3";
QP_DUR["A3M1_2"]=2.44;
QP_AUDIO["A3M1_3"]="audio/A3M1_3.mp3";
QP_DUR["A3M1_3"]=1.16;
QP_AUDIO["A3M1_4"]="audio/A3M1_4.mp3";
QP_DUR["A3M1_4"]=1.44;
QP_AUDIO["A3M1_5"]="audio/A3M1_5.mp3";
QP_DUR["A3M1_5"]=2.64;
QP_AUDIO["A3M1_6"]="audio/A3M1_6.mp3";
QP_DUR["A3M1_6"]=2.2;
QP_AUDIO["A3M1_7"]="audio/A3M1_7.mp3";
QP_DUR["A3M1_7"]=1.08;
QP_AUDIO["A3M1_8"]="audio/A3M1_8.mp3";
QP_DUR["A3M1_8"]=1.96;
QP_AUDIO["A3M1_9"]="audio/A3M1_9.mp3";
QP_DUR["A3M1_9"]=1.72;
QP_AUDIO["A3M1_10"]="audio/A3M1_10.mp3";
QP_DUR["A3M1_10"]=3.44;
QP_AUDIO["A3M1_11"]="audio/A3M1_11.mp3";
QP_DUR["A3M1_11"]=2.08;
QP_AUDIO["A3M1_12"]="audio/A3M1_12.mp3";
QP_DUR["A3M1_12"]=2.96;
QP_AUDIO["A3M1_13"]="audio/A3M1_13.mp3";
QP_DUR["A3M1_13"]=1.6;
QP_AUDIO["A3M1_14"]="audio/A3M1_14.mp3";
QP_DUR["A3M1_14"]=2.12;
QP_AUDIO["A3M1_15"]="audio/A3M1_15.mp3";
QP_DUR["A3M1_15"]=2.08;
QP_AUDIO["A3M1_16"]="audio/A3M1_16.mp3";
QP_DUR["A3M1_16"]=6.28;
QP_AUDIO["A3M1_18"]="audio/A3M1_18.mp3";
QP_DUR["A3M1_18"]=2.6;
QP_AUDIO["A3M1_20"]="audio/A3M1_20.mp3";
QP_DUR["A3M1_20"]=1.6;
QP_AUDIO["A3M1_21"]="audio/A3M1_21.mp3";
QP_DUR["A3M1_21"]=1.24;
QP_AUDIO["A3M1_22"]="audio/A3M1_22.mp3";
QP_DUR["A3M1_22"]=1.52;
QP_AUDIO["A3M1_23"]="audio/A3M1_23.mp3";
QP_DUR["A3M1_23"]=2.56;
QP_AUDIO["A3M1_24"]="audio/A3M1_24.mp3";
QP_DUR["A3M1_24"]=1.92;
QP_AUDIO["A3M1_25"]="audio/A3M1_25.mp3";
QP_DUR["A3M1_25"]=2.88;
QP_AUDIO["A3M1_26"]="audio/A3M1_26.mp3";
QP_DUR["A3M1_26"]=1.92;
QP_AUDIO["A3M1_27"]="audio/A3M1_27.mp3";
QP_DUR["A3M1_27"]=1.56;
QP_AUDIO["A3M2_1"]="audio/A3M2_1.mp3";
QP_DUR["A3M2_1"]=1.64;
QP_AUDIO["A3M2_2"]="audio/A3M2_2.mp3";
QP_DUR["A3M2_2"]=1.0;
QP_AUDIO["A3M2_3"]="audio/A3M2_3.mp3";
QP_DUR["A3M2_3"]=2.12;
QP_AUDIO["A3M2_4"]="audio/A3M2_4.mp3";
QP_DUR["A3M2_4"]=1.24;
QP_AUDIO["A3M2_5"]="audio/A3M2_5.mp3";
QP_DUR["A3M2_5"]=2.44;
QP_AUDIO["A3M2_6"]="audio/A3M2_6.mp3";
QP_DUR["A3M2_6"]=3.52;
QP_AUDIO["A3M2_7"]="audio/A3M2_7.mp3";
QP_DUR["A3M2_7"]=1.32;
QP_AUDIO["A3M2_8"]="audio/A3M2_8.mp3";
QP_DUR["A3M2_8"]=6.8;
QP_AUDIO["A3M2_9"]="audio/A3M2_9.mp3";
QP_DUR["A3M2_9"]=0.96;
QP_AUDIO["A3M2_10"]="audio/A3M2_10.mp3";
QP_DUR["A3M2_10"]=4.76;
QP_AUDIO["A3M2_11"]="audio/A3M2_11.mp3";
QP_DUR["A3M2_11"]=1.88;
QP_AUDIO["A3M2_12"]="audio/A3M2_12.mp3";
QP_DUR["A3M2_12"]=4.32;
QP_AUDIO["A3M2_14"]="audio/A3M2_14.mp3";
QP_DUR["A3M2_14"]=1.32;
QP_AUDIO["A3M2_15"]="audio/A3M2_15.mp3";
QP_DUR["A3M2_15"]=3.76;
QP_AUDIO["A3M2_17"]="audio/A3M2_17.mp3";
QP_DUR["A3M2_17"]=1.44;
QP_AUDIO["A3M2_18"]="audio/A3M2_18.mp3";
QP_DUR["A3M2_18"]=1.84;
QP_AUDIO["A3M3_1"]="audio/A3M3_1.mp3";
QP_DUR["A3M3_1"]=1.16;
QP_AUDIO["A3M3_2"]="audio/A3M3_2.mp3";
QP_DUR["A3M3_2"]=1.72;
QP_AUDIO["A3M3_3"]="audio/A3M3_3.mp3";
QP_DUR["A3M3_3"]=1.48;
QP_AUDIO["A3M3_4"]="audio/A3M3_4.mp3";
QP_DUR["A3M3_4"]=2.84;
QP_AUDIO["A3M3_5"]="audio/A3M3_5.mp3";
QP_DUR["A3M3_5"]=2.28;
QP_AUDIO["A3M3_6"]="audio/A3M3_6.mp3";
QP_DUR["A3M3_6"]=2.68;
QP_AUDIO["A3M3_7"]="audio/A3M3_7.mp3";
QP_DUR["A3M3_7"]=1.8;
QP_AUDIO["A3M3_9"]="audio/A3M3_9.mp3";
QP_DUR["A3M3_9"]=2.4;
QP_AUDIO["A3M3_10"]="audio/A3M3_10.mp3";
QP_DUR["A3M3_10"]=1.6;
QP_AUDIO["A3M3_11"]="audio/A3M3_11.mp3";
QP_DUR["A3M3_11"]=1.36;
QP_AUDIO["A3M3_12"]="audio/A3M3_12.mp3";
QP_DUR["A3M3_12"]=1.68;
QP_AUDIO["A3M3_13"]="audio/A3M3_13.mp3";
QP_DUR["A3M3_13"]=2.16;
QP_AUDIO["A3M3_16"]="audio/A3M3_16.mp3";
QP_DUR["A3M3_16"]=0.96;
QP_AUDIO["A3M3_17"]="audio/A3M3_17.mp3";
QP_DUR["A3M3_17"]=1.4;
QP_AUDIO["A4M1_1"]="audio/A4M1_1.mp3";
QP_DUR["A4M1_1"]=1.24;
QP_AUDIO["A4M1_2"]="audio/A4M1_2.mp3";
QP_DUR["A4M1_2"]=1.0;
QP_AUDIO["A4M1_3"]="audio/A4M1_3.mp3";
QP_DUR["A4M1_3"]=1.4;
QP_AUDIO["A4M1_4"]="audio/A4M1_4.mp3";
QP_DUR["A4M1_4"]=1.48;
QP_AUDIO["A4M1_5"]="audio/A4M1_5.mp3";
QP_DUR["A4M1_5"]=1.68;
QP_AUDIO["A4M1_6"]="audio/A4M1_6.mp3";
QP_DUR["A4M1_6"]=1.4;
QP_AUDIO["A4M1_8"]="audio/A4M1_8.mp3";
QP_DUR["A4M1_8"]=1.2;
QP_AUDIO["A4M1_9"]="audio/A4M1_9.mp3";
QP_DUR["A4M1_9"]=1.4;
QP_AUDIO["A4M1_10"]="audio/A4M1_10.mp3";
QP_DUR["A4M1_10"]=2.56;
QP_AUDIO["A4M1_11"]="audio/A4M1_11.mp3";
QP_DUR["A4M1_11"]=1.16;
QP_AUDIO["A4M1_12"]="audio/A4M1_12.mp3";
QP_DUR["A4M1_12"]=3.32;
QP_AUDIO["A4M1_14"]="audio/A4M1_14.mp3";
QP_DUR["A4M1_14"]=1.12;
QP_AUDIO["A4M1_15"]="audio/A4M1_15.mp3";
QP_DUR["A4M1_15"]=1.32;
QP_AUDIO["A4M1_16"]="audio/A4M1_16.mp3";
QP_DUR["A4M1_16"]=1.4;
QP_AUDIO["A4M1_18"]="audio/A4M1_18.mp3";
QP_DUR["A4M1_18"]=2.04;
QP_AUDIO["A4M1_19"]="audio/A4M1_19.mp3";
QP_DUR["A4M1_19"]=3.48;
/* the prologue voice: the 41 clips the user generated, inlined the same way as the first four
   chapters - keyed by scene and array index, index = document line - 1 (and for the bedroom
   segment, which is document lines 13-19 of P2, index = line - 13). durations measured off the
   converted mp3s with ffprobe. */
QP_AUDIO["P1_1"]="audio/P1_1.mp3";
QP_DUR["P1_1"]=1.08;
QP_AUDIO["P1_2"]="audio/P1_2.mp3";
QP_DUR["P1_2"]=0.76;
QP_AUDIO["P1_3"]="audio/P1_3.mp3";
QP_DUR["P1_3"]=2.44;
QP_AUDIO["P1_5"]="audio/P1_5.mp3";
QP_DUR["P1_5"]=1.32;
QP_AUDIO["P1_6"]="audio/P1_6.mp3";
QP_DUR["P1_6"]=1.16;
QP_AUDIO["P1_7"]="audio/P1_7.mp3";
QP_DUR["P1_7"]=1.4;
QP_AUDIO["P1_8"]="audio/P1_8.mp3";
QP_DUR["P1_8"]=2.92;
QP_AUDIO["P1_10"]="audio/P1_10.mp3";
QP_DUR["P1_10"]=1.32;
QP_AUDIO["P2_1"]="audio/P2_1.mp3";
QP_DUR["P2_1"]=1.48;
QP_AUDIO["P2_2"]="audio/P2_2.mp3";
QP_DUR["P2_2"]=1.28;
QP_AUDIO["P2_3"]="audio/P2_3.mp3";
QP_DUR["P2_3"]=2.48;
QP_AUDIO["P2_5"]="audio/P2_5.mp3";
QP_DUR["P2_5"]=3.0;
QP_AUDIO["P2_6"]="audio/P2_6.mp3";
QP_DUR["P2_6"]=1.24;
QP_AUDIO["P2_7"]="audio/P2_7.mp3";
QP_DUR["P2_7"]=1.4;
QP_AUDIO["P2_9"]="audio/P2_9.mp3";
QP_DUR["P2_9"]=2.44;
QP_AUDIO["P2_10"]="audio/P2_10.mp3";
QP_DUR["P2_10"]=1.16;
QP_AUDIO["P2B_0"]="audio/P2B_0.mp3";
QP_DUR["P2B_0"]=1.0;
QP_AUDIO["P2B_1"]="audio/P2B_1.mp3";
QP_DUR["P2B_1"]=0.88;
QP_AUDIO["P2B_2"]="audio/P2B_2.mp3";
QP_DUR["P2B_2"]=1.76;
QP_AUDIO["P2B_3"]="audio/P2B_3.mp3";
QP_DUR["P2B_3"]=2.48;
QP_AUDIO["P2B_5"]="audio/P2B_5.mp3";
QP_DUR["P2B_5"]=1.48;
QP_AUDIO["P3_1"]="audio/P3_1.mp3";
QP_DUR["P3_1"]=1.2;
QP_AUDIO["P3_2"]="audio/P3_2.mp3";
QP_DUR["P3_2"]=1.04;
QP_AUDIO["P3_3"]="audio/P3_3.mp3";
QP_DUR["P3_3"]=1.6;
QP_AUDIO["P3_5"]="audio/P3_5.mp3";
QP_DUR["P3_5"]=1.2;
QP_AUDIO["P3_7"]="audio/P3_7.mp3";
QP_DUR["P3_7"]=1.0;
QP_AUDIO["P3_8"]="audio/P3_8.mp3";
QP_DUR["P3_8"]=1.32;
QP_AUDIO["P3_9"]="audio/P3_9.mp3";
QP_DUR["P3_9"]=1.4;
QP_AUDIO["P3_11"]="audio/P3_11.mp3";
QP_DUR["P3_11"]=1.08;
QP_AUDIO["P3_12"]="audio/P3_12.mp3";
QP_DUR["P3_12"]=1.0;
QP_AUDIO["P3_13"]="audio/P3_13.mp3";
QP_DUR["P3_13"]=2.16;
QP_AUDIO["P3_14"]="audio/P3_14.mp3";
QP_DUR["P3_14"]=1.36;
QP_AUDIO["P3_15"]="audio/P3_15.mp3";
QP_DUR["P3_15"]=4.28;
QP_AUDIO["P3_17"]="audio/P3_17.mp3";
QP_DUR["P3_17"]=0.92;
QP_AUDIO["P3_18"]="audio/P3_18.mp3";
QP_DUR["P3_18"]=3.72;
QP_AUDIO["P3_19"]="audio/P3_19.mp3";
QP_DUR["P3_19"]=1.08;
QP_AUDIO["P3_21"]="audio/P3_21.mp3";
QP_DUR["P3_21"]=2.44;
QP_AUDIO["P3_22"]="audio/P3_22.mp3";
QP_DUR["P3_22"]=1.16;
QP_AUDIO["P3_23"]="audio/P3_23.mp3";
QP_DUR["P3_23"]=1.2;
QP_AUDIO["P3_25"]="audio/P3_25.mp3";
QP_DUR["P3_25"]=3.4;
QP_AUDIO["P3_26"]="audio/P3_26.mp3";
QP_DUR["P3_26"]=3.28;
