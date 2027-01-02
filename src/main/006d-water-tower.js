/* ============================ water tower ============================ */
/* the north district had a name and a pay rate and nothing you could see. this gives it one thing
   to find from the street: a water tower on legs, the highest thing in the quarter, with the band
   round the tank and the roof on top. it stands on the first block in the north that is actually
   free, so it never lands inside a building.
   one trap that cost a build already: addBox drops any box whose bottom is above 2 m when it
   overlaps a road, so the legs and the tank only stand because the spot is off the road. */
var WATER_AT=null;
function makeWaterTower(x,z){
  var steel=[0.44,0.47,0.50], tank=[0.84,0.87,0.90], band=[0.16,0.34,0.62], roof=[0.36,0.40,0.46];
  /* tall on purpose: it sits inside a block, so the only way it is a landmark is if it clears
     the rooftops around it. the tank starts above the tallest building in the quarter. */
  var legY=13.5, tankH=6.2;
  /* four legs, with a ring brace at two heights so they read as a frame and not as poles */
  for(var sx=-1;sx<=1;sx+=2)for(var sz=-1;sz<=1;sz+=2){
    addBox(x+sx*2.7,legY/2,z+sz*2.7,0.45,legY,0.45,steel[0],steel[1],steel[2],0.30);
    addBox(x+sx*2.7,0.35,z+sz*2.7,0.95,0.70,0.95,0.52,0.52,0.54,0.10);
  }
  addBox(x,3.6,z,6.0,0.28,0.28,steel[0],steel[1],steel[2],0.25);
  addBox(x,8.4,z,6.0,0.28,0.28,steel[0],steel[1],steel[2],0.25);
  addBox(x,3.6,z,0.28,0.28,6.0,steel[0],steel[1],steel[2],0.25);
  addBox(x,8.4,z,0.28,0.28,6.0,steel[0],steel[1],steel[2],0.25);
  /* the tank: a pale drum with a dark band round its waist, the way a real one is painted */
  addBox(x,legY+tankH/2,z,9.0,tankH,9.0,tank[0],tank[1],tank[2],0.45);
  addBox(x,legY+0.55,z,9.3,0.95,9.3,band[0],band[1],band[2],0.35);
  addBox(x,legY+tankH-0.35,z,9.3,0.70,9.3,band[0]*0.8,band[1]*0.8,band[2]*0.8,0.30);
  /* railing round the top, then a stepped roof */
  for(var a=-1;a<=1;a+=2){
    addBox(x+a*4.6,legY+tankH+0.55,z,0.10,0.90,9.3,steel[0],steel[1],steel[2],0.20);
    addBox(x,legY+tankH+0.55,z+a*4.6,9.3,0.90,0.10,steel[0],steel[1],steel[2],0.20);
  }
  addBox(x,legY+tankH+1.05,z,9.5,0.10,9.5,steel[0],steel[1],steel[2],0.20);
  addBox(x,legY+tankH+1.35,z,9.8,0.45,9.8,roof[0],roof[1],roof[2],0.15);
  addBox(x,legY+tankH+1.90,z,7.0,0.45,7.0,roof[0],roof[1],roof[2],0.15);
  addBox(x,legY+tankH+2.35,z,4.0,0.35,4.0,roof[0],roof[1],roof[2],0.15);
  /* a ladder up one leg, and the hatch pipe coming down to a small pump shed */
  addBox(x-2.7,legY/2,z-3.1,0.12,legY,0.55,steel[0]*0.9,steel[1]*0.9,steel[2]*0.9,0.20);
  addBox(x+1.4,0.55,z+4.6,0.35,1.10,0.35,steel[0],steel[1],steel[2],0.30);
  addBox(x+1.4,1.9,z+4.6,3.2,1.80,2.4,0.70,0.68,0.62,0.10);
  addBox(x+1.4,2.9,z+4.6,3.5,0.24,2.7,roof[0],roof[1],roof[2],0.10);
  addCol(x,z,9.4,9.4);
  addCol(x+1.4,z+4.6,3.6,2.8);
}
function buildWaterTower(){
  /* scan the north quarter for a clearing instead of guessing a lot key: a tower buried inside a
     block is invisible from the street, which is the whole point of a landmark. the spot must have
     nothing within 9 m (so the tank stands free), something within 30 m (so it is in the city and
     not alone in empty ground), no road under it, and no ring band. x is walked outwards from the
     avenue so the tower lands near downtown where a player actually drives. */
  var best=null, xs=[0], k;
  for(k=1;k<=14;k++){xs.push(k*22);xs.push(-k*22);}
  for(var z=-176;z>=-380&&!best;z-=22){
    for(var i=0;i<xs.length&&!best;i++){
      var x=xs[i];
      if(typeof roadDep==='function'&&roadDep(x,z,10,10)>0)continue;
      if(typeof onRingBand==='function'&&onRingBand(x,z,10,10,2.0))continue;
      if(typeof blockedWho!=='function')continue;
      if(blockedWho(x,z,9.0))continue;
      if(!blockedWho(x,z,30))continue;
      best=[x,z];
    }
  }
  if(!best)return;
  makeWaterTower(best[0],best[1]);
  WATER_AT={x:best[0],z:best[1]};
}
