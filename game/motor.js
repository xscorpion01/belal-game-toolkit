/* Short, seamless combustion and tyre loops. Apart from start/stop there is
   no node allocation in the animation loop and no network or media session. */
const BelalMotor = (() => {
  'use strict';
  const key='belalCity.vehicleAudio';
  let enabled=true, graph=null, supported=true;
  try{enabled=localStorage.getItem(key)!=='off';}catch(e){}
  function create(context){
    const hz=16000,engine=context.createBuffer(1,hz,hz),grit=context.createBuffer(1,hz,hz);
    const a=engine.getChannelData(0),b=grit.getChannelData(0);
    let state=1431;
    function noise(){
      state=BelalMobile.add32(Math.imul(state,1664525),1013904223);
      return BelalMobile.unitFloat(state)*2-1;
    }
    for(let i=0;i<hz;i++){
      const t=i/hz, cycle=80*t, u=cycle-Math.floor(cycle);
      const fire=[1,.78,.92,.63][Math.floor(cycle)%4];
      const amp=fire*Math.exp(-4.5*u);
      a[i]=.39*Math.sin(2*Math.PI*cycle)+.19*Math.sin(3*Math.PI*cycle)+
        amp*(.64*Math.sin(13*u)+.21*Math.sin(27*u)+.18*noise());
      b[i]=noise();
    }
    const layer=(buffer,type)=>{
      const source=context.createBufferSource(),gain=context.createGain(),filter=context.createBiquadFilter();
      filter.type=type;filter.Q.value=.71;
      source.buffer=buffer;source.loop=true;
      source.connect(filter);filter.connect(gain);gain.connect(context.destination);
      gain.gain.value=0;source.start();
      return {source,gain:gain.gain,cutoff:filter.frequency};
    };
    return {context,body:layer(engine,'lowpass'),tyres:layer(grit,'bandpass'),t:-1,active:false};
  }
  function quiet(){
    if(!graph||!graph.active)return;
    const t=graph.context.currentTime;
    graph.active=false;
    graph.body.gain.setTargetAtTime(0,t,.024);
    graph.tyres.gain.setTargetAtTime(0,t,.025);
  }
  function step(ctx,v,gas,slide,boost,truck,water){
    if(!enabled||!supported||!ctx||ctx.state!=='running'){quiet();return;}
    if(!graph){
      try{graph=create(ctx);}catch(e){supported=false;return;}
    }
    const t=ctx.currentTime;
    if(graph.active&&t-graph.t<.032)return;
    graph.t=t;graph.active=true;
    const sp=Math.min(80,Math.abs(v)),accel=Math.max(0,Math.min(1,gas||0));
    if(water){
      // Continuous outboard revs plus a filtered spray layer at the stern.
      const power=Math.min(1,sp/(truck?23:32));
      graph.body.source.playbackRate.setTargetAtTime((truck?.517:.658)+power*1.283+accel*.205,t,.115);
      graph.body.cutoff.setTargetAtTime(196+power*482+accel*137+(boost?322:0),t,.13);
      graph.body.gain.setTargetAtTime(.019+.049*power+.013*accel,t,.089);
      graph.tyres.cutoff.setTargetAtTime(622+power*981,t,.16);
      graph.tyres.gain.setTargetAtTime(.003+.071*power+(boost?.046:0),t,.12);
      return;
    }
    // Drop revs after each shift, with a lower engine note for the truck.
    const gear=sp<11?0:sp<21?1:sp<34?2:sp<48?3:4;
    const rpm=[31,68,80,90,102][gear]+(sp-[0,11,21,34,48][gear])*[7.9,5.7,4.3,3.5,2.4][gear];
    graph.body.source.playbackRate.setTargetAtTime((rpm+accel*12)*(truck?.86:1)/80,t,.083);
    graph.body.cutoff.setTargetAtTime(290+accel*440+sp*5,t,.085);
    graph.body.gain.setTargetAtTime(.027+accel*.051+Math.min(sp*.00064,.027),t,.11);
    graph.tyres.cutoff.setTargetAtTime(slide?1350:boost?1040:380+sp*4,t,.074);
    graph.tyres.gain.setTargetAtTime(Math.min(sp/11,1)*(slide?.117:boost?.088:.00064*sp),t,.09);
  }
  function toggle(){
    enabled=!enabled;
    if(!enabled)quiet();
    try{localStorage.setItem(key,enabled?'on':'off');}catch(e){}
    return enabled;
  }
  return {step,quiet,toggle,get enabled(){return enabled;}};
})();
