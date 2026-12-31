/* ============================ TV: three channels ============================ */
STR.ar.tvPrev='السابق';STR.en.tvPrev='Prev';STR.ar.tvNext='التالي';STR.en.tvNext='Next';
STR.ar.tvOn='التلفزيون شغال';STR.en.tvOn='TV is on';
var TV={ch:0,open:false};
function tvIsEn(){try{if(typeof LANG!=='undefined')return String(LANG).indexOf('en')===0;}catch(e){}return false;}
/* ============================================================================
   THE TWO SHOW NAMES BELOW ARE THE ONLY THING TO CHANGE BEFORE PUBLISHING.
   He asked for these two shows by name in his own build, and the art on screen is
   ours, drawn here, not theirs. The NAMES are the part that carries a trademark
   risk on a store listing, so a published build swaps these four strings and
   nothing else. Do not add a second code path: this constant is the switch.
   ============================================================================ */
function tvChans(){
  return [
    {ar:'قناة المدينة',en:'City News'},
    {ar:'بطل المدينة الصغير',en:'The Little City Hero'},
    {ar:'سالم وكلبه نبيه',en:'Salem & Nabeh'}
  ];
}
function tvName(i){var c=tvChans()[i]||tvChans()[0];return tvIsEn()?c.en:c.ar;}
var TV_NEWS_AR=['افتتاح الطريق الصحراوي الجديد الأسبوع الجاي',
                'محطة بنزين جديدة على الطريق السريع',
                'ماتش كورة في ملعب الحي الساعة ٦ المغرب'];
var TV_NEWS_EN=['The new desert road opens next week',
                'A new petrol station on the highway',
                'Neighbourhood match at the pitch, 6 pm'];
var TV_TICK_AR='عالم المدينة • الجو مشمس طول الأسبوع • مواعيد الصلاة على شاشة المدينة • ماتش الحي الساعة ٦ • ';
var TV_TICK_EN='CITY WORLD • Sunny all week • Prayer times on the city screen • Match at 6 pm • ';

var TV_ANCHOR='<ellipse cx="60" cy="117" rx="44" ry="5" fill="rgba(0,0,0,.28)"/>'+
 '<path d="M18 120c2-26 20-36 42-36s40 10 42 36z" fill="#1e2a4a"/>'+
 '<path d="M52 86l8 12 8-12-8-4z" fill="#f2f4f8"/>'+
 '<path d="M60 94l-4 14 4 12 4-12z" fill="#d92d2d"/>'+
 '<circle cx="60" cy="58" r="21" fill="#e7b58d"/>'+
 '<path d="M39 53c0-15 9-23 21-23s21 8 21 23c0-5-7-10-21-10s-21 5-21 10z" fill="#241a12"/>'+
 '<circle cx="52" cy="58" r="2.4" fill="#2b2b2b"/><circle cx="68" cy="58" r="2.4" fill="#2b2b2b"/>'+
 '<path d="M53 68q7 6 14 0" stroke="#8a5a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';

var TV_BOY='<ellipse cx="40" cy="104" rx="26" ry="4" fill="rgba(0,0,0,.22)"/>'+
 '<rect x="26" y="70" width="11" height="30" rx="5" fill="#3b4a6b"/><rect x="43" y="70" width="11" height="30" rx="5" fill="#3b4a6b"/>'+
 '<rect x="25" y="96" width="14" height="8" rx="4" fill="#2b2b2b"/><rect x="41" y="96" width="14" height="8" rx="4" fill="#2b2b2b"/>'+
 '<path d="M26 46h28l4 26H22z" fill="#2f7bd6"/>'+
 '<rect x="20" y="47" width="9" height="23" rx="4" fill="#e7b58d"/><rect x="51" y="47" width="9" height="23" rx="4" fill="#e7b58d"/>'+
 '<circle cx="40" cy="24" r="15" fill="#e7b58d"/>'+
 '<path d="M25 22c0-11 7-16 15-16s15 5 15 16c0-4-5-7-15-7s-15 3-15 7z" fill="#241a12"/>'+
 '<circle cx="34" cy="24" r="1.9" fill="#2b2b2b"/><circle cx="46" cy="24" r="1.9" fill="#2b2b2b"/>'+
 '<path d="M35 31q5 4 10 0" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>'+
 '<circle cx="40" cy="52" r="5" fill="#ffd166" stroke="#fff2b8" stroke-width="1.6"/>';

var TV_HERO='<ellipse cx="45" cy="126" rx="26" ry="4" fill="rgba(0,0,0,.25)"/>'+
 '<path d="M45 40c-16 6-22 26-24 62h48c-2-36-8-56-24-62z" fill="#0f9c96" opacity=".55"/>'+
 '<rect x="31" y="86" width="12" height="36" rx="5" fill="#0e6f77"/><rect x="47" y="86" width="12" height="36" rx="5" fill="#0e6f77"/>'+
 '<rect x="29" y="118" width="16" height="9" rx="4" fill="#ffd166"/><rect x="45" y="118" width="16" height="9" rx="4" fill="#ffd166"/>'+
 '<path d="M29 56h32l5 34H24z" fill="#17b8b0"/>'+
 '<rect x="20" y="57" width="10" height="26" rx="5" fill="#e7b58d"/><rect x="60" y="57" width="10" height="26" rx="5" fill="#e7b58d"/>'+
 '<circle cx="45" cy="32" r="16" fill="#e7b58d"/>'+
 '<path d="M29 30c0-12 7-18 16-18s16 6 16 18c0-4-6-8-16-8s-16 4-16 8z" fill="#241a12"/>'+
 '<circle cx="39" cy="32" r="2" fill="#2b2b2b"/><circle cx="51" cy="32" r="2" fill="#2b2b2b"/>'+
 '<path d="M40 39q5 4 10 0" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>'+
 '<path d="M45 58l3.6 7.4 8.2 1.2-5.9 5.8 1.4 8.2-7.3-3.9-7.3 3.9 1.4-8.2-5.9-5.8 8.2-1.2z" fill="#ffd166" stroke="#fff3b0" stroke-width="1.4"/>';

var TV_SALEM='<ellipse cx="52" cy="112" rx="26" ry="4" fill="rgba(0,0,0,.2)"/>'+
 '<rect x="38" y="76" width="11" height="32" rx="5" fill="#4a5b7c"/><rect x="55" y="76" width="11" height="32" rx="5" fill="#4a5b7c"/>'+
 '<rect x="37" y="104" width="14" height="8" rx="4" fill="#333"/><rect x="53" y="104" width="14" height="8" rx="4" fill="#333"/>'+
 '<path d="M37 50h30l4 28H33z" fill="#3aa15a"/>'+
 '<rect x="30" y="51" width="9" height="24" rx="4" fill="#e7b58d"/><rect x="65" y="51" width="9" height="24" rx="4" fill="#e7b58d"/>'+
 '<circle cx="52" cy="28" r="15" fill="#e7b58d"/>'+
 '<path d="M37 26c0-11 7-16 15-16s15 5 15 16c0-4-5-7-15-7s-15 3-15 7z" fill="#241a12"/>'+
 '<circle cx="46" cy="28" r="1.9" fill="#2b2b2b"/><circle cx="58" cy="28" r="1.9" fill="#2b2b2b"/>'+
 '<path d="M47 35q5 4 10 0" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>';

var TV_DOG='<ellipse cx="40" cy="108" rx="30" ry="4" fill="rgba(0,0,0,.2)"/>'+
 '<g class="dwag"><path d="M14 62q-12-10-8-20 4 8 12 12z" fill="#a9713d"/></g>'+
 '<ellipse cx="36" cy="76" rx="24" ry="15" fill="#c98a4b"/>'+
 '<rect x="18" y="86" width="9" height="20" rx="4" fill="#b57a41"/><rect x="46" y="86" width="9" height="20" rx="4" fill="#b57a41"/>'+
 '<circle cx="60" cy="60" r="16" fill="#d59a58"/>'+
 '<path d="M50 48q-6-12 2-14 4 6 4 12z" fill="#a9713d"/><path d="M70 48q6-12-2-14-4 6-4 12z" fill="#a9713d"/>'+
 '<ellipse cx="70" cy="66" rx="9" ry="7" fill="#e8b98f"/>'+
 '<circle cx="72" cy="64" r="2.6" fill="#2b2b2b"/>'+
 '<circle cx="58" cy="56" r="2.2" fill="#2b2b2b"/><circle cx="66" cy="55" r="2.2" fill="#2b2b2b"/>'+
 '<path d="M64 70q6 3 10-1" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>';

function tvSceneNews(){
  var hl=tvIsEn()?TV_NEWS_EN:TV_NEWS_AR, tick=tvIsEn()?TV_TICK_EN:TV_TICK_AR;
  var h='<div class="tvs tvnews">';
  h+='<div class="nback"></div><div class="nlogo">'+(tvIsEn()?'CITY WORLD':'عالم المدينة')+'</div>';
  h+='<svg class="nanchor" viewBox="0 0 120 120">'+TV_ANCHOR+'</svg>';
  h+='<div class="ndesk"></div>';
  h+='<div class="nlive"><i></i>'+(tvIsEn()?'LIVE':'مباشر')+'</div>';
  h+='<div class="nlower"><span class="ncat">'+(tvIsEn()?'NEWS':'خبر')+'</span><div class="hl"><div class="hlIn">';
  for(var i=0;i<hl.length;i++)h+='<div>'+hl[i]+'</div>';
  h+='</div></div></div>';
  h+='<div class="ntick"><div class="ntickIn">'+tick+tick+'</div></div>';
  h+='</div>';
  return h;
}
function tvSceneHero(){
  var h='<div class="tvs tvhero">';
  h+='<div class="hsky"></div><div class="hsun"></div><div class="hcity">';
  var BLD=[[2,9,34],[11,7,52],[18,8,30],[26,7,60],[33,6,40],[39,8,68],[47,7,34],[54,9,48],[63,6,38],[69,8,58],[77,7,32],[84,10,50]];
  for(var i=0;i<BLD.length;i++)h+='<div class="hb" style="left:'+BLD[i][0]+'%;width:'+BLD[i][1]+'%;height:'+BLD[i][2]+'%"></div>';
  h+='</div><div class="hground"></div><div class="hroad"></div>';
  h+='<div class="hglow"></div>';
  h+='<svg class="hboy" viewBox="0 0 80 110">'+TV_BOY+'</svg>';
  h+='<svg class="hhero" viewBox="0 0 90 130">'+TV_HERO+'</svg>';
  h+='<div class="hflash"></div>';
  h+='<div class="hcap">'+(tvIsEn()?'With the power of light!':'بقوة النور!')+'</div>';
  h+='<div class="htitle">'+(tvIsEn()?'THE LITTLE CITY HERO':'بطل المدينة الصغير')+'</div>';
  h+='</div>';
  return h;
}
function tvSceneDog(){
  var h='<div class="tvs tvdog">';
  h+='<div class="dsky"></div><div class="dsun"></div>';
  h+='<div class="dcloud d1"></div><div class="dcloud d2"></div>';
  h+='<div class="dgrass"></div><div class="dtree dt1"></div><div class="dtree dt2"></div>';
  h+='<svg class="dboy" style="height:66%;bottom:8%;left:24%" viewBox="0 0 104 116">'+TV_SALEM+'</svg>';
  h+='<svg class="ddog" viewBox="0 0 104 116">'+TV_DOG+'</svg>';
  h+='<div class="bub b1">'+(tvIsEn()?'Come on, race you to the ball!':'يلا نجري ورا الكورة!')+'</div>';
  h+='<div class="bub b2">'+(tvIsEn()?'Sandwich? I heard sandwich.':'ساندوتش؟ أنا سمعت ساندوتش.')+'</div>';
  h+='<div class="dtitle">'+(tvIsEn()?'SALEM & NABEH':'سالم وكلبه نبيه')+'</div>';
  h+='</div>';
  return h;
}
/* our own kid with a glowing wrist device: original drawing, not a copy of anyone's character */
var TV_KID2='<ellipse cx="45" cy="126" rx="26" ry="4" fill="rgba(0,0,0,.25)"/>'+
 '<rect x="31" y="86" width="12" height="36" rx="5" fill="#2b3f63"/><rect x="47" y="86" width="12" height="36" rx="5" fill="#2b3f63"/>'+
 '<rect x="29" y="118" width="16" height="9" rx="4" fill="#f2f4f8"/><rect x="45" y="118" width="16" height="9" rx="4" fill="#f2f4f8"/>'+
 '<path d="M29 56h32l5 34H24z" fill="#2f9e44"/>'+
 '<rect x="20" y="57" width="10" height="26" rx="5" fill="#e7b58d"/><rect x="60" y="57" width="10" height="26" rx="5" fill="#e7b58d"/>'+
 '<circle cx="45" cy="32" r="16" fill="#e7b58d"/>'+
 '<path d="M29 30c0-12 7-18 16-18s16 6 16 18c0-4-6-8-16-8s-16 4-16 8z" fill="#3b2a1a"/>'+
 '<circle cx="39" cy="32" r="2" fill="#2b2b2b"/><circle cx="51" cy="32" r="2" fill="#2b2b2b"/>'+
 '<path d="M40 39q5 4 10 0" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>'+
 '<rect x="63" y="60" width="12" height="10" rx="4" fill="#1b1b1f"/>'+
 '<circle cx="69" cy="65" r="4.2" fill="#7ef29a"/><circle cx="69" cy="65" r="1.6" fill="#e9fff0"/>';
/* our own explorer with a pack and a little round robot friend: both drawn full body so the
   channel reads as a character in a scene, not a face at the bottom edge */
var TV_EXPLORER='<ellipse cx="52" cy="112" rx="26" ry="4" fill="rgba(0,0,0,.2)"/>'+
 '<rect x="38" y="74" width="11" height="34" rx="5" fill="#5a4630"/><rect x="55" y="74" width="11" height="34" rx="5" fill="#5a4630"/>'+
 '<rect x="36" y="104" width="15" height="8" rx="4" fill="#2b2b2b"/><rect x="53" y="104" width="15" height="8" rx="4" fill="#2b2b2b"/>'+
 '<path d="M36 48h32l4 28H32z" fill="#f08c00"/>'+
 '<rect x="24" y="44" width="14" height="24" rx="5" fill="#6a4b2a"/>'+
 '<rect x="29" y="49" width="9" height="24" rx="4" fill="#e7b58d"/><rect x="66" y="49" width="9" height="24" rx="4" fill="#e7b58d"/>'+
 '<circle cx="52" cy="26" r="15" fill="#e7b58d"/>'+
 '<path d="M37 24c0-11 7-16 15-16s15 5 15 16c0-4-5-7-15-7s-15 3-15 7z" fill="#241a12"/>'+
 '<circle cx="46" cy="26" r="1.9" fill="#2b2b2b"/><circle cx="58" cy="26" r="1.9" fill="#2b2b2b"/>'+
 '<path d="M47 33q5 4 10 0" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>'+
 '<path d="M20 70l14-6v10z" fill="#e9c46a"/>';
var TV_BOT='<ellipse cx="34" cy="104" rx="20" ry="3" fill="rgba(0,0,0,.18)"/>'+
 '<rect x="24" y="82" width="7" height="20" rx="3" fill="#7b8494"/><rect x="37" y="82" width="7" height="20" rx="3" fill="#7b8494"/>'+
 '<rect x="20" y="62" width="28" height="24" rx="8" fill="#9aa4b2"/>'+
 '<circle cx="29" cy="72" r="4" fill="#2b2b2b"/><circle cx="39" cy="72" r="4" fill="#2b2b2b"/>'+
 '<circle cx="29" cy="72" r="1.6" fill="#bfe9ff"/><circle cx="39" cy="72" r="1.6" fill="#bfe9ff"/>'+
 '<rect x="27" y="80" width="14" height="3" rx="1.5" fill="#2b2b2b"/>'+
 '<rect x="32" y="54" width="4" height="9" rx="2" fill="#7b8494"/><circle cx="34" cy="52" r="3" fill="#ffd166"/>';
function tvScene(i){
  if(i===1)return tvSceneHero();
  if(i===2)return tvSceneDog();
  return tvSceneNews();
}
function tvHTML(){
  var n=tvChans().length;
  var h='<div id="tvWrap">';
  h+='<div id="tvTop"><span class="tvnm">'+tvName(TV.ch)+'</span><button class="x" id="tvX">'+SVG.x+'</button></div>';
  h+='<div id="tvScr">'+tvScene(TV.ch)+'<div class="tvscan"></div></div>';
  h+='<div id="tvBar"><button class="tvb" id="tvPrev">'+t('tvPrev')+'</button>'+
     '<span id="tvIdx">'+(TV.ch+1)+' / '+n+'</span>'+
     '<button class="tvb" id="tvNext">'+t('tvNext')+'</button></div>';
  h+='</div>';
  return h;
}
function tvFit(){
  var s=$('tvScr'); if(!s)return;
  var w=s.clientWidth||600;
  s.style.fontSize=Math.max(9,Math.min(21,w/34))+'px';
}
function tvRender(){
  elOvCard.className='tvcard';
  elOvCard.innerHTML=tvHTML();
  elOverlay.classList.remove('hide');
  tvFit();
  var scr=$('tvScr');
  if(scr)scr.onclick=function(){if(typeof tvCh==='function')tvCh(1);};   /* tvStep was never defined */
  var x=$('tvX'),pv=$('tvPrev'),nx=$('tvNext');
  if(x)x.onclick=function(){GTA.close();};
  if(pv)pv.onclick=function(){tvCh(-1);};
  if(nx)nx.onclick=function(){tvCh(1);};
}
function tvCh(d){
  var n=tvChans().length;
  TV.ch=((TV.ch+d)%n+n)%n;
  try{localStorage.setItem('belalCity.tv',String(TV.ch));}catch(e){}
  tvRender();
}
function openTV(){
  TV.open=true;
  tvRender();
}
var _closeOvBase=closeOverlay;
closeOverlay=function(){
  try{
    if(elOvCard&&String(elOvCard.className).indexOf('tvcard')>=0){
      elOvCard.className='';TV.open=false;
    }
  }catch(e){}
  _closeOvBase();
};
try{var _tvs=parseInt(localStorage.getItem('belalCity.tv')||'0',10);if(_tvs>=0&&_tvs<5)TV.ch=_tvs;}catch(e){}
window.addEventListener('resize',function(){if(TV.open)tvFit();});
