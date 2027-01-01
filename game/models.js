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

// Mawg GT. The split tail lights, louvers and centre exhaust are visible
// even in the low chase camera. The hub and tyre rotate around local X.
function gtWheel(m,side){
  const gold=0xfbd17a;
  m.at(0,0,0,0,()=>{
    const s=-side;
    m.cylinder(0,0,0,.365,.311,rubber,16);
    m.cylinder(0,s*.158,0,.286,.013,gold,16);
    m.cylinder(0,s*.17,0,.27,.013,0x152034,16);
    m.cylinder(0,s*.182,0,.18,.012,0x596372,12);
    for(let i=0;i<7;i++)m.at(0,0,0,TAU*i/7,()=>{
      m.at(0,s*.198,.151,s*.158,()=>m.box(0,0,0,.04,.019,.247,gold));
    });
    m.cylinder(0,s*.21,0,.079,.036,charcoal,8);
    m.cylinder(0,s*.233,0,.051,.021,gold,8);
  },0,Math.PI/2);
}
function mawg(m,paint=paints[0].hex,withWheels=true){
  const body=(...a)=>m.box(...a,paint,PAINT);
  const ink=0x101b2b,white=0xfff4d9,red=0xff2946;
  m.hull([[.129,-2.34,2.32,1.047,.23],[.23,-2.41,2.39,1.094,.235]],ink);
  m.hull([[.22,-2.31,2.28,1.033,.23],[.476,-2.362,2.355,1.07,.162],
    [.746,-2.298,2.184,1.063,.253,.974],[.844,-2.229,1.78,1.02,.24,.927]],paint,PAINT);
  m.hull([[.846,-1.7,1.384,.94,.24,.905],[1.284,-.749,.438,.707,.149,.669]],pane,GLASS);
  m.hull([[1.276,-.742,.453,.725,.148,.693],[1.34,-.606,.355,.662,.126,.617]],ink);
  // A broad rear grille, linear lamps, centre brake light and a diffuser.
  m.box(0,.615,-2.331,1.81,.331,.119,ink);
  m.box(0,.744,-2.4,1.674,.038,.021,red,BRAKE);
  m.box(0,.699,-2.409,.344,.053,.016,0xffc863);
  m.box(0,.529,-2.407,.485,.19,.03,white,PLATE);
  m.box(0,.592,-2.429,.486,.038,.022,0x307db2);
  for(let i=-2;i<=2;i++)m.box(i*.068,.502,-2.427,.038,.062,.021,ink);
  m.box(0,.265,-2.373,1.805,.238,.158,ink);
  for(let i=0;i<5;i++)m.box(0,.9+i*.072,-1.656+i*.149,1.172-i*.036,.052,.139,charcoal);
  for(const side of [-1,1]){
    const x=side;
    for(const z of [-1.486,1.414]){
      m.at(x*1.034,.39,z,0,()=>m.cylinder(0,0,0,.411,.087,ink,16),0,Math.PI/2);
      if(withWheels)m.at(x*.977,.37,z,0,()=>gtWheel(m,x));
    }
    // Flying buttresses, mirrors, a gold coach line and angular cooling intakes.
    m.at(x*.813,1.071,-1.168,0,()=>body(0,0,0,.103,.145,1.103),-.414,-x*.167);
    m.at(x*.786,1.058,.91,0,()=>body(0,0,0,.087,.096,1.091),.424,x*.28);
    body(x*.691,1.294,-.15,.071,.071,1.035);
    m.box(x*1.026,1.004,.68,.337,.052,.087,ink);
    body(x*1.193,1.03,.665,.227,.13,.164);
    m.box(x*1.193,1.039,.573,.181,.086,.028,0x8faab6,GLASS);
    m.box(x*1.07,.23,-.07,.073,.127,2.135,ink);
    m.box(x*1.11,.27,-.07,.013,.037,2.052,0xffc967);
    const f=(y,z)=>[x*1.077,y,z];
    m.face(ink,0,f(.322,-.956),f(.709,-.945),f(.657,-.401),f(.356,.161));
    m.box(x*1.072,.703,-.213,.027,.042,.209,ink);
    for(let i=0;i<3;i++)m.box(x*(.429+i*.155),.602,-2.403,.091,.156,.023,red,BRAKE);
    m.box(x*.803,.379,-2.404,.243,.049,.037,0xff5c46,BRAKE);
    for(let i=0;i<3;i++)m.box(x*(.41+i*.164),.184,-2.441,.04,.16,.208,0x2a3444);
    m.at(x*.143,.267,-2.46,0,()=>{
      m.cylinder(0,0,0,.114,.151,alloy,10);
      m.cylinder(0,.086,0,.082,.012,rubber,10);
    },-Math.PI/2);
    m.at(x*.672,.646,2.274,0,()=>{
      m.box(0,0,0,.455,.149,.081,charcoal);
      m.box(0,.027,.052,.391,.035,.029,0xd6ffff,LIGHT);
      m.box(x*.126,-.019,.051,.143,.032,.03,0xffcf63,LIGHT);
    },0,x*.131);
    m.box(x*.731,.384,2.352,.352,.151,.064,rubber);
    m.at(x*.374,.836,1.645,.115*x,()=>m.box(0,0,0,.12,.03,.52,ink),.088);
    m.box(x*.511,.92,-2.161,.059,.264,.158,ink);
    m.at(x*1.057,1.063,-2.186,0,()=>body(0,0,0,.049,.176,.419),-.11);
  }
  m.box(0,.409,2.371,.973,.248,.045,ink);
  m.box(0,.322,2.405,.921,.039,.047,0xf6bd5e);
  m.box(0,1.056,-2.177,2.084,.069,.272,ink);
  m.box(0,1.084,-2.319,2.062,.03,.028,0xf6bd5e);
  m.box(0,1.305,-.759,.694,.047,.047,red,BRAKE);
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

// Coast road landmarks. The freestanding tower spans both carriageways.
// Cables join this asset to the actual road samples in the rally renderer.
function pylon(m){
  const cream=0xfff4d8,slate=0x15445b,orange=0xff693f;
  for(const side of [-1,1]){
    const x=side*9.38;
    m.box(x,1.1,0,2.19,2.24,3.45,slate);
    m.box(x,6,0,1.366,8,2.229,cream);
    m.box(x,2.01,0,1.8,.71,2.838,orange);
    m.box(x,6.22,0,.498,7.591,2.274,slate);
    m.at(side*6.43,16.75,0,0,()=>{
      m.box(0,0,0,1.417,15.52,2.208,cream);
      m.box(0,0,0,.485,15.54,2.263,slate);
      m.box(0,1.934,0,1.475,.346,2.292,orange);
    },0,side*.409);
    m.box(side*3.37,24.754,0,1.634,2.823,2.33,orange);
    m.box(side*3.37,26.22,0,1.65,.34,2.35,cream);
    m.cylinder(side*3.37,26.74,0,.163,.721,0xff343c,6,.163,LIGHT);
  }
  m.box(0,9.68,0,18.961,1.53,2.175,cream);
  m.box(0,9.48,0,17.431,.735,2.213,slate);
  m.box(0,24.475,0,6.631,1.965,2.28,cream);
  m.box(0,24.079,0,6.669,.424,2.325,orange);
  for(let i=-3;i<=3;i++)m.at(i*1.49,9.472,0,0,()=>m.box(0,0,0,.317,.62,2.269,0xffc64d),0,-.383);
}

function yacht(m){
  const blue=0x123654,cream=0xfff8e4,deck=0xba7747;
  m.hull([[-.55,-5.1,5.72,1.28,.52,.62],[.58,-5.91,7.35,1.961,.62,.645]],blue);
  m.hull([[.56,-5.91,7.36,1.97,.62,.645],[1.19,-5.978,7.78,2,.537,.606]],cream);
  m.hull([[1.18,-5.923,7.657,1.86,.53,.48],[1.213,-5.923,7.657,1.86,.53,.48]],deck);
  m.hull([[1.21,-3.266,3.974,1.62,.26,1.153],[1.866,-3.249,3.196,1.616,.25,1.127]],cream);
  m.hull([[1.848,-2.926,3.044,1.614,.293,1.117],[2.795,-2.91,1.718,1.443,.375,1.087]],pane,GLASS);
  m.hull([[2.786,-3.971,1.974,1.63,.303,1.243],[3.02,-3.846,1.85,1.55,.3,1.169]],cream);
  m.box(0,3.24,-.967,1.964,.479,1.16,blue);
  m.cylinder(0,4.592,-1.153,.079,2.356,cream,6);
  m.cylinder(0,3.811,-1.153,.48,.26,cream,8);
  m.box(0,1.46,-4.892,2.825,.54,.722,cream);
  m.box(0,1.772,-4.892,2.75,.18,.653,0xff7145);
  for(const side of [-1,1]){
    for(let i=0;i<6;i++)m.box(side*(1.942-.089*i),.911,-4.43+i*1.297,.085,.24,.776,blue);
    m.box(side*1.736,1.78,-4.364,.076,1.261,.091,cream);
    m.box(side*1.731,2.597,-3.627,.076,.855,.091,cream);
  }
}

// The axle is 22 metres above the pier. Tags 20–36 identify the wheel
// and each suspended cabin. A cabin travels in a circle but stays upright.
function ferris(m){
  const cream=0xfff3d9,blue=0x234561;
  m.box(0,.55,0,27,1.1,10.5,blue);
  m.box(0,1.28,0,26,.5,9.4,0xffb44d);
  for(const z of [-2.47,2.47]){
    for(const side of [-1,1])m.at(side*5.393,11.5,z,0,()=>{
      m.box(0,0,0,1.207,23.32,1.056,cream);
      m.box(0,0,0,.441,23.32,1.103,0x029d9c);
    },0,side*.482);
    m.at(0,22,z,0,()=>m.cylinder(0,0,0,2.272,1.42,0xff684c,12),Math.PI/2);
  }
  for(let k=0;k<16;k++){
    const a=k*TAU/16;
    const color=[0xe64647,0xffc23d,0x02baaa,0xff8347][k%4];
    m.at(0,22,0,0,()=>{
      m.box(0,9,0,.25,18,.32,cream,20);
      m.box(0,18,0,.299,.3,3.6,blue,20);
    },0,a);
    m.at(0,22,0,0,()=>{
      for(const z of [-1.61,1.61])m.box(0,17.656,z,7.18,.429,.398,cream,20);
      m.box(0,15.68,0,6.369,.331,.354,0xff9b55,20);
    },0,a+TAU/32);
    const x=-18*sin(a),y=22+18*cos(a),tag=21+k;
    m.box(x,y-1.245,0,2.482,1.634,2.522,blue,tag);
    m.box(x,y-1.968,0,2.72,.919,2.686,color,tag);
    m.box(x,y-.321,0,2.753,.353,2.714,color,tag);
  }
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
  function gtShell(m){mawg(m,paints[0].hex,false);}
  function gtLeft(m){gtWheel(m,1);}
  function gtRight(m){gtWheel(m,-1);}
  // The hood camera sits by the windscreen. On a banked road the cabin
  // can cut across the near plane. Cache only the front body and trim,
  // selecting whole triangles in model space before steering or banking.
  function hood(fn){
    const key=fn.name+'-hood';
    if(!templates[key]){
      const v=model(fn),front=[];
      const height=fn===trailShell?1.28:fn===gtShell?.9:.97;
      for(let i=0;i<v.length;i+=36){
        if(v[i+9]===GLASS||Math.max(v[i+2],v[i+14],v[i+26])<=.6)continue;
        if(Math.max(v[i+1],v[i+13],v[i+25])>height)continue;
        for(let j=i;j<i+36;j++)front.push(v[j]);
      }
      templates[key]=new Float32Array(front);
    }
    return templates[key];
  }
  function drawCar(buf,car,y,braking,night){
    const cy=cos(car.yaw), sy=sin(car.yaw);
    function part(fn,x,dy,z,steer=0,spin=0){
      const v=car.hood?hood(fn):model(fn), c=cos(car.yaw+steer), s=sin(car.yaw+steer);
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
    if(car.hood){
      part(car.vehicle==='mawg'?gtShell:car.truck?trailShell:shell,0,0,0);
      return;
    }
    if(car.vehicle==='mawg'){
      part(gtShell,0,0,0);
      for(const side of [-.977,.977]){
        const rim=side>0?gtLeft:gtRight;
        part(rim,side,.37,1.414,-(car._st||0)*.42,car.rimAngle||0);
        part(rim,side,.37,-1.486,0,car.rimAngle||0);
      }
      return;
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
  const scenery={taxi,palm,lighthouse,sailboat,balloon,arch,yacht,pylon,ferris};
  function place(buf,name,x,y,z,angle=0,scale=1){
    const v=model(scenery[name]);
    if(buf.recordProp){buf.recordProp(name,v.length/12,x,y,z,angle,scale);return;}
    const c=cos(angle), s=sin(angle);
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
  function observationWheel(buf,base,time){
    const start=buf.n,v=model(ferris);
    place(buf,'ferris',base.x,base.y,base.z);
    const a=buf.a,u=.105*time,c=cos(u),s=sin(u);
    let prev=0,dx=0,dy=0;
    for(let i=0,j=start;i<v.length;i+=12,j+=10){
      const tag=v[i+9];
      if(tag===20){
        const x=v[i],y=v[i+1]-22;
        a[j]=base.x+x*c-y*s;
        a[j+1]=base.y+22+x*s+y*c;
        a[j+3]=v[i+3]*c-v[i+4]*s;
        a[j+4]=v[i+3]*s+v[i+4]*c;
      }else if(tag>20){
        if(tag!==prev){
          const angle=(tag-21)*TAU/16;
          dx=18*(sin(angle)-sin(angle+u));
          dy=18*(cos(angle+u)-cos(angle));
          prev=tag;
        }
        a[j]+=dx;a[j+1]+=dy;
      }
    }
  }
  return {drawCar,paints,color,place,observationWheel};
})();
