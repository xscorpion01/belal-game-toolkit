/* ============================ render ============================ */
var proj=new Float32Array(16), view=new Float32Array(16), vp=new Float32Array(16);
var cssW=1, cssH=1, pixRatio=1;
var skyQuad=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,skyQuad);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);

/* the frame the puddles read: created on first use, re-made when the canvas resizes */
var REFL={tex:null,w:0,h:0},REFL_READY=0,FRAME_N=0;
var CARU=new Float32Array(32);
function reflTexture(){
  if(!REFL.tex)REFL.tex=gl.createTexture();
  if(REFL.w!==cvs.width||REFL.h!==cvs.height){
    gl.bindTexture(gl.TEXTURE_2D,REFL.tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,cvs.width,cvs.height,0,gl.RGB,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    REFL.w=cvs.width;REFL.h=cvs.height;
  }
  return REFL.tex;
}
function bindMain(){
  gl.enableVertexAttribArray(A.aPos);gl.vertexAttribPointer(A.aPos,3,gl.FLOAT,false,STRIDE*4,0);
  gl.enableVertexAttribArray(A.aNrm);gl.vertexAttribPointer(A.aNrm,3,gl.FLOAT,false,STRIDE*4,12);
  gl.enableVertexAttribArray(A.aCol);gl.vertexAttribPointer(A.aCol,3,gl.FLOAT,false,STRIDE*4,24);
  gl.enableVertexAttribArray(A.aSpec);gl.vertexAttribPointer(A.aSpec,1,gl.FLOAT,false,STRIDE*4,36);
}
function updStickBtn(){
  var b=$('stickBtn');if(!b)return;
  var txt=$('stickBtnTxt');
  if(txt)txt.textContent=G.invStick?t('stickOn'):t('stickOff');
  b.style.borderColor=G.invStick?'rgba(255,180,90,.85)':'rgba(255,255,255,.28)';
  b.style.background=G.invStick?'rgba(150,70,20,.85)':'rgba(16,22,40,.72)';
  var dp=$('dpad');if(dp)dp.classList.toggle('stickmode',!!G.invStick);
}
function checkDoors(){
  if(doorCool>0||QP.on||STORY.on)return;
  if(INDOOR||P.car||PTRIDE)return;
  for(var i=0;i<doorTriggers.length;i++){
    var d=doorTriggers[i];
    if(Math.abs(d.x-P.x)>d.r||Math.abs(d.z-P.z)>d.r)continue;
    if(Math.hypot(d.x-P.x,d.z-P.z)>d.r)continue;
    var nn=findNear();
    if(nn&&(nn.type==='job'||nn.type==='car'||nn.type==='mosque'))continue;
    if(d.kind==='shop'){enterInterior('shop',d.src);return;}
    if(d.kind==='house'){enterInterior('house',d.src);return;}
    /* P2 opens on the pavement and its first lines are the street beat: the objective brings him to
       the door, not into the flat, so the doorway trigger stays shut while that beat plays */
    if(d.kind==='apartment'&&typeof QP!=='undefined'&&QP.on&&QP.id==='P2'&&(QP.i|0)<4)return;
    if(d.kind==='apartment'){enterInterior('apartment',d.src);return;}
  }
}
function drawSky(fov){
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
  gl.useProgram(progSky);
  gl.bindBuffer(gl.ARRAY_BUFFER,skyQuad);
  gl.enableVertexAttribArray(ASKY);gl.vertexAttribPointer(ASKY,2,gl.FLOAT,false,0,0);
  gl.uniform2f(US.uRes,cssW,cssH);
  /* sun position on screen */
  var sx=cam.ex+sunDir[0]*600, sy=cam.ey+sunDir[1]*600, sz=cam.ez+sunDir[2]*600;
  var x=vp[0]*sx+vp[4]*sy+vp[8]*sz+vp[12];
  var y=vp[1]*sx+vp[5]*sy+vp[9]*sz+vp[13];
  var w=vp[3]*sx+vp[7]*sy+vp[11]*sz+vp[15];
  var u=(w>0.001)?(x/w*0.5+0.5):-2, v2=(w>0.001)?(y/w*0.5+0.5):-2;
  gl.uniform2f(US.uSun,u,v2);
  gl.uniform3f(US.uTop,SKY_TOP[0],SKY_TOP[1],SKY_TOP[2]);
  /* the sky's horizon band is the same colour the ground fogs to. in the city that is FOG_COL;
     out in the desert the ground fades to sand, so the sky's horizon has to fade to that same
     sand or the two meet at a razor line. this is the whole of the hard desert horizon. */
  var DSN0=(typeof inDesertZone==='function'&&inDesertZone(cam.ex,cam.ez))&&WXCAP.k<0.4;
  gl.uniform1f(US.uOver,WXCAP.over);
  gl.uniform3f(US.uHor,DSN0?0.945:FOG_COL[0],DSN0?0.880:FOG_COL[1],DSN0?0.735:FOG_COL[2]);
  gl.uniform3f(US.uSunCol,SUN_COL[0],SUN_COL[1],SUN_COL[2]);
  gl.uniform1f(US.uHaze,1.0);
  gl.uniform1f(US.uNight,NIGHT);
  gl.uniform1f(US.uTime,GAME_T);
  gl.uniform3f(US.uMoonDir,MOON_DIR[0],MOON_DIR[1],MOON_DIR[2]);
  var bfx=cam.tx-cam.ex, bfy=cam.ty-cam.ey, bfz=cam.tz-cam.ez;
  var bfl=Math.hypot(bfx,bfy,bfz)||1; bfx/=bfl; bfy/=bfl; bfz/=bfl;
  var brx=-bfz, brz=bfx, brl=Math.hypot(brx,brz)||1; brx/=brl; brz/=brl;
  var bux=0*bfz-brz*bfy, buy=brz*bfx-brx*bfz, buz=brx*bfy-0*bfx;
  gl.uniform3f(US.uCamF,bfx,bfy,bfz);
  gl.uniform3f(US.uCamR,brx,0.0,brz);
  gl.uniform3f(US.uCamU,bux,buy,buz);
  gl.uniform1f(US.uTan,Math.tan(fov*0.5));
  gl.uniform1f(US.uAsp,cssW/Math.max(cssH,1));
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
}
function render(){
  if(!marine)shadowMaybe();
  gl.viewport(0,0,cvs.width,cvs.height);
  gl.clearColor(FOG_COL[0],FOG_COL[1],FOG_COL[2],1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  /* the far plane was a flat 300 m, which is right for a city street and wrong for a highway
     with a 96 m pyramid 800 m away: out there everything past 300 m was clipped and the sky
     showed through below the horizon, which is why the desert read as one grey mass. the
     desert gets its own range, and its fog has to move out with it or the far half greys out. */
  /* one far plane for the whole world, no zone test. gating it on inDesertZone meant a camera
     standing a metre outside the boundary clipped at 300 m, so a pyramid 65 m away vanished.
     only the fog is gated now; the far plane is a single value everywhere. */
  var DFOG=(typeof inDesertZone==='function'&&inDesertZone(cam.ex,cam.ez));
  /* a close story shot widens the lens instead of backing into a wall: QP.fov is set by the shot */
  var fv=(typeof QP!=='undefined'&&QP.fov)?QP.fov:((typeof AIM!=='undefined'&&AIM&&!P.car)?0.74:1.02);
  if(marine)fv=.947+Math.abs(marine.v)*.0041;
  else if(P.car&&!QP.on&&!STORY.on)fv+=Math.min(.16,Math.abs(P.car.v)*.003);
  m4persp(proj,fv,cssW/cssH,0.4,3200);
  m4look(view,cam.ex,cam.ey,cam.ez,cam.tx,cam.ty,cam.tz,0,1,0);
  m4mul(vp,proj,view);
  /* ---- puddle reflection -------------------------------------------------------------------
     the puddles were dark slabs with a sky gradient in them, which reads as wet paint, not water.
     what makes water is that it shows you what is standing next to it. the frame is copied into a
     texture at the end of each frame, and the puddle faces read it flipped about the horizon with
     a ripple over it, so the shopfronts, the street and the sky are in the water. the copy is
     skipped unless a puddle is within 46 m and the tier is not battery saver, so a phone in the
     street pays nothing for it. */
  FRAME_N++;
  var reflOn=0, reflHz=0.5;
  /* the tier is NOT the gate any more. it was gated on BelalMobile.mode.shadows, so every phone
     the quality table puts on battery saver - and every phone whose renderer string says ANGLE -
     got no reflection at all, and Ali found none on his. the cost is one copy of the frame and it
     only happens when a puddle is close, so it runs on every tier; battery saver updates the copy
     on alternate frames and keeps the last one in between. */
  var reflAlt=0;   /* the copy runs every frame on every tier: a reflection that is a frame old
                      freezes into a still image once you drive away from a puddle, and Ali's rule
                      is the default shows the good version. the quality menu can still drop it. */
  /* the road reflects too now, so the copy is not gated on a puddle being near: outdoors is
     enough, and being indoors is the only reason to skip it. */
  if(!INDOOR) reflOn=1;
  var reflCopy=reflOn&&(!reflAlt||(FRAME_N&1)===0);
  if(reflOn){
    var ffx=cam.tx-cam.ex, ffy=cam.ty-cam.ey, ffz=cam.tz-cam.ez;
    var ffl=Math.sqrt(ffx*ffx+ffy*ffy+ffz*ffz)||1; ffx/=ffl;ffy/=ffl;ffz/=ffl;
    var dl=Math.sqrt(ffx*ffx+ffz*ffz)||1, dxh=ffx/dl, dzh=ffz/dl;
    var rgx=-ffz, rgz=ffx, rgl=Math.sqrt(rgx*rgx+rgz*rgz)||1; rgx/=rgl; rgz/=rgl;
    var upx=-rgz*ffy, upy=rgz*ffx-rgx*ffz, upz=rgx*ffy;
    var vyh=dxh*upx+dzh*upz, vzh=dxh*ffx+dzh*ffz;
    var ndch=(1/Math.tan(fv*0.5))*vyh/Math.max(vzh,1e-4);
    reflHz=0.5+ndch*0.5;
  }
  if(marine){
    harborView.draw(marine,cam,vp,sunDir,FOG_COL,NIGHT,fv);
    return;
  }
  drawSky(fv);
  drawCoastWater();
  gl.useProgram(prog);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  gl.disable(gl.BLEND);
  gl.uniformMatrix4fv(U.uVP,false,vp);
  gl.uniform3f(U.uCam,cam.ex,cam.ey,cam.ez);
  gl.uniform3f(U.uSunDir,sunDir[0],sunDir[1],sunDir[2]);
  /* the desert is mostly air: haze starts at 80 m and is full at 400, in sand, so the range
     and the pyramids fade into the horizon instead of standing out at full contrast. */
  gl.uniform2f(U.uFog,wxNear(DFOG?80:BelalMobile.mode.near*.69),wxFar(DFOG?400:BelalMobile.mode.far));
  var DSAND=DFOG&&WXCAP.k<0.4;
  gl.uniform3f(U.uFogColor,DSAND?0.945:FOG_COL[0],DSAND?0.880:FOG_COL[1],DSAND?0.735:FOG_COL[2]);
  gl.uniform1f(U.uMirror,MIRROR_UV?1:0);
  gl.uniform1f(U.uDbg,DBG_Q);
  gl.uniform1f(U.uAlpha,1);gl.uniform1f(U.uFogMul,1);
  gl.uniform3f(U.uTint,0,0,0);gl.uniform1f(U.uTintAmt,0);
  /* the shadow map is 2048 over a 190 m square: indoors its texels are metres wide, and the
     four-tap edge came out as a regular herringbone band wherever a shadow line crossed a wall,
     plus a dead-straight dark patch on the floor where the map ran out. rooms are lit by ambient
     and the lamps; the shadow map has no business in them. */
  gl.uniform1f(U.uShadowOn,(SHADOW.on&&!NOSHADOW_QA&&!INDOOR)?1:0);
  gl.uniformMatrix4fv(U.uLightVP,false,SHADOW.vp);
  gl.uniform2f(U.uShTexel,1/SHADOW.size,1/SHADOW.size);
  /* cutscenes get a warm fill so faces read instead of falling into their own shadow */
  /* P2 is a dark corner of a street at night, and it was reading as a black frame with two figures
     in it: at night the ambient is zero outdoors, so the block behind them had no light on it at
     all. this is a scene lift, not a night lift - the street, the lamps and the sky are untouched,
     and the scene still reads as night, just a night you can see. */
  var AMB=INDOOR?0.74:(((typeof QP!=='undefined'&&QP.on&&QP.id==='P2')?0.13:0)+((typeof STORY!=='undefined'&&STORY.on)?0.62:0.0));
  gl.uniform1f(U.uAmbBoost,AMB);
  gl.uniform1f(U.uNight,NIGHT);
  gl.uniform4fv(U.uLamp,LAMPU);
  /* contact shadow under every car: a soft dark pool on the ground that follows the car, so a car
     sits on the road instead of floating over it. eight nearest, biggest first, nothing beyond
     42 m where a contact shadow is too small to see anyway. */
  (function(){
    var near=[];
    for(var ci=0;ci<cars.length;ci++){
      var cc=cars[ci];
      if(!cc||cc.dead)continue;
      var dx=cc.x-cam.ex, dz=cc.z-cam.ez, d2=dx*dx+dz*dz;
      if(d2<1764)near.push([d2,cc]);
    }
    near.sort(function(p,q){return p[0]-q[0];});
    for(var i=0;i<8;i++){
      if(i<near.length){
        var cc=near[i][1];
        CARU[i*4]=cc.x; CARU[i*4+1]=cc.z;
        CARU[i*4+2]=(cc.bike||cc.variant==='bike')?1.5:2.5;
        CARU[i*4+3]=(cc.bike||cc.variant==='bike')?0.45:0.60;
      } else { CARU[i*4]=0;CARU[i*4+1]=0;CARU[i*4+2]=1;CARU[i*4+3]=0; }
    }
    gl.uniform4fv(U.uCar,CARU);
  })();
  gl.uniform1f(U.uPool,NOPOOL?0:1);
  gl.uniform1f(U.uIndoor,INDOOR?1:0);
  gl.uniform1f(U.uReflOn,(reflOn||REFL_READY)?1:0);
  gl.uniform1f(U.uWet,(typeof WX!=='undefined'&&WX&&WX.kind==='rain')?1.0:0.35);
  gl.uniform2f(U.uRes,cssW,cssH);
  gl.uniform1f(U.uReflHz,reflHz);
  gl.uniform1f(U.uGTime,GAME_T);
  if(reflOn){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,reflTexture());gl.uniform1i(U.uRefl,2);gl.activeTexture(gl.TEXTURE0);}
  if(SHADOW.on){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,SHADOW.tex);gl.uniform1i(U.uShadow,1);gl.activeTexture(gl.TEXTURE0);}
  /* static city */
  gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);
  bindMain();
  cityTiles.draw(vp,cam.ex,cam.ez,false,DFOG);
  /* dynamic */
  DYN.reset();
  if(typeof DRVB!=='undefined')DRVB.reset();   /* the driver's own buffer clears with the frame */
  if(typeof DRVF!=='undefined')DRVF.reset();
  if(typeof STORY!=='undefined'&&STORY.probe){DYN.box(STORY.bx+0.45,1.35,STORY.bz+0.55,0.35,0.35,0.35,0,1,0,0,0.2);DYN.box(STORY.bx+0.45,0.95,STORY.bz+0.55,0.35,0.35,0.35,0,0,1,0,0.2);DYN.box(STORY.bx+0.45,0.55,STORY.bz+0.55,0.35,0.35,0.35,0,1,1,1,0.2);}
  /* the car being sprayed in the paint shop's booth: the real coupe model, in the colour the gun
     is spraying, drawn only while he is in that room so it costs nothing outdoors. */
  var inPaint=INDOOR&&(INDOOR.kind==='paint'||(INDOOR.kind==='shop'&&INDOOR.src&&INDOOR.src.key==='paint'));
  if(inPaint&&typeof BOOTH_CARS!=='undefined'&&typeof BelalModels!=='undefined')
    for(var bci=0;bci<BOOTH_CARS.length;bci++)BelalModels.drawCar(DYN,BOOTH_CARS[bci],0,false,NIGHT);
  if(!INDOOR){
    /* only what the player can actually see: keeps the dynamic upload small on phones */
    var cx0=cam.ex, cz0=cam.ez, R2=110*110, R3=72*72;
    for(var i=0;i<cars.length;i++){
      var cc=cars[i], ddx=cc.x-cx0, ddz=cc.z-cz0;
      /* a car a metre and a half from the lens is a wall of bodywork with a driver's head on top,
         and it is what kept appearing over the speaker's shoulder in the staged shots. */
      if(typeof QP!=='undefined'&&QP.on&&ddx*ddx+ddz*ddz<12.25)continue;
      /* the ride is a staged shot with a lens standing on the pavement: anything that close to it
         is a wall of geometry across the frame, not part of the shot. */
      if(typeof STORY!=='undefined'&&STORY&&STORY.on&&ddx*ddx+ddz*ddz<4.0)continue;
      if(ddx*ddx+ddz*ddz<R2)drawCar(cc);
      /* the سوبر car is driven by somebody: draw the same seated driver in it that the player's
         own car gets, so the car that comes for him is not an empty car. */
      if((cc===P.car||(typeof SUPER!=='undefined'&&SUPER&&cc===SUPER.car))&&typeof drawDriver==='function')drawDriver(cc);
    }
    for(var p=0;p<peds.length;p++){
      var pd=peds[p], pex=pd.x-cx0, pez=pd.z-cz0;
      if(typeof STORY!=='undefined'&&STORY&&STORY.on){
        var ldx=pd.x-cam.ex, ldz=pd.z-cam.ez;
        if(ldx*ldx+ldz*ldz<4.0)continue;
      }
      if(pex*pex+pez*pez<R3)drawPed(pd);
    }
    if(typeof qpPropDraw==='function')qpPropDraw();
    {
    }
    if(typeof drawKids==='function')drawKids();
    drawRoute();
    if(sprint)BelalCoast.draw(DYN,sprint,P.z);
    drawMarkers();
  }
  if(typeof drawLift==='function')drawLift();
  /* lamps only near the camera, and only the one that is lit.
     the signal lamps are drawn here, separately from the traffic-light furniture, so hiding the
     furniture in a scene left the lit squares floating in the sky with nothing holding them up. */
  for(var tq=0;!window.QP_FURN_OFF&&tq<TJUNC.length;tq++){
    var jj=TJUNC[tq];
    var ddx3=jj.x-cam.ex, ddz3=jj.z-cam.ez;
    if(ddx3*ddx3+ddz3*ddz3>88*88)continue;
    var off3=RW2+1.8, cx2=lightCol('x'), cz2=lightCol('z');
    for(var pa2=0;pa2<4;pa2++){
      var sx2=(pa2===0||pa2===2)?-1:1, sz2=(pa2===0||pa2===1)?-1:1;
      var lx2=jj.x+sx2*off3, lz2=jj.z+sz2*off3;
      var hy=[0.16+3.85,0.16+3.30,0.16+2.75];
      /* one face per pole: the cross street's face and this street's face sit 80 cm apart, and at
         distance they land on the same pixels, so the head showed red and green lit at once. */
      var faceX=Math.abs(cam.ex-jj.x)>Math.abs(cam.ez-jj.z);
      for(var fc=0;fc<2;fc++){
        var isX=(fc===0);
        if(isX!==faceX)continue;
        var st3=isX?cx2:cz2;
        var px2=lx2+(isX?sx2*0.40:0), pz2=lz2+(isX?0:sz2*0.40);
        for(var li2=0;li2<3;li2++){
          var lit=(li2===0&&st3==='r')||(li2===1&&st3==='a')||(li2===2&&st3==='g');
          var col2=lit?((li2===0)?[1.0,0.13,0.09]:((li2===1)?[1.0,0.70,0.06]:[0.16,1.0,0.36])):[0.06,0.07,0.09];
          DYN.box(px2,hy[li2],pz2,isX?0.08:0.34,0.34,isX?0.34:0.08,0,col2[0],col2[1],col2[2],lit?0.95:0.15);
        }
      }
    }
  }  /* apartment doors: a leaf that swings on its hinge when he opens it */
  /* in a story scene the building's own leaf is not drawn: P2Bi brings its own open door, and a
     door you do not draw cannot be shut in front of the lens. */
  var STORY_LEAF=((typeof QP!=='undefined'&&QP.on)||(typeof STORY!=='undefined'&&STORY&&STORY.on));
  for(var dj=0;!STORY_LEAF&&dj<APTDOORS.length;dj++){
    var DJ=APTDOORS[dj];
    var ddx4=DJ.hx-cam.ex, ddz4=DJ.wz-cam.ez;
    if(ddx4*ddx4+ddz4*ddz4>52*52)continue;
    var da=-1.62*DJ.open;
    var dcx=DJ.hx+Math.cos(da)*DJ.gw/2, dcz=DJ.wz+Math.sin(da)*DJ.gw/2;
    DYN.box(dcx,0.16+DJ.h/2,dcz,DJ.gw,DJ.h,0.09,da,0.46,0.32,0.22,0.18);
    DYN.box(dcx+Math.cos(da)*(DJ.gw/2-0.18),1.06,dcz+Math.sin(da)*(DJ.gw/2-0.18),0.09,0.09,0.09,da,0.92,0.84,0.52,0.5);
    /* two recessed panels and a letterbox: a flat slab with a knob on it read as a lift
       opening from the corridor. a door has panels in it. */
    var dnx=-Math.sin(da), dnz=Math.cos(da);
    for(var dp=0;dp<2;dp++){
      var py4=0.16+(dp?DJ.h*0.68:DJ.h*0.30);
      DYN.box(dcx+dnx*0.058,py4,dcz+dnz*0.058,DJ.gw*0.62,DJ.h*0.26,0.02,da,0.37,0.25,0.16,0.08);
      DYN.box(dcx+dnx*0.066,py4,dcz+dnz*0.066,DJ.gw*0.52,DJ.h*0.19,0.02,da,0.50,0.35,0.23,0.10);
    }
    DYN.box(dcx+dnx*0.058,0.16+DJ.h*0.50,dcz+dnz*0.058,0.30,0.045,0.02,da,0.82,0.79,0.70,0.35);
  }


  /* a staged scene inside a room: the cast lives in the ped list, and the ped list is only drawn
     outdoors, so a scene in the flat played to an empty room with her standing in it */
  if(INDOOR&&typeof QP!=='undefined'&&QP&&QP.on&&QP.cast){
    for(var ck in QP.cast){
      var cq=QP.cast[ck];
      if(cq&&cq.x!==undefined&&Math.hypot(cq.x-cam.ex,cq.z-cam.ez)<60)drawPed(cq);
    }
  }
  if(!P.car&&!PTRIDE)drawPlayer();
  if(typeof drawViewModel==='function')drawViewModel();
  if(typeof updBuyBtn==='function')updBuyBtn();
  if(typeof updWpnChip==='function')updWpnChip();
  if(!INDOOR&&!pierWater&&typeof drawSeaFoam==='function')drawSeaFoam();
  if(typeof updMusicBtn==='function')updMusicBtn();
  /* the building's other residents are set dressing for the free-roam flat, not for a scene:
     a prologue shot with two people in it had a third standing by the door. */
  if(typeof drawAptPeople==='function'&&!((typeof QP!=='undefined'&&QP.on)||(typeof STORY!=='undefined'&&STORY&&STORY.on)))drawAptPeople();
  if(!(P.car&&NIT.on&&NIT.tank>0.02&&P.car.v>1.5))FLAME.on=false;
  if(DYN.n>0){
    gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);
    gl.bufferData(gl.ARRAY_BUFFER,DYN.a.subarray(0,DYN.n),gl.DYNAMIC_DRAW);
    bindMain();
    /* people and cars get their own floor of fill light. a character is a stack of vertical
       faces, so whoever is not facing the sun renders at the ambient term alone and reads as a
       black cut-out against a sunlit street; the world is mostly up-facing and never shows it.
       the world keeps AMB, only this draw call is lifted. */
    gl.uniform1f(U.uAmbBoost,Math.max(AMB,0.58));
    gl.drawArrays(gl.TRIANGLES,0,DYN.n/STRIDE);
    gl.uniform1f(U.uAmbBoost,AMB);
  }
  /* soft particles: smoke, flame, sparks. blended, no depth write, drawn after the world */
  if(PARTN>0){
    gl.useProgram(progPart);
    gl.uniformMatrix4fv(UP.uVP,false,vp);
    gl.uniform3f(UP.uCam,cam.ex,cam.ey,cam.ez);
    gl.uniform2f(UP.uFog,wxNear(FOG_NEAR),wxFar(FOG_FAR));
    gl.uniform3f(UP.uFogColor,FOG_COL[0],FOG_COL[1],FOG_COL[2]);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,PUF);gl.uniform1i(UP.uTex,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);
    gl.bufferData(gl.ARRAY_BUFFER,PARTB.subarray(0,PARTN),gl.DYNAMIC_DRAW);
    /* 9 floats per vertex: x y z  u v  r g b  a */
    gl.enableVertexAttribArray(AP.aPos);gl.vertexAttribPointer(AP.aPos,3,gl.FLOAT,false,36,0);
    gl.enableVertexAttribArray(AP.aUV);gl.vertexAttribPointer(AP.aUV,2,gl.FLOAT,false,36,12);
    gl.enableVertexAttribArray(AP.aCol);gl.vertexAttribPointer(AP.aCol,3,gl.FLOAT,false,36,20);
    gl.enableVertexAttribArray(AP.aA);gl.vertexAttribPointer(AP.aA,1,gl.FLOAT,false,36,32);
    gl.drawArrays(gl.TRIANGLES,0,PARTN/9);
    gl.depthMask(true);gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.disableVertexAttribArray(AP.aUV);gl.disableVertexAttribArray(AP.aA);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
    bindMain();
  }
  /* CC0 mesh models (cars, people) */
  if(MDRAW.length){
    beginMeshPass();
    gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
    for(var mi=0;mi<(window.NOMESH?0:MDRAW.length);mi++){
      var dd=MDRAW[mi];
      drawMeshModel(dd[0],dd[1],dd[2],dd[3],dd[4],dd[5],dd[6],dd[7],dd[8],dd[9],dd[10]);
    }
    MDRAW.length=0;
    /* the driver, after the car mesh and with the depth test off: the cabin's windows are solid
       geometry, so a man inside it is otherwise invisible. */
    if(typeof DRVB!=='undefined'&&DRVB.n>0){
      /* the driver is drawn while the MESH program is still current: beginMeshPass() switched
         it and the restore only happens after this block. bindMain() sets the main program's
         attribute pointers, so without this the driver's 540 vertices were fed to the mesh
         program's attributes and nothing was painted. the program goes first. */
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);
      gl.bufferData(gl.ARRAY_BUFFER,DRVB.a.subarray(0,DRVB.n),gl.DYNAMIC_DRAW);
      bindMain();
      gl.disable(gl.DEPTH_TEST);
      /* clip him to the window's opening: without this his chest paints onto the door, because
         he is drawn last with no depth test. the rect is the projection of the four corners of
         the opening he sits in, so the door edge cuts him where a real door would. */
      var SCT=null;
      if(typeof DRVCLIP!=='undefined'&&DRVCLIP){
        var DC=DRVCLIP, cyd=Math.cos(DC.yaw), syd=Math.sin(DC.yaw), pts=[[1e9,1e9],[-1e9,-1e9]], okp=true;
        var corners=[[-DC.gx,DC.lz-DC.hz],[-DC.gx,DC.lz+DC.hz]];
        for(var ci=0;ci<corners.length&&okp;ci++){
          for(var ri=0;ri<2;ri++){
            var lx=corners[ci][0], lz=corners[ci][1], lyy=(ri?DC.roof:DC.belt);
            var wx=DC.cx+cyd*lx+syd*lz, wz=DC.cz-syd*lx+cyd*lz;
            var cw=vp[3]*wx+vp[7]*lyy+vp[11]*wz+vp[15];
            if(cw<=0.001){okp=false;break;}
            var sx2=((vp[0]*wx+vp[4]*lyy+vp[8]*wz+vp[12])/cw*0.5+0.5)*gl.drawingBufferWidth;
            var sy2=(0.5-(vp[1]*wx+vp[5]*lyy+vp[9]*wz+vp[13])/cw*0.5)*gl.drawingBufferHeight;
            if(sx2<pts[0][0])pts[0][0]=sx2;
            if(sy2<pts[0][1])pts[0][1]=sy2;
            if(sx2>pts[1][0])pts[1][0]=sx2;
            if(sy2>pts[1][1])pts[1][1]=sy2;
          }
        }
        if(okp&&pts[1][0]>pts[0][0]&&pts[1][1]>pts[0][1]){
          var rx0=Math.max(0,Math.floor(pts[0][0])-2), ry0=Math.max(0,Math.floor(pts[0][1])-2);
          var rx1=Math.min(gl.drawingBufferWidth,Math.ceil(pts[1][0])+2);
          var ry1=Math.min(gl.drawingBufferHeight,Math.ceil(pts[1][1])+2);
          /* gl.scissor counts y from the BOTTOM of the buffer; the projection above gave y from the
             top, so the band has to be flipped or he is clipped to the mirror image of his window */
          if(rx1-rx0>4&&ry1-ry0>4){gl.enable(gl.SCISSOR_TEST);gl.scissor(rx0,gl.drawingBufferHeight-ry1,rx1-rx0,ry1-ry0);SCT=1;}
        }
      }
      gl.uniform1f(U.uAmbBoost,Math.max(AMB,0.58));
      gl.drawArrays(gl.TRIANGLES,0,DRVB.n/STRIDE);
      gl.uniform1f(U.uAmbBoost,AMB);
      /* his face: the same textured quad the walking model wears, drawn with the depth test still
         off, because the glass in front of him owns the depth buffer at those pixels */
      if(typeof DRVF!=='undefined'&&DRVF.n>0){
        gl.useProgram(progPart);
        gl.uniformMatrix4fv(UP.uVP,false,vp);
        gl.uniform3f(UP.uCam,cam.ex,cam.ey,cam.ez);
        gl.uniform2f(UP.uFog,wxNear(FOG_NEAR),wxFar(FOG_FAR));
        gl.uniform3f(UP.uFogColor,FOG_COL[0],FOG_COL[1],FOG_COL[2]);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,FACETEX);gl.uniform1i(UP.uTex,0);
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);gl.disable(gl.CULL_FACE);
        gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);
        gl.bufferData(gl.ARRAY_BUFFER,DRVF.a.subarray(0,DRVF.n),gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(AP.aPos);gl.vertexAttribPointer(AP.aPos,3,gl.FLOAT,false,36,0);
        gl.enableVertexAttribArray(AP.aUV);gl.vertexAttribPointer(AP.aUV,2,gl.FLOAT,false,36,12);
        gl.enableVertexAttribArray(AP.aCol);gl.vertexAttribPointer(AP.aCol,3,gl.FLOAT,false,36,20);
        gl.enableVertexAttribArray(AP.aA);gl.vertexAttribPointer(AP.aA,1,gl.FLOAT,false,36,32);
        gl.drawArrays(gl.TRIANGLES,0,DRVF.n/9);
        gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
        gl.disableVertexAttribArray(AP.aUV);gl.disableVertexAttribArray(AP.aA);
        gl.useProgram(prog);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
        bindMain();
        DRVF.reset();
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.DEPTH_TEST);
      DRVB.reset();
    }
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
    bindMain();
  }
  /* the face: one textured quad on the front of the head, same program as the particles */
  if(FACEN>0){
    gl.useProgram(progPart);
    gl.uniformMatrix4fv(UP.uVP,false,vp);
    gl.uniform3f(UP.uCam,cam.ex,cam.ey,cam.ez);
    gl.uniform2f(UP.uFog,wxNear(FOG_NEAR),wxFar(FOG_FAR));
    gl.uniform3f(UP.uFogColor,FOG_COL[0],FOG_COL[1],FOG_COL[2]);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,FACETEX);gl.uniform1i(UP.uTex,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);
    gl.bufferData(gl.ARRAY_BUFFER,FACEB,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(AP.aPos);gl.vertexAttribPointer(AP.aPos,3,gl.FLOAT,false,36,0);
    gl.enableVertexAttribArray(AP.aUV);gl.vertexAttribPointer(AP.aUV,2,gl.FLOAT,false,36,12);
    gl.enableVertexAttribArray(AP.aCol);gl.vertexAttribPointer(AP.aCol,3,gl.FLOAT,false,36,20);
    gl.enableVertexAttribArray(AP.aA);gl.vertexAttribPointer(AP.aA,1,gl.FLOAT,false,36,32);
    gl.drawArrays(gl.TRIANGLES,0,FACEN);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
    gl.disableVertexAttribArray(AP.aUV);gl.disableVertexAttribArray(AP.aA);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
    bindMain();
    FACEN=0;
  }
  if(LOGN>0){
    gl.useProgram(progPart);
    gl.uniformMatrix4fv(UP.uVP,false,vp);
    gl.uniform3f(UP.uCam,cam.ex,cam.ey,cam.ez);
    gl.uniform2f(UP.uFog,wxNear(FOG_NEAR),wxFar(FOG_FAR));
    gl.uniform3f(UP.uFogColor,FOG_COL[0],FOG_COL[1],FOG_COL[2]);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,LOGOTEX);gl.uniform1i(UP.uTex,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);
    gl.bufferData(gl.ARRAY_BUFFER,LOGB,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(AP.aPos);gl.vertexAttribPointer(AP.aPos,3,gl.FLOAT,false,36,0);
    gl.enableVertexAttribArray(AP.aUV);gl.vertexAttribPointer(AP.aUV,2,gl.FLOAT,false,36,12);
    gl.enableVertexAttribArray(AP.aCol);gl.vertexAttribPointer(AP.aCol,3,gl.FLOAT,false,36,20);
    gl.enableVertexAttribArray(AP.aA);gl.vertexAttribPointer(AP.aA,1,gl.FLOAT,false,36,32);
    gl.drawArrays(gl.TRIANGLES,0,LOGN);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
    gl.disableVertexAttribArray(AP.aUV);gl.disableVertexAttribArray(AP.aA);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX);gl.uniform1i(U.uTex,0);
    bindMain();
    LOGN=0;
  }
  /* shadows */
  if(SHAD.n>0){
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(U.uAlpha,0.22);gl.uniform1f(U.uFogMul,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,shadBuf);
    gl.bufferData(gl.ARRAY_BUFFER,SHAD.a.subarray(0,SHAD.n),gl.DYNAMIC_DRAW);
    bindMain();
    gl.drawArrays(gl.TRIANGLES,0,SHAD.n/STRIDE);
    gl.depthMask(true);gl.disable(gl.BLEND);
    gl.uniform1f(U.uAlpha,1);gl.uniform1f(U.uFogMul,1);
  }
  SHAD.reset();
  if(reflCopy){
    /* once the texture exists it keeps its last frame, so a tier that skips the copy on alternate
       frames still shows a reflection, a frame old - and a reflection that is a frame old is
       invisible while driving. */
    gl.bindTexture(gl.TEXTURE_2D,reflTexture());
    gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB,0,0,cvs.width,cvs.height,0);
    gl.bindTexture(gl.TEXTURE_2D,TEX);
    REFL_READY=1;
  }
}
/* ---- static geometry near the shot ------------------------------------------------------------
   moving lamps, then traffic lights, then whatever the next frame showed is a fix per class, and a
   class nobody thought of always survives. this is the one rule: at scene entry every static box
   whose footprint falls within R metres of the shot collapses out of the vertex buffer, and qpEnd
   puts it back. buildings are left to the camera clearance test, ground plates are left alone so
   the pavement does not open a hole. */
var QP_HID=[], QP_SWEEP={n:0,list:[]};
/* The sweep used to move boxes to -900 inside the static vertex array and patch them back
   with bufferSubData, which made that buffer mutable at fixed offsets and ruled out ever
   streaming it. It now hides the same triangles through the index instead, so the vertex
   buffer is written once at build and never again. */
function uploadChangedBoxes(){
  /* kept for callers that still patch a range; the sweep no longer uses it */
  if(!QP_HID.length)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);
  for(var i=0;i<QP_HID.length;i++){
    var h=QP_HID[i];
    gl.bufferSubData(gl.ARRAY_BUFFER,h.s0*4,restore?h.a:h.hidden);
  }
  SHADOW.cx=1e9;
}
function qpStaticRestore(){
  if(!QP_HID.length)return;
  if(cityTiles&&cityTiles.clearHidden)cityTiles.clearHidden();
  QP_HID.length=0;
}
function qpStaticSweep(cx,cz,R,cx2,cz2){
  qpStaticRestore();
  QP_SWEEP={n:0,list:[]};
  if(typeof BOXES==='undefined'||!BOXES.length)return 0;
  var S=STRIDE,n=0;
  for(var i=0;i<BOXES.length;i++){
    var b=BOXES[i];
    /* a box built from a NaN coordinate is not geometry anywhere: without this guard every one of
       them matched the distance test and 1512 boxes left the city in a single scene. */
    if(!isFinite(b.x)||!isFinite(b.z)||!isFinite(b.sx)||!isFinite(b.sz))continue;
    if(!b.fol){
      if(b.sy<0.55&&b.y<0.9)continue;               /* ground plates and kerbs stay */
      if(b.sx>9||b.sz>9)continue;                   /* building bodies are the clearance test's job */
    }
    var dx=Math.max(Math.abs(cx-b.x)-b.sx*0.5,0), dz=Math.max(Math.abs(cz-b.z)-b.sz*0.5,0);
    var d2=dx*dx+dz*dz;
    /* the lens stands away from the subject, so the shot is a segment, not a point: a wall or a
       kerb beside the camera fills a third of the frame without ever being near him */
    if(cx2!==undefined){
      var ex2=Math.max(Math.abs(cx2-b.x)-b.sx*0.5,0), ez2=Math.max(Math.abs(cz2-b.z)-b.sz*0.5,0);
      var e2=ex2*ex2+ez2*ez2; if(e2<d2)d2=e2;
      /* and the midpoint, so a long lens-to-face line is covered all the way along */
      var mx=(cx+cx2)*0.5, mz=(cz+cz2)*0.5;
      var gx=Math.max(Math.abs(mx-b.x)-b.sx*0.5,0), gz=Math.max(Math.abs(mz-b.z)-b.sz*0.5,0);
      var g2=gx*gx+gz*gz; if(g2<d2)d2=g2;
    }
    if(d2>R*R)continue;
    QP_HID.push([b.s0/STRIDE,b.s1/STRIDE]);   /* vertex indices, not float offsets */
    if(QP_SWEEP.list.length<24){
      /* the city no longer keeps a flat vertex array on the CPU: ask the geometry for the box */
      var col=[0,0,0];
      try{var cv=STATIC.original(b.s0,b.s1);col=[+cv[6].toFixed(2),+cv[7].toFixed(2),+cv[8].toFixed(2)];}catch(e){}
      QP_SWEEP.list.push({x:+b.x.toFixed(1),y:+b.y.toFixed(1),z:+b.z.toFixed(1),
        sx:+b.sx.toFixed(1),sy:+b.sy.toFixed(1),sz:+b.sz.toFixed(1),col:col});
    }
    n++;
  }
  QP_SWEEP.n=n;
  if(n&&cityTiles&&cityTiles.hide)cityTiles.hide(QP_HID);
  return n;
}
window.qpStaticSweep=qpStaticSweep;
window.qpStaticRestore=qpStaticRestore;
window.qpSweepInfo=function(){return QP_SWEEP;};
function drawFurniture(){
  if(typeof FURN==='undefined'||window.QP_FURN_OFF)return;
  /* during the ride the lens stands on the pavement, and a lamp post it lands inside splits the
     frame in half with a grey slab. the cutscenes get this from the static sweep; the ride does
     not run the sweep, so the furniture near the lens is dropped here. */
  var nearLens=(typeof STORY!=='undefined'&&STORY&&STORY.on);
  for(var i=0;i<FURN.length;i++){
    var f=FURN[i];
    if(nearLens){var fdx=f.x-cam.ex,fdz=f.z-cam.ez;if(fdx*fdx+fdz*fdz<6.25)continue;}
    if(f.tl){
      DYN.box(f.x,0.16+1.45,f.z,0.22,2.90,0.22,0.30,0.32,0.34,0.35);
      DYN.box(f.x,0.16+3.30,f.z,0.74,1.74,0.74,0.15,0.16,0.18,0.20);
      DYN.box(f.x,0.16+4.20,f.z,0.80,0.12,0.80,0.22,0.23,0.25,0.20);
      continue;
    }
    DYN.box(f.x,0.16+2.9,f.z,0.22,5.8,0.22,0.28,0.30,0.34,0.15);
    DYN.box(f.x,0.16+5.90,f.z,0.58,0.26,0.58,1.42,1.28,0.92,0.25);
    DYN.box(f.x,0.16+5.72,f.z,0.92,0.10,0.92,1.20,1.08,0.78,0.20);
    DYN.box(f.x,0.16+5.8,f.z,0.9,0.22,0.9,0.34,0.36,0.40,0.2);
    DYN.box(f.x,0.16+5.66,f.z,0.7,0.1,0.7,1.0,0.95,0.78,0.1);
  }
}
/* P1's cab: a handful of boxes around the lens, so the frame reads as being at a truck's window.
   it is drawn only while P1 is the scene, and it is not a vehicle interior - it never has to hold
   up if anybody turns round. */
function drawP1Cab(){
  if(typeof QP==='undefined'||!QP.on||QP.id!=='P1'||!QP.home)return;
  if(window.QP_CAB_OFF)return;
  var x=QP.home.x-.75, z=QP.home.z;
  var dk=[0.15,0.16,0.19], dk2=[0.10,0.10,0.12], se=[0.24,0.20,0.18];
  DYN.box(x,0.55,z+0.20, 2.20,0.30,4.00, 0, dk[0],dk[1],dk[2],0.15);      /* floor */
  DYN.box(x,1.02,z+0.95, 2.20,0.16,0.30, 0, dk2[0],dk2[1],dk2[2],0.25);   /* dashboard: a band */
  DYN.box(x,3.10,z+0.20, 2.40,0.14,4.20, 0, dk[0],dk[1],dk[2],0.15);      /* roof */
  DYN.box(x,2.86,z+1.30, 2.40,0.20,0.12, 0, dk[0],dk[1],dk[2],0.15);      /* header over the screen */
  /* one pillar each side, right at the edge of frame and nowhere else */
  /* at 1.05 from the stage point the near pillar sat a metre and a bit from the lens and came out
     as a full-height grey bar two thirds across the frame, splitting the city from her. the frame
     is 86 degrees wide, so at this distance the edge is 1.85 out: that is where they go. */
  DYN.box(x-1.18,2.10,z-0.40, 0.12,2.00,0.12, 0, dk[0],dk[1],dk[2],0.15);
  DYN.box(x+1.18,2.10,z-0.40, 0.12,2.00,0.12, 0, dk[0],dk[1],dk[2],0.15);
  DYN.box(x-1.10,1.05,z+0.20, 0.10,0.20,3.00, 0, dk[0],dk[1],dk[2],0.15); /* sills */
  DYN.box(x+1.10,1.05,z+0.20, 0.10,0.20,3.00, 0, dk[0],dk[1],dk[2],0.15);
  DYN.box(x,2.68,z+.68,.46,.16,.065,0,.13,.16,.21,.70);
  DYN.box(x,2.85,z+.68,.052,.29,.050,0,.14,.16,.17,.12);
  DYN.box(x,1.08,z+.87,.45,.16,.11,0,.12,.38,.43,.6);
  for(var seat=-1;seat<=1;seat+=2){
    DYN.box(x+seat*.75,1.05,z-.29,.64,.92,.16,0,.18,.14,.13,.12);
    DYN.box(x+seat*.75,1.54,z-.29,.40,.28,.17,0,.23,.19,.16,.12);
  }
  DYN.box(x-0.75,0.70,z-0.30, 0.62,0.40,0.60, 0, se[0],se[1],se[2],0.20);
  DYN.box(x+0.75,0.70,z-0.30, 0.62,0.40,0.60, 0, se[0],se[1],se[2],0.20);
}
function drawMarkers(){
  drawFurniture();
  drawP1Cab();
  var tt=performance.now()*0.001;
  var pulse=0.5+0.5*Math.sin(tt*3);
  for(var i=0;i<jobs.length;i++){
    var j=jobs[i], y=groundY(j.x,j.z);
    DYN.box(j.x,y+1.6+pulse*0.35,j.z,0.9,0.9,0.9,tt*1.6,0.35,0.62,1.0,0.35);
    DYN.box(j.x,y+0.2,j.z,1.6,0.4,1.6,0,0.25,0.45,0.9,0.2);
  }
  for(var s=0;s<shops.length;s++){
    var sh=shops[s], y2=groundY(sh.x,sh.z);
    DYN.box(sh.sx,y2+3.4,sh.sz,0.5,0.5,0.5,0,1.0,0.72,0.2,0.5);
  }
  for(var ap2=0;ap2<apartments.length;ap2++){
    var aa2=apartments[ap2], ya=groundY(aa2.x,aa2.z);
    DYN.box(aa2.sx,ya+3.6,aa2.sz,0.6,0.6,0.6,tt*0.8,0.45,0.85,1.0,0.5);
  }
  if(typeof misMarker==='function')misMarker();
  if(G.job){
    var g=G.job, yy=groundY(g.x,g.z);
    var c=G.job.key==='taxi'?[1.0,0.85,0.2]:[0.35,1.0,0.55];
    DYN.box(g.x,yy+2.2+pulse*0.6,g.z,1.3,1.3,1.3,tt*2,c[0],c[1],c[2],0.4);
    DYN.box(g.x,yy+0.15,g.z,2.4,0.3,2.4,0,c[0]*0.7,c[1]*0.7,c[2]*0.7,0.2);
  }
}

