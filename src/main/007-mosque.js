/* ============================ mosque ============================ */
function makeMosque(pk,lotx,lotz,lx2,lz2){
  var f=faceOut(lx2,lz2);
  var w=17,d=15,h=8.6,base=0.16;
  var cream=[0.91,0.89,0.81], teal=[0.16,0.47,0.41], gold=[0.84,0.70,0.34];
  addBox(lotx,base+0.06,lotz,w+3.6,0.12,d+3.6,0.74,0.72,0.68,0.03);
  addBox(lotx,base+h/2,lotz,w,h,d,cream[0],cream[1],cream[2],0.06,0,TEXID.stone);
  addBox(lotx,base+h-0.5,lotz,w+0.25,0.45,d+0.25,gold[0],gold[1],gold[2],0.14);
  addBox(lotx,base+h+0.9,lotz,8.6,1.8,8.6,cream[0]*0.97,cream[1]*0.97,cream[2]*0.97,0.06);
  var rings=[[8.0,1.0],[6.9,0.9],[5.6,0.85],[4.2,0.8],[2.6,0.7]];
  var dy=base+h+1.9;
  for(var i=0;i<rings.length;i++){
    var k2=1+i*0.035;
    addBox(lotx,dy+rings[i][1]/2,lotz,rings[i][0],rings[i][1],rings[i][0],teal[0]*k2,teal[1]*k2,teal[2]*k2,0.42);
    dy+=rings[i][1];
  }
  addBox(lotx,dy+0.5,lotz,0.22,1.0,0.22,gold[0],gold[1],gold[2],0.4);
  addBox(lotx,dy+1.05,lotz,0.9,0.2,0.9,gold[0],gold[1],gold[2],0.4);
  for(var c1=-1;c1<=1;c1+=2)for(var c2=-1;c2<=1;c2+=2){
    var kx=lotx+c1*(w/2-1.5), kz=lotz+c2*(d/2-1.5);
    addBox(kx,base+h+0.5,kz,2.0,1.0,2.0,cream[0]*0.95,cream[1]*0.95,cream[2]*0.95,0.1);
    addBox(kx,base+h+1.25,kz,1.7,0.9,1.7,teal[0],teal[1],teal[2],0.4);
  }
  /* minaret */
  var mx=lotx+w/2+1.4, mz=lotz-d/2-1.4;
  addBox(mx,base+1.7,mz,3.0,3.4,3.0,cream[0]*0.96,cream[1]*0.96,cream[2]*0.96,0.08);
  addBox(mx,base+10.2,mz,2.0,17.0,2.0,cream[0],cream[1],cream[2],0.08,0,TEXID.stone);
  addBox(mx,base+13.9,mz,3.1,0.45,3.1,gold[0],gold[1],gold[2],0.16);
  addBox(mx,base+18.9,mz,2.6,0.45,2.6,gold[0],gold[1],gold[2],0.16);
  addBox(mx,base+20.3,mz,2.1,2.2,2.1,teal[0],teal[1],teal[2],0.42);
  addBox(mx,base+21.9,mz,0.16,1.4,0.16,gold[0],gold[1],gold[2],0.4);
  /* door + arch on outward face */
  var dx=lotx+f.nx*(w/2), dz=lotz+f.nz*(d/2);
  addBox(dx+f.nx*0.12,base+2.2,dz+f.nz*0.12,f.nx!==0?0.5:5.0,4.4,f.nx!==0?5.0:0.5,0.28,0.42,0.34,0.35);
  addBox(dx+f.nx*0.22,base+4.55,dz+f.nz*0.22,f.nx!==0?0.45:6.2,0.9,f.nx!==0?6.2:0.45,gold[0],gold[1],gold[2],0.2);
  /* side windows */
  for(var s2=-1;s2<=1;s2+=2){
    addBox(lotx+f.nz*s2*4.2,base+3.4,lotz+f.nx*s2*4.2,2.0,2.4,2.0,0.34,0.48,0.46,0.3);
  }
  addCol(lotx,lotz,w+0.6,d+0.6);
  addCol(mx,mz,3.2,3.2);
  mosques.push({id:pk,x:dx+f.nx*2.6,z:dz+f.nz*2.6,sx:dx+f.nx*1.2,sz:dz+f.nz*1.2,
    nx:f.nx,nz:f.nz,lx:dx+f.nx*1.8,ly:base+7.4,lz:dz+f.nz*1.8});
}

function makeApartment(pk,lotx,lotz,lx2,lz2){
  var f=faceOut(lx2,lz2);
  var w=17,d=15,h=30,base=0.16;
  addBox(lotx,base+h/2,lotz,w,h,d,0.86,0.84,0.80,0.05,0,TEXID.facadeA);
  /* window bands, one per floor: the sill band is real geometry, the glass is texture */
  for(var fl=1;fl<9;fl++){
    var wy2=base+fl*3.3;
    /* sill band = the floor line, so the block reads as floors and not one slab */
    addBox(lotx,wy2-1.1,lotz,w+0.20,0.28,d+0.20,0.74,0.72,0.68,0.06);
    /* the window grid is baked into the facade texture: one box per floor instead of 24,
       which is what took the world from 0.94M verts to 2.1M and made frames vertex-bound */
  }
  addBox(lotx,base+h+0.4,lotz,w+0.8,0.8,d+0.8,0.70,0.68,0.64,0.05);
  addBox(lotx+2.6,base+h+1.5,lotz-2.0,3.0,1.8,3.0,0.62,0.60,0.56,0.1);
  addBox(lotx-3.0,base+h+1.2,lotz+1.6,2.4,1.2,2.4,0.58,0.60,0.62,0.1);
  /* entrance porch: stone frame, lit lobby door, canopy on two columns, steps, address plate */
  var dx=lotx+f.nx*(w/2), dz=lotz+f.nz*(d/2);
  function ab(off,side,yy,thick,wide,hh,r,g,b,sp,tx){
    if(f.nx!==0)addBox(dx+f.nx*off,yy,dz+side,thick,hh,wide,r,g,b,sp,0,tx);
    else addBox(dx+side,yy,dz+f.nz*off,wide,hh,thick,r,g,b,sp,0,tx);
  }
  /* stone portal standing proud of the facade */
  ab(0.34,0,base+2.05,0.68,5.6,4.1,0.80,0.77,0.70,0.06,TEXID.stone);
  ab(0.10,0,base+1.85,0.30,4.0,3.5,0.92,0.88,0.80,0.05,TEXID.stone);
  /* warm lit lobby behind the glass */
  ab(-0.06,0,base+1.75,0.10,3.5,3.2,2.15,1.70,1.05,0.30);
  ab(0.16,0,base+1.70,0.16,3.3,3.0,0.42,0.46,0.50,0.60,TEXID.glassPanel);
  ab(0.24,0,base+1.70,0.10,0.14,3.0,0.86,0.84,0.78,0.30);
  /* canopy on two columns */
  ab(1.55,0,base+3.85,3.0,6.4,0.30,0.30,0.34,0.38,0.20);
  ab(1.75,0,base+3.99,3.4,6.6,0.14,0.86,0.84,0.78,0.10);
  ab(2.75,-2.5,base+1.85,0.26,0.26,3.4,0.86,0.84,0.78,0.15,TEXID.stone);
  ab(2.75,2.5,base+1.85,0.26,0.26,3.4,0.86,0.84,0.78,0.15,TEXID.stone);
  /* warm wall lamps under the canopy */
  ab(1.05,-1.9,base+3.45,0.22,0.34,0.22,2.30,1.95,1.30,0.10);
  ab(1.05,1.9,base+3.45,0.22,0.34,0.22,2.30,1.95,1.30,0.10);
  /* address plate + number box above the door */
  ab(0.40,0,base+4.35,0.14,1.5,0.55,0.22,0.44,0.72,0.35);
  ab(0.46,0,base+4.35,0.10,1.15,0.32,1.35,1.35,1.35,0.30);
  /* steps + warm spill on the pavement */
  ab(1.05,0,base+0.16,2.1,5.0,0.30,0.78,0.75,0.68,0.05);
  ab(1.75,0,base+0.05,1.2,4.4,0.16,0.72,0.69,0.63,0.05);
  ab(2.6,0,base+0.02,2.6,5.2,0.02,1.02,0.86,0.62,0.04);
  /* the lamp over the door: one warm source, low, so the doorway is the brightest thing at night
     and the stairwell behind it stays black */
  /* proud of the stone frame (the frame runs out to 0.68), so the lamp is actually visible from
     the pavement instead of buried inside the portal */
  ab(0.92,0,base+2.88,0.30,1.15,0.24,3.10,2.55,1.70,0.06);
  ab(0.80,0,base+2.72,0.18,1.45,0.07,1.90,1.55,1.00,0.10);
  /* the light it throws on the steps */
  ab(1.45,0,base+0.035,1.7,3.2,0.02,1.18,0.98,0.66,0.03);
  /* two planters with shrubs */
  for(var pl=-1;pl<=1;pl+=2){
    ab(1.5,pl*3.0,base+0.42,0.9,1.0,0.85,0.62,0.50,0.40,0.05);
    ab(1.5,pl*3.0,base+1.15,0.8,0.9,0.75,0.32,0.60,0.36,0.06);
  }
  addColOpen(lotx,lotz,w+0.6,d+0.6,f.nx,f.nz,3.8);
  var apObj={id:pk,x:dx+f.nx*2.2,z:dz+f.nz*2.2,sx:dx+f.nx*1.1,sz:dz+f.nz*1.1,
    nx:f.nx,nz:f.nz,lx:dx+f.nx*1.8,ly:base+4.2,lz:dz+f.nz*1.8};
  apartments.push(apObj);
  doorTriggers.push({x:dx+f.nx*0.1,z:dz+f.nz*0.1,r:1.4,kind:'apartment',src:apObj,ref:pk});
}
function makeHouse(pk,lotx,lotz,lx2,lz2,tier){
  var f=faceOut(lx2,lz2);
  var T=[{w:13,d:12,h:6.4,lo:6000,hi:9000},
         {w:17,d:15,h:9.6,lo:20000,hi:50000},
         {w:22,d:19,h:13.0,lo:50000,hi:100000},
         {w:27,d:24,h:17.5,lo:150000,hi:200000}][tier|0]||{w:13,d:12,h:6.4,lo:7000,hi:10000};
  var seed=0; for(var i=0;i<pk.length;i++)seed=(seed*37+pk.charCodeAt(i))%9973;
  /* the price follows the actual footprint: bigger house, dearer house */
  var sizeF=0.88+((seed%97)/97)*0.26;
  var t01=0.66*((sizeF-0.88)/0.26)+0.34*(seed/9973);
  /* ordinary houses lean low so the first one he can afford is on the street */
  var tt=(tier|0)===0?Math.pow(t01,1.7):t01;
  var price=Math.round((T.lo+(T.hi-T.lo)*tt)/500)*500;
  var w=T.w*sizeF,d=T.d*sizeF,h=T.h*(0.93+sizeF*0.07),base=0.16;
  var wall=tier>=3?TEXID.stone:(tier===2?TEXID.facadeB:TEXID.facadeA);
  /* garden wall for the bigger plots */
  if(tier>0){
    addBox(lotx,base+0.55,lotz,w+5,1.1,d+5,0.82,0.79,0.72,0.03,0,wall);
  }
  addBox(lotx,base+h/2,lotz,w,h,d,0.88,0.84,0.76,0.05,0,wall);
  addBox(lotx,base+h+0.35,lotz,w+0.9,0.7,d+0.9,0.62,0.34,0.28,0.05,0,TEXID.roof);
  /* windows band */
  addBox(lotx,base+h*0.62,lotz,w+0.14,h*0.26,d+0.14,0.20,0.24,0.30,0.55);
  /* door + canopy */
  var dx=lotx+f.nx*(w/2), dz=lotz+f.nz*(d/2);
  addBox(dx+f.nx*0.1,base+1.3,dz+f.nz*0.1,f.nx!==0?0.4:2.6,2.6,f.nx!==0?2.6:0.4,0.42,0.26,0.16,0.2);
  addBox(dx+f.nx*1.2,base+3.1,dz+f.nz*1.2,f.nx!==0?1.6:3.4,0.4,f.nx!==0?3.4:1.6,0.30,0.62,0.40,0.1);
  if(tier>=1){
    /* second floor + balcony */
    addBox(lotx,base+h+1.9,lotz,w*0.78,3.4,d*0.72,0.86,0.82,0.74,0.05,0,wall);
    addBox(lotx,base+h+3.7,lotz,w*0.82,0.35,d*0.76,0.60,0.34,0.28,0.05,0,TEXID.roof);
    addBox(dx+f.nx*0.9,base+h+1.2,dz+f.nz*0.9,f.nx!==0?1.0:4.0,0.22,f.nx!==0?4.0:1.0,0.70,0.66,0.60,0.2);
  }
  if(tier>=3){
    /* palace: corner towers + dome */
    for(var cx2=-1;cx2<=1;cx2+=2)for(var cz2=-1;cz2<=1;cz2+=2){
      addBox(lotx+cx2*(w/2-0.6),base+h*0.62,lotz+cz2*(d/2-0.6),3.2,h*1.25,3.2,0.92,0.89,0.80,0.08,0,TEXID.stone);
      addBox(lotx+cx2*(w/2-0.6),base+h*1.28,lotz+cz2*(d/2-0.6),3.6,0.5,3.6,0.84,0.70,0.34,0.2);
    }
    addBox(lotx,base+h+1.4,lotz,7.0,2.8,7.0,0.90,0.87,0.78,0.08,0,TEXID.stone);
    addBox(lotx,base+h+3.3,lotz,5.4,1.4,5.4,0.30,0.55,0.50,0.4);
    addBox(lotx,base+h+4.4,lotz,1.2,1.0,1.2,0.84,0.70,0.34,0.4);
  }
  addColOpen(lotx,lotz,w+0.4,d+0.4,f.nx,f.nz,3.2);
  var hsObj={id:pk,num:houses.length+1,price:price,tier:tier|0,x:dx+f.nx*1.9,z:dz+f.nz*1.9,
    lx:dx+f.nx*1.5,ly:base+4.4,lz:dz+f.nz*1.5};
  houses.push(hsObj);
  doorTriggers.push({x:dx+f.nx*0.1,z:dz+f.nz*0.1,r:1.2,kind:'house',src:hsObj,ref:pk});
}
function buildJobs(){
  var pts=[{bx:2,bz:2,side:0,key:'delivery'},{bx:4,bz:3,side:1,key:'taxi'},{bx:1,bz:4,side:2,key:'shopwork'}];
  for(var i=0;i<pts.length;i++){
    var p=pts[i], cx=blkC(p.bx), cz=blkC(p.bz);
    var x=cx,z=cz;
    if(p.side===0)z=cz-BLK/2+1.6; else if(p.side===1)z=cz+BLK/2-1.6;
    else if(p.side===2)x=cx-BLK/2+1.6; else x=cx+BLK/2-1.6;
    jobs.push({key:p.key,x:x,z:z,lx:x,ly:3.2,lz:z,active:false});
  }
  /* the restaurant shift is taken at the restaurant door */
  for(var r=0;r<shops.length;r++){
    if(shops[r].key!=='restaurant')continue;
    jobs.push({key:'restaurant',x:shops[r].sx,z:shops[r].sz,lx:shops[r].sx,ly:3.4,lz:shops[r].sz,active:false});
    break;
  }
}
/* ============================ the desert highway ============================
   One long straight road outside the city, on the south side: no junctions, no turn-offs,
   no pavements and nobody walking. Sand, dunes and rock either side, and one car passing
   every couple of minutes so it is not a dead world. This is where he can hold the throttle
   down and just go, which is what he asked for in his own words.
   It is built BEFORE the city so the city's own pavement and kerbs paint over the join. */
var DESERT={z:-640,half:14,x0:-940,x1:420,lane:6.4};   /* east end stops short of the sea */
function inDesertZone(x,z){
  /* the approach road runs south out of the city at x=0, then the highway crosses it */
  if(z<-380&&z>-905&&Math.abs(x)<1040)return true;   /* the whole sand slab, so every dune he can reach has ground under him */
  return false;
}
var _DQ=(typeof location!=='undefined'&&location.search)||'';
var NOMTN=/[?&]nomtn=1/.test(_DQ), NOPYR=/[?&]nopyr=1/.test(_DQ);
var OLDRIDGE=0;
var NOMND=/[?&]nomnd=1/.test(_DQ), NOSWL=/[?&]noswl=1/.test(_DQ), NODUN=/[?&]nodun=1/.test(_DQ);
/* ---- the dune field: fixed, not random. one seeded sequence builds the same dunes in the same
   places on every load, and none can land on the carriageway. the height function below is the
   authority: the surface is tessellated from it and the player's feet are placed by it, so what
   he sees and what he stands on are the same thing. ---- */
var DUNES=(function(){
  var seed=20241224;
  // Preserve the original double-precision sequence without an oversized int cast.
  function R(){ seed=(seed*1103515245+12345)%2147483648; return seed/0x7fffffff; }
  var out=[], D=DESERT, rows=0;
  for(var dz2=-905;dz2<-205;dz2+=44){
    var jz=dz2+(R()-0.5)*14;
    if(Math.abs(jz-D.z)<D.half+30)continue;
    var off=(rows%2)?36:0; rows++;
    for(var dx2=D.x0-100+off;dx2<D.x1+100;dx2+=58){
      var jx=dx2+(R()-0.5)*18;
      var r=26+R()*22, h=1.1+R()*1.9;
      /* the row loop used to reach z -205, so the northern dunes stood inside the city: their
         surface quads were painted over the street and the plaza as a pale sand sheet. the city
         ends at z -409, so a dune whose skirt crosses that line is not built at all. R() is
         consumed before this test, so every dune that survives stays exactly where it was. */
      if(jz+r>-412)continue;
      out.push({x:jx,z:jz,r:r,h:h});
    }
  }
  return out;
})();
var duneField=BelalTerrain.field(DUNES);
function duneH(x,z){return duneField.height(x,z);}
function* buildDesert(){
  __DESERTBUILD=true;
  var D=DESERT, z=D.z, W2=(D.x1-D.x0)/2;
  /* addBox falls back to CUR_TEX when no texture is passed, and CUR_TEX is global state that
     the city leaves on its last slab. Built after the city, that made the sand slab, the dunes
     and the pyramids inherit the city's asphalt texture: grey ground with the tyre-mark blobs
     on it, grey pyramids, grey water. The desert sets its own from here. */
  CUR_TEX=0;
  var sand=[1.00,0.91,0.74], sand2=[0.97,0.87,0.69], rock=[0.56,0.47,0.40], rock2=[0.62,0.55,0.47];
  /* ---- the sand: one slab under everything, so there is no void out here ---- */
  /* the sand runs well past the ends of the road: the first version stopped 30 m short and
     the sky showed below the horizon at the west end of the highway. */
  /* the sand slab starts at the city's own edge. it used to start 200 m north of the highway,
     which put a 200 m band of open sand across the southern city: the street, the plaza and the
     gaps between the buildings all came out pale sand. the city ends at z -409 and the desert
     zone begins at -380, so the slab now begins at -390 and stays out there. */
  addBox((D.x0+D.x1)/2-120,-0.12,-649,W2*2+640,0.24,518,sand[0]*0.97,sand[1]*0.97,sand[2]*0.95,0.05);
  /* ---- the dunes, tessellated from duneH so the ground he stands on is the ground he sees.
     the old version was a scatter of random boxes: hard-edged rectangles he could count, and no
     collision at all, which is why he stood at y=0 with the sand up to his chest. ---- */
  if(!NOSWL){
    yield* duneField.patchSteps(z,D.half+5,function(di,gx,gz,CELL,h00,h10,h01,h11){
      var sh2=0.995+((di*7)%5)*0.003;
      STATIC.surf(gx,gz,gx+CELL,gz+CELL,h00-0.02,h10-0.02,h01-0.02,h11-0.02,
                  sand[0]*sh2,sand[1]*sh2,sand[2]*sh2*0.995,0.02);
    });
  }
  /* the mountains are emitted FIRST, before the road and the pyramids, because this renderer
     paints in buffer order with no depth sort: emitted after the pyramids, a mountain 900 m
     out painted straight over a pyramid 400 m in front of it, which is the grey wall. */
  /* the mountains are on the far side of the road only, and only past the landmarks. the first
     version had them on both sides at 240 m, which built a grey wall across the whole horizon
     and hid both the river and the pyramids behind it. */
  for(var mi=0;!NOMTN&&mi<1;mi++){
    var ms=mi?1:-1;
    for(var mx=-980;mx>D.x0-60;mx-=rnd(60,110)){
      /* low, wide and far out: a 190 m box 74 m tall at 300 m subtends 14 degrees and fills
         the frame like a wall. half the height, twice the distance, and the desert haze does
         the rest of the work. an explicit rock texture, or addBox falls back to whatever the
         city left in CUR_TEX and the range comes out wearing the road. */
      var mh=rnd(16,42), mw=rnd(70,150), md=rnd(60,120);
      var mz2=z+ms*(D.half+rnd(330,470));
      addBox(mx,mh*0.28-0.05,mz2,mw,mh*0.56,md,0.78,0.66,0.55,0.05,rnd(-0.2,0.2),TEXID.stone);
      /* six steps, each narrower than the one below and all on the same centre line, so every
         ridge finishes in rock. the four boxes this used to be stepped to the side and ended in
         a wide flat plate, and that plate is the grey slab that reads as a box someone left in
         the desert: at 400 m a square top is the only thing the eye picks out. */
      addBox(mx,mh*0.62-0.05,mz2-md*0.05*ms,mw*0.66,mh*0.50,md*0.74,0.84,0.71,0.59,0.05,rnd(-0.2,0.2),TEXID.stone);
      addBox(mx,mh*0.88-0.05,mz2-md*0.10*ms,mw*0.42,mh*0.34,md*0.46,0.89,0.76,0.63,0.05,rnd(-0.2,0.2),TEXID.stone);
      addBox(mx,mh*1.01-0.05,mz2-md*0.12*ms,mw*0.26,mh*0.15,md*0.30,0.95,0.85,0.71,0.04,rnd(-0.2,0.2),TEXID.stone);
      addBox(mx,mh*1.13-0.05,mz2-md*0.13*ms,mw*0.15,mh*0.13,md*0.18,0.99,0.90,0.76,0.04,rnd(-0.2,0.2),TEXID.stone);
      addBox(mx,mh*1.23-0.05,mz2-md*0.14*ms,mw*0.07,mh*0.10,md*0.09,1.02,0.94,0.80,0.03,rnd(-0.2,0.2),TEXID.stone);
    }
  }
  /* ---- the approach road: straight south out of the city at x=0 ---- */
  addBox(0,0.02,-510,26,0.10,240,0.235,0.245,0.265,0.35,0,TEXID.asphalt);
  for(var e=-400;e>-620;e-=14){
    addBox(0,0.075,e-3,0.5,0.02,7,0.94,0.94,0.90,0.4);
  }
  /* ---- the highway: two lanes each way, edge lines, centre dashes ---- */
  addBox((D.x0+D.x1)/2,0.02,z,W2*2,0.10,D.half*2,0.235,0.245,0.265,0.35,0,TEXID.asphalt);
  addBox((D.x0+D.x1)/2,0.075,z-D.half+1.3,W2*2,0.02,0.45,0.95,0.95,0.92,0.4);
  addBox((D.x0+D.x1)/2,0.075,z+D.half-1.3,W2*2,0.02,0.45,0.95,0.95,0.92,0.4);
  addBox((D.x0+D.x1)/2,0.075,z,W2*2,0.02,0.40,0.95,0.95,0.92,0.4);
  /* lane dashes are emitted once, in the repaint block at the end of this function: this loop
     used to be here as well, so every dash was in the buffer twice. */
  /* ---- dunes: low wide ridges either side, no colliders, nothing to hit ---- */
  DESERT.dunes=0;
  /* a continuous ridge line along both sides of the road, not a random scatter: scattered
     dunes left gaps you could see straight through to the city skyline, which is why the sides
     read as a flat verge. one dune every 26 m on each side, offset from the road by its own
     footprint so the sand never reaches the carriageway. */
  /* ---- the old box ridge line: OFF ----
     these were two rows of 46-86 m boxes with four stacked steps each, and once the smooth dune
     height field existed they read as flat planks lying on the sand: from 40 m up the desert was
     a scatter of grey slabs, and from the ground the horizon was a stack of thin stripes. the
     height field is the dunes now, so these are not built. */
  if(OLDRIDGE&&!NODUN)for(var i=0;i<2;i++){
    var sgn=i?1:-1;
    for(var x2=D.x0-30;x2<D.x1+30;x2+=26){
      var dw2=rnd(46,86), dh2=rnd(5.0,9.0), dp2=rnd(34,64);
      var dx3=x2+rnd(-6,6);
      var ang2=rnd(-0.25,0.25);
      /* these dunes are emitted AFTER the road, so a rotated one that reaches the carriageway
         paints sand over the asphalt and the player drives into a road that has vanished. push
         each one out by its own rotated footprint, stopping 2 m short of the road edge. */
      var reach2=dp2/2+Math.abs(Math.sin(ang2))*dw2/2;
      var dz3=z+sgn*(D.half+2+reach2+rnd(0,7));
      DESERT.dunes++;
      addBox(dx3,dh2*0.13-0.05,dz3,dw2,dh2*0.26,dp2,1.00,0.92,0.77,0.05,ang2);
      addBox(dx3-dw2*0.06,dh2*0.34-0.05,dz3-dp2*0.05*sgn,dw2*0.80,dh2*0.34,dp2*0.80,1.00,0.94,0.80,0.06,ang2+rw(0.06));
      addBox(dx3-dw2*0.13,dh2*0.56-0.05,dz3-dp2*0.11*sgn,dw2*0.56,dh2*0.34,dp2*0.56,1.00,0.96,0.84,0.06,ang2+rw(0.08));
      addBox(dx3-dw2*0.19,dh2*0.74-0.05,dz3-dp2*0.16*sgn,dw2*0.32,dh2*0.30,dp2*0.32,1.00,0.98,0.88,0.07,ang2+rw(0.10));
    }
  }
  /* ---- the Nile: a river along the city side of the highway, with a bank you can see ----
     he drives out and the river is on his right. the water is a slab, but a flat blue strip is
     what made it read as a painted line, so it gets a stone embankment on the road side, a
     sand bank on the far side, and a lighter ripple band along the near edge. */
  var NX0=-430, NX1=430, NZ0=z+26, NZ1=z+168;
  /* addBox takes (x,y,z,sx,sy,sz): width, HEIGHT, depth. the water was called with the river's
     length across and its width as the third size, so the Nile was built as a wall 860 m wide,
     142 m TALL and 8 cm deep, standing at z -543 across the whole south of the city. that is the
     dark navy slab that has been filling the sky over the desert all night, with the felucca
     sails as the lighter rectangles on it. it is water: 8 cm high and 142 m across. */
  addBox((NX0+NX1)/2,0.02,(NZ0+NZ1)/2,(NX1-NX0),0.08,(NZ1-NZ0),0.13,0.42,0.62,0.55);      /* water */
  addBox((NX0+NX1)/2,0.03,NZ0+7,(NX1-NX0),0.06,3.0,0.22,0.55,0.74,0.5);                   /* ripple band */
  /* the near bank is a levee, not a kerb. a 0.48 m lip with an 8 cm sheet of water behind it
     compressed to a navy line at the far edge of the road from eye level, which read as a hole
     in the tarmac rather than as a river. a metre of bank 7 m deep hides the water from the
     road and it comes back into view the moment he is up on a dune, which is where it should
     be seen from. */
  addBox((NX0+NX1)/2,0.50,NZ0-3.2,(NX1-NX0),1.00,7.2,0.80,0.76,0.68,0.18);                /* the levee */
  addBox((NX0+NX1)/2,1.02,NZ0-3.2,(NX1-NX0),0.10,7.6,0.88,0.84,0.76,0.2);                 /* its top edge */
  addBox((NX0+NX1)/2,0.30,NZ1+2.0,(NX1-NX0),0.60,8.0,0.93,0.86,0.66,0.1);                 /* far bank */
  /* a few feluccas, so the river is a river and not a blue field */
  for(var fb=0;fb<7;fb++){
    var fx=rnd(NX0+40,NX1-40), fz=rnd(NZ0+18,NZ1-18);
    addBox(fx,0.30,fz,7.0,0.5,2.4,0.55,0.38,0.22,0.2);
    addBox(fx,0.62,fz,5.6,0.14,1.9,0.72,0.52,0.30,0.2);
    addBox(fx,2.10,fz,0.14,3.2,0.14,0.70,0.62,0.50,0.2);                                  /* mast */
    addBox(fx,2.55,fz+1.5,0.10,2.2,3.0,0.96,0.95,0.90,0.1);                               /* sail */
  }
  /* ---- the pyramids, on the far side of the road, at the city end ----
     three stepped pyramids: the renderer has no triangles, so each one is a stack of shrinking
     boxes. at 200 m and closing they read as pyramids, which is the whole point. */
  function pyramid(px,pz,base,height,shade){
    var N=16, hh=height/N;
    for(var i=0;i<N;i++){
      var w2=base*(1-i/N);
      addBox(px,hh*(i+0.5)-0.05,pz,w2,hh*1.02,w2,0.92*shade,0.82*shade,0.62*shade,0.06,0,TEXID.sand);
    }
    /* the lit face: a stack of thin boxes that follow the pyramid's own slope, so it does not
       read as a flat lump. it used to be ONE box 96 m tall and 78 m deep, which put a flat
       plate the height of the pyramid beside it: that plate is the grey slab. */
    for(var j=0;j<N;j++){
      var wj=base*(1-j/N);
      addBox(px+wj*0.16,hh*(j+0.5)-0.05,pz,wj*0.06,hh*1.02,wj*0.52,1.00*shade,0.93*shade,0.74*shade,0.05,0,TEXID.sand);
    }
  }
  /* placed down the highway, not beside the city end: driving west out of town the three of
     them sit ahead and to the right, which is the shot. the first placement put them at x -60
     to -310, i.e. straight out of the side window of the camera, and they never entered frame. */
  if(!NOPYR)pyramid(-700,z-205,150,96,1.00);
  if(!NOPYR)pyramid(-880,z-240,120,76,0.97);
  if(!NOPYR)pyramid(-560,z-175,70,44,0.94);
  /* ---- mountains: the far stretch, both sides, so the road runs into rock ----
     "مليان جبال" - not one ridge in the distance but a wall of them on both sides. */
  /* ---- rocks: scattered, all of them well clear of the carriageway ---- */
  for(var r=0;r<60;r++){
    var rx=rnd(D.x0,D.x1), rz=z+((r%2)?1:-1)*rnd(D.half+22,120);
    if(Math.abs(rx)<22)continue;
    var s=rnd(1.0,3.4), sy=rnd(0.8,2.6);
    addBox(rx,sy*0.5-0.05,rz,s,sy,s*rnd(0.7,1.3),(r%3?rock[0]:rock2[0]),(r%3?rock[1]:rock2[1]),(r%3?rock[2]:rock2[2]),0.12,rnd(-0.6,0.6));
    if(s>2.2)addCol(rx,rz,s,s);
  }
  /* a couple of dead acacia trees, so the horizon is not a bare line */
  for(var t=0;t<9;t++){
    var tx=rnd(D.x0,D.x1), tz=z+((t%2)?1:-1)*rnd(D.half+30,120);
    if(Math.abs(tx)<22)continue;
    addBox(tx,1.5,tz,0.34,3.0,0.34,0.36,0.26,0.17,0.05);
    addBox(tx,3.1,tz,2.6,0.26,0.9,0.42,0.40,0.22,0.06,rnd(-0.4,0.4));
    addBox(tx,2.5,tz,1.9,0.22,0.8,0.40,0.38,0.20,0.06,rnd(0.4,1.1));
  }
  /* ---- a continuous sand shoulder each side, so the join between sand and road follows the
     kerb instead of stopping where the dune row happens to end ---- */
  addBox((D.x0+D.x1)/2,0.030,z-D.half-2.2,W2*2,0.06,4.4,sand[0]*0.99,sand[1]*0.98,sand[2]*0.96,0.04,0,TEXID.sand);
  addBox((D.x0+D.x1)/2,0.030,z+D.half+2.2,W2*2,0.06,4.4,sand[0]*0.99,sand[1]*0.98,sand[2]*0.96,0.04,0,TEXID.sand);
  /* ---- the carriageway, repainted last ----
     the desert emits sand after the road: dunes, noise mounds and swells all land in the same
     static buffer, and a top-down frame showed the asphalt broken into islands with sand painted
     across it. Rather than trust the emission order, the road is laid down again as the last
     thing in the build, so nothing in the desert can cover the surface he drives on. */
  addBox((D.x0+D.x1)/2,0.022,z,W2*2,0.11,D.half*2,0.235,0.245,0.265,0.35,0,TEXID.asphalt);
  addBox((D.x0+D.x1)/2,0.078,z-D.half+1.3,W2*2,0.02,0.45,0.95,0.95,0.92,0.4);
  addBox((D.x0+D.x1)/2,0.078,z+D.half-1.3,W2*2,0.02,0.45,0.95,0.95,0.92,0.4);
  addBox((D.x0+D.x1)/2,0.078,z,W2*2,0.02,0.40,0.95,0.95,0.92,0.4);
  for(var dq=D.x0+2;dq<D.x1-2;dq+=15){
    addBox(dq,0.078,z-D.lane,7,0.02,0.40,0.95,0.95,0.92,0.4);
    addBox(dq+7,0.078,z+D.lane,7,0.02,0.40,0.95,0.95,0.92,0.4);
  }
  addBox(0,0.022,-510,26,0.11,240,0.235,0.245,0.265,0.35,0,TEXID.asphalt);
  __DESERTBUILD=false;
}
function rw(v){return ((typeof wrnd==="function"?wrnd():Math.random())-0.5)*v;}

/* ---- the cars on it: one every minute or so, so the road is not a dead world ----
   they are ordinary cars, so they collide, they can be hit, and they are recycled at the far
   end of the road, out of his sight, rather than popping into existence beside him. */
var DCARS=[];
function makeDesertTraffic(){
  for(var i=0;i<2;i++){
    var dir=i?1:-1;
    var laneZ=DESERT.z+(dir>0?DESERT.lane:-DESERT.lane);
    var c={ax:'x',dir:dir,line:laneZ,pos:0,v:0,cruise:24,col:pick(CARCOL),
      variant:pick(CARVAR),x:dir>0?DESERT.x0-40:DESERT.x1+40,z:laneZ,
      yaw:dir>0?Math.PI*0.5:-Math.PI*0.5,parked:false,kind:'desert',wait:35+i*50};
    cars.push(c); DCARS.push(c);
  }
}
var DSTAT={n:0,dt:0};
function updateDesert(dt){
  DSTAT.n++;DSTAT.dt+=dt;
  for(var i=0;i<DCARS.length;i++){
    var c=DCARS[i];
    if(c.knock){
      var kdt=Math.min(dt,0.05);
      var nkx=c.x+c.kx*kdt, nkz=c.z+c.kz*kdt;
      if(blockedWho(nkx,nkz,1.15)){c.kx*=-0.22;c.kz*=-0.22;}
      else{c.x=nkx;c.z=nkz;}
      c.yaw+=c.kyaw*kdt;
      var kd=Math.pow(0.10,kdt);
      c.kx*=kd; c.kz*=kd; c.kyaw*=Math.pow(0.015,kdt);
      c.kt=(c.kt||0)+kdt; c.v=0;
      if(c.kt>1.6){c.knock=false;c.kx=0;c.kz=0;c.kyaw=0;c.kSide=0;c.wait=8;}
      continue;
    }
    if(c.wait>0){c.wait-=dt;continue;}
    c.v=c.cruise;
    c.x+=c.dir*c.v*dt;
    c.yaw=c.dir>0?Math.PI*0.5:-Math.PI*0.5;
    /* ease back into its lane after being knocked off it */
    var lz=DESERT.z+(c.dir>0?DESERT.lane:-DESERT.lane);
    if(Math.abs(c.z-lz)>0.05)c.z+=(lz-c.z)*Math.min(1,dt*2.2);
    var over=(c.dir>0&&c.x>DESERT.x1+40)||(c.dir<0&&c.x<DESERT.x0-40);
    if(over){
      c.dir=-c.dir;
      c.x=c.dir>0?DESERT.x0-40:DESERT.x1+40;
      c.z=DESERT.z+(c.dir>0?DESERT.lane:-DESERT.lane);
      c.wait=105;
    }
  }
}
