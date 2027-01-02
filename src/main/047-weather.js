
/* ============================ weather ============================ */
/* clear, rain and the khamsin sandstorm. left on auto it changes by itself every few minutes;
   the pause menu can hold any one of them. */
var WX={kind:'clear',k:0,auto:'clear',t:80,drops:[],flash:0,next:9,cv:null,ctx:null,dirty:false,snd:null};
var WX_NAMES={auto:['تلقائي','Auto'],clear:['صافي','Clear'],rain:['مطر','Rain'],sand:['خماسين','Sandstorm']};
function wxTick(dt){
  var want=XTRA.weather;
  if(want==='auto'){
    if(started&&!rally)WX.t-=dt;
    if(WX.t<=0){
      if(WX.auto==='clear'){WX.auto=Math.random()<0.6?'rain':'sand';WX.t=70+Math.random()*50;}
      else{WX.auto='clear';WX.t=170+Math.random()*110;}
    }
    want=WX.auto;
  }
  /* story scenes keep the weather they were lit for */
  if(QP.on||STORY.on){WX.k=0;WX.kind='clear';}
  else if(want!==WX.kind){
    WX.k=Math.max(0,WX.k-dt/4);
    if(!WX.k){
      WX.kind=want;
      if(want==='rain')toast(local('الدنيا بتمطر','It is starting to rain'));
      if(want==='sand')toast(local('الخماسين وصلت','The khamsin is blowing in'));
    }
  }else WX.k=want==='clear'?0:Math.min(1,WX.k+dt/6);
  WXCAP.k=WX.k;
  if(WX.kind==='rain'){WXCAP.near=45;WXCAP.far=430;WXCAP.over=WX.k;}
  else if(WX.kind==='sand'){WXCAP.near=8;WXCAP.far=175;WXCAP.over=WX.k*0.85;}
  else WXCAP.over=0;
}
/* recolour what todUpdate has just worked out for the hour */
function wxTint(){
  var k=WX.k;if(!k)return;
  var rain=WX.kind==='rain', day=1-NIGHT*0.84;
  var fog=rain?[0.52,0.57,0.64]:[0.80,0.60,0.37];
  var top=rain?[0.17,0.21,0.28]:[0.56,0.40,0.24];
  var sun=rain?[0.40,0.45,0.56]:[0.90,0.60,0.32];
  for(var i=0;i<3;i++){
    FOG_COL[i]=lerp(FOG_COL[i],fog[i]*day,k);
    SKY_TOP[i]=lerp(SKY_TOP[i],top[i]*day,k*0.92);
    SUN_COL[i]=lerp(SUN_COL[i],sun[i]*day,k*0.9);
  }
  if(rain)NIGHT=Math.max(NIGHT,0.2*k);
}
var _wxTodUpdate=todUpdate;
todUpdate=function(dt){
  _wxTodUpdate(dt);
  // Marine routes have their own lighting. Keep the city's storm on hold.
  if(marine){WXCAP.k=WXCAP.over=0;return;}
  wxTick(dt);wxTint();
};
function wxLayer(){
  if(!WX.cv){
    var g=$('gl');
    WX.cv=document.createElement('canvas');WX.cv.id='wxCanvas';
    g.parentNode.insertBefore(WX.cv,g.nextSibling);
    WX.ctx=WX.cv.getContext('2d');
  }
  /* half resolution is plenty for streaks and dust, and a quarter of the fill cost */
  var w=Math.max(2,Math.round(cssW*0.6)), h=Math.max(2,Math.round(cssH*0.6));
  if(WX.cv.width!==w||WX.cv.height!==h){WX.cv.width=w;WX.cv.height=h;}
  return WX.ctx;
}
function wxDraw(){
  var k=(INDOOR||rally||marine)?0:WX.k;
  if(!k){
    if(WX.dirty){WX.ctx.clearRect(0,0,WX.cv.width,WX.cv.height);WX.dirty=false;}
    return;
  }
  var c=wxLayer(), w=WX.cv.width, h=WX.cv.height, dt=DT, rain=WX.kind==='rain', i, d;
  c.clearRect(0,0,w,h);WX.dirty=true;
  var want=Math.round((rain?170:130)*(BelalMobile.mode.shadows?1:0.6));
  while(WX.drops.length<want)WX.drops.push({x:Math.random()*w,y:Math.random()*h,s:Math.random()});
  /* speed drags the streaks out from the middle of the screen */
  var spd=P.car?Math.min(60,Math.abs(P.car.v)):0;
  c.fillStyle=rain?'rgba(22,36,62,'+(0.13*k)+')':'rgba(196,142,72,'+(0.17*k)+')';
  c.fillRect(0,0,w,h);
  if(rain){
    c.strokeStyle='rgba(196,218,255,'+(0.5*k)+')';c.lineWidth=1;c.beginPath();
    for(i=0;i<want;i++){
      d=WX.drops[i];
      var vx=-40+(d.x-w/2)*spd*0.06, vy=520+260*d.s+(d.y-h*0.42)*spd*0.08;
      d.x+=vx*dt;d.y+=vy*dt;
      if(d.y>h||d.x<-20||d.x>w+20){d.x=Math.random()*(w+40)-20;d.y=-20+Math.random()*(spd>8?h*0.7:20);}
      c.moveTo(d.x,d.y);c.lineTo(d.x-vx*0.028,d.y-vy*0.028);
    }
    c.stroke();
    WX.next-=dt;
    if(WX.next<=0&&k>0.8){WX.next=9+Math.random()*16;WX.flash=1;setTimeout(wxThunder,700+Math.random()*900);}
    if(WX.flash>0){
      c.fillStyle='rgba(225,236,255,'+(0.4*WX.flash*(Math.random()<0.5?1:0.4))+')';c.fillRect(0,0,w,h);
      WX.flash=Math.max(0,WX.flash-dt*3.4);
    }
  }else{
    for(i=0;i<want;i++){
      d=WX.drops[i];
      d.x+=(210+300*d.s)*dt*(1+spd*0.02);d.y+=Math.sin((d.x+i*37)*0.03)*34*dt;
      if(d.x>w){d.x=-12;d.y=Math.random()*h;}
      c.fillStyle='rgba(232,196,130,'+((0.18+0.34*d.s)*k)+')';
      c.fillRect(d.x,d.y,2+d.s*9,1+d.s*1.6);
    }
  }
}
var _wxRender=render;
render=function(){_wxRender();wxDraw();};
/* rain hiss and wind, on two looping noise sources */
function wxSounds(){
  var len=AC.sampleRate*2, b=AC.createBuffer(1,len,AC.sampleRate), d=b.getChannelData(0), i, last=0;
  for(i=0;i<len;i++){var r=Math.random()*2-1;last=(last+0.06*r)/1.06;d[i]=r*0.6+last*2.4;}
  function layer(type,freq,q){
    var s=AC.createBufferSource();s.buffer=b;s.loop=true;
    var f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
    var g=AC.createGain();g.gain.value=0;
    s.connect(f);f.connect(g);g.connect(AC.destination);s.start(0,Math.random());
    return {f:f,g:g};
  }
  WX.snd={rain:layer('highpass',1300,0.5),wind:layer('bandpass',380,1.1),buf:b};
}
function wxThunder(){
  if(!WX.snd||!AC||marine||rally||WX.kind!=='rain'||xtMenuUp()||document.hidden)return;
  var t=AC.currentTime, s=AC.createBufferSource();s.buffer=WX.snd.buf;
  var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(420,t);f.frequency.exponentialRampToValueAtTime(70,t+1.8);
  var g=AC.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.55,t+0.08);
  g.gain.exponentialRampToValueAtTime(0.0001,t+2.0);
  s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+2.1);
}
setInterval(function(){
  if(!AC||AC.state!=='running')return;
  var quiet=!started||document.hidden||rally||marine||xtMenuUp(), k=quiet?0:WX.k*(INDOOR?0.25:1);
  if(!WX.snd){if(!k)return;wxSounds();}
  var t=AC.currentTime;
  WX.snd.rain.g.gain.setTargetAtTime(WX.kind==='rain'?0.075*k:0,t,0.25);
  WX.snd.wind.g.gain.setTargetAtTime(WX.kind==='sand'?0.22*k*(0.7+0.3*Math.sin(t*1.7)):0,t,0.25);
  WX.snd.wind.f.frequency.setTargetAtTime(340+140*Math.sin(t*0.9),t,0.3);
  if(quiet&&WX.cv&&(rally||marine)&&WX.dirty){WX.ctx.clearRect(0,0,WX.cv.width,WX.cv.height);WX.dirty=false;}
},180);
function wxSet(kind){
  XTRA.weather=kind;xtSave();
  if(kind==='auto'){WX.auto=WX.kind;WX.t=60;}
}

/* read-only view and a way to force a sky, for tests */
window.GTA.wxSet=function(k){wxSet(k);return XTRA.weather;};
window.GTA.wxForce=function(kind,k){WX.kind=kind;WX.k=k;WXCAP.k=k;return {kind:WX.kind,k:WX.k};};
window.GTA.wxNow=function(){return {kind:WX.kind,k:Math.round(WX.k*100)/100,cap:WXCAP.k,near:WXCAP.near,far:WXCAP.far,over:WXCAP.over,drops:WX.drops.length,canvas:!!WX.cv,want:XTRA.weather};};
window.GTA.wxCost=function(n){n=n||60;var t0=performance.now();for(var i=0;i<n;i++)wxDraw();return Math.round((performance.now()-t0)/n*100)/100;};
