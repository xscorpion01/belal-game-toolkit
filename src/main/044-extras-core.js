/* ============================ extras: shared pieces ============================ */
/* the arrest (046) is the first of the extras taken from the plus branch. these three helpers
   are the only shared pieces it needs: whether the open world is live, a way to make an element,
   and the big centre banner. the rest of the plus core - its own storage slot and the floating
   money number - comes with the radio, weather and lanterns that need it, not before. */
/* in the open world: not on the title screen, in a scene or in a rally */
function xtLive(){return started&&!rally&&!QP.on&&!STORY.on;}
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
