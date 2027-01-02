/* Boat handling, rescue jobs and the jet course. Metres in the default
   Corniche frame. A larger test city translates this frame in the renderer. */
(function(root){
  'use strict';
  const {sin,cos,hypot,atan2}=Math;
  const limit=(x,l,h)=>Math.max(l,Math.min(h,x));
  const turn=a=>atan2(sin(a),cos(a));
  const at=(x,z)=>({x,z});
  const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const berth=at(536,-302);
  const bounds={west:510,east:906,south:-422,north:422};
  const islands=[
    {x:706,z:0,r:29},{x:794,z:-324,r:36},{x:797,z:208,r:33},
    {x:610,z:-398,r:17},{x:549,z:360,r:21}
  ];
  const moored=[
    {x:520,z:-234,a:-.6},{x:522,z:84,a:.4},{x:630,z:-222,a:1.12},
    {x:762,z:174,a:-.75},{x:825,z:-273,a:.41},{x:731,z:330,a:1.7}
  ];
  const pillars=[532.5,572.5,612.5,652.5].map(x=>({x,z:0,r:1.87}));
  const obstacles=islands.concat(pillars,moored.map(p=>({x:p.x,z:p.z,r:7.7})),
    [{x:513,z:-322,r:10},{x:521,z:-322,r:6}]);
  const packages=[at(652,-345),at(859,-247),at(820,72),at(868,310),at(627,368),at(553,52)];
  const all=(1<<packages.length)-1;
  const routes=[
    {id:'aid',prize:150,hour:10.4,stops:[at(559,-145),at(705,-194),berth]},
    {id:'buoys',prize:180,hour:17.08,stops:[
      at(553,-205),at(608,-123),at(592,-22),at(589,80),
      at(666,171),at(675,270),at(785,308),at(867,226),at(842,117),
      at(786,45),at(772,-59),at(710,-142),at(664,-259),berth
    ]},
    {id:'night',prize:270,hour:21.5,stops:[at(552,-80),at(552,163),at(675,313),berth]},
    {id:'tour',prize:45,hour:14.6,stops:[]}
  ];
  const fuel=(value,max)=>Number.isFinite(value)&&value>=0&&value<=max?value:0;
  function allowed(record,i){return !!routes[i]&&(i!==1||!!record.best[0]);}
  function count(mask){let n=0; for(let i=mask&all;i;i&=i-1)n++;return n;}
  function validSave(s,i){
    if(!s||!Number.isFinite(s.x)||!Number.isFinite(s.z)||!Number.isFinite(s.yaw)||
      s.x<bounds.west||s.x>bounds.east||s.z<bounds.south||s.z>bounds.north||
      obstacles.some(p=>distance(p,s)<p.r+.4)||!Number.isInteger(s.next)||s.next<0||
      s.next>=Math.max(1,routes[i].stops.length)||!Number.isFinite(s.time)||s.time<0||
      (s.next>0&&s.time<=0))return null;
    return {x:s.x,z:s.z,yaw:turn(s.yaw),next:s.next,time:s.time,
      hits:Math.floor(fuel(s.hits,999)),perfect:Math.floor(fuel(s.perfect,s.next)),jet:!!s.jet,assist:s.assist!==false};
  }
  function read(saved){
    const src=saved||{};
    const best=[0,1,2].map(i=>fuel(src.best&&src.best[i],1e7));
    const record={best,mask:Number.isInteger(src.mask)?src.mask&all:0,saves:[]};
    record.saves=routes.map((_,i)=>allowed(record,i)?validSave(src.saves&&src.saves[i],i):null);
    return record;
  }
  function checkpoint(record,r){
    if(!r)return;
    record.saves[r.i]=!r.done&&r.time>0?{
      x:r.x,z:r.z,yaw:r.yaw,time:r.time,next:r.next,hits:r.hits,perfect:r.perfect,jet:r.jet,assist:r.assist
    }:null;
  }
  function begin(i,record,resume,useJet){
    if(!allowed(record,i))return null;
    const route=routes[i],dest=route.stops[0]||packages[0];
    const s=resume&&record.saves[i],jet=i===1||(i===3&&record.best[0]>0&&!!useJet);
    const r={i,route,jet,x:s?s.x:berth.x,z:s?s.z:berth.z,
      yaw:s?s.yaw:atan2(dest.x-berth.x,dest.z-berth.z),v:0,drift:0,rate:0,lean:0,
      elapsed:0,time:s?s.time:0,next:s?s.next:0,hits:s?s.hits:0,perfect:s?s.perfect:0,boost:0,hold:0,cool:0,
      ready:!s,done:false,claimed:false,mask:record.mask,assist:s?s.assist:i===0,chosen:-1};
    if(i===1){
      r.rivals=[competitor(r,0),competitor(r,1)];
      r.rivalStep=0;
      advanceRivals(r);
    }
    return r;
  }
  function target(r){
    if(r.i!==3)return r.route.stops[r.next]||null;
    if(r.chosen>=0&&!(r.mask&(1<<r.chosen)))return packages[r.chosen];
    r.chosen=-1;
    let min=Infinity;
    packages.forEach((p,i)=>{
      if(r.mask&(1<<i))return;
      const d=distance(p,r);
      if(d<min){min=d;r.chosen=i;}
    });
    return packages[r.chosen]||null;
  }

  // Select a clear tangent round an island, piling or anchored yacht.
  // Only steering is assisted. Throttle and braking stay with the player.
  function bearing(r,p){
    if(!p)return r.yaw;
    const dx=p.x-r.x,dz=p.z-r.z,len=hypot(dx,dz)||1;
    const direct=atan2(dx,dz);
    let aim=direct,first=len;
    for(const o of obstacles){
      const ox=o.x-r.x,oz=o.z-r.z,along=(ox*dx+oz*dz)/len;
      const side=(ox*dz-oz*dx)/len;
      const clear=o.r+(r.jet?6:7);
      if(along<-.01||along>first||Math.abs(side)>=clear)continue;
      if(distance(p,o)<clear&&along>len-1)continue;
      first=along;
      const offset=Math.asin(Math.min(1,clear/Math.max(.01,hypot(ox,oz))));
      aim=atan2(ox,oz)+(side<0?1:-1)*(offset+.09);
    }
    return aim;
  }
  function avoid(r){
    let impact=0;
    const push=(nx,nz,penetration)=>{
      r.x+=nx*penetration;r.z+=nz*penetration;
      const dot=nx*sin(r.yaw)+nz*cos(r.yaw);
      const speed=-(dot*r.v+(nx*cos(r.yaw)-nz*sin(r.yaw))*r.drift);
      if(speed>0){
        impact=Math.max(impact,speed);
        r.v+=dot*speed*1.08;
        r.drift+=(nx*cos(r.yaw)-nz*sin(r.yaw))*speed*.85;
      }
    };
    if(r.x<bounds.west)push(1,0,bounds.west-r.x);
    if(r.x>bounds.east)push(-1,0,r.x-bounds.east);
    if(r.z<bounds.south)push(0,1,bounds.south-r.z);
    if(r.z>bounds.north)push(0,-1,r.z-bounds.north);
    for(const o of obstacles){
      const dx=r.x-o.x,dz=r.z-o.z,d=hypot(dx,dz);
      const radius=o.r+(r.jet?1.85:3.59);
      if(d<radius)push(d?dx/d:1,d?dz/d:0,radius-d);
    }
    r.x=limit(r.x,bounds.west,bounds.east);
    r.z=limit(r.z,bounds.south,bounds.north);
    if(impact>3&&r.cool<=0){r.hits++;r.cool=1.12;return true;}
    return false;
  }
  const needsStop=r=>r.i===0||r.i===2;
  const radius=r=>needsStop(r)?13:r.i===3?8:12;
  const holdTime=r=>target(r)===berth?.68:1.48;
  // Crossing the rendered line between the two buoys counts, grazing
  // the approach circle does not. A missed gate can be retaken from either side.
  function gateCrossed(r,x,z){
    const p=target(r),a=r.next?r.route.stops[r.next-1]:berth;
    const dx=p.x-a.x,dz=p.z-a.z;
    const before=(x-p.x)*dx+(z-p.z)*dz,after=(r.x-p.x)*dx+(r.z-p.z)*dz;
    if((before<0)===(after<0))return false;
    const t=before/(before-after);
    const gap=hypot(x+t*(r.x-x)-p.x,z+t*(r.z-z)-p.z);
    if(gap>radius(r))return false;
    if(gap<=2.75){
      r.perfect++;
      if(r.next+1<r.route.stops.length)r.boost=1.86;
    }
    return true;
  }
  function substep(r,keys,h){
    const oldX=r.x,oldZ=r.z;
    const p=target(r),d=p?distance(r,p):Infinity;
    let steer=limit(keys.steer||0,-1,1);
    let gas=limit(keys.gas||0,0,1);
    let brake=keys.brake;
    const assist=r.assist&&p&&!steer;
    r.boost=Math.max(0,r.boost-h);
    const speed=r.jet?32+8*Math.min(1,r.boost*2):23;
    const maxRate=(r.jet?2.56:1.92)/(1+Math.abs(r.v)*.025);
    if(assist){
      const a=turn(bearing(r,p)-r.yaw);
      steer=limit(a*2.24,-1,1);
      if(Math.abs(a)>1.05)gas*=.15;
      if(Math.abs(a)>1.45&&r.v>7)brake=true;
      if(needsStop(r)&&d<9+Math.max(0,r.v)*.13+r.v*r.v/32)brake=true;
    }
    const blend=1-Math.exp(-h*(r.jet?8:6.6));
    r.rate+=(steer*maxRate-r.rate)*blend;
    r.lean+=(-r.rate*r.v*.011-r.lean)*blend;
    r.yaw=turn(r.yaw+r.rate*h);
    // Water drag and the inertia of the stern preserve a little sideslip
    // without tying the turning circle to the device's display rate.
    const v=r.v,drag=(r.jet?.51:.47)*v+v*Math.abs(v)*.009;
    if(brake){
      r.v=Math.sign(v)*Math.max(0,Math.abs(v)-h*(r.jet?27:19));
    }else{
      r.v=limit(v+h*(gas*speed*(r.jet?.80:.68)-drag-Math.abs(r.rate)*v*.13),-4,speed);
      if(!gas&&Math.abs(r.v)<.14)r.v=0;
    }
    r.drift+=(-r.rate*v*.65-r.drift*(brake?7:4.6))*h;
    r.x+=h*(sin(r.yaw)*r.v+cos(r.yaw)*r.drift);
    r.z+=h*(cos(r.yaw)*r.v-sin(r.yaw)*r.drift);
    r.cool=Math.max(0,r.cool-h);
    const hit=avoid(r);
    if(r.i===3){
      // Collect any package, even if another one is selected on the compass.
      for(let i=0;i<packages.length;i++){
        if(!(r.mask&(1<<i))&&distance(r,packages[i])<=radius(r)){
          r.mask|=1<<i;r.chosen=-1;
          return 'parcel';
        }
      }
      if(r.chosen>=0&&distance(r,packages[r.chosen])>70&&!r.assist)r.chosen=-1;
    }else if(r.i===1?gateCrossed(r,oldX,oldZ):distance(r,p)<=radius(r)){
      if(needsStop(r)){
        // Assistance brings us alongside, but people only board after
        // the captain consciously drops the anchor inside the safe zone.
        r.hold=keys.brake&&Math.abs(r.v)<=2.5&&Math.abs(r.drift)<2?r.hold+h:0;
        if(r.hold<holdTime(r))return null;
      }
      r.hold=0;r.next++;
      if(r.next===r.route.stops.length){
        r.done=true;r.v=0;r.drift=0;r.rate=0;
        return 'finish';
      }
      return needsStop(r)?'rescue':'gate';
    }else r.hold=0;
    return hit?'impact':null;
  }
  // Both competitors steer through the same physical gates. Their lines
  // are offset across the width of the gate rather than down the course.
  const lanes=[-1,1].map(side=>routes[1].stops.map((p,i)=>{
    const prev=i?routes[1].stops[i-1]:berth,d=distance(p,prev);
    const offset=side<0&&[1,4,7,8,11,12].includes(i)?2.37:
      (side<0?4.618:5.679)+.81*sin(i*1.75);
    return at(p.x+side*(p.z-prev.z)*offset/d,p.z-side*(p.x-prev.x)*offset/d);
  }));
  function competitor(r,k){
    const side=k===0?-1:1;
    const a=atan2(r.route.stops[0].x-berth.x,r.route.stops[0].z-berth.z);
    return {i:1,jet:true,route:r.route,side,path:lanes[k],yaw:a,assist:false,
      x:berth.x+side*5.55*cos(a)+2.717*sin(a),z:berth.z-side*5.55*sin(a)+2.717*cos(a),
      v:0,drift:0,rate:0,lean:0,cool:0,boost:0,perfect:0,hits:0,next:0,time:0,done:false};
  }
  function advanceRivals(r){
    // A fixed 60 Hz for both pilots reproduces the same field after a
    // saved run resumes, without persisting any second set of coordinates.
    const end=Math.floor(Math.min(70,r.time)*60+1e-7);
    while(r.rivalStep<end){
      for(const q of r.rivals){
        if(q.done)continue;
        const angle=turn(bearing(q,q.path[q.next])-q.yaw);
        const gas=q.next?(q.side<0?1:.845)+.046*cos(q.time*1.1+q.side):(q.side<0?1:.944);
        const input={steer:angle*2.3,gas};
        for(let j=0;j<2&&!q.done;j++){
          q.time+=1/120;
          substep(q,input,1/120);
        }
      }
      r.rivalStep++;
    }
    r.rank=1;
    const p=target(r);
    for(const q of r.rivals){
      if(q.done?r.time>q.time:q.next>r.next||(q.next===r.next&&p&&distance(q,p)<distance(r,p)))r.rank++;
    }
  }
  function tick(r,keys,dt){
    if(!r||r.done||!Number.isFinite(dt)||dt<=0)return null;
    const steps=Math.ceil(Math.min(dt,.1)*120),h=Math.min(dt,.1)/steps;
    let event=null;
    // The field remains parked after loading a saved race, until the
    // player actually touches a control, including the anchor at a pickup.
    if(!r.ready){
      if(!(keys.gas||keys.steer||keys.brake)){r.elapsed+=h*steps;return null;}
      r.ready=true;
    }
    for(let i=0;i<steps;i++){
      r.elapsed+=h;
      if(r.time||keys.gas||Math.abs(r.v)>.1)r.time+=h;
      const result=substep(r,keys,h);
      if(result){
        if(!event||result!=='impact')event=result;
        if(r.done)break;
      }
    }
    if(r.rivals)advanceRivals(r);
    return event;
  }
  function settle(record,r){
    if(r.i===3){
      const fresh=r.mask&~record.mask&all;
      record.mask|=fresh;
      if(!fresh)return null;
      return {reward:r.route.prize*count(fresh),gold:record.mask===all};
    }
    if(!r.done||r.claimed||!(r.time>0)||r.next!==r.route.stops.length)return null;
    r.claimed=true;
    const previous=record.best[r.i],best=!previous||r.time<previous;
    if(best)record.best[r.i]=r.time;
    record.saves[r.i]=null;
    const clean=!r.hits;
    const podium=r.i===1?(3-r.rank)*30:0;
    return {best,previous,clean,podium,reward:r.route.prize+(clean?40:0)+podium,unlock:r.i===0&&!previous};
  }
  root.BelalMarina={read,begin,checkpoint,tick,settle,target,bearing,allowed,count,routes,packages,
    berth,obstacles,bounds,islands,moored,pillars,all,needsStop,radius,holdTime,distance,turn};
})(typeof window==='undefined'?module.exports:window);
