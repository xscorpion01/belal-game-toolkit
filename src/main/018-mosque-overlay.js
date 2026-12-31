/* ============================ mosque overlay ============================ */
function openMosque(m){
  var ps=computePrayers(gameNow());
  var cur=currentSlot(ps);
  var nx=nextPrayer(ps);
  var h='<div class="ovh"><h2 style="display:flex;align-items:center;gap:7px">'+SVG.mosque+t('mosque')+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('prayerTimes')+' · '+PRAYER_LOC.name+'</div>';
  h+='<div class="ptable">';
  for(var i=0;i<PRAYER_ORDER.length;i++){
    var k=PRAYER_ORDER[i], d=ps[k];
    var isNext=(nx.key===k&&!nx.tomorrow);
    var isCur=(cur===k);
    h+='<div class="prow'+(isNext?' next':'')+(isCur?' cur':'')+'"><span class="pn">'+t(k)+'</span>'+
       '<span class="pt">'+fmtT(d)+'</span>'+(isNext?'<span class="pb">'+t('nextPrayer')+'</span>':'')+'</div>';
  }
  h+='</div>';
  var slotKey=dayKey(gameNow())+':'+cur;
  var done=!!G.praySlots[slotKey];
  h+='<button class="big'+(done?' gray':'')+'" id="prayBtn">'+t('pray')+(done?' · '+t('alreadyPrayed'):'')+'</button>';
  h+='<div class="ovsub" style="margin-top:8px">'+t('prayNote')+' · '+t('prayCount')+' '+G.prayed+' '+t('times')+'</div>';
  h+='<button class="big gray" onclick="GTA.close()">'+t('back')+'</button>';
  openOverlay(h);
  var b=$('prayBtn');
  if(b)b.onclick=function(){ doPray(cur); };
}
function doPray(slot){
  var ps=computePrayers(gameNow());
  var key=dayKey(gameNow())+':'+slot;
  var already=!!G.praySlots[key];
  openOverlay('<div class="prayScreen"><div class="pEmoji">'+SVG.mosqueBig+'</div><div class="pBig">'+t('praying')+'</div>'+
    '<div class="pSub">'+t(slot)+' · '+fmtT(ps[slot])+'</div>'+
    '<div class="pBar"><div id="pFill"></div></div></div>');
  var t0=Date.now();
  var iv=setInterval(function(){
    var p=Math.min(1,(Date.now()-t0)/3600);
    var f=$('pFill'); if(f)f.style.width=(p*100)+'%';
    if(p>=1){
      clearInterval(iv);
      G.prayed=(G.prayed||0)+1;
      var reward=0;
      if(!already){G.praySlots[key]=1;reward=10;G.money+=reward;updMoney();}
      save();
      closeOverlay();
      toast(t('prayDone')+(reward?' · '+t('prayReward'):' · '+t('alreadyPrayed')));
    }
  },90);
}

