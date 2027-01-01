/* Solo time trials. Store distance and lane in centimetres, in simulation
   time. Replay cars are visual only and are never inserted in run.cars. */
const BelalTrial=(()=>{
  'use strict';
  const limits=[[34,39,48],[43,49,61],[47,54,67]];
  const maxIntervals=1024;
  const key=id=>'belalCity.trial.v1.'+id;
  function medal(id,time){
    const n=limits[id].findIndex(t=>time>0&&time<=t);
    return n<0?0:3-n;
  }
  // Preserve the exact finish time, even for a partial final interval.
  function read(path,value){
    if(!value||value.id!==path.id||value.length!==path.length||
      !['barq','mawg','coupe'].includes(value.vehicle))return null;
    const {best,stride,points}=value;
    if(!Number.isFinite(best)||best<path.length/71||
      !Number.isSafeInteger(stride)||stride<=0||stride>1048576||
      (stride&(stride-1))!==0||!Array.isArray(points))return null;
    const count=points.length/2;
    if(count<2||count>maxIntervals+2||count!==1+Math.ceil((best-1e-8)*10/stride)||
      points[0]!==0||points[1]!==0||points[points.length-2]!==path.length*100)return null;
    for(let i=0;i<points.length;i+=2){
      const s=points[i],lane=points[i+1];
      if(!Number.isInteger(s)||!Number.isInteger(lane)||Math.abs(lane)>755)return null;
      if(i>0){
        const dt=Math.min(stride*.1,best-(i/2-1)*stride*.1);
        if(s<points[i-2]||s-points[i-2]>7100*dt+2)return null;
      }
    }
    return value;
  }
  function load(path){
    try{return read(path,JSON.parse(localStorage.getItem(key(path.id))));}
    catch(e){return null;}
  }
  function store(data){
    try{localStorage.setItem(key(data.id),JSON.stringify(data));return true;}
    catch(e){return false;}
  }
  function pace(record,time){
    const step=record.stride*.1,a=record.points,last=a.length/2-1;
    const i=Math.min(last-1,Math.max(0,Math.floor(time/step)));
    const dt=i===last-1?record.best-i*step:step;
    const t=Math.max(0,Math.min(1,(time-i*step)/dt));
    const ds=(a[2*i+2]-a[2*i])*.01,dx=(a[2*i+3]-a[2*i+1])*.01;
    const s=.01*a[2*i]+t*ds;
    const side=Math.max(-15,Math.min(15,dx/dt));
    return {s,lane:.01*a[2*i+1]+t*dx,side,steer:side/14,v:ds/dt,
      roll:s/(record.vehicle==='barq'?.468:.365),vehicle:record.vehicle};
  }
  // Invert the recorded distance for a live split against the previous run.
  // Lower bound handles a standing start and stretches spent on the brake.
  function crossing(record,distance){
    const a=record.points,last=a.length/2-1,step=record.stride*.1;
    if(distance<=0)return 0;
    if(distance>=record.length)return record.best;
    const want=distance*100;
    let l=0,r=last;
    while(r-l>1){
      const mid=(l+r)>>1;
      if(a[2*mid]<want)l=mid;else r=mid;
    }
    const f=(want-a[2*l])/(a[2*r]-a[2*l]);
    return l*step+f*(r===last?record.best-l*step:step);
  }
  function begin(run,record){
    const path=run.path,previous=read(path,record);
    const points=[0,0];
    let stride=1;
    function sample(current){
      const p=current.player;
      if(!current.done&&current.time+1e-8<points.length*.05*stride)return;
      if(!current.done&&points.length===2*(maxIntervals+1)){
        // Very long runs keep every second frame instead of growing forever.
        for(let i=4;i<points.length;i+=4){
          points[i/2]=points[i];
          points[i/2+1]=points[i+1];
        }
        points.length=maxIntervals+2;
        stride*=2;
        return;
      }
      points.push(Math.round(p.s*100),Math.round(p.lane*100));
    }
    function update(){
      if(!previous)return;
      const t=run.time;
      api.ghost=t<previous.best?pace(previous,t):null;
      api.gap=t-crossing(previous,run.player.s);
    }
    function finish(){
      if(!run.solo||run.claimed||!run.done)return null;
      run.claimed=true;
      const time=run.time;
      const record=!previous||time<previous.best;
      const saved=record?{id:path.id,length:path.length,points,stride,best:time,vehicle:run.player.vehicle}:previous;
      return {record,saved,medal:medal(path.id,time),gap:previous?time-previous.best:null};
    }
    const api={sample,update,finish,previous,gap:null,ghost:null};
    return api;
  }
  return {begin,key,medal,limits,read,load,store,pace,crossing};
})();
if(typeof module!=='undefined')module.exports=BelalTrial;
