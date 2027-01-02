/* Mobile interface for the Corniche marina. The HUD keeps real text and
   buttons for accessibility. Only the little heading-up chart uses canvas. */
const BelalHarborUI=(()=>{
  'use strict';
  const M=BelalMarina,$=id=>document.getElementById(id);
  const titles=[['نداء استغاثة','Distress call'],['سباق العوّامات','Buoy sprint'],['نجدة ليلية','Night rescue'],['جولة بحرية','Free sail']];
  const lines=[
    ['أنقذ اتنين وارجع للمرسى','Pick up two and return to port'],
    ['جِت سكي · ١٤ بوابة ومنافسين','Jet skis · 14 gates, 2 rivals'],
    ['أنقذ تلاتة في ضوء الفنار','Find three by the lighthouse'],
    ['اجمع الصناديق للّون الدهبي','Collect all six for gold paint']
  ];
  const svg=[
    '<circle cx="34" cy="34" r="23" fill="#073047" stroke="#fff9d4" stroke-width="14"/><circle cx="34" cy="34" r="23" fill="none" stroke="#ff602f" stroke-width="15" stroke-dasharray="18.06 18.06" transform="rotate(22 34 34)"/><path d="M27 57q7 3 14 0" fill="none" stroke="#ffd090" stroke-width="3"/>',
    '<path fill="#f9eee0" d="M21 8h4v53h-4zM25 9h33v27H25z"/><path fill="#181438" d="M25 9h11v9H25zm22 0h11v9H47zM36 18h11v9H36zM25 27h11v9H25zm22 0h11v9H47z"/><path stroke="#59fff1" stroke-width="5" d="M8 47h30M3 56h16m9 0h25"/>',
    '<path fill="#ffe5a2" d="M24 5a16 16 0 1 0 16 23A17 17 0 0 1 24 5"/><path fill="#ff6039" d="m33 56 6-32h10l6 32zM35 19l9-7 9 7Z"/><path fill="#fff4dc" d="M39 20h10v5H39zm-2 10h14l1 6H36zm-2 13h18l1 6H34z"/><path stroke="#5edfe8" stroke-width="4" d="M11 57h50M22 64h24"/>',
    '<path fill="#d86d1a" d="m9 20 25 12v29L9 48z"/><path fill="#fcb443" d="m59 20-25 12v29l25-13z"/><path fill="#ffdc73" d="m9 20 26-12 24 12-25 12z"/><path fill="none" stroke="#103146" stroke-width="5" d="m21 54 .2-28L47 14M22 14l25 12v28"/>'
  ];
  function format(t){
    const n=Math.round(100*t);
    return String(Math.floor(n/6000)).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
  }
  /* a locked route says so twice: a padlock on the title, and the reason in the label and the
     hint line. the padlock is the part a twelve-year-old reads without reading. */
  const lockMark='<svg class="seaLock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/></svg>';
  function picker(local,data,jet){
    const unlocked=!!data.best[0];
    const boat='<button id="seaCraft" aria-pressed="'+jet+'" '+(unlocked?'':'disabled')+'>'+
      (jet?local('جِت سكي','Jet ski'):local('لانش','Rescue boat'))+(unlocked?'  ⇄':'')+'</button>';
    return '<section data-pause class="racePanel harborGrid"><div class="seaTitle"><h2>'+local('المارينا','Marina')+
      '</h2><button id="seaClose" class="x" aria-label="'+local('رجوع','Back')+'">×</button></div>'+
      '<div class="missions">'+M.routes.map((route,i)=>{
        const locked=!M.allowed(data,i),s=data.saves[i],best=data.best[i];
        const label=locked?local('خلّص نداء استغاثة','Finish Distress call'):
          i===3?'<bdi>'+M.count(data.mask)+' / '+M.packages.length+'</bdi> · '+(data.mask===M.all?local('الدهبي اتفتح','Gold unlocked'):'$45'):
          s?local('كمّل','Continue')+' · <bdi>'+format(s.time)+'</bdi>':
          best?'✓ <bdi>'+format(best)+'</bdi>':'<bdi>+$'+route.prize+'</bdi>';
        return '<button id="seaRoute'+i+'" class="seaJob" '+(locked?'disabled':'')+'>'+
          '<span class="seaContents"><svg viewBox="0 0 68 68" aria-hidden="true">'+svg[i]+'</svg>'+
          '<span><strong>'+(locked?lockMark:'')+local(...titles[i])+'</strong><small>'+local(...lines[i])+'</small><b>'+label+'</b></span></span></button>';
      }).join('')+'</div><div class="craftRow">'+boat+'<span>'+
      (unlocked?local('اختار مركب الجولة البحرية','Choose a craft for Free sail'):
         local('خلّص نداء استغاثة عشان تفتح الجِت سكي','Finish Distress call to unlock the jet ski'))+'</span></div></section>';
  }
  function position(local,rank){
    return [null,local('الأول','1st'),local('التاني','2nd'),local('التالت','3rd')][rank];
  }
  function panel(local,r,result){
    const button=(id,label)=>'<button id="'+id+'">'+label+'</button>';
    const prize=result?'<bdi>+$'+result.reward+'</bdi>':'<bdi>'+format(r.time)+'</bdi>';
    const h='<section data-pause class="racePanel harborGrid"><div class="seaTitle"><h2>'+local(...titles[r.i])+'</h2><strong>'+prize+'</strong></div>';
    const again=button('seaRetry',local('من الأول','Restart'));
    const list=button('seaList',local('المارينا','Marina'));
    const city=button('seaReturn',local('ارجع للمدينة','Back to city'));
    if(!result){
      return h+'<p>'+(M.needsStop(r)?local('جوّه الدايرة، خليك دايس على المرساة لحد ما الركّاب يركبوا.','Hold the anchor inside the ring to board or dock.'):
        r.i===1?local('عدّي من نص البوابة عشان تاخد دفعة سرعة.','Cross the centre of a gate for a speed boost.'):
        local('الصناديق بتتحسب مرة واحدة. كمّل الستة عشان تفتح الدهبي.','Each crate pays once. Collect six to unlock gold.'))+
        '</p><div class="seaOptions">'+button('seaContinue',local('كمّل اللعب','Resume'))+
        (r.i===3?button('seaDock',local('ارجع للمرسى','Back to dock')):again)+list+city+
        button('seaEngine','')+button('seaQuality','')+'</div></section>';
    }
    return h+'<div class="seaScore"><b dir="ltr">'+format(r.time)+'</b>'+
      (result.best?local('أحسن وقت!','New best!'):local('أحسن وقت','Best')+' <bdi>'+format(result.previous)+'</bdi>')+'</div>'+
      (r.i===1?'<p class="seaUnlock">'+position(local,r.rank)+(result.podium?' <bdi>+$'+result.podium+'</bdi>':'')+
        ' · '+local('بوابات في النص','Perfect gates')+' <bdi>'+r.perfect+' / '+r.next+'</bdi></p>':'')+
      (result.unlock?'<p class="seaUnlock">'+local('فتحت الجِت سكي وسباق العوّامات','Jet ski and buoy sprint unlocked')+'</p>':'')+
      '<p>'+(result.clean?local('من غير خبطة · مكافأة ٤٠ دولار','Clean run · $40 bonus'):local('كمّل من غير خبط عشان تكسب ٤٠ دولار زيادة','A clean run earns an extra $40'))+
      '</p><div class="seaOptions">'+(result.unlock?button('seaNext',local('جرّب الجِت سكي','Ride jet ski')):list)+again+
      (result.unlock?list:'')+city+'</div></section>';
  }
  function radar(r,p){
    const ctx=$('seaRadar').getContext('2d');
    ctx.setTransform(1,0,0,1,120,120);
    ctx.clearRect(-120,-120,240,240);
    ctx.fillStyle='#06304a';ctx.fillRect(-120,-120,240,240);
    const s=Math.sin(r.yaw),c=Math.cos(r.yaw);
    const k=.57;
    ctx.lineWidth=1.45;ctx.strokeStyle='#1a536d';
    for(let j=36;j<119;j+=38){ctx.beginPath();ctx.arc(0,0,j,0,2*Math.PI);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(-108,0);ctx.lineTo(108,0);ctx.moveTo(0,-108);ctx.lineTo(0,108);ctx.stroke();
    ctx.save();
    ctx.transform(-c*k,-s*k,s*k,-c*k,0,0);
    ctx.translate(-r.x,-r.z);
    ctx.fillStyle='#406257';ctx.fillRect(220,-634,268,1237);
    ctx.fillStyle='#adbcac';ctx.fillRect(428,-7,249,14);
    ctx.strokeStyle='#db8966';ctx.lineWidth=3;
    ctx.strokeRect(M.bounds.west,M.bounds.south,M.bounds.east-M.bounds.west,M.bounds.north-M.bounds.south);
    for(const o of M.obstacles){
      ctx.fillStyle=o.r>13?'#67b284':o.r>4?'#b3cfda':'#384854';
      ctx.beginPath();ctx.arc(o.x,o.z,Math.max(o.r,5.4),0,Math.PI*2);ctx.fill();
    }
    if(r.i===3){
      M.packages.forEach((q,i)=>{
        if((r.mask>>i)&1)return;
        ctx.fillStyle='#ff9a4a';ctx.fillRect(q.x-6,q.z-6,12,12);
      });
    }else if(p){
      ctx.beginPath();ctx.moveTo(r.x,r.z);
      r.route.stops.slice(r.next).forEach(q=>ctx.lineTo(q.x,q.z));
      ctx.strokeStyle='#a6ebed77';ctx.lineWidth=4;ctx.stroke();
    }
    if(r.rivals)r.rivals.forEach((q,i)=>{
      if(q.done)return;
      ctx.beginPath();ctx.arc(q.x,q.z,10.8,0,2*Math.PI);
      ctx.fillStyle=i?'#ed75ff':'#ff4f5d';ctx.fill();
    });
    ctx.restore();
    if(p){
      const dx=p.x-r.x,dz=p.z-r.z,scale=Math.min(k,93/Math.max(1,Math.hypot(dx,dz)));
      const x=(-c*dx+s*dz)*scale,y=(-c*dz-s*dx)*scale;
      ctx.beginPath();ctx.arc(x,y,12,0,2*Math.PI);
      ctx.fillStyle='#ffb344';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#fff9c9';ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(13,13);ctx.lineTo(0,8);ctx.lineTo(-13,13);ctx.closePath();
    ctx.lineWidth=5;ctx.strokeStyle='#061b32';ctx.stroke();ctx.fillStyle='#5effe7';ctx.fill();
  }
  function message(r,text,seconds=2.2){
    r.message=text;r.until=r.elapsed+seconds;
  }
  function status(local,r,p){
    if(r.i===3)return p?local('صناديق','Crates'):local('جولة بحرية','Free sail');
    if(r.i===1)return local('البوابة','Gate');
    if(p===M.berth)return local('ارجع للمرسى','Return to dock');
    return local('أنقذ الركّاب','Pick up crew');
  }
  function assistance(local,r){
    $('seaHelp').setAttribute('aria-pressed',String(r.assist));
    $('seaHelp').lastElementChild.textContent=local('توجيه تلقائي','Steer assist');
    $('seaHelp').classList.toggle('hide',r.i===3&&r.mask===M.all);
  }
  function start(local,r){
    for(const [id,ar,en] of [['seaGas','بنزين','Gas'],['seaStop','مرساة','Anchor'],
      ['seaLeft','شمال','Left'],['seaRight','يمين','Right'],['seaCamera','الكاميرا','Camera'],
      ['seaPause','وقفة','Pause']]){
      $(id).setAttribute('aria-label',local(ar,en));
      const text=$(id).querySelector('span');
      if(text)text.textContent=local(ar,en);
    }
    assistance(local,r);
    $('seaRank').classList.toggle('hide',r.i!==1);
    $('seaRank').firstElementChild.textContent=local('المركز','Place');
    message(r,!r.ready?local('كمّل من مكانك · دوس بنزين','Hold gas to continue'):
      r.assist?local('دوس بنزين · التوجيه التلقائي شغّال','Hold gas · Steering assist on'):
      r.i===3?local('قرّب من الصناديق عشان تجمعها','Sail close to a crate to collect it'):
      r.i===1?local('سابق الاتنين · عدّي من نص البوابة','Beat both riders · Aim for the centre'):
      local('اتبع السهم واضغط على المرساة جوّه الدايرة','Follow the arrow and hold anchor in the ring'),4);
    $('seaHud').classList.remove('hide');
  }
  function update(local,r){
    const p=M.target(r),d=p?M.distance(r,p):0;
    const count=r.i===3?M.count(r.mask):r.i===1?Math.min(14,r.next+1):Math.min(r.next,r.route.stops.length-1);
    const max=r.i===3?M.packages.length:r.route.stops.length-(M.needsStop(r)?1:0);
    const near=p&&M.needsStop(r)&&d<29;
    const heading=p?M.turn(Math.atan2(p.x-r.x,p.z-r.z)-r.yaw):0;
    $('seaPointer').firstElementChild.style.transform='rotate('+(-heading)+'rad)';
    $('seaPointer').classList.toggle('complete',!p);
    $('seaProgress').textContent=count+' / '+max;
    if(r.i===1){
      $('seaRank').lastElementChild.textContent=r.rank+' / 3';
      $('seaRank').classList.toggle('first',r.rank===1);
    }
    $('seaObjective').textContent=status(local,r,p);
    $('seaDistance').textContent=p?Math.round(d)+' m':'✓';
    $('seaTime').textContent=format(r.time);
    const progress=r.i===1?r.next:count;
    $('seaLine').firstElementChild.style.transform='scaleX('+(r.hold?Math.min(1,r.hold/M.holdTime(r)):progress/max)+')';
    $('seaLine').classList.toggle('boarding',r.hold>0);
    $('seaSpeed').textContent=Math.round(Math.abs(r.v)*3.6);
    $('seaMeter').lastElementChild.firstElementChild.style.transform='scaleX('+Math.min(1,Math.abs(r.v)/(r.jet?32:23))+')';
    const message=$('seaMessage');
    let text=r.until>r.elapsed?r.message:'';
    if(!text&&!r.ready)text=local('كمّل من مكانك · دوس بنزين','Hold gas to continue');
    if(!text&&r.i===1&&!r.time)text=local('دوس بنزين عشان تبدأ','Hold gas to start');
    if(near){
      if(r.hold)text=p===M.berth?local('وصلنا للمرسى','Docking…'):r.hold<.56?local('بنرمي طوق النجاة','Throwing the lifebuoy…'):local('بنسحب الراكب','Bringing them aboard…');
      else text=d<=M.radius(r)?local('خليك دايس على المرساة','Hold anchor to stop'):
        local('قرّب من الدايرة واهدَى','Slow down at the ring');
    }
    $('seaStop').classList.toggle('ready',!!(near&&d<=M.radius(r)));
    $('seaMeter').classList.toggle('turbo',r.boost>.01);
    message.classList.toggle('boarding',r.hold>0);
    message.textContent=text;
    message.classList.toggle('hide',!text);
    if(!r.chartAt||r.elapsed>r.chartAt){
      r.chartAt=r.elapsed+.085;radar(r,p);
    }
  }
  return {picker,panel,assistance,start,update,message};
})();
