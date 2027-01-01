
/* ============================ extras: shared pieces ============================ */
/* parts 044-056 add the radio, arrest, weather, radar, lanterns and the paint shop. they keep
   their own storage slot, because savePayload() writes a fixed list of fields and a new one
   on G would be dropped on the next load. */
var XTKEY='belalCity.extras';
var XTRA={radio:0,radioOff:false,weather:'auto',lanterns:{free:[],story:[]},gold:false};
(function(){
  try{
    var d=JSON.parse(localStorage.getItem(XTKEY)||'null');
    if(!d||typeof d!=='object')return;
    if(d.radio>=0&&d.radio<4)XTRA.radio=d.radio|0;
    XTRA.radioOff=!!d.radioOff;
    if(['auto','clear','rain','sand'].indexOf(d.weather)>=0)XTRA.weather=d.weather;
    if(d.lanterns){['free','story'].forEach(function(m){
      if(Array.isArray(d.lanterns[m]))XTRA.lanterns[m]=d.lanterns[m].filter(function(n){return Number.isInteger(n)&&n>=0&&n<30;});
    });}
    XTRA.gold=!!d.gold;
  }catch(e){}
})();
function xtSave(){try{localStorage.setItem(XTKEY,JSON.stringify(XTRA));}catch(e){}}
/* in the open world: not on the title screen, in a scene or in a rally */
function xtLive(){return started&&!rally&&!QP.on&&!STORY.on;}
/* a pause panel or the big map is on screen */
function xtMenuUp(){
  return BMO.open||!$('showroom').classList.contains('hide')||
    (!elOverlay.classList.contains('hide')&&!!elOvCard.querySelector('[data-pause]'));
}
function xtEl(tag,id,cls,parent){
  var e=document.createElement(tag);
  if(id)e.id=id;
  if(cls)e.className=cls;
  (parent||document.body).appendChild(e);
  return e;
}
/* big centre banner: arrest, hospital, a lantern, a jump */
var xtBanT=0;
function xtBanner(title,sub,tone,ms){
  var b=$('xtBanner')||xtEl('div','xtBanner');
  b.textContent='';
  xtEl('b',null,null,b).textContent=title;
  if(sub)xtEl('span',null,null,b).textContent=sub;
  b.className='show '+(tone||'');
  clearTimeout(xtBanT);
  xtBanT=setTimeout(function(){b.className=tone||'';},ms||2600);
}
/* every money change, wherever it comes from, floats up beside the wallet */
var xtLastMoney=null, _xtUpdMoney=updMoney;
updMoney=function(){
  _xtUpdMoney();
  if(started&&xtLastMoney!==null&&G.money!==xtLastMoney){
    var d=G.money-xtLastMoney;
    var p=xtEl('div',null,'xtCash'+(d<0?' neg':''));
    p.textContent=(d>0?'+$':'−$')+Math.abs(d).toLocaleString('en-US');
    setTimeout(function(){p.remove();},1600);
  }
  xtLastMoney=G.money;
};
