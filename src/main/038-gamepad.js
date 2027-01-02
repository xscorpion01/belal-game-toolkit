/* ============================ gamepad ============================ */
var GP={id:null,fx:0,fy:0,cx:0,cy:0,run:false,brake:false,buttons:{},count:0};
function padConnected(){
  if(!navigator.getGamepads)return;
  var pads=navigator.getGamepads();
  for(var i=0;i<pads.length;i++){
    var gp=pads[i];
    if(gp&&gp.connected&&GP.id!==gp.index){
      GP.id=gp.index;GP.count=pads.length;
      toast(t('padOn'));
      return;
    }
  }
}
function pollGamepad(dt){
  if(!navigator.getGamepads)return;
  var pads=navigator.getGamepads(), gp=null;
  for(var i=0;i<pads.length;i++){if(pads[i]&&pads[i].connected){gp=pads[i];break;}}
  if(!gp){GP.id=null;GP.fx=GP.fy=GP.cx=GP.cy=0;GP.run=GP.brake=false;return;}
  if(GP.id!==gp.index){GP.id=gp.index;toast(t('padOn'));}
  var dz=0.20;
  function ax(v){return (Math.abs(v)<dz)?0:(v-Math.sign(v)*dz)/(1-dz);}
  var lx=ax(gp.axes[0]||0), ly=ax(gp.axes[1]||0);
  var rx=ax(gp.axes[2]||0), ry=ax(gp.axes[3]||0);
  var bt=function(k){var b=gp.buttons[k];return !!(b&&(b.pressed||b.value>0.5));};
  /* d-pad adds to the left stick */
  if(bt(14))lx=-1; if(bt(15))lx=1; if(bt(12))ly=-1; if(bt(13))ly=1;
  /* triggers: right = forward, left = brake/reverse */
  if(bt(7)||bt(5))ly=-1;
  var brake=bt(6)||bt(4);
  GP.fx=lx;GP.fy=ly;GP.cx=rx;GP.cy=ry;
  GP.run=bt(3)||bt(11);
  GP.brake=brake;
  /* camera on the right stick */
  if(Math.abs(rx)>0.02)cam.yaw-=rx*2.6*dt;
  if(Math.abs(ry)>0.02)cam.pitch=clamp(cam.pitch+ry*1.9*dt,-0.12,1.15);
  /* buttons on the rising edge only */
  var map={0:'a',1:'b',2:'x',3:'y',7:'rt',8:'sel',9:'start'};
  for(var k in map){
    var now=bt(+k), was=GP.buttons[map[k]];
    if(now&&!was){
      if(marine){
        if(map[k]==='start'||map[k]==='b')marinePause();
        if(map[k]==='a')marineAssist();
        if(map[k]==='y')marineCamera();
      }
      else if(rally){
        if(map[k]==='start'||map[k]==='b')racePause();
      }
      else if(map[k]==='a')interact();
      else if(map[k]==='x')doJump();
      else if(map[k]==='b'){if(!elOverlay.classList.contains('hide'))closeOverlay();else IN.brake=!IN.brake;}
      else if(map[k]==='y'){IN.run=!IN.run;}
      else if(map[k]==='rt'){doAttack();}
      else if(map[k]==='start'){if(!elOverlay.classList.contains('hide'))closeOverlay();else $('menuBtn').click();}
    }
    GP.buttons[map[k]]=now;
  }
}
window.addEventListener('gamepadconnected',function(e){GP.id=null;toast(t('padOn'));});
window.addEventListener('gamepaddisconnected',function(){GP.id=null;});

