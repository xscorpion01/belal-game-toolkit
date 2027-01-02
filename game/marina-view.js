/* Open water shares the city's GL context, sky, camera and depth buffer.
   One sea mesh, a static shoreline and one short dynamic upload per frame. */
const BelalMarinaView=(()=>{
  'use strict';
  const M=BelalMarina,{sin,cos,PI,hypot}=Math;
  // Project the view ray onto a cloud layer, so clouds stay above
  // their part of the horizon as the player orbits a moving boat.
  const skyVS=`
    attribute vec2 p;
    uniform vec3 front;
    uniform vec2 lens;
    varying highp vec3 ray;
    void main(){
      vec3 f=normalize(front),right=normalize(cross(f,vec3(0.,1.,0.)));
      vec3 up=cross(right,f);
      ray=f+right*p.x*lens.x+up*p.y*lens.y;
      gl_Position=vec4(p,1.,1.);
    }
  `;
  const skyFS=`
    precision highp float;
    uniform float night,dusk,t;
    uniform vec3 light,fog;
    uniform sampler2D noiseMap;
    varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float y=max(0.,d.y);
      vec3 blue=mix(vec3(.057,.367,.756),vec3(.295,.225,.547),dusk);
      vec3 zenith=mix(blue,vec3(.022,.048,.154),night);
      vec3 line=mix(fog,vec3(.129,.202,.381),night*.74);
      vec3 c=mix(line,zenith,1.-exp(-y*6.7));
      float sun=max(0.,dot(normalize(light),d));
      float g=exp(-(1.-sun)*6.);
      c+=mix(vec3(1.,.83,.61),vec3(1.,.57,.219),dusk)*(.27*g+pow(sun,114.)*.5)*(1.-night);
      if(y>.0){
        vec2 uv=d.xz/(.18+y)*.094+vec2(t*.00065,.01);
        float a=texture2D(noiseMap,uv).z,b=texture2D(noiseMap,uv*2.873+vec2(.0,t*.00155)).z;
        float n=.67*a+.33*b;
        float f=smoothstep(.526,.685,n)*smoothstep(.01,.124,y);
        vec3 shade=mix(vec3(.524,.691,.891),vec3(.838,.409,.445),dusk);
        vec3 bright=mix(vec3(1.,.996,.924),vec3(1.,.819,.521),dusk);
        c=mix(c,mix(shade,bright,smoothstep(.462,.724,n)+.2*g)*mix(1.,.22,night),f*.86);
        if(night>.5){
          vec3 p=d*149.,cell=floor(p);
          float seed=fract(sin(dot(cell,vec3(27.75,91.31,3.13)))*48321.);
          c+=vec3(.705,.827,1.)*step(.712,seed)*(1.-smoothstep(.012,.243,length(fract(p)-.5)))*
            smoothstep(.018,.172,y)*(.738+.262*sin(t*1.29+48.*seed))*(1.-f);
          c+=vec3(.51,.76,1.)*(.17*pow(sun,114.)+.39*pow(sun,561.));
        }
      }
      float size=mix(.99948,.999172,night);
      c=mix(c,vec3(1.,.956,.823),smoothstep(size-.00007,size+.00005,sun));
      gl_FragColor=vec4(c,1.);
    }
  `;
  const waterVS=`
    attribute vec2 delta;
    uniform mat4 vp;
    uniform vec3 eye;
    uniform float offsetX,t;
    varying highp vec3 wp;
    varying highp vec2 slope;
    void main(){
      vec2 p=delta+floor(eye.xz);
      p.x=max(469.8,p.x);
      float a=.62*p.x+.39*p.y-2.07*t,b=.79*p.y-.38*p.x+2.55*t,c=.95*p.x+1.13*p.y-3.1*t;
      float h=.4+.07*sin(a)+.045*sin(b)+.027*sin(c);
      slope=vec2(.62,.39)*.07*cos(a)+vec2(-.38,.79)*.045*cos(b)+vec2(.95,1.13)*.027*cos(c);
      wp=vec3(p.x,h,p.y);
      gl_Position=vp*vec4(p.x+offsetX,h,p.y,1.);
    }
  `;
  const waterFS=`
    precision highp float;
    varying vec3 wp;
    varying vec2 slope;
    uniform float night,t,dusk,reflected,city;
    uniform vec3 eye,fog,light;
    uniform vec4 craft,goal;
    uniform vec2 size,screen;
    uniform sampler2D ripple,mirrorMap;
    void main(){
      vec2 p=wp.xz;
      vec3 view=eye-wp;
      float d=length(view);
      view/=max(.01,d);
      float close=1.-smoothstep(29.,99.,d);
      vec3 a=texture2D(ripple,p*.033+vec2(t*.016,t*.012)).rgb;
      vec3 b=texture2D(ripple,mat2(.8,-.6,.6,.8)*p.yx*.089+vec2(-t*.029,t*.015)).rgb;
      vec2 detail=((a.xy-.5)*.287+(b.xy-.5)*.233)*(.37+.63*close);
      vec2 gradient=detail-slope*(1.-smoothstep(12.,57.,d));
      vec3 n=normalize(vec3(gradient.x,1.,gradient.y));
      float facing=clamp(dot(n,view),0.,1.);
      float fr=pow(1.-facing,3.);
      vec3 ref=reflect(-view,n);
      float s=max(dot(normalize(light),ref),0.);
      float shade=(1.-smoothstep(2.,12.,abs(p.y)))*(1.-smoothstep(668.,679.,p.x));
      float shore=min(p.x-473.,min(length(p-vec2(706.,0.))-29.,length(p-vec2(794.,-324.))-36.));
      shore=min(shore,min(length(p-vec2(797.,208.))-33.,length(p-vec2(549.,360.))-21.));
      if(city>.5)shore=p.x-473.;
      float shallows=(1.-smoothstep(3.,31.,shore));
      vec3 day=mix(vec3(.015,.686,.694),vec3(.008,.269,.486),smoothstep(.16,.915,1.-facing));
      day=mix(day,vec3(.142,.844,.691),shallows*.66);
      day=mix(day,vec3(.097,.295,.542),dusk*.72);
      vec3 water=mix(day,vec3(.007,.152,.251)+.126*shallows,night);
      vec3 sky=mix(fog,mix(vec3(.14,.55,.874),vec3(.032,.064,.193),night),clamp(ref.y*1.93,0.,1.));
      vec3 c=mix(water,sky,fr*.76+.043);
      c+=vec3(.06,.133,.137)*(a.b+b.b-1.06)*close;
      if(reflected>.5){
        // Screen coordinates of the reflected geometry are perturbed at
        // the same frequency as the normals driving the specular glints.
        vec2 uv=gl_FragCoord.xy*screen+gradient*vec2(.087,.17)+vec2(0.,.006*(a.b-.4));
        vec4 refl=texture2D(mirrorMap,uv);
        c=mix(c,refl.rgb*vec3(.72,.894,.98),refl.a*(.45+.339*fr));
      }
      c+=mix(vec3(.98,.909,.71),vec3(1.,.555,.255),dusk)*(1.-night*.56)*
        (.33*pow(s,34.)+1.62*pow(s,267.));
      c+=vec3(.381,.752,.827)*smoothstep(1.3,1.65,b.b+a.b)*close;
      c*=1.-.44*shade;
      c+=vec3(.81,.91,.988)*shallows*(.15+.5*a.b)*(1.-smoothstep(.1,1.97,abs(shore-.5-2.*a.b+.46*sin(3.*t))));
      vec2 v=p-craft.xy;
      vec2 q=vec2(dot(v,vec2(craft.w,-craft.z)),dot(v,craft.zw))/size.x;
      c*=.4+.6*smoothstep(.51,1.25,length(q/vec2(1.73,3.99)));
      float bow=abs(abs(q.x)-1.43+.135*q.y+(b.b-.44)*.77);
      float wake=(1.-smoothstep(.0,.582,bow))*smoothstep(-5.,-.71,q.y)*(1.-smoothstep(.9,2.8,q.y));
      if(city>.5){
        float tail=1.-smoothstep(.0,1.07,abs(abs(q.x)-1.53+.24*q.y+.94*(a.b-.51)));
        wake=max(wake,tail*smoothstep(-14.,-4.,q.y)*(1.-smoothstep(-4.,-2.,q.y)));
      }
      c=mix(c,vec3(.86,.978,1.),wake*(.31+.541*b.b)*size.y);
      float r=length(p-goal.xy);
      float ring=(1.-smoothstep(.08,.585,abs(r-goal.z+.29*(a.b-.49))))*goal.w;
      if(night>.2){
        float lamp=1.-smoothstep(1.3,1.58+.31*max(0.,q.y),abs(q.x));
        float beam=lamp*smoothstep(.66,5.,q.y)*(1.-smoothstep(6.,42.,q.y));
        c+=vec3(.062,.397,.399)*(a.b+.42)*beam;
        c+=vec3(.051,.401,.588)*(1.-smoothstep(.8,5.013,length(q)));
        c+=vec3(.996,.389,.066)*goal.w*(1.-smoothstep(1.,13.,r))*(a.b+.49);
        c+=vec3(.027,.386,.443)*shade*(.48+.5*b.b)*(.59+.41*sin(p.x*.341+detail.y*4.));
      }
      c=mix(c,vec3(.16,1.,.82),ring);
      gl_FragColor=vec4(mix(c,fog,smoothstep(165.,510.,d)),1.);
    }
  `;
  const foamVS=`
    attribute vec3 p,n;
    uniform mat4 vp;
    uniform float offsetX;
    varying mediump vec3 params;
    varying highp vec2 uv;
    void main(){
      gl_Position=vp*vec4(p.x+offsetX,p.yz,1.);
      params=n;
      uv=p.xz;
    }
  `;
  const foamFS=`
    precision highp float;
    uniform sampler2D ripple;
    uniform float night,t;
    varying mediump vec3 params;
    varying vec2 uv;
    void main(){
      vec3 n=texture2D(ripple,uv*.169+vec2(.03*t,-.16*t)).rgb;
      vec3 b=texture2D(ripple,uv.yx*.309+vec2(.11*t,.06*t)).rgb;
      float f=abs(params.x+(n.b-.531)*1.17+(b.b-.5)*.47);
      float foam=clamp(1.12-f,0.,1.)*params.y;
      float light=smoothstep(.61,1.346,n.b+b.b);
      vec3 color=mix(vec3(.139,.76,.819),vec3(.99,1.,1.),light);
      color*=mix(vec3(1.),vec3(.37,.725,.921),night);
      gl_FragColor=vec4(color,clamp(foam*(.23+light*1.322),0.,.94));
    }
  `;
  const sceneVS=`
    attribute vec3 p,n,rgb;
    attribute float kind;
    uniform mat4 vp;
    uniform float offsetX,night,t,mirror;
    uniform vec3 light,eye;
    varying mediump vec3 colour;
    varying mediump float dist;
    void main(){
      vec3 normal=normalize(n);
      vec3 view=normalize(eye-p);
      float sun=max(dot(normal,normalize(light)),0.);
      vec3 bounce=vec3(.11,.18,.2)*max(0.,-normal.y);
      vec3 amb=mix(vec3(.64,.706,.755),vec3(.31,.451,.597),night);
      vec3 base=rgb*(amb+sun*mix(vec3(.62,.492,.38),vec3(.34,.368,.44),night)+bounce+.136*normal.y);
      if(kind>.7&&kind<1.1){
        float rim=pow(1.-clamp(dot(view,normal),.0,1.),3.);
        base=mix(base,vec3(.68,.869,1.)*(1.-night*.7),rim*.438);
      }
      if(kind>1.3)base=rgb*mix(kind*.77,kind*1.14,night);
      if(kind>2.9)base=mix(vec3(.32,.56,.661),rgb*1.4,night);
      if(max(max(rgb.r,rgb.g),rgb.b)>1.22)base=max(base,rgb);
      colour=base;
      dist=length(eye-p);
      gl_Position=vp*vec4(p.x+offsetX,mix(p.y,.8-p.y,mirror),p.z,1.);
    }
  `;
  const sceneFS=`
    precision mediump float;
    uniform vec3 fog;
    varying mediump vec3 colour;
    varying mediump float dist;
    void main(){gl_FragColor=vec4(mix(colour,fog,.935*smoothstep(135.,487.,dist)),1.);}
  `;
  const wave=(x,z,t)=>.4+.07*sin(.62*x+.39*z-2.07*t)+.045*sin(.79*z-.38*x+2.55*t)+.027*sin(.95*x+1.13*z-3.1*t);
  function grid(){
    // Near-centimetre changes matter at the hull. The grid widens smoothly
    // as it approaches the fog so the far clips stay hidden under the sky.
    const n=52,step=i=>Math.sign(i)*(.86*Math.abs(i)+.0084*Math.pow(Math.max(0,Math.abs(i)-18),3.32));
    const pts=[],indices=[],row=2*n+1;
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      const k=pts.length/2;
      pts.push(step(j),step(i));
      if(i<n&&j<n)indices.push(k,k+row,k+1,k+1,k+row,k+row+1);
    }
    return {pts:new Float32Array(pts),indices:new Uint16Array(indices)};
  }
  // Seamless, seeded value noise. Independent wave lengths avoid the
  // repetitive checker pattern of two intersecting directional waves.
  let textureData;
  function surface(){
    if(textureData)return textureData;
    const n=128,f=new Float32Array(n*n),out=new Uint8Array(n*n*4);
    let seed=121;
    for(const layer of [[5,7,.45],[10,14,.26],[21,29,.181],[41,57,.113],[75,86,.082]]){
      const [w,h,weight]=layer,table=new Float32Array(w*h);
      for(let j=0;j<table.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)|0;
        table[j]=(seed>>>8)/16777216;
      }
      for(let i=0;i<n;i++){
        const y=i*h/n,Y=Math.floor(y),v=(y-Y)*(y-Y)*(3-2*(y-Y));
        for(let j=0;j<n;j++){
          const x=j*w/n,X=Math.floor(x),u=(x-X)*(x-X)*(3-2*(x-X));
          const k=(X+1)%w,next=(Y+1)%h;
          f[i*n+j]+=weight*((1-v)*((1-u)*table[Y*w+X]+u*table[Y*w+k])+
            v*((1-u)*table[next*w+X]+u*table[next*w+k]));
        }
      }
    }
    const idx=(x,y)=>(x&127)+(y&127)*128,byte=v=>Math.max(0,Math.min(255,v));
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const k=i*n+j;
      out[4*k]=byte(128+(f[idx(j+1,i)]-f[idx(j-1,i)])*773);
      out[4*k+1]=byte(128+(f[idx(j,i+1)]-f[idx(j,i-1)])*687);
      out[4*k+2]=byte(f[k]*249);
      out[4*k+3]=255;
    }
    textureData=out;
    return out;
  }
  function tri(b,p,q,r,col,kind=.12){
    const ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2],bx=r[0]-p[0],by=r[1]-p[1],bz=r[2]-p[2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=hypot(nx,ny,nz)||1;
    b.need(30);
    const a=b.a;
    let k=b.n;
    for(let i=0;i<3;i++){
      const v=i===0?p:i===1?q:r;
      a[k++]=v[0];a[k++]=v[1];a[k++]=v[2];a[k++]=nx/l;a[k++]=ny/l;a[k++]=nz/l;
      a[k++]=col[0];a[k++]=col[1];a[k++]=col[2];a[k++]=kind;
    }
    b.n=k;
  }
  function face(b,p,q,r,s,col,kind){
    tri(b,p,q,r,col,kind);tri(b,p,r,s,col,kind);
  }

  const sand=[1,.801,.472],white=[1,.971,.826],wood=[.596,.283,.146],ink=[.047,.127,.19],
    red=[1,.247,.09],lit=[1,.863,.413],aqua=[.076,1,.794],gold=[1,.657,.073];
  function shore(b){
    const place=BelalModels.place,model=BelalFleet.place;
    function ring(x,z,i,n,r,y){const a=2*PI*i/n;return [x+sin(a)*r,y,z+cos(a)*r];}
    for(const [index,isle] of M.islands.entries()){
      const {x,z,r}=isle;
      // A low strip of sand, then a faceted ridge supporting the palms.
      const side=(i,j)=>ring(x,z,i,21,r*[1.04,.81,.61][j]*(1+.038*sin(i*PI*8/21)),[-.81,1.8,2.54][j]);
      for(let i=0;i<21;i++){
        for(let j=0;j<2;j++)face(b,side(i,j),side(i+1,j),side(i+1,j+1),side(i,j+1),j?[.54,.713,.277]:sand);
        tri(b,[x,2.54,z],side(i,2),side(i+1,2),[.439,.659,.185]);
        if(!(i%2)){
          const a=side(i,1);
          b.box(a[0],1.747,a[2],3.774,1.412,2.482,i,.676,.59,.445,.1);
        }
      }
      const n=4+index%3;
      for(let k=0;k<n;k++){
        const p=ring(x,z,k+.2,n,r*.53,2.433);
        place(b,'palm',p[0],p[1],p[2],1.231*k,.87+.369*(k%3));
      }
      if(index===0){
        place(b,'lighthouse',x+3,2.47,z,.1,1.32);
        b.box(686,3.96,0,29,7.642,12.99,0,.51,.495,.418,.19);
        for(let i=0;i<6;i++)b.box(675+3*i,8.24,0,1.6,.098,.4,0,1,.85,.43,.1);
      }else if(index<3)model(b,'lookout',x,2.53,z,1.61*index,0,0,1.26);
      else b.box(x,2.974,z,3.426,1.24,2.755,.615,.906,.233,.136,.2);
    }
    for(const p of M.moored)place(b,'yacht',p.x,.39,p.z,p.a,.96);
    // Timber landing with a yellow edge visible from the rescue route.
    b.box(496,.542,-322,59,.58,6.5,0,...ink,.1);
    for(let i=0;i<47;i++)b.box(467.51+1.247*i,.885,-322,1.206,.135,6.54,0,...wood,.1);
    for(const s of [-1,1]){
      b.box(496,.978,-322+s*3,58.35,.084,.216,0,...gold,.1);
      for(let j=0;j<8;j++){
        const x=469+j*7.9;
        b.box(x,.95,-322+3.106*s,.51,2.24,.51,0,...ink,.12);
        b.box(x,2.212,-322+3.106*s,.607,.324,.607,0,...lit,2);
      }
    }
    model(b,'lookout',505,.96,-322,.26);
    ringOfBuoys();
    function ringOfBuoys(){
      function buoy(x,z){
        b.box(x,.57,z,.991,.721,.991,.2,...red,.1);
        b.box(x,1.14,z,.281,.44,.281,.2,...white,1.65);
        b.box(x,1.5,z,.242,.35,.242,.2,...red,1.82);
      }
      for(let z=M.bounds.south;z<M.bounds.north;z+=28)buoy(M.bounds.east+2,z);
      for(let x=M.bounds.west;x<=M.bounds.east;x+=24){
        buoy(x,M.bounds.south-2);buoy(x,M.bounds.north+2);
      }
    }
    // Two irregular ridgelines frame the water. Both layers stay
    // behind the marked sailing area, including the outer islands.
    for(const layer of [0,1])for(const edge of [0,1,2]){
      const ridge=(i,k)=>{
        const f=i*.153+edge*1.135+layer*1.942;
        const off=18*sin(f*1.7)+8*cos(f*5.54);
        const h=21+layer*28+11*sin(f)+6*sin(f*2.47)+3.87*cos(f*5.32)+1.47*sin(i*79.39);
        const d=68+layer*62+(k?27+off:0);
        const u=-736+i*14+(k?7+sin(f)*8:0);
        return edge===0?[M.bounds.east+d,k?h:-3,u]:[u+614,k?h:-3,(edge===1?-1:1)*(M.bounds.north+d)];
      };
      for(let i=0;i<106;i++){
        const col=layer?[.277,.376,.551]:[.245,.552,.591];
        const p=ridge(i,0),q=ridge(i+1,0),s=ridge(i,1),t=ridge(i+1,1);
        tri(b,p,q,t,col);tri(b,p,t,s,col);
      }
    }
    // Complete the bridge spans with a cable fan and navigation lights.
    for(const x of [492.5,612.5])for(const s of [-1,1]){
      const z=7.7*s;
      for(let k=-5;k<=5;k++){
        if(!k)continue;
        const dx=k*11.1,dy=23.58;
        b.box(x+dx/2,20.51,z,.191,hypot(dx,dy),.21,Math.PI*.5,...white,.13,-Math.atan2(dx,dy));
      }
      b.box(x,34.623,z,.68,.759,.62,0,...red,2);
    }
    for(const p of M.pillars){
      b.box(p.x,1.823,0,1.62,.387,1.62,0,...gold,1.8);
      b.box(p.x,2.333,0,1.64,.626,1.64,0,...ink,.17);
    }
    for(const x of [552.5,592.5,632.5])for(const s of [-1,1]){
      b.box(x,7.6,s*6.61,5.71,.326,.2,0,...aqua,1.8);
    }
  }
  function guide(b,r,t){
    const goal=M.target(r);
    if(!goal)return;
    const atHome=goal===M.berth;
    if(r.i===1){
      for(let i=r.next;i<Math.min(r.next+3,r.route.stops.length);i++){
        const p=r.route.stops[i],a=i?r.route.stops[i-1]:M.berth;
        const angle=Math.atan2(p.x-a.x,p.z-a.z);
        for(const s of [-1,1]){
          const x=p.x+cos(angle)*12*s,z=p.z-sin(angle)*12*s;
          BelalFleet.place(b,'beacon',x,wave(x,z,t),z,angle,0,.041*cos(t+x),1.44,
            i===r.next?(s===1?red:aqua):white);
        }
        if(i===r.next){
          for(let k=-2;k<=2;k++){
            const x=p.x+3*k*cos(angle),z=p.z-3*k*sin(angle);
            b.box(x,.621,z,1.365,.067,.232,angle,...aqua,1.9);
          }
        }
      }
    }
    // Floating chevron points to the active pickup even at night.
    const d=M.distance(r,goal),lift=atHome||r.i===1?1.4:r.i===3?2.53:3.51;
    if(d>10&&!r.hold){
      const a=Math.atan2(r.x-goal.x,r.z-goal.z),s=sin(a),c=cos(a);
      const size=Math.min(3.96,.81+d*.024);
      const to=(x,y)=>[goal.x+x*c*size,lift+(y+.131*sin(t*4))*size,goal.z-x*s*size];
      for(const sign of [-1,1]){
        const x=sign*.95;
        face(b,to(0,.09),to(x,.78),to(x,1.204),to(0,.534),atHome?aqua:gold,1.7);
        face(b,to(0,.09),to(x,.78),to(x,.619),to(0,-.071),ink);
      }
    }
  }

  const rivalPaint=[[1,.213,.288],[.926,.343,1]];
  function watercraft(b,q,t,accent){
    const x=q.x,z=q.z,a=q.yaw,lift=Math.abs(q.v)/(q.jet?30:23);
    const w=wave(x,z,t),fw=wave(x+sin(a),z+cos(a),t);
    const pitch=(w-fw)*.51-.075*lift-.018*sin(t*3);
    const roll=q.lean+.024*cos(t*2.361),y=w+.089*lift;
    BelalFleet.place(b,q.jet?'jetski':'rescue',x,y,z,a,pitch,roll,1,accent,cos(14*t)>.12?1.44:0);
    if(!M.needsStop(q))return;
    // Each passenger moves from the raft to an individual bench seat.
    for(let i=0;i<Math.min(q.next,q.route.stops.length-1);i++){
      const dx=i%2?-.76:.76,dz=i<2?-1.559:-.893;
      const off=dx*cos(roll)-.961*sin(roll);
      const yy=dx*sin(roll)+.961*cos(roll),zz=yy*sin(pitch)+dz*cos(pitch);
      BelalFleet.place(b,i%2?'other':'crew',x+off*cos(a)+zz*sin(a),y+yy*cos(pitch)-dz*sin(pitch),
        z-off*sin(a)+zz*cos(a),a+(i%2?1:-1)*1.527,0,0,.934);
    }
  }

  function haul(b,r,p,t,phase){
    const clamp=v=>Math.max(0,Math.min(1,v));
    const ease=v=>v*v*(3-2*v);
    const dx=r.x-p.x,dz=r.z-p.z,d=hypot(dx,dz)||1;
    const pull=ease(clamp((phase-.316)/.68))*Math.max(0,d-5.32)/d;
    const x=p.x+dx*pull,z=p.z+dz*pull;
    const w=wave(x,z,t);
    if(phase>0&&d>3.2){
      // A short throw, a settling arc and a taut line as the raft
      // approaches. Both ends track the waves under the corresponding hull.
      const f=clamp(phase/.316);
      const ax=r.x+sin(r.yaw)*2.538,az=r.z+cos(r.yaw)*2.538,ay=wave(ax,az,t)+1.069;
      const bx=ax+(x+1.656*dx/d-ax)*f,bz=az+(z+1.656*dz/d-az)*f;
      const by=ay+(w+.718-ay)*f+6.458*f*(1-f);
      let prev;
      for(let i=0;i<9;i++){
        const u=i/8;
        const knot=[ax+(bx-ax)*u,ay+(by-ay)*u-u*(1-u)*(.526+.762*(1-f)),az+(bz-az)*u];
        if(prev){
          const edge=v=>[v[0]+.039*dz/d,v[1]+.048,v[2]-.039*dx/d];
          face(b,prev,knot,edge(knot),edge(prev),gold,1.611);
        }
        prev=knot;
      }
      BelalFleet.place(b,'ring',bx,by,bz,Math.atan2(dx,dz),-1.29*f,.189*sin(9*t),1.118);
    }
    return {x,z,w};
  }
  function fleet(b,r,t){
    const model=BelalFleet.place;
    if(M.needsStop(r)){
      for(let i=r.next;i<r.route.stops.length-1;i++){
        const p=r.route.stops[i];
        if(M.distance(r,p)>327)continue;
        const pos=haul(b,r,p,t,i===r.next?r.hold/M.holdTime(r):0);
        model(b,'liferaft',pos.x,pos.w,pos.z,
          Math.atan2(p.x-r.x,p.z-r.z),.052*cos(t*1.766+i),.057*sin(t*1.73+i));
      }
    }else if(r.i===3){
      for(let i=0;i<M.packages.length;i++)if(!(r.mask&(1<<i))){
        const p=M.packages[i];
        if(M.distance(r,p)<332)model(b,'cargo',p.x,wave(p.x,p.z,t),p.z,t*.28+i,.097*sin(t*1.86+i),.091*cos(t+i));
      }
    }
    guide(b,r,t);
    watercraft(b,r,t,r.mask===M.all?gold:null);
    if(r.rivals)r.rivals.forEach((q,i)=>{
      const d=M.distance(q,r);
      if(d>166||q.done)return;
      watercraft(b,q,t,rivalPaint[i]);
      if(d<75)spray(b,q,t);
    });
    // A small flock at the entrance to the bay. Two hinged wings per bird.
    for(let i=0;i<11;i++){
      const u=i*.81+t*.133,dx=621+sin(u)*87,dz=cos(u)*101-118+i*13;
      const yy=14+i*.86+sin(u*2);
      for(const side of [-1,1]){
        const h=sin(t*(3+i*.11)+i)*.338;
        const elbow=[dx+side*.53,yy+.197+h*.43,dz];
        tri(b,[dx,yy,dz+.152],[dx,yy,dz-.197],elbow,white);
        tri(b,[dx,yy,dz-.132],elbow,[dx+side*1.033,yy+.06+h,dz-.191],white);
      }
    }
  }
  // Foam ribbons follow the actual curved wake. A signed cross-section
  // coordinate lets the shader soften both edges without a sharp seam.
  function trail(b,r,t,history){
    const width=r.jet?.53:1.056,back=r.jet?1.31:2.57;
    const a=r.yaw,x=r.x-back*sin(a),z=r.z-back*cos(a);
    const prev=history[history.length-1];
    if(r.v>1.3&&(!prev||hypot(x-prev.x,z-prev.z)>.51||Math.abs(M.turn(a-prev.a))>.114))
      history.push({x,z,a,t,p:Math.min(1,r.v*.102)});
    while(history.length&&(history[0].t>t||t-history[0].t>1.84||history.length>79))history.shift();
    b.need(history.length*180);
    const out=b.a;
    let k=b.n;
    function vertex(h,side,edge){
      const age=t-h.t,power=h.p*Math.max(0,1-age/1.84);
      const s=sin(h.a),c=cos(h.a);
      const d=side*(width+age*(1.67+h.p*1.63))+edge*(
        side?width*(.7+.44*power)+age*.88:width*1.14+age*2.36);
      const xx=h.x+c*d,zz=h.z-s*d;
      out[k]=xx;out[k+1]=wave(xx,zz,t)+.097;out[k+2]=zz;
      out[k+3]=edge;out[k+4]=side?power:power*Math.max(0,1-age*.96);
      out[k+5]=0;k+=10;
    }
    for(let i=history.length-1;i>0;i--){
      const h=history[i],f=history[i-1];
      if(h.t-f.t>.36)continue;
      for(let s=-1;s<=1;s++){
        vertex(h,s,-1);vertex(h,s,1);vertex(f,s,1);
        vertex(f,s,1);vertex(f,s,-1);vertex(h,s,-1);
      }
    }
    b.n=k;
  }
  function spray(b,r,t){
    if(r.v<4)return;
    const a=r.yaw,dx=sin(a),dz=cos(a),w=r.jet?.614:1.23;
    for(let i=0;i<32;i++){
      const q=(i*.618+t*2.4)%1,side=i%2?1:-1;
      const lateral=side*w*(1.06+q*1.17);
      const depth=q*(2.5+i%4)+.23*w;
      const px=r.x+dz*lateral-dx*depth,pz=r.z-dx*lateral-dz*depth;
      const py=.471+q*(1-q)*r.v*(.105+.017*(i%5));
      const rad=(.023+.017*sin(i*5.12))*(1.-q*.42);
      tri(b,[px,py,pz],[px+rad,py+rad,pz],[px-rad,py+rad*2,pz-.04],white,1.39);
    }
  }
  function corniche(b){
    // A separate waterfront LOD keeps the bridge in the same place as the
    // road above it, including its spans and piers on the shipping channel.
    const concrete=[.766,.784,.754],rail=[.179,.282,.363];
    b.box(525,7.493,0,315,1.118,13.94,0,...concrete,.19);
    for(let j=0;j<7;j++){
      const x=412.5+40*j;
      b.box(x,3.97,0,2.248,7.6,2.248,0,...concrete,.19);
      b.box(x,6.21,0,3.17,1.5,12.473,0,...concrete,.13);
      b.box(x,.62,0,3.24,1.24,3.25,0,...rail,.28);
    }
    for(const s of [-1,1]){
      b.box(527,8.56,s*6.961,316,1.237,.42,0,...rail,.11);
      b.box(527,9.19,s*6.96,316,.126,.5,0,...concrete,.22);
      for(let i=0;i<21;i++){
        const x=402.5+13*i;
        b.box(x,8.76,s*7.18,3.24,.115,.1,0,...lit,1.76);
      }
    }
    for(const x of [492.5,612.5]){
      for(const s of [-1,1]){
        b.box(x,20.7,7.7*s,2.11,26.572,1.944,0,...white,.27);
        b.box(x+1.079,20.74,7.7*s,.115,23.1,.642,0,...rail,.25);
        b.box(x,21.45,8.69*s,.451,23.8,.066,0,...aqua,1.731);
      }
      b.box(x,33.32,0,2.33,1.32,17.4,0,...white,.12);
    }

    // Sandstone apartment blocks on the seafront. Window panes are quads
    // instead of solid boxes, all batched into the same static buffer.
    const stucco=[[.943,.733,.545],[.937,.911,.803],[.743,.571,.505],
      [.515,.759,.816],[.938,.827,.636],[.65,.719,.734]];
    const windowTints=[[.148,.264,.336],[.226,.425,.55],[.142,.353,.417]];
    const pane=(x,z,y,w,h,tint,k)=>face(b,[x,y,z],[x,y+h,z],[x,y+h,z+w],[x,y,z+w],tint,k);
    b.box(424,-.106,0,115,3.181,1024,0,.672,.548,.41,.16);
    b.box(440,1.682,0,87,.564,981,0,...sand,.23);
    b.box(483.7,1.466,0,1.213,2.94,956,0,...white,.16);
    for(let i=0;i<38;i++){
      const z=i*26-474;
      const w=20+(i*7)%6,h=10+(i*11)%22,x=436+sin(i*41)*3;
      const shade=stucco[(i*17)%stucco.length],base=1.95;
      b.box(383,15,z-6,25,32+21*cos(i*1.1),21,0,...stucco[(i*7+3)%stucco.length],.21);
      if(Math.abs(z)<17)continue;
      b.box(x,base+h/2,z,19,h,w,0,...shade,.24);
      b.box(x,base+h+.273,z,19.782,.66,w+.955,0,...white,.18);
      b.box(x-1,base+h+1.2,z,6,2.5,w*.46,0,...concrete,.21);
      const n=Math.floor(h/3.3),gap=h/n;
      for(let j=0;j<n;j++){
        const y=base+j*gap;
        for(let q=-2;q<=2;q++){
          const on=((i*3+j*7+q*13)%11+11)%11<4;
          const v=z+q*w*.187;
          pane(x+9.562,v-1.2,y+.807,2.4,gap*.5,on?lit:windowTints[(i+j+q+3)%3],on?3.1:.27);
        }
        if(i%3!==1)b.box(x+9.74,y+.18,z,1.522,.53,w*.91,0,...white,.14);
      }
      b.box(x+11,base+3.14,z,3.46,.567,w*.776,0,...(i%2?red:rail),.25);
      b.box(478,4.235,z,.182,4.77,.182,0,...ink,.11);
      b.box(478,6.782,z,.72,.682,.72,0,...lit,1.92);
      if(!(i%2))BelalModels.place(b,'palm',469,1.93,z+4,i*1.73,.902+.13*cos(i));
    }
    for(const z of [-229,265]){
      b.box(488,1.018,z,16.336,2.437,14.421,0,...concrete,.19);
      BelalModels.place(b,'lighthouse',488,2.2,z,.52,.96);
    }
  }
  function camera(r,c,dt,offset,cameraMode,orbit){
    const near=cameraMode===1,high=cameraMode===2;
    let dist=(near?6.749:high?15.6:9.73)*(r.jet?.704:1);
    const height=(near?3.254:high?8.26:4.656)*(r.jet?.799:1);
    // Give a clear view of the line and the passenger during a pickup.
    // The view settles behind the helm before the next leg begins.
    const side=r.hold&&M.target(r)!==M.berth?Math.sin(PI*r.hold/M.holdTime(r)):0;
    const goal=r.yaw+orbit+side*.749;
    r.lens=r.lens===undefined||!dt?goal:r.lens+M.turn(goal-r.lens)*(1-Math.exp(-10.4*dt));
    const a=r.lens;
    // Stay in front of the bridge columns and the marina structures.
    for(const o of M.obstacles){
      const dx=r.x-o.x,dz=r.z-o.z,along=dx*sin(a)+dz*cos(a);
      if(along<0||along>dist+o.r)continue;
      const side=Math.abs(dx*cos(a)-dz*sin(a));
      const radius=o.r+.55;
      if(side<radius)dist=Math.min(dist,Math.max(r.jet?2.82:4.26,along-Math.sqrt(radius*radius-side*side)));
    }
    c.ex=r.x+offset-sin(a)*dist;c.ez=r.z-cos(a)*dist;
    const bridge=Math.max(0,Math.min(1,(24-Math.abs(c.ez))/12));
    c.ey=height+(Math.min(5.159,height)-height)*bridge+.056*sin(r.elapsed*1.64);
    c.ey=Math.min(c.ey,dist*.6+1.71);
    c.tx=r.x+offset+sin(a)*2.2;c.tz=r.z+cos(a)*2.2;
    c.ty=near?1.199:high?1.844:1.316;
    c.init=true;
  }

  function create(gl,Buf,offset,waterOnly=false){
    const cleanup=[],history=[],wakes=[[],[]];
    function reset(){history.length=wakes[0].length=wakes[1].length=0;}
    let closed=false;
    function dispose(){
      if(closed)return;
      closed=true;
      for(let i=cleanup.length-1;i>=0;i--)cleanup[i]();
      reset();cleanup.length=0;
    }
    function shader(vs,fs,names,uniforms){
      const p=gl.createProgram();
      if(!p)throw Error('Cannot create marina program');
      cleanup.push(()=>gl.deleteProgram(p));
      for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const s=gl.createShader(kind);
        if(!s)throw Error('Cannot create marina shader');
        try{
          gl.shaderSource(s,src);gl.compileShader(s);
          if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
          gl.attachShader(p,s);
        }finally{gl.deleteShader(s);}
      }
      names.forEach((n,i)=>gl.bindAttribLocation(p,i,n));
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      const u={p};
      for(const n of ['eye','vp','light','fog','night','offsetX','t'].concat(uniforms))
        u[n]=gl.getUniformLocation(p,n);
      return u;
    }
    function buffer(data,element=false){
      const b=gl.createBuffer(),target=element?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
      if(!b)throw Error('Cannot create marina buffer');
      cleanup.push(()=>gl.deleteBuffer(b));
      gl.bindBuffer(target,b);
      if(data)gl.bufferData(target,data,gl.STATIC_DRAW);
      gl.bindBuffer(target,null);
      return b;
    }
    try{
      const sea=shader(waterVS,waterFS,['delta'],['craft','goal','size','ripple','screen','mirrorMap','reflected','dusk','city']);
      const g=grid(),seaVerts=buffer(g.pts),seaIndex=buffer(g.indices,true),seaN=g.indices.length;
      const tex=gl.createTexture();
      if(!tex)throw Error('Cannot create water texture');
      cleanup.push(()=>gl.deleteTexture(tex));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,surface());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      function drawWater(r,eye,matrix,light,fog,night,width,height,reflectionTex){
        setup(sea,r,eye,matrix,light,fog,night);
        gl.uniform1f(sea.reflected,reflectionTex?1:0);
        gl.uniform1f(sea.dusk,r.i===1?1:0);
        gl.uniform1f(sea.city,waterOnly?1:0);
        gl.uniform2f(sea.screen,1/width,1/height);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D,reflectionTex||tex);
        gl.uniform1i(sea.mirrorMap,2);
        const target=waterOnly?null:M.target(r);
        gl.uniform4f(sea.craft,r.x-(waterOnly?offset:0),r.z,sin(r.yaw),cos(r.yaw));
        gl.uniform2f(sea.size,waterOnly?1.82:r.jet?.56:1,Math.min(1,Math.abs(r.v)*.085));
        if(target)gl.uniform4f(sea.goal,target.x,target.z,M.radius(r),1);
        else gl.uniform4f(sea.goal,0,0,0,0);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.uniform1i(sea.ripple,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,seaVerts);
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,seaIndex);
        gl.drawElements(gl.TRIANGLES,seaN,gl.UNSIGNED_SHORT,0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
      }
      // The city's pier uses only water and its normal map. The sky, boats
      // and buildings there belong to the regular city renderer.
      if(waterOnly){
        return {dispose,draw(r,eye,matrix,light,fog,night){
          if(closed)return;
          gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
          drawWater(r,eye,matrix,light,fog,night,gl.drawingBufferWidth,gl.drawingBufferHeight,null);
          gl.disableVertexAttribArray(0);gl.enable(gl.CULL_FACE);
        }};
      }
      const sky=shader(skyVS,skyFS,['p'],['front','lens','noiseMap','dusk']);
      const triangle=buffer(new Float32Array([-1,-1,3,-1,-1,3]));
      const scene=shader(sceneVS,sceneFS,['p','n','rgb','kind'],['mirror']);
      const foam=shader(foamVS,foamFS,['p','n'],['ripple']);
      let b=new Buf(1150000);
      shore(b);corniche(b);
      const coastN=b.n/10,coast=buffer(b.a.subarray(0,b.n)),dynamic=buffer(null);
      // Release the large staging array. Only moving geometry needs CPU storage.
      b=new Buf(264000);
      const tw=384,th=192;
      let reflected=null;
      // A complete framebuffer is optional. On phones without the required
      // attachment support we keep the normal and sky reflections.
      function reflection(){
        const rgba=gl.createTexture(),depth=gl.createRenderbuffer(),fb=gl.createFramebuffer();
        cleanup.push(()=>{
          gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);gl.deleteTexture(rgba);
        });
        if(!rgba||!depth||!fb)return false;
        gl.bindTexture(gl.TEXTURE_2D,rgba);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,tw,th);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rgba,0);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
        const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
        gl.bindRenderbuffer(gl.RENDERBUFFER,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        return ok?{fb,rgba}:false;
      }
      function setup(u,r,eye,matrix,light,fog,night){
        gl.useProgram(u.p);
        gl.uniform3f(u.eye,eye.ex-offset,eye.ey,eye.ez);
        gl.uniformMatrix4fv(u.vp,false,matrix);
        gl.uniform3fv(u.light,light);
        gl.uniform3fv(u.fog,fog);
        gl.uniform1f(u.night,night);
        gl.uniform1f(u.t,r.elapsed%4096);
        gl.uniform1f(u.offsetX,offset);
      }
      function geometry(buffer,count,update){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        if(update)gl.bufferData(gl.ARRAY_BUFFER,b.a.subarray(0,b.n),gl.DYNAMIC_DRAW);
        for(let j=0;j<4;j++){
          gl.enableVertexAttribArray(j);
          gl.vertexAttribPointer(j,j===3?1:3,gl.FLOAT,false,40,j*12);
        }
        gl.drawArrays(gl.TRIANGLES,0,count);
      }
      function draw(r,eye,matrix,light,fog,night,fov){
        if(closed)return;
        gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
        gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
        const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
        const halfFov=Math.tan(fov*.5);
        gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
        setup(sky,r,eye,matrix,light,fog,night);
        gl.uniform3f(sky.front,eye.tx-eye.ex,eye.ty-eye.ey,eye.tz-eye.ez);
        gl.uniform2f(sky.lens,halfFov*width/height,halfFov);
        gl.uniform1f(sky.dusk,r.i===1?1:0);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.uniform1i(sky.noiseMap,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,triangle);
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
        if(BelalMobile.mode.shadows&&reflected===null)reflected=reflection();
        const glossy=BelalMobile.mode.shadows&&reflected;
        if(glossy){
          gl.bindFramebuffer(gl.FRAMEBUFFER,reflected.fb);
          gl.viewport(0,0,tw,th);
          gl.clearColor(0,0,0,0);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          setup(scene,r,eye,matrix,light,fog,night);
          gl.uniform1f(scene.mirror,1);
          geometry(coast,coastN,false);
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.viewport(0,0,width,height);
        }
        drawWater(r,eye,matrix,light,fog,night,width,height,glossy?reflected.rgba:null);
        setup(scene,r,eye,matrix,light,fog,night);
        gl.uniform1f(scene.mirror,0);
        geometry(coast,coastN,false);
        b.reset();
        const t=r.elapsed%4096;
        fleet(b,r,t);spray(b,r,t);
        const solid=b.n/10;
        trail(b,r,t,history);
        if(r.rivals)r.rivals.forEach((q,i)=>{
          if(!q.done&&M.distance(q,r)<91)trail(b,q,t,wakes[i]);
          else wakes[i].length=0;
        });
        geometry(dynamic,solid,true);
        if(b.n/10>solid){
          setup(foam,r,eye,matrix,light,fog,night);
          gl.uniform1i(foam.ripple,0);
          gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          gl.drawArrays(gl.TRIANGLES,solid,b.n/10-solid);
          gl.depthMask(true);gl.disable(gl.BLEND);
        }
        // The next sky or shadow pass only supplies one attribute. Keep
        // deleted buffers out of that draw after changing or leaving boats.
        for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);
        gl.enable(gl.CULL_FACE);
      }
      return {dispose,draw,reset,stats(){return {shore:coastN,dynamic:b.n/10,water:seaN,trail:history.length};}};
    }catch(e){dispose();throw e;}
  }
  return {wave,camera,create};
})();
