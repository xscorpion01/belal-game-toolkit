/* DOM-only helpers for the course picker and the dashboard. */
const BelalRaceUI = (() => {
  'use strict';
  const $=id=>document.getElementById(id);
  function clock(seconds){
    if(!seconds)return '00:00.00';
    const centis=Math.round(seconds*100);
    return [Math.floor(centis/6000),Math.floor(centis/100)%60,centis%100]
      .map(n=>String(n).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1');
  }
  function skyline(night){
    const sky=night?'#35387d':'#ff965e';
    const dark=night?'#161e46':'#9b4f59';
    return '<svg aria-hidden="true" viewBox="0 0 220 60" preserveAspectRatio="xMidYMid slice">'+
      '<rect width="220" height="60" fill="'+sky+'"/>'+
      '<circle cx="58" cy="31" r="'+(night?13:19)+'" fill="'+(night?'#c5f3ff':'#ffdf87')+'"/>'+
      (night?'<path d="M11 14h2m12 9h2m-3-17h2m80 10h2m60-4h2m41 16h2m-34 0h2m19-22h2" stroke="#fff" stroke-width="2"/>':'')+
      '<path d="M0 51L32 38 59 47 101 19 141 42 177 29 220 42V60H0Z" fill="'+(night?'#7c539f':'#ce6551')+'"/>'+
      '<path d="M54 60L132 8 194 60M7 60L69 26 112 60" fill="'+dark+'"/>'+
      '<path d="M132 8L119 60H194ZM69 26L64 60H112Z" fill="#1c263a" opacity=".66"/>'+
      '<path d="M0 57Q88 47 128 53T220 43V60H0Z" fill="#0e2431"/></svg>';
  }
  function picker(local,table,auto){
    const unlocked=table.some(row=>row.best);
    const names=[local('غروب الأهرامات','Pyramids at sunset'),local('ليلة الجيزة','Giza by night')];
    return '<section data-pause class="racePanel"><div class="ovh"><h2>'+local('اختار مسار الرالي','Choose a rally course')+
      '</h2><button id="leaveRace" class="x" aria-label="'+local('رجوع','Back')+'">×</button></div>'+
      '<div class="courseList">'+BelalRally.tracks.map((track,i)=>{
        const r=table[i];
        return '<button class="course" id="route'+i+'">'+skyline(i===1)+
          '<strong>'+names[i]+'</strong><span dir="ltr">'+(track.length/1000).toFixed(2)+' km &nbsp; · &nbsp; '+
          (r.best?'#'+r.rank+' &nbsp; '+clock(r.best):local('ابدأ','START'))+'</span></button>';
      }).join('')+'</div><div class="raceOptions">'+
      '<button class="autoGas" id="autoGas" aria-pressed="'+auto+'">'+local('بنزين تلقائي','Auto throttle')+
      '<i></i></button><button id="raceSteer">'+steerName(local)+'</button></div>'+
      '<p>'+(unlocked?local('عدّي على الأسهم عشان تسرّع وتزوّد النيترو.','Hit the chevrons to boost and refill nitro.'):
        local('خلّص أول سباق عشان تفتح «برق» في الجولة الحرة.','Finish a race to unlock Barq in free drive.'))+
      '</p></section>';
  }
  function steerName(local){
    return BelalMobile.arrows?local('التوجيه بالأسهم','Steer with arrows'):local('التوجيه بالدركسيون','Steer with wheel');
  }
  function result(local,run,payout){
    const label=local(['','المركز الأول','المركز التاني','المركز التالت','المركز الرابع'],
                      ['','1st place','2nd place','3rd place','4th place'])[run.rank];
    const entry=payout.table[run.path.id];
    return '<section class="racePanel result" data-pause><div class="ovh"><h2>'+label+
      '</h2><strong dir="ltr">+$'+payout.reward+'</strong></div><div class="finalTime" dir="ltr">'+clock(run.time)+
      '</div><p>'+(payout.record?local('رقم قياسي جديد','New best time'):local('أفضل وقت ','Personal best ')+
        '<bdi>'+clock(entry.best)+'</bdi>')+' · '+local('تسريع ','Boosts ')+'<bdi>'+run.hits+'/'+run.path.pads.length+
      '</bdi></p>'+(payout.unlock?'<p class="unlocked">'+local('فتحت عربية برق 4×4','Barq 4×4 unlocked')+'</p>':'')+
      '<div class="courseList"><button class="big" id="repeatRace">'+local('العب تاني','Race again')+
      '</button><button class="big" id="returnCity">'+(payout.unlock?local('جرّب برق','Drive Barq'):local('ارجع للمدينة','Free drive'))+
      '</button></div></section>';
  }
  function pause(local,run,auto){
    return '<section data-pause class="racePanel"><div class="ovh"><h2>'+local(...run.path.name)+'</h2><bdi>'+
      clock(run.time)+'</bdi></div><div class="courseList">'+
      '<button id="resumeRace" class="big">'+local('كمّل السباق','Resume')+'</button>'+
      '<button id="repeatRace" class="big">'+local('من الأول','Restart')+'</button></div>'+
      '<div class="raceOptions"><button class="autoGas" id="autoGas" aria-pressed="'+auto+'">'+
      local('بنزين تلقائي','Auto throttle')+'<i></i></button><button id="raceSteer">'+steerName(local)+'</button></div>'+
      '<div class="courseList"><button id="raceMotor" class="big"></button>'+
      '<button id="returnCity" class="big gray">'+local('اخرج من الرالي','Leave rally')+'</button></div></section>';
  }
  function write(el,value){
    if(el.textContent!==String(value))el.textContent=value;
  }
  function dashboard(local,run){
    const dash=$('rallyHud');
    const p=run.player;
    const next=run.path.pads[run.pad];
    write($('rTime'),clock(run.time));
    write($('rPosition'),run.rank);
    write($('rMeters'),Math.ceil(run.path.length-p.s)+' m');
    $('rProgress').style.transform='scaleX('+p.s/run.path.length+')';
    for(const car of run.cars){
      $('rCar'+car.id).style.left=Math.min(100,100*car.s/run.path.length)+'%';
    }
    const turn=run.path.point(p.s+43).turn;
    const cue=run.count?String(run.count):run.time<.88?local('انطلق','GO'):
      run.flash>0?local('احتكاك','Contact'):Math.abs(p.lane)>6.24?local('ارجع للمسار','Off road'):
      run.boost>.7?local('تسريع','BOOST'):Math.abs(turn)>.0065?(turn>0?'❯❯':'❮❮'):'';
    const signal=$('rSignal');
    write(signal,cue);
    signal.classList.toggle('count',!!run.count||run.time<.88);
    signal.classList.toggle('danger',run.flash>0||Math.abs(p.lane)>6.24);
    dash.classList.toggle('nitrous',!!run.push);
    const target=next&&next.s-p.s<103&&next.s>p.s+5?next:null;
    const arrow=target?(target.lane-p.lane>1.69?'→':target.lane-p.lane< -1.69?'←':'↑'):'';
    write($('rPad'),target?arrow+'  '+Math.ceil(next.s-p.s)+' m':'');
    write($('driveMeter').firstElementChild,Math.round(p.v*3.6));
    $('driveMeter').querySelector('em').style.transform='scaleX('+run.fuel+')';
    $('drvNitro').classList.toggle('empty',run.fuel<.02);
  }
  return {picker,pause,dashboard,steerName,result,clock};
})();
