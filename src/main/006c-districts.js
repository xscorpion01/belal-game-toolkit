/* ============================ what makes two districts look different ============================ */
/* the five quarters had names, pay rates and one unique shop between them. this gives two of them
   something you can see from the street before you read a single number:
   - the east, which pays least, is where the street market is: a row of stalls along the avenue,
     striped awnings, crates of produce.
   - the south, which pays best, is the working quarter: shipping containers stacked along the
     road, the kind of thing that belongs next to a workshop and a paint shop.
   both are static geometry added during the world pass, so they cost nothing per frame. */
var MARKET_COLS=[[0.92,0.28,0.24],[0.96,0.74,0.20],[0.24,0.62,0.86],[0.30,0.70,0.42]];
var CONTAINER_COLS=[[0.72,0.26,0.20],[0.20,0.42,0.62],[0.30,0.52,0.34],[0.78,0.62,0.18],[0.44,0.46,0.50]];
function marketStall(x,z,i){
  var c=MARKET_COLS[i%MARKET_COLS.length], c2=MARKET_COLS[(i+1)%MARKET_COLS.length];
  /* keep the awning below 2 m: addBox drops anything whose bottom is above 2 m (the floating-plate rule),
     and the first version put the awning at 2.15 so it never appeared in the world. */
  var h=1.80, w=3.2, d=2.4;
  /* four legs, a counter, and a striped awning that overhangs the kerb side */
  for(var sx=-1;sx<=1;sx+=2)for(var sz=-1;sz<=1;sz+=2)
    addBox(x+sx*(w/2-0.12),h/2,z+sz*(d/2-0.12),0.12,h,0.12,0.42,0.34,0.26,0.20);
  addBox(x,0.92,z,w,0.14,d,0.62,0.46,0.30,0.15);
  addBox(x,0.45,z,w-0.3,0.86,d-0.3,0.50,0.38,0.26,0.12);
  for(var a=-1;a<=1;a+=2)
    addBox(x+a*(w/4),h+0.10,z,w/2+0.12,0.12,d+0.9,(a<0?c[0]:c2[0]),(a<0?c[1]:c2[1]),(a<0?c[2]:c2[2]),0.35);
  addBox(x,h+0.22,z,w+0.2,0.10,d+0.5,c[0]*0.7,c[1]*0.7,c[2]*0.7,0.20);
  /* crates and produce on the counter */
  for(var k=0;k<3;k++){
    var g=MARKET_COLS[(i+k)%MARKET_COLS.length];
    addBox(x-0.9+k*0.9,1.12,z+0.4,0.62,0.26,0.62,0.70,0.58,0.36,0.15);
    addBox(x-0.9+k*0.9,1.34,z+0.4,0.50,0.20,0.50,g[0],g[1],g[2],0.30);
  }
  addBox(x+1.0,0.30,z-0.9,0.9,0.60,0.9,0.66,0.54,0.34,0.15);
  addCol(x,z,w,d);
}
function containerBox(x,z,i){
  var c=CONTAINER_COLS[i%CONTAINER_COLS.length];
  var L=6.2,H=2.55,W=2.45,rot=(i%3===0);
  var w=rot?W:L, d=rot?L:W;
  addBox(x,H/2+0.16,z,w,H,d,c[0],c[1],c[2],0.18);
  addBox(x,H+0.22,z,w+0.12,0.12,d+0.12,c[0]*0.8,c[1]*0.8,c[2]*0.8,0.25);
  /* corrugation: ribs down the long side, and the door end with its two bars */
  var n=Math.floor((rot?d:w)/1.1);
  for(var r=0;r<n;r++){
    var off=-((rot?d:w)/2)+0.55+r*1.1;
    if(rot) addBox(x+w/2+0.02,H/2+0.16,z+off,0.06,H-0.3,0.10,c[0]*0.86,c[1]*0.86,c[2]*0.86,0.25);
    else addBox(x+off,H/2+0.16,z+d/2+0.02,0.10,H-0.3,0.06,c[0]*0.86,c[1]*0.86,c[2]*0.86,0.25);
  }
  if(rot) addBox(x,H/2+0.16,z+d/2+0.03,w-0.2,H-0.35,0.05,0.32,0.34,0.36,0.30);
  else addBox(x+w/2+0.03,H/2+0.16,z,0.05,H-0.35,d-0.2,0.32,0.34,0.36,0.30);
  addCol(x,z,w,d);
}
function buildDistrictProps(){
  var i=0,x,z;
  /* east: the market, down the avenue at x=198, on the pavement side of the road */
  for(z=-140;z<=140;z+=15,i++){
    x=198-(RW2+3.0);
    if(typeof blocked==='function'&&blocked(x,z,1.6))continue;
    marketStall(x,z,i);
  }
  /* south: containers along the road at z=198, in the working quarter */
  for(x=-380;x<=380;x+=30,i++){
    z=198-(RW2+3.0);
    if(typeof blocked==='function'&&blocked(x,z,1.2))continue;
    containerBox(x,z,i);
    if((i%3)===0&&!blocked(x+7,z+2.2,1.4))containerBox(x+7,z+2.2,i+1);
  }
}
