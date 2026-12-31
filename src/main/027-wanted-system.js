/* ============================ wanted system ============================ */
STR.ar.wanted='مطلوب';STR.en.wanted='Wanted';
var WANT={heat:0,stars:0,quiet:0,police:[],cops:[],heli:null,blink:0};
function updStars(){
  var st=Math.min(5,Math.ceil(WANT.heat/2));
  if(st!==WANT.stars){WANT.stars=st;showStars();
    if(!st&&typeof clearRoadblock==='function')clearRoadblock();
  }
}
function showStars(){
  var e=$('stars'); if(!e)return;
  if(!WANT.stars){e.classList.add('hide');return;}
  var s='';
  for(var i=0;i<5;i++)s+='<b class="'+(i<WANT.stars?'on':'')+'">★</b>';
  e.innerHTML=s; e.classList.remove('hide');
}
function onChaos(a){
  WANT.heat=Math.min(10,(WANT.heat||0)+a);
  WANT.quiet=0;
  updStars();
}
function policeSpawnPoint(){
  /* close enough to arrive, and with a clear run at him: the old 55-95 m ring dropped the
     cruisers behind buildings where they wedged and never reached the player */
  for(var k=0;k<40;k++){
    var ang=Math.random()*6.283, d=rnd(28,48);
    var x=P.x+Math.cos(ang)*d, z=P.z+Math.sin(ang)*d;
    if(blocked(x,z,2.2))continue;
    if(blocked((x+P.x)/2,(z+P.z)/2,1.9))continue;
    if(blocked((x*0.75+P.x*0.25),(z*0.75+P.z*0.25),1.9))continue;
    if(Math.abs(x)>SPAN+20||Math.abs(z)>SPAN+20)continue;
    return {x:x,z:z,yaw:Math.atan2(P.x-x,P.z-z)};
  }
  return null;
}
function makePolice(){
  var sp=policeSpawnPoint(); if(!sp)return null;
  var c={x:sp.x,z:sp.z,yaw:sp.yaw,v:0,col:[0.94,0.95,0.98],variant:'sedan',parked:false,
         kind:'police',police:true,cruise:26,stuck:0,rev:0};
  cars.push(c);WANT.police.push(c);return c;
}
function clearPolice(){
  if(typeof clearRoadblock==='function')clearRoadblock();
  RB.on=null;
  for(var i=0;i<WANT.police.length;i++){
    var c=WANT.police[i];
    if(c.dead)continue;
    c.kind='parked';c.parked=true;c.v=0;c.police=false;
  }
  WANT.police.length=0;WANT.cops.length=0;WANT.heli=null;
}
