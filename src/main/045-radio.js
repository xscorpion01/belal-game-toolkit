
/* ============================ car radio ============================ */
/* four stations, written for this game and synthesised as they play: no audio files and no
   licensed songs. each one is a sixteenth-note sequencer on the shared AudioContext. */
var RAD={comp:null,bus:null,noise:null,next:0,step:0,on:false,cur:-1,ks:{},last:0,notes:0,card:0};
function radHz(m){return 440*Math.pow(2,(m-69)/12);}
function radBus(){
  RAD.comp=AC.createDynamicsCompressor();
  RAD.comp.threshold.value=-18;RAD.comp.ratio.value=5;
  RAD.comp.connect(AC.destination);
  var len=AC.sampleRate|0, b=AC.createBuffer(1,len,AC.sampleRate), d=b.getChannelData(0);
  for(var i=0;i<len;i++)d[i]=Math.random()*2-1;
  RAD.noise=b;
}
/* a fresh gain bus per tune-in, so notes already queued on the old station fall silent */
function radRetune(){
  var old=RAD.bus;
  if(old){old.gain.setTargetAtTime(0,AC.currentTime,0.03);setTimeout(function(){old.disconnect();},400);}
  RAD.bus=AC.createGain();RAD.bus.connect(RAD.comp);
  RAD.bus.gain.setValueAtTime(0,AC.currentTime);
  RAD.bus.gain.linearRampToValueAtTime(0.42,AC.currentTime+0.35);
}
/* gain envelope: quick rise to v, then fall to silence over dec */
function radEnv(t,v,att,dec){
  var g=AC.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002,v),t+att);
  g.gain.exponentialRampToValueAtTime(0.0001,t+att+dec);
  g.connect(RAD.bus);
  return g;
}
function radOsc(type,freq,t,stop,out){
  var o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,t);
  o.connect(out);o.start(t);o.stop(stop);RAD.notes++;
  return o;
}
function radNoise(t,dur,type,freq,q,v){
  var s=AC.createBufferSource();s.buffer=RAD.noise;
  var f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
  var g=radEnv(t,v,0.002,dur);
  s.connect(f);f.connect(g);
  s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);
}
function radFilter(t,freq,q,env){
  var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(freq,t);f.Q.value=q;
  f.connect(env);return f;
}
function radKick(t,v){
  var o=radOsc('sine',140,t,t+0.22,radEnv(t,v,0.002,0.19));
  o.frequency.exponentialRampToValueAtTime(46,t+0.12);
}
function radDum(t,v){
  var o=radOsc('sine',118,t,t+0.3,radEnv(t,v,0.003,0.24));
  o.frequency.exponentialRampToValueAtTime(74,t+0.16);
  radNoise(t,0.04,'lowpass',420,0.7,v*0.5);
}
function radTak(t,v){
  radNoise(t,0.055,'bandpass',3300,1.4,v);
  radOsc('triangle',430,t,t+0.05,radEnv(t,v*0.4,0.002,0.035));
}
function radHat(t,v){radNoise(t,0.028,'highpass',7600,0.8,v);}
function radClap(t,v){
  for(var i=0;i<3;i++)radNoise(t+i*0.011,i===2?0.11:0.018,'bandpass',1550,0.9,v);
}
function radBass(t,m,dur,v,type){
  var e=radEnv(t,v,0.006,dur), f=radFilter(t,520,2,e);
  radOsc(type||'square',radHz(m),t,t+dur+0.05,f);
}
/* the festival lead: two saws that slide into each note */
function radLead(t,m,dur,from){
  var e=radEnv(t,0.17,0.01,dur*0.96), f=radFilter(t,2600,4,e);
  f.frequency.exponentialRampToValueAtTime(1300,t+dur);
  [-6,7].forEach(function(cents){
    var o=radOsc('sawtooth',radHz(from||m),t,t+dur+0.05,f);
    o.detune.value=cents;
    o.frequency.exponentialRampToValueAtTime(radHz(m),t+0.07);
  });
}
/* oud: a plucked string (Karplus-Strong), rendered once per pitch and reused */
function radPluckBuf(m){
  var key=m*10|0;
  if(RAD.ks[key])return RAD.ks[key];
  var sr=AC.sampleRate, len=(sr*1.3)|0, n=Math.max(2,Math.round(sr/radHz(m)));
  var b=AC.createBuffer(1,len,sr), d=b.getChannelData(0), i, prev=0;
  for(i=0;i<n;i++){var r=Math.random()*2-1;d[i]=(r+prev)*0.5;prev=r;}
  for(i=n;i<len;i++)d[i]=(d[i-n]+d[i-n+1])*0.4975;
  RAD.ks[key]=b;
  return b;
}
function radOud(t,m,v){
  var s=AC.createBufferSource();s.buffer=radPluckBuf(m);
  var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;
  var g=AC.createGain();g.gain.setValueAtTime(v,t);g.connect(RAD.bus);
  s.connect(f);f.connect(g);s.start(t);RAD.notes++;
}
function radAcc(t,m,dur,v){
  var g=AC.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(v,t+0.035);
  g.gain.setValueAtTime(v,t+Math.max(0.04,dur-0.05));
  g.gain.linearRampToValueAtTime(0.0001,t+dur+0.04);
  g.connect(RAD.bus);
  var f=radFilter(t,2100,1,g);
  var lfo=AC.createOscillator(), depth=AC.createGain();
  lfo.frequency.value=5.6;depth.gain.value=7;lfo.connect(depth);
  lfo.start(t);lfo.stop(t+dur+0.1);
  [-9,9].forEach(function(cents){
    var o=radOsc('sawtooth',radHz(m),t,t+dur+0.08,f);
    o.detune.value=cents;depth.connect(o.detune);
  });
}
function radPad(t,notes,dur,v){
  notes.forEach(function(m,i){
    var g=AC.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(v,t+0.35);
    g.gain.setValueAtTime(v,t+Math.max(0.4,dur-0.4));
    g.gain.linearRampToValueAtTime(0.0001,t+dur+0.2);
    g.connect(RAD.bus);
    var f=radFilter(t,1200,0.7,g);
    var o=radOsc('triangle',radHz(m),t,t+dur+0.25,f);
    o.detune.value=(i%2?5:-5);
  });
}
/* play the notes of a two-bar phrase that start on this step. a note is [step, midi, steps] */
function radPhrase(ph,k,fn){
  for(var i=0;i<ph.length;i++)if(ph[i][0]===k)fn(ph[i][1],ph[i][2],i?ph[i-1][1]:ph[i][1]);
}
var RAD_HARA=[
  [[0,74,2],[2,74,2],[4,72,1],[5,70,1],[6,69,2],[10,67,2],[12,69,4],[16,70,2],[18,69,2],[20,67,2],[22,66,2],[24,63,2],[26,66,2],[28,62,4]],
  [[0,69,2],[2,70,2],[4,72,2],[6,74,4],[12,75,2],[14,74,2],[16,72,2],[18,70,2],[20,69,4],[24,66,2],[26,67,2],[28,69,4]]
];
var RAD_NILE=[
  [[0,62,2],[2,63.5,2],[4,65,4],[8,67,2],[10,65,2],[12,63.5,2],[14,62,2],[16,65,2],[18,67,2],[20,69,6],[26,67,2],[28,65,4]],
  [[0,69,3],[3,70,1],[4,69,2],[6,67,2],[8,72,4],[12,70,2],[14,69,2],[16,67,2],[18,69,1],[19,67,1],[20,65,2],[22,63.5,2],[24,62,8]],
  [[0,74,1],[1,74,1],[2,74,1],[3,74,1],[4,72,2],[6,70,2],[8,69,4],[12,67,4],[16,65,2],[18,63.5,2],[20,65,2],[22,67,2],[24,62,8]]
];
var RAD_NIGHT=[
  [[4,76,4],[10,72,2],[12,74,4],[20,72,2],[24,69,8]],
  [[2,69,2],[4,72,2],[6,74,6],[16,76,4],[20,79,4],[26,76,6]]
];
var RAD_CHORDS=[[45,[57,60,64,67]],[38,[57,60,62,65]],[43,[55,59,62,65]],[36,[55,59,60,64]],
                [41,[57,60,64,65]],[38,[57,60,62,65]],[40,[56,59,62,64]],[45,[57,60,64,67]]];
var RAD_MOUJ=[
  [[0,67,2],[2,69,1],[3,67,1],[4,65,2],[6,63.5,2],[8,65,4],[12,67,4],[16,69,2],[18,70.5,2],[20,72,4],[24,70.5,2],[26,69,2],[28,67,4]],
  [[0,72,2],[2,72,2],[4,70.5,2],[6,69,2],[8,70.5,2],[10,69,2],[12,67,4],[16,65,2],[18,67,2],[20,65,2],[22,63.5,2],[24,62,2],[26,63.5,2],[28,60,4]]
];
var STATIONS=[
  {fm:'104.2',ar:'الحارة إف إم',en:'El Hara FM',kind:'مهرجانات',kindEn:'Street beats',bpm:124,
   play:function(s,t,spb){
     var k=s%16, k2=s%32, bar=Math.floor(s/16), sec=Math.floor(s/32)%4;
     if(k===0||k===6||k===8||k===14)radKick(t,0.85);
     if(k===4||k===12)radClap(t,0.34);
     if(k%2===0)radHat(t,k%4===2?0.14:0.08);
     if(k===2||k===10)radTak(t,0.22);
     if(bar%4===3&&k>=12){radTak(t,0.14+0.03*(k-12));radTak(t+spb/2,0.10);}
     var line=[38,0,0,38,0,0,50,0,0,0,38,0,0,39,0,45];
     if(line[k])radBass(t,line[k],spb*1.6,0.24);
     if(bar>=2)radPhrase(RAD_HARA[sec===2?1:0],k2,function(m,len,prev){radLead(t,m,len*spb,prev);});
   }},
  {fm:'88.7',ar:'إذاعة النيل',en:'Nile Radio',kind:'عود وطرب',kindEn:'Oud classics',bpm:92,
   play:function(s,t,spb){
     var k=s%16, k2=s%32, sec=Math.floor(s/32)%4;
     if(k===0||k===8)radDum(t,0.5);
     if(k===2||k===6||k===12)radTak(t,0.2);
     if(k===4||k===10||k===14)radTak(t,0.07);
     if(k%4===2)radHat(t,0.05);
     if(k===0)radBass(t,Math.floor(s/16)%4===3?43:38,spb*7,0.2,'triangle');
     if(k===8)radBass(t,38,spb*6,0.14,'triangle');
     radPhrase(RAD_NILE[[0,0,1,2][sec]],k2,function(m,len){
       radOud(t,m,0.5);radOud(t+0.012,m-12,0.22);
       for(var r=2;r<len;r+=2)radOud(t+r*spb,m,0.2);   /* tremolo on the long notes */
     });
   }},
  {fm:'96.4',ar:'ليل القاهرة',en:'Cairo Nights',kind:'هادي لآخر الليل',kindEn:'Late night',bpm:82,
   play:function(s,t,spb){
     var k=s%16, k2=s%32, bar=Math.floor(s/16), ch=RAD_CHORDS[bar%8];
     var swing=(k%4===2)?spb*0.22:0;
     if(k===0){radPad(t,ch[1],spb*16,0.035);radBass(t,ch[0],spb*5,0.22,'triangle');}
     if(k===10){radBass(t,ch[0]+7,spb*3,0.12,'triangle');radKick(t,0.4);}
     if(k===0)radKick(t,0.55);
     if(k===4||k===12)radNoise(t,0.13,'bandpass',1900,0.8,0.14);
     if(k%2===0)radHat(t+swing,0.05);
     if(Math.random()<0.09)radNoise(t+Math.random()*spb,0.006,'highpass',5200,1,0.07);
     if(bar%8>=2)radPhrase(RAD_NIGHT[Math.floor(s/64)%2],k2,function(m,len){
       var e=radEnv(t+swing,0.085,0.02,len*spb*1.2);
       radOsc('sine',radHz(m),t+swing,t+swing+len*spb*1.3,e);
       radOsc('triangle',radHz(m-12),t+swing,t+swing+len*spb*1.3,e);
     });
   }},
  {fm:'101.5',ar:'موج إسكندرية',en:'Alex Waves',kind:'شعبي وأكورديون',kindEn:'Accordion',bpm:106,
   play:function(s,t,spb){
     var k=s%16, k2=s%32, bar=Math.floor(s/16), sec=Math.floor(s/32)%4;
     if(k===0||k===2||k===8)radDum(t,0.46);
     if(k===6||k===12)radTak(t,0.24);
     if(k===4||k===10||k===14||k===15)radTak(t,0.07);
     var root=(bar%4===2)?41:(bar%4===3?43:48);
     if(k===0)radBass(t,root,spb*3,0.24,'triangle');
     if(k===8)radBass(t,root+7,spb*3,0.18,'triangle');
     if(k===4||k===12){radAcc(t,root+12,spb*1.4,0.018);radAcc(t,root+16,spb*1.4,0.016);radAcc(t,root+19,spb*1.4,0.016);}
     radPhrase(RAD_MOUJ[sec===2?1:0],k2,function(m,len){radAcc(t,m,len*spb*0.92,0.062);});
   }}
];
var RAD_NEWS=[
  ['زحمة خفيفة على الكورنيش… كالعادة.','Light traffic on the Corniche, as usual.'],
  ['سواق تاكسي بيقسم إنه يعرف طريق مختصر.','A taxi driver swears he knows a shortcut.'],
  ['فوانيس رمضان مستخبية في أركان المدينة، واللي يلاقيها يكسب.','Lanterns are hidden around town, and finding them pays.'],
  ['مطعم الحارة: الكشري عندنا له جمهور.','El Hara restaurant: our koshary has fans.'],
  ['ورشة المعلم: نصلّح ونبوّي ومش بنسأل كتير.','The workshop: we fix, we paint, we don’t ask.']
];
function radName(s){return local(s.ar,s.en);}
/* the station card shown on a change, with a line of city news */
function radCard(){
  var s=STATIONS[XTRA.radio], c=$('radioCard')||xtEl('div','radioCard');
  var news=(typeof WANT!=='undefined'&&WANT.stars>=2)?
    ['عاجل: الشرطة بتدوّر على عربية هربانة في وسط البلد.','Breaking: police are chasing a car downtown.']:
    RAD_NEWS[Math.floor(Math.random()*RAD_NEWS.length)];
  c.textContent='';
  xtEl('b',null,null,c).textContent=s.fm+' · '+radName(s);
  xtEl('span',null,null,c).textContent=local(news[0],news[1]);
  c.className='show';
  clearTimeout(RAD.card);
  RAD.card=setTimeout(function(){c.className='';},4200);
}
function radWanted(){
  if(XTRA.radioOff||!started||document.hidden||marine||!(P.car||rally))return false;
  if(QP.on||STORY.on||INDOOR||PTRIDE)return false;
  if($('radioPanel'))return true;
  return !(!elOverlay.classList.contains('hide')&&elOvCard.querySelector('[data-pause]'));
}
function radTick(){
  if(!radWanted()){
    if(RAD.on){
      RAD.on=false;
      if(RAD.bus&&AC)RAD.bus.gain.setTargetAtTime(0,AC.currentTime,0.05);
      var c=$('radioCard');if(c)c.className='';
    }
    return;
  }
  ensureAudio();
  if(!AC||AC.state!=='running')return;
  if(!RAD.comp)radBus();
  var s=STATIONS[XTRA.radio];
  if(!RAD.on||RAD.cur!==XTRA.radio){
    radRetune();
    RAD.on=true;RAD.cur=XTRA.radio;RAD.next=AC.currentTime+0.08;
    RAD.step=Math.floor(Math.random()*4)*64;   /* join the broadcast somewhere in the middle */
    radCard();
  }
  var spb=60/s.bpm/4;
  if(RAD.next<AC.currentTime-0.05)RAD.next=AC.currentTime+0.05;
  while(RAD.next<AC.currentTime+0.28){
    s.play(RAD.step,RAD.next,spb);
    RAD.step++;RAD.next+=spb;
  }
}
setInterval(radTick,60);
function radSet(i){
  XTRA.radio=(i+STATIONS.length)%STATIONS.length;XTRA.radioOff=false;RAD.cur=-1;
  xtSave();ensureAudio();
}
/* the music button now opens the radio; YouTube Music stays one tap further in */
var _radOpenMusic=openMusic;
openMusic=function(){
  var h='<section id="radioPanel" data-pause><div class="ovh"><h2>'+local('الراديو','Radio')+
    '</h2><button class="x" onclick="GTA.close()">'+SVG.x+'</button></div><div class="radioGrid">';
  STATIONS.forEach(function(s,i){
    h+='<button class="radioBtn" data-st="'+i+'" aria-pressed="'+(!XTRA.radioOff&&XTRA.radio===i)+'"><b dir="ltr">'+
      s.fm+'</b><span>'+radName(s)+'</span><small>'+local(s.kind,s.kindEn)+'</small></button>';
  });
  h+='</div><div class="radioGrid two"><button class="big gray" id="radOff">'+local('اقفل الراديو','Radio off')+
    '</button><button class="big blue" id="radYT">'+local('يوتيوب ميوزك','YouTube Music')+'</button></div></section>';
  releaseControls();
  openOverlay(h);
  Array.prototype.forEach.call(elOvCard.querySelectorAll('[data-st]'),function(b){
    b.onclick=function(){radSet(+b.getAttribute('data-st'));closeOverlay();};
  });
  $('radOff').onclick=function(){XTRA.radioOff=true;xtSave();closeOverlay();};
  $('radYT').onclick=function(){XTRA.radioOff=true;xtSave();_radOpenMusic();};
};
var _radUpdMusicBtn=updMusicBtn;
updMusicBtn=function(){
  _radUpdMusicBtn();
  var tx=$('musicTxt');if(!tx)return;
  var l=XTRA.radioOff?local('الراديو','Radio'):STATIONS[XTRA.radio].fm+' FM';
  if(tx.textContent!==l)tx.textContent=l;
};

/* read-only view and a way to change station, for tests */
window.GTA.radSet=function(i){radSet(i);return {station:XTRA.radio,off:XTRA.radioOff};};
window.GTA.radNow=function(){return {station:XTRA.radio,off:XTRA.radioOff,on:RAD.on,cur:RAD.cur,notes:RAD.notes,
  ac:AC?AC.state:'none',inCar:!!P.car,panel:!!$('radioPanel'),card:(($('radioCard')||{}).className||'')};};
