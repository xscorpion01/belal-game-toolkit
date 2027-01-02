/* ---------------- one job at a time ----------------
   The jobs that offer themselves wrote over the route of whatever he was already doing: accept
   a ride, wait for the next offer to come round, and the pin now points at somebody's car.
   While he is on work he chose, no offer is made, and one already running gives way to it. */
function xtBusy(){
  return !!(DRV.on||G.job||G.goal||G.qpNext||sprint||PTRIDE||(lastPending()&&lastRide.phase!=='waiting'));
}
function xtDropMission(){
  /* take down only what the offer itself put up: the work he chose has its own pin */
  function mine(w){return !!w&&[MIS.from,MIS.to].some(function(p){return p&&Math.hypot(w.x-p.x,w.z-p.z)<.5;});}
  if(mine(WP))clearWaypoint(true);
  /* the sprint hands back the route he had when it started */
  if(sprintReturn&&mine(sprintReturn.wp))sprintReturn.wp=null;
  if(MIS.title&&elTask.textContent.indexOf(MIS.title)===0)setTask('');
  if(MIS.target){MIS.target.cruise=12;MIS.target=null;}
  MIS.on=false;MIS.step=0;MIS.car=null;
}
var xtUpdateMission=updateMission;
updateMission=function(dt){
  if(xtBusy()){
    if(MIS.on)xtDropMission();
    /* a breather once he is free again, rather than an offer on the same second */
    MIS.cool=Math.max(MIS.cool,10);
    return;
  }
  xtUpdateMission(dt);
};
