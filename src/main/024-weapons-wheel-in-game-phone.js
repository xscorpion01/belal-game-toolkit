/* ============================ weapons wheel + in-game phone ============================ */
STR.ar.wpn='الأسلحة';STR.en.wpn='Weapons';STR.ar.none='بدون سلاح';STR.en.none='No weapon';
STR.ar.pistol='مسدس';STR.en.pistol='Pistol';
STR.ar.rifle='رشاش';STR.en.rifle='Rifle';
STR.ar.shotgun='خرطوش';STR.en.shotgun='Shotgun';
STR.ar.grenade='قنبلة';STR.en.grenade='Grenade';
STR.ar.rpg='قاذف صواريخ';STR.en.rpg='Rocket launcher';
STR.ar.phone='الموبايل';STR.en.phone='Phone';
STR.ar.reels='ريلز';STR.en.reels='Reels';STR.ar.feed='المنشورات';STR.en.feed='Feed';
STR.ar.photos='صور';STR.en.photos='Photos';STR.ar.contacts='جهات الاتصال';STR.en.contacts='Contacts';
STR.ar.ytm='يوتيوب موسيقى';STR.en.ytm='YouTube Music';
STR.ar.yt='يوتيوب';STR.en.yt='YouTube';STR.ar.cam='كاميرا';STR.en.cam='Camera';STR.ar.gg='جوجل';STR.en.gg='Google';
STR.ar.gp='جوجل بلاي';STR.en.gp='Google Play';
STR.ar.ig='إنستجرام';STR.en.ig='Instagram';STR.ar.tt='تيك توك';STR.en.tt='TikTok';
STR.ar.wa='واتساب';STR.en.wa='WhatsApp';STR.ar.fb='فيسبوك';STR.en.fb='Facebook';
STR.ar.noapp='التطبيق مش متسطب، فتحنا الموقع';STR.en.noapp='App not installed - opened the site';
STR.ar.home='الرئيسية';STR.en.home='Home';STR.ar.back2='رجوع';STR.en.back2='Back';
STR.ar.call='اتصال';STR.en.call='Call';STR.ar.calling='جاري الاتصال…';STR.en.calling='Calling…';
STR.ar.hangup='إنهاء';STR.en.hangup='End';STR.ar.ended='انتهت المكالمة';STR.en.ended='Call ended';

var WPN=[
 {k:'none',col:'#8b97ad',ic:'<path d="M4 4 20 20M20 4 4 20" stroke="currentColor" stroke-width="2.6" fill="none"/>'},
 {k:'pistol',col:'#cbd5e1',ic:'<rect x="2.2" y="7.4" width="16.4" height="3.6" rx="0.6"/><rect x="16.4" y="8.6" width="5.2" height="1.8"/><rect x="5.6" y="10.4" width="4.2" height="8.4" rx="0.8" transform="rotate(-9 7.7 14.6)"/><rect x="9.4" y="11.2" width="2.2" height="1.6"/>'},
 {k:'rifle',col:'#a3b3c9',ic:'<rect x="0.6" y="9.2" width="15.4" height="3.0" rx="0.5"/><rect x="14.4" y="9.8" width="8.8" height="1.8"/><rect x="5.2" y="12.0" width="3.0" height="6.6" rx="0.6" transform="rotate(6 6.7 15.3)"/><rect x="9.6" y="7.0" width="6.4" height="2.2" rx="0.6"/><rect x="0.2" y="9.9" width="3.4" height="2.0"/>'},
 {k:'shotgun',col:'#b4a08a',ic:'<rect x="1.0" y="9.6" width="17.2" height="2.6" rx="0.5"/><rect x="17.4" y="10.1" width="5.6" height="1.6"/><rect x="7.0" y="11.8" width="3.4" height="2.2" rx="0.5"/><rect x="0.2" y="9.9" width="4.4" height="2.4"/><rect x="4.0" y="12.4" width="2.6" height="5.4" rx="0.6" transform="rotate(-12 5.3 15.1)"/>'},
 {k:'grenade',col:'#7c9a63',ic:'<rect x="10.2" y="5.4" width="4.4" height="3.0" rx="0.6"/><rect x="14.2" y="3.4" width="4.2" height="1.6" rx="0.5"/><circle cx="12" cy="14.6" r="5.6"/><path d="M6.6 12.2h10.8v1.3H6.6zM6.6 15.8h10.8v1.3H6.6z" fill="#243019"/>'},
 {k:'rpg',col:'#8d9a6b',ic:'<rect x="0.4" y="9.0" width="17.6" height="4.2" rx="1.0"/><path d="M18.4 8.0 24 11.1l-5.6 3.1V8.0Z"/><rect x="8.6" y="7.0" width="2.4" height="2.4"/><rect x="6.4" y="12.6" width="3.0" height="6.0" rx="0.8" transform="rotate(-8 7.9 15.6)"/>'}
];
function wpnName(k){return t(k==='none'?'none':k);}
var EQUIPPED=0, PHONE={open:false,screen:'home',reel:0};
function openWpn(){
  var w=$('wpnWrap'); if(!w)return;
  var h='';
  for(var i=0;i<WPN.length;i++){
    var d=WPN[i];
    h+='<button class="wpw'+(i===EQUIPPED?' on':'')+'" data-i="'+i+'">'+
       '<svg viewBox="0 0 24 24" fill="currentColor" style="color:'+d.col+'">'+d.ic+'</svg>'+
       '<span>'+wpnName(d.k)+'</span></button>';
  }
  w.innerHTML=h;
  $('wpn').classList.remove('hide');
  var bs=w.querySelectorAll('.wpw');
  /* the tap on a weapon bubbled up to the phone's own handler, which opened the weapon menu
     again the instant equipWeapon closed it. the menu then sat over the whole screen, so every
     tap on the attack button landed on the menu: that is "I take out the weapon and it does not
     shoot". stop the bubble, and re-close once more in case anything else re-opens it. */
  for(var j=0;j<bs.length;j++)bs[j].onclick=function(ev){
    if(ev&&ev.stopPropagation)ev.stopPropagation();
    if(ev&&ev.preventDefault)ev.preventDefault();
    equipWeapon(+this.getAttribute('data-i'));
    setTimeout(function(){var e=$('wpn');if(e)e.classList.add('hide');},0);
  };
}
function closeWpn(){var e=$('wpn');if(e)e.classList.add('hide');}
/* the weapon chip says what is in his hands on foot, "no weapon" included. it used to appear
   only after a weapon was equipped, so a player who never opened the wheel had no weapon state
   anywhere on the screen. it is hidden at the wheel of a car and in a passenger ride, where the
   weapon row is gone too and nothing can be fired. */
var __wpnKey='';
function updWpnChip(){
  var c=$('wpnChip'); if(!c)return;
  var hid=!!((typeof P!=='undefined'&&P.car)||(typeof PTRIDE!=='undefined'&&PTRIDE));
  var lg=(typeof LANG!=='undefined'?LANG:(typeof G!=='undefined'&&G&&G.lang)||'');
  var k=(hid?'1':'0')+'|'+EQUIPPED+'|'+lg;
  if(k===__wpnKey)return;
  __wpnKey=k;
  if(hid){c.classList.add('hide');return;}
  c.classList.remove('hide');
  c.textContent=EQUIPPED?wpnName(WPN[EQUIPPED].k):t('none');
}
function equipWeapon(i){
  EQUIPPED=i|0;
  __wpnKey='';
  updWpnChip();
  closeWpn();
  toast(wpnName(WPN[EQUIPPED].k));
}

/* ---------------- first-person weapon viewmodel ----------------
   Only drawn in the aim state, in camera space: the body sits low and centre with the sight
   visible, the way the reference frame has it, and it is drawn after the world so nothing in
   front of the player can paint over it. */
function drawViewModel(){
  var c=document.getElementById('vmLayer');
  if(!c)return;
  var w=innerWidth||document.documentElement.clientWidth;
  var h=innerHeight||document.documentElement.clientHeight;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var bw=Math.round(w*dpr), bh=Math.round(h*dpr);
  if(c.width!==bw||c.height!==bh){c.width=bw;c.height=bh;}
  var g=c.getContext('2d');
  if(!g)return;
  g.setTransform(1,0,0,1,0,0);
  g.clearRect(0,0,bw,bh);
  if(!(EQUIPPED&&AIM&&!P.car&&!PTRIDE&&!INDOOR))return;
  var S=Math.min(w,h);
  g.setTransform(S*dpr,0,0,S*dpr,(w*0.5)*dpr,(h*0.5)*dpr);
  g.lineJoin='round';
  var BODY='#3d4757', TOP='#5b6880', EDGE='rgba(176,194,222,.9)', DARK='#0b0f16', RIM='#7d90b0';
  var K=0.56;
  function poly(pts,fill,edge){
    g.beginPath();
    g.moveTo(pts[0][0]*K,pts[0][1]*K);
    for(var n=1;n<pts.length;n++)g.lineTo(pts[n][0]*K,pts[n][1]*K);
    g.closePath();
    g.lineWidth=0.008;g.strokeStyle='#04060a';g.stroke();
    g.fillStyle=fill;g.fill();
    if(edge!==false){g.lineWidth=0.003;g.strokeStyle=EDGE;g.stroke();}
  }
  /* stock, low right, running off the bottom edge */
  poly([[0.601,0.590],[0.675,0.502],[1.140,0.856],[1.066,0.944]],BODY);
  poly([[0.601,0.590],[0.675,0.502],[0.760,0.560],[0.686,0.648]],TOP);
  /* receiver */
  poly([[0.208,0.280],[0.308,0.162],[0.704,0.500],[0.604,0.618]],BODY);
  poly([[0.208,0.280],[0.308,0.162],[0.420,0.257],[0.320,0.375]],TOP);
  /* magazine, hanging down under the receiver */
  poly([[0.395,0.352],[0.508,0.398],[0.556,0.780],[0.452,0.740]],BODY);
  poly([[0.395,0.352],[0.508,0.398],[0.516,0.470],[0.403,0.424]],TOP);
  /* pistol grip, down and back */
  poly([[0.590,0.510],[0.682,0.556],[0.742,0.812],[0.646,0.766]],BODY);
  /* lower receiver mass, joins the magazine to the grip */
  poly([[0.330,0.340],[0.560,0.430],[0.640,0.620],[0.410,0.520]],BODY);
  /* handguard */
  poly([[0.048,0.097],[0.104,0.033],[0.302,0.202],[0.246,0.266]],BODY);
  poly([[0.048,0.097],[0.104,0.033],[0.180,0.098],[0.124,0.162]],TOP);
  /* barrel out to the muzzle, just under the sight */
  poly([[-0.028,0.080],[0.004,0.044],[0.233,0.240],[0.201,0.276]],BODY);
  /* sight base joining the ring to the receiver */
  poly([[-0.034,0.068],[0.030,0.068],[0.132,0.180],[0.070,0.180]],BODY);
  /* top rail */
  poly([[0.010,0.058],[0.052,0.030],[0.300,0.232],[0.262,0.262]],TOP);
  /* the sight ring, centred exactly on the reticle */
  var R=0.082, T=0.026;
  g.beginPath();
  g.arc(0,0,R,0,6.2832);
  g.arc(0,0,R-T,0,6.2832,true);
  g.fillStyle=DARK;g.fill();
  g.lineWidth=0.005;g.strokeStyle=RIM;g.stroke();
  g.beginPath();g.arc(0,0,R-T*0.5,0,6.2832);g.lineWidth=0.004;g.strokeStyle='rgba(84,101,127,.75)';g.stroke();
  /* the red dot, dead centre inside the ring */
  g.beginPath();g.arc(0,0,0.012,0,6.2832);g.fillStyle='#ff3b30';g.fill();
  g.beginPath();g.arc(0,0,0.026,0,6.2832);g.fillStyle='rgba(255,59,48,.16)';g.fill();
}

/* ---------------- the gun in his hand ---------------- */
function drawHeld(){
  if(!EQUIPPED||P.car||PTRIDE)return;
  var k=WPN[EQUIPPED].k;
  var cy=Math.cos(P.ry), sy=Math.sin(P.ry);
  /* one frame for the whole body: every part is an offset in the character's own
     forward / right / up, taken from the same y the character is drawn at. */
  var BY=P.y;
  function HB(fwd,side,up,w,h,len,r,gg,b,sp){
    DYN.box(P.x+sy*fwd+cy*side, BY+up, P.z+cy*fwd-sy*side, w,h,len, P.ry, r,gg,b, sp||0.10);
  }
  /* no duplicate arms here: the body's own arms are posed onto the grip in heroBody, so the
     weapon hangs off the right hand at the point that pose actually puts the hand at. */
  var hx=P.x+sy*0.58+cy*0.21, hz=P.z+cy*0.58-sy*0.21, hy=BY+1.26;
  HB(0.58,0.21,1.26, 0.13,0.13,0.13, 0.72,0.55,0.42,0.12);
  var D=[0.13,0.14,0.16], W=[0.34,0.22,0.12], O=[0.30,0.33,0.22], ST=[0.40,0.43,0.48];
  var YO=(k==='rifle')?0.30:0.0;
  var cy2=Math.cos(P.ry+YO), sy2=Math.sin(P.ry+YO);
  function gb(fwd,up,side,w,h,len,r,gg,b){
    DYN.box(hx+sy2*fwd+cy2*side, hy+up, hz+cy2*fwd-sy2*side, w,h,len, P.ry+YO, r,gg,b, 0.45);
  }
  if(k==='pistol'){
    gb(0.10,0.06,0,0.085,0.10,0.34,D[0],D[1],D[2]);
    gb(0.02,-0.09,0,0.08,0.19,0.10,D[0],D[1],D[2]);
    gb(0.10,-0.02,0,0.06,0.05,0.10,ST[0],ST[1],ST[2]);
  }else if(k==='rifle'){
    gb(0.34,0.05,0,0.145,0.175,1.05,D[0],D[1],D[2]);   /* receiver and handguard */
    gb(0.02,-0.02,0,0.135,0.185,0.32,W[0],W[1],W[2]);  /* stock at the shoulder */
    gb(0.16,-0.20,0,0.105,0.30,0.15,D[0],D[1],D[2]);   /* magazine */
    gb(0.20,0.19,0,0.085,0.10,0.30,D[0],D[1],D[2]);    /* sight */
    gb(-0.20,0.00,0,0.12,0.16,0.30,W[0],W[1],W[2]);    /* butt */
    gb(0.95,0.07,0,0.075,0.085,0.55,D[0],D[1],D[2]);   /* barrel, well forward of the hands */
    gb(0.30,-0.16,0,0.10,0.13,0.12,D[0],D[1],D[2]);    /* grip */
  }else if(k==='shotgun'){
    gb(0.34,0.04,0,0.075,0.09,1.02,D[0],D[1],D[2]);
    gb(0.24,-0.08,0,0.07,0.08,0.34,W[0],W[1],W[2]);
    gb(0.20,-0.02,0,0.09,0.10,0.26,W[0],W[1],W[2]);
    gb(-0.14,-0.01,0,0.09,0.13,0.34,W[0],W[1],W[2]);
  }else if(k==='grenade'){
    gb(0.08,0.02,0,0.13,0.16,0.13,O[0],O[1],O[2]);
    gb(0.08,0.12,0,0.05,0.06,0.05,ST[0],ST[1],ST[2]);
  }else if(k==='rpg'){
    gb(0.34,0.06,0,0.15,0.15,1.15,O[0],O[1],O[2]);
    gb(0.90,0.06,0,0.19,0.19,0.20,O[0]*1.2,O[1]*1.2,O[2]*1.2);
    gb(0.16,-0.12,0,0.06,0.18,0.10,D[0],D[1],D[2]);
    gb(0.44,0.17,0,0.04,0.09,0.12,D[0],D[1],D[2]);
    gb(-0.18,0.06,0,0.13,0.13,0.22,D[0],D[1],D[2]);
  }
}
/* ---------------- phone ---------------- */
var PH_APPS=[
 {k:'driver',bg:'#b45309',ic:'<path d="M4 15.5h16l-1.6-4.2A2 2 0 0 0 16.6 10H7.4a2 2 0 0 0-1.8 1.3L4 15.5Zm1.7 2.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Zm12.6 0a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z"/>'},
 {k:'reels',bg:'#1f2a44',ic:'<path d="M9 7.2 17.4 12 9 16.8V7.2Z"/>'},
 {k:'feed',bg:'#1d4ed8',ic:'<path d="M13.4 4h2.9v16h-2.9v-6.1H9.5V20H6.6V4h2.9v6.7h3.9V4Z"/>'},
 {k:'photos',bg:'#be185d',ic:'<circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" stroke-width="2.3"/>'},
 {k:'contacts',bg:'#047857',ic:'<circle cx="12" cy="9.3" r="3.5"/><path d="M5.4 19.6c0-3.3 3-5.3 6.6-5.3s6.6 2 6.6 5.3H5.4Z"/>'},
 /* the four real apps. the icons are drawn here, not the real logos. tapping one opens the
    installed app; if it is not installed it opens that app's own website in the browser. */
 {k:'ytm',bg:'#c8102e',ic:'<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M10.2 8.6 16 12l-5.8 3.4V8.6Z"/>'},
 {k:'cam',bg:'#334155',ic:'<rect x="2.6" y="6.8" width="18.8" height="12.6" rx="3" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="13.1" r="3.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="8.6" y="4.6" width="6.8" height="2.6" rx="1.1"/>'},
 {k:'yt',bg:'#ff0033',ic:'<rect x="3" y="6.6" width="18" height="10.8" rx="3.4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M10.4 9.4 15.4 12l-5 2.6V9.4Z"/>'},
 {k:'gg',bg:'#ffffff',ic:'<path d="M12 10.6v2.9h4c-.2 1.1-1.3 3.2-4 3.2a4.7 4.7 0 1 1 0-9.4c1.6 0 2.7.7 3.3 1.3l2.2-2.1A8 8 0 1 0 12 20c4.6 0 7.7-3.2 7.7-7.8 0-.6-.1-1.1-.2-1.6H12Z" fill="#4285f4"/>'},
 {k:'gp',bg:'#0f9d58',ic:'<path d="M4.2 3.2 15 12 4.2 20.8c-.3-.2-.5-.6-.5-1V4.2c0-.4.2-.8.5-1Z"/><path d="M4.2 3.2 15 12l2.6-2.2L6.4 3.1c-.8-.5-1.6-.4-2.2.1Z" opacity=".85"/><path d="M4.2 20.8 15 12l2.6 2.2-11.2 6.7c-.8.5-1.6.4-2.2-.1Z" opacity=".7"/><path d="M17.6 9.8 20.4 12l-2.8 2.2L15 12l2.6-2.2Z"/>'},
 {k:'ig',bg:'#b23a8f',ic:'<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.9" r="1.4"/>'},
 {k:'tt',bg:'#111827',ic:'<path d="M14.2 3.2v9.6a4.3 4.3 0 1 1-3.3-4.2v2.7a1.8 1.8 0 1 0 1.3 1.7V3.2h2Z"/><path d="M15.8 3.2c.4 2.2 2.1 3.7 4.4 3.9v2.6c-1.9-.1-3.4-.8-4.4-1.7V3.2Z"/>'},
 {k:'wa',bg:'#1f9d55',ic:'<path d="M12 3.6a8.4 8.4 0 0 0-7.1 12.9L3.8 20.4l4-1.1A8.4 8.4 0 1 0 12 3.6Z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.8 9.4c.4 2.6 2.4 4.6 5 5l1.1-1.4 1.9.9-.4 1.7c-2.8.6-7-2.8-8-6.6l1.7-.6.9 1.9-2.2-.9Z"/>'},
 {k:'fb',bg:'#1d4ed8',ic:'<circle cx="9" cy="9.2" r="2.9"/><path d="M3.6 19c0-3 2.4-4.8 5.4-4.8S14.4 16 14.4 19H3.6Z"/><circle cx="17.2" cy="10.6" r="2.2"/><path d="M14 18.4c0-2.4 1.4-3.9 3.2-3.9 1.9 0 3.4 1.5 3.4 3.9H14Z"/>'},
 /* سوبر: the ride app. its own name, its own icon, no brand anywhere. */
 {k:'super',bg:'#0ea5e9',ic:'<path d="M4 14h16l-1.8-4.2A2 2 0 0 0 16.4 8.6H7.6a2 2 0 0 0-1.8 1.2L4 14Zm1.6 2.4a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Zm12.8 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z"/>'},
];
/* one constant per app, in one place, next to the YouTube Music bridge. the package list is
   tried in order: TikTok ships under two different package names depending on the region. */
var REALAPPS={
  ytm:{music:true,pkgs:['com.google.android.apps.youtube.music'],site:'https://music.youtube.com'},
  yt:{pkgs:['com.google.android.youtube'],site:'https://www.youtube.com'},
  /* the camera has no site to fall back to and no single package: it is the capture intent,
     MediaStore.ACTION_IMAGE_CAPTURE, so whichever camera app the phone has is the one that
     opens. the packages below are only a second try if the intent bridge is missing. */
  cam:{camera:true,pkgs:['com.google.android.GoogleCamera','com.android.camera'],site:null},
  gg:{pkgs:['com.google.android.googlequicksearchbox'],site:'https://www.google.com'},
  gp:{pkgs:['com.android.vending'],site:'https://play.google.com'},
  ig:{pkgs:['com.instagram.android'],site:'https://www.instagram.com'},
  tt:{pkgs:['com.zhiliaoapp.musically','com.ss.android.ugc.trill'],site:'https://www.tiktok.com'},
  wa:{pkgs:['com.whatsapp'],site:'https://web.whatsapp.com'},
  fb:{pkgs:['com.facebook.katana'],site:'https://www.facebook.com'}
};
function appOpen(k){
  var a=REALAPPS[k]; if(!a)return false;
  /* YouTube Music keeps its own bridge from versionCode 52, so it is tried first */
  if(a.music){
    try{
      if(window.Android&&typeof window.Android.openYtMusic==='function'){window.Android.openYtMusic();return true;}
    }catch(e0){}
  }
  /* the camera: one bridge method for the capture intent, tried before any package, because the
     camera app is different on every phone */
  if(a.camera){
    try{
      if(window.Android&&typeof window.Android.openCamera==='function'){
        var rc=window.Android.openCamera();
        if(rc===true||rc==='true')return true;
      }
    }catch(e3){}
  }
  for(var i=0;i<a.pkgs.length;i++){
    try{
      if(window.Android&&typeof window.Android.openApp==='function'){
        var r=window.Android.openApp(a.pkgs[i]);
        if(r===true||r==='true')return true;
      }
    }catch(e){}
  }
  /* not installed, or no bridge in this build: open the app's own site the way the browser
     button does, which the wrapper hands to Chrome in its own task so the game keeps running.
     the camera has no site, so it says so instead of doing nothing. */
  if(!a.site){
    try{if(typeof toast==='function')toast(t('noapp'));}catch(e4){}
    return false;
  }
  try{location.href=a.site;return true;}catch(e2){return false;}
}
var REELS=[
 {n:'مقلب في الشارع',l:'12.4 ألف',c:'#7c3aed',ic:'<path d="M12 3 3 8v8l9 5 9-5V8l-9-5Zm0 3.2 6 3.4-6 3.4-6-3.4 6-3.4Z"/>'},
 {n:'أحلى شاورما في المدينة',l:'8.9 ألف',c:'#ea580c',ic:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4" fill="#0b1120"/>'},
 {n:'دريفت بالعربية',l:'21.7 ألف',c:'#0ea5e9',ic:'<path d="M3 14h18l-2.4-5H5.4L3 14Zm2 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm14 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/>'},
 {n:'قطة بتلعب كورة',l:'31.2 ألف',c:'#16a34a',ic:'<circle cx="12" cy="13" r="6"/><path d="M6 6l3 3M18 6l-3 3" stroke="currentColor" stroke-width="2" fill="none"/>'}
];
var PH_FEED=[
 {n:'سوق المدينة',t:'خصم ٢٠٪ على الخضار النهاردة في السوق الكبير',c:'#1d4ed8'},
 {n:'أخبار المدينة',t:'افتتاح هايبر ماركت جديد على الطريق الرئيسي',c:'#0f766e'},
 {n:'أصدقاء',t:'مين جاي معايا الجامع المغرب؟',c:'#7c3aed'}
];
var PH_CONTACTS=[
 {n:'أحمد',p:'0100 123 4567'},{n:'محمود',p:'0111 987 6543'},
 {n:'سارة',p:'0122 555 0144'},{n:'التاكسي',p:'0191 200 3000'}
];
function phSetClock(){
  var hh=Math.floor(TOD)%24, mm=Math.floor((TOD-Math.floor(TOD))*60);
  var s=(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm;
  var e=$('phClock'); if(e)e.textContent=s;
}
function openPhone(){PHONE.open=true;$('phone').classList.remove('hide');phHome();phSetClock();}
function closePhone(){PHONE.open=false;$('phone').classList.add('hide');}
function phHome(){
  PHONE.screen='home';
  var s=$('phScreen'); if(!s)return;
  var h=lastPending()?'<button id="phLast" class="big">'+local('آخر مشوار','Last ride')+'</button>':'';
  h+='<div class="phgrid">';
  for(var i=0;i<PH_APPS.length;i++){
    var a=PH_APPS[i];
    h+='<button class="phapp" data-k="'+a.k+'"><span class="ic" style="background:'+a.bg+';color:#fff">'+
       '<svg viewBox="0 0 24 24" fill="currentColor">'+a.ic+'</svg></span><span class="lb">'+t(a.k)+'</span></button>';
  }
  h+='</div>';
  s.innerHTML=h;
  if($('phLast'))$('phLast').onclick=function(){closePhone();lastPrompt();};
  var bs=s.querySelectorAll('.phapp');
  for(var j=0;j<bs.length;j++)bs[j].onclick=function(){phApp(this.getAttribute('data-k'));};
}
function phApp(k){
  if(k==='super'){ superOpen(); return; }
  if(k==='driver'){ closePhone(); if(typeof drvToggle==='function')drvToggle(); return; }
  if(REALAPPS[k]){ appOpen(k); return; }
  PHONE.screen=k;
  var s=$('phScreen'); if(!s)return;
  var h='';
  if(k==='reels'){
    var r=REELS[PHONE.reel];
    h='<div class="reel" id="reelBox" style="background:linear-gradient(160deg,'+r.c+',#0b1120)">'+
      '<svg viewBox="0 0 24 24" fill="currentColor" style="width:86px;height:86px;color:#fff;opacity:.92">'+r.ic+'</svg>'+
      '<div style="font-size:17px">'+r.n+'</div>'+
      '<div style="font-size:12px;opacity:.8">♥ '+r.l+' · '+(PHONE.reel+1)+'/'+REELS.length+'</div>'+
      '<div style="font-size:11px;opacity:.6">اسحب يمين أو شمال</div></div>';
  }else if(k==='feed'){
    for(var i=0;i<PH_FEED.length;i++){
      var f=PH_FEED[i];
      h+='<div class="phrow"><span class="av" style="background:'+f.c+'">'+f.n.charAt(0)+'</span>'+
         '<div><div style="font-weight:900">'+f.n+'</div><div style="font-size:11px;opacity:.8">'+f.t+'</div></div></div>';
    }
  }else if(k==='photos'){
    h='<div class="phgrid" style="grid-template-columns:repeat(3,1fr)">';
    var cols=['#7c3aed','#0ea5e9','#ea580c','#16a34a','#ec4899','#f59e0b'];
    for(var p=0;p<9;p++)h+='<div style="height:92px;border-radius:12px;background:'+cols[p%cols.length]+';opacity:.85"></div>';
    h+='</div>';
  }else if(k==='contacts'){
    for(var c=0;c<PH_CONTACTS.length;c++){
      var ct=PH_CONTACTS[c];
      h+='<div class="phrow"><span class="av">'+ct.n.charAt(0)+'</span><div style="flex:1"><div style="font-weight:900">'+ct.n+
         '</div><div style="font-size:11px;opacity:.75;direction:ltr">'+ct.p+'</div></div>'+
         '<button class="phbtn callbtn" data-n="'+ct.n+'">'+t('call')+'</button></div>';
    }
  }
  s.innerHTML=h;
  if(k==='reels'){
    var box=$('reelBox'), sx=0, moved=false;
    box.addEventListener('pointerdown',function(e){sx=e.clientX;moved=false;});
    box.addEventListener('pointerup',function(e){
      var dx=e.clientX-sx;
      if(Math.abs(dx)>36){
        PHONE.reel=(PHONE.reel+(dx<0?1:-1)+REELS.length)%REELS.length;
        phApp('reels');
      }
    });
  }
  var cb=s.querySelectorAll('.callbtn');
  for(var q=0;q<cb.length;q++)cb[q].onclick=function(){
    var nm=this.getAttribute('data-n');
    s.innerHTML='<div class="reel" style="background:linear-gradient(160deg,#0f766e,#0b1120)">'+
      '<svg viewBox="0 0 24 24" fill="#fff" style="width:52px;height:52px"><path d="M6.6 3.4c.6 0 1.2.4 1.5 1l1.4 3c.3.6.2 1.3-.3 1.8l-1.2 1.2a12.6 12.6 0 0 0 5.6 5.6l1.2-1.2c.5-.5 1.2-.6 1.8-.3l3 1.4c.6.3 1 .9 1 1.5v3c0 .9-.7 1.6-1.6 1.6C10.6 21 3 13.4 3 4.9c0-.9.7-1.5 1.6-1.5h2Z"/></svg><div style="font-size:18px">'+nm+'</div>'+
      '<div id="callState" style="font-size:13px;opacity:.85">'+t('calling')+'</div>'+
      '<button class="phbtn" id="hangUp">'+t('hangup')+'</button></div>';
    var st=setTimeout(function(){var e=$('callState');if(e)e.textContent=t('ended');},2200);
    $('hangUp').onclick=function(){clearTimeout(st);phApp('contacts');};
  };
}
/* ============================ سوبر: the ride app in the phone ============================
   A ride-hailing app that is entirely the game's own: no real brand, no logo that belongs to
   anyone, its own name and its own icon. It rides on what already exists - the phone shell, the
   street grid and buildRoute(), the cars, the money, and the ride driver in updateTransport()
   that the tuk-tuk and the minibus already use. */
STR.ar.super='سوبر';STR.en.super='Super';
STR.ar.superWhere='رايح فين؟';STR.en.superWhere='Where to?';
STR.ar.superFare='المشوار';STR.en.superFare='Fare';
STR.ar.superDrivers='اختار السواق';STR.en.superDrivers='Pick a driver';
STR.ar.superBook='اطلب العربية';STR.en.superBook='Book';
STR.ar.superComing='العربية جاية عليك';STR.en.superComing='Your car is on the way';
STR.ar.superHere='العربية وصلت، اركب';STR.en.superHere='Your car is here';
STR.ar.superArrived='وصلت، شكراً';STR.en.superArrived='You have arrived';
STR.ar.superEta='بتوصل في';STR.en.superEta='arrives in';
STR.ar.superMin='دقيقة';STR.en.superMin='min';
STR.ar.superSec='ث';STR.en.superSec='s';
STR.ar.superBack='رجوع';STR.en.superBack='Back';
STR.ar.superStuck='مش قادر يكمل، نزّلني هنا';STR.en.superStuck='Could not go on, dropped you here';
STR.ar.superNoSpot='مفيش مكان للعربية جنبك';STR.en.superNoSpot='No room for a car beside you';
STR.ar.superCar='عربية';STR.en.superCar='Car';
STR.ar.story='المشهد الأول';STR.en.story='First scene';
STR.ar.storyBusy='في مشهد شغال دلوقتي';STR.en.storyBusy='A scene is playing';
var SUPER=null;              /* the live ride: {car,dest,phase,fare,driver} */
/* Belal's own call: the first ride teaches him the app, and the scene arrives by itself after the
   second one, the way a new request would. counted here, fired once, never again in a session. */
var SUPER_RIDES=0, STORY_FIRED=false;
var PH_SUPER={step:'pick',dest:null,drv:0};
/* the drivers he can pick. made-up names, made-up cars: nothing here belongs to anybody. */
var SUPER_DRIVERS=[
 {n:'سيد',car:'sedan',c:'#c9d3e0',r:4.9,t:2},
 {n:'منى',car:'sedan',c:'#2b3a55',r:4.8,t:4},
 {n:'كريم',car:'suv',c:'#8a939e',r:4.7,t:6}
];
function superDests(){
  var out=ptDests().slice();
  for(var i=0;i<jobs.length&&out.length<9;i++){
    var j=jobs[i];
    if(!j||j.x===undefined)continue;
    out.push({name:t(j.key),x:j.x,z:j.z});
  }
  return out;
}
function superFare(d){ return 8+Math.round(d*0.11); }
function superOpen(){
  PHONE.screen='super';
  PH_SUPER.step='pick';PH_SUPER.dest=null;PH_SUPER.drv=0;
  superRender();
}
function superRender(){
  var s=$('phScreen'); if(!s)return;
  var h='';
  if(PH_SUPER.step==='pick'){
    h+='<div style="padding:10px 14px 4px;font-size:13px;font-weight:900;color:#dfe8ff">'+t('superWhere')+'</div>';
    h+='<canvas id="superMap" style="display:block;width:100%;height:186px;margin:0 0 6px"></canvas>';
    h+='<div id="superHint" style="padding:0 14px 10px;font-size:11px;opacity:.72;color:#cfd9ef">'+t('pointOnMap')+'</div>';
    var ds=superDests();
    h+='<div style="padding:0 0 14px">';
    for(var i=0;i<ds.length;i++){
      var d=Math.round(Math.hypot(ds[i].x-P.x,ds[i].z-P.z));
      h+='<div class="phrow superdest" data-i="'+i+'"><span class="av" style="background:#0ea5e9">'+ds[i].name.charAt(0)+'</span>'+
         '<div style="flex:1"><div style="font-weight:900">'+ds[i].name+'</div>'+
         '<div style="font-size:11px;opacity:.75">'+d+' '+t('m')+' · $'+superFare(d)+'</div></div></div>';
    }
    h+='</div>';
  }else if(PH_SUPER.step==='driver'){
    var d2=Math.round(Math.hypot(PH_SUPER.dest.x-P.x,PH_SUPER.dest.z-P.z));
    var fare=superFare(d2);
    h+='<div style="padding:12px 14px 6px;font-size:13px;font-weight:900;color:#dfe8ff">'+PH_SUPER.dest.name+'</div>';
    h+='<div style="padding:0 14px 10px;font-size:12px;color:#9fb0cf">'+t('superFare')+': $'+fare+' · '+d2+' '+t('m')+'</div>';
    h+='<div style="padding:0 14px 6px;font-size:12px;font-weight:900;color:#dfe8ff">'+t('superDrivers')+'</div>';
    for(var k=0;k<SUPER_DRIVERS.length;k++){
      var dr=SUPER_DRIVERS[k], on=(k===PH_SUPER.drv);
      h+='<div class="phrow superdrv" data-i="'+k+'" style="'+(on?'background:rgba(14,165,233,.18)':'')+'">'+
         '<span class="av" style="background:'+dr.c+';color:#0b1120">'+dr.n.charAt(0)+'</span>'+
         '<div style="flex:1"><div style="font-weight:900">'+dr.n+' · ★ '+dr.r+'</div>'+
         '<div style="font-size:11px;opacity:.75">'+t('superCar')+' · '+t('superEta')+' '+dr.t+' '+t('superMin')+'</div></div>'+
         (on?'<span style="color:#38bdf8;font-weight:900">✓</span>':'')+'</div>';
    }
    h+='<div style="padding:12px 14px 16px"><button class="phbtn superbook" style="width:100%;padding:12px;background:#0ea5e9;font-size:14px">'+t('superBook')+' · $'+fare+'</button></div>';
    h+='<div style="padding:0 14px 16px"><button class="phbtn superback" style="width:100%;padding:10px">'+t('superBack')+'</button></div>';
  }else{
    var eta=(SUPER&&SUPER.phase==='eta');
    var st=eta?t('superComing'):t('superHere');
    h+='<div class="reel" style="background:linear-gradient(160deg,#0e7490,#0b1120)">'+
       '<svg viewBox="0 0 24 24" fill="#fff" style="width:64px;height:64px"><path d="M4 14h16l-1.8-4.2A2 2 0 0 0 16.4 8.6H7.6a2 2 0 0 0-1.8 1.2L4 14Zm1.6 2.4a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Zm12.8 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z"/></svg>'+
       '<div id="superState" style="font-size:16px">'+st+'</div>'+
       (eta?'<div id="superEta" style="font-size:20px;font-weight:900;color:#38bdf8">'+t('superEta')+' '+Math.max(0,Math.ceil(SUPER.eta))+' '+t('superSec')+'</div>':'')+
       '<div style="font-size:12px;opacity:.8">'+(SUPER?SUPER.dest.name:'')+'</div></div>';
  }
  s.innerHTML=h;
  if(PH_SUPER.step==='pick'){
    var cv=$('superMap'); if(cv)superDrawMap(cv);
    var dd=s.querySelectorAll('.superdest');
    for(var q=0;q<dd.length;q++)dd[q].onclick=function(){
      PH_SUPER.dest=superDests()[+this.getAttribute('data-i')];
      PH_SUPER.step='driver';PH_SUPER.drv=0;superRender();
    };
  }else if(PH_SUPER.step==='driver'){
    var dr2=s.querySelectorAll('.superdrv');
    for(var r2=0;r2<dr2.length;r2++)dr2[r2].onclick=function(){
      PH_SUPER.drv=+this.getAttribute('data-i');superRender();
    };
    var bk=s.querySelector('.superbook');
    if(bk)bk.onclick=function(){superBook();};
    var bb=s.querySelector('.superback');
    if(bb)bb.onclick=function(){PH_SUPER.step='pick';superRender();};
  }
}
/* the map: the street grid, him, and a pin per place, in a box that fits the phone */
function superDrawMap(cv){
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var w=cv.clientWidth||260, hh=cv.clientHeight||186;
  cv.width=Math.round(w*dpr);cv.height=Math.round(hh*dpr);
  var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
  c.clearRect(0,0,w,hh);
  var R=170;                                  /* metres shown from the centre out */
  var s=Math.min(w,hh)/(2*R);
  var cx=P.x, cz=P.z;
  function X(x){return w/2+(x-cx)*s;}
  function Y(z){return hh/2+(z-cz)*s;}
  c.fillStyle='#0b1120';c.fillRect(0,0,w,hh);
  c.strokeStyle='#243049';c.lineWidth=Math.max(2,RW*s);
  var k0=Math.floor((cx-R)/SP), k1=Math.ceil((cx+R)/SP);
  for(var kx=k0;kx<=k1;kx++){var xp=X(kx*SP);if(xp<-20||xp>w+20)continue;c.beginPath();c.moveTo(xp,0);c.lineTo(xp,hh);c.stroke();}
  var m0=Math.floor((cz-R)/SP), m1=Math.ceil((cz+R)/SP);
  for(var kz=m0;kz<=m1;kz++){var zp=Y(kz*SP);if(zp<-20||zp>hh+20)continue;c.beginPath();c.moveTo(0,zp);c.lineTo(w,zp);c.stroke();}
  var ds=superDests();
  for(var i=0;i<ds.length;i++){
    var dx=X(ds[i].x), dz=Y(ds[i].z);
    if(dx<-14||dx>w+14||dz<-14||dz>hh+14)continue;
    c.fillStyle=(PH_SUPER.dest===ds[i])?'#38bdf8':'#f59e0b';
    c.beginPath();c.arc(dx,dz,4.5,0,6.3);c.fill();
    c.strokeStyle='#0b1120';c.lineWidth=1.5;c.stroke();
  }
  c.save();c.translate(X(P.x),Y(P.z));c.rotate(-P.ry+Math.PI);
  c.fillStyle='#ffffff';c.strokeStyle='#0b1120';c.lineWidth=1.4;
  c.beginPath();c.moveTo(0,-7);c.lineTo(5.5,6);c.lineTo(0,2.8);c.lineTo(-5.5,6);c.closePath();c.fill();c.stroke();
  c.restore();
  if(!cv.__wired){
    cv.__wired=1;
    cv.addEventListener('pointerdown',function(e){
      var r=cv.getBoundingClientRect();
      var lx=e.clientX-r.left, lz=e.clientY-r.top;
      var ds2=superDests(), best=-1, bd=26;
      for(var j=0;j<ds2.length;j++){
        var px2=w/2+(ds2[j].x-cx)*s, pz2=hh/2+(ds2[j].z-cz)*s;
        var d=Math.hypot(px2-lx,pz2-lz);
        if(d<bd){bd=d;best=j;}
      }
      if(best>=0){PH_SUPER.dest=ds2[best];PH_SUPER.step='driver';PH_SUPER.drv=0;superRender();}
      e.preventDefault();
    },{passive:false});
  }
}
/* the countdown is five and a half seconds in the game. the test harness runs this build on a
   software renderer at about one frame a second, where five seconds of game time is a minute of
   wall clock, so ?eta=0.6 shortens it for a test run. shipped with no query string it is 5.5. */
var SUPER_ETA=(function(){
  var m=/[?&]eta=([0-9.]+)/.exec((typeof location!=='undefined'&&location.search)||'');
  var v=m?parseFloat(m[1]):5.5;
  return (isFinite(v)&&v>0)?v:5.5;
})();
function superBook(){
  if(!PH_SUPER.dest)return;
  /* he cannot get into a second car while he is driving one: say so instead of taking the money
     and leaving a car standing at a kerb he can never reach */
  if(typeof P!=='undefined'&&P.car){toast(t('superInCar'));return;}
  var d=Math.round(Math.hypot(PH_SUPER.dest.x-P.x,PH_SUPER.dest.z-P.z));
  var fare=superFare(d);
  if(G.money<fare){toast(t('noMoney'));return;}
  var dr=SUPER_DRIVERS[PH_SUPER.drv]||SUPER_DRIVERS[0];
  G.money-=fare;updMoney();save();
  /* no car is driven across the map to him: the phone shows the car and a five second countdown
     and when it runs out the car is at the kerb beside him, stopped, for him to get into with E
     like any other car. a real approach looked right in the code and crawled at 0.5 m/s in the
     street, so the honest version is the one that is there when it says it will be. */
  SUPER={car:null,dest:{x:PH_SUPER.dest.x,z:PH_SUPER.dest.z,name:PH_SUPER.dest.name},
         phase:'eta',eta:SUPER_ETA,fare:fare,driver:dr};
  PTRIDE=null;
  PH_SUPER.step='wait';
  superRender();
  toast(t('superComing')+' · $'+fare);
  setTask(t('superComing'));
}
/* one tick a frame while the countdown runs */
function superTick(dt){
  if(!SUPER||SUPER.phase!=='eta')return;
  SUPER.eta-=dt;
  var el=$('superEta');
  if(el)el.textContent=t('superEta')+' '+Math.max(0,Math.ceil(SUPER.eta))+' '+t('superSec');
  if(SUPER.eta<=0)superSpawnAtKerb();
}
/* the car at the kerb: the nearest point of the lane he is beside, then a few metres along it so
   it is beside him and not on top of him */
function superSpawnAtKerb(){
  var dr=SUPER.driver;
  var rX=Math.round(P.x/SP)*SP, rZ=Math.round(P.z/SP)*SP;
  var onX=(Math.abs(P.x-rX)<=Math.abs(P.z-rZ));
  /* the car must land inside the 4.2 m reach a parked car has for the E prompt, or it appears
     with no prompt at all and he stands there wondering what happened: the first offset used to
     be 7.5 m, which is 3 m outside that reach. */
  var px=onX?rX:P.x, pz=onX?P.z:rZ;
  var spot=null;
  for(var k=0;k<24&&!spot;k++){
    var off=4.0+k*1.6, sgn=(k%2)?1:-1;
    var cx2=onX?px:px+sgn*off, cz2=onX?pz+sgn*off:pz;
    /* INSIDE THE CITY. the search only ever asked whether the spot was clear, never whether it
       was in the world: booked from the edge of the map it put the car out past the last road on
       empty ground, and he could see the marker and never reach it. the grid ends at SPAN, so a
       car has to land inside it. */
    if(Math.abs(cx2)>SPAN+5||Math.abs(cz2)>SPAN+5)continue;
    /* ON A ROAD, not on a lot: roadDep is how far the footprint overlaps a carriageway, and a
       car standing in somebody's yard is the other way this went wrong. */
    if(typeof roadDep==='function'&&roadDep(cx2,cz2,3.4,3.4)<=0.8)continue;
    if(blocked(cx2,cz2,1.6))continue;
    /* it must not appear inside a parked car: standing in the road with a car already on the
       spot is how E picks the wrong car and the ride never starts */
    if(!ptClear({x:cx2,z:cz2},cx2,cz2))continue;
    /* and there has to be a way from that spot to him that is not a lap of the city */
    if(typeof buildRoute==='function'){
      var rt=buildRoute(cx2,cz2,P.x,P.z);
      if(!rt||rt.length<2)continue;
      var rl=0;for(var q2=1;q2<rt.length;q2++)rl+=Math.hypot(rt[q2][0]-rt[q2-1][0],rt[q2][1]-rt[q2-1][1]);
      if(rl>260)continue;
    }
    spot={x:cx2,z:cz2,off:off,sgn:sgn};
  }
  /* no kerb anywhere it could stand: do not put a car inside a wall and go quiet. the booking
     is cancelled, the fare goes back, and he is told why on the screen. */
  if(!spot){
    var back=SUPER?SUPER.fare:0;
    if(back){G.money+=back;if(typeof updMoney==='function')updMoney();}
    SUPER=null;PH_SUPER.step='pick';
    if(typeof toast==='function')toast(t('superNoSpot'));
    if(typeof setTask==='function')setTask('');
    if(typeof save==='function')save();
    if(typeof superRender==='function')superRender();
    return;
  }
  var yaw=onX?((spot.z<pz)?Math.PI:0):((spot.x<px)?Math.PI*0.5:-Math.PI*0.5);
  var car={x:spot.x,z:spot.z,yaw:yaw,v:0,col:hex2rgb(dr.c),variant:dr.car||'sedan',
           kind:'super',parked:true,lx:spot.x,ly:0,lz:spot.z};
  cars.push(car);
  SUPER.car=car;SUPER.phase='here';
  closePhone();
  toast(t('superHere'));
  setTask(t('superHere'));
}
function hex2rgb(h){
  h=(h||'#c9d3e0').replace('#','');
  return [parseInt(h.substr(0,2),16)/255,parseInt(h.substr(2,2),16)/255,parseInt(h.substr(4,2),16)/255];
}

(function wirePhoneWpn(){
  var btn=$('wpnBtn');
  function tap(el,fn){
    if(!el)return;
    var last=0,used=0;
    function go(e){
      var n=Date.now();
      if(n-last<140)return;
      last=n;
      if(e&&e.preventDefault)e.preventDefault();
      fn();
    }
    /* pointerdown fires the moment the finger lands: no 300 ms click wait, no lost taps */
    if(window.PointerEvent){
      el.addEventListener('pointerdown',function(e){used=1;go(e);},{passive:false});
      el.addEventListener('click',function(e){if(used){used=0;return;}go(e);});
    }else{
      el.addEventListener('touchend',go,{passive:false});
      el.addEventListener('click',go);
    }
    el.addEventListener('touchstart',function(e){if(e.cancelable)e.preventDefault();},{passive:false});
  }
  tap(btn,function(){if($('wpn').classList.contains('hide'))openWpn();else closeWpn();});
  tap($('wpnClose'),closeWpn);
  tap($('aimBtn'),function(){toggleAim();});
  tap($('dpUp'),function(){if(PHONE.open)closePhone();else openPhone();});
  tap($('dpDown'),function(){if($('wpn').classList.contains('hide'))openWpn();else closeWpn();});
  tap($('dpLeft'),function(){if(typeof openMap==='function')openMap();});
  tap($('dpRight'),function(){var m=$('menuBtn');if(m)m.click();});
  tap($('phHome'),phHome);
  tap($('phBack'),function(){if(PHONE.screen==='home')closePhone();else phHome();});
})();
