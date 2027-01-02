/* ============================ world constants ============================ */
var GOODS=[[0.86,0.22,0.20],[0.20,0.52,0.86],[0.92,0.78,0.24],[0.28,0.72,0.44],
           [0.78,0.34,0.72],[0.94,0.94,0.90],[0.90,0.56,0.22],[0.34,0.36,0.40]];
/* the map is a grid of HALF*2+1 blocks each way. ?half=N overrides it so the cost of a
   bigger world can be measured instead of guessed; without the flag nothing changes. */
var HALF_Q=(function(){var m=/[?&]half=(\d+)/.exec(location.search);return m?Math.max(2,Math.min(16,+m[1])):0;})();
var SP=66, RW=13, RW2=RW/2, HALF=(HALF_Q||6), GRID=2*HALF+1, BLK=SP-RW, SPAN=HALF*SP;
/* lane centre, measured from the road's centre line. it was 3.3, which left 2.1 m between a
   traffic car and the kerb-parked row at 5.42: two 2 m wide cars shared road at the mirrors and
   he saw them as one car standing in another. 3.0 gives 0.22 m of clear air. */
var LANE=3.0;
/* QA switch: ?no=N drops one geometry group so an artifact can be traced to its source
   1 kerb gutters  2 kerb contact shadows  3 lane dashes  4 crosswalks
   5 outer pavement slab  6 inner pavement slab  0 everything in */
var SKIPQ=(function(){var m=/[?&]no=(\d+)/.exec(location.search);return m?+m[1]:0;})();
function blkC(i){return (i-HALF)*SP+SP/2;}
var STATIC=new BelalCityGeometry(Buf,STRIDE,BelalModels);
var cityTiles, colliders=[];           // {x0,x1,z0,z1}
var TJUNC=[], shops=[], houses=[], jobs=[], lamps=[], trees=[], mosques=[], apartments=[], FURN=[];
/* downtown: the pavement in front of the shop nearest the middle of the city. it is a street with
   shops on it, a road beside it and the crossroads behind it, which is the thing a player has to
   see when he opens the game instead of an empty lot. the door of a shop already faces its own
   pavement, so standing three metres along the normal puts him on it. */
function downtownSpot(){
  var best=null,bd=1e9;
  for(var i=0;i<shops.length;i++){
    var s=shops[i];
    if(!s||typeof s.x!=='number'||typeof s.z!=='number')continue;
    var nx=(typeof s.nx==='number')?s.nx:0, nz=(typeof s.nz==='number')?s.nz:1;
    var cx=s.x+nx*3.0, cz=s.z+nz*3.0;
    if(typeof blocked==='function'&&blocked(cx,cz,0.7))continue;
    var d=s.x*s.x+s.z*s.z;
    /* he looks down the street, not into the shop window: forward is (sin yaw, cos yaw), so the
       heading that runs along the pavement is the normal turned a quarter turn. */
    if(d<bd){bd=d;best={x:cx,z:cz,ry:Math.atan2(nz,-nx)};}
  }
  if(!best)best={x:0,z:RW2+3.0,ry:0};
  return best;
}
/* every static box, with the slice of the vertex buffer it occupies, so a scene can take the ones
   standing next to the shot out of the mesh instead of one class of street furniture at a time */
var BOXES=[];
var hospital=null;
var pedPaths=[];

/* ---- business plan: which lots become shops / houses ---- */
var SHOP_KEYS={
 '1,1,0,0':'supermarket','2,1,1,0':'restaurant','3,2,0,1':'clothes','1,3,1,1':'electronics',
 '4,1,0,0':'pharmacy','2,4,1,0':'cafe','3,4,0,0':'sport','0,2,1,1':'grocery',
 '6,1,0,0':'cafe','7,3,1,0':'clothes','5,6,0,1':'restaurant','2,6,1,1':'grocery',
 '6,6,0,0':'pharmacy','1,5,0,1':'sport','7,0,1,1':'electronics','4,7,1,0':'supermarket',
 '3,7,0,1':'clothes','6,3,1,1':'supermarket','0,6,0,0':'restaurant','5,2,1,0':'pharmacy',
 '9,4,0,0':'decor',
 /* دوكو واحد بس في المدينة كلها، وفي الجنوب: سبب حقيقي إنه يسوق للحي البعيد غير الفلوس */
 '9,10,0,0':'paint'
};
/* المستشفى: قطعة ثابتة جنب مكان البداية */
var HOSPITAL_PLAN={'6,5,1,1':1};
/* one police station, in the west district: a landmark for that quarter and where an arrest ends */
/* several candidate lots in the west, because a block can be a park and then its lots are never
   built: the first candidate that actually gets built becomes the station, the rest are ignored */
var POLICE_PLAN={'3,5,1,0':1,'3,5,0,0':1,'2,5,0,1':1,'3,6,0,0':1,'3,6,1,0':1};
var MOSQUE_PLAN={'2,0,1,1':1,'4,2,0,0':1,'0,3,1,0':1,'5,2,1,1':1,'6,7,0,0':1,'1,6,1,1':1};
/* tier 0 = بيت عادي (7-10 آلاف) · tier 1 = فيلا متوسطة (20-50 ألف) · tier 2 = قصر (حوالي 100 ألف) */
var HOUSE_PLAN={'0,0,0,0':0,'5,5,1,1':0,'5,0,0,1':2,'0,5,1,0':1,'4,4,1,1':3,'2,2,0,0':1,
 '7,7,0,0':0,'6,4,1,0':1,'0,7,0,1':0,'3,0,1,1':2,'7,5,0,1':0,'4,6,1,1':1,
 '9,9,1,1':3,'8,2,0,0':2,'1,9,1,0':0,'9,1,0,1':1,'6,8,1,1':2,'8,6,0,0':0};
var APT_PLAN={'1,4,1,0':0,'6,1,0,1':0,'8,8,1,1':0,'2,6,0,0':0};
var SHOP_SIGN={supermarket:22,cafe:23,pharmacy:24,clothes:26,restaurant:27,electronics:22,grocery:22,sport:26};
var SHOP_COLORS={supermarket:[0.95,0.72,0.24],restaurant:[0.92,0.36,0.30],clothes:[0.55,0.45,0.92],
 electronics:[0.24,0.62,0.90],pharmacy:[0.30,0.80,0.55],cafe:[0.72,0.50,0.34],sport:[0.90,0.55,0.20],grocery:[0.60,0.78,0.30],
 hypermarket:[0.98,0.62,0.14],decor:[0.66,0.44,0.86],gym:[0.22,0.34,0.46],workshop:[0.44,0.48,0.52],bookshop:[0.26,0.52,0.42],paint:[0.55,0.16,0.62]};
/* a shop keeps the same type on every visit: the lot key decides it */
/* the kinds that get handed out to random lots. الدوكو مش منهم: هو موجود في حي واحد بس،
   والترتيب هنا هو نفسه ترتيب المفاتيح القديم، فالبيوت والمحلات اللي في المدينة ما بتتغيرش */
var SHOP_RANDOM_KEYS=['supermarket','restaurant','clothes','electronics','pharmacy','cafe',
  'sport','grocery','hypermarket','decor','gym','workshop','bookshop'];
function shopKeyFor(pk){
  var h=7;
  for(var i=0;i<pk.length;i++)h=(h*31+pk.charCodeAt(i))%99991;
  return SHOP_RANDOM_KEYS[h%SHOP_RANDOM_KEYS.length];
}

var ROADBOX=[];
function roadBoxTest(x,z,sx,sz,sy){
  if(sy<2.0)return;
  if(Math.abs(x)>410||Math.abs(z)>410)return;
  var x0=x-sx/2,x1=x+sx/2,z0=z-sz/2,z1=z+sz/2;
  for(var k=-6;k<=6;k++){
    var rr=k*SP, r0=rr-RW2, r1=rr+RW2, dep=0;
    if(x0<r1&&x1>r0)dep=Math.min(x1-r0,r1-x0);
    else if(z0<r1&&z1>r0)dep=Math.min(z1-r0,r1-z0);
    if(dep>0.8){ROADBOX.push({x:+x.toFixed(1),z:+z.toFixed(1),w:+sx.toFixed(1),d:+sz.toFixed(1),h:+sy.toFixed(1),dep:+dep.toFixed(1)});return;}
  }
}
function roadDep(x,z,sx,sz){
  if(Math.abs(x)>410||Math.abs(z)>410)return 0;
  var x0=x-sx/2,x1=x+sx/2,z0=z-sz/2,z1=z+sz/2, best=0;
  for(var k=-6;k<=6;k++){
    var rr=k*SP, r0=rr-RW2, r1=rr+RW2, dep=0;
    if(x0<r1&&x1>r0)dep=Math.min(x1-r0,r1-x0);
    else if(z0<r1&&z1>r0)dep=Math.min(z1-r0,r1-z0);
    if(dep>best)best=dep;
  }
  return best;
}
/* ---- the ring road's own footprint, known BEFORE any building is placed ----
   the deck is built at the end of the world pass, so every building used to be placed without
   knowing the ring was coming: the ring road ran straight through buildings, which is what he
   hit when he tried to drive it. these rects are the deck's rects, from the same constants the
   builder uses (R=SPAN+30, deck width 13, ramps at x=+-52, bridge 240 m east). */
var RING_R=SPAN+30, RING_HW=6.5;
var RINGBAND=[
  {x0:-RING_R,x1:RING_R,z0:RING_R-RING_HW,z1:RING_R+RING_HW},
  {x0:-RING_R,x1:RING_R,z0:-RING_R-RING_HW,z1:-RING_R+RING_HW},
  {x0:RING_R-RING_HW,x1:RING_R+RING_HW,z0:-RING_R,z1:RING_R},
  {x0:-RING_R-RING_HW,x1:-RING_R+RING_HW,z0:-RING_R,z1:RING_R},
  {x0:52-RING_HW,x1:52+RING_HW,z0:SPAN-4,z1:RING_R+RING_HW},

  {x0:RING_R+RING_HW,x1:RING_R+RING_HW+242,z0:-RING_HW,z1:RING_HW}
];
function onRingBand(x,z,sx,sz,m){
  m=(m===undefined?2.0:m);
  var x0=x-sx/2-m, x1=x+sx/2+m, z0=z-sz/2-m, z1=z+sz/2+m;
  for(var i=0;i<RINGBAND.length;i++){var b=RINGBAND[i];
    if(x0<b.x1&&x1>b.x0&&z0<b.z1&&z1>b.z0)return true;}
  return false;
}
var __RINGBUILD=false, __DESERTBUILD=false, outerCity=false;
/* where the puddles are, so the renderer can decide whether the reflection is worth its cost */
var PUDDLES=[];
function addBox(x,y,z,sx,sy,sz,r,g,b,spec,ry,tex){
  /* a box is dropped when it stands on ground nothing may be built on. the test used to be
     sy>2.0, i.e. "is this a wall", and that is what left the roof plates hanging: a building's
     body is tall so it was dropped, while its 1 m roof plate is thin so it passed the test and
     stayed in the sky with nothing under it. anything whose bottom is off the ground is treated
     exactly like a wall, so a plate can never outlive the body it sits on. */
  var flt=(sy>2.0)||((y-sy*0.5)>2.0);
  if(!__INROOM&&!__RINGBUILD&&!__DESERTBUILD&&flt&&onRingBand(x,z,sx,sz,2.0))return;
  if(!__INROOM&&!__DESERTBUILD&&flt&&roadDep(x,z,sx,sz)>2.0)return;
  if(freeMode&&outerCity&&x+sx/2>435&&Math.abs(z)-sz/2<408)return;
  if(!__INROOM)roadBoxTest(x,z,sx,sz,sy);
  var s0=STATIC.n;
  STATIC.box(x,y,z,sx,sy,sz,ry||0,r,g,b,spec||0,undefined,(tex===undefined?CUR_TEX:tex));
  BOXES.push({x:x,y:y,z:z,sx:sx,sy:sy,sz:sz,s0:s0,s1:STATIC.n,r:r,g:g,b:b});
}
function addCard(x,y,z,w,h,ry){
  STATIC.quad(x,y,z,w,h,ry,0,0.25,1.0,0.88,0.96,0.84,0.03,TEXID.leafcard);
}
function addFoliage(x,y,z,w,h,tint){
  var T=tint||[0.88,0.96,0.84];
  var n=7, base=wrnd()*6.283;
  for(var i=0;i<n;i++){
    var a=base+i*1.2566;
    var jx=(wrnd()-0.5)*w*0.30, jz=(wrnd()-0.5)*w*0.30;
    var sh=0.80+wrnd()*0.34;
    var ww=w*(0.74+wrnd()*0.34), hh=h*(0.80+wrnd()*0.34);
    var yy=y+(wrnd()-0.5)*h*0.20;
    var s0=STATIC.n;
    STATIC.quad(x+jx,yy,z+jz,ww,hh,a,0,0.25,1.0,T[0]*sh,T[1]*sh,T[2]*sh,0.03,TEXID.leafcard);
    /* a leaf card is geometry like any other: it goes in the same list, so the sweep that hides
       near-lens geometry can take a canopy out of a shot instead of leaving a green block across
       the speaker's face. */
    BOXES.push({x:x+jx,y:yy,z:z+jz,sx:ww,sy:hh,sz:Math.max(0.2,ww*0.12),s0:s0,s1:STATIC.n,fol:1});
  }
}
var __INROOM=false;
function addCol(x,z,sx,sz){
  if(freeMode&&outerCity&&x+sx/2>435&&Math.abs(z)-sz/2<408)return;
  /* a building that would stand on the ring road is not built at all: skipping only its mesh
     left an invisible wall where the building had been */
  if(!__INROOM&&!__RINGBUILD&&onRingBand(x,z,sx,sz,1.2))return;
  if(!__INROOM&&Math.min(sx,sz)>6.0&&roadDep(x,z,sx,sz)>2.0)return;
  var _c={x0:x-sx/2,x1:x+sx/2,z0:z-sz/2,z1:z+sz/2,int:__INROOM?1:0,dis:0};colliders.push(_c);return _c;
}
/* a door is a way in for a person, not for a car: the gap in the collider ring is recorded here
   and tested by the vehicle only, so walking in still works and driving in does not. a car that
   drives through the gap ends up inside a hollow shell - the interior is a separate room loaded
   by walking to the door, and a driver never triggers it. */
var DOORBLK=[];
/* a building you can walk into: solid sides and back, open front at the door */
function addColOpen(x,z,sx,sz,nx,nz,doorW){
  if(!__INROOM&&!__RINGBUILD&&onRingBand(x,z,sx,sz,1.2))return;
  var t=0.9, d=(doorW||3.4);
  if(nx!==0)DOORBLK.push({x0:x+nx*(sx/2-0.7),x1:x+nx*(sx/2+0.15),z0:z-d/2,z1:z+d/2});
  else DOORBLK.push({z0:z+nz*(sz/2-0.7),z1:z+nz*(sz/2+0.15),x0:x-d/2,x1:x+d/2});
  if(nx!==0){
    addCol(x,z-(sz/2)+(sz-d)/4, sx, (sz-d)/2);
    addCol(x,z+(sz/2)-(sz-d)/4, sx, (sz-d)/2);
    addCol(x - nx*(sx/2-0.45), z, t, sz);
  }else{
    addCol(x-(sx/2)+(sx-d)/4, z, (sx-d)/2, sz);
    addCol(x+(sx/2)-(sx-d)/4, z, (sx-d)/2, sz);
    addCol(x, z - nz*(sz/2-0.45), sx, t);
  }
}
var doorTriggers=[];

function coastStreet(x,z){
  return freeMode&&x>SPAN&&x<=BelalCoast.center+BelalCoast.halfWidth&&Math.abs(z)<=SPAN+RW2&&
    (x>=BelalCoast.center-BelalCoast.halfWidth||Math.abs(z-Math.round(z/SP)*SP)<RW2);
}
function onRoad(x,z){
  if(coastStreet(x,z))return true;
  var ax=Math.abs(x-Math.round(x/SP)*SP), az=Math.abs(z-Math.round(z/SP)*SP);
  return ax<RW2||az<RW2;
}
/* ---- raised decks: ring road, ramps, bridges. groundY asks these first. ---- */
var DECKS=[];
function deckY(x,z){
  var best=-1e9;
  for(var i=0;i<DECKS.length;i++){
    var d=DECKS[i];
    if(x<d.x0||x>d.x1||z<d.z0||z>d.z1)continue;
    var y=d.y;
    if(d.ramp){
      var t;
      if(d.ramp==='+x')t=(x-d.x0)/(d.x1-d.x0);
      else if(d.ramp==='-x')t=(d.x1-x)/(d.x1-d.x0);
      else if(d.ramp==='+z')t=(z-d.z0)/(d.z1-d.z0);
      else t=(d.z1-z)/(d.z1-d.z0);
      t=t<0?0:(t>1?1:t);
      y=d.y0+(d.y1-d.y0)*t;
    }
    if(y>best)best=y;
  }
  return best;
}
function onWater(x,z){ return x>SPAN+76-6 && Math.abs(z)<SPAN+160; }
function groundY(x,z,yref){
  /* in the desert he stands on the dune surface itself: the same function that built it */
  var g=onRoad(x,z)?0:((typeof inDesertZone==='function'&&inDesertZone(x,z))
        ?((typeof duneH==='function')?duneH(x,z):0):0.16);
  if(coastStreet(x,z))g=.19;
  var d=deckY(x,z);
  if(d>g){
    /* a deck carries you only if you are already up at its level.
       otherwise it is a ceiling and the ground underneath stays ground. */
    var yr=(typeof yref==='number')?yref:((typeof P!=='undefined'&&P)?P.y:0);
    if(yr>d-1.9)g=d;
  }
  return g;
}

/* palettes */
var PAL=[[0.80,0.74,0.64],[0.72,0.66,0.56],[0.62,0.68,0.76],[0.52,0.58,0.68],
         [0.82,0.64,0.48],[0.88,0.84,0.78],[0.48,0.56,0.64],[0.74,0.52,0.42],
         [0.66,0.72,0.62],[0.86,0.76,0.60],[0.70,0.62,0.70],[0.58,0.64,0.58],
         /* skyline variety: warm and cool families so a row of towers is not one grey mass */
         [0.80,0.52,0.42],[0.87,0.72,0.44],[0.90,0.87,0.78],[0.78,0.62,0.64],
         [0.56,0.70,0.70],[0.70,0.45,0.37],[0.64,0.66,0.50],[0.86,0.70,0.56],
         [0.50,0.60,0.66],[0.74,0.68,0.52]];
var GLASS=[[0.36,0.52,0.66],[0.42,0.58,0.70],[0.30,0.46,0.60],
           [0.30,0.52,0.58],[0.46,0.44,0.36],[0.34,0.40,0.50],
           [0.28,0.42,0.58],[0.36,0.54,0.48],[0.44,0.60,0.72]];

function* buildCity(){
  /* ---- ground base ---- */
  addBox(0,-0.55,0,4200,1.0,4200,0.30,0.30,0.31,0.02);
  /* ---- roads ---- */
  CUR_TEX=TEXID.asphalt;
  for(var i=0;i<GRID;i++){
    var p=(i-HALF)*SP;
    /* the road was 0.68 grey, which under this sun and this grade came out a pale sand colour:
       from the driver's seat the city looked paved in beige. asphalt is dark, and the markings
       and the kerb are what make it read as a road. */
    addBox(0,0,p,SPAN*2+60,0.12,RW,0.33,0.34,0.37,0.24);          // horizontal road
    addBox(p,0,0,RW,0.12,SPAN*2+60,0.33,0.34,0.37,0.24);          // vertical road
    CUR_TEX=TEXID.plain;
    /* kerb gutters: a light strip at each road edge keeps the street readable */
    if(SKIPQ!==1){
      addBox(0,0.075,p+RW2-0.35,SPAN*2+60,0.04,0.55,0.62,0.62,0.60,0.06);
      addBox(0,0.075,p-RW2+0.35,SPAN*2+60,0.04,0.55,0.62,0.62,0.60,0.06);
      addBox(p+RW2-0.35,0.075,0,0.55,0.04,SPAN*2+60,0.62,0.62,0.60,0.06);
      addBox(p-RW2+0.35,0.075,0,0.55,0.04,SPAN*2+60,0.62,0.62,0.60,0.06);
    }
    /* contact shadow the kerb throws onto the road: without it the street has no depth */
    CUR_TEX=TEXID.asphalt;
    if(SKIPQ!==2){
      addBox(0,0.125,p+RW2-0.95,SPAN*2+60,0.03,0.62,0.34,0.35,0.38,0.04);
      addBox(0,0.125,p-RW2+0.95,SPAN*2+60,0.03,0.62,0.34,0.35,0.38,0.04);
      addBox(p+RW2-0.95,0.125,0,0.62,0.03,SPAN*2+60,0.34,0.35,0.38,0.04);
      addBox(p-RW2+0.95,0.125,0,0.62,0.03,SPAN*2+60,0.34,0.35,0.38,0.04);
    }
    CUR_TEX=TEXID.asphalt;
  }
  CUR_TEX=TEXID.plain;
  /* ---- lane dashes ---- */
  for(var i2=0;SKIPQ!==3&&i2<GRID;i2++){
    var pl=(i2-HALF)*SP;
    for(var s2=0;s2<GRID-1;s2++){
      var a=(s2-HALF)*SP+RW2+6, b=(s2-HALF+1)*SP-RW2-6;
      for(var k=0;k<3;k++){
        var t=lerp(a,b,(k+0.5)/3);
        addBox(t,0.09,pl,3.0,0.06,0.35,0.88,0.88,0.86,0.05);
        addBox(pl,0.09,t,0.35,0.06,3.0,0.88,0.88,0.86,0.05);
      }
    }
  }
  /* ---- crosswalks: a clean ladder on each approach to the busy junctions ---- */
  for(var ci=HALF-1;SKIPQ!==4&&ci<=HALF+1;ci++)for(var cj=HALF-1;cj<=HALF+1;cj++){
    var ix=(ci-HALF)*SP, iz=(cj-HALF)*SP;
    for(var q2=-1;q2<=1;q2+=2){
      for(var st=0;st<5;st++){
        var off=(st-2)*1.45;
        addBox(ix+q2*(RW2+1.3),0.095,iz+off,0.62,0.05,RW-1.4,0.88,0.88,0.85,0.05);
        addBox(ix+off,0.095,iz+q2*(RW2+1.3),RW-1.4,0.05,0.62,0.88,0.88,0.85,0.05);
      }
    }
  }
  /* ---- blocks ---- */
  var parks={};
  var parkIdx=[9,14,23,30,37,44,53,60];
  var PITCH_IDX=(typeof pitchPick==='function')?pitchPick():-1;
  for(var q=0;q<parkIdx.length;q++)parks[parkIdx[q]]=1;
  /* GROUND PRE-PASS: every block's pavement / park slab is emitted before ANY building,
     so a near slab edge can never paint over a distant wall. Painter's order has no depth
     test, and a slab emitted after the buildings showed as a 1-px dashed light line
     (the slab top face at y=0.16 and 0.24) running across shopfronts at the horizon. */
  (function(){var pbi=0;
    for(var pbx=0;pbx<GRID-1;pbx++)for(var pbz=0;pbz<GRID-1;pbz++){
      var pcx=blkC(pbx), pcz=blkC(pbz);
      if(parks[pbi]){
        addBox(pcx,0.02,pcz,BLK,0.2,BLK,0.78,0.86,0.72,0.02,0,TEXID.grass);
        addBox(pcx,0.12,pcz,BLK-8,0.16,BLK-8,0.62,0.72,0.56,0.02,0,TEXID.grass);
        if(pbi===PITCH_IDX&&typeof buildPitchInto==='function')buildPitchInto(pcx,pcz);
      }else{
        if(SKIPQ!==5)addBox(pcx,0.04,pcz,BLK,0.24,BLK,0.90,0.89,0.86,0.10,0,TEXID.pavement);
        /* inner slab flush with the outer one (top 0.16, not 0.24). The 8 cm step put a
           bright top edge 3 m in from the block line, and at distance that edge projected
           above the far buildings' bases as the second dashed row. */
        if(SKIPQ!==6)addBox(pcx,0.04,pcz,BLK-6,0.24,BLK-6,0.82,0.82,0.80,0.08,0,TEXID.pavement);
        /* dark kerb lip around the block edge: the light slab top (y=0.24) meeting a dark
           wall base drew a one-pixel bright seam that broke into dashes at distance.
           A dark lip in front of it removes the bright-on-dark edge at the source. */
        var lw=0.6, lx=BLK/2-0.32;
        addBox(pcx,0.155,pcz+lx,BLK,0.31,lw,0.44,0.45,0.50,0.05,0,TEXID.concrete);
        addBox(pcx,0.155,pcz-lx,BLK,0.31,lw,0.44,0.45,0.50,0.05,0,TEXID.concrete);
        addBox(pcx+lx,0.155,pcz,lw,0.31,BLK,0.44,0.45,0.50,0.05,0,TEXID.concrete);
        addBox(pcx-lx,0.155,pcz,lw,0.31,BLK,0.44,0.45,0.50,0.05,0,TEXID.concrete);
      }
      pbi++;
    }
    addBox(blkC(4),0.2,blkC(4),BLK-10,0.12,BLK-10,0.95,0.94,0.90,0.06,0,TEXID.pavement);
  })();
  var bi=0;
  for(var bx=0;bx<GRID-1;bx++)for(var bz=0;bz<GRID-1;bz++){
    if((bi&3)===0)yield .1+.53*bi/((GRID-1)*(GRID-1));
    var cx=blkC(bx), cz=blkC(bz);
    var ring=Math.max(Math.abs(bx-HALF),Math.abs(bz-HALF));
    var downtown=ring<=1, midtown=ring<=3;
    var onAvenue=((bx%3)===0||(bz%3)===0);
    var isPark=parks[bi];
    /* slab already emitted in the ground pre-pass above */
    /* block corners lamps */
    var cc=[[-1,-1],[1,-1],[-1,1],[1,1]];
    for(var k2=0;k2<4;k2++){
      if(wrnd()<0.42){
        var lx=cx+cc[k2][0]*(BLK/2-1.6), lz=cz+cc[k2][1]*(BLK/2-1.6);
        lamps.push({x:lx,z:lz});
        /* the post is FURNITURE, not city: it is drawn per frame so a scene can take it out of the
           shot the way it takes pedestrians out. baked into the static mesh it could not be hidden,
           and a pole between the lens and a face spoiled six scenes. */
        FURN.push({x:lx,z:lz});
      }
    }
    if(isPark){
      var nt=10+((wrnd()*6)|0);
      for(var t2=0;t2<nt;t2++){
        var tx=cx+rndW(-BLK/2+4,BLK/2-4), tz=cz+rndW(-BLK/2+4,BLK/2-4);
        if(Math.abs(tx-cx)<3&&Math.abs(tz-cz)<3)continue;
        if(typeof PITCH!=='undefined'&&PITCH&&Math.abs(tx-PITCH.x)<PITCH.w/2+3&&Math.abs(tz-PITCH.z)<PITCH.d/2+3)continue;
        if(nearSignal(tx,tz))continue;
        trees.push({x:tx,z:tz,s:rndW(0.8,1.3)});
      }
      pedPaths.push({cx:cx,cz:cz,half:BLK/2-2});
      bi++;continue;
    }
    /* 4 lots per block */
    for(var lx2=0;lx2<2;lx2++)for(var lz2=0;lz2<2;lz2++){
      var lotx=cx+(lx2-0.5)*(BLK/2), lotz=cz+(lz2-0.5)*(BLK/2);
      var pk=bx+','+bz+','+lx2+','+lz2;
      if(HOSPITAL_PLAN[pk]){makeHospital(pk,lotx,lotz,lx2,lz2);continue;}
      if(POLICE_PLAN[pk]&&!POLICE_AT){makePoliceStation(pk,lotx,lotz,lx2,lz2);continue;}
      if(MOSQUE_PLAN[pk]){makeMosque(pk,lotx,lotz,lx2,lz2);continue;}
      if(SHOP_KEYS[pk]){makeShop(pk,lotx,lotz,lx2,lz2,SHOP_KEYS[pk]);continue;}
      if(HOUSE_PLAN[pk]!==undefined){makeHouse(pk,lotx,lotz,lx2,lz2,HOUSE_PLAN[pk]);continue;}
      if(APT_PLAN[pk]!==undefined){makeApartment(pk,lotx,lotz,lx2,lz2);continue;}
      var shopP=onAvenue?0.74:(midtown?0.48:0.30);
      if(wrnd()<shopP){makeShop(pk,lotx,lotz,lx2,lz2,shopKeyFor(pk));continue;}
      /* apartment blocks everywhere: every district needs buildings he can walk into */
      if(((bx*7+bz*3+lx2*5+lz2*11)%17)===0){makeApartment(pk,lotx,lotz,lx2,lz2);continue;}
      if(wrnd()<0.12)continue;
      var w=rndW(15,20), d=rndW(15,20);
      var h, glass;
      if(downtown){
        h=rndW(26,52); glass=wrnd()<0.62;
        if(wrnd()<0.25)h+=rndW(10,26);
      }else if(midtown){
        h=rndW(12,26); glass=wrnd()<0.28;
      }else{
        h=rndW(6,13); glass=wrnd()<0.08;
      }
      var col=glass?pick(GLASS):pick(PAL);
      var spec=glass?0.35:0.04;
      var px=lotx+rndW(-1.5,1.5), pz=lotz+rndW(-1.5,1.5);
      makeBuilding(px,pz,w,d,h,col,spec,glass);
    }
    pedPaths.push({cx:cx,cz:cz,half:BLK/2-2});
    bi++;
  }
  yield .64;
  /* ---- traffic lights ---- */
  for(var ti=0;ti<GRID;ti++)for(var tj=0;tj<GRID;tj++){
    if((ti+tj)%2)continue;
    var tx=(ti-HALF)*SP+RW2+1.4, tz=(tj-HALF)*SP+RW2+1.4;
    addBox(tx,0.16+2.2,tz,0.2,4.4,0.2,0.20,0.21,0.24,0.1);
    addBox(tx,0.16+4.5,tz,0.55,1.4,0.45,0.14,0.15,0.17,0.15);
    /* the baked head carries one lit lamp, red, and dark amber and green faces. it used to bake
       all three lit, so every signal in the city showed red, amber and green at once no matter
       what the junction state was - and the moving lamps are drawn on top of it. */
    addBox(tx,0.16+4.9,tz+0.25,0.3,0.3,0.12,0.95,0.15,0.12,0.3);
    addBox(tx,0.16+4.55,tz+0.25,0.3,0.3,0.12,0.07,0.08,0.09,0.15);
    addBox(tx,0.16+4.2,tz+0.25,0.3,0.3,0.12,0.07,0.08,0.09,0.15);
  }
  /* ---- benches ---- */
  for(var bn=0;bn<18;bn++){
    var bxx=blkC((wrnd()*(GRID-1))|0)+rndW(-BLK/2+3,BLK/2-3);
    var bzz=blkC((wrnd()*(GRID-1))|0)+rndW(-BLK/2+3,BLK/2-3);
    if(onRoad(bxx,bzz))continue;
    if(typeof inPitchRect==='function'&&inPitchRect(bxx,bzz,2.0))continue;
    addBox(bxx,0.16+0.35,bzz,2.0,0.16,0.6,0.52,0.36,0.22,0.05);
    addBox(bxx,0.16+0.55,bzz-0.24,2.0,0.5,0.12,0.48,0.33,0.20,0.05);
  }
  /* ---- street furniture: bins, hydrants, bus stops, power poles ---- */
  for(var sf=0;sf<70;sf++){
    var sbx=blkC((wrnd()*(GRID-1))|0), sbz=blkC((wrnd()*(GRID-1))|0);
    var sside=((wrnd()*4)|0);
    var sx2=sbx+rndW(-BLK/2+2,BLK/2-2), sz2=sbz+rndW(-BLK/2+2,BLK/2-2);
    if(sside===0)sz2=sbz-BLK/2+1.2; else if(sside===1)sz2=sbz+BLK/2-1.2;
    else if(sside===2)sx2=sbx-BLK/2+1.2; else sx2=sbx+BLK/2-1.2;
    if(onRoad(sx2,sz2))continue;
    if(typeof inPitchRect==='function'&&inPitchRect(sx2,sz2,2.0))continue;
    var pick2=wrnd();
    if(pick2<0.34){
      /* bin */
      addBox(sx2,0.16+0.55,sz2,0.62,1.1,0.62,0.26,0.30,0.28,0.15);
      addBox(sx2,0.16+1.14,sz2,0.70,0.10,0.70,0.18,0.22,0.20,0.2);
    }else if(pick2<0.62){
      /* hydrant */
      addBox(sx2,0.16+0.42,sz2,0.34,0.84,0.34,0.80,0.16,0.14,0.25);
      addBox(sx2,0.16+0.88,sz2,0.44,0.16,0.44,0.72,0.14,0.12,0.25);
    }else if(pick2<0.82){
      /* bus stop: shelter + bench + glass + sign */
      try{(window.GTA_SHELTERS=window.GTA_SHELTERS||[]).push({x:sx2,z:sz2});}catch(e){}
      addBox(sx2,0.16+2.55,sz2,3.5,0.16,2.1,0.30,0.34,0.40,0.25);
      addBox(sx2,0.16+2.68,sz2,3.5,0.08,0.30,0.60,0.66,0.72,0.3);
      addBox(sx2-1.55,0.16+1.25,sz2,0.15,2.5,0.15,0.28,0.32,0.36,0.25);
      addBox(sx2+1.55,0.16+1.25,sz2,0.15,2.5,0.15,0.28,0.32,0.36,0.25);
      addBox(sx2,0.16+1.20,sz2+0.85,3.1,2.3,0.09,1,1,1,0.55,0,TEXID.glassPanel);
      addBox(sx2-1.58,0.16+1.20,sz2,0.09,2.3,1.6,1,1,1,0.55,0,TEXID.glassPanel);
      addBox(sx2,0.16+0.46,sz2+0.30,2.5,0.13,0.52,0.52,0.36,0.24,0.1);
      addBox(sx2+2.1,0.16+1.20,sz2,0.17,2.4,0.17,0.34,0.36,0.40,0.25);
      addBox(sx2+2.1,0.16+2.32,sz2,0.95,0.66,0.10,0.18,0.52,0.86,0.35);
      addBox(sx2+2.1,0.16+2.32,sz2-0.06,0.72,0.44,0.02,1,1,1,0.4,0,TEXID.metal);
    }else{
      /* power pole with crossarm */
      addBox(sx2,0.16+3.2,sz2,0.24,6.4,0.24,0.42,0.38,0.33,0.06);
      addBox(sx2,0.16+5.9,sz2,1.5,0.14,0.16,0.36,0.32,0.28,0.06);
      addBox(sx2,0.16+5.4,sz2,1.2,0.12,0.14,0.36,0.32,0.28,0.06);
    }
  }

  /* ---- traffic lights at every junction ---- */
  for(var ti=-5;ti<=5;ti++)for(var tj=-5;tj<=5;tj++){
    var jx=ti*SP, jz=tj*SP;
    if(Math.abs(jx)>SPAN-6||Math.abs(jz)>SPAN-6)continue;
    TJUNC.push({x:jx,z:jz});
    var off=RW2+1.8;
    for(var pa=0;pa<4;pa++){
      var lx=jx+((pa===0||pa===2)?-off:off);
      var lz=jz+((pa===0||pa===1)?-off:off);
      /* traffic lights are furniture too: a signal head beside a face is the same black bar as a
         lamp post, and the same rule has to take it out of a staged shot. */
      FURN.push({x:lx,z:lz,tl:1});
    }
  }
  /* a signal pole stands 1.8 m off the kerb at every junction. trees and street furniture were
     placed without knowing that, so a sidewalk tree could land on top of a signal and the head
     came out of the middle of a leafy canopy. this keeps a 3 m ring clear around every pole. */
  function nearSignal(x,z){
    var off2=RW2+1.8;
    for(var k=0;k<TJUNC.length;k++){
      var j=TJUNC[k];
      for(var q=0;q<4;q++){
        var px=j.x+((q===0||q===2)?-off2:off2), pz=j.z+((q===0||q===1)?-off2:off2);
        var dx2=x-px, dz2=z-pz;
        if(dx2*dx2+dz2*dz2<9.0){try{window.GTA_TREE_REJ=(window.GTA_TREE_REJ||0)+1;}catch(e){}return true;}
      }
    }
    return false;
  }
  try{window.GTA_NEAR_SIGNAL=nearSignal;}catch(e){}
  /* ---- distant skyline: hazy towers beyond the city edge ---- */
  for(var sk=0;sk<64;sk++){
    var ang=(sk/64)*6.2832+0.11, rad=262+((sk*37)%72);
    var skx=Math.cos(ang)*rad, skz=Math.sin(ang)*rad;
    var shh=40+((sk*53)%86), sw=15+((sk*29)%20);
    var hz=0.30+((sk*17)%10)/70;
    /* the distant towers had no facade texture at all, so one of them read as a flat grey slab
       rising out of the skyline behind a speaker's head. give them a window material, and alternate
       it so the skyline is not one wall. */
    addBox(skx,shh/2,skz,sw,shh,sw,hz*0.94,hz*1.0,hz*1.14,0.05,0,(sk%2)?TEXID.facadeA:TEXID.facadeB);
    if(sk%3===0)addBox(skx,shh+3.5,skz,sw*0.35,7,sw*0.35,hz*0.9,hz*0.97,hz*1.1,0.05);
  }
  /* ---- trees ---- */
  yield .73;
  try{window.GTA_TREES=trees;}catch(e){}
  try{window.GTA_APTS=apartments;}catch(e){}
  for(var t3=0;t3<trees.length;t3++){
    var tr=trees[t3], s=tr.s;
    var kind=(t3*7+((tr.x*13+tr.z*29)|0))%4; if(kind<0)kind+=4;
    var tk=[0.33,0.25,0.17];
    if(kind===0){            /* round leafy tree */
      addBox(tr.x,0.16+1.0*s,tr.z,0.30*s,2.0*s,0.30*s,tk[0],tk[1],tk[2],0.02,0,TEXID.wood);
      addFoliage(tr.x,0.16+2.35*s,tr.z,3.2*s,2.2*s,[0.86,0.95,0.80]);
      addFoliage(tr.x,0.16+3.05*s,tr.z,2.6*s,1.9*s,[0.90,0.98,0.82]);
      addFoliage(tr.x,0.16+3.65*s,tr.z,1.8*s,1.4*s,[0.94,1.02,0.86]);
    }else if(kind===1){      /* tall slim tree */
      addBox(tr.x,0.16+1.4*s,tr.z,0.26*s,2.8*s,0.26*s,0.30,0.23,0.16,0.02,0,TEXID.wood);
      addFoliage(tr.x,0.16+3.15*s,tr.z,2.6*s,2.2*s,[0.80,0.92,0.74]);
      addFoliage(tr.x,0.16+4.10*s,tr.z,2.2*s,1.9*s,[0.86,0.97,0.78]);
      addFoliage(tr.x,0.16+4.90*s,tr.z,1.5*s,1.3*s,[0.90,1.00,0.82]);
    }else if(kind===2){      /* wide shade tree */
      addBox(tr.x,0.16+0.95*s,tr.z,0.36*s,1.9*s,0.36*s,0.34,0.26,0.18,0.02,0,TEXID.wood);
      addFoliage(tr.x,0.16+2.25*s,tr.z,3.4*s,2.2*s,[0.72,0.88,0.56]);
      addFoliage(tr.x,0.16+2.95*s,tr.z,3.0*s,1.9*s,[0.78,0.93,0.60]);
      addFoliage(tr.x,0.16+3.45*s,tr.z,2.2*s,1.4*s,[0.84,0.97,0.66]);
    }else{                   /* conifer */
      addBox(tr.x,0.16+0.7*s,tr.z,0.26*s,1.4*s,0.26*s,0.30,0.23,0.16,0.02,0,TEXID.wood);
      addFoliage(tr.x,0.16+1.65*s,tr.z,2.6*s,1.7*s,[0.62,0.82,0.66]);
      addFoliage(tr.x,0.16+2.50*s,tr.z,2.2*s,1.5*s,[0.58,0.79,0.62]);
      addFoliage(tr.x,0.16+3.35*s,tr.z,1.7*s,1.2*s,[0.66,0.86,0.68]);
      addFoliage(tr.x,0.16+4.10*s,tr.z,1.1*s,0.9*s,[0.72,0.90,0.72]);
    }
  }
  /* ---- sidewalk trees on some blocks ---- */
  for(var b2=0;b2<24;b2++){
    var cx2=blkC((wrnd()*(GRID-1))|0), cz2=blkC((wrnd()*(GRID-1))|0);
    var side=((wrnd()*4)|0);
    var ex=cx2+rndW(-BLK/2+2,BLK/2-2), ez=cz2+rndW(-BLK/2+2,BLK/2-2);
    if(side===0)ez=cz2-BLK/2+1.6; else if(side===1)ez=cz2+BLK/2-1.6;
    else if(side===2)ex=cx2-BLK/2+1.6; else ex=cx2+BLK/2-1.6;
    if(nearSignal(ex,ez))continue;
    var s3=rndW(0.7,1.0);
    addBox(ex,0.16+1.0*s3,ez,0.26*s3,2.0*s3,0.26*s3,0.33,0.24,0.16,0.02,0,TEXID.wood);
    addFoliage(ex,0.16+2.45*s3,ez,2.5*s3,2.0*s3);
    addFoliage(ex,0.16+3.25*s3,ez,1.7*s3,1.5*s3);
  }
  /* ---- sea + corniche on the east edge ---- */
  var seaX=SPAN+76, seaW=1500;   /* the sheet used to end 520 m out and the cut showed as a white strip at the horizon */
  addBox(seaX+seaW/2,-0.16,0,seaW,0.5,SPAN*2+340,0.09,0.34,0.55,0.75);
  addBox(seaX+seaW/2,-0.02,0,seaW,0.12,SPAN*2+340,0.13,0.42,0.62,0.65);
  addBox(seaX-14,-0.05,0,34,0.24,SPAN*2+340,1.0,0.96,0.86,0.05,0,TEXID.sand);
  /* a small pier he can walk out on, and the only place the sea stops being a wall. it sits
     between two of the sailboats (those run every 48 m from z=-354) so it does not cut through
     one, and its outer end is where the boat is moored. */
  var pierX0=seaX-8, pierX1=seaX+11, pierZ0=-190, pierZ1=-182;
  addBox((pierX0+pierX1)/2,0.30,(pierZ0+pierZ1)/2,(pierX1-pierX0),0.44,8.0,0.62,0.55,0.44,0.05,0,TEXID.wood);
  addBox((pierX0+pierX1)/2,0.55,(pierZ0+pierZ1)/2,(pierX1-pierX0)-0.6,0.06,7.4,0.72,0.64,0.50,0.05,0,TEXID.wood);
  for(var pp=0;pp<4;pp++){
    var ppx=pierX0+1.4+pp*5.0;
    addBox(ppx,-0.45,pierZ0+0.8,0.30,1.7,0.30,0.42,0.32,0.22,0.02,0,TEXID.wood);
    addBox(ppx,-0.45,pierZ1-0.8,0.30,1.7,0.30,0.42,0.32,0.22,0.02,0,TEXID.wood);
  }
  DECKS.push({x0:pierX0,x1:pierX1,z0:pierZ0,z1:pierZ1,y:0.52});
  for(var pw=0;pw<26;pw++){
    var pz=-SPAN+30+pw*(SPAN*2-60)/25;
    var px2=seaX-30+rndW(-2,2);
    var hh2=rndW(3.0,3.9);
    addBox(px2,0.16+hh2*0.5,pz,0.40,hh2,0.40,0.44,0.33,0.22,0.03);
    /* fronds: thin boxes fanned around the crown */
    for(var fr=0;fr<5;fr++){
      var aa=fr*1.2566+rndW(-0.2,0.2);
      var fx=px2+Math.sin(aa)*1.05, fz=pz+Math.cos(aa)*1.05;
      addBox(fx,0.16+hh2+0.10,fz,2.5,0.20,0.72,0.20,0.46,0.24,0.05,aa);
      addBox(px2+Math.sin(aa)*0.45,0.16+hh2+0.34,pz+Math.cos(aa)*0.45,1.5,0.18,0.55,0.24,0.52,0.27,0.05,aa);
    }
    addBox(px2,0.16+hh2+0.12,pz,0.8,0.4,0.8,0.32,0.42,0.22,0.04);
  }
  /* ---- central plaza with a fountain ---- */
  var plx=blkC(4), plz=blkC(4);
  /* plaza slab is emitted in the ground pre-pass above, before any building */
  addBox(plx,0.9,plz,9.0,1.6,9.0,0.70,0.70,0.72,0.15);
  addBox(plx,1.9,plz,7.2,0.5,7.2,0.30,0.55,0.68,0.5);
  addBox(plx,2.9,plz,1.0,1.8,1.0,0.82,0.82,0.84,0.2);
  addBox(plx,3.9,plz,2.6,0.3,2.6,0.36,0.62,0.72,0.4);
  addCol(plx,plz,9.0,9.0);
  yield .86;
  /* ---- the city does not end: outer rings of blocks, then a hazy skyline ---- */
  (function(){
    /* green belt between the last real block and the ring road */
    var belt=SPAN+8, bw=64;
    addBox(0,0.02, belt+bw/2, SPAN*2+240, 0.20, bw, 0.52,0.66,0.42,0.03,0,TEXID.grass);
    addBox(0,0.02,-belt-bw/2, SPAN*2+240, 0.20, bw, 0.52,0.66,0.42,0.03,0,TEXID.grass);
    addBox( belt+bw/2,0.02,0, bw, 0.20, SPAN*2+240, 0.52,0.66,0.42,0.03,0,TEXID.grass);
    addBox(-belt-bw/2,0.02,0, bw, 0.20, SPAN*2+240, 0.52,0.66,0.42,0.03,0,TEXID.grass);
    /* ---- the desert is not city ----
       the outer ring, the far-edge wall and the far skyline all ran a full circle, so they were
       built straight through the sand: from the dunes he stood 120 m from a 52 m wall of city
       blocks that filled the sky, and the ring buildings reached 300 m past the city edge into
       the desert. anything the city builds south of its own last block is skipped, so the desert
       ends on sand and the city sits back on the horizon where it belongs. */
    function inDesertGap(x,z){return z<-410&&z>-905&&Math.abs(x)<1040;}
    // Keep the seeded random stream, but clear the east bank and offshore lots.
    outerCity=true;
    var seaX2=SPAN+76;
    /* layer 7: pipes and cables. a building is a plain box until something runs up and across
       it: a downpipe in the corner, the service cable along the front, the junction box where
       they meet, and an air-conditioner hung on the wall. four small boxes per building, and
       the facade stops reading as a slab. */
    function addServiceRun(px,pz,w,d,h){
      var mx=px+w/2-0.22;
      addBox(mx,h*0.5,pz+d/2-0.10,0.16,h-0.6,0.16,0.44,0.45,0.47,0.35,0,TEXID.metal);
      addBox(px,h*0.62,pz+d/2+0.09,w*0.92,0.07,0.07,0.26,0.26,0.27,0.20,0,TEXID.metal);
      addBox(mx,h*0.62,pz+d/2+0.14,0.42,0.52,0.22,0.50,0.50,0.48,0.30,0,TEXID.metal);
      addBox(px+w*0.16,h*0.30,pz+d/2+0.14,0.60,0.42,0.30,0.62,0.62,0.60,0.25,0,TEXID.metal);
    }
    function outerBuilding(px,pz,ring){
      var w=rndW(13,22), d=rndW(13,22);
      var h=(ring<=1?rndW(10,34):rndW(8,26));
      if(wrnd()<0.10)h+=rndW(10,26);
      var glass=wrnd()<0.30;
      var col=glass?pick(GLASS):pick(PAL);
      addBox(px,0.16+h/2,pz,w,h,d,col[0],col[1],col[2],glass?0.32:0.05,0,glass?TEXID.office:(wrnd()<0.5?TEXID.facadeA:TEXID.facadeB));
      addBox(px,0.16+h+0.35,pz,w+0.9,0.7,d+0.9,col[0]*0.7,col[1]*0.7,col[2]*0.72,0.06);
      addServiceRun(px,pz,w,d,h);
      addCol(px,pz,w+0.4,d+0.4);
    }
    /* ground pass for the outer ring first: a slab painted after a neighbouring block's
       buildings put a 0.16 m light sliver across distant facades - the dashed sparkle line.
       addBox does not touch rndW(), so splitting the loop leaves the city layout identical. */
    if(SKIPQ!==5)for(var gx=-2;gx<=GRID+1;gx++)for(var gz=-2;gz<=GRID+1;gz++){
      if(gx>=0&&gx<=GRID-2&&gz>=0&&gz<=GRID-2)continue;
      var gcx=blkC(gx), gcz=blkC(gz);
      if(Math.abs(gcx)>SPAN+300||Math.abs(gcz)>SPAN+300)continue;
      if(inDesertGap(gcx,gcz))continue;
      addBox(gcx,0.05,gcz,BLK,0.22,BLK,0.88,0.87,0.84,0.08,0,TEXID.pavement);
    }
    for(var bx=-2;bx<=GRID+1;bx++)for(var bz=-2;bz<=GRID+1;bz++){
      if(bx>=0&&bx<=GRID-2&&bz>=0&&bz<=GRID-2)continue;
      var cx=blkC(bx), cz=blkC(bz);
      if(Math.abs(cx)>SPAN+300||Math.abs(cz)>SPAN+300)continue;
      if(inDesertGap(cx,cz))continue;
      var ring=Math.min(Math.abs(bx-5.5),Math.abs(bz-5.5));
      for(var q=0;q<4;q++){
        var px=cx+rndW(-BLK/2+6,BLK/2-6), pz=cz+rndW(-BLK/2+6,BLK/2-6);
        if(Math.abs(px)>seaX2-14)continue;                     /* that side is water */
        if(Math.abs(Math.abs(px)-426)<20||Math.abs(Math.abs(pz)-426)<20)continue;  /* keep the ring road clear */
        if(pz>410&&(Math.abs(px-52)<17||Math.abs(px+52)<17))continue;              /* keep the two ramp runs clear */
        outerBuilding(px,pz,ring);
      }
    }
    /* a continuous wall of blocks at the far edge, so the stop is always a building */
    for(var ai=0;ai<180;ai++){
      var a2=ai/180*6.2832;
      var rr2=566+Math.sin(a2*7.0)*10+Math.sin(a2*3.0)*14;
      var wx=Math.sin(a2)*rr2, wz=Math.cos(a2)*rr2;
      if(Math.abs(wx)>seaX2-6)continue;
      if(inDesertGap(wx,wz))continue;
      var ww=rndW(20,30), wd=rndW(20,30), wh=rndW(16,52);
      var cc2=pick(PAL);
      addBox(wx,0.16+wh/2,wz,ww,wh,wd,cc2[0],cc2[1],cc2[2],0.05,0,wrnd()<0.4?TEXID.facadeA:TEXID.facadeB);
      addBox(wx,0.16+wh+0.4,wz,ww+1.0,0.8,wd+1.0,cc2[0]*0.72,cc2[1]*0.72,cc2[2]*0.74,0.06);
      addServiceRun(wx,wz,ww,wd,wh);
      addCol(wx,wz,ww,wd);
    }
    /* far skyline: soft silhouettes so the eye reads more city */
    for(var si=0;si<130;si++){
      var ang=wrnd()*6.2832, rad=620+wrnd()*820;
      var sx2=Math.sin(ang)*rad, sz2=Math.cos(ang)*rad;
      if(Math.abs(sx2)>seaX2+120&&Math.abs(sz2)<SPAN*2)continue;
      if(inDesertGap(sx2,sz2))continue;
      var sw=rndW(26,70), sh2=rndW(26,110);
      var k=0.52+wrnd()*0.12;
      addBox(sx2,0.16+sh2/2,sz2,sw,sh2,rndW(26,70),k*0.86,k*0.90,k*0.98,0.02);
    }
  })();
  /* ---- ring road: elevated loop round the city, ramps, pillars, and a bridge over the water ---- */
  yield .95;
  outerCity=false;
  __RINGBUILD=true;
  (function(){
    var RY=7.8, RWd=13, hw=RWd/2, R=SPAN+30;
    function parapets(cx,cz,w,d){
      if(w>=d){
        addBox(cx,RY+0.55,cz-d/2+0.30,w,1.10,0.60,0.74,0.75,0.77,0.12);
        addBox(cx,RY+0.55,cz+d/2-0.30,w,1.10,0.60,0.74,0.75,0.77,0.12);
        addBox(cx,RY+1.16,cz-d/2+0.30,w,0.14,0.72,0.90,0.90,0.88,0.20);
        addBox(cx,RY+1.16,cz+d/2-0.30,w,0.14,0.72,0.90,0.90,0.88,0.20);
      }else{
        addBox(cx-w/2+0.30,RY+0.55,cz,0.60,1.10,d,0.74,0.75,0.77,0.12);
        addBox(cx+w/2-0.30,RY+0.55,cz,0.60,1.10,d,0.74,0.75,0.77,0.12);
        addBox(cx-w/2+0.30,RY+1.16,cz,0.72,0.14,d,0.90,0.90,0.88,0.20);
        addBox(cx+w/2-0.30,RY+1.16,cz,0.72,0.14,d,0.90,0.90,0.88,0.20);
      }
    }
    function pillar(px,pz){
      addBox(px,RY/2,pz,1.5,RY,1.5,0.70,0.69,0.66,0.10);
      addBox(px,0.55,pz,2.6,1.1,2.6,0.62,0.61,0.58,0.08);
      addBox(px,RY-0.9,pz,2.4,0.8,2.4,0.68,0.67,0.64,0.10);
    }
    function deckFlat(cx,cz,w,d){
      addBox(cx,RY-0.40,cz,w,0.80,d,0.34,0.35,0.38,0.20,0,TEXID.asphalt);
      DECKS.push({x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2,y:RY});
      parapets(cx,cz,w,d);
      var long=Math.max(w,d), n=Math.max(1,Math.round(long/30));
      for(var i=0;i<=n;i++){
        var t=i/n;
        if(w>=d)pillar(cx-w/2+w*t,cz);
        else pillar(cx,cz-d/2+d*t);
      }
    }
    var len=R*2+RWd;
    deckFlat(0, R, len, RWd);
    deckFlat(0,-R, len, RWd);
    deckFlat( R,0, RWd, len);
    deckFlat(-R,0, RWd, len);
    /* two ramps up onto the ring, south side, one each way */
    function ramp(cx,z0,z1,dir){
      /* ONE tilted slab, not a stack of steps. the steps were 60 boxes each 13 cm above the last,
         so from the road the ramp read as a staircase even though the car drove a smooth slope
         underneath - what he saw and what he drove were two different surfaces. a box pitched
         about x has a genuinely sloped top face, so now they are the same surface, and it costs
         60 boxes less. the deck height the physics uses is unchanged. */
      var steps=60, span=(z1-z0)/steps;
      var yLo=0.2, yHi=RY, L=Math.abs(z1-z0);
      var aSlope=Math.atan2(yHi-yLo,L);
      var rx=(dir>0?-aSlope:aSlope);
      var yMid=(yLo+yHi)*0.5, zMid=(z0+z1)*0.5;
      STATIC.box(cx,yMid-0.35,zMid,RWd,0.7,L,0,0.34,0.35,0.38,0.20,rx,TEXID.asphalt);
      var lo=Math.min(z0,z1), hi=Math.max(z0,z1);
      DECKS.push({x0:cx-hw,x1:cx+hw,z0:lo,z1:hi,y0:0.2,y1:RY,ramp:dir<0?'-z':'+z'});
      /* rails along the ramp */
      var rr=Math.max(Math.abs(hi-lo),1);
      for(var k=0;k<steps;k++){
        var zz2=z0+span*(k+0.5);
        var yy2=0.2+(RY-0.2)*((k+0.5)/steps);
        if(dir<0)yy2=0.2+(RY-0.2)*(1-(k+0.5)/steps);
        /* a guardrail, not a slab: two galvanised beams on posts, with the post showing between
           them. the old rail was one 1.1 m solid wall of box per step, which read as a concrete
           block from the road. the footprint is the same, so nothing that leans on it changes. */
        /* the beams are two long pitched boxes per side, so the rail follows the slope as one
           straight line instead of stepping with it. the posts below still follow the height. */
        if(k===0){
          for(var sd=-1;sd<=1;sd+=2){
            /* layer 5: the rail carries the galvanised metal tile, so it weathers where it is
               actually seen - rust bleeding down the beam instead of a flat grey bar. */
            STATIC.box(cx+sd*(hw-0.34),yMid+0.80,zMid,0.13,0.26,L,0,0.80,0.82,0.85,0.40,rx,undefined,TEXID.metal);
            STATIC.box(cx+sd*(hw-0.34),yMid+0.44,zMid,0.11,0.20,L,0,0.74,0.76,0.79,0.35,rx,undefined,TEXID.metal);
          }
        }
        if((k%2)===0){
          addBox(cx-hw+0.34,yy2+0.47,zz2,0.17,0.94,0.17,0.56,0.58,0.61,0.20,0,TEXID.metal);
          addBox(cx+hw-0.34,yy2+0.47,zz2,0.17,0.94,0.17,0.56,0.58,0.61,0.20,0,TEXID.metal);
        }
      }
    }
    /* ONE slip road, and it is both the way on and the way off: 13 m wide, two lanes, the climb
       on one side and the descent on the other, with the through road carrying on past its foot.
       there used to be two ramps on this side - one of them built with its slope inverted, so it
       rose away from the ring and ended 7.8 m up in open air with nothing to drive onto. */
    /* the slip climbs from the city's own last street up to the deck, so it starts where he can
       reach it. the old ramp started 60 m out in open ground with no road to it, which is why he
       could not find a way on; the other one was built upside down and rose away from the ring.
       one slip, two lanes: up on one side, down on the other. */
    ramp(52, SPAN, R-RING_HW, +1);
    /* the kerb line at its foot, where it meets the street, so the join reads as a junction */
    addBox(52,0.55,SPAN-0.4,RWd+1.6,1.0,1.2,0.72,0.73,0.75,0.12);
    /* bridge out over the water on the east side, with two towers and cables */
    var bx0=R+hw, bx1=R+hw+240, bmid=(bx0+bx1)/2;
    addBox(bmid,RY-0.40,0,bx1-bx0,0.80,RWd,0.34,0.35,0.38,0.22,0,TEXID.asphalt);
    DECKS.push({x0:bx0,x1:bx1,z0:-hw,z1:hw,y:RY});
    parapets(bmid,0,bx1-bx0,RWd);
    for(var tw=0;tw<2;tw++){
      var tx2=bx0+60+tw*(bx1-bx0-120);
      addBox(tx2,RY+13,-hw-1.2,3.2,26,3.2,0.80,0.80,0.78,0.10);
      addBox(tx2,RY+13, hw+1.2,3.2,26,3.2,0.80,0.80,0.78,0.10);
      /* the bridge towers stand in the water, so they are the one thing a boat has to steer
         round: the boat's own physics reads this list. the deck above is 26 m up and a boat
         passes under it. */
      window.BOAT_OBSTACLES=window.BOAT_OBSTACLES||[];
      window.BOAT_OBSTACLES.push({x:tx2,z:-hw-1.2,r:2.7},{x:tx2,z:hw+1.2,r:2.7});
      addBox(tx2,RY+26.4,0,3.6,1.4,RWd+3.4,0.86,0.85,0.82,0.10);
      for(var cb=1;cb<=9;cb++){
        addBox(tx2+cb*9,RY+26.0-cb*1.15,-hw-1.2,0.22,0.22,0.22,0.92,0.92,0.90,0.4);
        addBox(tx2+cb*9,RY+26.0-cb*1.15, hw+1.2,0.22,0.22,0.22,0.92,0.92,0.90,0.4);
      }
    }
    for(var pb=0;pb<6;pb++)pillar(bx0+20+pb*40,0);
  })();
  __RINGBUILD=false;
  /* upload moved to buildWorld: the desert is built after the city now, so the upload has to
     happen after both. Painter's order means whoever is added last paints on top, and the
     city's 4200x4200 base slab was painting over the whole desert. */
}

function makeBuilding(x,z,w,d,h,col,spec,glass){
  var base=0.16;
  var wallTex=glass?TEXID.office:(wrnd()<0.5?TEXID.facadeA:TEXID.facadeB);
  addBox(x,base+0.01,z,w+3.2,0.05,d+3.2,0.30,0.31,0.33,0.02);
  addBox(x,base+0.03,z,w+1.4,0.05,d+1.4,0.22,0.23,0.25,0.02);
  /* podium / ground floor */
  addBox(x,base+2.2,z,w+0.9,4.4,d+0.9,col[0]*0.82,col[1]*0.82,col[2]*0.84,spec+0.06,0,wallTex);
  /* street level: shopfront band on some buildings, plain wall + door on the rest */
  if(wrnd()<0.62){
    addBox(x,base+1.55,z,w+1.06,3.1,d+1.06,1.0,1.0,1.0,0.22,0,TEXID.shop);
    /* signboard over the shopfront on the two street-facing sides */
    var T=1/0.34, SW=2.9, SH=0.9, SY=base+3.72;
    var sx=Math.round((x-SW/2)/T)*T+SW/2;
    var sz=Math.round((z-SW/2)/T)*T+SW/2;
    var sbN=22+((wrnd()*6)|0), sbR=sbN+10;   /* +10 = rotated twin, world UVs flip half the faces */
    addBox(sx,SY,z+d/2+0.60,SW,SH,0.14,1,1,1,0.35,0,sbN);
    addBox(sx,SY,z-d/2-0.60,SW,SH,0.14,1,1,1,0.35,0,sbN);
    addBox(x+w/2+0.60,SY,sz,0.14,SH,SW,1,1,1,0.35,0,sbN);
    addBox(x-w/2-0.60,SY,sz,0.14,SH,SW,1,1,1,0.35,0,sbN);
  }else{
    addBox(x,base+1.55,z,w+0.94,3.1,d+0.94,col[0]*0.94,col[1]*0.94,col[2]*0.94,spec+0.04,0,glass?TEXID.office:TEXID.facadeB);
    /* entrance: recessed door + canopy */
    var dz2=(wrnd()<0.5?-1:1)*(d/2+0.5);
    addBox(x+ (wrnd()-0.5)*w*0.3,base+1.15,z+dz2,2.2,2.3,0.16,0.16,0.18,0.22,0.35,0,TEXID.dark);
    addBox(x,base+2.45,z+dz2*1.03,3.2,0.16,1.2,0.30,0.33,0.38,0.3);
  }
  var segs=Math.max(2,Math.min(6,Math.round(h/9)));
  var y=base+4.4, rem=h-4.4;
  /* real windows on every building: the old cut-off at +/-340 left the outer ring as plain
     banded slabs, which is the ribbon he saw straight down the avenue. Far ones get wider
     spacing so the box count stays sane. */
  var farB=(Math.abs(x)>300||Math.abs(z)>300);
  var winOn=true;
  for(var s=0;s<segs;s++){
    var sh=rem/segs;
    var f=0.92+((s%2)?0.0:0.10)+s*0.012;
    addBox(x,y+sh/2,z,w,sh,d,col[0]*f,col[1]*f,col[2]*f,spec,0,wallTex);
    /* curtain-wall mullion line on the glass towers */
    if(glass){
      addBox(x,y+sh,z,w+0.10,0.07,d+0.10,0.60,0.66,0.74,0.5);
    }
    y+=sh;
  }
  /* parapet: a proper roofline instead of a flat cut. Only on the buildings he can get
     close to: a 1 m roofline detail is invisible past ~150 m but costs verts every frame */
  var nearB=(Math.abs(x)<230&&Math.abs(z)<230);
  if(h>9&&nearB){
    var pc2=col[0]*0.80,pc3=col[1]*0.80,pc4=col[2]*0.82;
    addBox(x,y+0.55,z+d/2,w+0.3,1.1,0.30,pc2,pc3,pc4,spec);
    addBox(x,y+0.55,z-d/2,w+0.3,1.1,0.30,pc2,pc3,pc4,spec);
    addBox(x+w/2,y+0.55,z,0.30,1.1,d+0.3,pc2,pc3,pc4,spec);
    addBox(x-w/2,y+0.55,z,0.30,1.1,d+0.3,pc2,pc3,pc4,spec);
  }
  /* corner pilasters give the tower an edge instead of a flat slab */
  if(h>12&&nearB){
    var pw2=0.55, ph2=h-base-1.0, py2=base+ph2/2;
    var cxx=[-1,1], czz=[-1,1];
    for(var ix=0;ix<2;ix++)for(var iz=0;iz<2;iz++){
      addBox(x+cxx[ix]*(w/2+pw2/2-0.12),py2,z+czz[iz]*(d/2+pw2/2-0.12),pw2,ph2,pw2,
        col[0]*0.88,col[1]*0.88,col[2]*0.90,spec+0.05);
    }
  }
  /* roof */
  addBox(x,y+0.5,z,w+1.0,1.0,d+1.0,col[0]*0.72,col[1]*0.72,col[2]*0.74,spec,0,TEXID.roof);
  if(wrnd()<0.6){
    addBox(x+rndW(-w/4,w/4),y+1.9,z+rndW(-d/4,d/4),rndW(2,4),rndW(1.4,2.6),rndW(2,4),
      col[0]*0.60,col[1]*0.60,col[2]*0.62,spec);
  }
  if(wrnd()<0.35){
    addBox(x+rndW(-w/4,w/4),y+2.4,z+rndW(-d/4,d/4),1.6,2.4,1.6,0.62,0.60,0.56,0.1);
  }
  addCol(x,z,w+0.9,d+0.9);
  return {x:x,z:z,w:w,d:d,h:h};
}

function faceOut(lx2,lz2){
  /* door faces the block edge: pick x side or z side */
  if(wrnd()<0.5) return {nx:(lx2===0?-1:1),nz:0};
  return {nx:0,nz:(lz2===0?-1:1)};
}
/* sloped striped awning: (wx,wy,wz) = wall attachment point, n = facade normal */
function addAwning(wx,wy,wz,nx,nz,width,out,col){
  var tilt=0.42, sa=Math.sin(tilt), ca=Math.cos(tilt);
  var ry = nx>0?Math.PI/2:(nx<0?-Math.PI/2:(nz>0?0:Math.PI));
  var cr=0.55+0.45*col[0], cg=0.55+0.45*col[1], cb=0.55+0.45*col[2];
  var cx=wx+nx*(out*0.5*ca), cz=wz+nz*(out*0.5*ca), cy=wy-out*0.5*sa;
  STATIC.box(cx,cy,cz,width,0.14,out,ry,cr,cg,cb,0.12,tilt,TEXID.awning);
  var ex=wx+nx*(out*ca), ez=wz+nz*(out*ca), ey=wy-out*sa;
  STATIC.box(ex,ey-0.20,ez,width,0.40,0.13,ry,cr,cg,cb,0.12,0,TEXID.awning);
  /* two support struts so it doesn't read as a floating plank */
  var pxx=nx!==0?0:1, pzz=nx!==0?1:0;
  for(var i=-1;i<=1;i+=2){
    STATIC.box(wx+nx*(out*0.55*ca)+pxx*i*width*0.44, wy-out*0.55*sa-0.30,
               wz+nz*(out*0.55*ca)+pzz*i*width*0.44,
               pxx?0.07:0.07, 0.60, 0.07, ry,0.30,0.32,0.34,0.4,0);
  }
}
function makeShop(pk,lotx,lotz,lx2,lz2,key){
  var f=faceOut(lx2,lz2);
  var col=SHOP_COLORS[key]||[0.9,0.7,0.3];
  /* stable per-shop variation (same every load, from the lot key) so two shops of the same
     kind do not read as clones of each other */
  var hv=0;for(var hi=0;hi<pk.length;hi++)hv=(hv*31+pk.charCodeAt(hi))%997;
  var pt=[0.885+(hv%5)*0.015,0.855+((hv>>2)%5)*0.013,0.795+((hv>>3)%6)*0.012];
  var h=9.5+(hv%3)*0.7,w=16,d=14,base=0.16;
  /* main body: neutral plaster, tinted per shop */
  addBox(lotx,base+h/2+0.9,lotz,w,h-1.8,d,pt[0],pt[1],pt[2],0.05,0,TEXID.facadeB);
  /* ground floor shell */
  addBox(lotx,base+1.9,lotz,w+0.5,3.8,d+0.5,pt[0]+0.04,pt[1]+0.04,pt[2]+0.05,0.06);
  /* storefront glass */
  addBox(lotx,base+1.7,lotz,w+0.7,2.5,d+0.7,0.34,0.43,0.52,0.85);
  /* coloured fascia band, broken into bays by pilasters and carrying a real signboard on
     the street face: as one unbroken box it read as a ribbon stretched across the street */
  addBox(lotx,base+3.6,lotz,w+0.85,0.76,d+0.85,col[0],col[1],col[2],0.15);
  var nearS=(Math.abs(lotx)<230&&Math.abs(lotz)<230);
  (function(){
    var fcd=[col[0]*0.62,col[1]*0.62,col[2]*0.64], u,t3;
    for(t3=-1;t3<=1;t3+=2){
      for(u=-w/2+1.1;nearS&&u<=w/2-1.1;u+=3.4)
        addBox(lotx+u,base+3.58,lotz+t3*(d/2+0.45),0.30,1.02,0.16,fcd[0],fcd[1],fcd[2],0.22);
    }
    for(t3=-1;t3<=1;t3+=2){
      for(u=-d/2+1.1;nearS&&u<=d/2-1.1;u+=3.4)
        addBox(lotx+t3*(w/2+0.45),base+3.58,lotz+u,0.16,1.02,0.30,fcd[0],fcd[1],fcd[2],0.22);
    }
    /* pale signboard panels on every face, two per side, plus a shadow lip under the band:
       one coloured strip across a 16 m front read as a ribbon stuck across the street, so
       the band is now mostly pale board with the colour showing between the panels */
    var pans=nearS?[-4.2,4.2]:[0],pi2,po;
    for(pi2=0;pi2<2;pi2++){
      po=pans[pi2];
      addBox(lotx+po,base+3.58,lotz+d/2+0.52,5.0,0.64,0.10,0.96,0.95,0.90,0.30);
      addBox(lotx+po,base+3.58,lotz-d/2-0.52,5.0,0.64,0.10,0.96,0.95,0.90,0.30);
      addBox(lotx+w/2+0.52,base+3.58,lotz+po,0.10,0.64,5.0,0.96,0.95,0.90,0.30);
      addBox(lotx-w/2-0.52,base+3.58,lotz+po,0.10,0.64,5.0,0.96,0.95,0.90,0.30);
      addBox(lotx+po,base+3.58,lotz+d/2+0.47,5.4,0.78,0.08,col[0]*0.72,col[1]*0.72,col[2]*0.76,0.25);
      addBox(lotx+po,base+3.58,lotz-d/2-0.47,5.4,0.78,0.08,col[0]*0.72,col[1]*0.72,col[2]*0.76,0.25);
      addBox(lotx+w/2+0.47,base+3.58,lotz+po,0.08,0.78,5.4,col[0]*0.72,col[1]*0.72,col[2]*0.76,0.25);
      addBox(lotx-w/2-0.47,base+3.58,lotz+po,0.08,0.78,5.4,col[0]*0.72,col[1]*0.72,col[2]*0.76,0.25);
    }
    addBox(lotx,base+3.16,lotz+d/2+0.45,w+0.86,0.10,0.10,0.15,0.16,0.17,0.05);
    addBox(lotx,base+3.16,lotz-d/2-0.45,w+0.86,0.10,0.10,0.15,0.16,0.17,0.05);
    addBox(lotx+w/2+0.45,base+3.16,lotz,0.10,0.10,d+0.86,0.15,0.16,0.17,0.05);
    addBox(lotx-w/2-0.45,base+3.16,lotz,0.10,0.10,d+0.86,0.15,0.16,0.17,0.05);
  })();
  /* storefront variety: some shops get mullion posts across the glazing, some a dark plinth
     at the sill, some plain glass; and the upper floor either small panes with shutters or
     wide panes without */
  (function(){
    var av=hv%3, u2;
    if(av===0){
      if(f.nx!==0){
        for(u2=-w/2+2.0;u2<=w/2-2.0;u2+=2.7)
          addBox(lotx+f.nx*(w/2+0.42),base+1.75,lotz+u2,0.13,2.45,0.22,0.40,0.42,0.46,0.35);
      }else{
        for(u2=-d/2+2.0;u2<=d/2-2.0;u2+=2.7)
          addBox(lotx+u2,base+1.75,lotz+f.nz*(d/2+0.42),0.22,2.45,0.13,0.40,0.42,0.46,0.35);
      }
    }else if(av===1){
      if(f.nx!==0){
        addBox(lotx+f.nx*(w/2+0.44),base+0.72,lotz,0.16,0.55,d-1.2,0.34,0.36,0.40,0.30);
      }else{
        addBox(lotx,base+0.72,lotz+f.nz*(d/2+0.44),w-1.2,0.55,0.16,0.34,0.36,0.40,0.30);
      }
    }
  })();
  /* upper floor windows come from the facade texture now: the per-pane boxes here were
     the other half of the vertex jump */
  /* roof trim */
  addBox(lotx,base+h+0.35,lotz,w+0.8,0.7,d+0.8,0.68,0.66,0.62,0.05);
  /* door + awning on the outward face */
  var dx=lotx+f.nx*(w/2), dz=lotz+f.nz*(d/2);
  /* ---- shopfront dressing: everything sits proud of the glazed band ---- */
  var GF=(w+0.7)/2, O=GF-w/2;                 /* O = distance from dx to the glazed face */
  function sbx(off,thick,width,yy,hh,r,g,bb,sp,tx){
    if(f.nx!==0) addBox(dx+f.nx*off,yy,dz,thick,hh,width,r,g,bb,sp,0,tx);
    else addBox(dx,yy,dz+f.nz*off,width,hh,thick,r,g,bb,sp,0,tx);
  }
  /* metal surround, warm-lit glazed double door, threshold step */
  sbx(O+0.10,0.26,3.9,base+1.60,3.20,0.44,0.46,0.50,0.45,TEXID.metal);
  /* warm lit interior seen through the glass: bright emissive panel just inside the doorway */
  sbx(O-0.16,0.10,3.0,base+1.50,2.70,2.30,1.86,1.24,0.35);
  sbx(O-0.30,0.10,3.6,base+0.90,2.00,1.55,1.22,0.80,0.20);
  sbx(O+0.18,0.18,3.1,base+1.45,2.75,1.30,1.16,0.92,0.60,TEXID.door);
  sbx(O+0.34,0.95,3.5,base+0.13,0.13,0.66,0.64,0.60,0.10);
  /* lamp under the awning + warm spill on the pavement so the doorway reads as an opening */
  sbx(O+0.40,0.24,2.4,base+3.04,0.18,2.30,1.95,1.35,0.10);
  sbx(O+0.85,1.30,3.4,base+0.035,0.02,0.92,0.76,0.52,0.05);
  /* lit display windows either side of the door */
  for(var ws=-1;ws<=1;ws+=2){
    var wo=ws*4.5;
    /* lit back panel of the display window */
    if(f.nx!==0){
      addBox(dx+f.nx*(O+0.08),base+1.78,dz+wo,0.10,1.80,3.0,1.22,1.10,0.88,0.30,0,TEXID.shop);
      addBox(dx+f.nx*(O+0.17),base+2.70,dz+wo,0.16,0.14,3.2,col[0]*0.72,col[1]*0.72,col[2]*0.72,0.30);
      /* stocked shelves + mullions so it reads as goods from across the street */
      addBox(dx+f.nx*(O+0.02),base+0.96,dz+wo,0.14,0.10,2.9,0.30,0.28,0.26,0.06);
      addBox(dx+f.nx*(O+0.02),base+1.92,dz+wo,0.14,0.10,2.9,0.30,0.28,0.26,0.06);
      for(var gi=-1;gi<=1;gi++){
        var gc=GOODS[(Math.abs((wo*3+gi*7)|0))%GOODS.length];
        addBox(dx+f.nx*(O+0.04),base+1.24,dz+wo+gi*0.95,0.22,0.46,0.62,gc[0],gc[1],gc[2],0.10);
        var gc2=GOODS[(Math.abs((wo*5+gi*11)|0))%GOODS.length];
        addBox(dx+f.nx*(O+0.04),base+2.18,dz+wo+gi*0.95,0.22,0.42,0.58,gc2[0],gc2[1],gc2[2],0.10);
      }
      addBox(dx+f.nx*(O+0.20),base+1.78,dz+wo-0.52,0.10,1.80,0.09,0.22,0.24,0.26,0.20);
      addBox(dx+f.nx*(O+0.20),base+1.78,dz+wo+0.52,0.10,1.80,0.09,0.22,0.24,0.26,0.20);
      addBox(dx+f.nx*(O+0.20),base+1.78,dz+wo,0.10,0.09,3.0,0.22,0.24,0.26,0.20);
    }else{
      addBox(dx+wo,base+1.78,dz+f.nz*(O+0.08),3.0,1.80,0.10,1.22,1.10,0.88,0.30,0,TEXID.shop);
      addBox(dx+wo,base+2.70,dz+f.nz*(O+0.17),3.2,0.14,0.16,col[0]*0.72,col[1]*0.72,col[2]*0.72,0.30);
      addBox(dx+wo,base+0.96,dz+f.nz*(O+0.02),2.9,0.10,0.14,0.30,0.28,0.26,0.06);
      addBox(dx+wo,base+1.92,dz+f.nz*(O+0.02),2.9,0.10,0.14,0.30,0.28,0.26,0.06);
      for(var gj=-1;gj<=1;gj++){
        var gc3=GOODS[(Math.abs((wo*3+gj*7)|0))%GOODS.length];
        addBox(dx+wo+gj*0.95,base+1.24,dz+f.nz*(O+0.04),0.62,0.46,0.22,gc3[0],gc3[1],gc3[2],0.10);
        var gc4=GOODS[(Math.abs((wo*5+gj*11)|0))%GOODS.length];
        addBox(dx+wo+gj*0.95,base+2.18,dz+f.nz*(O+0.04),0.58,0.42,0.22,gc4[0],gc4[1],gc4[2],0.10);
      }
      addBox(dx+wo-0.52,base+1.78,dz+f.nz*(O+0.20),0.09,1.80,0.10,0.22,0.24,0.26,0.20);
      addBox(dx+wo+0.52,base+1.78,dz+f.nz*(O+0.20),0.09,1.80,0.10,0.22,0.24,0.26,0.20);
      addBox(dx+wo,base+1.78,dz+f.nz*(O+0.20),3.0,0.09,0.10,0.22,0.24,0.26,0.20);
    }
  }
  /* backlit sign box above the awning: flat colour panel (no lettering, so it reads clean from every side) */
  /* the sign panel is backlit: the part of its colour above white is kept out of the light
     multiply in the shader, so the panel keeps its colour after dark. at 1.55 the lit part was
     so small that every shop sign went flat and dark at night, which is what the night frame
     showed. 1.75 puts enough of it above white to read as a lit sign without turning the
     daytime signs into lamps. */
  var sgr=col[0]*1.75+0.14, sgg=col[1]*1.75+0.14, sgb=col[2]*1.75+0.14;
  if(f.nx!==0){
    addBox(dx+f.nx*(O+0.30),base+4.62,dz,0.22,1.30,5.60,sgr,sgg,sgb,0.55);
    addBox(dx+f.nx*(O+0.34),base+5.34,dz,0.26,0.12,5.80,1.6,1.6,1.6,0.6);
    addBox(dx+f.nx*(O+0.34),base+3.90,dz,0.26,0.12,5.80,1.6,1.6,1.6,0.6);
  }else{
    addBox(dx,base+4.62,dz+f.nz*(O+0.30),5.60,1.30,0.22,sgr,sgg,sgb,0.55);
    addBox(dx,base+5.34,dz+f.nz*(O+0.34),5.80,0.12,0.26,1.6,1.6,1.6,0.6);
    addBox(dx,base+3.90,dz+f.nz*(O+0.34),5.80,0.12,0.26,1.6,1.6,1.6,0.6);
  }
  /* layer 7: pipes and cables at the shopfront. the drainpipe runs the full height in the
     corner of the facade, and the service cable crosses the front above the sign, so the shop
     has something running over it instead of a clean edge. */
  sbx(O+0.18,0.07,w-0.9,base+3.34,0.07,0.26,0.26,0.27,0.20,TEXID.metal);
  /* the pipe was 14 cm of 0.44 grey on a wall of 0.86 plaster: from the street that is a
     seven-pixel line of the same tone as what is behind it, so the layer existed in the code and
     not on the screen. it is a dark zinc pipe now, wider, with a collar at each floor and a
     shadow it throws on the wall, so it reads as a pipe from the corner of the street. */
  (function(){
    var side=(f.nx!==0)?(dz-(w/2-0.35)):(dx-(w/2-0.35));
    var yh=(h-0.7);
    var pc=[0.235,0.245,0.270];
    if(f.nx!==0) addBox(dx+f.nx*(O+0.15),base+yh*0.5,side,0.19,yh,0.19,pc[0],pc[1],pc[2],0.45,0,TEXID.metal);
    else addBox(side,base+yh*0.5,dz+f.nz*(O+0.15),0.19,yh,0.19,pc[0],pc[1],pc[2],0.45,0,TEXID.metal);
    /* collars: one at each floor line, and the shoe where it meets the ground */
    for(var ci=0;ci<4;ci++){
      var cy=base+0.55+ci*(yh-1.0)/3;
      if(f.nx!==0) addBox(dx+f.nx*(O+0.15),cy,side,0.25,0.11,0.25,0.165,0.175,0.195,0.55,0,TEXID.metal);
      else addBox(side,cy,dz+f.nz*(O+0.15),0.25,0.11,0.25,0.165,0.175,0.195,0.55,0,TEXID.metal);
    }
    if(f.nx!==0) addBox(dx+f.nx*(O+0.15),base+0.14,side,0.30,0.28,0.30,0.155,0.165,0.185,0.50,0,TEXID.metal);
    else addBox(side,base+0.14,dz+f.nz*(O+0.15),0.30,0.28,0.30,0.155,0.165,0.185,0.50,0,TEXID.metal);
  })();
  /* layer 8: puddles. flat slabs lying on the ground in front of the shopfront, dark and glossy.
     the height is READ from groundY() rather than assumed: the first two attempts placed them at
     a guessed height and nothing showed in the frame, because a slab a few centimetres under the
     pavement is invisible. */
  (function(){
    var pud=[[2.4,-2.8,2.8,1.7],[4.0,1.6,2.2,1.3],[1.9,3.4,1.7,1.1]];
    for(var pi=0;pi<pud.length;pi++){
      var pu=pud[pi];
      var out=O+pu[0];
      var px=(f.nx!==0)?(dx+f.nx*out):(dx+pu[1]);
      var pz2=(f.nx!==0)?(dz+pu[1]):(dz+f.nz*out);
      var gy=groundY(px,pz2,base);
      /* each one is turned a little off the grid, so a row of them does not read as mats laid
         out square along the shopfront */
      var pa=0.18+((hv+pi*37)%100)/100*0.9;
      /* water, not a grey mat: darker and cooler than the pavement, so the slab reads as a
         hole in the ground with sky in it rather than as a tile laid on top. the gloss was
         already there at 0.95; what made them look like mats was the colour sitting almost
         on top of the pavement's own tone. */
      /* spec 320.95 is tile id 40 with 0.95 gloss: the tile id is the marker that tells the
         shader this face is water and takes the mirrored frame instead of the atlas */
      if(f.nx!==0) addBox(px,gy+0.015,pz2,pu[2],0.012,pu[3],0.11,0.14,0.20,320.95,pa);
      else addBox(px,gy+0.015,pz2,pu[3],0.012,pu[2],0.11,0.14,0.20,320.95,pa);
      PUDDLES.push([px,pz2]);
    }
    /* the shopfront puddles were two metres from the door, so a man driving the street never
       passed one and reported the reflection as missing. these two sit at the kerb and in the
       near lane where the car actually goes, so the first puddle is met within a minute of
       driving, not by hunting for it. */
    /* the shopfront puddles sat two metres from the door, so a man driving the street never
       passed one - which is why Ali reported the reflection as missing. this walks out from the
       facade until the ground is the ROAD, and puts a puddle in the lane where the car goes, so
       the first one is met within a minute of driving rather than by hunting for it. */
    var sideA=[-1.9,2.6];
    for(var ki=0;ki<sideA.length;ki++){
      var kt=-1, kkx=0, kkz=0;
      for(var t=5;t<=20;t+=0.5){
        var tx2=(f.nx!==0)?(dx+f.nx*(O+t)):(dx+sideA[ki]);
        var tz2=(f.nx!==0)?(dz+sideA[ki]):(dz+f.nz*(O+t));
        if(onRoad(tx2,tz2)){kt=t;kkx=tx2;kkz=tz2;break;}
      }
      if(kt<0)continue;
      var kw=(f.nx!==0)?[2.6,1.7]:[1.7,2.6];
      var ka=0.13+((hv+ki*53)%100)/100*1.2;
      addBox(kkx,0.015,kkz,kw[0],0.012,kw[1],0.11,0.14,0.20,320.95,ka);
      PUDDLES.push([kkx,kkz]);
    }
  })();
  /* sloped striped awning above the entrance */
  addAwning(dx+f.nx*(O+0.05),base+3.72,dz+f.nz*(O+0.05),f.nx,f.nz,5.0,1.85,col);
  addColOpen(lotx,lotz,w+0.6,d+0.6,f.nx,f.nz,3.6);
  var doorX=dx+f.nx*1.8, doorZ=dz+f.nz*1.8;
  var shObj={id:pk,key:key,x:doorX,z:doorZ,sx:dx+f.nx*1.2,sz:dz+f.nz*1.2,nx:f.nx,nz:f.nz,
    lx:dx+f.nx*1.4,ly:base+5.4,lz:dz+f.nz*1.4};
  shops.push(shObj);
  doorTriggers.push({x:dx+f.nx*0.1,z:dz+f.nz*0.1,r:1.15,kind:'shop',src:shObj});
}

