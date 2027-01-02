/* ============================ interiors ============================ */
var LIFT={mode:'idle',open:0,carY:0,t:0,target:0,cur:0}, LIFTS=[];
var INDOOR=null, RETURN_POS=null, roomProps=[], APT_PEOPLE=[], CART={}, CART_SHOP=null, doorCool=0, APTDOORS=[], BOOTH_CARS=[];
var ROOM_AT={shop:{x:0,z:1300},mosque:{x:320,z:1300},house:{x:620,z:1300},apartment:{x:940,z:1300},gym:{x:0,z:1700},
  restaurant:{x:0,z:2100},decor:{x:0,z:2500},house2:{x:620,z:1700},
  clothes:{x:320,z:1700},electronics:{x:320,z:2100},pharmacy:{x:320,z:2500},
  cafe:{x:620,z:2100},sport:{x:620,z:2500},grocery:{x:940,z:1700},paint:{x:940,z:2100}};
var APT_N=6, APT_STEP=240, APT_BASE={x:940,z:1300}, APT_PRICE=[2000,2600,3200,4000,5200,6800];
function aptAt(f){return {x:APT_BASE.x+f*APT_STEP,z:APT_BASE.z};}

function addProp(kind,x,z,r,extra){
  var p={type:kind,x:x,z:z,r:r||2.6};
  if(extra)for(var k in extra)p[k]=extra[k];
  roomProps.push(p);return p;
/* a shop counter: kick recess, wood body, a proud panel on the customer side, an overhanging
   top with a bright lip, and a till. the counter is the thing he stands at to pay, so it has
   to read as furniture and not as a grey box. */
}
function addCounter(cx,cz,w,d,br,bg,bb,tr,tg,tb){
  d=d||1.5;
  addBox(cx,0.05,cz,w-0.16,0.10,d-0.16,0.14,0.14,0.16,0.10);
  addBox(cx,0.60,cz,w,0.98,d,br,bg,bb,0.18);
  addBox(cx,0.56,cz+d/2+0.02,w-0.55,0.66,0.08,br*1.22,bg*1.22,bb*1.22,0.34);
  addBox(cx,1.16,cz,w+0.24,0.12,d+0.24,tr,tg,tb,0.42);
  addBox(cx,1.08,cz+d/2+0.10,w+0.24,0.06,0.06,tr*1.15,tg*1.15,tb*1.15,0.60);
  addBox(cx+1.35,1.36,cz,0.62,0.34,0.5,0.20,0.22,0.26,0.35);
}

function roomShell(o,w,d,h,fc,wc,cc,floorTex){
  var t=0.45;
  CUR_TEX=TEXID.plain;
  addBox(o.x,-0.15,o.z,w,0.3,d,fc[0],fc[1],fc[2],0.22,0,floorTex||TEXID.tiles);
  CUR_TEX=TEXID.plain;
  addBox(o.x,h+0.22,o.z,w,0.4,d,0.99,0.99,0.97,0.02);
  addBox(o.x,h-0.03,o.z,w+0.5,0.08,d+0.5,1.0,1.0,0.98,0.02);
  addBox(o.x,h/2,o.z-d/2,w,h,t,wc[0],wc[1],wc[2],0.06);
  addCol(o.x,o.z-d/2,w,t);
  var gap=4.2, segW=(w-gap)/2;
  addBox(o.x-(w+gap)/4,h/2,o.z+d/2,segW,h,t,wc[0],wc[1],wc[2],0.06);
  addBox(o.x+(w+gap)/4,h/2,o.z+d/2,segW,h,t,wc[0],wc[1],wc[2],0.06);
  addCol(o.x-(w+gap)/4,o.z+d/2,segW,t);
  addCol(o.x+(w+gap)/4,o.z+d/2,segW,t);
  addBox(o.x-w/2,h/2,o.z,t,h,d,wc[0],wc[1],wc[2],0.06);
  addBox(o.x+w/2,h/2,o.z,t,h,d,wc[0],wc[1],wc[2],0.06);
  addCol(o.x-w/2,o.z,t,d);
  addCol(o.x+w/2,o.z,t,d);
  /* door frame + exit marker */
  addBox(o.x,h*0.5,o.z+d/2,gap+0.9,0.35,t+0.3,0.72,0.62,0.42,0.2);
  addBox(o.x,0.02,o.z+d/2-0.9,gap-0.6,0.05,1.6,0.35,0.85,0.55,0.2);
  addBox(o.x,0.03,o.z+d/2-0.9,gap-0.9,0.04,0.5,0.55,1.0,0.62,0.3);
  /* lit exit sign over the inside of the door */
  addBox(o.x,h*0.72,o.z+d/2-0.22,gap-0.4,0.62,0.10,0.12,0.72,0.34,0.45);
  addBox(o.x,h*0.72,o.z+d/2-0.28,gap-0.9,0.34,0.06,0.86,1.0,0.90,0.35);
  addProp('exit',o.x,o.z+d/2-1.3,3.8);
  /* ceiling lights */
  CUR_TEX=TEXID.plain;
  /* the ceiling panels are the light in the room, so they have to be brighter than white and
     make their own light. at 1.0 they were white boxes that lit nothing, and every room read as
     pale beige on pale beige with no source in it. */
  for(var i=-1;i<=1;i++)addBox(o.x+i*(w*0.28),h-0.10,o.z,w*0.22,0.16,2.2,1.55,1.50,1.35,0.35);
  for(var i2=-1;i2<=3;i2++)addBox(o.x+(i2-2)*(w*0.28),h-0.10,o.z-d*0.22,w*0.20,0.16,2.0,1.55,1.50,1.35,0.35);
}
/* ---------------- the clothes shop: rails, a mirror, a fitting room ---------------- */
function buildClothesRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.58,0.54,0.60],[0.93,0.92,0.94],[0.96,0.96,0.97],TEXID.wood);
  var rx=[o.x-8.0,o.x-3.0,o.x+2.0];
  for(var i=0;i<rx.length;i++){
    var rz=o.z-5.4;
    addBox(rx[i],1.62,rz,4.0,0.08,0.10,0.72,0.74,0.78,0.40);          /* rail */
    addBox(rx[i]-2.0,0.86,rz,0.10,1.60,0.10,0.62,0.64,0.68,0.30);
    addBox(rx[i]+2.0,0.86,rz,0.10,1.60,0.10,0.62,0.64,0.68,0.30);
    for(var j=0;j<8;j++){
      var cc=pick(CARCOL);
      addBox(rx[i]-1.75+j*0.5,1.16,rz,0.40,0.86,0.22,cc[0],cc[1],cc[2],0.18);
      addBox(rx[i]-1.75+j*0.5,1.58,rz,0.06,0.10,0.06,0.55,0.56,0.60,0.35);
    }
    addCol(rx[i],rz,4.0,0.5);
    addProp('shelf',rx[i],rz+1.5,3.0);
  }
  /* folding table with stacked shirts */
  addBox(o.x+7.6,0.52,o.z-5.0,3.4,1.04,1.6,0.80,0.76,0.70,0.12);
  for(var t2=0;t2<3;t2++){var cc2=pick(CARCOL);addBox(o.x+7.6,1.10+t2*0.12,o.z-5.0,1.0,0.10,1.2,cc2[0],cc2[1],cc2[2],0.15);}
  addCol(o.x+7.6,o.z-5.0,3.4,1.6);
  /* fitting room: two walls and a curtain, with a mirror beside it */
  addBox(o.x+11.4,1.20,o.z-0.6,0.14,2.40,3.0,0.66,0.52,0.44,0.10);
  addBox(o.x+9.9,1.20,o.z+0.9,3.0,2.40,0.14,0.66,0.52,0.44,0.10);
  addBox(o.x+9.9,1.30,o.z-2.1,3.0,2.20,0.10,0.44,0.36,0.52,0.35);
  addCol(o.x+11.4,o.z-0.6,0.14,3.0); addCol(o.x+9.9,o.z+0.9,3.0,0.14);
  addBox(o.x+6.4,1.50,o.z+3.4,0.10,1.60,2.4,0.86,0.90,0.94,0.85);   /* mirror */
  /* counter */
  var cx=o.x-9.0, cz=o.z+6.4;
  addCounter(cx,cz,5.0,1.5,0.60,0.44,0.36,0.90,0.82,0.70);
  addBox(cx+1.5,1.44,cz,0.7,0.40,0.6,0.26,0.28,0.32,0.35);
  addCol(cx,cz,5.0,1.4);
  addProp('cashier',cx,cz-1.8,3.4);
  addProp('work',cx-2.6,cz-1.8,3.0);
  /* a mannequin by the door */
  addBox(o.x+2.0,0.90,o.z+7.0,0.9,0.10,0.9,0.70,0.70,0.74,0.20);
  addBox(o.x+2.0,0.45,o.z+7.0,0.12,0.90,0.12,0.55,0.56,0.60,0.30);
  addBox(o.x+2.0,1.42,o.z+7.0,0.60,0.94,0.34,0.62,0.36,0.42,0.20);
  addBox(o.x+2.0,1.98,o.z+7.0,0.24,0.24,0.24,0.86,0.76,0.66,0.30);
  /* the middle of the shop. the rails are all at the back and the counter is off to one side, so
     walking in he faced an empty floor between the door and the clothes. a shop puts its offer
     there: an island table of folded stacks, two mannequins dressed either side of it, and a
     bench by the door for whoever is waiting. nothing existing was moved to make room. */
  var ix=o.x, iz=o.z+1.2;
  addBox(ix,0.06,iz,6.2,0.12,2.6,0.34,0.30,0.26,0.10);              /* plinth shadow line */
  addBox(ix,0.46,iz,6.0,0.84,2.4,0.66,0.60,0.54,0.16);              /* island body */
  addBox(ix,0.92,iz,6.2,0.10,2.6,0.86,0.82,0.76,0.40);              /* island top */
  for(var si=0;si<3;si++){
    var sc=pick(CARCOL);
    addBox(ix-2.0+si*2.0,1.00,iz-0.5,1.5,0.10,1.1,sc[0],sc[1],sc[2],0.15);
    var sc2=pick(CARCOL);
    addBox(ix-2.0+si*2.0,1.12,iz-0.5,1.4,0.10,1.0,sc2[0],sc2[1],sc2[2],0.15);
    var sc3=pick(CARCOL);
    addBox(ix-2.0+si*2.0,1.24,iz-0.5,1.3,0.10,0.9,sc3[0],sc3[1],sc3[2],0.15);
    addBox(ix-2.0+si*2.0,1.02,iz+0.75,1.4,0.12,0.8,0.90,0.88,0.84,0.20);  /* price cards */
  }
  addCol(ix,iz,6.2,2.6);
  addProp('shelf',ix,iz+1.9,3.4);
  /* two dressed mannequins on plinths either side of the island */
  for(var mn=-1;mn<=1;mn+=2){
    var mx=ix+mn*4.4, mz=iz;
    var mc=pick(CARCOL);
    addBox(mx,0.12,mz,0.92,0.24,0.92,0.30,0.30,0.34,0.20);           /* plinth */
    addBox(mx,0.60,mz,0.16,0.90,0.16,0.56,0.57,0.61,0.30);           /* stand */
    addBox(mx,1.44,mz,0.62,0.98,0.34,mc[0],mc[1],mc[2],0.18);        /* torso */
    addBox(mx,1.10,mz,0.54,0.42,0.30,mc[0]*0.62,mc[1]*0.62,mc[2]*0.62,0.14); /* skirt/trousers */
    addBox(mx,2.08,mz,0.26,0.26,0.26,0.86,0.76,0.66,0.30);           /* head */
    addBox(mx,1.62,mz,0.76,0.10,0.36,mc[0]*1.1,mc[1]*1.1,mc[2]*1.1,0.25); /* shoulders */
    addCol(mx,mz,0.95,0.95);
    addProp('shelf',mx,mz+1.1,2.6);
  }
  /* a bench by the door, and a board over the island saying what the shop sells */
  addBox(o.x-5.6,0.24,o.z+6.2,2.4,0.20,0.7,0.52,0.40,0.30,0.20);
  addBox(o.x-5.6,0.10,o.z+6.2,2.0,0.24,0.5,0.34,0.26,0.20,0.15);
  addCol(o.x-5.6,o.z+6.2,2.4,0.7);
  addProp('shelf',o.x-5.6,o.z+5.4,2.4);
  addBox(ix,3.30,iz-1.4,5.2,0.90,0.10,1.10,1.02,0.86,0.45);          /* lit price board */
  addBox(ix,3.30,iz-1.47,5.7,1.16,0.06,0.26,0.22,0.18,0.20);         /* dark frame around it */
  /* hung from the ceiling: without the rods the board was a lit slab floating in the air */
  addBox(ix-1.9,4.12,iz-1.42,0.06,0.78,0.06,0.30,0.30,0.34,0.30);
  addBox(ix+1.9,4.12,iz-1.42,0.06,0.78,0.06,0.30,0.30,0.34,0.30);
}
/* ---------------- electronics: phones on tables, a wall of screens ---------------- */
function buildElectronicsRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.30,0.33,0.38],[0.88,0.90,0.93],[0.92,0.94,0.97],TEXID.tiles);
  for(var t=0;t<3;t++){
    var tx=o.x-7.0+t*6.0, tz=o.z-5.2;
    addBox(tx,0.52,tz,4.4,1.04,1.8,0.24,0.26,0.30,0.12);
    addBox(tx,1.08,tz,4.6,0.10,2.0,0.34,0.36,0.40,0.25);
    for(var i=0;i<5;i++){
      addBox(tx-1.8+i*0.9,1.22,tz,0.34,0.16,0.62,0.10,0.11,0.13,0.35);
      addBox(tx-1.8+i*0.9,1.31,tz,0.30,0.02,0.56,0.30,0.62,0.90,0.70);
    }
    addCol(tx,tz,4.4,1.8);
    addProp('shelf',tx,tz+1.8,3.2);
  }
  /* a wall of televisions */
  for(var v=0;v<4;v++){
    addBox(o.x-6.0+v*4.0,2.30,o.z-9.5,2.6,1.6,0.16,0.08,0.09,0.11,0.30);
    addBox(o.x-6.0+v*4.0,2.30,o.z-9.40,2.4,1.4,0.04,0.26,0.56,0.80,0.65);
  }
  /* counter with a till and a phone on it */
  var cx=o.x+7.6, cz=o.z+5.8;
  addCounter(cx,cz,5.4,1.5,0.30,0.33,0.38,0.66,0.70,0.76);
  addBox(cx+1.6,1.46,cz,0.7,0.42,0.6,0.16,0.17,0.20,0.35);
  addBox(cx-1.4,1.34,cz,0.3,0.14,0.6,0.10,0.11,0.13,0.35);
  addCol(cx,cz,5.4,1.4);
  addProp('cashier',cx,cz-1.8,3.4);
  addProp('work',cx-3.0,cz-1.8,3.0);
  /* a charging bar with cables */
  addBox(o.x-11.0,1.30,o.z+1.0,0.12,1.20,5.0,0.20,0.22,0.26,0.25);
  for(var c2=0;c2<6;c2++)addBox(o.x-10.8,1.10,o.z-1.2+c2*0.9,0.10,0.60,0.06,0.60,0.62,0.66,0.30);
}
/* ---------------- pharmacy: white shelves, a green cross, a cold case ---------------- */
function buildPharmacyRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.82,0.86,0.84],[0.95,0.96,0.96],[0.97,0.98,0.98],TEXID.tiles);
  var xs=[-7.5,-2.5,2.5];
  for(var i=0;i<xs.length;i++){
    var sx=o.x+xs[i], sz=o.z-5.6;
    addBox(sx,0.95,sz,4.4,1.90,1.2,0.90,0.92,0.92,0.20);
    for(var sh=0;sh<4;sh++){
      addBox(sx,0.42+sh*0.46,sz+0.66,4.2,0.05,0.06,0.80,0.84,0.86,0.35);
      for(var j=0;j<7;j++){
        var cc=[[0.90,0.92,0.94],[0.62,0.84,0.70],[0.92,0.80,0.56],[0.72,0.78,0.92]][(j+i+sh)%4];
        addBox(sx-1.8+j*0.6,0.56+sh*0.46,sz+0.64,0.30,0.26,0.22,cc[0],cc[1],cc[2],0.15);
      }
    }
    addCol(sx,sz,4.4,1.2);
    addProp('shelf',sx,sz+1.7,3.0);
  }
  /* the green cross on the back wall */
  addBox(o.x,3.30,o.z-9.5,1.60,0.50,0.14,0.16,0.70,0.36,0.55);
  addBox(o.x,3.30,o.z-9.5,0.50,1.60,0.14,0.16,0.70,0.36,0.55);
  /* cold case with a glass front */
  addBox(o.x+9.4,1.00,o.z-4.0,2.6,2.00,1.2,0.86,0.90,0.92,0.25);
  addBox(o.x+9.4,1.00,o.z-3.38,2.3,1.80,0.06,0.52,0.70,0.84,0.70);
  addCol(o.x+9.4,o.z-4.0,2.6,1.2);
  /* counter */
  var cx=o.x-8.6, cz=o.z+6.2;
  addCounter(cx,cz,5.0,1.5,0.86,0.88,0.88,0.52,0.64,0.58);
  addBox(cx+1.5,1.44,cz,0.7,0.40,0.6,0.20,0.22,0.26,0.35);
  addCol(cx,cz,5.0,1.4);
  addProp('cashier',cx,cz-1.8,3.4);
  addProp('work',cx-2.6,cz-1.8,3.0);
}
/* ---------------- cafe: small tables, a bar, a pastry case ---------------- */
function buildCafeRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.46,0.34,0.26],[0.90,0.86,0.78],[0.95,0.93,0.88],TEXID.wood);
  var spots=[[o.x-6.5,o.z-4.0],[o.x-1.5,o.z-4.0],[o.x+3.5,o.z-4.0],
             [o.x-6.5,o.z+1.5],[o.x-1.5,o.z+1.5],[o.x+3.5,o.z+1.5],
             [o.x-6.5,o.z+6.5],[o.x-1.5,o.z+6.5]];
  for(var i=0;i<spots.length;i++){
    var tx=spots[i][0], tz=spots[i][1];
    addBox(tx,0.72,tz,0.95,0.07,0.95,0.56,0.40,0.28,0.15);
    addBox(tx,0.36,tz,0.12,0.72,0.12,0.30,0.24,0.18,0.25);
    addBox(tx,0.03,tz,0.56,0.06,0.56,0.26,0.20,0.16,0.15);
    addBox(tx-0.18,0.80,tz,0.22,0.05,0.22,0.96,0.94,0.90,0.25);   /* cup */
    addCol(tx,tz,0.95,0.95);
    for(var c2=0;c2<2;c2++){
      var ox2=(c2===0?-0.75:0.75);
      addBox(tx+ox2,0.42,tz,0.40,0.07,0.40,0.50,0.34,0.24,0.12);
      addBox(tx+ox2+(c2===0?-0.17:0.17),0.66,tz,0.06,0.48,0.40,0.46,0.30,0.22,0.12);
    }
  }
  /* the bar with an espresso machine and a pastry case */
  var bx=o.x+9.0, bz=o.z+1.0;
  addBox(bx,0.58,bz,1.6,1.16,8.0,0.40,0.28,0.20,0.12);
  addBox(bx,1.20,bz,1.9,0.10,8.2,0.72,0.70,0.66,0.25);
  addBox(bx,1.52,bz-2.2,1.2,0.52,1.0,0.60,0.62,0.66,0.40);        /* espresso machine */
  addBox(bx,1.44,bz-2.2,0.7,0.10,0.7,0.30,0.32,0.34,0.30);
  addBox(bx,1.44,bz+1.6,1.3,0.44,2.2,0.82,0.88,0.90,0.60);        /* pastry case */
  for(var pf=0;pf<4;pf++)addBox(bx,1.34,bz+0.9+pf*0.5,1.0,0.10,0.34,0.88,0.66,0.36,0.20);
  addCol(bx,bz,1.6,8.0);
  addProp('cashier',bx-1.5,bz+2.4,3.2);
  addProp('work',bx-1.5,bz-2.6,3.0);
  addProp('shelf',bx-1.5,bz+0.2,3.0);
  /* stools at the bar */
  for(var s2=0;s2<4;s2++)addBox(bx-1.6,0.62,bz-2.4+s2*1.6,0.44,0.08,0.44,0.52,0.36,0.26,0.15);
  /* menu board on the wall */
  addBox(o.x-11.6,2.60,o.z-1.0,0.12,1.60,2.6,0.16,0.18,0.20,0.30);
  addBox(o.x-11.5,2.60,o.z-1.0,0.04,1.40,2.4,0.30,0.26,0.24,0.35);
}
/* ---------------- sport: balls, shoes, mats ---------------- */
function buildSportRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.34,0.40,0.46],[0.88,0.90,0.92],[0.93,0.94,0.96],TEXID.tiles);
  /* ball bin */
  var bx=o.x-7.0, bz=o.z-5.0;
  addBox(bx,0.45,bz,2.6,0.90,2.6,0.36,0.38,0.42,0.12);
  addBox(bx,0.94,bz,2.6,0.10,2.6,0.28,0.30,0.34,0.20);
  for(var i=0;i<9;i++){
    var cc=[[0.92,0.42,0.30],[0.30,0.62,0.90],[0.94,0.86,0.34],[0.36,0.72,0.44]][i%4];
    addBox(bx-0.8+(i%3)*0.8,1.10,bz-0.8+Math.floor(i/3)*0.8,0.42,0.42,0.42,cc[0],cc[1],cc[2],0.25);
  }
  addCol(bx,bz,2.6,2.6);
  addProp('shelf',bx,bz+2.2,3.0);
  /* shoe wall */
  for(var sh=0;sh<4;sh++){
    addBox(o.x+3.0,0.50+sh*0.42,o.z-6.4,9.0,0.06,0.55,0.74,0.76,0.80,0.30);
    for(var j=0;j<12;j++){
      var cc2=pick(CARCOL);
      addBox(o.x-1.3+j*0.76,0.62+sh*0.42,o.z-6.4,0.46,0.20,0.34,cc2[0],cc2[1],cc2[2],0.15);
    }
  }
  addBox(o.x+3.0,1.10,o.z-6.9,9.4,2.20,0.14,0.42,0.46,0.52,0.15);
  addCol(o.x+3.0,o.z-6.4,9.4,0.6);
  /* rolled mats leaning in a rack */
  addBox(o.x+10.6,0.80,o.z+2.0,0.10,1.60,3.2,0.50,0.52,0.56,0.25);
  for(var m2=0;m2<5;m2++){
    var cc3=[[0.30,0.60,0.50],[0.70,0.40,0.34],[0.34,0.44,0.66],[0.66,0.62,0.30],[0.42,0.34,0.52]][m2];
    addBox(o.x+10.2,0.90,o.z+0.8+m2*0.6,0.34,1.80,0.42,cc3[0],cc3[1],cc3[2],0.20);
  }
  /* counter */
  var cx=o.x-9.4, cz=o.z+6.2;
  addCounter(cx,cz,5.0,1.5,0.36,0.42,0.50,0.84,0.72,0.52);
  addBox(cx+1.5,1.44,cz,0.7,0.40,0.6,0.20,0.22,0.26,0.35);
  addCol(cx,cz,5.0,1.4);
  addProp('cashier',cx,cz-1.8,3.4);
  addProp('work',cx-2.6,cz-1.8,3.0);
}
/* ---------------- grocery: crates of produce, baskets, a scale ---------------- */
function buildGroceryRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.62,0.60,0.50],[0.90,0.89,0.82],[0.95,0.94,0.90],TEXID.tiles);
  /* produce crates in two rows */
  for(var r2=0;r2<2;r2++)for(var c2=0;c2<5;c2++){
    var gx=o.x-9.0+c2*3.6, gz=o.z-5.6+r2*3.2;
    addBox(gx,0.30,gz,2.4,0.60,1.8,0.62,0.48,0.30,0.12);
    addBox(gx,0.62,gz,2.3,0.06,1.7,0.48,0.36,0.22,0.15);
    var cc=[[0.86,0.36,0.28],[0.92,0.74,0.24],[0.36,0.66,0.30],[0.72,0.44,0.72],[0.90,0.52,0.26]][c2];
    for(var i=0;i<6;i++)addBox(gx-0.7+(i%3)*0.7,0.76,gz-0.4+Math.floor(i/3)*0.8,0.44,0.28,0.44,cc[0],cc[1],cc[2],0.20);
    addCol(gx,gz,2.4,1.8);
  }
  addProp('shelf',o.x-9.0,o.z-4.0,3.2);
  addProp('shelf',o.x-1.8,o.z-4.0,3.2);
  /* a shelf of tins down the right */
  addBox(o.x+8.4,0.95,o.z-3.0,1.3,1.90,8.0,0.68,0.62,0.50,0.15);
  for(var sh=0;sh<4;sh++)for(var j=0;j<10;j++){
    var cc2=[[0.80,0.30,0.26],[0.34,0.56,0.40],[0.86,0.76,0.34],[0.50,0.52,0.58]][(sh+j)%4];
    addBox(o.x+8.4,0.42+sh*0.46,o.z-6.4+j*0.76,0.34,0.30,0.34,cc2[0],cc2[1],cc2[2],0.18);
  }
  addCol(o.x+8.4,o.z-3.0,1.3,8.0);
  addProp('shelf',o.x+7.0,o.z-3.0,3.0);
  /* counter with a scale and baskets */
  var cx=o.x-8.6, cz=o.z+6.4;
  addCounter(cx,cz,5.0,1.5,0.62,0.48,0.32,0.88,0.80,0.66);
  addBox(cx-1.2,1.40,cz,0.7,0.30,0.6,0.80,0.82,0.84,0.35);   /* scale */
  addBox(cx+1.5,1.44,cz,0.7,0.40,0.6,0.20,0.22,0.26,0.35);
  addCol(cx,cz,5.0,1.4);
  addProp('cashier',cx,cz-1.8,3.4);
  addProp('work',cx-2.6,cz-1.8,3.0);
  addBox(o.x-11.0,0.5,o.z+2.0,1.2,1.0,1.2,0.86,0.34,0.30,0.20);
}
/* ---------------- the restaurant: tables, chairs and food ---------------- */
function buildRestaurantRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.42,0.33,0.28],[0.90,0.84,0.74],[0.96,0.93,0.88],TEXID.wood);
  /* the service counter down the left, with a coffee machine and a glass case of food */
  var cx=o.x-8.6, cz=o.z-5.6;
  addCounter(cx,cz,7.2,1.6,0.52,0.34,0.24,0.88,0.78,0.62);
  addBox(cx-2.2,1.44,cz,1.1,0.46,0.9,0.30,0.32,0.36,0.35);   /* coffee machine */
  addBox(cx-2.2,1.70,cz,0.7,0.10,0.6,0.62,0.64,0.68,0.30);
  addBox(cx+1.6,1.36,cz,2.6,0.34,1.2,0.78,0.88,0.92,0.55);   /* glass display case */
  for(var pf=0;pf<4;pf++)addBox(cx+0.6+pf*0.7,1.30,cz,0.5,0.14,0.7,0.92,0.72,0.42,0.15);
  addCol(cx,cz,7.2,1.5);
  addProp('cashier',cx+2.0,cz-1.9,3.4);
  addProp('work',cx-1.0,cz-1.9,3.0);
  addProp('shelf',cx-3.0,cz-1.9,3.0);
  /* the pass: plates waiting under a heat lamp */
  addBox(cx,1.55,cz-2.6,3.2,0.08,0.7,0.70,0.72,0.76,0.30);
  for(var pw=0;pw<3;pw++)addBox(cx-1.0+pw*1.0,1.62,cz-2.6,0.44,0.10,0.44,0.95,0.95,0.92,0.20);
  /* tables: a top, a leg, four chairs, a plate and a glass */
  var spots=[[o.x-2.0,o.z-5.0],[o.x+3.4,o.z-5.0],[o.x+8.4,o.z-5.0],
             [o.x-2.0,o.z+0.6],[o.x+3.4,o.z+0.6],[o.x+8.4,o.z+0.6],
             [o.x-2.0,o.z+6.0],[o.x+3.4,o.z+6.0],[o.x+8.4,o.z+6.0]];
  for(var i=0;i<spots.length;i++){
    var tx=spots[i][0], tz=spots[i][1];
    addBox(tx,0.74,tz,1.30,0.09,1.30,0.62,0.44,0.30,0.15);   /* top */
    addBox(tx,0.37,tz,0.16,0.74,0.16,0.34,0.26,0.20,0.20);   /* leg */
    addBox(tx,0.03,tz,0.70,0.06,0.70,0.30,0.24,0.18,0.15);   /* foot */
    addBox(tx-0.34,0.86,tz-0.20,0.34,0.05,0.34,0.96,0.96,0.94,0.20);  /* plate */
    addBox(tx+0.30,0.86,tz+0.22,0.14,0.16,0.14,0.80,0.90,0.96,0.45);  /* glass */
    addBox(tx-0.34,0.90,tz-0.20,0.22,0.05,0.22,0.86,0.62,0.36,0.10);  /* food */
    addCol(tx,tz,1.30,1.30);
    var ch=[[-0.95,0],[0.95,0],[0,-0.95],[0,0.95]];
    for(var c2=0;c2<4;c2++){
      var hx2=tx+ch[c2][0], hz2=tz+ch[c2][1];
      addBox(hx2,0.44,hz2,0.46,0.08,0.46,0.58,0.40,0.28,0.12);          /* seat */
      var bx2=(ch[c2][0]===0)?0:(ch[c2][0]<0?-0.21:0.21);
      var bz2=(ch[c2][1]===0)?0:(ch[c2][1]<0?-0.21:0.21);
      addBox(hx2+bx2,0.72,hz2+bz2,(ch[c2][0]===0?0.46:0.07),0.56,(ch[c2][1]===0?0.46:0.07),0.54,0.36,0.26,0.12);
    }
  }
  /* hanging lamps over the middle row and a plant by the door */
  for(var hl=0;hl<3;hl++){
    var lz=o.z-5.0+hl*5.6;
    addBox(o.x+3.4,3.55,lz,0.06,1.10,0.06,0.20,0.20,0.22,0.30);
    addBox(o.x+3.4,2.92,lz,0.62,0.30,0.62,0.96,0.86,0.62,0.55);
  }
  addBox(o.x+10.6,0.35,o.z+7.6,0.9,0.7,0.9,0.36,0.30,0.24,0.1);
  addBox(o.x+10.6,1.05,o.z+7.6,0.8,0.8,0.8,0.24,0.52,0.26,0.1);
}
/* ---------------- the decor shop: things to look at, not groceries ---------------- */
function buildDecorRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.55,0.50,0.58],[0.92,0.91,0.94],[0.95,0.95,0.97],TEXID.tiles);
  /* pedestals with a piece on each: lamp, vase, clock, sculpture */
  var px=[o.x-7.6,o.x-3.8,o.x,o.x+3.8,o.x+7.6];
  for(var i=0;i<px.length;i++){
    var pz=o.z-5.2;
    addBox(px[i],0.45,pz,0.9,0.90,0.9,0.86,0.85,0.88,0.18);
    addBox(px[i],0.93,pz,1.0,0.06,1.0,0.62,0.60,0.66,0.20);
    if(i===0){ addBox(px[i],1.30,pz,0.34,0.66,0.34,0.96,0.92,0.70,0.55); addBox(px[i],1.66,pz,0.46,0.20,0.46,0.98,0.86,0.52,0.60); }
    else if(i===1){ addBox(px[i],1.22,pz,0.30,0.52,0.30,0.34,0.52,0.62,0.55); addBox(px[i],1.50,pz,0.20,0.14,0.20,0.30,0.46,0.56,0.50); }
    else if(i===2){ addBox(px[i],1.20,pz,0.34,0.44,0.34,0.58,0.36,0.24,0.35); addBox(px[i],1.20,pz-0.18,0.22,0.22,0.02,0.96,0.94,0.88,0.55); }
    else if(i===3){ addBox(px[i],1.28,pz,0.26,0.62,0.26,0.90,0.74,0.34,0.60); addBox(px[i],1.62,pz,0.42,0.16,0.42,0.86,0.70,0.30,0.60); }
    else { addBox(px[i],1.24,pz,0.44,0.56,0.44,0.40,0.44,0.50,0.45); addBox(px[i],1.58,pz,0.24,0.18,0.24,0.36,0.40,0.46,0.45); }
    addCol(px[i],pz,1.0,1.0);
  }
  /* a sofa and a rug set out as a room, with a floor lamp and a side table */
  addBox(o.x-6.4,0.44,o.z+2.4,3.4,0.86,1.5,0.44,0.32,0.46,0.10);
  addBox(o.x-6.4,0.90,o.z+3.1,3.4,0.72,0.42,0.40,0.28,0.42,0.10);
  addBox(o.x-6.4,0.92,o.z+1.5,0.42,0.60,1.5,0.48,0.34,0.50,0.10);
  addBox(o.x-6.4,0.92,o.z+3.3,0.42,0.60,1.5,0.48,0.34,0.50,0.10);
  addCol(o.x-6.4,o.z+2.4,3.4,1.5);
  addBox(o.x-6.4,0.02,o.z+2.4,6.4,0.05,5.4,0.56,0.34,0.52,0.10);
  addBox(o.x-2.6,0.30,o.z+4.4,1.0,0.60,1.0,0.52,0.40,0.30,0.12);
  addBox(o.x-2.6,0.78,o.z+4.4,0.34,0.36,0.34,0.94,0.90,0.76,0.55);
  addBox(o.x-2.6,1.44,o.z+4.4,0.60,0.10,0.60,0.98,0.90,0.64,0.55);
  addBox(o.x-2.6,0.90,o.z+4.4,0.06,1.10,0.06,0.30,0.30,0.34,0.30);
  /* a wall of framed pictures and two carpet rolls leaning by the wall */
  for(var f2=0;f2<4;f2++){
    var fx=o.x+2.2+f2*1.7;
    addBox(fx,2.30,o.z-9.6,1.30,1.60,0.10,0.62,0.52,0.40,0.20);
    addBox(fx,2.30,o.z-9.52,1.06,1.34,0.04,0.40,0.58,0.70,0.30);
  }
  addBox(o.x+9.6,0.60,o.z-1.0,0.9,1.20,0.9,0.70,0.36,0.34,0.12);
  addBox(o.x+9.6,1.45,o.z-1.0,0.94,0.50,0.94,0.34,0.44,0.62,0.15);
  addBox(o.x+11.2,0.55,o.z-1.0,0.9,1.10,0.9,0.44,0.56,0.40,0.12);
  /* the counter and the till */
  var cx=o.x+7.0, cz=o.z+6.4;
  addCounter(cx,cz,5.0,1.5,0.56,0.42,0.30,0.86,0.76,0.60);
  addBox(cx+1.6,1.46,cz,0.7,0.42,0.6,0.26,0.28,0.32,0.35);
  addCol(cx,cz,5.0,1.4);
  addProp('cashier',cx,cz-1.8,3.4);
  addProp('shelf',cx-2.4,cz-1.8,3.0);
}
/* ---------------- the gym: its own room, not the market ---------------- */
function buildGymRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.34,0.35,0.37],[0.86,0.87,0.88],[0.92,0.92,0.93],TEXID.tiles);
  /* mirror wall down the left side, floor to near the ceiling */
  var mx=o.x-w/2+0.55;
  addBox(mx,2.20,o.z,0.10,4.10,d-3.2,0.80,0.86,0.90,0.85);
  addBox(mx+0.07,2.20,o.z,0.04,3.90,d-3.6,0.88,0.93,0.97,0.95);
  for(var mi=-1;mi<=1;mi++)addBox(mx+0.10,2.20,o.z+mi*5.6,0.06,4.00,0.10,0.55,0.58,0.62,0.30);
  addBox(mx+0.10,4.28,o.z,0.12,0.16,d-3.0,0.92,0.92,0.94,0.40);
  /* treadmills in a row facing the mirror */
  for(var t2=0;t2<4;t2++){
    var tz=o.z-6.2+t2*3.4;
    addBox(o.x-8.4,0.16,tz,2.3,0.16,1.0,0.20,0.22,0.26,0.10);      /* deck */
    addBox(o.x-8.4,0.34,tz,2.0,0.14,0.78,0.12,0.13,0.15,0.20);      /* belt */
    addBox(o.x-9.42,0.72,tz,0.24,1.30,0.86,0.62,0.64,0.68,0.25);    /* upright */
    addBox(o.x-9.30,1.42,tz,0.42,0.36,0.80,0.10,0.11,0.14,0.35);    /* console */
    addBox(o.x-9.16,1.44,tz,0.06,0.24,0.56,0.30,0.80,0.95,0.70);    /* screen */
    addBox(o.x-8.9,1.06,tz-0.44,0.10,0.10,0.86,0.70,0.72,0.76,0.30);/* rails */
    addBox(o.x-8.9,1.06,tz+0.44,0.10,0.10,0.86,0.70,0.72,0.76,0.30);
    addCol(o.x-8.4,tz,2.3,1.0);
  }
  /* weight benches with a rack of plates over each */
  for(var b2=0;b2<3;b2++){
    var bz=o.z+5.6-b2*3.2;
    addBox(o.x+3.4,0.42,bz,2.1,0.20,0.72,0.16,0.17,0.20,0.15);     /* bench pad */
    addBox(o.x+3.4,0.24,bz,1.9,0.36,0.60,0.34,0.35,0.38,0.15);     /* frame */
    addBox(o.x+2.2,0.90,bz,0.12,1.70,0.12,0.55,0.57,0.60,0.30);    /* uprights */
    addBox(o.x+4.6,0.90,bz,0.12,1.70,0.12,0.55,0.57,0.60,0.30);
    addBox(o.x+3.4,1.72,bz,2.60,0.10,0.10,0.62,0.64,0.66,0.35);    /* barbell */
    addBox(o.x+2.55,1.72,bz,0.16,0.62,0.62,0.10,0.11,0.13,0.20);   /* plates */
    addBox(o.x+4.25,1.72,bz,0.16,0.62,0.62,0.10,0.11,0.13,0.20);
    addCol(o.x+3.4,bz,2.4,1.4);
  }
  /* dumbbell rack along the back wall */
  addBox(o.x-1.0,0.52,o.z+d/2-1.1,9.0,0.22,0.90,0.30,0.31,0.34,0.12);
  addBox(o.x-1.0,0.22,o.z+d/2-1.1,9.0,0.44,0.80,0.22,0.23,0.26,0.12);
  addCol(o.x-1.0,o.z+d/2-1.1,9.0,0.9);
  for(var dm=0;dm<12;dm++){
    var dxm=o.x-5.1+dm*0.76, sc=0.10+0.022*(dm%4);
    addBox(dxm,0.70,o.z+d/2-1.1,0.13,sc*2.2,sc*2.2,0.13,0.14,0.16,0.25);
    addBox(dxm,0.70,o.z+d/2-1.1,0.46,sc,sc,0.10,0.11,0.13,0.20);
  }
  /* mat area with a couple of kettlebells */
  addBox(o.x+8.2,0.06,o.z-3.2,7.0,0.10,7.0,0.22,0.44,0.34,0.10);
  addBox(o.x+8.2,0.13,o.z-3.2,6.6,0.04,6.6,0.26,0.50,0.38,0.10);
  for(var kb=0;kb<3;kb++){
    addBox(o.x+7.0+kb*1.5,0.34,o.z-5.4,0.46,0.46,0.46,0.12,0.13,0.15,0.25);
    addBox(o.x+7.0+kb*1.5,0.62,o.z-5.4,0.22,0.16,0.22,0.20,0.21,0.24,0.20);
  }
  addBox(o.x+11.0,1.30,o.z+4.0,0.10,1.10,1.60,0.12,0.60,0.34,0.50);  /* exit sign */
}
function buildShopRoom(o){
  var w=26,d=20,h=4.6;
  roomShell(o,w,d,h,[0.62,0.63,0.62],[0.88,0.89,0.90],[0.93,0.93,0.94],TEXID.tiles);
  /* shelves */
  var xs=[-7.5,0,7.5];
  for(var i=0;i<xs.length;i++){
    var sx=o.x+xs[i], sz=o.z-5.5;
    addBox(sx,0.9,sz,7.2,1.8,1.3,0.72,0.74,0.76,0.12);
    addBox(sx,1.9,sz,7.4,0.14,1.5,0.55,0.58,0.62,0.2);
    addBox(sx,0.15,sz,7.2,0.1,1.5,0.30,0.32,0.34,0.1);
    addCol(sx,sz,7.2,1.3);
    for(var j=0;j<7;j++){
      var cc=pick(CARCOL);
      addBox(sx-3+j*1.0,2.15,sz,0.7,0.5,0.9,cc[0],cc[1],cc[2],0.15);
    }
    addProp('shelf',sx,sz+1.9,3.2);
  }
  /* cashier */
  var cx=o.x+8.5, cz=o.z+6.0;
  addBox(cx,0.62,cz,5.0,1.24,1.5,0.78,0.62,0.42,0.12);
  addBox(cx,1.32,cz,5.2,0.12,1.7,0.92,0.92,0.90,0.2);
  addBox(cx+1.4,1.6,cz,0.7,0.5,0.6,0.24,0.26,0.30,0.3);
  addCol(cx,cz,5.0,1.5);
  addProp('cashier',cx,cz-1.8,3.4);
  /* the restaurant counter: take a shift here */
  addProp('work',cx-4.2,cz-1.2,3.0);
  /* wall TV over the corner seating (the cafe leaves it on) */
  addBox(o.x+12.7,2.6,o.z-2.0,0.22,2.6,4.6,0.10,0.11,0.14,0.3);
  addBox(o.x+12.6,2.6,o.z-2.0,0.10,2.2,4.1,0.24,0.58,0.82,0.55);
  addBox(o.x+12.5,0.42,o.z-2.0,0.6,0.5,4.4,0.34,0.26,0.20,0.12);
  addCol(o.x+12.3,o.z-2.0,0.6,4.4);
  addBox(o.x+9.2,0.30,o.z-2.0,2.4,0.6,1.6,0.62,0.30,0.26,0.1);
  addBox(o.x+9.2,0.72,o.z-2.0,2.4,0.6,0.4,0.56,0.26,0.22,0.1);
  addProp('tv',o.x+9.6,o.z-2.0,2.9);
  /* baskets + signs */
  addBox(o.x-8.5,0.5,o.z+6.0,1.4,1.0,1.4,0.86,0.30,0.28,0.2);
  addBox(o.x-8.5,1.15,o.z+6.0,1.5,0.12,1.5,0.95,0.42,0.36,0.2);
}
function buildMosqueRoom(o){
  var w=28,d=24,h=6.5;
  roomShell(o,w,d,h,[0.72,0.86,0.76],[0.90,0.88,0.80],[0.86,0.84,0.76],TEXID.carpet);
  /* carpet stripes */
  for(var i=0;i<6;i++)addBox(o.x,0.03,o.z-9+i*3.2,w-1.2,0.05,0.35,0.62,0.58,0.40,0.1);
  /* mihrab on far wall */
  addBox(o.x,h*0.42,o.z-d/2+0.35,6.0,5.0,0.5,0.20,0.40,0.35,0.3);
  addBox(o.x,h*0.86,o.z-d/2+0.45,6.8,0.6,0.7,0.84,0.70,0.34,0.25);
  addBox(o.x,h*0.14,o.z-d/2+0.55,6.6,0.4,0.8,0.84,0.70,0.34,0.25);
  addProp('mihrab',o.x,o.z-d/2+2.2,3.4);
  /* columns */
  for(var cx2=-1;cx2<=1;cx2+=2)for(var cz2=-1;cz2<=1;cz2+=2){
    var px=o.x+cx2*8.5, pz=o.z+cz2*6.5;
    addBox(px,h/2,pz,1.6,h,1.6,0.88,0.86,0.78,0.1);
    addCol(px,pz,1.6,1.6);
  }
  /* chandelier */
  addBox(o.x,h-0.9,o.z,2.6,0.35,2.6,0.86,0.72,0.36,0.4);
  addBox(o.x,h-1.5,o.z,0.3,1.0,0.3,0.80,0.66,0.32,0.3);
  /* shoe rack near the door */
  addBox(o.x-7.5,0.4,o.z+d/2-2.6,4.0,0.8,1.0,0.55,0.40,0.26,0.1);
  addCol(o.x-7.5,o.z+d/2-2.6,4.0,1.0);
}
function buildHouseRoom(o,withUp){
  var w=20,d=16,h=3.6;
  roomShell(o,w,d,h,[0.56,0.41,0.29],[0.90,0.86,0.78],[0.95,0.94,0.91],TEXID.wood);
  /* rug */
  addBox(o.x-1,0.04,o.z+1,8.0,0.05,6.0,0.62,0.24,0.26,0.1);
  /* sofa */
  addBox(o.x-5.5,0.45,o.z+3.5,5.0,0.9,1.6,0.28,0.34,0.48,0.1);
  addBox(o.x-5.5,0.95,o.z+4.2,5.0,0.9,0.4,0.24,0.30,0.44,0.1);
  addCol(o.x-5.5,o.z+3.5,5.0,1.6);
  /* TV on a stand: the screen used to be 4.2 m wide and 2.4 m tall with its bottom 0.35 m off
     the floor, so it read as a blue panel standing on the ground. a real screen on a low
     cabinet, with the middle of the picture at eye height when he is standing. */
  /* wall mounted, on the back wall of the room, facing the sofa: a bracket on the wall, a bezel
     and a screen, with the middle of the picture at standing eye height. no cabinet, nothing on
     the floor. */
  addBox(o.x-5.5,1.75,o.z-7.86,0.60,0.50,0.16,0.16,0.17,0.19,0.3);
  addBox(o.x-5.5,1.75,o.z-7.74,2.66,1.56,0.12,0.10,0.11,0.13,0.3);
  addBox(o.x-5.5,1.75,o.z-7.66,2.46,1.38,0.05,0.16,0.38,0.58,0.5);
  addProp('tv',o.x-5.5,o.z-6.4,2.8);
  /* coffee table */
  addBox(o.x-1,0.42,o.z+1,2.6,0.16,1.4,0.48,0.34,0.24,0.1);
  addCol(o.x-1,o.z+1,2.6,1.4);
  /* bed */
  addBox(o.x+6,0.42,o.z-2,3.6,0.75,6.0,0.42,0.30,0.24,0.08);
  addBox(o.x+6,0.88,o.z-2,3.4,0.2,5.6,0.86,0.86,0.90,0.1);
  addBox(o.x+6,1.02,o.z-4.2,2.6,0.4,1.2,0.94,0.94,0.96,0.1);
  addCol(o.x+6,o.z-2,3.6,6.0);
  addProp('bed',o.x+4.2,o.z-2,2.8);
  /* kitchen counter */
  addBox(o.x+6,0.45,o.z+6.2,6.0,0.9,1.2,0.72,0.72,0.70,0.15);
  addBox(o.x+6,0.94,o.z+6.2,6.2,0.1,1.4,0.28,0.30,0.32,0.3);
  addCol(o.x+6,o.z+6.2,6.0,1.2);
  /* the staircase exists only where there is a floor above it: a single-storey house has
     no stairs at all. it runs along the back wall, clear of the sofa, the bed and the TV. */
  if(withUp){
    /* the flight runs along the back wall, not across the middle of the room: twelve 20 cm
       risers, each tread 46 cm deep, so it is a stair you can walk up rather than a plinth.
       nothing here is a collider: the whole flight is walkable, and stairYAt() below is what
       carries him up it. */
    /* the flight used to sit with its 2 m width against the back wall, so the wall and the handrail
       ran through the bottom of it and the top of the flight was inside the wall. pulled 0.4 m
       clear of the wall so the whole width of every tread is walkable. */
    var sx0=o.x-8.4, sz0=o.z-6.5, STN=12, STR=0.20, STD=0.46, STW=2.0;
    var topY=0.16+STN*STR;
    for(var st=0;st<STN;st++){
      var hh=0.16+(st+1)*STR;
      addBox(sx0+st*STD+STD/2,hh/2,sz0,STD,hh,STW,0.74,0.70,0.62,0.05,0,TEXID.wood);
      addBox(sx0+st*STD+STD-0.05,hh+0.01,sz0,0.10,0.02,STW,0.92,0.90,0.84,0.10);
    }
    addBox(sx0+STN*STD+0.55,topY/2,sz0,1.1,topY,STW,0.70,0.66,0.58,0.05,0,TEXID.wood);
    addBox(sx0+STN*STD+0.55,topY+0.02,sz0,1.1,0.04,STW,0.90,0.88,0.82,0.10);
    addBox(sx0+STN*STD+0.55,topY+1.05,o.z-7.94,1.3,2.10,0.10,0.10,0.10,0.12,0.05);
    addBox(sx0+STN*STD-0.12,topY+1.05,o.z-7.90,0.10,2.16,0.14,0.88,0.84,0.76,0.15);
    addBox(sx0+STN*STD+1.22,topY+1.05,o.z-7.90,0.10,2.16,0.14,0.88,0.84,0.76,0.15);
    addBox(sx0+STN*STD+0.55,topY+2.12,o.z-7.90,1.44,0.10,0.14,0.88,0.84,0.76,0.15);
    for(var hr=0;hr<STN;hr+=3){
      addBox(sx0+hr*STD+STD/2,0.16+hr*STR+0.55,sz0-STW/2+0.08,0.07,1.10,0.07,0.62,0.52,0.38,0.20);
    }
    addBox(sx0+STN*STD/2,0.16+STN*STR/2+0.55,sz0-STW/2+0.08,STN*STD,0.07,0.07,0.66,0.56,0.40,0.25);
    STAIR_HOUSE={x0:sx0,x1:sx0+STN*STD+1.1,z0:sz0-STW/2,z1:sz0+STW/2,y0:0.16,y1:topY};
    addProp('stairsUp',sx0+STN*STD+0.55,sz0,2.2);
  }
}

/* ---------------- apartment block: three floors, two flats each ---------------- */
function drawAptPeople(){
  if(!INDOOR||!APT_PEOPLE.length)return;
  var f=INDOOR.floor||0;
  for(var i=0;i<APT_PEOPLE.length;i++){
    var q=APT_PEOPLE[i];
    if(q.f!==f)continue;
    drawHeroAt(q.x,q.y,q.z,q.ry,q.pal);
  }
}
/* a standing person built from boxes: used to put neighbours in the occupied flats */
function standPerson(x,z,y,ry,tc,pc){
  var c=Math.cos(ry),s=Math.sin(ry);
  function put(dx,dy,dz,sx,sy,sz,r,g,b,sp){
    addBox(x+dx*c-dz*s, y+dy, z+dx*s+dz*c, sx,sy,sz, r,g,b, sp===undefined?0.10:sp);
  }
  put(-0.11,0.42,0, 0.17,0.84,0.19, 0.24,0.28,0.40);
  put( 0.11,0.42,0, 0.17,0.84,0.19, 0.24,0.28,0.40);
  put(-0.11,0.06,0.04, 0.18,0.12,0.28, 0.12,0.12,0.14,0.35);
  put( 0.11,0.06,0.04, 0.18,0.12,0.28, 0.12,0.12,0.14,0.35);
  put(0,1.19,0, 0.46,0.66,0.27, tc[0],tc[1],tc[2]);
  put(-0.29,1.16,0.01, 0.13,0.58,0.15, tc[0]*0.90,tc[1]*0.90,tc[2]*0.90);
  put( 0.29,1.16,0.01, 0.13,0.58,0.15, tc[0]*0.90,tc[1]*0.90,tc[2]*0.90);
  put(-0.29,0.84,0.02, 0.11,0.13,0.14, pc[0],pc[1],pc[2]);
  put( 0.29,0.84,0.02, 0.11,0.13,0.14, pc[0],pc[1],pc[2]);
  put(0,1.56,0, 0.11,0.10,0.11, pc[0]*0.95,pc[1]*0.95,pc[2]*0.95);
  put(0,1.70,0, 0.23,0.25,0.23, pc[0],pc[1],pc[2]);
  put(0,1.82,-0.01, 0.24,0.10,0.24, 0.22,0.16,0.11);
  addCol(x,z,0.55,0.55);
}
function buildAptFloor(f){
  var o=aptAt(f), w=34,d=24,h=4.4;
  roomShell(o,w,d,h,[0.58,0.42,0.30],[0.90,0.88,0.82],[0.95,0.94,0.90],TEXID.wood);
  /* the flat had walls and no ceiling, so every interior shot looked out over the top of the
     bedroom wall at the outside face of another wall and read it as a ceiling with a light leak.
     one slab over the whole plate closes the box. */
  /* the colour was passed as an ARRAY into addBox, which takes r,g,b as three numbers: r became
     the array and the slab was built with a NaN colour, so the ceiling drew as a dark green band
     across the top of every shot that looked up at a wall's top edge. five calls had it. */
  addBox(o.x,h+0.16,o.z,w,0.32,d,0.84,0.85,0.87,0.05);
  /* the wall stops at h and the slab starts above it, and where the two met the texture ended in
     a ragged dark line all the way round the room. a plain band across the joint makes it one
     edge instead of two that miss. */
  /* 0.5 m from 4.0 up: the ragged edge is the wall texture's own last row and it is about that
     tall, so a thin band above it covered nothing. */
  addBox(o.x,4.15,o.z-d/2,w,0.50,0.46,0.80,0.78,0.72,0.15);
  addBox(o.x,4.15,o.z+d/2,w,0.50,0.46,0.80,0.78,0.72,0.15);
  addBox(o.x-w/2,4.15,o.z,0.46,0.50,d,0.80,0.78,0.72,0.15);
  addBox(o.x+w/2,4.15,o.z,0.46,0.50,d,0.80,0.78,0.72,0.15);
  /* ---- corridor wall: the lift lobby in front, the flats behind two doors ---- */
  (function(){
    var wz=o.z+6.0, gap=2.6, dw=0.34;
    var xs=[[-w/2+1.2,-6.0-gap/2],[-6.0+gap/2+0.0,6.0-gap/2],[6.0+gap/2,w/2-1.2]];
    for(var q=0;q<xs.length;q++){
      var x0=xs[q][0], x1=xs[q][1], cxw=(x0+x1)/2, ww=x1-x0;
      if(ww>0.2){
        addBox(o.x+cxw,h/2,wz,ww,h,dw,0.90,0.88,0.82,0.06);
        addCol(o.x+cxw,wz,ww,dw);
      }
    }
    for(var dd=0;dd<2;dd++){
      var dx0=(dd?6.0-gap/2:-6.0-gap/2);
      addBox(o.x+dx0-0.16,h/2,wz,0.30,h,0.46,0.62,0.52,0.40,0.10);
      addBox(o.x+dx0+gap+0.16,h/2,wz,0.30,h,0.46,0.62,0.52,0.40,0.10);
      /* these two sit FLUSH against the corridor face of the door wall. at +0.12 and +0.13 they
         were buried inside a wall 0.34 thick, and the renderer drew them through it, so the flat's
         own door plate read as a green slab on the living-room wall in the entrance shot. the wall
         face is at wz+0.17, so anything mounted on it starts there. */
      addBox(o.x+dx0+gap/2,h-0.55,wz+0.21,0.52,0.30,0.06,0.92,0.90,0.84,0.20);
      /* who lives here: green plate on an occupied flat, amber for-sale plate on an empty one */
      addBox(o.x+dx0+gap/2,h-0.98,wz+0.22,1.10,0.30,0.06,dd?0.95:0.24,dd?0.76:0.62,dd?0.22:0.34,0.55);
      addBox(o.x+dx0+gap/2,h-0.98,wz+0.26,0.86,0.14,0.03,dd?0.30:0.90,dd?0.22:0.88,dd?0.10:0.80,0.35);
      var dcol=addCol(o.x+dx0+gap/2,wz,gap-0.12,0.30);
      var door={hx:o.x+dx0+0.05,wz:wz,gw:gap-0.10,h:h-0.25,open:0,target:0,col:dcol,f:f,flat:dd};
      APTDOORS.push(door);
      addProp('aptdoor',o.x+dx0+gap/2,wz+1.05,2.1,{door:door});
    }
    for(var cl=-1;cl<=1;cl++)addBox(o.x+cl*9, h-0.10, o.z+9.0, 3.2,0.14,1.6, 1.0,0.99,0.92,0.35);
  })();
  /* ---- lobby dressing: lift, mailboxes, doormat, notice board ---- */
  var bz0=o.z-d/2+0.30;
  /* lift doors on the back wall with a brushed frame and a lit call panel */
  addBox(o.x+11.4,h*0.5,bz0+0.10,3.0,h-0.30,0.24,0.72,0.74,0.78,0.45,0,TEXID.metal);
  addBox(o.x+11.4,h*0.5,bz0+0.24,2.2,h-0.70,0.10,0.55,0.58,0.62,0.60,0,TEXID.metal);
  addBox(o.x+11.4,h*0.5,bz0+0.30,0.10,h-0.80,0.06,0.30,0.32,0.36,0.3);
  addBox(o.x+12.9,1.35,bz0+0.26,0.24,0.46,0.10,0.85,0.72,0.30,0.35);
  addBox(o.x+12.9,1.35,bz0+0.31,0.14,0.16,0.05,1.0,0.85,0.35,0.6);
  addBox(o.x+11.4,h-0.55,bz0+0.26,1.0,0.34,0.08,0.12,0.55,0.30,0.45);
  /* mailboxes: a grid of little doors by the entrance */
  for(var mi=0;mi<6;mi++){
    for(var mj=0;mj<3;mj++){
      addBox(o.x-9.0+mi*0.62,0.75+mj*0.52,o.z+d/2-0.55,0.56,0.46,0.14,0.52,0.54,0.58,0.35,0,TEXID.metal);
      addBox(o.x-9.0+mi*0.62,0.75+mj*0.52,o.z+d/2-0.62,0.20,0.06,0.04,0.90,0.86,0.60,0.3);
    }
  }
  addBox(o.x-9.0+1.6,1.62,o.z+d/2-0.50,4.2,0.10,0.30,0.30,0.32,0.36,0.3);
  /* doormat and a notice board */
  addBox(o.x,0.05,o.z+d/2-1.9,3.4,0.05,1.6,0.34,0.30,0.26,0.05);
  addBox(o.x-13.6,2.0,o.z+d/2-0.62,0.10,1.2,2.2,0.24,0.26,0.30,0.2);
  addBox(o.x-13.5,2.0,o.z+d/2-0.66,0.06,1.0,2.0,0.86,0.84,0.70,0.3);
  /* divider between the two flats, walkway left open at the front */
  /* the divider runs all the way to the corridor wall: the two flats never meet */
  /* the divider used to stop 1.7 m short of the back wall, so the two flats met round the end
     of it: that is the "the flat is open onto the next flat" he reported. it now runs from the
     corridor wall to the back wall with no gap at either end. */
  addBox(o.x,h/2,o.z-3.0,0.35,h,18.2,0.90,0.88,0.82,0.06);
  addCol(o.x,o.z-3.0,0.35,18.2);
  /* ---- flat A: occupied ---- */
  addBox(o.x-8.5,0.04,o.z+2.0,4.2,0.05,3.0,0.60,0.26,0.24,0.1);
  /* removed: its back stood against the front door and read as a blue plank on the floor. */
  /* removed: its back stood against the front door and read as a blue plank on the floor. */
  /* removed: its back stood against the front door and read as a blue plank on the floor. */
  /* removed: its back stood against the front door and read as a blue plank on the floor. */
  /* removed: its back stood against the front door and read as a blue plank on the floor. */
  addBox(o.x-7.0,0.42,o.z+2.0,2.6,0.16,1.4,0.48,0.34,0.24,0.1);
  /* the sitting-room sofa was 3.4 x 5.6 m - a room-sized block that read as a bed with a blue
     top from the front door. 1.9 m deep and back against the wall. */
  addBox(o.x-14.0,0.30,o.z+2.50,3.4,0.60,1.9,0.42,0.30,0.24,0.08);
  addBox(o.x-14.0,0.68,o.z+2.50,3.2,0.20,1.5,0.90,0.90,0.93,0.12);
  addBox(o.x-14.0,1.06,o.z+1.70,3.0,0.72,0.40,0.36,0.42,0.58,0.12);
  addBox(o.x-14.0,0.82,o.z+2.20,2.6,0.16,0.9,0.98,0.98,0.96,0.12);
  addBox(o.x-14.0,0.98,o.z+3.35,3.4,1.20,0.22,0.46,0.32,0.22,0.12);
  addBox(o.x-14.8,0.60,o.z+6.2,3.0,1.2,1.4,0.70,0.70,0.68,0.15);
  addCol(o.x-12.5,o.z+5.4,5.0,1.6); addCol(o.x-7.0,o.z+2.0,2.6,1.4);
  addCol(o.x-14.0,o.z-1.0,3.4,5.6); addCol(o.x-14.8,o.z+7.2,3.0,1.4);
  /* the television moved off the sofa's own wall to the one opposite it, and it is wall-mounted:
     on the old wall the screen sat behind the sofa's back, and it kept a desk stand with bare
     wall under the foot. */
  addBox(o.x-10.0,1.62,o.z+5.86,0.20,0.28,0.10,0.14,0.15,0.17,0.25);
  addBox(o.x-10.0,1.62,o.z+5.74,2.30,1.38,0.09,0.10,0.10,0.12,0.30);
  addBox(o.x-10.0,1.62,o.z+5.67,2.04,1.14,0.05,0.13,0.16,0.20,0.35);
  /* no bed in the living room: this flat has its own bedroom now, and the generic furnishing
     put a bed prop in the middle of the sitting room, which is what was visible from the front door. */
  /* neighbours standing in the occupied flat */
  APT_PEOPLE.push({f:f,x:o.x-9.6,y:0.16,z:o.z-1.2,ry:2.35,pal:{tee:[0.62,0.24,0.26],teeD:[0.52,0.19,0.21],teeL:[0.70,0.30,0.32],
    hair:[0.16,0.12,0.09],hairL:[0.22,0.17,0.12],trou:[0.24,0.26,0.34],trouD:[0.19,0.21,0.28],
    skin:[0.86,0.68,0.54],skinD:[0.78,0.60,0.47],skinL:[0.92,0.75,0.62]}});
  APT_PEOPLE.push({f:f,x:o.x-11.4,y:0.16,z:o.z+4.2,ry:-0.55,pal:{tee:[0.24,0.40,0.52],teeD:[0.19,0.33,0.44],teeL:[0.30,0.47,0.60],
    hair:[0.44,0.30,0.18],hairL:[0.52,0.37,0.24],trou:[0.32,0.30,0.28],trouD:[0.26,0.24,0.22],
    skin:[0.72,0.55,0.42],skinD:[0.64,0.48,0.36],skinL:[0.80,0.62,0.48]}});
  addCol(o.x-9.6,o.z-1.2,0.55,0.55);
  addCol(o.x-11.4,o.z+4.2,0.55,0.55);
  /* ---- rooms inside each flat: a bedroom at the back and a bathroom in the back corner ----
     before this each flat was one open box, so a bed stood in the middle of the living room and
     there was nowhere a room could be. the walls are the same for both flats, mirrored. */
  for(var si=0;si<2;si++){
    var sgn=si?1:-1;
    var xo=o.x;                       /* the divider */
    var xOut=xo+sgn*17.0;             /* the outside wall */
    /* bedroom wall across the flat, with a 1.6 m doorway near the divider */
    var wz2=o.z-4.4;
    var segs=[[xo+sgn*0.4, xo+sgn*4.6],[xo+sgn*6.2, xOut-sgn*0.2]];
    for(var q2=0;q2<segs.length;q2++){
      var a2=segs[q2][0], b2=segs[q2][1];
      var cx2=(a2+b2)/2, ww2=Math.abs(b2-a2);
      if(ww2>0.2){
        addBox(cx2,h/2,wz2,ww2,h,0.30,0.90,0.88,0.82,0.06);
        addCol(cx2,wz2,ww2,0.30);
      }
    }
    /* bathroom: back corner, 7 m wide, with a doorway in its front wall */
    var bx=xo+sgn*7.2, bz=o.z-8.2;
    addBox(bx,h/2,o.z-10.1,0.30,h,3.8,0.90,0.88,0.82,0.06);
    addCol(bx,o.z-10.1,0.30,3.8);
    var bs=[[xo+sgn*0.4, xo+sgn*3.0],[xo+sgn*4.6, bx-sgn*0.15]];
    for(var q3=0;q3<bs.length;q3++){
      var a3=bs[q3][0], b3=bs[q3][1];
      var cx3=(a3+b3)/2, ww3=Math.abs(b3-a3);
      if(ww3>0.2){
        addBox(cx3,h/2,bz,ww3,h,0.30,0.90,0.88,0.82,0.06);
        addCol(cx3,bz,ww3,0.30);
      }
    }
    /* bathroom fittings: a basin on the wall, a WC in the corner, a mirror */
    addBox(xo+sgn*1.6,0.52,o.z-11.4,1.5,0.86,0.60,0.92,0.93,0.95,0.30);
    addCol(xo+sgn*1.6,o.z-11.4,1.5,0.60);
    addBox(xo+sgn*1.6,1.05,o.z-11.62,1.3,0.10,0.36,0.96,0.97,0.99,0.45);
    addBox(xo+sgn*5.9,0.34,o.z-11.3,0.70,0.68,1.10,0.95,0.96,0.97,0.30);
    addCol(xo+sgn*5.9,o.z-11.3,0.70,1.10);
    addBox(xo+sgn*5.9,0.82,o.z-11.75,0.72,0.26,0.24,0.95,0.96,0.97,0.30);
    addBox(xo+sgn*1.6,1.55,o.z-11.72,1.0,0.70,0.06,0.80,0.86,0.92,0.55);
    /* bedroom furniture: the bed goes in the bedroom, with a bedside table and a wardrobe */
    addBox(xo+sgn*11.5,0.28,o.z-9.2,2.2,0.50,3.2,0.46,0.34,0.26,0.10);
    addCol(xo+sgn*11.5,o.z-9.2,2.2,3.2);
    addBox(xo+sgn*11.5,0.66,o.z-9.2,2.1,0.30,3.1,0.92,0.90,0.86,0.12);
    addBox(xo+sgn*11.5,0.86,o.z-10.6,1.9,0.22,0.55,0.98,0.98,0.96,0.15);
    addBox(xo+sgn*13.6,0.36,o.z-10.9,0.60,0.72,0.60,0.42,0.30,0.22,0.10);
    addBox(xo+sgn*13.6,0.70,o.z-10.9,0.64,0.05,0.64,0.50,0.37,0.27,0.12);
    addBox(xo+sgn*13.6,0.50,o.z-10.61,0.52,0.16,0.03,0.46,0.33,0.24,0.10);
    /* a headboard, a blanket in a colour that is not the wall, and legs: the bed read as a beige
       ramp because every part of it was the same colour as the plaster */
    addBox(xo+sgn*11.5,0.95,o.z-10.78,2.20,1.10,0.14,0.42,0.30,0.22,0.10);
    addBox(xo+sgn*11.5,0.84,o.z-9.05,2.24,0.11,2.35,0.32,0.40,0.54,0.18);
    addBox(xo+sgn*11.5,0.40,o.z-10.55,2.24,0.12,0.34,0.96,0.95,0.90,0.10);
    /* the doorway has to read as a door: jambs, a lintel and the door standing open */
    addBox(xo+sgn*4.62,h*0.5,o.z-4.40,0.14,h,0.44,0.74,0.66,0.56,0.10);
    addBox(xo+sgn*6.18,h*0.5,o.z-4.40,0.14,h,0.44,0.74,0.66,0.56,0.10);
    addBox(xo+sgn*5.40,h-0.13,o.z-4.40,1.72,0.26,0.44,0.74,0.66,0.56,0.10);
    addBox(xo+sgn*4.74,h*0.46,o.z-4.86,0.07,h*0.90,0.86,0.60,0.42,0.28,0.10);
    /* the bedroom door itself, standing open at ninety degrees on its WEST jamb, with a handle:
       hinged east it stood clear of the opening and the bed was still readable from the front door;
       the room had a doorway and no door, so from the front door the bed was simply visible. */
    addBox(xo+sgn*6.18,h*0.5,o.z-5.35,0.07,h-0.30,1.50,0.60,0.42,0.28,0.10);
    addBox(xo+sgn*6.12,1.05,o.z-4.75,0.09,0.07,0.12,0.86,0.80,0.62,0.45);
    addBox(xo+sgn*15.6,0.95,o.z-8.0,0.70,1.90,2.60,0.40,0.29,0.21,0.10);
    addCol(xo+sgn*15.6,o.z-8.0,0.70,2.60);
    /* the wardrobe read as a board leaning on the wall: it had no doors, no handles and no base.
       two doors on the room side, a gap between them, two handles, a plinth and a cornice. */
    addBox(xo+sgn*15.24,1.02,o.z-8.0,0.05,1.62,2.46,0.48,0.36,0.26,0.08);
    addBox(xo+sgn*15.21,1.02,o.z-8.0,0.02,1.60,0.03,0.22,0.16,0.11,0.10);
    addBox(xo+sgn*15.19,1.02,o.z-7.34,0.04,0.24,0.04,0.88,0.82,0.64,0.25);
    addBox(xo+sgn*15.19,1.02,o.z-8.66,0.04,0.24,0.04,0.88,0.82,0.64,0.25);
    addBox(xo+sgn*15.6,0.07,o.z-8.0,0.74,0.14,2.64,0.30,0.21,0.15,0.10);
    addBox(xo+sgn*15.6,1.93,o.z-8.0,0.78,0.08,2.68,0.46,0.34,0.24,0.10);
  }
  /* ---- the family flat's own things, on the ground floor of flat A only ----
     the prologue's bedroom and its breakfast happen here, so the room carries what the scene
     needs: the box he unpacks, his father's picture on the bedside table, and bread and tea on
     the table in the morning. */
  if(f===0){
    /* at the foot of the bed, in shot from the lens that looks down the bed wall: against the west
       wall it was behind the wardrobe and the room's payoff had nothing in it */
    var bx=o.x-14.6, bz=o.z-6.5;
    /* a carton, not a chest: a carton is thin walls, square corners and four flaps meeting at a
       seam, with no lid and no overhanging rim. the earlier shape had a lid sitting proud of the
       body and read as an ottoman, which is the wrong object for a box a family keeps under a bed. */
    var CB=[0.62,0.49,0.32];
    addBox(bx,0.30,bz+2.4,0.86,0.60,0.76,0.30,0.55,0.95,0.10);   /* ISOLATION TEST: blue, 2.4 m toward the camera */                                       /* kraft cardboard */
    /* built as walls, not as one solid: a single tall box at this spot does not appear in the
       render at all (only its thin top did), so the carton is four panels and a lid. */
    addBox(bx,0.23,bz+0.275,0.60,0.46,0.02,CB[0],CB[1],CB[2],0.12);   /* front */
    addBox(bx,0.23,bz-0.275,0.60,0.46,0.02,CB[0],CB[1],CB[2],0.12);   /* back */
    addBox(bx-0.29,0.23,bz,0.02,0.46,0.55,CB[0],CB[1],CB[2],0.12);    /* left */
    addBox(bx+0.29,0.23,bz,0.02,0.46,0.55,CB[0],CB[1],CB[2],0.12);    /* right */
    addBox(bx,0.465,bz,0.60,0.02,0.55,CB[0]*1.07,CB[1]*1.07,CB[2]*1.07,0.10); /* lid */
    addBox(bx,0.472,bz,0.60,0.006,0.02,0.42,0.32,0.20,0.20);       /* the seam where the flaps meet */
    /* a paper label, not a card: off-white with a warm cast, and a strip rather than a sheet. the
       line says his name is on it; nothing is written, it just has to look written on. */
    addBox(bx-0.02,0.30,bz+0.292,0.18,0.07,0.006,0.84,0.79,0.66,0.30);
    addBox(bx+0.78,0.45,bz-1.15,0.60,0.02,0.60,0.50,0.40,0.26,0.15);
    /* a chest of drawers against the bedroom's west wall: carcass, three drawer fronts with
       handles, and legs, so it reads as furniture and not as a fridge with a slab behind it */
    addBox(o.x-16.2,0.55,o.z-7.0,0.55,1.00,1.30,0.52,0.36,0.24,0.08);
    for(var dr3=0;dr3<3;dr3++){
      addBox(o.x-15.90,0.34+dr3*0.31,o.z-7.0,0.06,0.26,1.16,0.60,0.43,0.29,0.06);
      addBox(o.x-15.84,0.34+dr3*0.31,o.z-7.0,0.06,0.05,0.34,0.86,0.80,0.62,0.15);
    }
    for(var lg=0;lg<4;lg++){
      addBox(o.x-16.35+((lg%2)?0.34:0.0),0.05,o.z-7.0+((lg<2)?-0.58:0.58),0.08,0.10,0.08,0.30,0.20,0.13,0.10);
    }
    /* his father's picture, face up on the bedside table */
    /* its base sits ON the bedside table, whose top is at 0.60 m, and the thin face looks into
       the room (+z, toward the bed), with a stand behind it so it reads as standing, not hung */
    /* forward to the FRONT edge of the bedside table, clear of the wall: at the table's centre it
       sat in the wall plane and read as hung even though its height was right. */
    addBox(o.x-13.6,0.88,o.z-10.66,0.40,0.32,0.05,0.30,0.19,0.12,0.10);
    addBox(o.x-13.6,0.88,o.z-10.628,0.30,0.24,0.015,0.94,0.93,0.89,0.20);
    /* the photograph inside the frame: a cream mat alone read as an empty frame, because its face
       was the same colour as the wall behind it. dark ground, a head, a pair of shoulders. */
    addBox(o.x-13.6,0.885,o.z-10.615,0.22,0.17,0.012,0.26,0.23,0.21,0.10);
    addBox(o.x-13.6,0.932,o.z-10.605,0.075,0.075,0.010,0.60,0.46,0.34,0.12);
    addBox(o.x-13.6,0.855,o.z-10.605,0.135,0.055,0.010,0.40,0.42,0.46,0.12);
    addBox(o.x-13.6,0.80,o.z-10.70,0.07,0.17,0.07,0.24,0.15,0.09,0.10);
    /* breakfast: two plates, bread, cheese and two glasses of tea on the low table */
    /* plates with a rim, so they read as plates at phone size rather than as blocks */
    addBox(o.x-7.0,0.515,o.z+1.6,0.40,0.03,0.40,0.80,0.79,0.76,0.30);
    addBox(o.x-7.0,0.535,o.z+1.6,0.30,0.02,0.30,0.98,0.97,0.94,0.30);
    addBox(o.x-7.0,0.515,o.z+2.55,0.40,0.03,0.40,0.80,0.79,0.76,0.30);
    addBox(o.x-7.0,0.535,o.z+2.55,0.30,0.02,0.30,0.98,0.97,0.94,0.30);
    addBox(o.x-7.15,0.60,o.z+1.60,0.22,0.10,0.16,0.86,0.68,0.40,0.15); /* bread on his plate */
    addBox(o.x-7.15,0.60,o.z+2.55,0.18,0.07,0.14,0.95,0.93,0.84,0.15); /* cheese on hers */
    /* two glasses of tea, dark amber, tall enough to be seen */
    /* a tray under the plates and a teapot beside them: two pale discs on a bare table read as
       a stack of papers. */
    addBox(o.x-7.0,0.505,o.z+2.08,1.10,0.03,1.30,0.34,0.26,0.20,0.15);
    addBox(o.x-7.95,0.60,o.z+2.08,0.26,0.18,0.26,0.80,0.78,0.72,0.25);
    addBox(o.x-7.95,0.70,o.z+2.08,0.20,0.04,0.20,0.86,0.84,0.78,0.30);
    addBox(o.x-7.80,0.62,o.z+2.08,0.10,0.06,0.06,0.80,0.78,0.72,0.25);
    addBox(o.x-7.62,0.62,o.z+2.05,0.12,0.20,0.12,0.74,0.48,0.24,0.45);
    addBox(o.x-7.62,0.73,o.z+2.05,0.13,0.02,0.13,0.92,0.86,0.70,0.35);
    addBox(o.x-6.38,0.62,o.z+2.05,0.12,0.20,0.12,0.74,0.48,0.24,0.45);
    addBox(o.x-6.38,0.73,o.z+2.05,0.13,0.02,0.13,0.92,0.86,0.70,0.35);
  }
  /* flat A's bedroom wall, built again explicitly: from the front door the bed was visible, which
     means the wall across the flat was not closing the room on the west side. two runs, one each
     side of the doorway at x 933.8 .. 935.4. */
  if(f===0){
    addBox(o.x-11.5,h*0.5,o.z-4.4,10.6,h,0.30,0.90,0.88,0.82,0.06);
    addCol(o.x-11.5,o.z-4.4,10.6,0.30);
    addBox(o.x-2.5,h*0.5,o.z-4.4,4.2,h,0.30,0.90,0.88,0.82,0.06);
    addCol(o.x-2.5,o.z-4.4,4.2,0.30);
  }
  /* the landing outside the flat's own door. before this the door opened straight onto the
     street in daylight: the lobby runs to the building's face and there was nothing between.
     a wall opposite the door, a bare bulb on a flex, and a flight of stairs going down at the
     west end, so the street is only visible from the bottom of the stairs and never from inside
     the flat. shared by P2 (the climb) and P2Bi (the entrance). */
  if(f===0){
    /* the wall runs the width of the floor plate: at six metres it left the corridor open at the
       east end and the street showed through the flat's own door. */
    addBox(o.x,h*0.5,o.z+8.80,17.0,h,0.30,0.86,0.84,0.78,0.05);
    addCol(o.x,o.z+8.80,17.0,0.30);
    /* and the shell's own front opening still showed the street as the brightest thing in the
       flat. a plain dark plane across it ends the corridor: nothing behind it can be seen. */
    addBox(o.x,2.20,o.z+11.60,9.0,4.40,0.16,0.10,0.11,0.13,0.95);
    addCol(o.x,o.z+11.60,9.0,0.16);
    /* the stair opening: a wall at each side of the flight, going down to the west */
    addBox(o.x-1.50,h*0.5,o.z+8.80,0.30,h,2.2,0.86,0.84,0.78,0.05);
    addCol(o.x-1.50,o.z+8.80,0.30,2.2);
    addBox(o.x-7.20,h*0.5,o.z+10.9,0.30,h,3.6,0.84,0.82,0.76,0.05);
    addCol(o.x-7.20,o.z+10.9,0.30,3.6);
    /* ten treads down: the well drops 2.2 m over 4 m of run */
    for(var st=0;st<10;st++){
      addBox(o.x-6.60+st*0.44,0.06-st*0.22,o.z+9.90,0.46,0.14,1.90,0.70,0.68,0.64,0.10);
      addBox(o.x-6.60+st*0.44,-0.10-st*0.22,o.z+9.90,0.46,0.24,1.90,0.60,0.58,0.55,0.06);
    }
    /* a bare bulb on a flex over the landing */
    addBox(o.x-4.4,4.10,o.z+7.40,0.04,0.60,0.04,0.30,0.29,0.26,0.05);
    addBox(o.x-4.4,3.72,o.z+7.40,0.20,0.22,0.20,1.00,0.94,0.72,0.85);
  }
  /* the living room had a rug, a low table and nothing else, so a lens in the door looked down
     an empty hall. a chair and a lamp give it something with a silhouette at two depths. */
  if(f===0){
    addBox(o.x-8.20,0.14,o.z+0.60,0.84,0.28,0.84,0.30,0.24,0.22,0.20);
    addBox(o.x-8.20,0.42,o.z+0.60,0.92,0.24,0.92,0.42,0.34,0.40,0.20);
    addBox(o.x-8.20,0.75,o.z+0.14,0.92,0.70,0.14,0.46,0.37,0.43,0.20);
    addBox(o.x-8.66,0.58,o.z+0.60,0.14,0.32,0.92,0.46,0.37,0.43,0.20);
    addBox(o.x-7.74,0.58,o.z+0.60,0.14,0.32,0.92,0.46,0.37,0.43,0.20);
    addBox(o.x-9.05,0.04,o.z+1.05,0.34,0.08,0.34,0.26,0.26,0.28,0.20);
    addBox(o.x-9.05,0.85,o.z+1.05,0.05,1.70,0.05,0.34,0.33,0.31,0.30);
    addBox(o.x-9.05,1.72,o.z+1.05,0.42,0.34,0.42,0.96,0.92,0.80,0.55);
  }
  /* the entrance: the flat's own front door standing open on the corridor, and the unpacked
     boxes stacked just inside it. P2's first lines happen here, not in the bedroom. */
  if(f===0){
    var dh=4.4;
    addBox(o.x-7.25,dh*0.5,o.z+4.55,0.07,dh-0.30,2.50,0.60,0.42,0.28,0.10);   /* the open leaf */
    addBox(o.x-7.25,dh*0.5,o.z+5.82,0.16,dh-0.30,0.10,0.74,0.66,0.56,0.10);   /* its hinge side */
    addBox(o.x-7.17,1.05,o.z+3.45,0.09,0.07,0.34,0.86,0.80,0.62,0.45);         /* the handle, at waist height */
    /* the sill was a 12 cm beam with no riser on the room side, so it read as a plank they were
       standing on rather than the floor changing level at a door. flush, and 5 cm proud. */
    addBox(o.x-6.00,0.02,o.z+4.55,0.30,0.05,2.60,0.42,0.31,0.22,0.10);        /* the sill */
    /* three cardboard boxes, stacked and shoved in out of the doorway */
    /* east of the door, not behind the corridor wall: at x-9.1 the stack stood on the wrong side
       of the wall and no lens in the doorway could ever have seen it. */
    addBox(o.x-3.70,0.36,o.z+4.30,1.10,0.72,0.90,0.62,0.47,0.30,0.10);
    addBox(o.x-3.70,0.75,o.z+4.30,1.02,0.06,0.82,0.50,0.37,0.24,0.10);
    addBox(o.x-3.70,1.02,o.z+4.35,0.78,0.52,0.66,0.58,0.44,0.28,0.10);
    addBox(o.x-4.60,0.30,o.z+4.95,0.72,0.60,0.62,0.60,0.45,0.29,0.10);
  }
  /* flat A's television is built HERE, after the bedroom wall: the renderer paints in order, so
     a wall built later covers anything on its face. it hangs on the living-room side of that wall. */
  /* a television with a frame around it. the screen was a bare saturated blue panel and read as
     a hole in the wall: dark bezel, a stand under it, and an off screen that is nearly grey. */
  /* the set that used to hang here sat directly above the sofa's back, so nobody sitting down
     could see it. the television is on the opposite wall now and the sofa faces it. */
  /* ---- flat B: empty and for sale ---- */
  addBox(o.x+8.5,0.04,o.z+2.0,9.0,0.05,6.0,0.52,0.34,0.30,0.1);
  addBox(o.x+11.4,0.45,o.z+5.4,4.2,0.9,1.6,0.30,0.36,0.50,0.1);
  addBox(o.x+11.4,0.95,o.z+6.1,4.2,0.9,0.4,0.26,0.32,0.46,0.1);
  addBox(o.x+12.5,1.75,o.z-4.70,0.60,0.50,0.16,0.16,0.17,0.19,0.3);
  addBox(o.x+12.5,1.75,o.z-4.58,2.66,1.56,0.12,0.10,0.11,0.13,0.3);
  addBox(o.x+12.5,1.75,o.z-4.50,2.46,1.38,0.05,0.20,0.46,0.66,0.5);
  addBox(o.x+7.0,0.42,o.z+2.0,2.6,0.16,1.4,0.50,0.36,0.26,0.1);
  addBox(o.x+14.0,0.42,o.z-1.0,3.4,0.75,5.6,0.46,0.34,0.28,0.08);
  addBox(o.x+14.0,0.88,o.z-1.0,3.2,0.2,5.2,0.90,0.90,0.94,0.1);
  addBox(o.x+12.4,0.60,o.z+7.2,3.0,1.2,1.4,0.74,0.74,0.72,0.15);
  addCol(o.x+12.5,o.z+5.4,5.0,1.6); addCol(o.x+7.0,o.z+2.0,2.6,1.4);
  addCol(o.x+14.0,o.z-1.0,3.4,5.6); addCol(o.x+14.8,o.z+7.2,3.0,1.4);
  /* kitchen run + chairs in the sale flat */
  addBox(o.x+5.6,0.50,o.z-6.6,7.0,1.0,1.1,0.78,0.76,0.72,0.12);
  addBox(o.x+5.6,1.02,o.z-6.6,7.2,0.1,1.3,0.30,0.32,0.34,0.3);
  addCol(o.x+5.6,o.z-6.6,7.0,1.1);
  addBox(o.x+9.4,0.24,o.z-5.4,0.7,0.48,0.7,0.55,0.40,0.28,0.1);
  addBox(o.x+9.4,0.56,o.z-5.4,0.7,0.14,0.7,0.62,0.46,0.32,0.1);
  addBox(o.x+9.4,0.86,o.z-5.75,0.7,0.7,0.12,0.58,0.42,0.30,0.1);
  /* bedside lamp + plant */
  addBox(o.x+15.4,0.70,o.z-3.6,0.5,0.5,0.5,0.95,0.90,0.70,0.4);
  addBox(o.x+3.0,0.30,o.z+3.6,0.9,0.6,0.9,0.36,0.30,0.24,0.1);
  addBox(o.x+3.0,0.85,o.z+3.6,0.7,0.7,0.7,0.22,0.55,0.24,0.1);
  addProp('aptbuy',o.x+6.0,o.z+4.4,3.2,{floor:f});
  /* ---- lift: a real shaft with a car, sliding doors and a call panel ---- */
  var ex=o.x-w/2+3.2, ez=o.z+d/2-3.0, SW=3.4, SD=3.4, DW=1.9, DH=2.30;
  var iw=(SD-DW)/2;
  addBox(ex-SW/2,h/2,ez,0.30,h,SD,0.74,0.76,0.80,0.12);
  addCol(ex-SW/2,ez,0.30,SD);
  addBox(ex,h/2,ez-SD/2,SW,h,0.30,0.78,0.79,0.83,0.12);
  addCol(ex,ez-SD/2,SW,0.30);
  addBox(ex,h/2,ez+SD/2,SW,h,0.30,0.78,0.79,0.83,0.12);
  addCol(ex,ez+SD/2,SW,0.30);
  addBox(ex+SW/2,h/2,ez-(DW/2+iw/2),0.30,h,iw,0.52,0.55,0.61,0.35);
  addCol(ex+SW/2,ez-(DW/2+iw/2),0.30,iw);
  addBox(ex+SW/2,h/2,ez+(DW/2+iw/2),0.30,h,iw,0.52,0.55,0.61,0.35);
  addCol(ex+SW/2,ez+(DW/2+iw/2),0.30,iw);
  addBox(ex+SW/2,DH+(h-DH)/2,ez,0.30,h-DH,DW,0.52,0.55,0.61,0.35);
  /* brushed frame over the opening, call panel with a button per floor */
  addBox(ex+SW/2+0.03,DH+0.14,ez,0.12,0.28,DW+0.34,0.88,0.89,0.92,0.70);
  addBox(ex+SW/2+0.05,DH/2,ez-DW/2-0.10,0.12,DH,0.20,0.88,0.89,0.92,0.70);
  addBox(ex+SW/2+0.05,DH/2,ez+DW/2+0.10,0.12,DH,0.20,0.88,0.89,0.92,0.70);
  addBox(ex+SW/2+0.10,1.30,ez+DW/2+0.34,0.14,1.00,0.34,0.90,0.91,0.94,0.65);
  for(var fb=0;fb<APT_N;fb++){
    addBox(ex+SW/2+0.19,1.62-fb*0.18,ez+DW/2+0.34,0.05,0.13,0.13,0.98,0.76,0.30,0.7);
  }
  addBox(ex+SW/2+0.12,DH+0.62,ez,0.08,0.52,1.30,0.10,0.12,0.16,0.35);
  addBox(ex+SW/2+0.17,DH+0.62,ez,0.05,0.30,1.05,0.16,0.72,0.40,0.65);
  LIFTS[f]={x:ex,z:ez,doorX:ex+SW/2+0.20,h:DH,w:DW};
  addProp('elevator',ex+SW/2+1.05,ez,2.3);
}
function updateAptDoors(dt){
  for(var i=0;i<APTDOORS.length;i++){
    var D=APTDOORS[i];
    if(Math.abs(D.target-D.open)>0.001){
      D.open+=(D.target-D.open)*Math.min(1,dt*7);
      if(Math.abs(D.target-D.open)<0.004)D.open=D.target;
    }
    if(D.col)D.col.dis=(D.open>0.22)?1:0;
  }
}
function buildAptRooms(){for(var f=0;f<APT_N;f++)buildAptFloor(f);}
function aptGo(delta){
  if(!INDOOR||INDOOR.kind!=='apartment')return;
  var f=((INDOOR.floor||0)+delta+APT_N)%APT_N;
  INDOOR.floor=f; INDOOR.at=aptAt(f);
  var o=INDOOR.at;
  P.x=o.x-9.0; P.z=o.z+9.2; P.y=0.16; P.ry=Math.PI*0.5; P.sp=0;
  cam.init=false;
  roomChip(t('room_apartment')+' · '+t('floorLbl')+' '+(f+1));
  toast(t('floorLbl')+' '+(f+1));
}
function openLift(){
  if(!INDOOR||INDOOR.kind!=='apartment')return;
  var f=INDOOR.floor||0;
  LIFT.cur=f;
  if(LIFT.mode==='idle'){LIFT.mode='opening';LIFT.open=0;}
  var h='<div class="ovh"><h2>'+t('elevator')+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('room_apartment')+' · '+t('floorLbl')+' '+(f+1)+'</div>';
  h+='<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0 18px">';
  for(var i=0;i<APT_N;i++){
    var on=(i===f);
    h+='<button class="liftBtn" data-f="'+i+'" style="padding:16px 0;font:700 22px/1 system-ui,sans-serif;border-radius:12px;border:2px solid '+(on?'#6fe08a':'#4a5568')+';background:'+(on?'#1f3d2b':'#2b3444')+';color:'+(on?'#b9f5c9':'#e8eef7')+'">'+(i+1)+'</button>';
  }
  h+='</div>';
  h+='<button class="big gray" onclick="GTA.close()">'+t('back')+'</button>';
  openOverlay(h);
  var bs=document.querySelectorAll('.liftBtn');
  for(var k=0;k<bs.length;k++)bs[k].onclick=function(){liftGo(parseInt(this.getAttribute('data-f'),10));};
}
function liftGo(f){
  if(!INDOOR||INDOOR.kind!=='apartment')return;
  var cur=INDOOR.floor||0;
  closeOverlay();
  if(f===cur)return;
  LIFT.target=f; LIFT.cur=cur; LIFT.mode='closing'; LIFT.t=0;
  toast(t('liftMoving'));
}
function liftArrive(){
  var f=((LIFT.target%APT_N)+APT_N)%APT_N;
  INDOOR.floor=f; INDOOR.at=aptAt(f);
  var L=LIFTS[f]||LIFTS[0];
  if(L){
    P.x=L.x+0.45; P.z=L.z; P.y=0.16; P.ry=-Math.PI*0.5; P.sp=0; cam.init=false;
  }
  roomChip(t('room_apartment')+' · '+t('floorLbl')+' '+(f+1));
  toast(t('floorLbl')+' '+(f+1));
  LIFT.carY=0; LIFT.open=0; LIFT.mode='opening'; LIFT.t=0;
}
function updateLift(dt){
  if(!INDOOR||INDOOR.kind!=='apartment'){LIFT.open=0;LIFT.carY=0;if(LIFT.mode!=='idle'){LIFT.mode='idle';LIFT.t=0;}return;}
  if(LIFT.mode==='opening'){LIFT.open=Math.min(1,LIFT.open+dt*2.4);if(LIFT.open>=1)LIFT.mode='open';}
  else if(LIFT.mode==='closing'){LIFT.open=Math.max(0,LIFT.open-dt*2.4);if(LIFT.open<=0){LIFT.mode='moving';LIFT.t=0;}}
  else if(LIFT.mode==='moving'){
    LIFT.t+=dt;
    var k=Math.min(1,LIFT.t/1.5);
    var dir=(LIFT.target>(LIFT.cur||0))?1:-1;
    LIFT.carY=dir*Math.sin(k*Math.PI)*1.15;
    if(LIFT.t>1.6){LIFT.mode='idle';liftArrive();}
  }
}
function drawLift(){
  if(!INDOOR||INDOOR.kind!=='apartment')return;
  var L=LIFTS[INDOOR.floor||0]; if(!L)return;
  var y0=0.16+LIFT.carY;
  DYN.box(L.x+0.30,y0+0.06,L.z,2.5,0.12,2.5,0,0.44,0.46,0.52,0.35);
  DYN.box(L.x+0.30,y0+2.34,L.z,2.5,0.12,2.5,0,0.42,0.44,0.50,0.35);
  DYN.box(L.x-0.95,y0+1.20,L.z,0.10,2.28,2.5,0,0.58,0.60,0.65,0.45);
  DYN.box(L.x+0.30,y0+1.20,L.z-1.25,2.5,2.28,0.10,0,0.58,0.60,0.65,0.45);
  DYN.box(L.x+0.30,y0+1.20,L.z+1.25,2.5,2.28,0.10,0,0.58,0.60,0.65,0.45);
  var op=LIFT.open*1.0, dw=L.w/2;
  DYN.box(L.doorX,1.32,L.z-dw/2-op,0.10,2.24,dw-0.06,0,0.60,0.66,0.74,0.75);
  DYN.box(L.doorX,1.32,L.z+dw/2+op,0.10,2.24,dw-0.06,0,0.60,0.66,0.74,0.75);
  DYN.box(L.doorX+0.06,1.32,L.z-op,0.04,2.24,0.07,0,0.20,0.22,0.26,0.30);
  DYN.box(L.doorX+0.06,1.32,L.z+op,0.04,2.24,0.07,0,0.20,0.22,0.26,0.30);
  DYN.box(L.doorX+0.04,2.90,L.z,0.05,0.26,0.62,0,0.95,0.72,0.28,0.65);
}
/* the عاين / اشتري prompt belongs to an empty flat and nothing else: not the gym,
   not a shop, not a flat he already owns. */
/* the family flat: where the story lives. it is not for sale, he does not have to own it to go in,
   and it is the same flat the prologue's door and bed point at. one flag, not a fake purchase. */
function famFlatId(){
  if(typeof apartments==='undefined'||!apartments.length)return null;
  return apartments[0].id+'#0';
}
function isFamFlat(){
  if(!INDOOR||INDOOR.kind!=='apartment')return false;
  var f=INDOOR.floor||0,id=(INDOOR.src?INDOOR.src.id:'apt')+'#'+f;
  return id===famFlatId();
}
function aptBuyOpen(){
  if(!INDOOR||INDOOR.kind!=='apartment')return false;
  var f=INDOOR.floor||0,id=(INDOOR.src?INDOOR.src.id:'apt')+'#'+f;
  if(id===famFlatId())return false;      /* his own flat is never on the market */
  return !(G.apts&&G.apts[id]);
}
function openAptBuy(){
  if(!INDOOR||INDOOR.kind!=='apartment')return;
  var f=INDOOR.floor||0, id=(INDOOR.src?INDOOR.src.id:'apt')+'#'+f, price=APT_PRICE[f]||2000;
  var owned=!!(G.apts&&G.apts[id]);
  var h='<div class="ovh"><h2>'+t('aptForSale')+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('apartment')+' · '+t('floorLbl')+' '+(f+1)+' · $'+price.toLocaleString()+'</div>';
  h+='<div class="row"><div><div class="nm">'+t('money')+'</div><div class="ds">$'+G.money.toLocaleString()+'</div></div>';
  h+=(owned?('<div class="ds">'+t('aptOwned')+'</div>'):('<div class="ds">$'+price.toLocaleString()+'</div>'));
  h+='</div>';
  h+='<div style="display:flex;gap:10px;margin-top:10px">'
    +'<button class="big gray" id="aptLook" style="flex:1">'+t('inspect')+'</button>'
    +(owned?'':'<button class="big" id="aptBuyBtn" style="flex:1">'+t('buy')+'</button>')
    +'</div>';
  openOverlay(h);
  var lk=$('aptLook'); if(lk)lk.onclick=function(){closeOverlay();};
  var bb=$('aptBuyBtn');
  if(bb)bb.onclick=function(){
    if(G.money<price){toast(t('noMoney'));return;}
    G.money-=price;G.apts[id]=1;updMoney();save();
    toast(t('aptBought'));openAptBuy();
  };
}
/* ---- the buy action: always on screen inside a place that is for sale ---- */
var __buyKey='';
/* a shop you can buy from on the street. openShop() was written and then never wired to
   anything, so at a shop door the only way to buy was E, then walk to the shelf, then E
   again. now the shop's own door carries the buy button and it opens that shop's list. */
function streetShop(){
  if(INDOOR||typeof findNear!=='function')return null;
  var n=findNear();
  if(!n||n.type!=='shop'||!n.shop)return null;
  var cat=(typeof CATALOG!=='undefined')?CATALOG[n.shop.key]:null;
  if(!cat||!cat.length)return null;
  return n.shop;
}
function buyTarget(){
  if(!INDOOR){
    var st=streetShop();
    if(!st)return null;
    return {price:0,shop:st,street:true,go:function(){if(typeof openShop==='function')openShop(st);}};
  }
  if(INDOOR.kind==='apartment'){
    if(!aptBuyOpen())return null;
    var f=INDOOR.floor||0;
    return {price:APT_PRICE[f]||2000,go:function(){openAptBuy();}};
  }
  if(INDOOR.kind==='house'){
    var hs=INDOOR.src;
    if(!hs||G.house===hs.id||!hs.price)return null;
    return {price:hs.price,go:function(){openHouse(hs);}};
  }
  return null;
}
function updBuyBtn(){
  var b=$('buyBtn'); if(!b)return;
  var tg=buyTarget();
  var lg=(typeof LANG!=='undefined'?LANG:(G&&G.lang)||'');
  var k=tg?('1|'+(tg.street?('s:'+tg.shop.key):tg.price)+'|'+lg):'0';
  if(k===__buyKey)return;
  __buyKey=k;
  if(!tg){b.classList.add('hide');b.onclick=null;return;}
  var tt=b.querySelector('.t'),pp=b.querySelector('.p');
  if(tt)tt.textContent=t('buy');
  if(pp)pp.textContent=tg.street?t(tg.shop.key):('$'+tg.price.toLocaleString());
  b.onclick=function(e){if(e)e.preventDefault();tg.go();};
  b.classList.remove('hide');
}
var UPPER_AT={x:620,z:1560};
/* the house staircase as a walkable surface: inside its footprint the floor rises with the
   treads, so he walks up it instead of being told to go up from beside it. */
var STAIR_HOUSE=null;
function stairYAt(x,z){
  var S=STAIR_HOUSE;
  if(!S)return -1;
  if(x<S.x0||x>S.x1||z<S.z0||z>S.z1)return -1;
  var t=(x-S.x0)/(S.x1-S.x0-1.1);
  if(t<0)t=0; if(t>1)t=1;
  return S.y0+(S.y1-S.y0)*t;
}
function buildHouseUpper(o){
  var w=18,d=14,h=3.4;
  roomShell(o,w,d,h,[0.52,0.38,0.28],[0.92,0.89,0.83],[0.96,0.95,0.92],TEXID.wood);
  /* master bedroom */
  addBox(o.x-4.0,0.42,o.z-2.0,4.0,0.78,6.4,0.40,0.28,0.22,0.08);
  addBox(o.x-4.0,0.90,o.z-2.0,3.8,0.22,6.0,0.88,0.88,0.92,0.1);
  addBox(o.x-4.0,1.05,o.z-4.6,3.0,0.45,1.2,0.95,0.95,0.97,0.1);
  addCol(o.x-4.0,o.z-2.0,4.0,6.4);
  addProp('bed',o.x-4.0,o.z+1.6,2.6);
  /* wardrobe + desk + lamp */
  addBox(o.x-8.0,1.10,o.z+4.6,1.4,2.2,4.0,0.46,0.34,0.24,0.1);
  addCol(o.x-8.0,o.z+4.6,1.4,4.0);
  addBox(o.x+4.4,0.74,o.z+4.2,3.2,0.12,1.6,0.52,0.40,0.28,0.1);
  addBox(o.x+4.4,0.38,o.z+4.2,3.2,0.76,0.16,0.48,0.36,0.26,0.1);
  addBox(o.x+6.6,0.30,o.z+4.2,0.7,0.6,0.7,0.30,0.28,0.26,0.1);
  addBox(o.x+6.6,1.05,o.z+4.2,0.5,0.5,0.5,0.98,0.94,0.78,0.4);
  /* bath door + rug */
  addBox(o.x+8.4,1.15,o.z-4.0,0.14,2.3,1.4,0.36,0.30,0.24,0.2);
  addBox(o.x+2.0,0.04,o.z+1.0,5.0,0.05,4.0,0.56,0.30,0.28,0.1);
  /* stairs back down */
  var sx=o.x-(w/2-3.4), sz=o.z+(d/2-3.0);
  for(var st=0;st<8;st++)addBox(sx,0.16+st*0.22,sz-st*0.42,2.2,0.22,0.42,0.72,0.68,0.60,0.05);
  addProp('stairsDown',sx,sz+1.5,2.8);
}
/* ---------------- the paint shop: one booth, one wall of colours ----------------
   the only shop of its kind in the city, and it is in the south. the street button is where the
   work happens - he is in the car there - so this room is what he sees when he walks in on foot:
   the booth, the car being sprayed, and every colour the gun can do, on the wall. */
function buildPaintRoom(o){
  var w=26,d=20,h=4.6;
  /* the workshop floor is a working surface: dark enough to sit under the white booth and the
     pale walls, so the room has a floor rather than a second wall lying down. */
  roomShell(o,w,d,h,[0.15,0.16,0.18],[0.74,0.75,0.79],[0.86,0.87,0.90],TEXID.tiles);
  /* the booth: three walls and a roof, open towards the door, so walking in he sees the lit bay
     with a car in it instead of the outside of a wall */
  var bx=o.x-5.0, bz=o.z-3.2;
  addBox(bx-3.8,1.35,bz,0.18,2.70,7.2,0.52,0.54,0.60,0.14);
  addBox(bx+3.8,1.35,bz,0.18,2.70,7.2,0.52,0.54,0.60,0.14);
  addBox(bx,1.35,bz-3.6,7.6,2.70,0.18,0.52,0.54,0.60,0.14);
  addCol(bx-3.8,bz,0.18,7.2); addCol(bx+3.8,bz,0.18,7.2); addCol(bx,bz-3.6,7.6,0.18);
  addBox(bx,2.76,bz,7.9,0.18,7.6,0.44,0.46,0.52,0.18);
  addBox(bx,2.62,bz,6.6,0.10,6.4,1.0,0.99,0.92,0.35);      /* the light that shows the paint up */
  addBox(bx,0.05,bz,6.8,0.10,6.6,0.18,0.19,0.22,0.10);     /* drain tray */
  /* the car in the bay, in the colour it is being sprayed. it is the real coupe model now, not a
     stack of boxes: the renderer draws it in the bay every frame while he is in this room (see the
     paint-room hook in 033-render.js). the collider stays exactly where the box car's was, so
     nothing about walking round the booth changes. */
  BOOTH_CARS.push({x:bx,z:bz,yaw:0,col:[0.62,0.16,0.72]});
  addCol(bx,bz,2.0,4.4);
  /* plastic sheeting across the top of the opening, short enough that the car shows underneath:
     as one full-height curtain the booth read as a plain white wall */
  for(var sh=0;sh<7;sh++)addBox(bx-3.3+sh*1.1,2.02,bz+3.62,0.94,1.10,0.07,0.90,0.92,0.96,0.55);
  /* the colour wall on the back wall, facing the door: every colour the gun can do, in the
     same order it cycles, so he can see what the next press will give him */
  for(var p2=0;p2<PAINTS.length;p2++){
    var c2=PAINTS[p2].c, px=o.x+3.2+(p2%4)*2.35, py=1.40+Math.floor(p2/4)*1.45;
    addBox(px,py,o.z-9.55,1.74,1.18,0.12,c2[0],c2[1],c2[2],0.45);
    addBox(px,py,o.z-9.60,1.90,1.32,0.08,c2[0]*0.45,c2[1]*0.45,c2[2]*0.45,0.20);
  }
  /* bay lines on the floor, running from the door into the booth */
  addBox(bx-3.2,0.05,o.z-0.4,0.16,0.06,11.6,0.86,0.72,0.16,0.10);
  addBox(bx+3.2,0.05,o.z-0.4,0.16,0.06,11.6,0.86,0.72,0.16,0.10);
  /* compressor with a hose running to the booth, and a bench of spray cans */
  addBox(o.x+1.9,0.44,o.z-7.4,1.4,0.88,1.0,0.30,0.32,0.36,0.20);
  addBox(o.x+1.9,0.94,o.z-7.4,1.0,0.22,0.7,0.62,0.20,0.22,0.30);
  addBox(o.x+1.0,0.30,o.z-6.9,2.0,0.10,0.10,0.12,0.13,0.15,0.10);
  addBox(o.x+5.2,0.52,o.z-6.9,4.6,0.10,1.5,0.52,0.42,0.30,0.12);
  addBox(o.x+5.2,0.24,o.z-6.9,4.6,0.50,1.4,0.40,0.32,0.24,0.12);
  addCol(o.x+5.2,o.z-6.9,4.6,1.5);
  for(var cn=0;cn<9;cn++){
    var cc3=PAINTS[cn%PAINTS.length].c;
    addBox(o.x+3.3+cn*0.48,0.72,o.z-6.9,0.22,0.30,0.22,cc3[0],cc3[1],cc3[2],0.45);
  }
  /* spare panels leaning on the wall, and the counter by the door */
  addBox(o.x+10.4,1.10,o.z-8.6,0.10,2.20,1.6,0.70,0.72,0.76,0.30);
  addBox(o.x+8.9,1.10,o.z-8.6,0.10,2.20,1.6,0.62,0.20,0.72,0.30);
  addCounter(o.x+6.4,o.z+6.6,5.0,1.5,0.58,0.20,0.62,0.92,0.86,0.74);
  addCol(o.x+6.4,o.z+6.6,5.0,1.4);
}
function buildRooms(){
  __INROOM=true;
  buildShopRoom(ROOM_AT.shop);
  buildGymRoom(ROOM_AT.gym);
  buildRestaurantRoom(ROOM_AT.restaurant);
  buildDecorRoom(ROOM_AT.decor);
  buildClothesRoom(ROOM_AT.clothes);
  buildElectronicsRoom(ROOM_AT.electronics);
  buildPharmacyRoom(ROOM_AT.pharmacy);
  buildCafeRoom(ROOM_AT.cafe);
  buildSportRoom(ROOM_AT.sport);
  buildGroceryRoom(ROOM_AT.grocery);
  buildPaintRoom(ROOM_AT.paint);
  buildMosqueRoom(ROOM_AT.mosque);
  buildHouseRoom(ROOM_AT.house,false);
  buildHouseRoom(ROOM_AT.house2,true);
  buildAptRooms();
  buildHouseUpper(UPPER_AT);
  __INROOM=false;
}

/* ---------------- enter / exit ---------------- */
function roomChip(txt){
  var c=$('roomChip');
  if(!c)return;
  if(!txt){c.classList.add('hide');return;}
  c.textContent=txt;c.classList.remove('hide');
}
function enterInterior(kind,src){
  try{window.__ent=window.__ent||[];window.__ent.push({k:kind,id:(typeof QP!=='undefined'&&QP.on?QP.id:'-'),i:(typeof QP!=='undefined'?QP.i:'-'),st:(new Error()).stack.split('\n').slice(1,4).join(' | ')});}catch(e){}
  if(INDOOR)return;
  RETURN_POS={x:P.x,z:P.z,ry:P.ry};
  var RD={shop:{h:4.6,w:26,d:20},mosque:{h:6.5,w:28,d:24},house:{h:3.6,w:20,d:16},apartment:{h:4.4,w:34,d:24}};
  var rd=RD[kind]||RD.shop;
  INDOOR={kind:kind,src:src||null,h:rd.h,w:rd.w,d:rd.d};
  if(kind==='apartment'){INDOOR.floor=0;INDOOR.at=aptAt(0);}
  CART={};CART_SHOP=src||null;
  var rk=kind;
  if(kind==='shop'&&src&&src.key&&ROOM_AT[src.key])rk=src.key;
  if(kind==='house')rk=((src&&src.tier>=1)?'house2':'house');
  var o=ROOM_AT[rk]||ROOM_AT[kind];
  var isGym=(rk==='gym');
  if(rk!=='apartment')INDOOR.at=o;
  var back=(kind==='shop')?1.6:((kind==='mosque')?2.6:((kind==='apartment')?5.6:-2.5));
  if(kind==='apartment'){P.x=o.x-9.0;P.z=o.z+9.2;P.y=0.16;P.ry=Math.PI*0.5;P.sp=0;}
  else{P.x=o.x;P.z=o.z+back;P.y=0.16;P.ry=Math.PI;P.sp=0;}
  cam.init=false;cam.yaw=0;cam.pitch=0.06;
  var mw=$('mapWrap');if(mw)mw.style.display='none';
  doorCool=0.6;
  var eb=$('exitBtn');if(eb)eb.classList.remove('hide');
  var chip=(rk==='house2')?t('room_house'):((rk!=='shop'&&rk!=='apartment'&&rk!=='house'&&rk!=='mosque')?t('room_'+rk):t('room_'+kind));
  roomChip(chip+(kind==='apartment'?' · '+t('floorLbl')+' 1':''));
  setTask('');
  closeOverlay();
}
function exitInterior(){
  if(!INDOOR)return;
  /* step clear of the door so the walk-in trigger cannot pull him straight back in */
  var nx=0,nz=0;
  if(INDOOR.src&&INDOOR.src.nx!==undefined){nx=INDOOR.src.nx;nz=INDOOR.src.nz;}
  else if(INDOOR.kind==='mosque'&&INDOOR.src&&INDOOR.src.nx!==undefined){nx=INDOOR.src.nx;nz=INDOOR.src.nz;}
  INDOOR=null;
  if(RETURN_POS){
    var px=RETURN_POS.x+nx*2.2, pz=RETURN_POS.z+nz*2.2;
    P.x=px;P.z=pz;P.ry=RETURN_POS.ry;
    if(nx===0&&nz===0)P.y=groundY(px,pz);else P.y=groundY(px,pz);
  }
  RETURN_POS=null;
  doorCool=1.6;
  cam.yaw=P.ry+Math.PI;cam.pitch=0.06;
  var eb=$('exitBtn');if(eb)eb.classList.add('hide');
  cam.init=false;
  CART={};CART_SHOP=null;
  var mw=$('mapWrap');if(mw)mw.style.display='';
  roomChip('');
}
/* is the player close to this room's door? */
function nearRoomExit(r){
  var bd=1e9;
  for(var i=0;i<roomProps.length;i++){
    var R=roomProps[i];
    if(R.type!=='exit')continue;
    var d=Math.hypot(R.x-P.x,R.z-P.z);
    if(d<bd)bd=d;
  }
  return bd<r;
}

/* ---------------- shop interior: shelf + cashier ---------------- */
function cartTotal(){
  var tot=0;
  for(var k in CART)tot+=CART[k]*(PRICE[k]||0);
  return tot;
}
var PRICE={};
function priceIndex(){
  for(var k in CATALOG){for(var i=0;i<CATALOG[k].length;i++)PRICE[CATALOG[k][i][0]]=CATALOG[k][i][1];}
}
function openShelf(shop){
  var items=CATALOG[shop.key]||[];
  var h='<div class="ovh"><h2>'+t(shop.key)+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('money')+': <b style="color:#8ef7a8">$'+G.money.toLocaleString()+'</b> · '+t('cartTotal')+': <b>$'+cartTotal().toLocaleString()+'</b></div>';
  for(var i=0;i<items.length;i++){
    var k=items[i][0],pr=items[i][1],inCart=CART[k]||0;
    h+='<div class="row"><div><div class="nm">'+ti(k)+'</div><div class="ds">$'+pr+(inCart?(' · '+t('inCart')+' '+inCart):'')+'</div></div>'+
       '<button class="buy add" data-k="'+k+'">'+t('addCart')+'</button></div>';
  }
  h+='<button class="big gray" onclick="GTA.close()">'+t('done')+'</button>';
  openOverlay(h);
  var btns=elOvCard.querySelectorAll('.add');
  for(var b=0;b<btns.length;b++)btns[b].onclick=function(){
    var k=this.getAttribute('data-k');
    CART[k]=(CART[k]||0)+1;
    toast(t('addCart')+' · '+ti(k));
    openShelf(shop);
  };
}
function openCashier(){
  var keys=Object.keys(CART), tot=cartTotal();
  var h='<div class="ovh"><h2>'+t('cashier')+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  if(!keys.length){
    h+='<div class="row"><div class="nm">'+t('cartEmpty')+'</div></div>';
  }else{
    for(var i=0;i<keys.length;i++){
      var k=keys[i];
      h+='<div class="row"><div class="nm">'+ti(k)+' x'+CART[k]+'</div><div class="ds">$'+(CART[k]*(PRICE[k]||0))+'</div></div>';
    }
    h+='<div class="ovsub" style="margin-top:6px">'+t('total')+': <b style="color:#8ef7a8">$'+tot+'</b> · '+t('money')+': $'+G.money.toLocaleString()+'</div>';
  }
  h+='<button class="big" id="payBtn"'+(keys.length&&G.money>=tot?'':' disabled')+'>'+t('pay')+'</button>';
  h+='<button class="big gray" onclick="GTA.close()">'+t('back')+'</button>';
  openOverlay(h);
  var pb=$('payBtn');
  if(pb)pb.onclick=function(){
    if(!keys.length)return;
    if(G.money<tot){toast(t('noMoney'));return;}
    G.money-=tot;
    var healSum=0;
    for(var i=0;i<keys.length;i++){
      G.items[keys[i]]=(G.items[keys[i]]||0)+CART[keys[i]];
      if(typeof HEAL!=='undefined'&&HEAL[keys[i]])healSum+=HEAL[keys[i]]*CART[keys[i]];
    }
    CART={};
    updMoney();save();closeOverlay();
    toast(t('paid')+' · -$'+tot);
    if(healSum&&typeof healPlayer==='function')healPlayer(healSum,true);
  };
}

/* ---------------- the gym earns its room ----------------
   the treadmills, benches and mats were modelled and did nothing, so the gym was a corridor with
   a mirror in it. five seconds on the floor, and he leaves in shape: health back to full and a
   faster run for three minutes of play. game time, so a paused phone does not spend it. */
var FIT={on:false,until:0,t:0};
function doWorkout(){
  if(FIT.t>0)return;
  if(FIT.on&&GAME_SEC<FIT.until){toast(t('gymAlready'));return;}
  FIT.t=5.0;toast(t('gymBusy'));
}
function updateFit(dt){
  if(FIT.t>0){
    FIT.t-=dt;
    if(FIT.t<=0){
      FIT.t=0;FIT.on=true;FIT.until=GAME_SEC+180;
      if(typeof healPlayer==='function')healPlayer(100,true);
      toast(t('gymFit'));
    }
  }
  if(FIT.on&&GAME_SEC>=FIT.until)FIT.on=false;
}

/* ---------------- the restaurant: a meal that cools the street ----------------
   not a second gym. the gym gives health and speed; the table gives him what a city with a
   five-star police system actually needs: a few minutes where they stop looking. it costs money
   he earned, and it only helps when there is heat to lose. */
var MEAL_PRICE=120;
function doMeal(){
  if(G.money<MEAL_PRICE){toast(t('restNo'));return;}
  var hadHeat=(typeof WANT!=='undefined'&&WANT.heat>0);
  G.money-=MEAL_PRICE;updMoney();save();
  if(typeof WANT!=='undefined'){
    WANT.heat=Math.max(0,WANT.heat-2);
    if(WANT.heat<=0){WANT.quiet=Math.max(WANT.quiet||0,typeof POLICE_QUIET==='number'?POLICE_QUIET:14);}
    if(typeof updStars==='function')updStars();
  }
  if(typeof healPlayer==='function')healPlayer(25,true);
  toast(hadHeat?t('restDone'):t('restDone'));
}

/* ---------------- the clothes shop changes how he looks ----------------
   the street button sells the same catalogue the shelf does, so the room had nothing of its own.
   this does: a shirt he picks, worn everywhere he goes, and remembered. */
var DRESS_PRICE=90;
function doDress(){
  if(G.money<DRESS_PRICE){toast(t('dressNo'));return;}
  G.money-=DRESS_PRICE;G.shirt=((G.shirt||0)+1)%SHIRTS.length;
  if(typeof applyShirt==='function')applyShirt();
  updMoney();save();
  toast(t('dressDone')+' · '+SHIRTS[G.shirt].n);
}
