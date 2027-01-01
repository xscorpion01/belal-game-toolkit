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
  function coastArt(){
    return '<svg aria-hidden="true" viewBox="0 0 220 72" preserveAspectRatio="xMidYMid slice">'+
      '<path fill="#61d0e6" d="M0 0h220v72H0z"/><circle fill="#fff8b9" cx="56" cy="26" r="14"/>'+
      '<path d="M0 48L38 31 69 49 109 35 149 45 197 34 220 47V60H0" fill="#71a8b5"/>'+
      '<path fill="#048da4" d="M0 46h220v26H0z"/><path stroke="#8df9e3" stroke-width="2" d="M12 53h34m30 7h20m75-8h31m-14 13h20M23 62h17"/>'+
      '<path fill="#fff4cf" d="M36 47l12-17v17m2-14 8 14h-8z"/><path d="M34 48h27l-3 4H38z" fill="#203e51"/>'+
      '<path fill="#113450" d="M108 45h21l67 27H50z"/><path fill="#ff8345" d="M108 45h4L64 72H50zm21 0h-4l56 27h15z"/>'+
      '<path fill="none" stroke="#fff5d2" stroke-width="4" d="M105 50V34L115 8h8l9 26v16m-27-17h27"/>'+
      '<path stroke="#ff715a" fill="none" stroke-width="1.25" d="M115 9L74 60M111 21 91 52m31-43 52 51m-48-39 23 31"/>'+
      '<path fill="#fff3be" d="M119 50h1l3 22h-5z"/></svg>';
  }
  function steering(local){
    return BelalMobile.arrows?local('توجيه بالأسهم','Arrows'):local('دركسيون','Wheel');
  }
  function carName(local,id){
    return id==='mawg'?local('موج GT','Mawg GT'):id==='barq'?local('برق 4×4','Barq 4×4'):local('كوبيه','Coupé');
  }
  function options(local,auto){
    return '<div class="raceOptions">'+
      '<button class="autoGas" id="autoGas" aria-pressed="'+auto+'">'+local('بنزين تلقائي','Auto throttle')+
      '<i></i></button><button id="raceSteer">'+steering(local)+'</button></div>';
  }
  function medal(local,n){
    return local(['كمّل التحدّي','برونزية','فضية','ذهبية'],['Time trial','Bronze','Silver','Gold'])[n];
  }
  function picker(local,table,auto,vehicle,solo,trials){
    const finished=table.filter(r=>r.best).length;
    const names=[local('غروب الأهرامات','Pyramids at sunset'),local('ليلة الجيزة','Giza by night'),local('طريق الساحل','Coast road')];
    const tab=(id,active,label)=>'<button id="'+id+'" aria-pressed="'+active+'">'+label+'</button>';
    const note=solo?local('سجّل وقتك وبعدين سابق شبح أحسن محاولة ليك.','Set a time, then race the ghost of your best run.'):
      finished===0?local('خلّص أول سباق عشان تفتح برق، والتلاتة عشان تفتح موج GT.','Finish one race for Barq and all three for Mawg GT.'):
      finished<3?local('كمّل التلات مسارات عشان تفتح موج GT','Finish all three courses to unlock Mawg GT')+' · <bdi>'+finished+' / 3</bdi>':
      local('فتحت كل العربيات. جرّب تسابق نفسك ضد الساعة.','All cars unlocked. Race your best time in time trial.');
    return '<section data-pause class="racePanel racePicker"><div class="gridTop">'+
      '<div class="gridTabs">'+tab('gridRace',!solo,local('رالي','Race'))+tab('gridTrial',solo,local('ضد الساعة','Time trial'))+'</div>'+
      '<button id="pickCar" aria-label="'+local('الجراج','Garage')+' · '+carName(local,vehicle)+'">'+
      '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 18v-6l3-7h12l3 7v6zM4 11h16M5 18v3m14-3v3M6 14h3m6 0h3"/></svg>'+
      '<span>'+carName(local,vehicle)+'</span><b>⌄</b></button>'+
      '<button id="leaveRace" class="x" aria-label="'+local('رجوع','Back')+'">×</button></div>'+
      '<div class="gridTracks">'+BelalRally.tracks.map((track,i)=>{
        const r=solo?trials[i]:table[i];
        const hit=r&&r.best;
        const score=hit?(solo?'':('#'+r.rank+' · '))+clock(hit):
          solo?local('ذهبية','Gold')+' · '+BelalTrial.limits[i][0]+'s':local('ابدأ السباق','Start race');
        const mark=solo?hit&&BelalTrial.medal(i,hit):hit&&4;
        return '<button class="course" id="route'+i+'"><div class="courseArt">'+(track.coast?coastArt():skyline(i===1))+
          '<b dir="ltr">'+(track.length/1000).toFixed(2)+' km</b>'+(mark?'<i class="award m'+mark+'">'+
          (solo?'<span class="medalShape" aria-label="'+medal(local,mark)+'"></span>':'✓')+'</i>':'')+
          '</div><strong>'+names[i]+'</strong><span dir="ltr">'+score+'</span></button>';
      }).join('')+'</div>'+options(local,auto)+'<p>'+note+'</p></section>';
  }
  function actions(local,drive){
    return '<div class="rallyActions"><button class="big" id="repeatRace">'+local('العب تاني','Race again')+
      '</button><button class="big" id="changeRace">'+local('غيّر المسار','Courses')+
      '</button><button class="big" id="returnCity">'+drive+'</button></div>';
  }
  function result(local,run,payout){
    const label=local(['','المركز الأول','المركز التاني','المركز التالت','المركز الرابع'],
                      ['','1st place','2nd place','3rd place','4th place'])[run.rank];
    const entry=payout.table[run.path.id];
    const unlock=payout.unlockGT?'mawg':payout.unlock?'barq':'';
    return '<section class="racePanel result" data-pause><div class="ovh"><h2>'+label+
      '</h2><strong dir="ltr">+$'+payout.reward+'</strong></div><div class="finalTime" dir="ltr">'+clock(run.time)+
      '</div><p>'+(payout.record?local('رقم قياسي جديد','New best time'):local('أفضل وقت ','Personal best ')+
        '<bdi>'+clock(entry.best)+'</bdi>')+' · '+local('تسريع ','Boosts ')+'<bdi>'+run.hits+'/'+run.path.pads.length+
      '</bdi></p>'+(unlock?'<p class="unlocked">'+local('فتحت عربية ','Unlocked ')+carName(local,unlock)+'</p>':'')+
      actions(local,unlock?local('جرّب ','Drive ')+carName(local,unlock):local('جولة حرة','Free drive'))+'</section>';
  }
  function trialResult(local,run,prize,saved){
    const best=prize.saved.best;
    const notice=!saved?local('المساحة مش كفاية لحفظ الوقت','Time could not be saved'):
      prize.record?local('رقم قياسي جديد','New best time'):local('أفضل وقت ','Personal best ')+'<bdi>'+clock(best)+'</bdi>';
    const text=prize.gap===null?'':' · <bdi>'+signed(prize.gap)+'</bdi>';
    const goals=BelalTrial.limits[run.path.id].map((t,i)=>{
      const k=3-i;
      const won=k===prize.medal;
      const label=(won?local('كسبت ميدالية ','You won '):'')+medal(local,k);
      return '<div class="m'+k+(won?' won':'')+'" aria-label="'+label+' · '+t+'s">'+
        '<span class="medalShape"></span><span>'+medal(local,k)+'</span><b dir="ltr">'+t+'s</b></div>';
    }).join('');
    return '<section class="racePanel result" data-pause><div class="ovh"><h2>'+local('ضد الساعة','Time trial')+
      '</h2><strong>'+local(...run.path.name)+'</strong></div><div class="finalTime" dir="ltr">'+clock(run.time)+
      '</div><p>'+notice+text+'</p><div class="goals">'+goals+'</div>'+actions(local,local('جولة حرة','Free drive'))+'</section>';
  }
  function pause(local,run,auto){
    return '<section data-pause class="racePanel racePause"><div class="ovh"><h2>'+local(...run.path.name)+'</h2><bdi>'+
      clock(run.time)+'</bdi></div><div class="courseList">'+
      '<button id="resumeRace" class="big">'+local('كمّل السباق','Resume')+'</button>'+
      '<button id="repeatRace" class="big">'+local('من الأول','Restart')+'</button></div>'+
      options(local,auto)+'<div class="rallyActions"><button id="raceMotor" class="big"></button>'+
      '<button class="big" id="changeRace">'+local('غيّر المسار','Courses')+'</button>'+
      '<button id="returnCity" class="big gray">'+local('جولة حرة','Free drive')+'</button></div></section>';
  }
  function signed(t){return (t<-.005?'−':t>.005?'+':'')+Math.abs(t).toFixed(2)+'s';}
  function camera(local,id){
    const btn=$('rCamera');
    btn.setAttribute('aria-label',local(['كاميرا متابعة','كاميرا الكبوت','كاميرا بعيدة'],
      ['Chase camera','Hood camera','Wide camera'])[id]);
    btn.dataset.view=id;
  }
  function init(local,run){
    const dash=$('rallyHud');
    dash.classList.toggle('solo',run.solo);
    write($('rGoal'),run.trial&&run.trial.previous?local('فرق الوقت','Split'):local('ذهبية','Gold'));
    camera(local,run.camera);
  }
  function write(el,value){
    if(el.textContent!==String(value))el.textContent=value;
  }
  function dashboard(local,run){
    const dash=$('rallyHud');
    const p=run.player;
    const next=run.path.pads[run.pad];
    write($('rTime'),clock(run.time));
    if(run.trial){
      const gap=run.trial.gap;
      const live=$('rDelta');
      write(live,gap===null?BelalTrial.limits[run.path.id][0]+'s':signed(gap));
      live.classList.toggle('behind',gap!==null&&gap>.005);
      live.classList.toggle('ahead',gap!==null&&gap<-.005);
      const marker=$('rGhost'),ghost=run.trial.ghost;
      marker.style.display=ghost?'block':'none';
      if(ghost)marker.style.left=100*ghost.s/run.path.length+'%';
    }else write($('rPosition'),run.rank);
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
  return {picker,pause,dashboard,steerName:steering,result,trialResult,clock,init,camera,carName};
})();
