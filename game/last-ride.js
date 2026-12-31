/* Playable A4M1, from docs/14-act-three.md. The shared toolkit owns
   branch transitions. Only durable user decisions go into local storage. */
const BelalLastRide = (() => {
  'use strict';
  const dawnHour=5.2;
  function crossedDawn(before,now){
    return before<=now?before<dawnHour&&now>=dawnHour:before<dawnHour||now>=dawnHour;
  }
  function create(spots,record){
    const choices=['mosque','home'];
    const endings={
      mosque:{id:'mosque',title:'آخر مشوار',flags:{requestClosed:true,toldMother:false}},
      home:{id:'home',title:'آخر مشوار',flags:{requestClosed:false,toldMother:true}}
    };
    const branches={};
    for(const id of choices){
      const aim=spots[id];
      branches[id]={stages:[{id:'drive',checkpoint:true,steps:[
        {id:'arrive',type:'reach',x:aim.x,z:aim.z,radius:9}
      ]}],outcome:endings[id]};
    }
    const mission=new BranchingMission({
      id:'A4M1',
      stages:[{id:'hall',steps:[{type:'choice',id:'last',prompt:'الجامع الكبير ولا البيت؟',
        options:[{id:'mosque',label:'الجامع الكبير',branch:'mosque'},
                 {id:'home',label:'البيت',branch:'home'}]}]}],
      branches
    });
    const pending=new PendingRequests();
    let request=null,waited=0,phase='choice';
    /* الفصل بيقول: بعد الفجر الأول أمينة لسه قاعدة، وبعد التاني بتقوم وتمشي.
       فـ«مشيت» = waited >= 2، مش 1. اللي بيتغير هو الاسم على الكارت والنهاية. */
    const gone=()=>waited>=2;
    const late=()=>gone();
    // v108 resolved the home ending one dawn early. Never change a scene
    // already reached by that player, even if they quit during its dialogue.
    const oldHome=record && (record.phase==='scene'||record.phase==='done') &&
      record.branch==='mosque' && record.waited===1 && record.outcome==='home';
    mission.resolveWith(out=>late()||oldHome?endings.home:out);
    mission.start();
    function defer(){
      if(!mission.ignore())return false;
      request=pending.add(mission);
      request.waited=waited;
      phase='waiting';
      return true;
    }
    function answer(id){
      if(!choices.includes(id))return false;
      const ok=request?pending.answer(request.id,id):mission.choose(id);
      if(ok){phase='drive';request=null;}
      return ok;
    }
    function dawn(){
      if(phase!=='waiting')return false;
      pending.dawn((_,n)=>{waited=n;});
      return true;
    }
    function toScene(){
      phase='scene';
      return mission.outcome.id;
    }
    function tick(dt,car){
      if(phase!=='drive'||!car||car.bike||car.dead||Math.abs(car.v)>2.4)return null;
      mission.update(dt,car);
      return mission.state==='done'?toScene():null;
    }
    function finish(){
      if(phase==='scene')phase='done';
    }
    function snapshot(car){
      const pos=car&&!car.dead&&!car.bike?{x:car.x,z:car.z,yaw:car.yaw}:null;
      return {phase,waited,branch:mission.branchId,outcome:mission.outcome&&mission.outcome.id,
              car:phase==='done'?null:pos,spots};
    }
    if(record){
      waited=Number.isSafeInteger(record.waited)&&record.waited>0?record.waited:0;
      if(record.phase==='waiting')defer();
      if(['drive','scene','done'].includes(record.phase)&&answer(record.branch)&&record.phase!=='drive'){
        mission.update(0,spots[record.branch]);
        toScene();
        if(record.phase==='done')finish();
      }
    }
    return {answer,defer,dawn,tick,snapshot,finish,late,gone,
      get waited(){return waited;},
      get options(){return mission.options();},
      get phase(){return phase;},
      get branch(){return mission.branchId;},
      get outcome(){return mission.outcome;},
      get target(){return spots[mission.branchId];}};
  }
  return {create,dawnHour,crossedDawn};
})();
