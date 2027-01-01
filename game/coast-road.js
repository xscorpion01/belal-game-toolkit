/* The Mediterranean course uses the same centre line, banking, world scale
   and culling chunks as the Giza courses. No random state or remote assets. */
const BelalCoastRoad=(()=>{
  'use strict';
  const sea=-3.6, white=0xfff2d4,blue=0x174464,coral=0xff633f;
  const towers=[256,424,592,1456,1648];
  const wheel={x:33,y:4.27,z:106};
  function horizon(b,face){
    face(b,0x1aacc0,10,[-2000,sea,-500],[-2000,sea,4150],[2000,sea,4150],[2000,sea,-500]);
    // Distant headlands across the bay. Layered faces meet the waterline.
    for(let i=0;i<35;i++){
      const sign=i%2?1:-1;
      const x=sign*(283+(i*53)%220)+(sign>0?124:0);
      const z=173*i%2800-70;
      const h=21+(i*43)%71;
      const a=[x-sign*46,sea-.6,z-213],c=[x-sign*91,sea-.6,z+14];
      const d=[x-sign*56,sea-.6,z+157],p=[x,h,z];
      face(b,sign>0?0x5f9a9f:0x6aaeb3,0,a,c,p);
      face(b,sign>0?0x8dbaae:0x82c1b7,0,c,d,p);
    }
    for(let i=0;i<12;i++){
      const x=180*i-890,h=46+(i*73)%103;
      face(b,0x7fafb7,0,[x-195,sea-.1,2660],[x+177,sea-.1,2696],[x,h,2770]);
    }
    // The pier remains visible when its wheel's road section is behind us.
    b.box(wheel.x,(sea+wheel.y)/2,wheel.z,32,wheel.y-sea,14,0,.46,.6,.643,.15);
  }

  function setup(b,path,models,face,pos,box,prop){
    function onWater(s,lane,kind,scale=1,yaw=0){
      const p=path.point(s,lane);
      models.place(b,kind,p.x,sea-.025,p.z,yaw-p.a,scale);
    }
    function cable(a,c,t,color){
      const offset=(p,x,y)=>[p[0]+x,p[1]+y,p[2]];
      face(b,color,.16,offset(a,-t,0),offset(a,t,0),offset(c,t,0),offset(c,-t,0));
      face(b,color,.16,offset(a,0,-t),offset(a,0,t),offset(c,0,t),offset(c,0,-t));
    }
    function span(s){
      prop(s,0,-.26,'pylon');
      for(const dir of [-1,1]){
        box(s,dir*9.38,-6,2.4,12,3.9,blue);
        for(const sign of [-1,1]){
          for(let j=0;j<7;j++){
            const top=pos(s,dir*(7.57-.665*j),13.6+1.535*j);
            const bottom=pos(s+sign*(17+10.35*j),dir*8.52,.114);
            cable(top,bottom,.075,j%3===0?coral:white);
          }
        }
      }
    }
    function hotel(s,dir){
      const k=Math.abs(s/48),h=8+(k*13)%21;
      const l=dir*23.7;
      const c=[0xffcb92,0xeddbc2,0xfff3d7,0xffb29b][k%4];
      box(s,l,h*.5-1,12.4,h,16.7,c);
      // A dedicated window material replaces dozens of individual panes.
      box(s,l-dir*6.24,h*.48,.21,h*.81,14,0x316388,8);
      const p=path.point(s,l);
      const facade=(dz,y,w,dy,d,r,g,bv,kind)=>{
        b.box(p.x-dz*Math.sin(p.a),p.y+y,p.z+dz*Math.cos(p.a),w,dy,d,-p.a,r,g,bv,kind);
      };
      facade(-8.396,h*.498,9.34,h*.711,.155,.17,.35,.53,9);
      facade(-8.586,2.01,10.715,.437,.981,.89,.925,.91,.15);
      facade(-8.582,1.096,4.116,2.102,.563,.125,.197,.254,.74);
      for(let i=0;i<3;i++)facade(-8.502,2.934+i*(h-4.5)*.316,10,.266,.498,1,.863,.651,.15);
      box(s,l,h-.75,13.065,.54,17.34,white);
      box(s,l+dir*2.24,h+.196,4.9,1.76,6.52,0xc48771);
      for(let i=0;i<3;i++)box(s,l-dir*6.42,2.42+i*(h-4.2)*.32,.84,.32,15,white);
      box(s,l-dir*6.89,2.234,1.986,.55,12.8,k%2?coral:0x0b909d);
    }
    function edge(s,dir){
      const bridge=s>=172&&s<676||s>=1360&&s<1744;
      const pier=!bridge&&dir===-1&&s>=-28&&s<2450;
      const col=s%8===0?0x38adb7:0xfde5b6;
      const near=(at,l,h)=>pos(at,dir*l,h);
      const drop=(at,l,y)=>{const p=near(at,l,0);p[1]=y;return p;};
      // A thick deck and parapet conceal the cut edges of the road.
      face(b,blue,0,near(s,8,-.08),near(s+4,8,-.08),near(s+4,8.54,-1.16),near(s,8.54,-1.16));
      face(b,col,3,near(s,7.89,.08),near(s,8.67,.08),near(s+4,8.67,.08),near(s+4,7.89,.08));
      face(b,white,.15,near(s,8.21,.11),near(s+4,8.21,.11),near(s+4,8.21,.344),near(s,8.21,.344));
      if(bridge&&s%32===0){
        box(s,dir*7.9,-6,1.26,11.27,1.953,0xc6d3d1);
      }
      if(pier){
        const a=near(s,8.62,.053),c=near(s+4,8.62,.053);
        const d=near(s+4,33,.053),e=near(s,33,.053);
        face(b,0xdab48a,3,a,c,d,e);
        face(b,0xdaac73,3,near(s,8.74,.072),near(s+4,8.74,.072),near(s+4,10.3,.072),near(s,10.3,.072));
        face(b,0xc2886c,0,d,e,drop(s,33,sea-.1),drop(s+4,33,sea-.1));
        if(s===-28||s===676||s===1744||s===168||s===1356||s===2448){
          const end=s===168||s===1356||s===2448?s+4:s;
          face(b,0xcfa576,0,near(end,8.63,.05),near(end,33,.05),drop(end,33,sea-.1),drop(end,8.63,sea-.1));
        }
        if(s%24===0){
          prop(s,dir*12.35,.03,'palm',.9+.16*Math.sin(s),s*.61);
          box(s,dir*12.35,.188,2.11,.318,2.035,white);
          box(s,dir*12.35,.441,1.983,.448,1.962,0x2e9559);
        }
        if(s%48===0&&(s<20||s>142))hotel(s,dir);
        else if((s+24)%48===0){
          const l=dir*16.05;
          box(s,l,1.28,.1,2.59,.1,blue);
          box(s,l,2.61,4.27,.269,3.45,s%96===24?0xf87440:0x1f9bb6);
          box(s,l,2.86,3.58,.27,2.652,white);
          box(s,l,.741,1.61,.185,1.35,0xa95637);
          for(const k of [-1.206,1.206])box(s,l+k,.382,.513,.698,1.962,white);
        }
      }
      if(s%80===0){
        const l=dir*9.12;
        box(s,l,3.11,.127,6.29,.127,blue);
        box(s,l-dir*.622,6.16,1.35,.124,.193,blue);
        box(s,l-dir*1.5,6.118,1.19,.197,.435,white);
        box(s,l,1,.31,2.42,.33,blue);
      }
      if(s%160===0&&dir===1){
        onWater(s+34,38+(s/160%3)*7,'yacht',1.25+.125*(s/160%3),1.05+s*.023);
        onWater(s+52,62,'sailboat',1.54,s*.034);
      }
      if(s%120===0&&(!pier||dir===1)){
        onWater(s+8,dir*(81+Math.abs(s%76)),'sailboat',1.48+s%19*.029,1.065+dir*s*.06);
      }
      if((s===132||s===936||s===1792||s===2316)&&dir===1)onWater(s,44,'lighthouse',1.18,.386);
    }
    return {edge,span:s=>{if(towers.includes(s))span(s);}};
  }

  // The cabin pivot is offset every frame. The cabin itself never spins.
  function motion(b,run,models,face){
    const s=run.player.s,t=run.time+2.8-run.clock;
    if(s<160)models.observationWheel(b,wheel,t);
    for(let i=0;i<7;i++){
      const a=.19*t+i*14.344;
      const p=run.path.point(s+54+i*4,16+Math.sin(a)*13);
      const h=11+Math.sin(a*.71)*3.37+i*.87;
      for(const side of [-1,1]){
        const tip=h+.47*Math.sin(t*5.25+i*2.17);
        face(b,0xfff3d1,2,[p.x,h,p.z],[p.x+side*.989,tip,p.z-.24],[p.x+side*.24,h+.1,p.z+.26]);
      }
    }
  }
  return {horizon,setup,motion};
})();
