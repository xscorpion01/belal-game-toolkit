/* ============================ audio chime ============================ */
var AC=null;
function ensureAudio(){
  try{
    if(!AC){var C=window.AudioContext||window.webkitAudioContext; if(C)AC=new C();}
    if(AC&&AC.state==='suspended')AC.resume();
  }catch(e){}
}
function chime(){
  try{
    ensureAudio(); if(!AC)return;
    var notes=[523.25,659.25,783.99,659.25,523.25];
    for(var i=0;i<notes.length;i++){
      var o=AC.createOscillator(), g=AC.createGain();
      o.type='sine'; o.frequency.value=notes[i];
      o.connect(g); g.connect(AC.destination);
      var t0=AC.currentTime+i*0.42;
      g.gain.setValueAtTime(0.0001,t0);
      g.gain.linearRampToValueAtTime(0.13,t0+0.08);
      g.gain.exponentialRampToValueAtTime(0.0001,t0+1.5);
      o.start(t0); o.stop(t0+1.6);
    }
  }catch(e){}
}

/* a short crunch for a car impact: filtered noise plus a low thud under it */
var lastCrashAt=0;
function crashSfx(s){
  try{
    var now=Date.now(); if(now-lastCrashAt<130)return; lastCrashAt=now;
    ensureAudio(); if(!AC)return;
    var k=Math.max(0.15,Math.min(1,s));
    var dur=0.14+0.20*k;
    var n=Math.floor(AC.sampleRate*dur);
    var buf=AC.createBuffer(1,n,AC.sampleRate), d=buf.getChannelData(0);
    for(var i=0;i<n;i++){var f=i/n; d[i]=(Math.random()*2-1)*Math.pow(1-f,2.4);}
    var src=AC.createBufferSource(); src.buffer=buf;
    var lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=700+1600*k;
    /* he said the crash is far too loud. a third of the old level, and only this clip. */
    var g=AC.createGain(); g.gain.value=0.023+0.050*k;
    src.connect(lp); lp.connect(g); g.connect(AC.destination); src.start();
    var o=AC.createOscillator(), og=AC.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(115,AC.currentTime);
    o.frequency.exponentialRampToValueAtTime(44,AC.currentTime+0.18);
    og.gain.setValueAtTime(0.017+0.047*k,AC.currentTime);
    og.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+0.26);
    o.connect(og); og.connect(AC.destination); o.start(); o.stop(AC.currentTime+0.28);
  }catch(e){}
}

