/* ============================ jobs ============================ */
var JOB_INFO={delivery:{pay:120,name:'delivery',desc:'deliveryD'},taxi:{pay:200,name:'taxi',desc:'taxiD'},shopwork:{pay:90,name:'shopwork',desc:'shopworkD'},restaurant:{pay:130,name:'restaurantjob',desc:'restaurantjobD'}};
function openJob(j){
  var inf=JOB_INFO[j.key];
  var h='<div class="ovh"><h2>'+t(inf.name)+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t(inf.desc)+'</div>';
  if(G.job)h+='<div class="ovsub" style="color:#ffb0b0">'+t('jobActive')+'</div>';
  h+='<button class="big" id="jobGo"'+(G.job?' disabled':'')+'>'+t('accept')+'</button>';
  h+='<button class="big gray" onclick="GTA.close()">'+t('cancel')+'</button>';
  openOverlay(h);
  $('jobGo').onclick=function(){
    if(G.job)return;
    closeOverlay();
    if(j.key==='shopwork'){openMinigame(90,'shopwork','shopworkD');return;}
    if(j.key==='restaurant'){openMinigame(130,'restaurantjob','restaurantjobD');return;}
    if(j.key==='taxi'){
      if(P.car){
        var tg0=pickTarget();
        G.job={key:'taxi',stage:1,x:tg0.x,z:tg0.z,name:tg0.name,time:0};
        toast(t('taxi')+' · '+t('target')+': '+tg0.name);
        updTask();return;
      }
      var sp2=taxiSpot();
      var tc={x:sp2.x,z:sp2.z,yaw:sp2.yaw,v:0,col:[0.98,0.82,0.16],variant:'taxi',parked:true,kind:'parked'};
      cars.push(tc);
      G.job={key:'taxi',stage:0,x:tc.x,z:tc.z,name:t('taxi'),time:0,car:tc};
      toast(t('taxiReady'));
      updTask();return;
    }
    var tgt=pickTarget(j.key);
    G.job={key:j.key,stage:0,x:tgt.x,z:tgt.z,name:tgt.name,time:0};
    toast(t(inf.name)+' · '+t('target')+': '+tgt.name);
    updTask();
  };
}
function taxiSpot(){
  var kx=Math.round(P.x/SP)*SP, kz=Math.round(P.z/SP)*SP, cands;
  if(Math.abs(P.x-kx)<=Math.abs(P.z-kz)){
    cands=[{x:kx+3.6,z:P.z+5,yaw:Math.PI*0.5},{x:kx-3.6,z:P.z+5,yaw:Math.PI*0.5},
           {x:kx+3.6,z:P.z-5,yaw:Math.PI*0.5},{x:P.x+4.2,z:P.z,yaw:0}];
  }else{
    cands=[{x:P.x+5,z:kz+3.6,yaw:0},{x:P.x+5,z:kz-3.6,yaw:0},
           {x:P.x-5,z:kz+3.6,yaw:Math.PI},{x:P.x,z:P.z+4.2,yaw:Math.PI*0.5}];
  }
  for(var i=0;i<cands.length;i++){if(!blocked(cands[i].x,cands[i].z,1.7))return cands[i];}
  return cands[0];
}
function pickTarget(){
  var pool=[];
  for(var i=0;i<shops.length;i++)pool.push({x:shops[i].x,z:shops[i].z,name:t(shops[i].key)});
  for(var j=0;j<houses.length;j++)pool.push({x:houses[j].x,z:houses[j].z,name:t('house')});
  var best=null,bd=-1;
  for(var k=0;k<14;k++){
    var c=pick(pool);
    var d=Math.hypot(c.x-P.x,c.z-P.z);
    if(d>50&&d<210)return c;
    if(d>bd){bd=d;best=c;}
  }
  return best;
}
/* where the player stands in CITY coordinates. an interior is a separate room far from the
   city, so P.x/P.z inside a shop are the room's own numbers; measuring a job distance from
   them gave 1747 m while he was standing at the pharmacy counter. inside a building he is at
   the door he came in by, which is what the job and the map should use. */
function cityPos(){
  if(typeof INDOOR!=='undefined'&&INDOOR&&typeof RETURN_POS!=='undefined'&&RETURN_POS)
    return {x:RETURN_POS.x,z:RETURN_POS.z};
  return {x:P.x,z:P.z};
}
function updTask(){
  if(!G.job){setTask('');return;}
  var cp0=cityPos();
  var d=Math.round(Math.hypot(G.job.x-cp0.x,G.job.z-cp0.z));
  var nm=G.job.key==='delivery'?t('job1'):(G.job.key==='taxi'?t('job2'):(G.job.key==='restaurant'?t('job4'):t('job3')));
  setTask(nm+' · '+G.job.name+' · '+t('distance')+' '+d+t('m'));
}
function checkJob(){
  if(!G.job)return;
  if(G.job.key==='taxi'&&G.job.stage===0){
    if(G.job.car){G.job.x=G.job.car.x;G.job.z=G.job.car.z;}
    var cp1=cityPos();
    var d0=Math.hypot(G.job.x-cp1.x,G.job.z-cp1.z);
    if(P.car){
      G.job.stage=1;
      var tg1=pickTarget();
      G.job.x=tg1.x;G.job.z=tg1.z;G.job.name=tg1.name;
      toast(t('taxi')+' · '+t('target')+': '+tg1.name);
      updTask();return;
    }
    if(d0<7){if(!G.job.hint){G.job.hint=1;toast(t('getInTaxi'));}}
    else if(d0>8.5){G.job.hint=0;}
    return;
  }
  var cp2=cityPos();
  var d=Math.hypot(G.job.x-cp2.x,G.job.z-cp2.z);
  /* inside the building the job named counts as arrived at its door */
  if(typeof INDOOR!=='undefined'&&INDOOR&&INDOOR.kind==='shop'&&INDOOR.src&&d<9)d=0;
  if(d<4.5){
    if(G.job.key==='taxi'&&G.job.stage===0){
      G.job.stage=1;
      var tgt=pickTarget();
      G.job.x=tgt.x;G.job.z=tgt.z;G.job.name=tgt.name;
      toast(t('arrived')+' · '+t('target')+': '+tgt.name);
      updTask();return;
    }
    var pay=JOB_INFO[G.job.key].pay;
    G.money+=pay;updMoney();save();
    toast(t('jobDone')+' +$'+pay);
    G.job=null;updTask();
  }
}

/* ============================ music in the car ============================
   The packager's bridge is the reliable path: Android.openYtMusic() in versionCode 52.
   No window.open and no target=_blank anywhere - the wrapper blocks both. The website
   button is a plain location.href, which opens Chrome from the WebView. */
var MUSIC_WEB='https://music.youtube.com';
function musicOpen(which){
  /* he asked for music himself: that is the one moment we may start our own sound again */
  if(typeof auKick==='function')auKick();
  if(which==='app'){
    try{
      if(window.Android&&typeof window.Android.openYtMusic==='function'){window.Android.openYtMusic();return;}
    }catch(e){}
    try{location.href=MUSIC_WEB;}catch(e2){}
    return;
  }
  try{location.href=MUSIC_WEB;}catch(e3){}
}
function openMusic(){
  var h='<div class="ovh"><h2>'+t('music')+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('musicSub')+'</div>';
  h+='<button class="big" id="mApp" style="margin-bottom:10px">'+t('musicApp')+'</button>';
  h+='<button class="big blue" id="mWeb">'+t('musicWeb')+'</button>';
  h+='<div class="ds" style="margin-top:10px">'+t('musicNote')+'</div>';
  h+='<button class="big gray" style="margin-top:10px" onclick="GTA.close()">'+t('back')+'</button>';
  openOverlay(h);
  var a=$('mApp'),w2=$('mWeb');
  if(a)a.onclick=function(){musicOpen('app');};
  if(w2)w2.onclick=function(){musicOpen('web');};
}
function updMusicBtn(){
  var b=$('musicBtn'); if(!b)return;
  var on=!!(P.car&&!INDOOR&&!PTRIDE);
  if(b.__on===on)return;
  b.__on=on;
  if(on){var tx=$('musicTxt');if(tx)tx.textContent=t('music');b.classList.remove('hide');}
  else b.classList.add('hide');
}

