/* Mobile runtime for the WebGL1 city. No change to the vertex order or to
   BOXES offsets, which the story uses to hide and restore individual props. */
(function(root) {
  'use strict';

  const settingsKey = 'belalCity.mobile.v1';
  const modes = [
    {name:['توفير البطارية','Battery saver'], fps:30, dpr:1.20, pixels:620000, near:105, far:230, shadows:false},
    {name:['متوازن','Balanced'], fps:60, dpr:1.5, pixels:1050000, near:155, far:340, shadows:true},
    {name:['جودة عالية','High quality'], fps:60, dpr:1.75, pixels:2000000, near:210, far:490, shadows:true}
  ];
  let quality=1, arrows=false;
  try {
    const s=JSON.parse(localStorage.getItem(settingsKey));
    if(s && Number.isInteger(s.quality) && modes[s.quality]) quality=s.quality;
    arrows=!!(s && s.arrows);
  } catch(e) {}

  function remember() {
    try {localStorage.setItem(settingsKey,JSON.stringify({quality,arrows}));} catch(e) {}
  }

  // WebView 74 on the x86 Android 10 emulator clamped a wide sum to
  // INT_MAX when converting it back to an integer. Keep both halves in
  // signed range, then combine the low 32 bits with shifts.
  function add32(a,b) {
    const low=(a & 65535)+(b & 65535);
    const high=(a >> 16)+(b >> 16)+(low >> 16);
    return (high << 16) | (low & 65535);
  }

  function unitFloat(value) {
    return (value >>> 16)/65536 + (value & 65535)/4294967296;
  }

  // Main roads are multiples of three. A bad random source must never
  // hang a launch. Distribute the fallback lanes over the whole map.
  function sideStreet(count,carIndex,random) {
    for(let tries=0;tries<16;tries++){
      const lane=Math.floor(random()*count);
      if(lane>0 && lane<count && lane%3!==0)return lane;
    }
    return 1+3*(carIndex%Math.ceil((count-1)/3));
  }

  // Keep the original objects. Opening an apartment door flips .dis in place.
  function collisionGrid(boxes) {
    const cells=new Map(), side=10;
    let indexed=0;
    function visit(x0,z0,x1,z1,add,x,z,r) {
      for(let i=Math.floor(x0/side);i<=Math.floor(x1/side);i++) {
        for(let j=Math.floor(z0/side);j<=Math.floor(z1/side);j++) {
          const key=i*65536+j;
          let list=cells.get(key);
          if(add) {
            if(!list) cells.set(key,list=[]);
            list.push(add);
          } else if(list) {
            for(let k=0;k<list.length;k++) {
              const c=list[k];
              if(!c.dis && x>c.x0-r && x<c.x1+r && z>c.z0-r && z<c.z1+r) return true;
            }
          }
        }
      }
      return false;
    }
    return function blocked(x,z,r) {
      while(indexed<boxes.length) {
        const b=boxes[indexed++];
        if(Number.isFinite(b.x0+b.z0+b.x1+b.z1)) visit(b.x0,b.z0,b.x1,b.z1,b);
      }
      return Number.isFinite(x+z+r) && visit(x-r,z-r,x+r,z+r,null,x,z,r);
    };
  }

  // Test the most positive corner of each cell against all six clip planes.
  function visible(b,m) {
    for(let row=0;row<3;row++){
      for(let sign=-1;sign<=1;sign+=2){
        const x=m[3]+sign*m[row], y=m[7]+sign*m[4+row], z=m[11]+sign*m[8+row];
        if(x*(x>0?b.x1:b.x0)+y*(y>0?b.y1:b.y0)+z*(z>0?b.z1:b.z0)
            +m[15]+sign*m[12+row]<-0.01) return false;
      }
    }
    return true;
  }

  function* cityIndexSteps(gl,buf,stride,vertexBuffer) {
    const count=buf.n/stride;
    const stats={total:count,submitted:0,calls:0,shadow:0,tiles:0};
    const element=gl.getExtension('OES_element_index_uint') && gl.createBuffer();
    const stream=typeof buf.batches==='function';
    if(stream){
      gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER,buf.n*4,gl.DYNAMIC_DRAW);
    }

    // Two linear passes, one temporary integer per triangle. Large ground
    // plates, highways and landmarks have their own long-distance group.
    const bins=new Map(), tiles=[], ids=element?new Uint32Array(count/3):null;
    const step=stride*3;
    const pages=stream?buf.batches():[{a:buf.a,n:buf.n,first:0}];
    for(const page of pages){
      const a=page.a;
      if(stream){
        // A loading frame may bind another buffer between batches.
        gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER,page.first*4,a.subarray(0,page.n));
      }
      if(element)for(let p=0,t=page.first/step;p<page.n;p+=step,t++){
        if (!stream && t && (t & 16383)===0) yield .8*t/ids.length;
        const q=p+stride,r=q+stride;
        const x0=Math.min(a[p],a[q],a[r]), x1=Math.max(a[p],a[q],a[r]);
        const y0=Math.min(a[p+1],a[q+1],a[r+1]), y1=Math.max(a[p+1],a[q+1],a[r+1]);
        const z0=Math.min(a[p+2],a[q+2],a[r+2]), z1=Math.max(a[p+2],a[q+2],a[r+2]);
        if(!Number.isFinite(x0+x1+y0+y1+z0+z1)) {ids[t]=0xffffffff;continue;}
        const size=Math.max(x1-x0,y1-y0,z1-z0);
        const level=size>45?2:size>7?1:0;
        const width=level===0?48:level===1?96:256;
        const key=(Math.floor((x0+x1)/(2*width))*65536+Math.floor((z0+z1)/(2*width)))*3+level;
        let b=bins.get(key);
        if(!b) {
          b={id:tiles.length,x0,x1,y0,y1,z0,z1,level,n:0};
          bins.set(key,b);tiles.push(b);
        }
        ids[t]=b.id;
        b.x0=Math.min(b.x0,x0); b.x1=Math.max(b.x1,x1);
        b.y0=Math.min(b.y0,y0); b.y1=Math.max(b.y1,y1);
        b.z0=Math.min(b.z0,z0); b.z1=Math.max(b.z1,z1);
        b.n+=3;
      }
      if(stream)yield .8*((page.first+page.n)/buf.n);
    }
    if(!element) {
      return {stats,draw(matrix,x,z,shadow) {
        gl.drawArrays(gl.TRIANGLES,0,count);
        if(shadow) stats.shadow=count;
        else {stats.calls=1;stats.submitted=count;}
      }};
    }

    const indices=new Uint32Array(count);
    /* Triangles can be hidden without touching the vertex buffer: the index is rebuilt
       without them. A cutscene used to write its boxes to -900 inside the static array
       and patch them back with bufferSubData, which made the vertex buffer mutable and
       ruled out ever streaming it. This keeps the vertices immutable. */
    const hidden=new Uint8Array(ids.length);
    function rebuild(){
      let offset=0;
      for(const b of tiles){b.first=b.next=offset;offset+=b.n;}
      for(let t=0;t<ids.length;t++){
        if(hidden[t]) continue;
        const b=tiles[ids[t]];
        if(!b) continue;
        indices[b.next++]=t*3;
        indices[b.next++]=t*3+1;
        indices[b.next++]=t*3+2;
      }
      /* b.n is the number of live indices now, and b.first already points at the range */
      for(const b of tiles) b.n=b.next-b.first;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    }
    stats.tiles=tiles.length;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    rebuild();

    function draw(matrix,x,z,shadow,desert) {
      const mode=modes[quality];
      let vertices=0,calls=0;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
      for(let i=0;i<tiles.length;i++){
        const b=tiles[i];
        const dx=Math.max(0,b.x0-x,x-b.x1), dz=Math.max(0,b.z0-z,z-b.z1);
        const range=shadow?180:b.level===2?1500:b.level===1?(desert?650:mode.far):mode.near;
        if(dx*dx+dz*dz>range*range || !visible(b,matrix)) continue;
        gl.drawElements(gl.TRIANGLES,b.n,gl.UNSIGNED_INT,b.first*4);
        vertices+=b.n;
        calls++;
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
      if(shadow) stats.shadow=vertices;
      else {stats.submitted=vertices;stats.calls=calls;}
    }
    /* ranges: [[vertexStart, vertexEnd), ...] - every triangle starting inside one is hidden */
    function hide(ranges){
      let n=0;
      for(const [s0,s1] of ranges){
        /* a box owns a whole number of triangles: vertex range [s0,s1) is triangles
           s0/3 .. s1/3, and nothing past the end of the range belongs to it */
        const t0=Math.round(s0/3), t1=Math.min(ids.length,Math.round(s1/3));
        for(let t=t0;t<t1;t++){
          if(!hidden[t]){hidden[t]=1;n++;}
        }
      }
      if(n) rebuild();
      return n;
    }
    function clearHidden(){
      let n=0;
      for(let t=0;t<hidden.length;t++) if(hidden[t]){hidden[t]=0;n++;}
      if(n) rebuild();
      return n;
    }
    return {stats,draw,hide,clearHidden,get hiddenCount(){let n=0;for(let t=0;t<hidden.length;t++)n+=hidden[t];return n;}};
  }

  // Callers building a small map off screen can still use the synchronous API.
  function cityIndex(gl,buf,stride,vertexBuffer) {
    const steps=cityIndexSteps(gl,buf,stride,vertexBuffer);
    let item;
    do {item=steps.next();} while(!item.done);
    return item.value;
  }

  root.BelalMobile={
    collisionGrid,cityIndex,cityIndexSteps,visible,add32,unitFloat,sideStreet,
    get mode(){return modes[quality];},
    get arrows(){return arrows;},
    cycle(){quality=(quality+1)%modes.length;remember();},
    toggleSteer(){arrows=!arrows;remember();}
  };
})(typeof window==='undefined'?module.exports:window);
