
/* ============================ hidden lanterns ============================ */
/* thirty fawanees tucked at street corners and along the desert road, in the same places every
   time. walk or drive through one to take it. */
var LAN={list:null,paintAdded:false};
var LAN_COLS=[[1.0,0.28,0.24],[0.22,0.92,0.52],[0.30,0.66,1.0],[1.0,0.78,0.20],[0.85,0.42,1.0]];
function lanternPlaces(){
  var seed=1999;
  function rnd01(){
    seed=(seed+0x6D2B79F5)|0;
    var t=Math.imul(seed^(seed>>>15),1|seed);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  }
  var out=[], i, j, k;
  /* not on a doorstep: rides and jobs end at these, and a lantern there is handed to him, not found */
  var doors=[].concat(shops,jobs,mosques,houses,apartments);
  function free(x,z){
    if(blocked(x,z,0.7)||onWater(x,z)||Math.hypot(x,z)<30)return false;
    for(var d=0;d<doors.length;d++)if(Math.hypot(doors[d].x-x,doors[d].z-z)<20)return false;
    for(var q=0;q<out.length;q++)if(Math.hypot(out[q].x-x,out[q].z-z)<58)return false;
    return true;
  }
  var cand=[];
  for(i=-HALF+1;i<HALF;i++)for(j=-HALF+1;j<HALF;j++)for(k=0;k<4;k++)
    cand.push([i*SP+(k&1?1:-1)*(RW2+1.7),j*SP+(k&2?1:-1)*(RW2+1.7)]);
  for(i=cand.length-1;i>0;i--){var s=Math.floor(rnd01()*(i+1)),tmp=cand[i];cand[i]=cand[s];cand[s]=tmp;}
  /* five out on the desert highway, for a reason to drive there */
  for(i=0;i<5;i++){
    var dx=DESERT.x0+110+(DESERT.x1-DESERT.x0-220)*i/4, dz=DESERT.z+(i%2?1:-1)*(DESERT.half-3.5);
    for(k=0;k<12&&!free(dx,dz);k++)dx+=9;
    if(free(dx,dz))out.push({x:dx,z:dz});
  }
  for(i=0;i<cand.length&&out.length<30;i++)
    if(free(cand[i][0],cand[i][1]))out.push({x:cand[i][0],z:cand[i][1]});
  for(i=0;i<out.length;i++){out[i].id=i;out[i].col=LAN_COLS[i%LAN_COLS.length];}
  return out;
}
function lanternGot(){return XTRA.lanterns[freeMode?'free':'story'];}
function lanternTotal(){return LAN.list?LAN.list.length:30;}
/* gold paint joins the garage once every lantern has been found */
function lanternPaint(){
  if(LAN.paintAdded||!XTRA.gold)return;
  BelalModels.paints.push({name:'دهبي',hex:0xe0ac2b});
  LAN.paintAdded=true;
}
lanternPaint();
function lanternReady(){
  if(!LAN.list&&started&&built)LAN.list=lanternPlaces();
  return LAN.list;
}
function lanternBlips(range){
  var out=[], l=lanternReady(), got, i;
  if(!l)return out;
  got=lanternGot();
  for(i=0;i<l.length;i++)if(got.indexOf(l[i].id)<0&&Math.hypot(l[i].x-P.x,l[i].z-P.z)<range)out.push(l[i]);
  return out;
}
function lanternTake(f){
  var got=lanternGot(), pay=250, n, sub;
  got.push(f.id);n=got.length;
  sub='+$250';
  if(n===lanternTotal()){
    pay+=10000;XTRA.gold=true;lanternPaint();
    sub=local('جمعتهم كلهم! +$10,000 ودهان دهبي في الجراج','All found! +$10,000 and gold paint');
  }else if(n%10===0){pay+=2000;sub=local('مكافأة العشرة +$2,250','Bonus for ten +$2,250');}
  G.money+=pay;updMoney();xtSave();save();
  xtBanner(local('فانوس ','Lantern ')+n+'/'+lanternTotal(),sub,'gold',n===lanternTotal()?5000:2200);
  lanternChime(n===lanternTotal());
}
function lanternChime(big){
  ensureAudio();if(!AC)return;
  var notes=big?[72,76,79,84,88,91]:[84,88,91], t=AC.currentTime;
  notes.forEach(function(m,i){
    var o=AC.createOscillator(), g=AC.createGain();
    o.type='triangle';o.frequency.value=440*Math.pow(2,(m-69)/12);
    g.gain.setValueAtTime(0.0001,t+i*0.08);g.gain.exponentialRampToValueAtTime(0.16,t+i*0.08+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001,t+i*0.08+0.35);
    o.connect(g);g.connect(AC.destination);o.start(t+i*0.08);o.stop(t+i*0.08+0.4);
  });
}
function lanternTick(){
  if(!xtLive()||INDOOR||PTRIDE||HP.dead||BUST.freeze>0)return;
  var near=lanternBlips(P.car?3.6:1.9);
  if(near.length)lanternTake(near[0]);
}
var _lanHpTick=hpTick;
hpTick=function(dt){_lanHpTick(dt);lanternTick();};
/* a hanging lantern: brass foot, lit glass, brass cap and ring, turning slowly */
function lanternDraw(f,t){
  var bob=Math.sin(t*2.2+f.id)*0.12, y=groundY(f.x,f.z)+1.05+bob, a=t*1.3+f.id, c=f.col;
  DYN.box(f.x,y-0.36,f.z,0.34,0.10,0.34,a,0.78,0.58,0.18,0.5);
  DYN.box(f.x,y-0.26,f.z,0.22,0.12,0.22,a,0.86,0.66,0.22,0.5);
  DYN.box(f.x,y+0.02,f.z,0.46,0.46,0.46,a,c[0]*1.5,c[1]*1.5,c[2]*1.5,0.9);
  DYN.box(f.x,y+0.02,f.z,0.49,0.04,0.49,a,0.86,0.66,0.22,0.5);
  DYN.box(f.x,y+0.29,f.z,0.40,0.09,0.40,a,0.78,0.58,0.18,0.5);
  DYN.box(f.x,y+0.40,f.z,0.24,0.13,0.24,a,0.86,0.66,0.22,0.5);
  DYN.box(f.x,y+0.55,f.z,0.07,0.17,0.07,a,0.86,0.66,0.22,0.5);
  shadowAt(f.x,f.z,0.6,0.6);
  pushBillboard(f.x,y+0.02,f.z,1.9+bob,c[0],c[1],c[2],0.34);
}
var _lanDrawMarkers=drawMarkers;
drawMarkers=function(){
  _lanDrawMarkers();
  if(QP.on||STORY.on)return;
  var l=lanternReady(), got, t=performance.now()*0.001, i;
  if(!l)return;
  got=lanternGot();
  for(i=0;i<l.length;i++){
    if(got.indexOf(l[i].id)>=0)continue;
    var dx=l[i].x-cam.ex, dz=l[i].z-cam.ez;
    if(dx*dx+dz*dz<95*95)lanternDraw(l[i],t);
  }
};

/* read-only view and a way to stand on one, for tests */
window.GTA.lanterns=function(){var r=lanternReady();return {total:r?r.length:0,got:lanternGot().slice(),gold:!!XTRA.gold,
  ready:r?r.slice(0,3):[],near:lanternBlips(200).slice(0,3)};};
window.GTA.lanternTake=function(){var r=lanternReady();if(!r)return null;var f=null;for(var i=0;i<r.length;i++)if(lanternGot().indexOf(r[i].id)<0){f=r[i];break;}if(!f)return null;lanternTake(f);return {id:f.id,money:G.money,got:lanternGot().length};};
