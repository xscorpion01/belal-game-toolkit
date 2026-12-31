/* ============================ adhan ============================ */
var lastPrayerCheck=-1e6, lastChipKey='';
function prayerTick(now){
  if(!started)return;
  if(now-lastPrayerCheck<4000)return;
  lastPrayerCheck=now;
  // The frame timestamp is relative to startup. Compare the appointments
  // to the same in-game clock used by the HUD and the mosque.
  var clock=gameNow(),ps=computePrayers(clock),dk=dayKey(clock);
  var announce=!QP.on&&!STORY.on&&!sprint;
  for(var i=0;announce&&i<PRAYER_ORDER.length;i++){
    var k=PRAYER_ORDER[i], d=ps[k];
    if(!d)continue;
    var diff=clock.getTime()-d.getTime();
    if(diff>=0&&diff<20*60*1000){
      var id=dk+':'+k;
      if(!G.adhan[id]){
        if(Object.keys(G.adhan).length>=40)G.adhan={};
        G.adhan[id]=1;
        save();
        showAdhan(k,d);
      }
    }
  }
  var nx=nextPrayer(ps);
  var ck=LANG+':'+nx.key+':'+fmtT(nx.at);
  if(ck!==lastChipKey){
    lastChipKey=ck;
    var el=$('prayer');
    if(el)el.innerHTML=SVG.mosque+'<span>'+t(nx.key)+' <b>'+fmtT(nx.at)+'</b></span>';
  }
}
function showAdhan(k,at){
  chime();
  var el=$('adhan');
  if(el){
    el.innerHTML='<div class="aT">'+SVG.mosque+t(k)+' · '+t('adhan')+'</div>'+
      '<div class="aS">'+fmtT(at)+' · '+t('adhanGo')+'</div>';
    el.classList.remove('hide');
    setTimeout(function(){el.classList.add('hide');},9000);
  }
  toast(t(k)+' · '+t('adhan'));
}
