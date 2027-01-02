/* ============================ labels ============================ */
var lbls=[];
function buildLabels(){
  var box=$('labels');
  function mk(cls,txt,obj,prop,skin){
    var e=document.createElement('div');e.className='lbl '+(skin||cls);box.appendChild(e);
    lbls.push({el:e,obj:obj,x:obj.lx,y:obj.ly,z:obj.lz,kind:cls});
    return e;
  }
  if(typeof hospital!=='undefined'&&hospital)mk('hosp',t('hospital'),hospital);
  if(typeof POLICE_AT!=='undefined'&&POLICE_AT)mk('police',t('policeStation'),{x:POLICE_AT.x,z:POLICE_AT.z,lx:POLICE_AT.x,ly:6.4,lz:POLICE_AT.z});
  if(typeof WATER_AT!=='undefined'&&WATER_AT)mk('water',t('waterTower'),{x:WATER_AT.x,z:WATER_AT.z,lx:WATER_AT.x,ly:23.6,lz:WATER_AT.z});
  /* the label over a shop follows its dot: pink for a shop, pale yellow for a hypermarket, so the
     sign and the map never disagree about what a building is */
  for(var i=0;i<shops.length;i++)mk('shop',t(shops[i].key),shops[i],null,shops[i].key==='hypermarket'?'hyper':'shop');
  for(var j=0;j<houses.length;j++)mk('house',t('forSale')+' $'+houses[j].price,houses[j]);
  for(var k=0;k<jobs.length;k++)mk('job',t(JOB_INFO[jobs[k].key].name),jobs[k]);
  for(var q2=0;q2<mosques.length;q2++)mk('mosque',SVG.mosque+t('mosque'),mosques[q2]);
  for(var p3=0;p3<PT.length;p3++){mk('job',ptName(PT[p3].pt)+' · $'+PT[p3].fare,PT[p3]);lbls[lbls.length-1].kind='pt';}
  for(var a3=0;a3<apartments.length;a3++){mk('house',t('apartment')+' · $2,000+',apartments[a3]);lbls[lbls.length-1].kind='apt';}
  var te=document.createElement('div');te.className='lbl you';te.textContent=t('you');box.appendChild(te);
  lbls.push({el:te,obj:null,kind:'you'});
}
function refreshLabels(){
  for(var z0=0;z0<lbls.length;z0++)lbls[z0].w=undefined;
  hudT=0;
  var si=0,hi=0,ji=0,pi=0;
  for(var i=0;i<lbls.length;i++){
    var L=lbls[i];
    if(L.kind==='shop')L.el.textContent=t(shops[si++].key);
    else if(L.kind==='house')L.el.textContent=t('forSale')+' $'+houses[hi++].price;
    else if(L.kind==='job')L.el.textContent=t(JOB_INFO[jobs[ji++].key].name);
    else if(L.kind==='hosp')L.el.textContent=t('hospital');
    else if(L.kind==='police')L.el.textContent=t('policeStation');
    else if(L.kind==='water')L.el.textContent=t('waterTower');
    else if(L.kind==='mosque')L.el.innerHTML=SVG.mosque+t('mosque');
    else if(L.kind==='apt')L.el.textContent=t('apartment')+' · $2,000+';
    else if(L.kind==='pt'){var ppx=PT[pi++];L.el.textContent=ptName(ppx.pt)+' · $'+ppx.fare;L.x=ppx.x;L.y=3.0;L.z=ppx.z;}
  }
}
var pj=[0,0,0];
function projPt(x,y,z){
  var m=vp;
  var a=m[0]*x+m[4]*y+m[8]*z+m[12];
  var b=m[1]*x+m[5]*y+m[9]*z+m[13];
  var w=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(w<=0.05)return false;
  pj[0]=(a/w*0.5+0.5)*cssW; pj[1]=(1-(b/w*0.5+0.5))*cssH; pj[2]=w;
  return true;
}
/* HUD keep-out: the label pills must never slide under the money bar, the map, the chip
   column or the button pads. Re-measured every 20 frames so a language or layout change
   is picked up without a layout read on every single frame. */
var hudRects=[],hudT=0;
function hudBoxes(){
  var sel=['#mapWrap','#chipGrid','#menuBtn','#driveMeter','#drvL','#drvR','#musicBtn','#navArrow','#rideAction','#topLeft','#topright','#wpChip','#prayer','#fps','#acts','#dpad','#hint','#task','#roomChip','#wpnChip','#stars'];
  hudRects=[];
  for(var i=0;i<sel.length;i++){
    var el=document.querySelector(sel[i]);
    if(!el)continue;
    var st=getComputedStyle(el);
    if(st.display==='none'||st.visibility==='hidden'||st.opacity==='0')continue;
    var r=el.getBoundingClientRect();
    if(r.width<2||r.height<2)continue;
    hudRects.push({x0:r.left-5,x1:r.right+5,y0:r.top-5,y1:r.bottom+5});
  }
}
/* the top strip belongs to the HUD: the mission line and the navigate chip live there, and a
   shop sign that renders behind them shows up as a pill with its text cut off by the chip. the
   band is measured from the chips themselves, so it follows whatever is on screen. */
function hudTopBand(){
  var b=0;
  var ids=['task','navArrow'];
  for(var i=0;i<ids.length;i++){
    var e=document.getElementById(ids[i]);
    if(!e||e.classList.contains('hide'))continue;
    var r=e.getBoundingClientRect();
    if(r.height>0&&r.bottom>b)b=r.bottom;
  }
  return b+6;
}
function updateLabels(){
  /* Screen-space label placement. Labels used to pile up on top of each other into one
     unreadable blob of pills, so now they are placed nearest-first and any label whose box
     would touch one already placed this frame is dropped (it comes back when it clears).
     Four at a time, fading out with distance, and never stacked. */
  var MAXL=P.car?2:4;
  var band=hudTopBand();
  var list=[];
  var i,L;
  for(i=0;i<lbls.length;i++){
    L=lbls[i];
    var x,y,z;
    if(L.kind==='you'){
      /* his own nameplate sat straight on top of the exit sign indoors. inside there is
         nothing to find yourself among, so it stays off; outdoors it rides higher. */
      if(INDOOR){if(L.el.style.display!=='none')L.el.style.display='none';continue;}
      /* in a car the nameplate sits exactly on the road he is trying to read, and he is not
         looking for himself: it comes off the driving view entirely. */
      var driving=P.car||(function(){var d=document.getElementById('drvR');return !!(d&&!d.classList.contains('hide'));})();
      if(driving||WP){if(L.el.style.display!=='none')L.el.style.display='none';continue;}
      x=P.x;y=P.y+2.62;z=P.z;
    }else{x=L.x;y=L.y;z=L.z;}
    var dist=Math.hypot(x-cam.ex,y-cam.ey,z-cam.ez);
    if(dist>110||!projPt(x,y,z)||pj[0]<-40||pj[0]>cssW+40||pj[1]<-30||pj[1]>cssH+30){
      if(L.el.style.display!=='none')L.el.style.display='none';
      continue;
    }
    L._sx=pj[0];L._sy=pj[1];L._d=dist;
    list.push(L);
  }
  /* the nameplate used to sort first and skip every clash and edge test, so nothing could ever
     push it out of the way. it is a label like any other now. */
  list.sort(function(a,b){ return a._d-b._d; });
  if(--hudT<=0){hudT=20;hudBoxes();}
  var boxes=[],shown=0;
  for(i=0;i<list.length;i++){
    L=list[i];
    var isYou=(L.kind==='you');
    if(shown>=MAXL){if(L.el.style.display!=='none')L.el.style.display='none';continue;}
    if(L.w===undefined){
      L.el.style.display='block';
      L.w=L.el.offsetWidth||64;L.h=L.el.offsetHeight||22;
    }
    var hw2=L.w*0.5+4, hh2=L.h*0.5+3;
    var x0=L._sx-hw2,x1=L._sx+hw2,y0=L._sy-hh2,y1=L._sy+hh2;
    /* a pill that hangs off the screen edge is as unreadable as one under another pill */
    if((x0<4||x1>cssW-4||y0<4||y1>cssH-4||y0<band)){
      if(L.el.style.display!=='none')L.el.style.display='none';continue;
    }
    var clash=false,b2,B;
    for(b2=0;b2<hudRects.length;b2++){
      B=hudRects[b2];
      if(x0<B.x1&&x1>B.x0&&y0<B.y1&&y1>B.y0){clash=true;break;}
    }
    for(b2=0;!clash&&b2<boxes.length;b2++){
      B=boxes[b2];
      if(x0<B.x1&&x1>B.x0&&y0<B.y1&&y1>B.y0){clash=true;break;}
    }
    if(clash&&!isYou){if(L.el.style.display!=='none')L.el.style.display='none';continue;}
    boxes.push({x0:x0,x1:x1,y0:y0,y1:y1});
    L.el.style.display='block';
    L.el.style.transform='translate('+L._sx.toFixed(1)+'px,'+L._sy.toFixed(1)+'px) translate(-50%,-50%)';
    var op=1;
    if(L._d>70)op=Math.max(0.4,1-(L._d-70)/55);
    L.el.style.opacity=op.toFixed(2);
    if(!isYou)shown++;
  }
}

