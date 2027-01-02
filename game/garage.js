/* One small on-demand WebGL view for both the in-game garage and the
   standalone model pack. No game state, services, loaders or timers required. */
const BelalGarage = (() => {
  'use strict';
  const names=[...Object.keys(BelalFleet.builds),'mawg','barq','coupe','taxi','yacht','ferris','pylon','balloon','arch','palm','lighthouse','sailboat'];
  const vs=`
    precision mediump float;
    attribute vec3 aPosition,aNormal,aColor;
    attribute float aType;
    uniform vec2 rotation,pitch;
    uniform vec3 center;
    uniform float floorY,aspect,range,shadowPass;
    varying vec3 normal,world,rgb;
    varying float kind;
    vec3 rotate(vec3 v){
      return vec3(dot(v.xz,rotation),v.y,dot(v.xz,vec2(-rotation.y,rotation.x)));
    }
    vec3 tilt(vec3 v){
      return vec3(v.x,dot(v.yz,vec2(pitch.x,-pitch.y)),dot(v.yz,pitch));
    }
    void main(){
      vec3 v=rotate(aPosition-center);
      if(shadowPass>.5){
        v.x+=.27*(v.y-floorY);
        v.z-=.46*(v.y-floorY);
        v.y=floorY;
      }
      vec3 q=tilt(v)/range;
      gl_Position=vec4(q.x/aspect,q.y,-q.z*.19,1.-q.z/10.);
      normal=rotate(aNormal);
      world=v;
      rgb=aColor/255.;
      kind=aType;
    }
  `;
  const fs=`
    precision mediump float;
    uniform vec2 pitch;
    uniform vec3 paint;
    uniform float range,shadowPass;
    varying vec3 normal,world,rgb;
    varying float kind;
    void main(){
      if(shadowPass>.5){
        gl_FragColor=vec4(.009,.045,.059,.77);
        return;
      }
      vec3 n=normalize(normal);
      vec3 v=normalize(10.*range*vec3(0.,pitch.y,pitch.x)-world);
      vec3 light=normalize(vec3(-.6,.91,.72));
      vec3 light2=normalize(vec3(.76,.15,-.53));
      vec3 halfV=normalize(v+light);
      vec3 ray=reflect(-v,n);
      bool enamel=abs(kind-3.)<.1;
      bool glass=abs(kind-2.)<.1;
      vec3 base=enamel?paint:rgb;
      vec3 ambient=mix(vec3(.3,.31,.37),vec3(.68,.76,.81),.5+.5*n.y);
      vec3 shade=base*(ambient+max(0.,dot(n,light))*vec3(.61,.57,.49)
        +max(0.,dot(n,light2))*vec3(.19,.32,.38));
      float gloss=pow(max(0.,dot(n,halfV)),48.);
      float fres=pow(1.-clamp(abs(dot(v,n)),0.,1.),3.);
      vec3 env=mix(vec3(.026,.043,.08),vec3(.49,.732,.782),smoothstep(-.17,.43,ray.y));
      float band=1.-smoothstep(.03,.084,abs(ray.y+.14*ray.x-.54));
      float strip=1.-smoothstep(.02,.066,abs(ray.x+.18*ray.y+.55));
      if(glass){
        shade=mix(shade,env,.38+.45*fres)+vec3(.08,.156,.173)*band+.067*strip;
      }else if(enamel){
        shade=mix(shade,env,.06+.36*fres)+.32*gloss+.19*band+.11*strip;
      }else shade+=.14*gloss;
      if(abs(kind-4.)<.1||abs(kind-7.)<.1)shade=rgb*1.16;
      gl_FragColor=vec4(shade,1.);
    }
  `;
  function create(canvas){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false});
    if(!gl)throw Error('WebGL required');
    let program,buffer,u,vertices,count,center,radius,half,name,paint=0;
    let yaw=-.92,elevation=.247,timer=0,pointer=null,lastX=0,lastY=0;
    function init(){
      program=gl.createProgram();
      for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,src);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      ['aPosition','aNormal','aColor','aType'].forEach((label,i)=>gl.bindAttribLocation(program,i,label));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      u={};
      for(const key of ['rotation','pitch','center','floorY','aspect','range','shadowPass','paint'])
        u[key]=gl.getUniformLocation(program,key);
      buffer=gl.createBuffer();
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.enable(gl.DEPTH_TEST);
      for(let i=0;i<4;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,48,i*12);
      }
      if(vertices)gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    }
    function setup(id){
      if(!names.includes(id))throw Error('Unknown model');
      name=id;
      const builders={...BelalFleet.builds,mawg,barq,coupe,taxi,yacht,ferris,pylon,balloon,arch,palm,lighthouse,sailboat};
      const mesh=new Mesh();
      builders[name](mesh);
      vertices=new Float32Array(mesh.vertices);
      count=vertices.length/12;
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<vertices.length;i+=12){
        for(let j=0;j<3;j++){
          low[j]=Math.min(low[j],vertices[i+j]);
          high[j]=Math.max(high[j],vertices[i+j]);
        }
      }
      center=low.map((v,j)=>(v+high[j])*.5);
      half=(high[1]-low[1])*.5;
      radius=0;
      for(let i=0;i<vertices.length;i+=12){
        radius=Math.max(radius,Math.hypot(vertices[i]-center[0],vertices[i+2]-center[2]));
      }
      yaw=name==='rescue'?-.65:name==='jetski'?-.83:name==='liferaft'?2.55:name==='arch'?2.8:name==='palm'?.56:name==='balloon'?-.23:
        name==='ferris'||name==='pylon'?-.42:-.92;
      elevation=half>radius?.092:.247;
    }
    function draw(){
      timer=0;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h||!vertices||gl.isContextLost())return;
      const aspect=w/h;
      const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1050000/(w*h)));
      const width=Math.round(w*ratio),height=Math.round(h*ratio);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      gl.viewport(0,0,width,height);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const tilt=Math.sin(elevation), up=Math.cos(elevation);
      const distance=1.18*Math.max(radius/aspect,half*up+radius*tilt);
      gl.uniform2f(u.rotation,Math.cos(yaw),Math.sin(yaw));
      gl.uniform2f(u.pitch,up,tilt);
      gl.uniform3fv(u.center,center);
      gl.uniform1f(u.floorY,-half);gl.uniform1f(u.aspect,aspect);
      gl.uniform1f(u.range,distance);
      gl.uniform3fv(u.paint,BelalModels.color(BelalModels.paints[paint].hex).map(x=>x/255));
      gl.uniform1f(u.shadowPass,1);
      gl.drawArrays(gl.TRIANGLES,0,count);
      gl.uniform1f(u.shadowPass,0);
      gl.drawArrays(gl.TRIANGLES,0,count);
    }
    function queue(){
      if(!timer)timer=requestAnimationFrame(draw);
    }
    function show(id,index){
      if(id!==name)setup(id);
      paint=BelalModels.paints[index]?index:0;
      draw();
      return count/3;
    }
    function turn(radians){yaw+=radians;queue();}
    canvas.addEventListener('pointerdown',e=>{
      if(pointer!==null)return;
      e.preventDefault();
      pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
      try{canvas.setPointerCapture(pointer);}catch(e){}
    });
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer)return;
      yaw+=(e.clientX-lastX)*6.28/Math.max(canvas.clientWidth,190);
      elevation=Math.max(.06,Math.min(.76,elevation+(e.clientY-lastY)*.004));
      lastX=e.clientX;lastY=e.clientY;queue();
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      canvas.addEventListener(event,e=>{if(pointer===e.pointerId)pointer=null;});
    }
    canvas.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.3:.3);}
    });
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{init();draw();});
    window.addEventListener('resize',queue);
    init();
    return {show,turn,draw};
  }
  return {create,names};
})();
