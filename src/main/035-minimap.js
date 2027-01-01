/* ============================ minimap ============================ */
var mctx=$('map').getContext('2d');
var mapT=0;
/* Local, heading-up map. The full city is one tap away in the original map. */
function drawLocalMap(){
  var c=mctx,size=208,cx=104,cz=119;
  var sc=1.45-Math.min(.5,Math.abs(P.car.v)*.008);
  c.save();
  c.fillStyle='#10232d';c.fillRect(0,0,size,size);
  c.translate(cx,cz);c.rotate(P.ry+Math.PI);c.scale(sc,sc);c.translate(-P.x,-P.z);
  c.lineCap='round';c.lineJoin='round';
  function path(points,width,col){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();
    for(var i=0;i<points.length;i++)c[i?'lineTo':'moveTo'](points[i][0],points[i][1]);
    c.stroke();
  }
  var roads=[];
  if(freeMode){
    c.fillStyle='#166986';c.fillRect(466,-550,520,1100);
    roads.push([[BelalCoast.center,-SPAN],[BelalCoast.center,SPAN]]);
  }
  for(var i=-HALF;i<=HALF;i++){
    var at=i*SP;
    if(Math.abs(P.x-at)<180)roads.push([[at,-SPAN],[at,SPAN]]);
    if(Math.abs(P.z-at)<180)roads.push([[-SPAN,at],[freeMode?BelalCoast.center:SPAN,at]]);
  }
  roads.push([[0,-SPAN],[0,DESERT.z]],[[DESERT.x0,DESERT.z],[DESERT.x1,DESERT.z]]);
  for(var j=0;j<roads.length;j++)path(roads[j],RW+2,'#54727a');
  for(var j=0;j<roads.length;j++)path(roads[j],RW,'#345363');
  function dot(x,z,r,col){
    c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle=col;c.fill();
  }
  for(var n=0;n<cars.length;n++){
    var other=cars[n];
    if(other!==P.car&&!other.dead&&Math.abs(other.x-P.x)<135&&Math.abs(other.z-P.z)<135)
      dot(other.x,other.z,2,'#aac4cb');
  }
  if(WP&&WP.path&&WP.path.length>1){
    path(WP.path,9/sc,'#30205f');
    path(WP.path,6/sc,'#c296ff');
    dot(WP.x,WP.z,9/sc,'#fff');dot(WP.x,WP.z,6/sc,'#a258fc');
  }
  if(sprint&&!sprint.done){
    for(var k=sprint.index;k<BelalCoast.gates.length;k++){
      var gate=BelalCoast.gates[k];
      path([[gate.x-gate.radius,gate.z],[gate.x+gate.radius,gate.z]],4/sc,k===sprint.index?'#56ffde':'#e9bc79');
    }
  }
  if(G.job)dot(G.job.x,G.job.z,7/sc,'#f9c857');
  if(WANT.stars){
    for(var i=0;i<WANT.police.length;i++){
      var car=WANT.police[i];
      if(car.dead||car.rb||car.kind!=='police')continue;
      dot(car.x,car.z,7/sc,'#061420');
      dot(car.x,car.z,5/sc,WANT.searching?'#69cdfb':'#ff5c73');
    }
    if(RB.on){
      // Paint a striped barrier across both lanes, even at the small map scale.
      var units=RB.on.cars,a=units[0],b=units[units.length-1];
      if(a&&b){
        var line=[[a.x,a.z],[b.x,b.z]];
        path(line,14/sc,'#351620');path(line,10/sc,'#ff505a');
        dot(a.x,a.z,3/sc,'#fff');dot(b.x,b.z,3/sc,'#fff');
      }
    }
  }
  c.restore();
  c.save();c.translate(cx,cz);
  c.beginPath();c.moveTo(0,-17);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath();
  c.lineWidth=4;c.strokeStyle='#05272b';c.stroke();c.fillStyle='#56ffde';c.fill();
  c.restore();
}

function drawMap(){
  if(P.car&&!INDOOR){drawLocalMap();return;}
  var s=208, half=freeMode?478:SPAN+34, sc=s/(half*2);
  mctx.clearRect(0,0,s,s);
  mctx.fillStyle='#141a2b';mctx.fillRect(0,0,s,s);
  function X(x){return (x+half)*sc;}
  function Z(z){return (z+half)*sc;}
  if(freeMode){
    mctx.fillStyle='#166986';mctx.fillRect(X(466),0,15*sc,s);
    mctx.strokeStyle='#45cfc0';mctx.lineWidth=RW*sc;
    mctx.beginPath();mctx.moveTo(X(BelalCoast.center),Z(-SPAN));mctx.lineTo(X(BelalCoast.center),Z(SPAN));mctx.stroke();
  }
  mctx.strokeStyle='#2f3a52';mctx.lineWidth=RW*sc;
  for(var i=0;i<GRID;i++){
    var p=(i-HALF)*SP;
    mctx.beginPath();mctx.moveTo(0,Z(p));mctx.lineTo(s,Z(p));mctx.stroke();
    mctx.beginPath();mctx.moveTo(X(p),0);mctx.lineTo(X(p),s);mctx.stroke();
  }
  for(var q=0;q<shops.length;q++){
    mctx.fillStyle=(typeof shopCol==='function')?shopCol(shops[q].key):'#ff7ab8';mctx.fillRect(X(shops[q].x)-1.2,Z(shops[q].z)-1.2,2.4,2.4);
  }
  for(var h=0;h<houses.length;h++){
    mctx.fillStyle=G.house===houses[h].id?'#ffffff':'#5ae1a0';
    mctx.fillRect(X(houses[h].x)-1.8,Z(houses[h].z)-1.8,3.6,3.6);
  }
  for(var mq2=0;mq2<mosques.length;mq2++){
    mctx.fillStyle='#66e0b8';mctx.fillRect(X(mosques[mq2].x)-4,Z(mosques[mq2].z)-4,8,8);
    mctx.fillStyle='#0b2a22';mctx.fillRect(X(mosques[mq2].x)-1,Z(mosques[mq2].z)-1,2,2);
  }
  for(var j=0;j<jobs.length;j++){
    mctx.fillStyle='#7aaaff';mctx.fillRect(X(jobs[j].x)-3,Z(jobs[j].z)-3,6,6);
  }
  if(G.job){
    mctx.fillStyle=G.job.key==='taxi'?'#ffd633':'#5aff8d';
    mctx.beginPath();mctx.arc(X(G.job.x),Z(G.job.z),5,0,6.3);mctx.fill();
  }
  if(WP&&WP.path&&WP.path.length>1){
    mctx.strokeStyle='#c084fc';mctx.lineWidth=4;mctx.lineJoin='round';mctx.beginPath();
    mctx.moveTo(X(WP.path[0][0]),Z(WP.path[0][1]));
    for(var wq=1;wq<WP.path.length;wq++)mctx.lineTo(X(WP.path[wq][0]),Z(WP.path[wq][1]));
    mctx.stroke();
    mctx.fillStyle='#e9d5ff';mctx.beginPath();mctx.arc(X(WP.x),Z(WP.z),4.5,0,6.3);mctx.fill();
  }
  var px=X(P.x),pz=Z(P.z);
  mctx.save();mctx.translate(px,pz);mctx.rotate(-P.ry+Math.PI);
  mctx.fillStyle='#ffffff';mctx.beginPath();
  mctx.moveTo(0,-6);mctx.lineTo(4.5,5);mctx.lineTo(0,2.5);mctx.lineTo(-4.5,5);mctx.closePath();mctx.fill();
  mctx.restore();
}

