/* ============================ landscape / fullscreen ============================ */
var rotEl=$('rotHint');
function isLandscape(){return window.innerWidth>window.innerHeight;}
function wantLandscape(){
  var el=document.documentElement;
  var p1=null;
  try{
    if(el.requestFullscreen)p1=el.requestFullscreen({navigationUI:'hide'});
    else if(el.webkitRequestFullscreen)p1=el.webkitRequestFullscreen();
  }catch(e){}
  var lock=null;
  try{
    if(screen.orientation&&screen.orientation.lock)lock=screen.orientation.lock('landscape');
  }catch(e){}
  var ok=true;
  if(lock&&lock.catch)lock.catch(function(){ok=false;checkRot();});
  if(p1&&p1.catch)p1.catch(function(){});
  setTimeout(checkRot,700);
}
function checkRot(){
  if(!started)return;
  if(isLandscape())rotEl.classList.add('hide');
  else rotEl.classList.remove('hide');
}
function exitLandscape(){
  try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(e){}
  try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}
  rotEl.classList.add('hide');
}

