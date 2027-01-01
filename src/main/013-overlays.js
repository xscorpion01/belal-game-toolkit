/* ============================ overlays ============================ */
function openShop(s){
  if(typeof shopClosed==='function'&&shopClosed(s)){toast(t('shopShut'));return;}
  var items=CATALOG[s.key]||[];
  var h='<div class="ovh"><h2>'+t(s.key)+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t('money')+': <b style="color:#8ef7a8">$'+G.money.toLocaleString()+'</b></div>';
  for(var i=0;i<items.length;i++){
    var k=items[i][0],pr=items[i][1];
    var owned=G.items[k]||0;
    h+='<div class="row"><div><div class="nm">'+ti(k)+'</div><div class="ds">'+
       (owned?(SVG.check+' '+t('owned')+' '+owned):'&nbsp;')+'</div></div>'+
       '<button class="buy" data-k="'+k+'" data-p="'+pr+'"'+(G.money<pr?' disabled':'')+'>$'+pr+'</button></div>';
  }
  h+='<button class="big gray" onclick="GTA.close()">'+t('back')+'</button>';
  openOverlay(h);
  var btns=elOvCard.querySelectorAll('.buy');
  for(var b=0;b<btns.length;b++){
    btns[b].onclick=function(){
      var k=this.getAttribute('data-k'),pr=+this.getAttribute('data-p');
      if(G.money<pr){toast(t('noMoney'));return;}
      G.money-=pr;G.items[k]=(G.items[k]||0)+1;
      updMoney();save();toast(t('bought')+' · '+ti(k));
      if(HEAL[k]&&typeof healPlayer==='function')healPlayer(HEAL[k],true);
      openShop(s);
    };
  }
}
function openHouse(hs){
  var owned=G.house===hs.id;
  var h='<div class="ovh"><h2>'+(owned?t('myHome'):t('house'))+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+(owned?t('myHome'):(t('forSale')+' · $'+hs.price.toLocaleString()))+'</div>';
  if(!owned){
    h+='<div class="row"><div><div class="nm">'+t('house')+' '+hs.num+'</div><div class="ds">'+
      t('money')+': $'+G.money.toLocaleString()+'</div></div>'+
      '<button class="buy" id="buyHouse"'+(G.money<hs.price?' disabled':'')+'>$'+hs.price.toLocaleString()+'</button></div>'+
      '<button class="big blue" id="prevHouse">'+t('preview')+'</button>';
  }else{
    var keys=Object.keys(G.items);
    h+='<div class="ovsub">'+t('inventory')+'</div>';
    if(!keys.length)h+='<div class="row"><div class="nm">'+t('nothing')+'</div></div>';
    for(var i=0;i<keys.length;i++){
      h+='<div class="row"><div class="nm">'+ti(keys[i])+'</div><div class="ds">x'+G.items[keys[i]]+'</div></div>';
    }
    h+='<button class="big blue" onclick="GTA.sleep()">'+t('sleep')+'</button>';
  }
  h+='<button class="big gray" onclick="GTA.close()">'+t('back')+'</button>';
  openOverlay(h);
  var ph=$('prevHouse');
  if(ph)ph.onclick=function(){closeOverlay();enterInterior('house',hs);};
  var bh=$('buyHouse');
  if(bh)bh.onclick=function(){
    if(G.money<hs.price){toast(t('noMoney'));return;}
    G.money-=hs.price;G.house=hs.id;updMoney();save();
    toast(t('bought')+' · '+t('house'));openHouse(hs);
  };
}

/* ---- job minigame (shop worker) ---- */
var mini=null;
function openMinigame(pay,titleKey,descKey){
  pay=pay||90;titleKey=titleKey||'shopwork';descKey=descKey||'shopworkD';
  var h='<div class="ovh"><h2>'+t(titleKey)+'</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div>';
  h+='<div class="ovsub">'+t(descKey)+'</div>';
  h+='<div style="position:relative;height:34px;border-radius:12px;background:rgba(255,255,255,.12);overflow:hidden;margin:10px 0">'+
     '<div style="position:absolute;top:0;bottom:0;left:40%;width:22%;background:rgba(80,230,140,.55)"></div>'+
     '<div id="mc" style="position:absolute;top:0;bottom:0;width:6px;background:#fff;border-radius:3px"></div></div>';
  h+='<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;margin-bottom:10px">'+
     '<span>'+t('score')+': <b id="mScore">0</b>/5</span></div>';
  h+='<button class="big" id="mBtn">'+t('serve')+'</button>';
  h+='<button class="big gray" onclick="GTA.close()">'+t('cancel')+'</button>';
  openOverlay(h);
  mini={pos:0,dir:1,score:0,run:true,pay:pay};
  $('mBtn').onclick=function(){
    if(!mini||!mini.run)return;
    if(mini.pos>0.34&&mini.pos<0.70)mini.score++;
    $('mScore').textContent=mini.score;
    if(mini.score>=5){
      mini.run=false;
      G.money+=(mini.pay||90);updMoney();save();
      toast(t('jobDone')+' +$90');
      closeOverlay();
    }
  };
}
function stopMinigame(){mini=null;}
function tickMinigame(dt){
  if(!mini||!mini.run)return;
  mini.pos+=mini.dir*dt*0.95;
  if(mini.pos>1){mini.pos=1;mini.dir=-1;}
  if(mini.pos<0){mini.pos=0;mini.dir=1;}
  var c=$('mc'); if(c)c.style.left=(mini.pos*100)+'%';
}

