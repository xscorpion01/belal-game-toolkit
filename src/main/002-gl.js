/* ============================ gl ============================ */
var cvs=document.getElementById('gl');
var IS_MOBILE=/Android|iPhone|iPad|iPod|Mobile|Opera Mini/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&window.innerWidth<1000);
var gl=cvs.getContext('webgl',{antialias:!IS_MOBILE,alpha:false,depth:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
if(!gl){document.getElementById('start').innerHTML='<h1>WebGL</h1><p>المتصفح مش بيدعم WebGL</p>';return;}
/* pick a quality tier from the renderer string, unless the player already chose one */
if(typeof BelalMobile!=='undefined'&&BelalMobile.autoQuality)BelalMobile.autoQuality(gl);

function mkShader(type,src){
  var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.error('SHADER',gl.getShaderInfoLog(s),src);return null;}
  return s;
}
function mkProg(vs,fs){
  var p=gl.createProgram();
  var a=mkShader(gl.VERTEX_SHADER,vs),b=mkShader(gl.FRAGMENT_SHADER,fs);
  if(!a||!b)return null;
  gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error('LINK',gl.getProgramInfoLog(p));return null;}
  return p;
}

var VS_MAIN=[
'attribute vec3 aPos;attribute vec3 aNrm;attribute vec3 aCol;attribute float aSpec;',
'uniform highp mat4 uVP;uniform vec3 uCam;uniform vec3 uSunDir;uniform vec2 uFog;uniform mat4 uLightVP;uniform float uAmbBoost;uniform highp float uNight;',
'varying vec3 vCol;varying float vFog;varying float vSpec;varying vec3 vW;',
'varying vec2 vUV;varying float vTile;varying vec3 vL;varying float vNy;varying vec3 vMetal;',
'void main(){',
'  gl_Position=uVP*vec4(aPos,1.0);',
'  vL=(uLightVP*vec4(aPos,1.0)).xyz;',
'  vec3 n=normalize(aNrm);',
'  float d=max(dot(n,uSunDir),0.0);',
'  float hemi=0.5+0.5*n.y;',
'  vec3 ambD=mix(vec3(0.27,0.26,0.31),vec3(0.47,0.54,0.69),hemi);',
'  vec3 ambN=mix(vec3(0.030,0.042,0.080),vec3(0.070,0.090,0.155),hemi);',
'  vec3 amb=mix(ambD,ambN,uNight);',
'  amb=mix(amb,vec3(1.00,0.86,0.68),uAmbBoost*0.95);',
'  vec3 sunC=mix(vec3(1.30,1.02,0.72),vec3(0.30,0.38,0.62),uNight);',
'  float sunA=mix(1.28,0.22,uNight);',
'  float band=fract(sin(dot(floor(aPos.xz*0.055),vec2(12.9898,78.233)))*43758.5453);',
'  float cloud=smoothstep(0.18,0.92,band);',
'  vec3 light=amb+sunC*d*sunA*(1.0-uAmbBoost*0.90)*mix(0.62,1.14,cloud);',
  /* layer 4: a colour brighter than white is a material that makes its own light - a neon tube,
     a backlit sign, a lamp lens. those used to be multiplied by the sun like everything else, so
     at night every sign in the city went dark. the part above white is kept out of the light
     multiply and stays lit, and it gets a little stronger after dark. */
'  vec3 emC=max(aCol-vec3(1.0),vec3(0.0));',
'  vCol=aCol*light+emC*(0.55+0.75*uNight);',
'  vec3 vd=normalize(uCam-aPos);',
'  vec3 h=normalize(uSunDir+vd);',
'  /* the tile id rides in the integer part of aSpec so the buffers stay unchanged */',
'  vTile=floor(aSpec/8.0);',
'  float sp=aSpec-vTile*8.0;',
'  /* layer 3: one exponent for the whole city made every surface the same plastic. gloss now',
'     comes from what the surface already is - its tile id - so glass and metal throw a tight',
'     highlight and mirror the sky, concrete and pavement stay dull, asphalt throws almost none. */',
'  float mGloss=0.34;',
'  if(vTile<1.5)mGloss=0.04;',
'  else if(vTile<2.5)mGloss=0.16;',
'  else if(vTile>5.5&&vTile<6.5)mGloss=0.22;',
'  else if(vTile>6.5&&vTile<7.5)mGloss=0.92;',
'  else if(vTile>17.5&&vTile<18.5)mGloss=0.88;',
'  else if(vTile>30.5&&vTile<31.5)mGloss=0.90;',
'  vSpec=pow(max(dot(n,h),0.0),mix(10.0,180.0,mGloss))*mix(0.30,1.60,mGloss);',
  /* layer 3: a metal does not only catch the sun, it mirrors the world around it. the reflected
     ray is followed to the sky gradient (warm ground below the horizon, cool sky above) and the
     reflection is sharpened at grazing angles, which is the cue that separates metal from paint.
     computed here in the vertex shader, so it costs nothing per pixel. */
'  vec3 Rf=reflect(-vd,n);',
'  float skyT=clamp(Rf.y*0.5+0.5,0.0,1.0);',
'  float fres=0.28+0.72*pow(1.0-max(dot(n,vd),0.0),3.0);',
'  vec3 skyC=mix(vec3(0.20,0.18,0.16),vec3(0.50,0.60,0.80),skyT);',
'  vMetal=skyC*fres*mGloss*mGloss*1.25*mix(1.0,0.45,uNight);',
'  vec3 an=abs(n);',
'  if(an.y>0.6)vUV=vec2(aPos.x,aPos.z);',
'  else if(an.x>0.6)vUV=vec2(aPos.z,aPos.y);',
'  else vUV=vec2(aPos.x,aPos.y);',
'  vW=aPos;',
'  vNy=n.y;',
'  vFog=0.0;',
'}'].join('\n');

var FS_MAIN=[
'precision mediump float;',
'  vec3 grade(vec3 c){','    c=max(c,vec3(0.0));','    c=vec3(1.0)-exp(-c*1.80);','    float l=dot(c,vec3(0.299,0.587,0.114));','    c*=mix(vec3(0.88,0.95,1.10),vec3(1.10,1.02,0.90),smoothstep(0.10,0.72,l));','    c=mix(vec3(l),c,1.14);','    return c*0.99+vec3(0.010,0.012,0.016);','  }',
'#define GRADE grade',
'uniform vec3 uFogColor;uniform float uAlpha;uniform float uFogMul;uniform vec3 uTint;uniform float uTintAmt;',
'uniform highp vec3 uCam;uniform highp vec2 uFog;',
'varying vec3 vCol;varying float vFog;varying float vSpec;varying vec3 vW;',
'  /* value noise, two octaves: material variation has to look like the surface, not like a',
'     screen pattern, so the gloss is modulated by noise in world space rather than by a sine',
'     grid that would read as a texture fault. */',
'  float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'  float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
'    float a=h21(i),b=h21(i+vec2(1.0,0.0)),c=h21(i+vec2(0.0,1.0)),d=h21(i+vec2(1.0,1.0));',
'    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}',
'varying vec2 vUV;varying float vTile;varying vec3 vL;varying float vNy;varying vec3 vMetal;',
'uniform sampler2D uTex;uniform float uMirror;uniform float uDbg;',
'uniform sampler2D uShadow;uniform float uShadowOn;uniform vec2 uShTexel;',
'uniform highp float uNight;uniform highp vec4 uLamp[4];uniform float uPool;uniform float uIndoor;uniform highp vec4 uCar[8];',
'uniform sampler2D uRefl;uniform float uReflOn;uniform vec2 uRes;uniform float uReflHz;uniform float uGTime;uniform float uWet;',
'void main(){',
'  vec2 to=vec2(mod(vTile,8.0),floor(vTile/8.0))*vec2(0.125,0.25);',
  /* a vertical face tiles its V in world METRES, and fract() jumps at every wrap: the GPU sees a
     derivative spike on that one row and drops the whole row to the coarsest mip, which is the
     smeared diagonal hatch that was running across every interior wall at 2.94 m. 1/4.4 puts the
     only wrap of an interior wall at the ceiling line, under the cornice, instead of mid-wall. */
'  float vsc=(abs(vNy)<0.60)?0.2273:0.3400;',
'  vec2 tw=fract(vUV*vec2(0.3400,vsc));',
'  if(uMirror>0.5)tw=abs(tw*2.0-1.0);',
'  vec2 uv=to+vec2(0.0030,0.0030)+tw*vec2(0.1180,0.2390);',
'  float isPud=step(39.5,vTile);',
'  vec4 tx=(isPud>0.5)?vec4(1.0):texture2D(uTex,uv);',
  /* the hand box filter that sat here banded the whole world: four taps at a fixed uv offset
     walk out of the atlas cell and average the neighbours in. reverted. */
'  if(tx.a<0.42)discard;',
'  vec3 tex=tx.rgb;',
  /* a room with one flat value per surface reads as a cardboard box: every junction is a bare
     line. darkening the wall where it meets the floor and where it meets the ceiling is a
     material change with no new geometry, and it is what gives the corners something to sit in.
     interiors are all the same shell, 4.4 m high, standing on y=0. */
'  float ao=1.0;',
'  if(uIndoor>0.5&&abs(vNy)<0.60){',
'    ao*=mix(0.66,1.0,smoothstep(0.02,0.62,vW.y));',
'    ao*=mix(0.78,1.0,smoothstep(0.02,0.55,4.40-vW.y));',
'  }',
'  vec3 c=mix(vCol*tex,uTint,uTintAmt)*ao+vec3(1.0,0.97,0.9)*vSpec+vMetal;',
'  /* layer 3: a material is not uniform across a whole street. the gloss varies inside each',
'     surface - polished and dull patches in the asphalt, streaks on glass, grime in the pavement',
'     joints - so the highlight and the sky reflection wander instead of holding one value for the',
'     whole tile. driven by world position, so the pattern stays put on the surface as the camera',
'     moves, which is what separates a material from a moving screen effect. */',
'  float pn=0.55+0.90*(0.62*vn2(vW.xz*0.75)+0.38*vn2(vW.xz*2.30));',
'  if(isPud<0.5)c+=(vec3(1.0,0.97,0.9)*vSpec+vMetal)*(pn-1.0);',
'  float cs=0.0;',
'  if(vNy>0.45){',
'    for(int ci=0;ci<8;ci++){',
'      vec4 k=uCar[ci];',
'      if(k.w<=0.0)continue;',
'      float ddx=vW.x-k.x, ddz=vW.z-k.z;',
'      float dd=sqrt(ddx*ddx+ddz*ddz)/k.z;',
'      cs+=k.w*(1.0-smoothstep(0.52,1.0,dd));',
'    }',
'    cs=clamp(cs,0.0,0.82);',
'  }',
'  if(isPud>0.5){',
'    vec2 suv=gl_FragCoord.xy/uRes;',
'    vec2 rp=vec2(sin(vW.x*3.1+uGTime*1.7)+sin(vW.z*4.3-uGTime*2.1),',
'                 cos(vW.z*3.7+uGTime*1.3)+sin(vW.x*2.7-uGTime*1.9))*0.0042;',
'    vec3 refl=texture2D(uRefl,clamp(vec2(suv.x,2.0*uReflHz-suv.y)+rp,vec2(0.002),vec2(0.998))).rgb;',
'    vec3 vdp=normalize(uCam-vW);',
'    float fr=0.30+0.70*pow(1.0-clamp(vdp.y,0.0,1.0),2.0);',
  /* at night the street is dark, so a straight reflection turns the puddle into a black hole in
     the pavement. the reflected light is lifted after dark, which is also how a wet street reads
     at night: the puddle is the brightest thing on the pavement because it is the only thing
     showing you the lamps. */
'    refl*=mix(vec3(1.0),vec3(1.45,1.40,1.55),uNight);',
  /* sediment and depth: a real puddle is not an even sheet of glass, and a uniform tint is what
     made the first pass read as blue paint. the weight wanders across the surface. */
'    float mott=0.72+0.28*sin(vW.x*7.3+vW.z*5.1)*sin(vW.z*3.9-vW.x*2.3);',
'    vec3 water=mix(vec3(0.040,0.052,0.072),refl*vec3(0.92,0.96,1.02),clamp(mix(0.30,0.92,fr)*mott,0.0,0.95));',
'    float rip=sin(vW.x*2.3+uGTime*1.1)*sin(vW.z*2.9-uGTime*0.9);',
'    water+=vec3(0.90,0.95,1.0)*pow(max(0.0,rip),6.0)*0.12;',
'    c=mix(c,water,uReflOn);',
'  }',
'  /* the street itself is wet: at a grazing angle the asphalt shows the buildings, the signs and',
'     the cars above it, the way a wet road does. it reads the same frame the puddles read, so it',
'     costs one extra texture fetch on road pixels and no second pass. it fades out as the camera',
'     looks straight down, because a dry-looking road under the wheels and a wet one at the',
'     horizon is exactly how a wet street reads. */',
'  else if(uReflOn>0.5&&vTile>0.5&&vTile<1.5){',
'    vec2 suv=gl_FragCoord.xy/uRes;',
'    vec3 vdp=normalize(uCam-vW);',
'    float fr=pow(1.0-clamp(vdp.y,0.0,1.0),2.0);',
'    float wp=0.62+0.38*smoothstep(0.10,0.90,fract(sin(dot(floor(vW.xz*0.24),vec2(12.9898,78.233)))*43758.5453));',
'    vec2 rp=vec2(sin(vW.x*2.9+uGTime*1.3)+sin(vW.z*3.7-uGTime*1.7),0.0)*0.0016;',
'    vec3 refl=vec3(0.0);float ws=0.0;',
'    for(int i=0;i<3;i++){',
'      float t=float(i)*0.006;float wgt=1.0-float(i)*0.28;',
'      refl+=texture2D(uRefl,clamp(vec2(suv.x,2.0*uReflHz-suv.y+t)+rp,vec2(0.002),vec2(0.998))).rgb*wgt;',
'      ws+=wgt;',
'    }',
'    refl/=ws;',
'    c*=mix(1.0,0.58,uWet);',
'    c=mix(c,refl*vec3(0.86,0.91,1.0),clamp(fr*mix(0.40,0.95,uWet)*wp,0.0,0.94));',
'    c+=refl*refl*mix(0.10,0.45,uWet)*fr;',
'  }',
'  if(uNight>0.02){',
'    float win=smoothstep(0.015,0.09,tex.b-tex.r)*step(0.30,tex.b)*(1.0-step(0.35,abs(vNy)));',
'    float ch=fract(sin(dot(floor(vW.xz*0.85),vec2(12.9898,78.233))+floor(vW.y*0.85)*3.17)*43758.5453);',
'    float h2v=fract(ch*17.31);',
'    float on=step(0.58,ch);',
'    c+=uNight*win*on*(0.70+0.60*h2v)*vec3(1.10,0.80,0.44)*1.65;',
'    if(vNy>0.55){',
'      float pool=0.0;',
'      for(int li=0;li<4;li++){',
'        float dl=length(vW.xz-uLamp[li].xy);',
'        float f=1.0-clamp(dl/uLamp[li].z,0.0,1.0);',
'        float lh=fract(sin(dot(floor(uLamp[li].xy),vec2(12.9898,78.233)))*43758.5453);',
  /* layer 9: bad lights. not every lamp in this city works. a quarter of them are dying: the
     pool under them drops to a fifth of the light the others throw, so a street at night is lit
     in patches with dead stretches between, instead of one even wash. */
'        float lw=(lh>0.24)?1.0:0.20;',
'        pool+=uLamp[li].w*f*f*f*lw;',
'      }',
'      c+=uNight*pool*tex*vec3(1.35,0.96,0.52)*1.30*uPool;',
'    }',
'  }',
'  c*=1.0-cs;',
'  if(uShadowOn>0.5){',
'    vec3 p=vL*0.5+0.5;',
'    if(p.x>0.003&&p.x<0.997&&p.y>0.003&&p.y<0.997&&p.z<0.999){',
'      /* the bias was 0.0034 and on large flat ground that is marginal: the depth comparison',
'         passes on some shadow texels and fails on others, so the lawn came out as a lattice of',
'         lit dashes every shadow texel. raised to 0.0058, which is still far short of what',
'         detaches a shadow from what casts it: the car keeps its contact under the sills. */',
'      float d=p.z-0.0058;float s=0.0;',
'      /* per-pixel rotated 8-tap pcf: a fixed kernel made the shadow edge a visible',
'         staircase on the ground, the rotation turns those steps into fine grain */',
'      float ang=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2831853;',
'      float ca=cos(ang),sa=sin(ang);',
'      float rr=2.55;',
'      s+=step(d,texture2D(uShadow,p.xy+vec2(ca,sa)*rr*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy+vec2(-sa,ca)*rr*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy-vec2(ca,sa)*rr*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy-vec2(-sa,ca)*rr*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy+vec2(ca-sa,sa+ca)*(rr*0.55)*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy+vec2(-sa-ca,ca-sa)*(rr*0.55)*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy-vec2(ca-sa,sa+ca)*(rr*0.55)*uShTexel).r);',
'      s+=step(d,texture2D(uShadow,p.xy-vec2(-sa-ca,ca-sa)*(rr*0.55)*uShTexel).r);',
'      /* fade the shadow out at the edge of the map: the hard cutoff drew a bright 1px line across the road */',
'      float se=smoothstep(0.004,0.055,p.x)*smoothstep(0.996,0.945,p.x)*smoothstep(0.004,0.055,p.y)*smoothstep(0.996,0.945,p.y);',
'      c*=mix(0.58,1.0,clamp(s*0.125,0.0,1.0)*se);',
'    }',
'  }',
'  float fd=length(uCam-vW);',
'  float fg=clamp((fd-uFog.x)/(uFog.y-uFog.x),0.0,1.0);',
'  c=mix(c,uFogColor,fg*uFogMul);',
'  c=GRADE(c);',
'  if(uDbg>0.5){',
'    if(uDbg<1.5)c=vec3(tw,0.0);',
'    else if(uDbg<2.5)c=vec3(vSpec,vSpec,vSpec);',
'    else if(uDbg<3.5)c=tex;',
'    else if(uDbg<4.5)c=vec3(fg);',
'    else if(uDbg<5.5){float t=vTile;c=vec3(mod(t,3.0)/2.0,mod(floor(t/3.0),3.0)/2.0,mod(floor(t/9.0),3.0)/2.0);}',
'    else if(uDbg<6.5){c=vec3(step(0.5,fract(vW.y*1.0)),step(0.5,fract(vW.y*0.1)),0.0);}',
'    else {c=vec3(clamp(vW.y*0.05,0.0,1.0),clamp(vW.x*0.005+0.5,0.0,1.0),0.0);}',
'  }',
'  gl_FragColor=vec4(c,uAlpha);',
'}'].join('\n');

var VS_SKY=[
'attribute vec2 aP;varying vec2 vUV;',
'void main(){vUV=aP*0.5+0.5;gl_Position=vec4(aP,0.0,1.0);}'].join('\n');
var FS_SKY=[
'precision mediump float;',
'  vec3 grade(vec3 c){','    c=max(c,vec3(0.0));','    c=vec3(1.0)-exp(-c*1.80);','    float l=dot(c,vec3(0.299,0.587,0.114));','    c*=mix(vec3(0.88,0.95,1.10),vec3(1.10,1.02,0.90),smoothstep(0.10,0.72,l));','    c=mix(vec3(l),c,1.14);','    return c*0.99+vec3(0.010,0.012,0.016);','  }',

'uniform vec2 uRes;uniform vec2 uSun;uniform vec3 uTop;uniform vec3 uHor;uniform vec3 uSunCol;uniform float uHaze;',
'uniform float uNight;uniform float uOver;uniform float uTime;uniform vec3 uMoonDir;uniform vec3 uCamF;uniform vec3 uCamR;uniform vec3 uCamU;uniform float uTan;uniform float uAsp;',
'varying vec2 vUV;',
'void main(){',
'  float h=clamp(vUV.y,0.0,1.0);',
'  float t=pow(h,0.62);',
'  vec3 c=mix(uHor,uTop,t);',
'  c=mix(c,uHor,smoothstep(0.16,0.0,h)*0.55);',
'  vec2 sd=(vUV-uSun)*vec2(uRes.x/max(uRes.y,1.0),1.0);',
'  float r2=dot(sd,sd);',
'  float sr=sqrt(r2);',
'  /* the old sun was one wide exp(-r2*3.2) plus a fuzzy smoothstep blob: no limb, no hot core, */',
'  /* and the glow spread far enough to wash the whole horizon band to cream. */',
'  float sunny=(1.0-uNight)*(1.0-uOver);',
'  c+=uSunCol*exp(-sr*26.0)*0.20*sunny;',
'  c+=uSunCol*exp(-sr*105.0)*0.40*sunny;',
'  float disc=smoothstep(0.0210,0.0186,sr);',
'  vec3 dcol=mix(uSunCol*vec3(1.06,0.86,0.62),vec3(1.0,0.99,0.96),smoothstep(0.0210,0.0060,sr));',
'  c+=dcol*disc*1.55*sunny;',
'  vec2 cp=vUV*vec2(uRes.x/max(uRes.y,1.0),1.0)*3.1+vec2(2.3,0.7);',
'  float n=0.0,amp=0.58;',
'  for(int i=0;i<5;i++){ n+=amp*sin(cp.x*1.6+cp.y*0.8+float(i)*1.7)*sin(cp.y*1.2-cp.x*0.6+float(i)*2.3); cp*=2.05; amp*=0.52; }',
'  float cl=smoothstep(-0.02,0.40,n)*smoothstep(0.02,0.20,h)*(1.0-smoothstep(0.60,1.0,h)*0.55);',
'  vec3 cloudCol=mix(vec3(0.74,0.79,0.88),vec3(1.0,1.0,1.0),smoothstep(0.05,0.75,n));',
'  cloudCol=mix(cloudCol,uSunCol,exp(-sr*4.5)*0.50);',
'  cloudCol*=mix(1.0,0.22,uNight);',
'  cloudCol=mix(cloudCol,uHor*0.92,uOver);',
'  cl=mix(cl,0.35+0.65*cl,uOver);',
'  c=mix(c,cloudCol,cl*0.95);',
'  if(uNight>0.02){',
'    vec3 dir=normalize(uCamF+uCamR*(vUV.x*2.0-1.0)*uAsp*uTan+uCamU*(vUV.y*2.0-1.0)*uTan);',
'    vec3 sp=dir*90.0;',
'    vec3 ip=floor(sp);',
'    vec3 fp=fract(sp)-0.5;',
'    float h1=fract(sin(dot(ip,vec3(12.9898,78.233,37.719)))*43758.5453);',
'    float h2=fract(sin(dot(ip,vec3(39.346,11.135,83.155)))*43758.5453);',
'    float blob=1.0-smoothstep(0.04,0.24,length(fp));',
'    float st=step(0.70,h1)*blob*(0.35+0.65*h2);',
'    float tw=0.72+0.28*sin(uTime*1.7+h1*60.0);',
'    c+=uNight*st*tw*vec3(0.88,0.93,1.0)*smoothstep(0.02,0.26,dir.y)*2.9;',
'    float md=dot(dir,normalize(uMoonDir));',
'    float disc=smoothstep(0.99860,0.99930,md);',
'    float halo=exp(-(1.0-md)*90.0)*0.55+exp(-(1.0-md)*900.0)*0.65;',
'    c+=uNight*(disc*vec3(1.0,0.98,0.92)*2.30+halo*vec3(0.55,0.63,0.86));',
'  }',
'  c=grade(c);',
'  gl_FragColor=vec4(c,1.0);',
'}'].join('\n');

var prog=mkProg(VS_MAIN,FS_MAIN);
var progSky=mkProg(VS_SKY,FS_SKY);
if(!prog||!progSky){document.body.innerHTML='<div style="padding:24px;font-size:16px">حصل خطأ في تشغيل الرسومات (shader). جرّب متصفح تاني.</div>';return;}

var U={};
['uVP','uCam','uSunDir','uFog','uFogColor','uAlpha','uFogMul','uTint','uTintAmt','uTex','uMirror','uDbg','uShadow','uShadowOn','uShTexel','uLightVP','uAmbBoost','uNight','uLamp','uPool','uIndoor','uRefl','uReflOn','uRes','uReflHz','uGTime','uWet'].forEach(function(k){U[k]=gl.getUniformLocation(prog,k);});

/* ---------- surface atlas: 4x4 tiles drawn once at startup ---------- */
var TEX=gl.createTexture();
(function buildAtlas(){
  var TS=128, N=8, ROWS=4, cv=document.createElement('canvas');
  cv.width=TS*N; cv.height=TS*ROWS;
  var x=cv.getContext('2d');
  function cell(i){return [(i%N)*TS,((i/N)|0)*TS];}
  function fill(i,col){var c=cell(i);x.fillStyle=col;x.fillRect(c[0],c[1],TS,TS);}
  function speck(i,n,cols,rmin,rmax){
    var c=cell(i);
    for(var k=0;k<n;k++){
      x.fillStyle=cols[(Math.random()*cols.length)|0];
      var r=rmin+Math.random()*(rmax-rmin);
      x.fillRect(c[0]+Math.random()*TS,c[1]+Math.random()*TS,r,r);
    }
  }
  /* 0 plain */
  fill(0,'#ffffff');
  /* 1 asphalt: coarser and with more contrast, so the street reads as tarmac at 390p
     instead of a flat grey plane. the patch blobs break up the repeat. */
  fill(1,'#74777d');
  speck(1,1500,['#63666c','#7c7f86','#8a8d94','#585b61','#6b6e74'],1,3);
  (function(){var c=cell(1);
    for(var k=0;k<7;k++){
      var pw=12+Math.random()*26, ph=10+Math.random()*22;
      x.globalAlpha=0.05+Math.random()*0.07;
      x.fillStyle=(Math.random()<0.5)?'#4e5157':'#8f9299';
      var ex=c[0]+Math.random()*TS, ey=c[1]+Math.random()*TS, er=Math.random()*3.14;
      for(var ox=-TS;ox<=TS;ox+=TS)for(var oy=-TS;oy<=TS;oy+=TS){
        x.beginPath();
        x.ellipse(ex+ox,ey+oy,pw*0.5,ph*0.5,er,0,6.283);
        x.fill();
      }
    }
    x.globalAlpha=1;})();
  speck(1,300,['#9a9da4','#7f828a'],1,2);
  /* 2 pavement */
  fill(2,'#dedbd3');
  /* grout: 3 px at low contrast. 2-px high-contrast lines alias into dashed light lines
     across the pavement at distance, with no mipmaps to blur them. */
  (function(){var c=cell(2);x.strokeStyle='#d0cdc5';x.lineWidth=3;
    for(var i=0;i<=TS;i+=32){x.beginPath();x.moveTo(c[0]+i,c[1]);x.lineTo(c[0]+i,c[1]+TS);x.stroke();
      x.beginPath();x.moveTo(c[0],c[1]+i);x.lineTo(c[0]+TS,c[1]+i);x.stroke();}})();
  speck(2,420,['#c8c5bd','#aeaba3','#d5d2ca','#a8a59d'],1,2);
  /* 3 grass */
  /* grass: it was a bright spring green (95,138,74) and a desert city does not have one.
     the green channel came down and the red and blue came up, so it reads as a dry lawn that
     has been watered a bit rather than as a texture someone dropped in. */
  fill(3,'#6e7f57');
  speck(3,2600,['#79885c','#849463','#5f6f4b','#8f9d6e','#55644a'],1,3);
  speck(3,420,['#4d5a3d','#98a377'],2,4);
  /* 4 sand */
  fill(4,'#f2e4bb');speck(4,900,['#dcc99a','#efe2ba','#d3bf90'],1,3);
  /* 5 brick */
  fill(5,'#cf9a78');
  (function(){var c=cell(5);x.strokeStyle='#b08063';x.lineWidth=2;
    for(var r=0;r<TS;r+=16){x.beginPath();x.moveTo(c[0],c[1]+r);x.lineTo(c[0]+TS,c[1]+r);x.stroke();
      var off=((r/16)%2)?16:0;
      for(var q=off;q<TS;q+=32){x.beginPath();x.moveTo(c[0]+q,c[1]+r);x.lineTo(c[0]+q,c[1]+r+16);x.stroke();}}})();
  /* 6 concrete panels */
  fill(6,'#ece8df');
  (function(){var c=cell(6);x.strokeStyle='#d6d2c9';x.lineWidth=2;
    for(var i=0;i<=TS;i+=42){x.beginPath();x.moveTo(c[0]+i,c[1]);x.lineTo(c[0]+i,c[1]+TS);x.stroke();}})();
  speck(6,260,['#c4c0b7','#d8d4cb'],1,2);
  /* 7 glass curtain wall */
  fill(7,'#6e93b0');
  (function(){var c=cell(7);
    for(var r=0;r<TS;r+=21)for(var q=0;q<TS;q+=26){
      x.fillStyle=(Math.random()<0.5)?'#7ba2c0':'#5f87a3';x.fillRect(c[0]+q+1,c[1]+r+1,24,19);}
    x.strokeStyle='#9fb4c6';x.lineWidth=2;
    for(var r2=0;r2<=TS;r2+=21){x.beginPath();x.moveTo(c[0],c[1]+r2);x.lineTo(c[0]+TS,c[1]+r2);x.stroke();}})();
  /* 8 carpet */
  fill(8,'#6d9a7e');speck(8,700,['#659274','#77a488','#5e8a6c'],1,2);
  /* 9 floor tiles */
  fill(9,'#f2ece0');
  (function(){var c=cell(9);x.strokeStyle='#c3bcac';x.lineWidth=2;
    for(var i=0;i<=TS;i+=64){x.beginPath();x.moveTo(c[0]+i,c[1]);x.lineTo(c[0]+i,c[1]+TS);x.stroke();
      x.beginPath();x.moveTo(c[0],c[1]+i);x.lineTo(c[0]+TS,c[1]+i);x.stroke();}})();
  /* 10 roof gravel */
  fill(10,'#8b8c90');speck(10,1100,['#7e7f83','#98999d','#85868a'],1,3);
  /* 11 wood */
  fill(11,'#b58a62');
  (function(){var c=cell(11);x.strokeStyle='#774f31';x.lineWidth=2;
    /* the planks were ruled at a fixed 12 px, and a fixed period tiles into concentric rings
       the moment the floor is seen at a grazing angle. the spacing wanders, and grain flecks
       break what is left, so there is no single period for the eye to beat against. */
    var yy=0,k=0;
    while(yy<TS){x.beginPath();x.moveTo(c[0],c[1]+yy);x.lineTo(c[0]+TS,c[1]+yy);x.stroke();
      yy+=9+((k*7)%11);k++;}
    x.fillStyle='rgba(126,86,54,0.50)';
    for(var f2=0;f2<30;f2++){x.fillRect(c[0]+((f2*53)%TS),c[1]+((f2*37)%TS),7,2);}
  })();

  /* ---------- building facades (13..19) ---------- */
  function frame(i,x0,y0,w,h,wall,glass,frameCol){
    var c=cell(i);
    x.fillStyle=frameCol;x.fillRect(c[0]+x0-2,c[1]+y0-2,w+4,h+4);
    var g=x.createLinearGradient(c[0]+x0,c[1]+y0,c[0]+x0+w,c[1]+y0+h);
    g.addColorStop(0,glass[0]);g.addColorStop(0.55,glass[1]);g.addColorStop(1,glass[0]);
    x.fillStyle=g;x.fillRect(c[0]+x0,c[1]+y0,w,h);
    x.fillStyle='rgba(255,255,255,0.30)';
    x.beginPath();x.moveTo(c[0]+x0+3,c[1]+y0+h-3);x.lineTo(c[0]+x0+w*0.55,c[1]+y0+3);
    x.lineTo(c[0]+x0+w*0.78,c[1]+y0+3);x.lineTo(c[0]+x0+3+w*0.25,c[1]+y0+h-3);x.closePath();x.fill();
  }
  /* 13 facade: concrete, ONE window per tile. The tile repeats every 2.94 m of world, so
     one window here is a window every 2.94 m on the building - the grid comes off the
     texture instead of costing 24 boxes a floor. */
  fill(13,'#cfc8bb');
  (function(){var c=cell(13);
    x.fillStyle='#bcb5a7';x.fillRect(c[0]+32,c[1]+18,64,80);
    var g=x.createLinearGradient(c[0]+36,c[1]+22,c[0]+92,c[1]+92);
    g.addColorStop(0,'#33495a');g.addColorStop(0.55,'#5d7f95');g.addColorStop(1,'#2c3f4d');
    x.fillStyle=g;x.fillRect(c[0]+36,c[1]+22,56,74);
    x.fillStyle='#cfc8bb';x.fillRect(c[0]+62,c[1]+22,4,74);
    x.fillStyle='rgba(255,255,255,0.20)';
    x.beginPath();x.moveTo(c[0]+38,c[1]+94);x.lineTo(c[0]+62,c[1]+24);
    x.lineTo(c[0]+72,c[1]+24);x.lineTo(c[0]+48,c[1]+94);x.closePath();x.fill();
    x.fillStyle='#c7c0b2';x.fillRect(c[0]+28,c[1]+94,72,7);
    x.fillStyle='#bdb6a8';x.fillRect(c[0],c[1]+116,TS,12);
  })();
  speck(13,120,['#c6bfb2','#d8d1c4'],1,2);
  /* 14 facade: warm plaster, one window per tile over a balcony rail */
  fill(14,'#e6d8bd');
  (function(){var c=cell(14);
    x.fillStyle='#d6c7a9';x.fillRect(c[0]+34,c[1]+16,60,74);
    var g=x.createLinearGradient(c[0]+38,c[1]+20,c[0]+90,c[1]+86);
    g.addColorStop(0,'#2f4450');g.addColorStop(0.5,'#7fa0b4');g.addColorStop(1,'#33454f');
    x.fillStyle=g;x.fillRect(c[0]+38,c[1]+20,52,68);
    x.fillStyle='#e6d8bd';x.fillRect(c[0]+62,c[1]+20,4,68);
    x.fillStyle='rgba(255,255,255,0.22)';
    x.beginPath();x.moveTo(c[0]+40,c[1]+86);x.lineTo(c[0]+62,c[1]+22);
    x.lineTo(c[0]+71,c[1]+22);x.lineTo(c[0]+49,c[1]+86);x.closePath();x.fill();
    x.fillStyle='#cdbfa0';x.fillRect(c[0]+30,c[1]+88,68,6);
    /* balcony ledge: soft wide band, no 2-px balusters. A 2-px bar every 9 px aliases
       into a dashed light line across every wall at distance (no mipmaps on the atlas). */
    var lg=x.createLinearGradient(0,c[1]+96,0,c[1]+126);
    lg.addColorStop(0,'#cbbd9f');lg.addColorStop(0.35,'#dccdae');lg.addColorStop(0.8,'#e2d4b7');lg.addColorStop(1,'#e6d8bd');
    x.fillStyle=lg;x.fillRect(c[0],c[1]+96,TS,30);
    x.fillStyle='rgba(120,108,88,0.16)';x.fillRect(c[0],c[1]+96,TS,5);
  })();
  speck(14,150,['#ddceb2','#efe2c9'],1,2);
  /* 15 storefront: glass + awning + sign band */
  fill(15,'#2b3138');
  (function(){var c=cell(15);
    x.fillStyle='#1d2429';x.fillRect(c[0],c[1],TS,22);
    x.fillStyle='#f0e6cf';x.fillRect(c[0]+12,c[1]+6,46,10);
    x.fillStyle='#f5c451';x.fillRect(c[0]+70,c[1]+6,40,10);
    x.fillStyle='#c85b45';x.fillRect(c[0]+8,c[1]+24,112,18);
    x.fillStyle='#a94b39';for(var i=8;i<120;i+=16)x.fillRect(c[0]+i,c[1]+24,8,18);
    var g=x.createLinearGradient(c[0],c[1]+44,c[0]+TS,c[1]+TS);
    g.addColorStop(0,'#54707d');g.addColorStop(0.5,'#8fb0bd');g.addColorStop(1,'#425c69');
    x.fillStyle=g;x.fillRect(c[0]+6,c[1]+44,116,78);
    x.fillStyle='rgba(255,255,255,0.22)';
    x.beginPath();x.moveTo(c[0]+14,c[1]+118);x.lineTo(c[0]+54,c[1]+46);
    x.lineTo(c[0]+76,c[1]+46);x.lineTo(c[0]+36,c[1]+118);x.closePath();x.fill();
    x.fillStyle='#3a4348';x.fillRect(c[0]+58,c[1]+46,10,76);
    x.fillStyle='#242b30';x.fillRect(c[0],c[1]+122,TS,6);})();
  /* 16 office curtain wall: 2x2 panes per 2.94 m tile, so a tower reads as glass bays */
  fill(16,'#5d7f92');
  (function(){var c=cell(16);
    for(var r=0;r<2;r++)for(var q=0;q<2;q++){
      var lit=Math.random();
      x.fillStyle=lit<0.16?'#d9d2b4':(lit<0.62?'#6e94a8':'#4a6f82');
      x.fillRect(c[0]+q*64+5,c[1]+r*64+5,54,54);
    }
    x.strokeStyle='#8fa8b6';x.lineWidth=3;
    x.beginPath();x.moveTo(c[0],c[1]+64);x.lineTo(c[0]+TS,c[1]+64);x.stroke();
    x.beginPath();x.moveTo(c[0]+64,c[1]);x.lineTo(c[0]+64,c[1]+TS);x.stroke();
    x.strokeRect(c[0]+1,c[1]+1,TS-2,TS-2);
  })();
  /* 17 sandstone ashlar (mosque) */
  fill(17,'#dcc9a4');
  (function(){var c=cell(17);x.strokeStyle='#c8b48d';x.lineWidth=2;
    for(var r=0;r<TS;r+=24){x.beginPath();x.moveTo(c[0],c[1]+r);x.lineTo(c[0]+TS,c[1]+r);x.stroke();
      var off=((r/24)%2)?20:0;
      for(var q=off;q<TS;q+=40){x.beginPath();x.moveTo(c[0]+q,c[1]+r);x.lineTo(c[0]+q,c[1]+r+24);x.stroke();}}})();
  speck(17,320,['#d3bf98','#e6d5b2'],1,3);
  /* 18 ribbed metal panel */
  fill(18,'#9aa0a6');
  (function(){var c=cell(18);for(var i=0;i<TS;i+=10){
    x.fillStyle='rgba(255,255,255,0.10)';x.fillRect(c[0]+i,c[1],4,TS);
    x.fillStyle='rgba(0,0,0,0.10)';x.fillRect(c[0]+i+5,c[1],3,TS);}})();
  /* 19 dark tinted glass */
  fill(19,'#37424c');
  (function(){var c=cell(19);
    for(var r=0;r<TS;r+=22)for(var q=0;q<TS;q+=24){
      x.fillStyle=(Math.random()<0.5)?'#3d4a56':'#2f3a44';x.fillRect(c[0]+q+1,c[1]+r+1,22,20);}
    x.strokeStyle='#5b6874';x.lineWidth=1.5;
    for(var r2=0;r2<=TS;r2+=22){x.beginPath();x.moveTo(c[0],c[1]+r2);x.lineTo(c[0]+TS,c[1]+r2);x.stroke();}})();

  /* 22..27 shop signs: coloured panel + lettering in the band the sign box shows */
  (function(){
    var S=[['#c0392b','#ffffff'],['#1f6f8b','#ffffff'],['#e0a800','#22282e'],
           ['#2d7d46','#ffffff'],['#6c3fa0','#ffffff'],['#d35400','#ffffff']];
    var TXT=['سوبر ماركت','كافيه','صيدلية','مخبز','ملابس','مطعم'];
    for(var si=0;si<6;si++){
      var id=22+si, c=cell(id);
      x.fillStyle=S[si][0];x.fillRect(c[0],c[1],TS,TS);
      x.fillStyle='rgba(255,255,255,0.10)';x.fillRect(c[0],c[1]+TS*0.52,TS,TS*0.48);
      x.fillStyle=S[si][1];
      x.font='bold 30px system-ui,"Segoe UI",sans-serif';
      x.textAlign='center';x.textBaseline='middle';
      x.fillText(TXT[si],c[0]+TS/2,c[1]+TS*0.50);
      x.strokeStyle='rgba(255,255,255,0.55)';x.lineWidth=3;
      x.strokeRect(c[0]+5,c[1]+5,TS-10,TS-10);
    }
  })();
  /* 28 leaf cluster (alpha) */
  (function(){
    var c=cell(28), cx=c[0]+TS/2, cy=c[1]+TS/2, R=TS*0.455;
    x.clearRect(c[0],c[1],TS,TS);
    /* irregular silhouette */
    x.save();
    x.beginPath();
    for(var a=0;a<=72;a++){
      var th=a/72*6.283;
      var rr=R*(0.80+0.13*Math.sin(th*3+0.7)+0.08*Math.sin(th*5+2.1)+0.05*Math.sin(th*9+1.3));
      var px=cx+Math.cos(th)*rr, py=cy+Math.sin(th)*rr*0.97;
      if(a===0)x.moveTo(px,py);else x.lineTo(px,py);
    }
    x.closePath();
    x.fillStyle='#2e5a26';x.fill();
    x.clip();
    /* leaf detail inside the silhouette */
    for(var k=0;k<110;k++){
      var ang=Math.random()*6.283, rad=Math.pow(Math.random(),0.55)*R;
      var lx=cx+Math.cos(ang)*rad, ly=cy+Math.sin(ang)*rad*0.97;
      var lr=2.2+Math.random()*5.0, sh=Math.random();
      var g=Math.round(78+sh*66), rr2=Math.round(40+sh*40), bb=Math.round(28+sh*26);
      x.fillStyle='rgba('+rr2+','+g+','+bb+',1)';
      x.beginPath();x.ellipse(lx,ly,lr*1.4,lr,Math.random()*3.14,0,6.283);x.fill();
    }
    x.restore();
    /* punch sky holes so the cards read as leaves, not as a slab */
    x.save();
    x.globalCompositeOperation='destination-out';
    for(var h2=0;h2<46;h2++){
      var ha=Math.random()*6.283, hr=Math.pow(Math.random(),0.5)*R*0.94;
      var hx=cx+Math.cos(ha)*hr, hy=cy+Math.sin(ha)*hr*0.97;
      var hrr=1.6+Math.random()*5.2;
      x.beginPath();x.arc(hx,hy,hrr,0,6.283);x.fill();
    }
    x.restore();
  })();
  /* 29 awning canvas: two-tone stripes (tinted by the shop colour) */
  (function(){var c=cell(29);
    for(var i=0;i<TS;i+=32){
      x.fillStyle='#ffffff';x.fillRect(c[0]+i,c[1],16,TS);
      x.fillStyle='#bdbdbd';x.fillRect(c[0]+i+16,c[1],16,TS);
    }
    x.fillStyle='rgba(0,0,0,0.10)';x.fillRect(c[0],c[1]+TS-12,TS,12);
    x.fillStyle='rgba(255,255,255,0.25)';x.fillRect(c[0],c[1],TS,5);
  })();
  /* 30 shop entrance: metal frame + glazed double door with warm interior */
  (function(){var c=cell(30);
    x.fillStyle='#2b3137';x.fillRect(c[0],c[1],TS,TS);
    x.fillStyle='#f4d39b';x.fillRect(c[0]+12,c[1]+10,104,92);
    var g=x.createLinearGradient(c[0]+12,c[1]+10,c[0]+116,c[1]+102);
    g.addColorStop(0,'rgba(126,158,172,0.78)');g.addColorStop(1,'rgba(58,84,99,0.88)');
    x.fillStyle=g;x.fillRect(c[0]+12,c[1]+10,104,92);
    x.strokeStyle='#c3ccd3';x.lineWidth=7;x.strokeRect(c[0]+12,c[1]+10,104,92);
    x.beginPath();x.moveTo(c[0]+64,c[1]+10);x.lineTo(c[0]+64,c[1]+102);x.stroke();
    x.fillStyle='#d8dfe4';x.fillRect(c[0]+46,c[1]+54,10,5);x.fillRect(c[0]+72,c[1]+54,10,5);
    x.fillStyle='#1d2227';x.fillRect(c[0],c[1]+112,TS,16);
  })();
  /* 31 shelter / shopfront glazing */
  (function(){var c=cell(31);
    x.fillStyle='#a9c4d0';x.fillRect(c[0],c[1],TS,TS);
    x.fillStyle='rgba(255,255,255,0.40)';
    x.beginPath();x.moveTo(c[0]+12,c[1]+TS);x.lineTo(c[0]+TS-12,c[1]);
    x.lineTo(c[0]+TS-12,c[1]+26);x.lineTo(c[0]+34,c[1]+TS);x.closePath();x.fill();
    x.strokeStyle='rgba(255,255,255,0.55)';x.lineWidth=4;x.strokeRect(c[0]+4,c[1]+4,TS-8,TS-8);
  })();
  /* 12 white wall / plaster */
  fill(12,'#f7f2ea');speck(12,200,['#e8e2d8','#f6f1e8'],1,2);
  /* ---------- layer 5: old paint and rust ----------
     everything here has stood in the Cairo sun for years. rust bleeds down from the fixings,
     paint flakes off and leaves the bare wall showing, dirt collects along the foot. it is all
     painted straight into the atlas, so it costs nothing at run time: the same triangles just
     carry a weathered colour. */
  (function(){
    var sd=20270102;
    function rr(){sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff;}
    function streaks(id,count,c0,c1,c2,fromY,toY,len){
      var c=cell(id);
      for(var i=0;i<count;i++){
        var px=c[0]+rr()*TS, w=0.9+rr()*2.8, h=len*(0.35+rr()*0.95);
        var y0=c[1]+fromY+rr()*(toY-fromY);
        var g=x.createLinearGradient(0,y0,0,y0+h);
        g.addColorStop(0,c0);g.addColorStop(0.30,c1);g.addColorStop(1,c2);
        x.fillStyle=g;
        x.beginPath();
        x.moveTo(px,y0);x.lineTo(px+w,y0);
        x.lineTo(px+w*0.55,y0+h);x.lineTo(px-w*0.25,y0+h);
        x.closePath();x.fill();
      }
    }
    function blotch(id,count,col,rmin,rmax){
      var c=cell(id);
      for(var i=0;i<count;i++){
        var px=c[0]+rr()*TS, py=c[1]+rr()*TS, r=rmin+rr()*(rmax-rmin);
        var g=x.createRadialGradient(px,py,r*0.12,px,py,r);
        g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
        x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,6.283);x.fill();
      }
    }
    function foot(id,h,col){
      var c=cell(id);
      var g=x.createLinearGradient(0,c[1]+TS-h,0,c[1]+TS);
      g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,col);
      x.fillStyle=g;x.fillRect(c[0],c[1]+TS-h,TS,h);
    }
    function chips(id,count,col){
      var c=cell(id);x.fillStyle=col;
      for(var i=0;i<count;i++){
        var px=c[0]+rr()*TS, py=c[1]+rr()*TS, r=1.3+rr()*3.6;
        x.beginPath();
        for(var a=0;a<7;a++){var th=a/7*6.283, rad=r*(0.55+rr()*0.85);
          var vx=px+Math.cos(th)*rad, vy=py+Math.sin(th)*rad;
          if(a===0)x.moveTo(vx,vy);else x.lineTo(vx,vy);}
        x.closePath();x.fill();
      }
    }
    /* ribbed metal: the panel is the thing that rusts worst, and the streaks run the full tile */
    streaks(18,30,'rgba(126,66,30,0.42)','rgba(158,88,40,0.30)','rgba(92,48,24,0.08)',0,TS*0.5,TS*0.95);
    blotch(18,22,'rgba(138,70,30,0.34)',2.5,8.5);
    chips(18,16,'rgba(176,178,182,0.30)');
    /* bare concrete: rain streaks from every ledge, dirt at the foot */
    streaks(6,20,'rgba(88,80,70,0.30)','rgba(104,96,84,0.15)','rgba(70,64,56,0.04)',0,TS*0.45,TS*0.85);
    blotch(6,14,'rgba(78,72,62,0.16)',6,20);
    foot(6,26,'rgba(58,54,46,0.22)');
    /* painted plaster: paint flaking to the bare wall, and a dirty foot */
    streaks(12,12,'rgba(150,124,88,0.18)','rgba(168,144,108,0.12)','rgba(140,120,92,0.03)',0,TS*0.4,TS*0.7);
    chips(12,46,'rgba(198,184,160,0.70)');
    blotch(12,10,'rgba(160,148,126,0.14)',5,16);
    foot(12,22,'rgba(120,110,94,0.16)');
    /* facades: streaks start under the sill and run to the floor band */
    streaks(13,14,'rgba(96,88,76,0.20)','rgba(120,110,96,0.13)','rgba(88,80,70,0.03)',96,116,34);
    blotch(13,12,'rgba(120,112,98,0.14)',5,18);
    chips(13,30,'rgba(188,178,162,0.58)');
    /* rust bleeding out of the window fixings, straight down the wall under the sill */
    streaks(13,7,'rgba(122,70,36,0.30)','rgba(150,90,48,0.20)','rgba(100,58,30,0.04)',96,98,26);
    foot(13,14,'rgba(96,90,78,0.16)');
    streaks(14,12,'rgba(150,126,96,0.18)','rgba(172,150,118,0.12)','rgba(140,120,96,0.03)',90,104,30);
    chips(14,34,'rgba(206,190,164,0.60)');
    streaks(14,6,'rgba(126,74,38,0.26)','rgba(154,94,50,0.18)','rgba(102,60,32,0.04)',88,90,24);
    blotch(14,10,'rgba(168,152,126,0.12)',5,16);
    /* storefront: rust off the awning rail, dirt up from the pavement */
    streaks(15,10,'rgba(120,66,32,0.26)','rgba(150,86,42,0.18)','rgba(90,50,26,0.04)',40,52,60);
    foot(15,18,'rgba(40,38,34,0.30)');
    /* sandstone: the mosque still reads clean, just a little weather */
    streaks(17,8,'rgba(150,130,98,0.14)','rgba(168,150,118,0.10)','rgba(140,124,96,0.02)',0,TS*0.4,TS*0.6);
    /* flat roofs: tar patches and dirt pooling */
    blotch(10,20,'rgba(56,54,50,0.26)',5,22);
    /* tiled floors: grime along the wall line */
    foot(9,16,'rgba(58,54,48,0.18)');
    /* glazing: dust, so the shopfront glass stops looking brand new */
    blotch(31,12,'rgba(150,150,140,0.16)',5,18);
    /* brick: mortar staining */
    streaks(5,10,'rgba(110,90,72,0.16)','rgba(130,110,90,0.10)','rgba(100,84,68,0.02)',0,TS*0.4,TS*0.6);
  })();
  /* ---------- layer 6: old concrete and asphalt ----------
     a road that has been driven on: tar patches where it was cut and repaired, seams between
     the paving runs, cracks working out from the kerb, and oil where cars have stood. every
     shape is drawn wrapped nine times so it runs off one edge of the tile and back on the
     other, and the road has no visible repeat line. */
  (function(){
    var sd=60613;
    function rr(){sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff;}
    /* the nine offsets make a shape run off its own tile edge and back on, which is what
       stops a tile from showing a seam. they also let the shape cross into the NEXT cell:
       the pavement's pale "replaced slab" was landing inside the asphalt cell, and the road
       showed a pale lozenge every 2.94 m because of it. clip to the shape's own cell, so the
       wrap stays seamless inside the tile and cannot bleed into its neighbour. */
    function wrap(fn,c){
      if(c){x.save();x.beginPath();x.rect(c[0],c[1],TS,TS);x.clip();}
      for(var ox=-TS;ox<=TS;ox+=TS)for(var oy=-TS;oy<=TS;oy+=TS)fn(ox,oy);
      if(c)x.restore();
    }
    function crack(id,count,col,w){
      var c=cell(id);
      for(var i=0;i<count;i++){
        var px=c[0]+rr()*TS, py=c[1]+rr()*TS, a=rr()*6.283, len=TS*(0.30+rr()*0.80);
        var pts=[[px,py]], steps=4+Math.floor(rr()*4);
        for(var k=0;k<steps;k++){a+=(rr()-0.5)*1.15;px+=Math.cos(a)*len/steps;py+=Math.sin(a)*len/steps;pts.push([px,py]);}
        var lw=w*(0.7+rr()*0.7);
        wrap(function(ox,oy){
          x.strokeStyle=col;x.lineWidth=lw;x.lineCap='round';
          x.beginPath();x.moveTo(pts[0][0]+ox,pts[0][1]+oy);
          for(var j=1;j<pts.length;j++)x.lineTo(pts[j][0]+ox,pts[j][1]+oy);
          x.stroke();
        },c);
      }
    }
    function patch(id,count,fill){
      var c=cell(id);
      for(var i=0;i<count;i++){
        var w=TS*(0.20+rr()*0.34), h=TS*(0.15+rr()*0.28);
        var px=c[0]+rr()*(TS-w), py=c[1]+rr()*(TS-h);
        var jag=[];for(var a2=0;a2<12;a2++)jag.push(0.84+rr()*0.30);
        wrap(function(ox,oy){
          x.fillStyle=fill;
          x.beginPath();
          for(var a3=0;a3<12;a3++){var th=a3/12*6.283;
            var vx=px+ox+w/2+Math.cos(th)*w/2*jag[a3], vy=py+oy+h/2+Math.sin(th)*h/2*jag[a3];
            if(a3===0)x.moveTo(vx,vy);else x.lineTo(vx,vy);}
          x.closePath();x.fill();
        },c);
      }
    }
    function stain(id,count,col,rmin,rmax){
      var c=cell(id);
      for(var i=0;i<count;i++){
        var px=c[0]+rr()*TS, py=c[1]+rr()*TS, r=rmin+rr()*(rmax-rmin);
        wrap(function(ox,oy){
          var g=x.createRadialGradient(px+ox,py+oy,r*0.1,px+ox,py+oy,r);
          g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
          x.fillStyle=g;x.beginPath();x.arc(px+ox,py+oy,r,0,6.283);x.fill();
        },c);
      }
    }
    /* asphalt: cut and repaired in patches, cracks, oil, and the polish of the wheel tracks */
    /* only two repairs, both dark: a light patch every tile turns the road into a chequerboard
       because the tile repeats every 2.94 m and the eye finds the grid at once. */
    /* the asphalt cell was carrying a pale repair patch and a dark disc, one of each per tile.
       against the old pale road they were invisible; against real asphalt they stamp a lattice
       of light lozenges every 2.94 m that the eye finds from 14 m up and from the driver's seat
       alike. so the cell is washed back to its base tone and the wear that survives is the wear
       that cannot form a grid: cracks cross the tile edge, and fine grain is too small to line up.
       the blobs are what made the repeat; the cracks are what make it a road. */
    (function(){var c=cell(1);x.globalAlpha=0.62;x.fillStyle='#74777d';x.fillRect(c[0],c[1],TS,TS);x.globalAlpha=1;})();
    crack(1,6,'rgba(34,36,40,0.46)',1.7);
    crack(1,4,'rgba(88,90,96,0.30)',1.2);
    speck(1,700,['#6c6f75','#7c7f86','#80838a'],1,2);
    /* pavement: slabs cracked and stained, one replaced slab lighter than its neighbours */
    patch(2,1,'rgba(196,192,184,0.55)');
    crack(2,4,'rgba(126,122,114,0.55)',1.4);
    stain(2,5,'rgba(122,116,106,0.16)',6,17);
    /* concrete panels: a crack running down the panel, not a grid change */
    crack(6,2,'rgba(150,146,138,0.50)',1.2);
    /* kerb stone and sand shoulder: oil where cars pull in */
    stain(4,4,'rgba(96,86,66,0.14)',8,22);
  })();
  gl.bindTexture(gl.TEXTURE_2D,TEX);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
  /* no mipmaps on the atlas: the tiled uv wraps inside the shader, and at the wrap the
     derivative explodes, the gpu picks the coarsest mip and draws a one-pixel line of the
     atlas average across the road and the shop floor. */
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
})();
var CUR_TEX=0;
var TEXID={plain:0,asphalt:1,pavement:2,grass:3,sand:4,brick:5,concrete:6,glass:7,carpet:8,tiles:9,roof:10,wood:11,plaster:12,facadeA:13,facadeB:14,shop:15,office:16,stone:17,metal:18,dark:19,leaves:20,hedge:21,sign1:22,sign2:23,sign3:24,sign4:25,sign5:26,sign6:27,leafcard:28,awning:29,door:30,glassPanel:31};
var A={aPos:gl.getAttribLocation(prog,'aPos'),aNrm:gl.getAttribLocation(prog,'aNrm'),aCol:gl.getAttribLocation(prog,'aCol'),aSpec:gl.getAttribLocation(prog,'aSpec')};

/* ============ soft particles: their own program, texture and buffer ============
   the world shader builds its uv from the world position, so a quad could never carry a
   round sprite through it. smoke and flame get a tiny program of their own instead:
   camera-facing quads, one radial texture, real per-particle alpha. */
var progPart=(function(){
  var vs=[
  'attribute vec3 aPos;attribute vec2 aUV;attribute vec3 aCol;attribute float aA;',
  'uniform highp mat4 uVP;uniform highp vec3 uCam;uniform vec2 uFog;',
  'varying vec2 vUV;varying vec3 vCol;varying float vA;varying float vF;',
  'void main(){',
  '  gl_Position=uVP*vec4(aPos,1.0);',
  '  vUV=aUV;vCol=aCol;vA=aA;',
  '  float fd=length(uCam-aPos);',
  '  vF=clamp((fd-uFog.x)/(uFog.y-uFog.x),0.0,1.0);',
  '}'].join('\n');
  var fs=[
  'precision mediump float;',
  'uniform sampler2D uTex;uniform vec3 uFogColor;',
  'varying vec2 vUV;varying vec3 vCol;varying float vA;varying float vF;',
  'void main(){',
  '  vec4 t=texture2D(uTex,vUV);',
  '  float a=t.a*vA;',
  '  if(a<0.008)discard;',
  '  vec3 c=vCol*t.rgb;',
  '  c=mix(c,uFogColor,vF*0.9);',
  '  gl_FragColor=vec4(c,a);',
  '}'].join('\n');
  return mkProg(vs,fs);
})();
var AP={aPos:gl.getAttribLocation(progPart,'aPos'),aUV:gl.getAttribLocation(progPart,'aUV'),
  aCol:gl.getAttribLocation(progPart,'aCol'),aA:gl.getAttribLocation(progPart,'aA')};
var UP={};['uVP','uCam','uFog','uTex','uFogColor'].forEach(function(k){UP[k]=gl.getUniformLocation(progPart,k);});
/* one soft round puff, 64x64, white in the middle and gone at the rim */
var PUF=(function(){
  var cv=document.createElement('canvas');cv.width=cv.height=64;
  var x=cv.getContext('2d');
  var g=x.createRadialGradient(32,32,1,32,32,31);
  /* a much softer falloff than a bubble: opaque only in the very middle, then a long fade,
     so neighbouring puffs blend into one cloud instead of reading as a string of circles */
  g.addColorStop(0,'rgba(255,255,255,0.95)');
  g.addColorStop(0.20,'rgba(255,255,255,0.62)');
  g.addColorStop(0.45,'rgba(255,255,255,0.34)');
  g.addColorStop(0.70,'rgba(255,255,255,0.14)');
  g.addColorStop(0.88,'rgba(255,255,255,0.04)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);
  var t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return t;
})();

/* ================= the face: a 256x256 canvas texture on the front of the head =================
   Boxes give a blocky face at any distance. One textured quad gives smooth eyes, lashes, freckles
   and lips that hold up when he zooms in. Drawn once at startup. */
var FACETEX=(function(){
  var S=256, cv=document.createElement('canvas'); cv.width=cv.height=S;
  var x=cv.getContext('2d');
  function px(v){return v*S;}
  /* base skin, matching the head colour so the quad blends into the cheeks */
  /* exactly HERO.skin (0.97,0.79,0.64): the face used to be a paler, greyer skin than the neck */
  x.fillStyle='rgb(247,201,163)'; x.fillRect(0,0,S,S);
  /* soft shading towards the edges, so the flat quad reads as a rounded face */
  var g=x.createRadialGradient(S*0.5,S*0.45,S*0.10,S*0.5,S*0.5,S*0.62);
  g.addColorStop(0,'rgba(255,232,205,0.55)');
  g.addColorStop(0.55,'rgba(224,181,148,0)');
  g.addColorStop(1,'rgba(150,105,80,0.42)');
  x.fillStyle=g; x.fillRect(0,0,S,S);
  /* cheeks: a little warmth */
  for(var c=-1;c<=1;c+=2){
    var cg=x.createRadialGradient(S*(0.5+c*0.20),S*0.62,2,S*(0.5+c*0.20),S*0.62,S*0.15);
    cg.addColorStop(0,'rgba(226,138,118,0.30)');
    cg.addColorStop(1,'rgba(226,138,118,0)');
    x.fillStyle=cg; x.beginPath(); x.arc(S*(0.5+c*0.20),S*0.62,S*0.15,0,7); x.fill();
  }
  /* eyes */
  var EY=0.40*S, EX=0.205*S, EW=0.085*S, EH=0.050*S;
  for(var s=-1;s<=1;s+=2){
    var ex=S*0.5+s*EX;
    /* eye socket shadow */
    var sg=x.createRadialGradient(ex,EY,1,ex,EY,EW*1.35);
    sg.addColorStop(0,'rgba(120,85,65,0.35)'); sg.addColorStop(1,'rgba(120,85,65,0)');
    x.fillStyle=sg; x.beginPath(); x.arc(ex,EY,EW*1.35,0,7); x.fill();
    /* white */
    x.fillStyle='#f4f1ec';
    x.beginPath(); x.ellipse(ex,EY,EW,EH,0,0,7); x.fill();
    /* iris */
    var ig=x.createRadialGradient(ex,EY,1,ex,EY,EH*1.02);
    ig.addColorStop(0,'#8a5a2c'); ig.addColorStop(0.55,'#6b4423'); ig.addColorStop(1,'#4a2c15');
    x.fillStyle=ig; x.beginPath(); x.arc(ex,EY,EH*1.02,0,7); x.fill();
    /* pupil */
    x.fillStyle='#1b1410'; x.beginPath(); x.arc(ex,EY,EH*0.50,0,7); x.fill();
    /* glint */
    x.fillStyle='rgba(255,255,255,0.95)'; x.beginPath(); x.arc(ex+EH*0.30,EY-EH*0.34,EH*0.20,0,7); x.fill();
    /* upper lid + lashes */
    x.strokeStyle='#2a1c14'; x.lineWidth=S*0.011; x.lineCap='round';
    x.beginPath(); x.ellipse(ex,EY,EW*1.02,EH*1.06,0,Math.PI*1.02,Math.PI*1.98); x.stroke();
    /* a lash flick at the outer corner */
    x.lineWidth=S*0.008;
    x.beginPath(); x.moveTo(ex+s*EW*0.92,EY-EH*0.55); x.lineTo(ex+s*EW*1.20,EY-EH*1.05); x.stroke();
    /* lower lid, faint */
    x.strokeStyle='rgba(150,105,80,0.65)'; x.lineWidth=S*0.005;
    x.beginPath(); x.ellipse(ex,EY,EW*0.98,EH*0.98,0,Math.PI*0.06,Math.PI*0.94); x.stroke();
    /* eyebrow: a tapered arc */
    var by=EY-S*0.085;
    x.strokeStyle='#3a2618'; x.lineWidth=S*0.016;
    x.beginPath(); x.moveTo(ex-s*EW*1.05,by+S*0.008);
    x.quadraticCurveTo(ex,by-S*0.016,ex+s*EW*1.10,by+S*0.004); x.stroke();
  }
  /* no nose at all, painted or otherwise: the bridge shadow and the two nostril dots used to be
     drawn here and read as a nose on a flat face. nothing replaces them. */
  /* mouth */
  var MY=0.775*S;
  x.fillStyle='#b3706a';
  x.beginPath(); x.moveTo(S*0.40,MY);
  x.quadraticCurveTo(S*0.5,MY-S*0.020,S*0.60,MY);
  x.quadraticCurveTo(S*0.5,MY+S*0.026,S*0.40,MY); x.fill();
  x.strokeStyle='rgba(90,45,42,0.75)'; x.lineWidth=S*0.006;
  x.beginPath(); x.moveTo(S*0.405,MY); x.quadraticCurveTo(S*0.5,MY+S*0.008,S*0.595,MY); x.stroke();
  x.fillStyle='rgba(255,215,205,0.35)';
  x.beginPath(); x.ellipse(S*0.5,MY+S*0.017,S*0.045,S*0.007,0,0,7); x.fill();
  /* freckles across both cheeks */
  var FR=[[0.30,0.50],[0.34,0.47],[0.38,0.52],[0.32,0.55],[0.36,0.58],[0.28,0.56],
          [0.70,0.50],[0.66,0.47],[0.62,0.52],[0.68,0.55],[0.64,0.58],[0.72,0.56],
          [0.35,0.44],[0.65,0.44],[0.31,0.60],[0.69,0.60]];
  for(var f=0;f<FR.length;f++){
    var fx2=FR[f][0]*S+((f*37)%7-3), fy2=FR[f][1]*S+((f*23)%5-2);
    x.fillStyle='rgba(160,105,78,'+(0.45+((f*13)%20)/100)+')';
    x.beginPath(); x.arc(fx2,fy2,S*0.008,0,7); x.fill();
  }
  var t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return t;
})();
var LOGOTEX=(function(){
  var S=128, cv=document.createElement('canvas'); cv.width=cv.height=S;
  var x=cv.getContext('2d');
  x.clearRect(0,0,S,S);
  /* the swoosh silhouette itself, filled and then mirrored left to right: the real outline with
     its tail on the wrong side, so it is obviously a wrong mark rather than an abstract shape.
     it was two round-capped strokes, which read as a tick at gameplay distance. */
  x.save();
  x.translate(S,0); x.scale(-1,1);
  x.translate(4,22); x.scale(1.2,2.2);
  x.beginPath();
  x.moveTo(100,0);
  x.bezierCurveTo(72,20, 44,30, 0,36);
  x.bezierCurveTo(18,24, 46,14, 76,4);
  x.bezierCurveTo(86,1, 94,0, 100,0);
  x.closePath();
  x.fillStyle='#ffffff';
  x.fill();
  x.restore();
  var tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return tex;
})();
var FACEB=new Float32Array(9*24);
var FACE_TGT=null;   /* when set, face quads go here instead (the driver in the car) */
var HERO_BOX=null;   /* when set, the hero's boxes go here instead (the driver in the car) */
var FACEN=0;

var PARTB=new Float32Array(9*3*2000);   /* x,y,z,u,v,r,g,b,a per vertex */
var PARTN=0;
var US={};['uRes','uSun','uTop','uHor','uSunCol','uHaze','uNight','uTime','uMoonDir','uCamF','uCamR','uCamU','uTan','uAsp','uOver'].forEach(function(k){US[k]=gl.getUniformLocation(progSky,k);});
var ASKY=gl.getAttribLocation(progSky,'aP');

