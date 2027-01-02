/* A local code can be copied between Android packages without a server.
   Import happens only from the title, before any live session can save. */
try{BelalTransfer.recover(localStorage);}catch(ignore){}
function transferTrial(id,record){
  var path=BelalRally.tracks[id];
  return !!(path&&BelalTrial.read({id:id,length:path.length},record));
}
function transferSummary(data){
  var out=[],story=data.v1,free=data['free.v1'];
  if(story)out.push(local('القصة','Story')+' $'+Math.floor(story.money));
  if(free){
    out.push(local('الجولة','Free drive')+' $'+Math.floor(free.money===undefined?START_MONEY:free.money));
    if(free.shift)out.push(local('مشوار مفتوح','Active ride'));
    var sea=BelalMarina.read(free.marina);
    if(sea.mask||sea.best.some(Boolean)||sea.saves.some(Boolean))
      out.push(local('المارينا','Marina')+' · '+BelalMarina.count(sea.mask)+'/6 '+local('صناديق','crates'));
    if(sea.saves[0])out.push(local('إنقاذ النهار','Day rescue')+' '+sea.saves[0].next+'/2');
    if(sea.saves[1])out.push(local('البوابات','Gates')+' '+sea.saves[1].next+'/14');
    if(sea.saves[2])out.push(local('إنقاذ الليل','Night rescue')+' '+sea.saves[2].next+'/3');
  }
  if(data.extras){
    var lanterns=data.extras.lanterns;
    if(lanterns.free)out.push(local('فوانيس الجولة','Free drive lanterns')+' '+lanterns.free.length+'/30');
    if(lanterns.story)out.push(local('فوانيس القصة','Story lanterns')+' '+lanterns.story.length+'/30');
    if(data.extras.gold)out.push(local('الدهان الدهبي','Gold paint'));
  }
  if(data.paint!==undefined)out.push(local('لون العربية','Paint'));
  if(data['corniche.time'])out.push(local('تحدّي الكورنيش','Sprint'));
  var n=Object.keys(data).filter(function(k){return k.indexOf('trial.')===0;}).length;
  if(n)out.push(local('ضد الساعة','Time trials')+' × '+n);
  return out.join('   •   ');
}
function refreshCollectibles(storage){
  var saved=JSON.parse(storage.getItem(XTKEY)||'{}')||{};
  var lanterns=saved.lanterns||{};
  for(var i=0;i<2;i++){
    var mode=i?'story':'free',ids=lanterns[mode];
    XTRA.lanterns[mode]=Array.isArray(ids)?ids.filter(function(n,j,a){
      return Number.isInteger(n)&&n>=0&&n<30&&a.indexOf(n)===j;
    }):[];
  }
  XTRA.gold=saved.gold===true;
  if(!XTRA.gold&&LAN.paintAdded){
    BelalModels.paints.pop();LAN.paintAdded=false;
  }
  lanternPaint();
}
function transferClose(){
  document.body.classList.remove('transferring');
  elOverlay.classList.remove('pasteSave');
  closeOverlay();launchLabels();
  $('transferBtn').focus();
}
function showTransfer(){
  if(started||starting||building)return;
  var store,progress,code='';
  try{
    store=localStorage;
    progress=BelalTransfer.read(store);
    if(Object.keys(progress).length)code=BelalTransfer.encode(progress,transferTrial);
  }catch(e){progress=null;}
  function button(id,label){
    return '<button id="'+id+'">'+label+'</button>';
  }
  function dialog(title,text,body){
    document.body.classList.add('transferring');
    openOverlay('<section class="racePanel harborGrid transferBox" data-pause role="dialog" aria-modal="true" aria-labelledby="transferTitle">'+
      '<div class="seaTitle"><h2 id="transferTitle">'+title+'</h2><button id="transferClose" class="x" aria-label="'+local('رجوع','Back')+'">×</button></div>'+
      '<div id="transferInfo"></div>'+body+'<p id="transferStatus" role="status"></p></section>');
    elOverlay.classList.toggle('pasteSave',!!$('transferReview'));
    $('transferInfo').textContent=text;
    $('transferClose').onclick=transferClose;
    elOvCard.scrollTop=0;
  }
  function notice(text){if($('transferStatus'))$('transferStatus').textContent=text;}
  function field(locked){
    return '<textarea dir="ltr" spellcheck="false" autocapitalize="none" autocomplete="off" id="transferCode" maxlength="393216" '+
      (locked?'readonly ':'')+'aria-label="'+local('كود الحفظ','Save code')+'" placeholder="BELAL1.…"></textarea>';
  }
  function choices(a,b){return '<div class="seaOptions">'+a+b+'</div>';}
  function select(){
    var input=$('transferCode');
    input.focus();input.select();input.setSelectionRange(0,input.value.length);
  }
  function home(){
    var empty=local('لسه مفيش تقدّم محفوظ. تقدر تستورد كود من نسخة تانية.','No progress yet. You can import a code from another copy.');
    dialog(local('نقل الحفظ','Transfer save'),code?transferSummary(progress):progress?empty:
      local('تعذّرت قراءة الحفظ الحالي.','Could not read the current save.'),
      (code?field(true):'')+choices(code?button('transferCopy',local('انسخ الكود','Copy code')):'',
        button('transferPaste',local('استيراد كود','Import code'))));
    $('transferPaste').onclick=enter;
    if(!code)return;
    $('transferCode').value=code;
    $('transferCode').onclick=select;
    notice(local('انسخه والصقه في النسخة التانية. احتفظ بالكود لنفسك.','Paste this into your other copy. Keep your code private.'));
    $('transferCopy').onclick=function(){
      select();
      var copied=false;
      try{copied=document.execCommand('copy');}catch(ignore){}
      notice(copied?local('اتنسخ. افتح «نقل الحفظ» في النسخة التانية.','Copied. Open Transfer save in the other copy.'):
        local('الكود متحدّد. دوس ضغطة طويلة واختار نسخ.','The code is selected. Long press and choose Copy.'));
    };
  }
  function enter(){
    dialog(local('الصق كود الحفظ','Paste save code'),
      local('الصق كود الحفظ اللي نسخته من اللعبة.','Paste the save code you copied from the game.'),
      field(false)+choices(button('transferReview',local('راجع التقدّم','Review progress')),
        button('transferBack',local('رجوع','Back'))));
    $('transferBack').onclick=home;
    // Landscape WebViews can cover most of the page with the keyboard.
    // Dismiss it after a paste, leaving review and import as separate actions.
    var fieldEl=$('transferCode');
    fieldEl.oninput=function(e){
      if(e.inputType==='insertFromPaste'||(e.data&&e.data.length>12))fieldEl.blur();
    };
    $('transferReview').onclick=function(){
      var text=$('transferCode').value;
      var incoming;
      try{incoming=BelalTransfer.decode(text,transferTrial);}
      catch(e){notice(local('الكود ناقص أو مش صالح. انسخه بالكامل.','Invalid or incomplete code. Copy it in full.'));return;}
      dialog(local('تأكيد نقل الحفظ','Confirm transfer'),transferSummary(incoming),
        '<p>'+local('الاستيراد هيستبدل التقدّم المعروض بس. تقدر تتراجع قبل ما تقفل نافذة النقل.',
          'Only the progress listed above will be replaced. You can undo before closing this window.')+'</p>'+
        choices(button('transferApply',local('استورد الحفظ','Import save')),button('transferCancel',local('إلغاء','Cancel'))));
      $('transferCancel').onclick=home;
      $('transferApply').onclick=function(){
        var undo;
        try{undo=BelalTransfer.importCode(store,text,transferTrial);if(incoming.extras)refreshCollectibles(store);}
        catch(e){notice(local('تعذّر نقل الحفظ. راجع المساحة المتاحة.','Could not import. Check your free storage.'));return;}
        dialog(local('تم نقل الحفظ','Save imported'),transferSummary(incoming),
          choices(button('transferDone',local('تم','Done')),button('transferUndo',local('تراجع','Undo'))));
        $('transferDone').onclick=transferClose;
        $('transferUndo').onclick=function(){
          try{undo();if(incoming.extras)refreshCollectibles(store);home();notice(local('رجّعنا حفظك السابق.','Previous save restored.'));}
          catch(e){notice(local('الحفظ اتغيّر. تعذّر التراجع.','Save changed. Undo unavailable.'));}
        };
      };
    };
  }
  home();
}
$('transferBtn').onclick=showTransfer;
