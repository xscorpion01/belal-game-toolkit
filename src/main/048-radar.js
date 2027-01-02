
/* ============================ radar ============================ */
/* a round, heading-up radar, on foot as well as at the wheel: roads, traffic, police, his
   parked car, the workshop, hidden lanterns nearby, the job and the waypoint. the whole city
   is still one tap away on the big map. */
function radarDraw(){
  var c=mctx, mid=104, cx=104, cz=118;
  var h=P.car?P.car.yaw:cam.yaw+Math.PI, sh=Math.sin(h), ch=Math.cos(h);
  var sc=P.car?1.4-Math.min(.55,Math.abs(P.car.v)*.009):1.55;
  var sailing=P.car&&P.car.boat;
  var reach=150/sc+40, i, o, p;
  function at(x,z){var dx=x-P.x,dz=z-P.z;return [cx+(-dx*ch+dz*sh)*sc,cz+(-dx*sh-dz*ch)*sc];}
  /* keep a far target on the rim, pointing the way */
  function rim(q){
    var dx=q[0]-mid,dy=q[1]-mid,d=Math.hypot(dx,dy);
    return d>88?[mid+dx/d*88,mid+dy/d*88]:q;
  }
  function dot(q,r,col,edge){
    c.beginPath();c.arc(q[0],q[1],r,0,6.283);c.fillStyle=col;c.fill();
    if(edge){c.lineWidth=2.5;c.strokeStyle=edge;c.stroke();}
  }
  c.save();
  c.fillStyle='#0e2029';c.fillRect(0,0,208,208);
  c.save();
  c.translate(cx,cz);c.rotate(h+Math.PI);c.scale(sc,sc);c.translate(-P.x,-P.z);
  c.lineCap='round';c.lineJoin='round';
  function line(points,width,col){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();
    for(var k=0;k<points.length;k++)c[k?'lineTo':'moveTo'](points[k][0],points[k][1]);
    c.stroke();
  }
  var roads=[];
  if(freeMode){
    c.fillStyle='#14607c';c.fillRect(466,-550,1500,1100);
    if(typeof BOAT_PIER!=='undefined'){
      c.fillStyle='#b39a74';c.fillRect(BOAT_PIER.x0,BOAT_PIER.z0,BOAT_PIER.x1-BOAT_PIER.x0,BOAT_PIER.z1-BOAT_PIER.z0);
    }
    roads.push([[BelalCoast.center,-SPAN],[BelalCoast.center,SPAN]]);
  }
  for(i=-HALF;i<=HALF;i++){
    var a=i*SP;
    if(Math.abs(P.x-a)<reach)roads.push([[a,-SPAN],[a,SPAN]]);
    if(Math.abs(P.z-a)<reach)roads.push([[-SPAN,a],[freeMode?BelalCoast.center:SPAN,a]]);
  }
  roads.push([[0,-SPAN],[0,DESERT.z]],[[DESERT.x0,DESERT.z],[DESERT.x1,DESERT.z]]);
  for(i=0;i<roads.length;i++)line(roads[i],RW+2,'#57777f');
  for(i=0;i<roads.length;i++)line(roads[i],RW,'#33505f');
  if(WANT.stars&&RB.on&&RB.on.cars.length){
    /* the roadblock, as a striped bar across both lanes */
    var ua=RB.on.cars[0], ub=RB.on.cars[RB.on.cars.length-1], bar=[[ua.x,ua.z],[ub.x,ub.z]];
    line(bar,14/sc,'#351620');line(bar,8/sc,'#ff505a');
  }
  if(WP&&WP.path&&WP.path.length>1){line(WP.path,9/sc,'#2f1f5c');line(WP.path,5/sc,'#c296ff');}
  if(sprint&&!sprint.done){
    for(var g=sprint.index;g<BelalCoast.gates.length;g++){
      var gt=BelalCoast.gates[g];
      line([[gt.x-gt.radius,gt.z],[gt.x+gt.radius,gt.z]],4/sc,g===sprint.index?'#56ffde':'#e9bc79');
    }
  }
  c.restore();
  /* flashing while they can see him, steady blue while they are searching */
  var blink=WANT.searching?1:Math.floor(WANT.blink*5)%2;
  for(i=0;i<cars.length;i++){
    o=cars[i];
    if(o===P.car||o.dead||o.police||Math.abs(o.x-P.x)>reach||Math.abs(o.z-P.z)>reach)continue;
    if(o.boat){c.font='17px sans-serif';c.textAlign='center';c.textBaseline='middle';p=at(o.x,o.z);c.fillText('⛵',p[0],p[1]);}
    else dot(at(o.x,o.z),2.6,'#a9c3ca');
  }
  /* workshops in range; the nearest one stays on the rim while he needs it */
  var near=null, nd=1e9, seen=false;
  c.font='17px sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(i=0;i<shops.length;i++){
    if(shops[i].key!=='workshop')continue;
    var wd=Math.hypot(shops[i].x-P.x,shops[i].z-P.z);
    if(wd<nd){nd=wd;near=shops[i];}
    p=at(shops[i].x,shops[i].z);
    if(Math.hypot(p[0]-mid,p[1]-mid)<=88){c.fillText('🔧',p[0],p[1]);seen=true;}
  }
  if(!seen&&near&&(WANT.stars||(P.car&&P.car.dmg>0.12))){p=rim(at(near.x,near.z));c.fillText('🔧',p[0],p[1]);}
  if(!sailing&&playerCoupe&&P.car!==playerCoupe){
    p=rim(at(playerCoupe.x,playerCoupe.z));
    c.fillStyle='#56ffde';c.strokeStyle='#04231f';c.lineWidth=3;
    c.strokeRect(p[0]-5,p[1]-7,10,14);c.fillRect(p[0]-5,p[1]-7,10,14);
  }
  if(typeof lanternBlips==='function'){
    var ls=lanternBlips(150);
    for(i=0;i<ls.length;i++){
      p=at(ls[i].x,ls[i].z);
      if(Math.hypot(p[0]-mid,p[1]-mid)>92)continue;
      c.fillStyle='#ffd45e';c.strokeStyle='#3d2a00';c.lineWidth=2;
      c.beginPath();c.moveTo(p[0],p[1]-8);c.lineTo(p[0]+6,p[1]);c.lineTo(p[0],p[1]+8);c.lineTo(p[0]-6,p[1]);c.closePath();c.stroke();c.fill();
    }
  }
  if(G.job)dot(rim(at(G.job.x,G.job.z)),7,'#f9c857','#3d2a00');
  if(WP)dot(rim(at(WP.x,WP.z)),7,'#a258fc','#fff');
  /* a job's moving target has no waypoint: the car he is chasing, or the one he has to take */
  o=typeof MIS!=='undefined'&&MIS.on&&!MIS.parked?(MIS.kind==='chase'?MIS.target:MIS.kind==='car'&&MIS.step===2?MIS.car:null):null;
  if(o){
    p=rim(at(o.x,o.z));
    c.beginPath();c.moveTo(p[0],p[1]-10);c.lineTo(p[0]+10,p[1]);c.lineTo(p[0],p[1]+10);c.lineTo(p[0]-10,p[1]);c.closePath();
    c.fillStyle='#4ccfff';c.fill();c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke();
  }
  for(i=0;i<WANT.cops.length;i++){o=WANT.cops[i];if(o.down<=0)dot(rim(at(o.x,o.z)),3.5,blink?'#ff4d5e':'#4aa3ff');}
  for(i=0;i<WANT.police.length;i++){
    o=WANT.police[i];
    if(!o.dead&&!o.rb)dot(rim(at(o.x,o.z)),6,WANT.searching?'#69cdfb':(blink^(i&1))?'#ff4d5e':'#4aa3ff','#fff');
  }
  /* north, on the rim */
  p=[mid-sh*86,mid+ch*86];
  dot(p,10,'rgba(4,16,22,.85)');
  c.fillStyle='#fff';c.font='bold 14px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(local('ش','N'),p[0],p[1]+1);
  if(sailing&&!boatAtBerth(P.car)){
    /* A vector anchor stays legible even when the phone has no emoji font. */
    p=rim(at(BOAT_PIER.x1+5,(BOAT_PIER.z0+BOAT_PIER.z1)*.5));
    var dx=p[0]-cx,dz=p[1]-cz,length=Math.hypot(dx,dz)||1;
    if(length<28){p[0]=cx+dx*28/length;p[1]=cz+dz*28/length;}
    dot(p,14,'#052f47','#66ffdc');
    c.save();c.translate(p[0],p[1]);
    c.lineWidth=2.5;c.strokeStyle='#fff5d9';c.lineCap='round';
    c.beginPath();c.arc(0,-6,2.5,0,Math.PI*2);
    c.moveTo(0,-3);c.lineTo(0,8);c.moveTo(-4,-1);c.lineTo(4,-1);
    c.moveTo(-8,2);c.quadraticCurveTo(-7,8,0,8);c.quadraticCurveTo(7,8,8,2);
    c.stroke();c.restore();
  }
  /* him: on foot the arrow can point away from where the camera looks */
  c.save();c.translate(cx,cz);if(!P.car)c.rotate(h-P.ry);
  c.beginPath();c.moveTo(0,-16);c.lineTo(11,11);c.lineTo(0,6);c.lineTo(-11,11);c.closePath();
  c.lineWidth=4;c.strokeStyle='#05272b';c.stroke();c.fillStyle='#56ffde';c.fill();
  c.restore();
  if(WANT.stars){
    c.beginPath();c.arc(mid,mid,100,0,6.283);c.lineWidth=7;
    c.strokeStyle=blink?'#ff4d5e':'#4aa3ff';c.stroke();
  }
  c.restore();
}
var _radarDrawMap=drawMap;
drawMap=function(){
  $('mapWrap').classList.toggle('radar',!INDOOR);
  if(INDOOR){_radarDrawMap();return;}
  radarDraw();
};
