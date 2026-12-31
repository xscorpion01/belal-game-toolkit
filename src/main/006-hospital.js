/* ============================ hospital ============================ */
function makeHospital(pk,lotx,lotz,lx2,lz2){
  var prevTex=CUR_TEX; CUR_TEX=TEXID.plain;
  var f=faceOut(lx2,lz2);
  var w=18,d=16,h=13,base=0.16;
  var dx=lotx+f.nx*(w/2), dz=lotz+f.nz*(d/2);
  function hbx(off,thick,width,yy,hh,r,g,bb,sp){
    if(f.nx!==0) addBox(dx+f.nx*off,yy,dz,thick,hh,width,r,g,bb,sp);
    else addBox(dx,yy,dz+f.nz*off,width,hh,thick,r,g,bb,sp);
  }
  /* forecourt + kerb */
  addBox(lotx,base+0.02,lotz,w+3.0,0.06,d+3.0,0.32,0.33,0.35,0.05);
  /* main white block */
  addBox(lotx,base+h/2+0.9,lotz,w,h-1.8,d,0.97,0.98,0.96,0.10,0,TEXID.plain);
  /* pale green ground band + tall glazing */
  addBox(lotx,base+2.0,lotz,w+0.5,4.0,d+0.5,0.88,0.93,0.90,0.10);
  addBox(lotx,base+2.1,lotz,w+0.7,2.6,d+0.7,0.30,0.44,0.48,0.88);
  /* roof trim */
  addBox(lotx,base+h+0.3,lotz,w+0.7,0.65,d+0.7,0.85,0.87,0.85,0.05);
  /* dark door surround + bright glass doors */
  hbx(0.56,0.30,5.4,base+1.75,3.5,0.40,0.43,0.46,0.45);
  hbx(0.72,0.10,4.2,base+1.62,2.9,0.58,0.78,0.74,0.60);
  hbx(0.80,0.10,0.10,base+1.62,2.9,0.30,0.34,0.36,0.20);
  /* canopy over the entrance */
  addAwning(dx+f.nx*0.40,base+4.05,dz+f.nz*0.05,f.nx,f.nz,7.2,2.3,[0.16,0.62,0.34]);
  /* backlit sign panel + big green cross */
  hbx(0.68,0.26,7.8,base+5.35,1.8,0.97,0.98,0.97,0.55);
  hbx(0.84,0.08,1.00,base+5.35,1.55,0.10,0.68,0.34,0.25);
  hbx(0.84,0.08,1.55,base+5.35,1.00,0.10,0.68,0.34,0.25);
  /* two strips of windows so the block reads as a building, not a wall */
  hbx(0.10,0.12,w*0.80,base+6.9,1.5,0.42,0.56,0.62,0.85);
  hbx(0.10,0.12,w*0.80,base+9.1,1.3,0.42,0.56,0.62,0.85);
  /* second cross higher up so it reads from far away */
  hbx(0.16,0.12,1.10,base+9.60,2.90,0.10,0.66,0.33,0.30);
  hbx(0.16,0.12,2.90,base+9.60,1.10,0.10,0.66,0.33,0.30);
  /* lit windows either side of the door */
  for(var ws=-1;ws<=1;ws+=2){
    hbx(0.60,0.14,3.6,base+2.25,2.2,0.62,0.70,0.74,0.70);
    if(f.nx!==0) addBox(dx+f.nx*0.62,base+2.25,dz+ws*6.0,0.14,0.14,3.8,0.24,0.26,0.28,0.20);
    else addBox(dx+ws*6.0,base+2.25,dz+f.nz*0.62,3.8,0.14,0.14,0.24,0.26,0.28,0.20);
  }
  /* ambulance parked on the forecourt (built along the lot edge) */
  var ax=dx+f.nx*6.4+(f.nx!==0?0:7.2), az=dz+f.nz*6.4+(f.nx!==0?7.2:0);
  function vbox(along,yy,ac,len,hgt,wid,r,g,bb,sp){
    if(f.nx!==0) addBox(ax+ac,yy,az+along,wid,hgt,len,r,g,bb,sp);
    else addBox(ax+along,yy,az+ac,len,hgt,wid,r,g,bb,sp);
  }
  vbox(0,base+0.60,0,5.0,0.40,2.0,0.16,0.17,0.19,0.20);          /* chassis */
  vbox(-0.45,base+1.62,0,4.1,1.85,2.25,0.96,0.97,0.96,0.30);      /* box body */
  vbox(2.05,base+1.32,0,1.7,1.45,2.15,0.94,0.95,0.95,0.25);       /* cab */
  vbox(2.62,base+1.72,0,0.26,0.82,1.85,0.20,0.28,0.36,0.70);      /* windshield */
  vbox(2.05,base+2.20,0,0.95,0.30,1.05,0.90,0.16,0.16,0.60);      /* roof light */
  for(var wi=-1;wi<=1;wi+=2)for(var wj=-1;wj<=1;wj+=2)
    vbox(wi*1.65,base+0.44,wj*1.02,0.92,0.86,0.42,0.10,0.11,0.13,0.15);
  /* green cross on both flanks */
  for(var sg=-1;sg<=1;sg+=2){
    vbox(-0.45,base+1.62,sg*1.16,0.30,1.05,0.06,0.10,0.62,0.30,0.25);
    vbox(-0.45,base+1.62,sg*1.16,1.05,0.30,0.06,0.10,0.62,0.30,0.25);
  }
  addColOpen(lotx,lotz,w+0.6,d+0.6,f.nx,f.nz,3.6);
  hospital={x:dx+f.nx*2.6,z:dz+f.nz*2.6,nx:f.nx,nz:f.nz,
    lx:dx+f.nx*1.6,ly:base+5.4,lz:dz+f.nz*1.6};
  CUR_TEX=prevTex;
}

