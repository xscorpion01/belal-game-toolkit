/* City jobs share the route with the taxi, places and story. A job keeps its
   timer and target while its route is set aside for another activity. */
var autoWork=true;
try{autoWork=localStorage.getItem('belalCity.work.auto')!=='off';}catch(ignore){}
function jobAvailable(){
  return freeMode&&!(typeof BUST!=='undefined'&&BUST.freeze>0)&&!sprint&&!rally&&!marine&&!INDOOR&&!PTRIDE&&!(P.car&&P.car.boat)&&
    !DRV.on&&!shiftResume&&!G.job&&!G.goal&&!G.qpNext&&!QP.on&&!STORY.on;
}
function jobRoute(x,z,title){
  setWaypoint(x,z,title,true);
  if(WP)WP.jobPin=true;
}
function jobText(text){
  MIS.message=text;
  setTask(text);
}
function parkJob(){
  if(!MIS.on||MIS.parked)return;
  MIS.parked=true;
  if(WP&&WP.jobPin)clearWaypoint(true);
  if(elTask.textContent===MIS.message)setTask('');
  if(MIS.target&&MIS.cruise!=null)MIS.target.cruise=MIS.cruise;
}
function showJobRoute(){
  MIS.parked=false;
  if(MIS.kind!=='chase'){
    var first=MIS.step===1,car=MIS.kind==='car';
    var point=first?MIS.from:car&&MIS.step===2?MIS.car:MIS.to;
    if(point)jobRoute(point.x,point.z,t(first?(car?'misGoPick':'misGoBag'):
      car?(MIS.step===2?'misGetIn':'misDeliver'):'misDropBag'));
  }
  if(MIS.message)jobText(MIS.message);
}
function jobPay(base,to,count){
  var district=MIS.distPay&&to?distAt(to.x,to.z):-1;
  var mult=district<0?1:DIST[district].pay;
  var bonus=Math.min(150,25*Math.floor(count/5));
  return {base:base,bonus:bonus,mult:mult,distPay:!!MIS.distPay,paid:Math.round(base*mult)+bonus};
}
function workBoard(){
  if(!jobAvailable())return;
  releaseControls();
  var count=G.jobs||0,pay=jobPay(MIS.pay,MIS.to,count+1);
  var head=local('شغل الشارع','Street jobs');
  var info=local('خلّصت ','Completed ')+count+'  ·  '+local('علاوة الشغل الجاي','Next bonus')+' <bdi>+$'+pay.bonus+'</bdi>';
  function back(){ $('menuBtn').click(); }
  function button(id,name){return '<button id="'+id+'">'+name+'</button>';}
  function panel(content){
    openOverlay('<section class="racePanel harborGrid workBoard" data-pause role="dialog" aria-labelledby="workTitle">'+
      '<div class="seaTitle"><h2 id="workTitle">'+head+'</h2><button id="workBack" class="x" aria-label="'+local('رجوع','Back')+'">×</button></div>'+
      '<div class="workSummary">'+info+'</div>'+content+'</section>');
    elOvCard.scrollTop=0;
    $('workBack').onclick=back;
  }
  function options(){
    return '<div class="seaOptions workModes">'+button('workAuto','')+button('workLeave',local('رجوع للشارع','Return to street'))+'</div>';
  }
  function wire(){
    var b=$('workAuto');
    function update(){
      b.textContent=local('شغل تلقائي','Auto jobs')+' · '+(autoWork?local('شغّال','On'):local('مقفول','Off'));
      b.setAttribute('aria-pressed',String(autoWork));
    }
    b.onclick=function(){
      autoWork=!autoWork;
      try{localStorage.setItem('belalCity.work.auto',autoWork?'on':'off');}catch(ignore){}
      update();
    };
    update();
    $('workLeave').onclick=closeOverlay;
  }
  function resume(){
    if(WP&&!WP.jobPin)clearWaypoint(true);
    showJobRoute();closeOverlay();
  }
  if(MIS.on){
    var stage=MIS.kind==='chase'?t('misClose'):MIS.step===1?t(MIS.kind==='car'?'misGoPick':'misGoBag'):
      MIS.kind==='pickup'?t('misDropBag'):MIS.step===2?t('misGetIn'):t('misDeliver');
    var clock=MIS.kind==='chase'||MIS.step===3||(MIS.kind==='pickup'&&MIS.step===2);
    var remaining=clock?' · '+Math.max(0,Math.ceil(MIS.limit-MIS.t))+local(' ث',' s'):'';
    var district=MIS.to?distAt(MIS.to.x,MIS.to.z):-1;
    var place=district<0?'':local(DIST[district].n,DIST[district].e)+' · ';
    panel('<div class="workNow"><strong>'+MIS.title+'</strong> <bdi>+$'+pay.paid+'</bdi><br>'+
      place+stage+remaining+'</div><div class="seaOptions">'+button('workResume',local('كمّل الشغل','Resume job'))+
      button('workStop',local('سيب الشغل','Drop job'))+'</div>'+options());
    $('workResume').onclick=resume;
    $('workStop').onclick=function(){
      panel('<p>'+local('تسيب الشغل الحالي من غير مكافأة وتختار غيره؟','Leave this job without a payout and pick another?')+
        '</p><div class="seaOptions">'+button('workStay',local('خليك في الشغل','Keep job'))+button('workDrop',local('سيبه','Drop it'))+'</div>');
      $('workStay').onclick=workBoard;
      $('workDrop').onclick=function(){misEnd(false,local('سيبت الشغل','Job dropped'));workBoard();};
    };
    wire();return;
  }
  var jobs=[
    ['car',local('وصّل عربية','Car delivery'),local('١٥٠ ثانية بعد الركوب','150 s from boarding'),350,
      'M5 15l3-7h16l3 7M3 15h26v9H3zM7 18h3m12 0h3M6 24v3m20-3v3'],
    ['pickup',local('هات الشنطة','Bag run'),local('٧٠ ثانية بعد الاستلام','70 s from pickup'),500,
      'M5 11h22v16H5zM11 11V6h10v5M5 16l11 4 11-4M16 19v3'],
    ['chase',local('لحّق العربية','Chase'),local('اقرب منها في ٩٠ ثانية','Catch it in 90 s'),450,
      'M4 16h5m14 0h5M16 4v5m0 14v5M16 6a10 10 0 1 1-.01 0M13 16h6m-3-3v6']
  ];
  var markup='<div class="workChoices">';
  jobs.forEach(function(j){
    markup+=button('work-'+j[0],'<span><svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+j[4]+'"/></svg>'+
      '<strong>'+j[1]+'</strong><small>'+j[2]+'</small><bdi>$'+j[3]+'</bdi></span>');
  });
  var note=WP?local('اختيار شغل هيغيّر الوجهة الحالية.','Starting a job replaces the current route.'):
    local('الأجر الأساسي بيتغيّر حسب حي التسليم. كل ٥ شغلانات بتزوّد العلاوة.','Delivery district affects pay. Bonus grows every five jobs.');
  panel(markup+'</div><p id="workNote" role="status">'+note+'</p>'+options());
  jobs.forEach(function(j){
    $('work-'+j[0]).onclick=function(){
      MIS.force=j[0];
      if(misStart()){closeOverlay();return;}
      $('workNote').textContent=local('مفيش هدف قريب. جرّب شغل تاني أو اتحرّك شوية.','No target nearby. Move a little or choose another job.');
    };
  });
  wire();
}
