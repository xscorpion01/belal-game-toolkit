/* ===================== gears: one lever, five real states ===================== */
var GEARS=['P','R','N','D','S'];
var GEAR='D';
function gearSet(g){
  if(GEARS.indexOf(g)<0)return GEAR;
  GEAR=g;
  var i=GEARS.indexOf(g), gate=$('gearGate'), knob=$('gearKnob');
  if(gate&&knob){
    var h=gate.clientHeight||122, kh=28;
    knob.style.top=Math.round((h-kh)*i/(GEARS.length-1))+'px';
  }
  var sp=document.querySelectorAll('#gearLbls span');
  for(var k=0;k<sp.length;k++)sp[k].className=(sp[k].getAttribute('data-g')===g)?'on':'';
  /* parking and neutral cut the pull: the pedal is still there, it just has nothing to drive */
  if(g==='P'||g==='N'){pedalSet('gas',0);}
  if(typeof IN!=='undefined')IN.gear=g;
  return GEAR;
}
(function(){
  var box=$('gearBox'), gate=$('gearGate');
  if(!box||!gate)return;
  var dragging=false;
  function pick(e){
    var r=gate.getBoundingClientRect();
    var t=(e.clientY-r.top)/Math.max(1,r.height);
    var i=Math.max(0,Math.min(GEARS.length-1,Math.round(t*(GEARS.length-1))));
    gearSet(GEARS[i]);
  }
  box.addEventListener('pointerdown',function(e){e.preventDefault();dragging=true;
    try{box.setPointerCapture(e.pointerId);}catch(err){} pick(e);});
  box.addEventListener('pointermove',function(e){if(!dragging)return;e.preventDefault();pick(e);});
  function up(){dragging=false;}
  box.addEventListener('pointerup',up);
  box.addEventListener('pointercancel',up);
  box.addEventListener('lostpointercapture',up);
  gearSet('D');
})();
