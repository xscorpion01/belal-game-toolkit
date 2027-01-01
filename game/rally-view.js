/* The rallies use the existing WebGL1 context and vehicle templates. Static track
   sections are uploaded once and culled by distance along the course. */
const BelalRallyView = (() => {
  'use strict';
  const skyVS=`
    attribute vec2 position;
    varying vec2 uv;
    void main(){gl_Position=vec4(position,0.,1.);uv=position;}
  `;
  const skyFS=`
    precision highp float;
    varying vec2 uv;
    uniform mat3 basis;
    uniform vec2 stretch;
    uniform float night;
    float hash(vec2 p){
      vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));
      r+=dot(r,r.yzx+33.33);
      return fract((r.x+r.y)*r.z);
    }
    float clouds(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(basis*vec3(uv*stretch,1.));
      float y=max(0.,d.y);
      #ifdef COAST
      vec3 sun=normalize(vec3(-.49,.344,1.));
      #else
      vec3 sun=normalize(vec3(-.4,.183,1.));
      #endif
      float dist=length(sun-d);
      vec3 c;
      #ifdef COAST
      c=mix(vec3(.951,.922,.813),vec3(.424,.845,.955),smoothstep(-.04,.118,y));
      c=mix(c,vec3(.067,.401,.761),smoothstep(.053,.56,y));
      vec2 p=vec2(d.x*3.,d.y*9.)+vec2(d.z,3.);
      float cl=clouds(p)+clouds(p*2.64)*.51+clouds(p*5.92)*.19;
      c=mix(c,vec3(1.,.998,.944),smoothstep(.83,1.16,cl)*smoothstep(.008,.21,y)*.86);
      c+=vec3(.5,.332,.14)*exp(-dist*8.);
      c=mix(c,vec3(1.,1.,.88),1.-smoothstep(.045,.047,dist));
      #else
      if(night>.5){
        c=mix(vec3(.606,.325,.574),vec3(.064,.112,.293),smoothstep(-.07,.34,y));
        c=mix(c,vec3(.035,.041,.143),smoothstep(.2,.75,y));
        vec2 stars=vec2(atan(d.x,d.z),y)*167.;
        c+=vec3(.8,.96,1.)*step(.984,hash(floor(stars)))*
           (1.-smoothstep(.04,.22,length(fract(stars)-.5)))*smoothstep(.01,.24,y);
        c+=vec3(.25,.35,.56)*exp(-dist*12.);
        c=mix(c,vec3(.93,.98,1.),1.-smoothstep(.041,.044,dist));
      }else{
        c=mix(vec3(1.,.787,.592),vec3(.992,.534,.389),smoothstep(-.015,.143,y));
        c=mix(c,vec3(.221,.4,.724),smoothstep(.04,.52,y));
        vec2 p=vec2(d.x*3.,d.y*12.)+vec2(d.z,0.);
        float cl=clouds(p)+clouds(p*2.73)*.48+clouds(p*6.1)*.21;
        c=mix(c,vec3(1.,.824,.655),smoothstep(.85,1.23,cl)*smoothstep(.01,.24,y)*.5);
        c+=vec3(.55,.37,.16)*exp(-dist*7.);
        c=mix(c,vec3(1.,1.,.817),1.-smoothstep(.062,.065,dist));
      }
      #endif
      gl_FragColor=vec4(c,1.);
    }
  `;
  const geometryVS=`
    attribute vec3 p,n,col;
    attribute float mat;
    uniform mat4 vp;
    uniform vec3 eye;
    uniform float night;
    varying vec3 colour,world;
    varying float surface;
    void main(){
      gl_Position=vp*vec4(p,1.);
      vec3 view=normalize(eye-p), normal=normalize(n);
      vec3 sun=normalize(vec3(-.75,.62,.32));
      float light=max(0.,dot(normal,sun));
      #ifdef COAST
      vec3 tint=vec3(.6,.68,.759);
      #else
      vec3 tint=mix(vec3(.67,.601,.637),vec3(.333,.43,.664),night);
      #endif
      vec3 base=col*(tint+vec3(.15,.155,.172)*max(0.,normal.y)+
                mix(vec3(.632,.423,.163),vec3(.415,.222,.291),night)*light);
      if(mat>.45&&mat<1.){
        float fresnel=pow(1.-clamp(abs(dot(normal,view)),0.,1.),3.);
        vec3 ref=reflect(-view,normal);
        float shine=pow(max(0.,dot(sun,ref)),32.);
        vec3 env=mix(vec3(1.,.692,.333),vec3(.34,.562,.95),smoothstep(.06,.32,ref.y));
        base=mix(base,env*(1.-night*.48),mat>.8?.47+.34*fresnel:.28*fresnel)+.66*shine;
      }
      if(mat>1.5&&mat<2.5)base=col*(1.12+night*.46);
      if(mat>4.5)base*=mix(1.,.82,night);
      if(mat<.41&&mat>.12&&mat<.16)base+=col*night*.26;
      if(max(max(col.r,col.g),col.b)>1.15)base=max(base,col);
      if(mat<-.5){
        float rim=1.-abs(dot(normal,view));
        base=mix(vec3(.034,.614,.86),vec3(.7,1.,1.),rim*rim+.27*max(.0,normal.y));
      }
      world=p;surface=mat;colour=base;
    }
  `;
  const geometryFS=`
    precision highp float;
    varying vec3 colour,world;
    varying float surface;
    uniform vec3 eye;
    uniform vec4 cars[4];
    uniform float night;
    uniform float opacity;
    #ifdef COAST
    uniform float tide;
    #endif
    float grain(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main(){
      float dist=length(eye-world);
      vec3 c=colour;
      if(surface<-.5){
        gl_FragColor=vec4(c,opacity);
        return;
      }
      if(surface>2.5&&surface<4.5&&dist<116.){
        float fade=1.-smoothstep(12.,80.,dist);
        c+=vec3(.067)*(grain(floor(world.xz*13.))-.5)*fade;
        for(int i=0;i<4;i++){
          vec2 r=world.xz-cars[i].xy;
          vec2 dir=cars[i].zw;
          vec2 f=vec2(dot(r,vec2(dir.y,-dir.x)),dot(r,dir));
          vec2 footprint=(f-vec2(.24,-.14))/vec2(1.64,3.02);
          c*=.38+.62*smoothstep(.58,1.19,dot(footprint,footprint));
          if(night>.5){
            vec2 cone=(f-vec2(0.,9.))/vec2(5.,12.);
            c+=vec3(.33,.254,.14)*(1.-smoothstep(.05,1.,dot(cone,cone)));
          }
        }
      }
      #ifdef COAST
      if(surface>9.5){
        // Ripples use world coordinates, so the highlights stay anchored
        // to the water when the player changes camera or steers.
        vec2 w=world.xz;
        float swirl=sin(dot(w,vec2(.74,.23))+.21*tide);
        float wave=sin(w.x*.32+w.y*.68+tide*.76+swirl)+sin(w.y*1.87-w.x*.54-tide*1.2+1.63*swirl);
        vec3 view=normalize(world-eye);
        float sun=pow(max(0.,dot(normalize(vec2(-.49,1.)),normalize(view.xz))),28.);
        float glint=smoothstep(1.37,1.98,wave)*(.185+.721*sun)*(1.-smoothstep(37.,200.,dist));
        float shimmer=.6+.4*grain(floor(w*vec2(1.23,2.2)));
        c=mix(vec3(.035,.768,.753),vec3(.075,.396,.665),smoothstep(12.,108.,dist+wave*4.));
        c+=vec3(.17,.152,.141)*sun+vec3(1.,.96,.81)*glint*shimmer;
        c+=.028*wave*(1.-smoothstep(45.,245.,dist));
      }else if(surface>7.5){
        vec2 tile=vec2(surface>8.5?world.x:world.z,world.y)*vec2(.545,.371);
        vec2 p=fract(tile);
        float window=step(.18,p.x)*step(.26,p.y);
        c=mix(vec3(.935,.827,.704),mix(vec3(.11,.246,.376),vec3(.312,.623,.742),grain(floor(tile))),window);
        if(surface>8.5)c*=vec3(.77,.81,.88);
      }
      #else
      if(surface>4.5&&dist<550.){
        float seam=1.-smoothstep(.018,.078,abs(fract(world.y*.79)-.5));
        c*=1.-seam*.107*(1.-smoothstep(78.,450.,dist));
      }
      #endif
      #ifdef COAST
      float fog=smoothstep(30.,575.,dist);
      vec3 mist=vec3(.818,.922,.919);
      #else
      float fog=smoothstep(20.,820.,dist);
      vec3 mist=mix(vec3(1.,.746,.578),vec3(.425,.301,.515),night);
      #endif
      c=mix(c,mist,clamp(fog*.91+.105*smoothstep(25.,310.,dist),0.,1.));
      gl_FragColor=vec4(c,1.);
    }
  `;

  function program(gl,vs,fs,attrs,uniforms){
    const prog=gl.createProgram();
    function compile(type,src){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
        const reason=gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(reason);
      }
      gl.attachShader(prog,shader);gl.deleteShader(shader);
    }
    try{
      compile(gl.VERTEX_SHADER,vs);compile(gl.FRAGMENT_SHADER,fs);
      attrs.forEach((k,i)=>gl.bindAttribLocation(prog,i,k));
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
      const out={prog};
      for(const name of uniforms)out[name]=gl.getUniformLocation(prog,name);
      return out;
    }catch(err){gl.deleteProgram(prog);throw err;}
  }
  function face(b,hex,mat,p,q,r,t){
    const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2];
    const vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    if(mat===3||mat===4){nx=0;ny=1;nz=0;}
    const len=Math.hypot(nx,ny,nz)||1;
    const x=nx/len,y=ny/len,z=nz/len;
    const red=(hex>>16)/255,green=(hex>>8&255)/255,blue=(hex&255)/255;
    b.need(60);
    const a=b.a;
    let j=b.n;
    for(const v of t?[p,q,r,p,r,t]:[p,q,r]){
      a[j++]=v[0];a[j++]=v[1];a[j++]=v[2];a[j++]=x;a[j++]=y;a[j++]=z;
      a[j++]=red;a[j++]=green;a[j++]=blue;a[j++]=mat;
    }
    b.n=j;
  }
  function panorama(b,path){
    const sand=path.night?0x936383:0xe5a366;
    face(b,sand,0,[-1700,-10,-120],[-1700,-10,3400],[1700,-10,3400],[1700,-10,-120]);
    function pyramid(x,z,h,yaw){
      const corners=[];
      for(let i=0;i<4;i++){
        const a=yaw+i*Math.PI/2;
        corners.push([x+Math.sin(a)*h*1.18,-10.1,z+Math.cos(a)*h*1.18]);
      }
      for(let i=0;i<4;i++){
        const a=corners[i],d=corners[(i+1)%4],top=[x,h-10,z];
        const along=(p,u)=>p.map((v,j)=>v+(top[j]-v)*u);
        const p=along(a,.895),q=along(d,.895);
        face(b,0xe0a86e,5,a,d,q,p);
        face(b,0xffdda5,5,p,q,top);
      }
    }
    const side=path.night?-1:1;
    pyramid(93*side,302,102,.658);
    pyramid(193*side,446,133,.79);
    pyramid(-118*side,176,64,.546);
    pyramid(-190*side,599,135,.28);
    pyramid(116*side,928,104,.23);
    pyramid(-155*side,1221,104,.722);
    pyramid(195*side,1511,135,1.21);
    pyramid(-185*side,1743,135,.38);
    pyramid(60*side,2188,129,.661);
    for(let i=0;i<90;i++){
      const dir=i%2?1:-1;
      const x=dir*(205+57*(i%6)),z=i*27-58;
      const h=12+17*(i%5);
      const peak=[x,h,z];
      const a=[x-dir*87,-10,z-124],d=[x-dir*65,-10,z+113],c=[x+dir*98,-10,z+87];
      face(b,0xc58266,0,a,d,peak);
      face(b,0xb87967,0,d,c,peak);
      face(b,0xde915c,0,c,a,peak);
    }
  }
  function build(path,models,Buf){
    const b=new Buf(1400000), chunks=[];
    const night=path.night,coast=path.coast;
    const pad=night?0xff59bd:coast?0xffae29:0x02eed9, gold=0xffb03e;
    const pos=(s,l,h=0)=>{
      const p=path.point(s,l);
      return [p.x,p.y+h,p.z];
    };
    const strip=(s,t,l,r,h,col,mat=3)=>{
      face(b,col,mat,pos(s,l,h),pos(s,r,h),pos(t,r,h),pos(t,l,h));
    };
    const box=(s,l,h,w,height,d,col,mat=0,angle=0)=>{
      const p=path.point(s,l);
      b.box(p.x,p.y+h,p.z,w,height,d,angle-p.a,(col>>16)/255,(col>>8&255)/255,(col&255)/255,mat);
    };
    const prop=(s,l,h,name,scale=1,angle=0)=>{
      const p=path.point(s,l);
      models.place(b,name,p.x,p.y+h,p.z,angle-p.a,scale);
    };
    const shore=coast&&BelalCoastRoad.setup(b,path,models,face,pos,box,prop);
    if(coast)BelalCoastRoad.horizon(b,face);
    else panorama(b,path);
    const horizon=b.n/10;
    // Sand shoulders join the road edge, then fall away to the plain.
    function dune(s,dir,i){
      const p=path.point(s,dir*[8,16,34,47][i]);
      const heights=[-.046,.4+1.14*Math.sin(s*.056+dir),1.7+4*Math.cos(s*.053+dir),-10.02-p.y];
      return [p.x,p.y+heights[i],p.z];
    }
    for(let start=-48;start<path.length+120;start+=64){
      const first=b.n/10;
      for(let s=start;s<start+64;s+=4){
        strip(s,s+4,-8,8,0,night?0x444465:coast?0x4b5265:0x595568);
        if(shore)shore.span(s);
        for(const dir of [-1,1]){
          const a=s%8===0;
          strip(s,s+4,dir*6.45,dir*6.66,.025,0xffedca,night?2:3);
          strip(s,s+4,dir*6.77,dir*7.93,.023,a?(coast?0x1595b3:0xf34b48):0xffedc4,3);
          if(s%12===0)strip(s,s+4,dir*2.14,dir*2.25,.024,0xffd482,3);
          if(shore)shore.edge(s,dir);
          else for(let j=0;j<3;j++){
            const shade=[0xeab76d,0xe0a163,0xe4a667][j];
            const A=dune(s,dir,j),B=dune(s,dir,j+1);
            const C=dune(s+4,dir,j+1),D=dune(s+4,dir,j);
            if(dir===1)face(b,shade,0,A,B,C,D);
            else face(b,shade,0,B,A,D,C);
          }
          if(a){
            box(s,dir*8.13,.43,.119,.86,.15,0x1d2131);
            box(s,dir*8.13,.88,.139,.22,.164,night?pad:gold,2);
          }
          if(s%16===0){
            face(b,0x344257,0,pos(s,dir*8.13,.28),pos(s+16,dir*8.13,.28),
                 pos(s+16,dir*8.13,.6),pos(s,dir*8.13,.6));
            face(b,night?pad:gold,2,pos(s,dir*8.12,.61),pos(s+16,dir*8.12,.61),
                 pos(s+16,dir*8.12,.681),pos(s,dir*8.12,.681));
          }
          if(!coast&&(s+dir*16)%96===0){
            prop(s,dir*13.4,-.91,'palm',.93+.15*Math.sin(s),s*.3);
            prop(s+2.5,dir*16.5,-.94,'palm',.79,s*.42);
          }
          if((s+dir*8)%40===0){
            const d=dir*10.07;
            box(s,d,2.5,.091,5,.089,0x222033);
            const col=(s+dir*8)%80===0?gold:pad;
            face(b,col,2,pos(s,d,2.42),pos(s,d,5.21),pos(s,d+dir*1.37,5.06),pos(s,d+dir*1.01,2.93));
            face(b,0x192841,0,pos(s-.04,d,3.22),pos(s-.04,d,3.89),pos(s-.04,d+dir*1.12,4.33),pos(s-.04,d+dir*1.1,3.66));
          }
          // High contrast, two-segment arrow on the outside of a bend.
          const k=path.point(s).turn;
          if(s%12===0&&k*dir<-.005){
            const l=dir*8.86;
            box(s,l,1.82,2.25,1.88,.151,0x101d30);
            for(const q of [-1,1]){
              face(b,gold,2,pos(s-.121,l+dir*.19,1.82+q*.72),pos(s-.121,l+dir*.86,1.82+q*.72),
                   pos(s-.121,l-dir*.011,1.82),pos(s-.121,l-dir*.707,1.82));
            }
          }
        }
        if(s===20||s===path.length||s===Math.floor(path.length/128)*64){
          prop(s,0,-.16,'arch');
          if(s===path.length||s===20){
            for(let j=0;j<22;j++)for(let k=0;k<2;k++){
              const side=-6.49+j*.59;
              strip(s+k*.59,s+(k+1)*.59,side,side+.595,.056,(j+k)%2?0x141927:0xffefdc);
            }
          }
        }
        if(!coast&&(s-76)%156===0){
          const k=Math.round((s-76)/156);
          prop(s+26,k%2?-28:26,12+(k%3)*9,'balloon',1+.23*(k%4),k*.47);
        }
        for(const target of path.pads){
          if(target.s!==s)continue;
          const l=target.lane;
          for(let i=-8;i<4;i+=4)strip(s+i,s+i+4,l-2.07,l+2.07,.068,0x0c374b);
          for(const dir of [-1,1]){
            for(let i=-8;i<4;i+=4)strip(s+i,s+i+4,l+dir*1.94,l+dir*2.054,.1,pad,2);
            for(let j=-7;j<2;j+=3){
              face(b,pad,2,pos(s+j,l+dir*1.71,.115),pos(s+j+1.4,l+dir*1.71,.115),
                   pos(s+j+2.89,l,.115),pos(s+j+1.49,l,.115));
            }
          }
        }
      }
      chunks.push({s:start,first,count:b.n/10-first});
    }
    return {array:b.a.subarray(0,b.n),chunks,horizon};
  }

  function vehicles(b,run,models,locations,paint){
    b.n=0;
    for(let k=0;k<16;k+=4){
      locations[k]=locations[k+1]=-10000;locations[k+2]=0;locations[k+3]=1;
    }
    if(run.path.coast)BelalCoastRoad.motion(b,run,models,face);
    const ghost=run.trial&&run.trial.ghost;
    let ghostStart=-1,alpha=0;
    for(let i=0;i<run.cars.length+(ghost?1:0);i++){
      const replay=i>=run.cars.length;
      const car=replay?ghost:run.cars[i];
      if(car.s<run.player.s-14||car.s>run.player.s+240)continue;
      if(replay){
        // Fade when the two cars coincide or the ghost is behind us.
        const gap=car.s-run.player.s;
        const dist=Math.hypot(gap*.51,car.lane-run.player.lane);
        alpha=.62*Math.min(1,(gap+3)*.33,(dist-.67)*.59);
        if(alpha<.02)continue;
        ghostStart=b.n/10;
      }
      const p=run.path.point(car.s,car.lane);
      const dir=Math.atan2(car.side,Math.max(7,car.v));
      const yaw=-p.a-dir*(car.id===0&&run.slip?1.48:.79);
      const sa=Math.sin(yaw),ca=Math.cos(yaw);
      if(!replay){
        const k=car.id*4;
        locations[k]=p.x;locations[k+1]=p.z;locations[k+2]=sa;locations[k+3]=ca;
      }
      const truck=car.vehicle==='barq';
      const tint=replay?0:[paint,2,4,0][car.id];
      const col=models.color(models.paints[tint].hex).map(x=>x/255);
      const first=b.n;
      const hood=run.camera===1&&car===run.player;
      models.drawCar(b,{x:p.x,z:p.z,yaw,col,truck,vehicle:car.vehicle,hood,_st:car.steer,rimAngle:car.roll},p.y+.045,
                     car.id===0&&run.braking,run.path.night?.56:0);
      // The base of the tyres follows the road's gradient and bank. The
      // body leans a little on hard corners without lifting either axle.
      const a=b.a,c=Math.cos(p.a),s=Math.sin(p.a);
      const sx=-p.slope*s-p.bank*c,sz=p.slope*c-p.bank*s;
      const lean=(car.steer*.026+p.turn*car.v*.056);
      for(let i=first;i<b.n;i+=10){
        const y=a[i+1]-p.y;
        a[i+1]+=(a[i]-p.x)*sx+(a[i+2]-p.z)*sz;
        a[i]-=y*(sx-lean*c);
        a[i+2]-=y*(sz-lean*s);
        if(replay)a[i+9]=-1;
      }
      if(car.id!==0||hood)continue;
      for(const side of [-1,1]){
        const v=(x,y,z)=>[p.x+x*ca+z*sa,p.y+y+z*p.slope-x*p.bank,p.z+z*ca-x*sa];
        if(run.push){
          const x=(car.vehicle==='mawg'?.143:.752)*side,len=4.03+.48*Math.cos(run.time*41);
          face(b,0x20cfff,2,v(x-.196,.285,-2.21),v(x+.196,.285,-2.21),v(x,.316,-len));
          face(b,0x92fffe,2,v(x,.154,-2.24),v(x,.438,-2.24),v(x,.32,-len+.23));
        }
        if(car.v>9&&(run.slip||Math.abs(car.lane)>5.9)){
          for(let i=0;i<12;i++){
            const u=(run.time*2.25+i*.2061)%1;
            const x=side*(.986+u*(1.5+Math.sin(i*7)));
            const y=u*.97,z=-1.66-u*4.76,w=.084+u*.21;
            face(b,run.slip?0xb8b7cb:0xe9a768,0,v(x-w,y,z),v(x+w,y,z),v(x,y+w*1.68,z+.02));
          }
        }
      }
    }
    return {ghostStart,alpha};
  }
  function create(gl,path,models,Buf,m4persp,m4look,m4mul){
    const matrices=Array.from({length:3},()=>new Float32Array(16));
    const [projection,view,vp]=matrices;
    const basis=new Float32Array(9),locations=new Float32Array(16);
    const dyn=new Buf(422000);
    const buffers=[];
    let sky,geo;
    function make(data){
      const buf=gl.createBuffer();buffers.push(buf);
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      return buf;
    }
    function dispose(){
      for(const buf of buffers)gl.deleteBuffer(buf);
      buffers.length=0;
      if(sky)gl.deleteProgram(sky.prog);
      if(geo)gl.deleteProgram(geo.prog);
      sky=geo=null;
    }
    try{
      const type=path.coast?'#define COAST\n':'';
      sky=program(gl,skyVS,type+skyFS,['position'],['basis','stretch','night']);
      geo=program(gl,type+geometryVS,type+geometryFS,['p','n','col','mat'],['vp','eye','night','tide','opacity','cars[0]']);
      const skyBuf=make(new Float32Array([-1,-1,3,-1,-1,3]));
      const {array,chunks,horizon}=build(path,models,Buf);
      const world=make(array);
      const moving=make(dyn.a.byteLength);
      const night=path.night?1:0;
      let zoom=0;
      function bind(buffer){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        for(let i=0;i<4;i++){
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
        }
      }
      function draw(run,paint,dt=0){
        const car=run.player;
        const aspect=gl.drawingBufferWidth/Math.max(1,gl.drawingBufferHeight);
        zoom+=(Number(!!run.push)-zoom)*(1-Math.exp(-6*dt));
        const hood=run.camera===1,wide=run.camera===2;
        const fv=(hood?1.065:wide?.886:.936)+.0012*car.v+.064*zoom;
        const pos=path.point(car.s,car.lane);
        const ahead=path.point(car.s+(hood?16:wide?18:12),car.lane*(hood?.91:wide?.56:.71));
        const len=hood?-.64:(wide?13.38:9.76)+zoom*.54;
        const turn=Math.atan2(car.side,Math.max(7,car.v));
        const angle=pos.a+(hood?turn*(run.slip?1.48:.79):car.side*.004);
        const height=hood?(car.vehicle==='barq'?1.941:car.vehicle==='mawg'?1.364:1.482):wide?6.32:3.94;
        const ex=pos.x+len*Math.sin(angle),ez=pos.z-len*Math.cos(angle),ey=pos.y+height-len*pos.slope;
        m4persp(projection,fv,aspect,hood?.139:.39,1140);
        const look=hood?turn*6:0;
        m4look(view,ex,ey,ez,ahead.x-look*Math.cos(pos.a),ahead.y+(hood?.511:wide?-1.95:-.25),
          ahead.z-look*Math.sin(pos.a),0,1,0);
        m4mul(vp,projection,view);
        for(let i=0;i<3;i++){
          basis[i]=view[i*4];basis[i+3]=view[i*4+1];basis[i+6]=-view[i*4+2];
        }
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(sky.prog);
        gl.uniformMatrix3fv(sky.basis,false,basis);
        const tan=Math.tan(fv*.5);
        gl.uniform2f(sky.stretch,tan*aspect,tan);
        gl.uniform1f(sky.night,night);
        gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
        gl.drawArrays(gl.TRIANGLES,0,3);
        const {ghostStart,alpha}=vehicles(dyn,run,models,locations,paint);
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(geo.prog);
        gl.uniformMatrix4fv(geo.vp,false,vp);
        gl.uniform1f(geo.night,night);gl.uniform3f(geo.eye,ex,ey,ez);
        gl.uniform4fv(geo['cars[0]'],locations);
        if(path.coast)gl.uniform1f(geo.tide,run.time+2.8-run.clock);
        bind(world);
        gl.drawArrays(gl.TRIANGLES,0,horizon);
        const lo=chunks.find(c=>c.s+64>car.s-18);
        let end=lo.first;
        for(const c of chunks){
          if(c.s>car.s+431)break;
          end=c.first+c.count;
        }
        gl.drawArrays(gl.TRIANGLES,lo.first,end-lo.first);
        bind(moving);
        gl.bufferData(gl.ARRAY_BUFFER,dyn.a.subarray(0,dyn.n),gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES,0,ghostStart<0?dyn.n/10:ghostStart);
        if(ghostStart>=0){
          // A depth prepass keeps the back side and interior from stacking
          // multiple layers of translucent paint over the road.
          const n=dyn.n/10-ghostStart;
          gl.uniform1f(geo.opacity,alpha);
          gl.colorMask(false,false,false,false);
          gl.drawArrays(gl.TRIANGLES,ghostStart,n);
          gl.colorMask(true,true,true,true);
          gl.depthFunc(gl.EQUAL);
          gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.TRIANGLES,ghostStart,n);
          gl.disable(gl.BLEND);gl.depthFunc(gl.LESS);
        }
        for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);
      }
      return {draw,dispose};
    }catch(err){dispose();throw err;}
  }
  return {create};
})();
