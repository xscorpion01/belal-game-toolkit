/* ============================ police station ============================ */
/* one station in the west district: a landmark for that quarter, and the place he comes out of
   when the police take him in. before this an arrest dropped him in the middle of town with no
   reason for being there. */
var POLICE_AT=null;
/* named makePoliceStation on purpose: 027 already has makePolice(), which spawns a cruiser,
   and a second function of that name is silently shadowed by it. */
function makePoliceStation(pk,lotx,lotz,lx2,lz2){
  var prevTex=CUR_TEX; CUR_TEX=TEXID.plain;
  var f=faceOut(lx2,lz2);
  var w=20,d=16,h=11,base=0.16;
  var dx=lotx+f.nx*(w/2), dz=lotz+f.nz*(d/2);
  function pbx(off,thick,width,yy,hh,r,g,bb,sp){
    if(f.nx!==0) addBox(dx+f.nx*off,yy,dz,thick,hh,width,r,g,bb,sp);
    else addBox(dx,yy,dz+f.nz*off,width,hh,thick,r,g,bb,sp);
  }
  /* forecourt, kerbed, with a painted bay line either side of the door */
  addBox(lotx,base+0.02,lotz,w+3.0,0.06,d+3.0,0.30,0.31,0.34,0.05);
  /* the block: pale stone with a dark blue band, so it does not read as the hospital */
  addBox(lotx,base+h/2+0.9,lotz,w,h-1.8,d,0.93,0.94,0.95,0.10,0,TEXID.plain);
  addBox(lotx,base+3.2,lotz,w+0.55,1.15,d+0.55,0.13,0.24,0.46,0.20);
  addBox(lotx,base+1.5,lotz,w+0.7,2.2,d+0.7,0.22,0.30,0.44,0.80);
  addBox(lotx,base+h+0.3,lotz,w+0.7,0.62,d+0.7,0.80,0.82,0.86,0.05);
  /* door surround and glass */
  pbx(0.56,0.30,5.2,base+1.70,3.4,0.30,0.34,0.40,0.45);
  pbx(0.72,0.10,4.0,base+1.58,2.8,0.52,0.66,0.72,0.60);
  pbx(0.80,0.10,0.10,base+1.58,2.8,0.24,0.28,0.32,0.20);
  addAwning(dx+f.nx*0.40,base+3.95,dz+f.nz*0.05,f.nx,f.nz,7.0,2.2,[0.14,0.26,0.52]);
  /* backlit sign: pale board with the blue band across it, readable from across the street */
  pbx(0.68,0.26,8.2,base+5.10,1.9,0.97,0.98,0.99,0.55);
  pbx(0.84,0.08,8.2,base+5.10,0.42,0.13,0.26,0.55,0.45);
  pbx(0.84,0.08,1.15,base+5.10,1.10,0.90,0.94,1.0,0.50);
  /* window bands and a flag pole on the roof */
  pbx(0.10,0.12,w*0.78,base+6.6,1.4,0.42,0.56,0.62,0.85);
  pbx(0.10,0.12,w*0.78,base+8.4,1.2,0.42,0.56,0.62,0.85);
  addBox(lotx+w*0.30,base+h+3.4,lotz+d*0.20,0.14,6.4,0.14,0.86,0.88,0.90,0.20);
  addBox(lotx+w*0.30+1.1,base+h+5.9,lotz+d*0.20,2.2,1.3,0.10,0.20,0.42,0.80,0.35);
  /* a cruiser on the forecourt, dark blue with the light bar on top */
  var cx=dx+f.nx*5.6+(f.nx!==0?0:6.4), cz=dz+f.nz*5.6+(f.nx!==0?6.4:0);
  function cb(along,yy,ac,len,hgt,wid,r,g,bb,sp){
    if(f.nx!==0) addBox(cx+ac,yy,cz+along,wid,hgt,len,r,g,bb,sp);
    else addBox(cx+along,yy,cz+ac,len,hgt,wid,r,g,bb,sp);
  }
  cb(0,base+0.58,0,4.6,0.40,1.9,0.12,0.13,0.15,0.20);
  cb(0.2,base+1.12,0,3.0,0.72,1.85,0.92,0.94,0.96,0.55);
  cb(-1.6,base+1.18,0,1.5,0.62,1.80,0.92,0.94,0.96,0.45);
  for(var wi=-1;wi<=1;wi+=2)for(var wj=-1;wj<=1;wj+=2)
    cb(wi*1.4,base+0.42,wj*0.95,0.8,0.8,0.40,0.10,0.11,0.13,0.15);
  cb(-0.9,base+1.55,0,0.9,0.20,1.1,0.86,0.14,0.16,0.60);
  cb(0.4,base+1.55,0,0.9,0.20,1.1,0.16,0.30,0.86,0.60);
  addColOpen(lotx,lotz,w+0.6,d+0.6,f.nx,f.nz,3.6);
  POLICE_AT={x:dx+f.nx*2.4,z:dz+f.nz*2.4,nx:f.nx,nz:f.nz};
}
