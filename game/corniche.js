/* Free drive's waterfront. Static scenery shares the city's single vertex buffer.
   Gate times use the same clock as the driving simulation, including its pause. */
(function(root){
  'use strict';
  const center=452, start=-324, edge=396, halfWidth=7.2;
  const gates=[0,-3.3,3.3,0,3.3,-3.3,0,0].map((offset,i)=>({
    x:center+offset,z:start+74*(i+1),radius:i===7?6.3:3.05
  }));

  function build(buf,models,box,collider,textures){
    const road=[.51,.56,.61,.16,0,textures.asphalt];
    const line=[.96,.94,.85,.09];
    const curb=[.83,.78,.66,.12];
    // New ground is just above the existing 0.16 m outer paving.
    box(center,.12,0,halfWidth*2,.14,edge*2,...road);
    for(let z=-edge;z<=edge;z+=66){
      box(423.4,.12,z,57,.132,13,...road);
      for(let i=0;i<4;i++)box(405+i*11,.201,z,4,.019,.22,...line);
    }
    for(const side of [-1,1]){
      const x=center+side*(halfWidth-.5);
      if(side>0){
        box(x,.197,0,.18,.013,edge*2,...line);
      }else{
        for(let z=-edge+33;z<=edge;z+=66)box(x,.197,z,.18,.013,53,...line);
      }
    }
    for(let z=-edge+7;z<edge;z+=10)box(center,.196,z,.18,.01,4,...line);
    box(462.85,.108,0,7.3,.16,edge*2,...curb);
    box(466.2,.49,0,.46,.72,edge*2,.81,.82,.75,.15);
    box(466.2,.91,0,.54,.16,edge*2,.05,.28,.32,.19);
    collider(466.2,0,.46,edge*2);
    // Deterministic scenery must never advance the story's seeded stream.
    for(let n=0;n<28;n++){
      const z=-378+n*28;
      if(Math.abs(z)<11)continue; // under the bridge
      const treeX=463.65;
      models.place(buf,'palm',treeX,.18,z,n*2.4,.86+.07*(n%4));
      collider(treeX,z,.45,.45);
      box(treeX,.235,z,1.62,.15,1.62,.52,.41,.29,.03);
      if(n%2===0){
        box(461.5,.46,z+8,1.3,.66,.52,.14,.34,.38,.15);
        box(461.5,.85,z+8,1.46,.12,.6,.97,.68,.29,.1);
      }
    }
    for(let n=0;n<16;n++){
      const z=-354+n*48;
      if(Math.abs(z)<15)continue;
      models.place(buf,'sailboat',478+12*(n%3),-.1,z,n*1.45,.9+.16*(n%4));
    }
    for(const z of [-229,265]){
      models.place(buf,'lighthouse',485,.03,z,.52,.96);
      box(478,.23,z,20,.42,3.7,.55,.49,.42,.14);
    }
    // Alternating paint on a low start and finish stripe.
    for(const z of [start+6,gates[gates.length-1].z]){
      for(let i=0;i<20;i++)for(let j=0;j<2;j++){
        const c=(i+j)%2?.97:.08;
        box(center+(i-9.5)*.67,.214,z+j*.7,.67,.025,.7,c,c,c,.08);
      }
    }
  }

  function begin(){
    return {index:0,hits:0,time:0,penalty:0,prevX:center,prevZ:start,done:false};
  }

  function tick(run,x,z,dt){
    if(run.done)return null;
    const gate=gates[run.index];
    const dtActive=run.time>0||Math.hypot(x-center,z-start)>.04?dt:0;
    run.time+=dtActive;
    let result=null;
    if(run.prevZ<gate.z&&z>=gate.z){
      // Interpolate the crossing so a fast car can't tunnel through a gate.
      const t=(gate.z-run.prevZ)/(z-run.prevZ);
      const at=run.prevX+(x-run.prevX)*t;
      const good=Math.abs(at-gate.x)<=gate.radius;
      if(good)run.hits++;
      else run.penalty+=3;
      run.index++;
      run.done=run.index===gates.length;
      if(run.done)run.time-=dtActive*(1-t);
      result={good,done:run.done,score:run.time+run.penalty,reward:run.hits*10+(run.hits===gates.length?40:0)};
    }
    run.prevX=x;run.prevZ=z;
    return result;
  }

  function draw(buf,run,position){
    for(let i=run.index;i<Math.min(gates.length,run.index+3);i++){
      const gate=gates[i];
      if(Math.abs(gate.z-position)>136)continue;
      const finish=i===gates.length-1;
      const c=finish?[1.42,.78,.1]:i===run.index?[.08,1.68,1.15]:[.55,.62,.81];
      function stripe(x,h,w,y,d,colour){
        buf.box(x,y,gate.z,w,h,d,0,...colour,.15);
      }
      for(const side of [-1,1]){
        const x=gate.x+side*(gate.radius+.2);
        stripe(x,4.36,.32,2.36,.34,c);
        stripe(x,.68,.53,.52,.54,[.06,.15,.19]);
        stripe(x,.28,.36,3.86,.36,[1,1,1]);
      }
      stripe(gate.x,.43,gate.radius*2+.76,4.6,.42,c);
      stripe(gate.x,.04,gate.radius*2,.237,.48,c);
      for(let j=-1;j<=1;j++)stripe(gate.x+j*.68,.24,.32,4.59,.45,[.055,.13,.2]);
    }
  }
  root.BelalCoast={center,start,edge,halfWidth,gates,build,begin,tick,draw};
})(typeof window==='undefined'?module.exports:window);
