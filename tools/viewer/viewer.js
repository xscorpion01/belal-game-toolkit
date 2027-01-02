// Offline shelf. The models and their fallback images are embedded at build time.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const entries = [
    ['rescue', 'لانش الإنقاذ', 'لانش بمحركين ومقاعد وأطواق نجاة للمهمات النهارية والليلية.'],
    ['jetski', 'جِت سكي', 'مركبة سباق العوّامات، ومعاها السائق بخوذة وسترة نجاة.'],
    ['liferaft', 'طوف النجاة', 'طوف مطاطي مع راكب بيرفع إيده عشان تشوفه من بعيد.'],
    ['beacon', 'العوّامة', 'علامة مسار مضيئة. كل عوّامتين بيحدّدوا بوابة في السباق.'],
    ['lookout', 'برج المراقبة', 'برج بسُلّم وسقف مفتوح الجوانب على جزر المارينا.'],
    ['cargo', 'الصندوق', 'صندوق شحن عايم. دوّر على الستة في الجولة البحرية.'],
    ['mawg', 'موج GT', 'عربية رياضية بجناح خلفي وجنوط دهبي على طريق الساحل.'],
    ['barq', 'برق 4×4', 'عربية دفع رباعي بكشّافات على السقف وعجلة احتياطية.'],
    ['coupe', 'الكوبيه', 'عربية صغيرة بمحورين وجنوط بتبان بوضوح من الجنب.'],
    ['taxi', 'التاكسي', 'تاكسي المدينة مع لافتة مميّزة على السقف.'],
    ['yacht', 'اليخت', 'يخت المارينا بكابينة وسارية على الكورنيش.'],
    ['sailboat', 'المركب الشراعي', 'مركب صغير بشراعين. ده أخفّ موديل في المجموعة.'],
    ['lighthouse', 'الفنار', 'فنار مخطط يحدّد مدخل المارينا على الساحل.'],
    ['ferris', 'عجلة الملاهي', 'عجلة كبيرة فيها ١٦ كابينة على الطريق الساحلي.'],
    ['pylon', 'برج الكوبري', 'البرج اللي شايل كابلات الكوبري على طريق الساحل.'],
    ['arch', 'بوابة السباق', 'قوس على خط السباق بألوان علم المربعات.'],
    ['palm', 'النخلة', 'نخلة بسعف بتشوفه من فوق ومن تحت.'],
    ['balloon', 'المنطاد', 'منطاد ملوّن بسلّة فوق طريق الصحرا.']
  ];
  const catalog = new Map(JSON.parse($('catalog').textContent).map(m => [m.name,m]));
  const items = entries.map(([id,label,desc]) => ({...catalog.get(id),label,desc}));
  const tabs = Array.from(document.querySelectorAll('nav button'));
  const canvas=$('object'), photo=$('photo'), rack=$('rack'), area=$('viewport');
  const number = new Intl.NumberFormat('ar-EG',{maximumFractionDigits:3});
  const fmt = n => number.format(n);
  const shot = item => 'data:image/webp;base64,' + item.webp;
  const touchPoints = new Map();
  let current=-1, category=-1, view, zoom=1, turning=false, frame=0, last=0;
  let startGap=0, startSize=1, pinching=false;

  try { view = BelalGarage.create(canvas); }
  catch { view = null; }
  function availability(enabled) {
    canvas.hidden=!enabled;
    photo.hidden=enabled;
    $('rotate').hidden=!enabled;
    $('notice').hidden=enabled;
    $('hint').firstElementChild.textContent=enabled?'اسحب لتدوير الموديل':'معاينة ثابتة مع إمكانية التنزيل';
    if (!enabled) spin(false);
  }
  function resize(factor) {
    zoom=Math.max(.75,Math.min(factor,2.35));
    canvas.style.transform=photo.style.transform='scale('+zoom+')';
    $('less').disabled=zoom<=.75;
    $('more').disabled=zoom>=2.35;
    $('center').setAttribute('aria-label','استعادة الحجم الأصلي، التكبير الحالي '+fmt(Math.round(100*zoom))+'٪');
  }
  function step(now) {
    if (!turning) return;
    if (last && now-last<32) {frame=requestAnimationFrame(step);return;}
    if (last) view.turn(Math.min(now-last,60)*.00072);
    last=now;
    frame=requestAnimationFrame(step);
  }
  function spin(on) {
    turning=on && !!view && !canvas.hidden;
    if (frame) cancelAnimationFrame(frame);
    frame=last=0;
    $('rotate').querySelector('use').setAttribute('href',turning?'#pause':'#play');
    $('rotate').querySelector('span').textContent=turning?'وقّف':'دوران';
    $('rotate').setAttribute('aria-pressed',String(turning));
    if (turning) frame=requestAnimationFrame(step);
  }
  // Track the garage renderer's default camera. Keep the model over the
  // turntable when rotating a phone or switching between a tower and a car.
  const shortNames={sailboat:'الشراعي',pylon:'البرج',ferris:'العجلة',lookout:'المراقبة',arch:'البوابة'};
  function align() {
    const stage=area.parentElement;
    const width=stage.clientWidth, height=stage.clientHeight;
    if (!width || !height || current<0) return;
    const sun=Math.min(width,height)*.057;
    $('sun').setAttribute('rx',sun*1000/width);
    $('sun').setAttribute('ry',sun*800/height);
    const [x,y,z]=items[current].size_xyz_m.split('x').map(Number);
    const radius=Math.hypot(x,z)*.5;
    const half=y*.5, angle=half>radius?.092:.247;
    const aspect=canvas.hidden?1.5:area.clientWidth/area.clientHeight;
    const limit=1.18*Math.max(radius/aspect,half*Math.cos(angle)+radius*Math.sin(angle));
    const base=.5+half*Math.cos(angle)/(2*limit);
    const drawHeight=canvas.hidden?Math.min(area.clientHeight,area.clientWidth/1.5):area.clientHeight;
    const top=height*.704-area.clientHeight*.5-drawHeight*(base-.5);
    area.style.top=Math.max(.10*height,Math.min(top,.288*height))+'px';
    for (const button of rack.children) {
      const id=button.dataset.model;
      const label=button.getAttribute('aria-label');
      button.lastChild.textContent=button.clientWidth<114 && shortNames[id]?shortNames[id]:label;
    }
  }
  window.addEventListener('resize',align);
  function renderShelf(group) {
    category=group;
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===group)));
    rack.textContent='';
    for (let i=group*6;i<group*6+6;i++) {
      const item=items[i];
      const button=document.createElement('button');
      const img=new Image();
      img.alt='';
      img.src=shot(item);
      img.draggable=false;
      button.dataset.model=item.name;
      const label=document.createElement('span');
      label.textContent=item.label;
      button.setAttribute('aria-label',item.label);
      button.append(img,label);
      button.addEventListener('click',()=>pick(i));
      rack.appendChild(button);
    }
  }
  function describe(item) {
    const size=item.size_xyz_m.split('x').map(Number);
    $('part').textContent=$('title').textContent=item.label;
    $('file').textContent=item.name+'.glb';
    $('desc').textContent=item.desc;
    const tall=size[1]>=Math.max(size[0],size[2]);
    const width=!tall&&size[0]>size[2];
    $('facts').textContent=[(tall?'ارتفاع ':width?'عرض ':'طول ')+fmt(+Math.max(...size).toFixed(2))+' م',
      fmt(item.tris)+' مثلث'].join('  ·  ');
    $('data').textContent='';
    const rows=[['العرض X',size[0]+' m'],['الارتفاع Y',size[1]+' m'],['الطول Z',size[2]+' m'],
      ['عدد المثلثات',String(item.tris)],['حجم الملف',(item.bytes/1024).toFixed(1)+' KiB']];
    for (const [label,value] of rows) {
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=label;
      dd.textContent=value;
      $('data').append(dt,dd);
    }
  }
  function pick(index) {
    current=(index+items.length)%items.length;
    const group=Math.floor(current/6), item=items[current];
    if (group!==category) renderShelf(group);
    Array.from(rack.children).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.model===item.name)));
    $('position').textContent=String(current+1).padStart(2,'0')+' / '+items.length;
    $('download').href='data:model/gltf-binary;base64,'+item.glb;
    $('download').download=item.name+'.glb';
    $('download').setAttribute('aria-label','تنزيل '+item.label+' بصيغة GLB');
    photo.src=shot(item);
    photo.alt=item.label;
    resize(1);
    describe(item);
    align();
    if (view && !canvas.hidden) view.show(item.name,item.name==='barq'?1:0);
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    availability(false);
    align();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    if (view) {
      availability(true);
      pick(current);
      view.draw();
    }
  });
  function gap() {
    const [a,b]=touchPoints.values();
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }
  area.addEventListener('pointerdown',event=>{
    spin(false);
    if (event.pointerType!=='touch') return;
    touchPoints.set(event.pointerId,event);
    if (touchPoints.size>=2) {
      pinching=true;
      startSize=zoom;
      startGap=gap();
      try {area.setPointerCapture(event.pointerId);} catch {}
    }
  },true);
  area.addEventListener('pointermove',event=>{
    if (!touchPoints.has(event.pointerId)) return;
    touchPoints.set(event.pointerId,event);
    if (pinching) {
      event.stopPropagation();
      if (touchPoints.size===2) resize(startSize*gap()/startGap);
    }
  },true);
  for (const name of ['pointerup','pointercancel']) {
    window.addEventListener(name,event=>{
      touchPoints.delete(event.pointerId);
      if (!touchPoints.size) pinching=false;
    },true);
  }
  area.addEventListener('wheel',event=>{
    if (event.ctrlKey) return;
    event.preventDefault();
    resize(zoom*Math.exp(-event.deltaY*.0015));
  },{passive:false});
  $('less').onclick=()=>resize(zoom-.25);
  $('more').onclick=()=>resize(zoom+.25);
  $('center').onclick=()=>resize(1);
  $('rotate').onclick=()=>spin(!turning);
  $('prev').onclick=()=>pick(current-1);
  $('next').onclick=()=>pick(current+1);
  $('info').onclick=()=>{
    spin(false);
    $('about').querySelector('details').open=false;
    $('about').showModal();
    $('about').scrollTop=0;
  };
  $('close').onclick=()=>$('about').close();
  tabs.forEach((tab,i)=>tab.onclick=()=>{if (i!==category) pick(i*6);});
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      spin(false);
      touchPoints.clear();
      pinching=false;
    }
  });
  document.addEventListener('keydown',event=>{
    if ($('about').open || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key==='PageDown' || event.key==='PageUp') {
      event.preventDefault();
      pick(current+(event.key==='PageDown'?1:-1));
    }
  });
  availability(!!view);
  pick(0);
})();
