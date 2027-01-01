/* Street rallies. The renderer and the racing line use the same road samples.
   s = distance along the road in metres. lane = metres right of its centre. */
const BelalRally = (() => {
  'use strict';
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const tracks=[
    {length:1680, night:false, name:['رالي الأهرامات','Pyramid rally'],
      angles:[0,0,.57,.3,-.53,-.48,.39,.09,-.56,-.27,.59,.33,-.22,0,0],
      pads:[0,4,-3,3.6,-4,1,4,-3,3.4,0]},
    {length:2160, night:true, name:['ليلة الجيزة','Giza by night'],
      angles:[0,0,-.64,-.57,.48,.14,-.49,.28,.53,-.56,-.2,.58,-.23,-.54,.07,.53,-.15,0,0],
      pads:[-3,3.5,0,-4,4,-2,-4,3,0,-3.6,4,-3,0]},
    {length:2400,night:false,coast:true,name:['طريق الساحل','Coast road'],
      // Two straight spans leave room for the stay cables. Easing the
      // approach keeps the entry to the bridge visible on small screens.
      angles:[0,0,-.29,-.29,-.29,-.29,.22,.54,-.33,-.48,.2,.43,-.26,-.26,-.26,.42,.21,-.51,-.17,0,0],
      pads:[0,-3.9,-1,3.8,0,-3.6,3.5,-2.1,-3.6,3.9,1,-3.7,3.6,0,-2.6]}
  ];
  const vehicles=['coupe','barq','mawg'];
  function unlocked(name,table){
    if(name==='coupe')return true;
    const progress=records(table);
    return name==='barq'?progress.some(r=>r.best):name==='mawg'&&progress.every(r=>r.best);
  }
  function selected(slot,table){
    const name=slot&&(slot.vehicle||(slot.barq?'barq':'coupe'));
    return unlocked(name,table)?name:'coupe';
  }
  function road(id){
    const track=tracks[id];
    const angle=(s)=>{
      const u=clamp(s/120,0,track.angles.length-1.000001);
      const i=Math.floor(u);
      return mix(track.angles[i],track.angles[i+1],.5-.5*Math.cos(Math.PI*(u-i)));
    };
    const elevation=s=>track.coast?2.3+1.5*Math.sin(s*.011)+.48*Math.sin(s*.026)
      +6.8*Math.exp(-Math.pow((s-416)/152,2))+5.6*Math.exp(-Math.pow((s-1555)/118,2)):
      Math.sin(s*.013)*3.1+Math.sin(s*.031)*.95+(id?Math.sin(s*.009)*4:0);
    const step=4, start=-60, rows=[];
    let x=0,z=start;
    for(let s=start;s<=track.length+240;s+=step){
      const a=angle(s), slope=(elevation(s+1)-elevation(s-1))/2;
      const turn=(angle(s+2)-angle(s-2))/4;
      rows.push({x,y:elevation(s),z,a,slope,turn,bank:turn*-4});
      const mid=angle(s+.5*step);
      x-=Math.sin(mid)*step;z+=Math.cos(mid)*step;
    }
    function point(s,lane=0){
      const r=clamp((s-start)/step,0,rows.length-1.00001);
      const i=Math.floor(r),f=r-i,u=rows[i],v=rows[i+1];
      const a=mix(u.a,v.a,f),bank=mix(u.bank,v.bank,f);
      return {x:mix(u.x,v.x,f)-lane*Math.cos(a),y:mix(u.y,v.y,f)+bank*lane,
              z:mix(u.z,v.z,f)-lane*Math.sin(a),a,bank,
              slope:mix(u.slope,v.slope,f),turn:mix(u.turn,v.turn,f)};
    }
    const pads=track.pads.map((lane,i)=>({lane,s:108+156*i}));
    return {...track,pads,id,point};
  }

  function start(id=0,vehicle='coupe',solo=false){
    const path=road(Number.isInteger(id)&&tracks[id]?id:0);
    const cars=[0,-4.3,3.9,-1.1].map((lane,i)=>({
      s:[0,6,10,16][i],lane,v:0,side:0,id:i,roll:0,steer:0,finish:0,contact:0,
      vehicle:i===0?(vehicles.includes(vehicle)?vehicle:'coupe'):i===2?'barq':i===3&&path.coast?'mawg':'coupe'
    }));
    if(solo)cars.length=1;
    return {path,solo,cars,player:cars[0],time:0,clock:2.8,count:3,rank:cars.length,
      fuel:1,boost:0,hits:0,pad:0,flash:0,done:false,extra:0,slip:false,braking:false};
  }
  function drive(run,dt,input){
    const p=run.player, track=run.path;
    const turn=track.point(p.s).turn, off=Math.abs(p.lane)>6.24;
    const gas=clamp(input.gas||0,0,1), steer=clamp(input.steer||0,-1,1);
    run.braking=!!input.brake;
    run.slip=!!input.drift&&p.v>16&&Math.abs(steer)>.25&&!off;
    const nitro=!!input.nitro&&run.fuel>.005&&p.v>4&&!input.brake;
    run.boost=Math.max(0,run.boost-dt);
    run.flash=Math.max(0,run.flash-dt);
    run.fuel=clamp(run.fuel+dt*(nitro?-.285:run.slip?.28:input.nitro?0:.047),0,1);
    run.push=(nitro||run.boost>0)&&!input.brake;
    const truck=p.vehicle==='barq',gt=p.vehicle==='mawg';
    // Barq launches quickly and loses less speed on the shoulder. Mawg
    // favours clear straights, while the coupe is the lightest to turn.
    const cap=run.push?(gt?70:65):(gt?51:47);
    const vmax=off?(truck?35:27):cap;
    const thrust=gas*(p.v<20?(truck?19:16):(gt?11.3:10.2))+(run.push?17:0);
    const drag=.0038*p.v*p.v+(gas<.02?2.4:.58)+(run.slip?2:0);
    p.v=clamp(p.v+dt*(thrust-drag-(input.brake?29:0)-(off?4:0)),0,
              Math.max(vmax,p.v-dt*(off?21:9)));
    p.steer=mix(p.steer,steer,1-Math.exp(-dt*12));
    const lateral=p.steer*(run.slip?13.6:truck?9.9:gt?10.35:10.6)*Math.min(p.v/13,1);
    // Cornering pushes the vehicle outwards. Grip and steering remain
    // predictable on short taps even when the screen renders at 24 fps.
    const grip=run.slip?3.4:6.8;
    p.side+=(grip*(lateral-p.side)-turn*p.v*p.v*(run.slip?.53:1.4))*dt;
    p.lane+=p.side*dt;
    if(Math.abs(p.lane)>7.55){
      const dir=Math.sign(p.lane);
      if(Math.abs(p.side)>2.3&&p.contact<=0){
        p.v*=.81;p.contact=.48;
        run.flash=.26;
      }
      p.lane=dir*7.55;p.side=-dir*.28*Math.abs(p.side);
    }
    const before=p.s;
    p.s+=p.v*dt*Math.max(.83,1-.014*Math.abs(p.side));
    const pad=track.pads[run.pad];
    if(pad&&p.s>=pad.s){
      if(before<=pad.s&&Math.abs(p.lane-pad.lane)<=1.84){
        run.boost=1.25;run.hits++;
        run.fuel=Math.min(1,run.fuel+.31);
      }
      run.pad++;
    }
  }
  function opponent(run,c,dt){
    const track=run.path;
    const bend=track.point(c.s+18).turn;
    const target=[0,42.5,47.6,52.4][c.id]-Math.abs(bend)*322;
    const line=[0,-3.44,3.21,-.32][c.id]+1.24*Math.sin(c.s*.016+c.id*1.944)+bend*86;
    let aim=line;
    // Pick the clear side if catching a slower car from behind.
    for(const other of run.cars){
      const distance=other.s-c.s;
      if(distance>0&&distance<20&&Math.abs(other.lane-c.lane)<2.65){
        aim=other.lane+(other.lane<0?3.6:-3.6);
      }
    }
    const want=clamp((aim-c.lane)*2,-6,6);
    c.side=mix(c.side,want,1-Math.exp(-6*dt));
    c.steer=c.side/10;
    c.lane=clamp(c.lane+dt*c.side,-5.9,5.9);
    c.v=clamp(c.v+clamp(target-c.v,-9,11+c.id)*dt,0,53);
    c.s+=c.v*dt;
  }
  function contacts(run){
    for(let i=0;i<run.cars.length;i++){
      for(let j=0;j<i;j++){
        const a=run.cars[i],b=run.cars[j];
        const dz=a.s-b.s,dx=a.lane-b.lane;
        const overlap=2.18-Math.abs(dx);
        if(a.finish||b.finish||Math.abs(dz)>=4.54||overlap<=0)continue;
        const side=dx>=0?1:-1;
        const hit=a.contact<=0&&b.contact<=0;
        if(4.54-Math.abs(dz)<overlap){
          const back=dz>0?b:a, front=dz>0?a:b;
          back.s=Math.max(0,front.s-4.54);
          if(back.v>front.v&&hit){
            front.v+=Math.min(2,(back.v-front.v)*.3);
            back.v=Math.max(0,front.v-2.6);
          }
        }else{
          a.lane=clamp(a.lane+side*overlap*.51,-7.55,7.55);
          b.lane=clamp(b.lane-side*overlap*.51,-7.55,7.55);
          if(hit){a.side=side*3;b.side=-side*3;a.v*=.955;b.v*=.955;}
        }
        if(hit){
          a.contact=b.contact=.36;
          if(j===0)run.flash=.18;
        }
      }
    }
  }
  function step(run,dt,input){
    if(run.clock>0){
      const part=Math.min(run.clock,dt);
      run.clock-=part;dt-=part;
      run.count=Math.ceil(run.clock);
      if(dt<=0)return;
    }
    run.time+=dt;
    for(const car of run.cars){
      car.contact=Math.max(0,car.contact-dt);
      if(car.id===0)drive(run,dt,input);
      else opponent(run,car,dt);
      car.roll=(car.roll+dt*car.v/(car.vehicle==='barq'?.468:.365))%(Math.PI*2);
      if(!car.finish&&car.s>=run.path.length){
        car.finish=run.time-clamp((car.s-run.path.length)/Math.max(.1,car.v),0,dt);
      }
    }
    contacts(run);
    const p=run.player;
    run.rank=1+run.cars.slice(1).filter(c=>p.finish?
      (c.finish&&c.finish<p.finish):c.s>p.s).length;
    if(p.finish){
      p.s=run.path.length;
      run.time=p.finish;
      run.done=true;
    }
    if(run.trial)run.trial.sample(run);
  }
  function tick(run,delta,input={}){
    if(!Number.isFinite(delta)||delta<=0||run.done)return;
    // Fixed physics steps. Discard time while a phone is suspended.
    run.extra+=Math.min(delta,.125);
    const h=1/120;
    while(run.extra>=h-1e-10&&!run.done){
      run.extra-=h;
      step(run,h,input);
    }
  }
  function records(raw){
    return tracks.map((_,i)=>{
      const r=raw&&raw[i];
      if(!r||!Number.isFinite(r.best)||r.best<20||!Number.isInteger(r.rank)||r.rank<1||r.rank>4)
        return {best:0,rank:0};
      return {best:r.best,rank:r.rank};
    });
  }
  function claim(run,previous){
    if(!run.done||run.claimed||run.solo)return null;
    run.claimed=true;
    const table=records(previous),entry=table[run.path.id];
    const unlock=!table.some(row=>row.best);
    const lockedGT=!table.every(row=>row.best);
    const record=!entry.best||entry.best>run.time;
    if(record)entry.best=run.time;
    if(!entry.rank||run.rank<entry.rank)entry.rank=run.rank;
    const reward=[0,260,180,120,80][run.rank]+8*run.hits+(run.path.night?50:run.path.coast?80:0);
    return {table,record,reward,unlock,unlockGT:lockedGT&&table.every(row=>row.best)};
  }
  return {start,tick,tracks,records,claim,road,vehicles,unlocked,selected};
})();
if(typeof module!=='undefined')module.exports=BelalRally;
