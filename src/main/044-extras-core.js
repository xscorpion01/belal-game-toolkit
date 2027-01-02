/* ============================ extras: shared pieces ============================ */
/* the arrest (046) is the first of the extras taken from the plus branch. these three helpers
   are the only shared pieces it needs: whether the open world is live, a way to make an element,
   and the big centre banner. the rest of the plus core - its own storage slot and the floating
   money number - comes with the radio, weather and lanterns that need it, not before. */
/* the extras keep their own storage slot, because savePayload() writes a fixed list of fields
   and a new one on G would be dropped on the next load. the weather lives here first; the radio
   and the lanterns move in when they are harvested. */
var XTKEY='belalCity.extras';
var XTRA={weather:'auto',radio:0,radioOff:false,lanterns:{free:[],story:[]},gold:false};
(function(){
  try{
    var d=JSON.parse(localStorage.getItem(XTKEY)||'null');
    if(!d||typeof d!=='object')return;
    if(['auto','clear','rain','sand'].indexOf(d.weather)>=0)XTRA.weather=d.weather;
    if(d.radio>=0&&d.radio<4)XTRA.radio=d.radio|0;
    XTRA.radioOff=!!d.radioOff;
    if(d.lanterns){['free','story'].forEach(function(m){
      if(Array.isArray(d.lanterns[m]))XTRA.lanterns[m]=d.lanterns[m].filter(function(n,i,a){return Number.isInteger(n)&&n>=0&&n<30&&a.indexOf(n)===i;});
    });}
    XTRA.gold=!!d.gold;
  }catch(e){}
})();
function xtSave(){try{localStorage.setItem(XTKEY,JSON.stringify(XTRA));}catch(e){}}
/* in the open world: not on the title screen, in a scene or in a rally */
function xtLive(){return started&&!rally&&!marine&&!QP.on&&!STORY.on;}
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
