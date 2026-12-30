'use strict';
const charcoal=0x191c2a, rubber=0x13141c, alloy=0xc5d1db, pane=0x182a43;
const paints = [
  {name:'فيروزي', hex:0x10dcca}, {name:'مانجا',hex:0xffa51f}, {name:'كرزي',hex:0xff3757},
  {name:'لؤلؤي',hex:0xf2ede3}, {name:'بنفسجي',hex:0x9961ff}, {name:'ليموني',hex:0xc3f93f}
];

function wheel(m, side) {
  // Axle runs along X. Split mesh for steering and rolling.
  m.at(0,0,0,0,()=>{
    m.cylinder(0,0,0,.365,.29,rubber,14);
    // Only the outside face needs spokes and a hub.
    const s=-side;
    {
      m.cylinder(0,s*.146,0,.255,.012,alloy,12);
      m.cylinder(0,s*.154,0,.222,.012,0x222431,12);
      for(let j=0;j<5;j++) m.at(0,0,0,TAU*j/5,()=>{
        m.box(0,s*.165,.13,.064,.024,.19,0x9aa8b5);
      });
      m.cylinder(0,s*.175,0,.074,.025,charcoal,8);
      m.cylinder(0,s*.193,0,.044,.012,0xffbf51,8);
    }
  },0,Math.PI/2);
}

function coupe(m,paint=paints[0].hex,withWheels=true) {
  const body=(...a)=>m.box(...a,paint,PAINT);
  m.hull([[.15,-2.24,2.24,.99],[.26,-2.32,2.3,1.05]],charcoal);
  m.hull([[.24,-2.21,2.19,1.01],[.46,-2.29,2.28,1.06],[.83,-2.23,2.19,1.04],[.94,-2.13,2.02,.94,.15,.9]],paint,PAINT);
  m.hull([[.925,-1.64,1.12,.92],[1.428,-.79,.4,.73]],pane,GLASS);
  m.hull([[1.41,-.83,.44,.75],[1.477,-.72,.36,.71]],paint,PAINT);
  for(const s of [-1,1]){
    for(const z of [-1.44,1.4]){
      m.at(1.041*s,.426,z,0,()=>{
        m.cylinder(0,0,0,.401,.064,charcoal,12);
      },0,Math.PI/2);
      if(withWheels) m.at(.965*s,.37,z,0,()=>wheel(m,s));
    }
    // Pillars, sills, door trim and mirrors.
    m.at(s*.818,1.184,-.33,0,()=>m.box(0,0,0,.046,.54,.104,charcoal),-.08,s*.35);
    m.at(s*.815,1.182,-1.09,0,()=>body(0,0,0,.065,.62,.42),.82,s*.34);
    m.at(s*.815,1.182,.695,0,()=>body(0,0,0,.055,.82,.065),-.91,s*.35);
    body(s*1.048,.247,0,.07,.09,2.04);
    m.box(s*1.051,.457,0,.02,.046,2.02,charcoal);
    m.box(s*1.05,.76,-.496,.025,.046,.23,charcoal);
    m.box(s*1.017,1.011,.745,.3,.06,.095,charcoal);
    body(s*1.17,1.067,.77,.23,.126,.195);
    m.box(s*1.17,1.07,.669,.19,.076,.018,pane,GLASS);
    m.box(s*.71,.659,2.207,.45,.195,.066,charcoal);
    m.box(s*.71,.68,2.247,.39,.075,.026,0xffffdc,LIGHT);
    m.box(s*.54,.406,2.292,.61,.06,.029,0xffda9a,LIGHT);
    m.box(s*.62,.983,-1.956,.076,.201,.182,charcoal);
    // Twin tail rings, chrome exhausts and small side markers.
    for(const x of [.52,.8]){
      m.at(s*x,.69,-2.291,0,()=>{
        m.cylinder(0,0,0,.124,.064,0x0a1019,10);
        m.cylinder(0,.035,0,.104,.018,0xff2544,10,.104,BRAKE);
        m.cylinder(0,.048,0,.063,.014,0x7a142c,8);
        m.cylinder(0,.06,0,.038,.012,0xff947f,6,.038,BRAKE);
      },-Math.PI/2);
    }
    for(const x of [.65,.847]){
      m.at(s*x,.243,-2.319,0,()=>{
        m.cylinder(0,0,0,.091,.12,alloy,8);
        m.cylinder(0,.061,0,.067,.015,0x0a0d16,8);
      },-Math.PI/2);
    }
    m.box(s*.86,.411,-2.297,.18,.043,.024,0xff443d,BRAKE);
  }
  m.box(0,.678,-2.252,1.923,.325,.084,charcoal);
  m.box(0,.704,-2.298,.46,.048,.014,alloy);
  m.box(0,.484,-2.295,.553,.222,.038,rubber);
  m.box(0,.494,-2.319,.49,.175,.018,0xfff5db,PLATE);
  m.box(0,.555,-2.33,.49,.045,.015,0x2470b7);
  for(let i=0;i<5;i++)m.box(.149-i*.071,.466,-2.331,.031,.06,.012,charcoal);
  m.box(0,.475,2.255,.87,.312,.085,charcoal);
  m.box(0,1.091,-1.974,2.098,.065,.248,charcoal);
  m.box(0,1.132,-1.994,2.11,.039,.24,paint,PAINT);
  for(const s of [-1,1]) {
    m.box(s*1.04,1.112,-1.97,.048,.165,.34,charcoal);
    m.box(s*.147,1.48,-.179,.226,.012,1.05,charcoal);
    m.box(s*.147,.943,-1.865,.226,.01,.515,charcoal);
    m.box(s*.147,.943,1.565,.226,.01,.883,charcoal);
  }
  for(let j=-2;j<=2;j++) m.box(j*.19,.164,-2.208,.042,.14,.32,rubber);
}

// Barq, a short-wheelbase desert 4x4. Keep the wheels as independent
// templates in the app, but include them in the standalone GLB.
function trailWheel(m,s){
  m.at(0,0,0,0,()=>wheel(m,s),0,0,1.25);
  for(let i=0;i<12;i++)m.at(0,0,0,0,()=>{
    m.box(0,0,.457,.373,.116,.036,0x222331);
  },i*TAU/12);
}
function barq(m,paint=paints[1].hex,withWheels=true) {
  const body=(...a)=>m.box(...a,paint,PAINT);
  m.hull([[.36,-2.02,2,.88],[.58,-2.18,2.21,1.02],[1.14,-2.14,2.16,1.02],[1.23,-2.1,2.06,.96]],paint,PAINT);
  m.hull([[1.22,-2.02,1.12,.965],[1.96,-1.88,.68,.86]],pane,GLASS);
  m.hull([[1.92,-1.95,.78,.934],[2.045,-1.88,.68,.879]],charcoal);
  m.box(0,.41,0,1.87,.22,4.36,charcoal);
  m.box(0,1.24,1.59,.65,.048,.91,charcoal);
  m.box(0,.9,2.176,1.72,.44,.055,rubber);
  m.box(0,.58,2.22,1.88,.068,.08,alloy);
  for(let i=-3;i<=3;i++)m.box(i*.127,.91,2.23,.051,.287,.05,alloy);
  for(const s of [-1,1]){
    m.box(0,.52,2.2*s,2.17,.26,.25,charcoal);
    m.box(s*1.035,.465,0,.19,.1,1.74,charcoal);
    m.box(s*1.024,.86,0,.04,.16,4.03,0x203149);
    m.box(s*1.027,.993,0,.045,.05,4.02,0xffedd1);
    m.box(s*1.055,1.069,-.19,.042,.059,.24,charcoal);
    m.box(s*.929,1.56,-.55,.128,.746,.155,charcoal);
    m.at(s*.885,1.574,.91,0,()=>body(0,0,0,.102,.867,.11),-.545,s*.125);
    m.at(s*.889,1.584,-1.873,0,()=>body(0,0,0,.17,.797,.245),.18,s*.131);
    m.box(s*1.09,1.337,.833,.33,.142,.151,charcoal);
    m.box(s*1.196,1.38,.814,.221,.239,.158,charcoal);
    m.box(s*1.196,1.38,.728,.17,.156,.02,0x708697,GLASS);
    m.box(s*.74,2.112,-.65,.07,.107,2.468,charcoal);
    m.box(0,2.157,-.64+s*.992,1.637,.061,.108,charcoal);
    m.box(s*.791,1.169,-2.154,.312,.603,.144,charcoal);
    m.box(s*.791,1.193,-2.236,.192,.401,.055,0xff2a42,BRAKE);
    m.box(s*.791,1.205,-2.266,.192,.076,.024,0xffb060,LIGHT);
    m.box(s*.737,.461,-2.349,.274,.07,.078,0xff674a,BRAKE);
    m.box(s*.655,.913,2.21,.356,.324,.123,0x1f283c);
    m.box(s*.655,.913,2.279,.263,.21,.058,0xfff3c9,LIGHT);
    m.box(s*.845,1.123,2.172,.18,.063,.1,0xff8f3e,LIGHT);
    m.box(s*.643,.438,2.343,.203,.151,.095,0xe44331);
    for(const z of [-1.392,1.352]){
      for(let j=0;j<5;j++)m.at(s*1.04,.46,z,0,()=>{
        m.box(0,.563,0,.311,.142,.39,charcoal);
      },(j-2)*.581);
      if(withWheels)m.at(s*1.024,.469,z,0,()=>trailWheel(m,s));
    }
  }
  // Roof spotlights, expedition rack, spare wheel and rear fog lamps.
  m.box(0,2.165,.496,1.674,.209,.186,rubber);
  for(let k=-2;k<=2;k++)m.box(k*.313,2.161,.599,.243,.129,.046,0xffffde,LIGHT);
  m.box(0,2.141,-1.043,1.306,.184,.857,0x725349);
  for(const s of [-1,1])m.box(s*.396,2.172,-1.043,.09,.17,.886,charcoal);
  m.box(0,1.064,-2.193,.63,.661,.19,rubber);
  m.at(0,1.133,-2.38,Math.PI/2,()=>trailWheel(m,1));
  m.box(0,1.952,-1.95,.53,.071,.055,0xff4037,BRAKE);
  m.box(0,.515,-2.336,.524,.196,.045,0xfff4db,PLATE);
  m.box(0,.571,-2.37,.524,.044,.027,0x3276c8);
  for(let i=-2;i<=2;i++)m.box(i*.071,.484,-2.37,.036,.07,.01,charcoal);
}

function balloon(m) {
  // Alternating gores and belts on a single closed envelope.
  const rings=[[.94,3.45],[1.23,4.54],[4.71,9.19],[5.48,11.45],[5.45,12.32],
    [5.36,13.11],[4.71,14.64],[3.11,15.89],[.963,16.69]];
  const point=(r,y,i)=>[r*sin(i*TAU/16),y,r*cos(i*TAU/16)];
  for(let i=0;i<16;i++){
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      const c=j===4||j===7?0xffe8a3:j===1||j===8?0x153453:[0xff573d,0xffbf34,0x007e92,0x013852][i%4];
      m.face(c,0,point(...a,i),point(...a,i+1),point(...b,i+1),point(...b,i));
    }
  }
  m.cylinder(0,16.7,0,.97,.08,0xa04235,16);
  m.cylinder(0,3.459,0,.943,.098,charcoal,16);
  m.cylinder(0,2.338,0,.254,1.468,0xffb93b,6,.114,LIGHT);
  m.box(0,.566,0,1.693,1.132,1.505,0x91503d);
  m.box(0,1.087,0,1.857,.177,1.632,charcoal);
  for(const x of [-.7,.7])for(const z of [-.58,.58])m.box(x,2.282,z,.067,2.459,.067,charcoal);
}

function arch(m) {
  for(const s of [-1,1]){
    m.box(s*8.03,3,0,.67,6,.789,0x173246);
    m.box(s*8.03,.845,0,1.125,1.69,1.107,0xf64543);
    m.box(s*8.03,3.326,-.414,.23,3.152,.059,0x33ffe0,LIGHT);
    m.at(s*7.137,5.13,0,0,()=>m.box(0,0,0,3.131,.339,.555,0x123149),0,s*.806);
    for(let j=0;j<3;j++)m.box(s*8.03,1.883+j*.304,-.408,.699,.127,.034,0xffd24f);
  }
  m.box(0,6.084,0,16.894,1.34,.83,0x11283f);
  for(let j=0;j<3;j++)for(let i=0;i<40;i++)if((j+i)%2===0)
    m.box((i-19.5)*.42,5.665+.421*j,-.433,.421,.425,.064,0xfff4d5);
  m.box(0,5.388,0,16.95,.14,.891,0xffb534,LIGHT);
}

function taxi(m,paint=0xffb524,cab=true) {
  m.hull([[.22,-2.28,2.26,.94],[.83,-2.3,2.25,1],[.983,-2.17,2.12,.91]],paint);
  m.hull([[.966,-1.73,1.26,.889],[1.511,-.975,.647,.766]],pane,GLASS);
  m.box(0,1.531,-.17,1.405,.077,1.605,paint);
  for(const s of [-1,1]){
    m.box(s*.835,1.221,-.18,.111,.54,.12,charcoal);
    m.box(s*.993,.704,0,.04,.169,4.18,cab?charcoal:paint);
    m.box(s*.64,.704,-2.294,.519,.22,.069,0xf73142,LIGHT);
    m.box(s*.68,.69,2.245,.42,.193,.048,0xffefb4,LIGHT);
    m.box(0,.34,s*2.27,1.84,.174,.134,charcoal);
    for(const z of [-1.46,1.435]) m.at(s*.924,.352,z,0,()=>{
      m.cylinder(0,0,0,.351,.244,rubber,10);
      m.cylinder(0,0,0,.202,.26,alloy,8);
    },0,Math.PI/2);
  }
  if(cab){
    m.box(0,1.688,0,.758,.238,.302,0xffdf82,LIGHT);
    m.box(0,1.588,0,.823,.053,.353,charcoal);
    m.box(0,.674,-2.307,.559,.241,.034,charcoal);
    m.box(0,.658,-2.333,.501,.181,.016,0xfff3d4,PLATE);
    m.box(0,.706,-2.343,.501,.045,.016,0x157ccc);
    m.box(0,.903,-2.244,1.795,.036,.059,alloy);
    for(let j=-2;j<=2;j++)m.box(j*.073,.618,-2.344,.033,.065,.019,rubber);
    for(const s of [-1,1]){
      m.box(s*.741,.695,-2.338,.131,.128,.022,0xffb43d,LIGHT);
      m.box(s*.538,.694,-2.338,.076,.126,.022,0xffe1bb);
      m.box(s*.713,.371,-2.346,.303,.061,.03,0xff3655,BRAKE);
      m.box(s*1.054,1.036,.845,.246,.127,.174,charcoal);
      m.box(s*1.103,1.037,.755,.114,.082,.021,pane,GLASS);
      m.at(s*.805,1.219,-1.283,0,()=>m.box(0,0,0,.101,.799,.279,paint),.84,s*.203);
      for(let j=0;j<9;j++)m.box(s*1.017,.737-(j%2)*.065,-.783+j*.19,.021,.075,.14,0xfaf0d4);
    }
  }
}

function palm(m) {
  for(let j=0;j<9;j++){
    m.cylinder(.025*j,.38+j*.74,0,.22-j*.009,.76,j%2?0x97634c:0x875044,7,.191-j*.01);
  }
  for(let j=0;j<12;j++) m.at(.21,6.45,0,j*2.4,()=>{
    const c=[0x238668,0x277459,0x5cac59,0x37925b][j%4];
    const l=2.57+.31*(j%3), h=.626+.47*(j%3);
    const a=[0,0,0], b=[.1,h,l*.48], end=[.21,h-1.56,l];
    for(const s of [-1,1]){
      const side=[s*.52,h-.29,l*.495];
      m.face(c,0,a,b,side);
      m.face(c,0,side,b,end);
    }
  });
  for(let i=0;i<3;i++)m.at(.21,6.24,0,TAU*i/3,()=>m.cylinder(0,0,.211,.193,.382,0x90502b,6,.115));
}

function lighthouse(m){
  m.cylinder(0,.85,0,6,1.7,0xb2a0a1,10,5);
  for(let i=0;i<5;i++)m.cylinder(0,3.7+i*4,0,3.6-i*.315,4,i%2?0xe94c39:0xffedcf,12,3.285-i*.315);
  m.cylinder(0,21.9,0,2.88,.5,charcoal,12);
  m.cylinder(0,23.5,0,1.66,2.74,0xffee9e,10,1.66,LIGHT);
  for(let i=0;i<8;i++)m.at(0,0,0,i*TAU/8,()=>m.box(0,23.5,1.69,.18,2.76,.18,charcoal));
  m.cylinder(0,25.83,0,2.26,2.24,0xe14330,10,.23);
  m.cylinder(0,27,0,.099,3.562,charcoal,6);
}

function sailboat(m){
  m.hull([[0,-2.5,2,.74],[1.1,-3.1,3.36,1.23,.32,.528]],0xfff6ce);
  m.cylinder(0,5,0,.062,9.6,charcoal,6);
  m.face(0xffe9c8,0,[0,1.74,-3.15],[0,1.74,-.13],[0,9.5,-.13]);
  m.face(0xff8254,0,[0,1.74,.12],[0,1.74,2.88],[0,8,.12]);
}

// Build once, append into the game's existing dynamic batch. Preserve local
// material flags so changing paint does not tint windows, wheels or lights.
const BelalModels = (function(){
  const templates={};
  function model(fn) {
    if(!templates[fn.name]){
      const m=new Mesh();
      fn(m);
      templates[fn.name]=new Float32Array(m.vertices);
    }
    return templates[fn.name];
  }
  function leftWheel(m){wheel(m,1);}
  function rightWheel(m){wheel(m,-1);}
  function shell(m){coupe(m,paints[0].hex,false);}
  function trailShell(m){barq(m,paints[1].hex,false);}
  function trailLeft(m){trailWheel(m,1);}
  function trailRight(m){trailWheel(m,-1);}
  function drawCar(buf,car,y,braking,night){
    const cy=cos(car.yaw), sy=sin(car.yaw);
    function part(fn,x,dy,z,steer=0,spin=0){
      const v=model(fn), c=cos(car.yaw+steer), s=sin(car.yaw+steer);
      const u=cos(spin), w=sin(spin);
      const tx=car.x+x*cy+z*sy,tz=car.z+z*cy-x*sy;
      buf.need(v.length/12*10);
      const a=buf.a;
      let j=buf.n;
      for(let i=0;i<v.length;i+=12){
        const vz=v[i+1]*w+v[i+2]*u, nz=v[i+4]*w+v[i+5]*u;
        a[j++]=tx+v[i]*c+vz*s;
        a[j++]=y+dy+v[i+1]*u-v[i+2]*w;
        a[j++]=tz+vz*c-v[i]*s;
        a[j++]=v[i+3]*c+nz*s;
        a[j++]=v[i+4]*u-v[i+5]*w;
        a[j++]=nz*c-v[i+3]*s;
        const mat=v[i+9];
        const glow=mat===BRAKE?(braking?3.8:1.12+night*3):mat===LIGHT?1+night*6:1;
        for(let k=0;k<3;k++) a[j++]=mat===PAINT?car.col[k]:v[i+6+k]*glow/255;
        a[j++]=mat===GLASS?.94:mat===PAINT?.58:.15;
      }
      buf.n=j;
    }
    if(car.truck){
      part(trailShell,0,0,0);
      for(const side of [-1.024,1.024]){
        const rim=side>0?trailLeft:trailRight;
        part(rim,side,.469,1.352,-(car._st||0)*.42,car.rimAngle||0);
        part(rim,side,.469,-1.392,0,car.rimAngle||0);
      }
      return;
    }
    part(shell,0,0,0);
    for(const side of [-.965,.965]){
      const rim=side>0?leftWheel:rightWheel;
      part(rim,side,.37,1.4,-(car._st||0)*.42,car.rimAngle||0);
      part(rim,side,.37,-1.44,0,car.rimAngle||0);
    }
  }
  // Append a cached prop using the city's normal position, normal and colour layout.
  const scenery={taxi,palm,lighthouse,sailboat,balloon,arch};
  function place(buf,name,x,y,z,angle=0,scale=1){
    const v=model(scenery[name]), c=cos(angle), s=sin(angle);
    buf.need(v.length/12*10);
    const a=buf.a;
    let j=buf.n;
    for(let i=0;i<v.length;i+=12){
      a[j++]=x+scale*(v[i]*c+v[i+2]*s);
      a[j++]=y+scale*v[i+1];
      a[j++]=z+scale*(v[i+2]*c-v[i]*s);
      a[j++]=v[i+3]*c+v[i+5]*s;
      a[j++]=v[i+4];
      a[j++]=v[i+5]*c-v[i+3]*s;
      const glow=v[i+9]===LIGHT?1.45:1;
      for(let k=0;k<3;k++)a[j++]=v[i+6+k]*glow/255;
      a[j++]=v[i+9]===GLASS?.88:.14;
    }
    buf.n=j;
  }
  return {drawCar,paints,color,place};
})();
