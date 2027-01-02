/* Original open-water models. Hulls face +Z. Their waterline is y=0.
   The same flat triangles go to the phone, the turntable and the GLB files. */
const BelalFleet=(()=>{
  'use strict';
  const ink=0x0b2033,blue=0x00507a,steel=0x9ab3bd,white=0xfff6df;
  const orange=0xff501e,amber=0xffbd19,aqua=0x08e6cb,navy=0x132947;
  const VEST=0xff7325, stripe=8,flash=9;
  function rail(m,a,b,r,c,mat=0,n=6,tip=r){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const l=hypot(dx,dy,dz);
    m.at(a[0],a[1],a[2],Math.atan2(dx,dz),()=>{
      m.cylinder(0,l*.5,0,r,l,c,n,tip,mat);
    },Math.atan2(hypot(dx,dz),dy));
  }
  function ring(m,x,y,z,r,t){
    m.at(x,y,z,0,()=>{
      for(let j=0;j<16;j++)m.at(0,0,0,TAU*j/16,()=>{
        m.box(0,0,r,r*.45,t,t,(j+1)%4===0?white:orange);
      });
    },Math.PI*.5);
  }
  // Keel, sides and chine follow the same stations. The last station
  // narrows to a stem rather than pinching several triangles to one point.
  function hull(m,sections,colors){
    const strips=sections.map(([z,w,h])=>[
      [-w,h,z],[-w*.85,h*.46,z],[-w*.57,-.13,z],[0,-.37,z],
      [w*.57,-.13,z],[w*.85,h*.46,z],[w,h,z]
    ]);
    for(let i=0;i+1<strips.length;i++){
      const a=strips[i],b=strips[i+1];
      for(let j=0;j<6;j++)m.face(colors[Math.min(j,5-j)],0,a[j+1],b[j+1],b[j],a[j]);
      m.face(colors[3],0,a[0],b[0],b[6],a[6]);
    }
    for(let i=1;i<6;i++){
      const a=strips[0],b=strips[strips.length-1];
      m.face(colors[1],0,a[0],a[i+1],a[i]);
      m.face(colors[0],0,b[0],b[i],b[i+1]);
    }
  }
  function person(m,kind,shade=0){
    // Seated adult in a fitted flotation vest. The pilot leans into
    // the console, the person in the raft has one hand raised.
    const jet=kind==='jet',wave=kind==='wave',pilot=kind==='helm'||jet;
    const suit=pilot?navy:(shade===1?0x823361:0x147691);
    const skin=[0xad6343,0xd38b5e,0x88472f][shade];
    m.at(0,0,0,0,()=>{
      m.hull([[.02,-.131,.131,.158,.047],[.418,-.142,.143,.223,.058],[.491,-.1,.1,.175,.035]],suit);
      m.hull([[.105,-.16,.149,.186,.045],[.4,-.164,.162,.23,.045],[.461,-.128,.13,.21,.05]],pilot?VEST:amber);
      m.box(0,.214,0,.428,.058,.349,ink);
      for(const s of [-1,1]){
        m.box(s*.109,.36,-.163,.065,.135,.016,white);
        m.box(s*.115,.371,.158,.055,.104,.017,white);
      }
      m.cylinder(0,.515,0,.076,.13,skin,7);
      m.hull([[.535,-.06,.114,.088,.032],[.635,-.109,.127,.117,.05],[.739,-.108,.105,.104,.041]],skin);
      if(pilot){
        m.cylinder(0,.696,0,.142,.151,white,10,.132);
        m.cylinder(0,.802,0,.134,.067,jet?aqua:amber,10,.072);
        m.box(0,.694,.09,.247,.077,.13,ink);
        m.box(0,.668,-.126,.15,.053,.039,navy);
      }else{
        m.cylinder(0,.739,-.002,.132,.087,ink,9,.103);
        m.box(0,.668,-.083,.195,.107,.076,ink);
      }
      for(const s of [-1,1]){
        const shoulder=[s*.219,.4,0],raised=wave&&s===1;
        const elbow=[s*(raised?.375:.25),raised?.584:.169,raised?.022:.14];
        const hand=[s*(raised?.42:jet?.29:.178),raised?.84:pilot?.263:.068,raised?.11:pilot?.426:.334];
        rail(m,shoulder,elbow,.072,suit);
        rail(m,elbow,hand,.058,suit,0,6,.045);
        m.box(...hand,.09,.098,.097,pilot?ink:skin);
      }
    },jet?.275:pilot?.121:0);
    for(const s of [-1,1]){
      const knee=[s*(jet?.212:.139),-.025,.325],foot=[s*(jet?.226:.137),-.362,jet?.16:.365];
      rail(m,[s*.087,.054,0],knee,.097,ink);
      rail(m,knee,foot,.077,suit);
      m.box(foot[0],foot[1],foot[2]+.05,.149,.11,.248,ink);
    }
  }
  function rescue(m){
    const sections=[[-2.82,1.11,.45],[-1.1,1.13,.46],[.98,1.09,.49],[1.92,.973,.59],[2.91,.524,.736],[3.36,.096,.817]];
    hull(m,sections,[orange,white,ink,steel]);
    m.box(0,.475,-.656,1.793,.05,4.389,0x304357);
    for(let i=0;i<5;i++)m.box(0,.513,-2.42+.18*i,1.611,.025,.04,ink);
    for(const s of [-1,1]){
      const pts=sections.map(([z,x,y])=>[s*x,y+.094,z]);
      for(let j=0;j<pts.length-1;j++){
        const a=pts[j],b=pts[j+1];
        rail(m,a,b,.237,orange,stripe,10,j===4?.175:.237);
        rail(m,[a[0]*1.13,a[1],a[2]],[b[0]*1.13,b[1],b[2]],.109,ink);
      }
      for(const z of [-2.57,-1.21,.051,1.247]){
        const a=[s*(z<0?1.116:1.064),.567+Math.max(0,z)*.026,z];
        rail(m,a,[a[0],a[1],z+.141],.255,white,0,10);
      }
      rail(m,[s*1.103,.871,-2.59],[s*1.09,.916,1.243],.024,ink);
      for(let k=0;k<4;k++)m.box(s*1.09,.821+k*.014,-2.59+k*1.273,.068,.137,.085,ink);
      // Outboards and a powder-coated radar arch, with clearance for the crew.
      const x=s*.59;
      m.box(x,.48,-2.853,.21,.32,.451,steel);
      m.at(x,0,0,0,()=>{
        m.hull([[-.35,-3.189,-3.031,.09,.028],[.536,-3.24,-2.977,.16,.067]],ink);
        m.hull([[.389,-3.334,-2.709,.176,.059],[.88,-3.432,-2.735,.285,.109],[1.019,-3.353,-2.828,.206,.09]],ink);
      });
      rail(m,[x,-.22,-3.18],[x,-.22,-3.411],.113,steel,0,7);
      m.box(s*.795,.731,-1.332,.295,.298,1.408,white);
      m.box(s*.788,.884,-1.321,.3,.061,1.424,navy);
      rail(m,[s*.907,.634,-2.512],[s*.842,1.864,-2.407],.061,white);
      rail(m,[s*.91,.634,-1.93],[s*.842,1.75,-2.405],.034,steel);
      m.box(s*.834,1.885,-2.412,.19,.1,.156,s===1?0xff3023:0x00e888,LIGHT);
    }
    m.box(0,1.85,-2.413,1.75,.104,.148,ink);
    m.box(0,1.998,-2.415,.646,.136,.149,0x139afe,flash);
    m.box(0,2,-2.418,.146,.148,.156,white);
    rail(m,[.44,1.855,-2.416],[.44,2.57,-2.54],.018,ink);
    m.box(0,.67,-.196,.54,.323,.56,white);
    m.box(0,.867,-.196,.55,.12,.566,ink);
    m.hull([[.507,.287,1.249,.446,.083],[1.215,.351,1.018,.376,.081]],white);
    m.hull([[1.203,.523,1.02,.404,.083],[1.543,.486,.79,.359,.075]],0x126383,GLASS);
    m.box(0,1.188,.3,.543,.167,.157,ink);
    m.box(0,1.205,.215,.23,.088,.016,aqua,LIGHT);
    m.box(0,.823,2.292,.55,.078,.531,white);
    for(const s of [-1,1])m.box(s*.21,.77,1.663,.135,.095,.18,ink);
    m.at(0,.899,-.185,0,()=>person(m,'helm'));
    ring(m,-.78,1.333,-2.388,.287,.094);
  }
  function jetski(m){
    hull(m,[[-1.591,.496,.207],[-.455,.579,.271],[.616,.539,.37],[1.29,.361,.584],[1.727,.073,.641]],[aqua,ink,white,ink]);
    m.hull([[.226,-1.382,.572,.322,.067],[.448,-1.212,.43,.241,.074]],aqua,stripe);
    m.hull([[.423,-1.119,.288,.224,.064],[.65,-.863,.143,.161,.061]],navy);
    m.hull([[.341,.272,1.585,.419,.107,.211],[.733,.383,1.01,.331,.069,.238]],aqua,stripe);
    m.hull([[.655,.314,1.033,.284,.075],[.94,.272,.576,.235,.046]],blue,GLASS);
    m.box(0,.921,.184,.493,.134,.173,ink);
    rail(m,[-.39,.918,.207],[.39,.918,.207],.03,ink);
    for(const s of [-1,1]){
      m.box(s*.41,.294,-.429,.229,.045,.917,ink);
      m.box(s*.481,.314,-.423,.07,.059,1.166,amber);
      m.at(s*.444,.458,.698,.13*s,()=>m.box(0,0,0,.035,.142,.47,amber),-.182,0);
      m.at(s*.265,.606,.986,s*.432,()=>m.box(0,0,0,.204,.072,.234,white,LIGHT),.53,0);
      m.box(s*.256,.34,-1.415,.223,.05,.254,white);
    }
    rail(m,[0,.063,-1.436],[0,.063,-1.678],.143,ink);
    rail(m,[0,.063,-1.67],[0,.063,-1.702],.08,steel);
    m.at(0,.605,-.282,0,()=>person(m,'jet'));
  }
  function liferaft(m){
    m.cylinder(0,.071,0,1.715,.342,ink,10,1.801);
    m.cylinder(0,.262,0,1.433,.085,blue,10);
    for(let i=0;i<10;i++)m.at(0,0,0,i*TAU/10,()=>{
      rail(m,[-.561,.424,1.523],[.561,.424,1.523],.285,orange,0,8);
      m.box(0,.466,1.521,.118,.56,.579,i%2?amber:white);
      rail(m,[-.432,.6,1.74],[.432,.6,1.74],.024,ink);
    });
    m.at(0,.667,.167,Math.PI,()=>person(m,'wave',1));
    rail(m,[.97,.3,.48],[.97,2.728,.48],.04,ink);
    m.box(1.38,2.355,.48,.83,.595,.034,orange);
    m.box(1.242,2.356,.48,.139,.597,.04,white);
    m.cylinder(.97,2.827,.48,.092,.186,amber,7,.081,LIGHT);
    m.box(0,.475,.723,.816,.356,.469,navy);
  }
  function beacon(m){
    m.cylinder(0,.093,0,1.061,.48,ink,10,.934);
    m.cylinder(0,.545,0,.948,.477,amber,10,.73,stripe);
    m.cylinder(0,1.1,0,.401,.66,white,8,.214);
    m.cylinder(0,1.324,0,.302,.235,ink,8);
    for(const x of [-1,1])m.box(x*.148,1.951,0,.079,1.215,.11,amber,stripe);
    m.cylinder(0,2.513,0,.314,.128,ink,8);
    m.cylinder(0,2.792,0,.223,.491,0xfff25c,8,.215,LIGHT);
    m.cylinder(0,3.091,0,.255,.166,ink,8,.126);
  }
  function lookout(m){
    const red=0xff5746;
    for(const x of [-2.564,2.564])for(const z of [-2.13,2.13]){
      m.box(x,1.857,z,.327,3.853,.327,ink);
      m.box(x,.309,z,.614,.623,.614,steel);
      m.box(x,4.99,z,.152,2.571,.152,white);
    }
    for(const s of [-1,1]){
      for(const n of [-1,1]){
        rail(m,[s*2.536,.36,n*2.182],[s*2.536,3.235,-n*2.182],.126,white);
      }
      m.box(s*3.8,3.89,0,.137,1.01,6.402,steel);
      m.box(s*3.804,4.39,0,.187,.182,6.45,white);
    }
    m.box(0,3.385,0,7.9,.367,6.548,navy);
    m.box(0,4.216,0,5.39,1.445,4.593,aqua);
    m.box(0,5.687,0,5.164,1.504,4.383,blue,GLASS);
    for(const i of [-1,0,1])m.box(i*1.282,5.66,-2.212,.118,1.511,.138,white);
    m.box(0,6.534,0,7.548,.343,5.66,red);
    m.box(0,6.76,0,7.211,.206,5.323,white);
    m.box(0,4.274,-2.367,2.041,.916,.17,ink);
    ring(m,0,4.274,-2.564,.354,.132);
    rail(m,[2,6.742,0],[2,11.73,0],.075,ink);
    m.box(3.458,10.74,0,2.925,1.811,.073,red);
    m.box(3.458,10.742,0,2.942,.539,.086,white);
    m.cylinder(2,11.956,0,.193,.425,amber,8,.12,LIGHT);
    for(let k=0;k<10;k++)m.box(-2.67,.166+k*.335,-7.481+k*.474,1.223,.343,.501,0xb88155);
  }
  function cargo(m){
    m.hull([[-.311,-1.06,1.06,1.06,.22],[.53,-1.16,1.16,1.16,.216]],ink);
    m.hull([[.41,-.904,.904,.904,.127],[1.693,-.886,.886,.886,.123]],orange);
    m.hull([[1.62,-.947,.947,.947,.091],[1.874,-.843,.843,.843,.112]],amber);
    for(const s of [-1,1]){
      m.box(.534*s,1.143,0,.169,1.522,1.855,navy);
      m.box(0,1.143,.534*s,1.854,1.525,.167,navy);
      for(const t of [-1,1])m.box(.54*s,1.183,t*.944,.156,.287,.081,white);
      m.box(.952*s,1.109,0,.134,.462,.495,white,LIGHT);
      m.box(0,1.109,.945*s,.478,.472,.109,white,LIGHT);
    }
    m.cylinder(0,1.928,0,.286,.165,white,8,.233,LIGHT);
  }
  function buoyRing(m){ring(m,0,0,0,.382,.132);}
  function passenger(m){person(m,'seat',1);}
  function other(m){person(m,'seat',2);}
  const builds={rescue,jetski,liferaft,beacon,lookout,cargo};
  const cache=Object.create(null);
  // Apply pitch and roll to both positions and normals. No objects are
  // allocated per vertex. Templates are built only for visible models.
  function place(buf,name,x,y,z,yaw=0,pitch=0,roll=0,scale=1,accent,blink=0){
    let v=cache[name];
    if(!v){
      const m=new Mesh(),fn=builds[name]||(name==='crew'?passenger:name==='ring'?buoyRing:other);
      fn(m);
      cache[name]=v=new Float32Array(m.vertices);
    }
    const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
    const xx=a*e+b*d*f,xy=b*d*e-a*f,xz=b*c,yx=c*f,yy=c*e,yz=-d;
    const zx=a*d*f-b*e,zy=a*d*e+b*f,zz=a*c;
    buf.need(v.length/12*10);
    const out=buf.a;
    let k=buf.n;
    for(let i=0;i<v.length;i+=12){
      const X=v[i],Y=v[i+1],Z=v[i+2],nx=v[i+3],ny=v[i+4],nz=v[i+5];
      out[k++]=x+scale*(xx*X+xy*Y+xz*Z);
      out[k++]=y+scale*(yx*X+yy*Y+yz*Z);
      out[k++]=z+scale*(zx*X+zy*Y+zz*Z);
      out[k++]=xx*nx+xy*ny+xz*nz;
      out[k++]=yx*nx+yy*ny+yz*nz;
      out[k++]=zx*nx+zy*ny+zz*nz;
      const mat=v[i+9],paint=mat===stripe&&accent;
      for(let q=0;q<3;q++)out[k++]=paint?accent[q]:v[i+6+q]/255;
      out[k++]=mat===LIGHT?2:mat===flash?1.4+blink:mat===GLASS?.9:.13;
    }
    buf.n=k;
  }
  return {builds,place};
})();
