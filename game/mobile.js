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
  let quality=1, arrows=false, stored=false;
  try {
    const s=JSON.parse(localStorage.getItem(settingsKey));
    if(s && Number.isInteger(s.quality) && modes[s.quality]){quality=s.quality;stored=true;}
    arrows=!!(s && s.arrows);
  } catch(e) {}

  // Which tier a phone can carry, from the renderer string. This is the idea behind
  // pmndrs/detect-gpu (MIT) cut down to a table: three buckets, no model file, no dependency.
  // Unknown renderers get the middle tier, which is the one that already runs everywhere.
  const RENDERER_RULES=[
    [/swiftshader|llvmpipe|software|basic render|angle \(/i, 0],
    [/mali-[4t]|mali-400|adreno.{0,6}[23]\d\d|powervr sgx|intel.{0,12}hd graphics [23]|tegra/i, 0],
    [/mali-g[1-6]|adreno.{0,6}[4-6]\d\d|powervr rogue|apple a[89]|apple gpu/i, 1],
    [/mali-g[7-9]|adreno.{0,6}[7-8]\d\d|apple a1[0-9]|apple m[1-9]|rtx|geforce|radeon|arc a/i, 2]
  ];
  function qualityFor(renderer){
    const r=String(renderer||'');
    for(const [re,q] of RENDERER_RULES) if(re.test(r)) return q;
    return 1;
  }
  // Only when the player has never chosen: a saved setting always wins.
  function autoQuality(gl){
    if(stored||!gl) return quality;
    let name='';
    try {
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    } catch(e) {}
    quality=qualityFor(name);
    return quality;
  }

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
    function rebuild(full){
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
      let live=0;
      for(const b of tiles){b.n=b.next-b.first;live+=b.n;}
      stats.live=live;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
      if(full) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      else gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    }
    stats.tiles=tiles.length;
    rebuild(true);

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
  /* ---------- resident ring ----------
     The whole map goes up in one GPU buffer: 62 MB of vertices, 94 MB on a bigger map, and that
     is the number that decides whether the game runs on a phone. The ring keeps only the tiles
     around the camera in GPU memory: a tile is copied into a slot when it comes into range and
     the slot is reused once it leaves. Vertices are copied byte for byte, so a prop a scene
     hides is still hidden the same way, by dropping its triangles from the index.

     The city keeps construction commands rather than a flat vertex array, so a tile is refilled
     by asking the geometry to replay the one command a triangle came from. Nothing here writes
     to the geometry: original() already returns a copy, and the ring is the only buffer that
     changes after load. */
  function* cityRingSteps(gl,buf,stride,opts) {
    opts=opts||{};
    if(typeof buf.batches!=='function'||typeof buf.original!=='function') return null;
    const count=buf.n/stride, tris=count/3;
    const capacity=Math.max(3000,Math.floor(opts.verts||260000));
    const perFrame=Math.max(1,opts.perFrame||3);
    const stats={total:count,submitted:0,calls:0,shadow:0,tiles:0,live:0,ring:capacity,resident:0,
      uploads:0,evictions:0,skipped:0,hideWrites:0,ringBytes:capacity*stride*4};
    const element=gl.getExtension('OES_element_index_uint') && gl.createBuffer();
    if(!element) return null;                 /* WebGL1 without 32-bit indices: no ring */
    const vertexBuffer=gl.createBuffer();

    const bins=new Map(), tiles=[], ids=new Uint32Array(tris);
    const step=stride*3;
    let done=0;
    for(const page of buf.batches()){
      const a=page.a;
      for(let p=0;p<page.n;p+=step){
        const t=(page.first+p)/step;
        const q=p+stride,r=q+stride;
        const x0=Math.min(a[p],a[q],a[r]), x1=Math.max(a[p],a[q],a[r]);
        const y0=Math.min(a[p+1],a[q+1],a[r+1]), y1=Math.max(a[p+1],a[q+1],a[r+1]);
        const z0=Math.min(a[p+2],a[q+2],a[r+2]), z1=Math.max(a[p+2],a[q+2],a[r+2]);
        if(!Number.isFinite(x0+x1+y0+y1+z0+z1)){ids[t]=0xffffffff;continue;}
        const size=Math.max(x1-x0,y1-y0,z1-z0);
        const level=size>45?2:size>7?1:0;
        const width=level===0?48:level===1?96:256;
        const key=(Math.floor((x0+x1)/(2*width))*65536+Math.floor((z0+z1)/(2*width)))*3+level;
        let b=bins.get(key);
        if(!b){b={id:tiles.length,x0,x1,y0,y1,z0,z1,level,n:0,cnt:0,slot:-1,t0:0,first:0};bins.set(key,b);tiles.push(b);}
        ids[t]=b.id;
        b.x0=Math.min(b.x0,x0); b.x1=Math.max(b.x1,x1);
        b.y0=Math.min(b.y0,y0); b.y1=Math.max(b.y1,y1);
        b.z0=Math.min(b.z0,z0); b.z1=Math.max(b.z1,z1);
        b.n+=3; b.cnt++;
      }
      done+=page.n;
      yield .8*done/buf.n;
    }
    stats.tiles=tiles.length;

    /* Triangles of one tile sit together in the index buffer and their range never moves: a
       hidden triangle keeps its three slots and is written as a degenerate one, so hiding and
       restoring a scene rewrites indices only, never a vertex. */
    let off=0;
    for(const b of tiles){b.t0=off;b.first=off*3;off+=b.cnt;b.vn=b.cnt*3;}
    const order=new Uint32Array(tris), fill=new Uint32Array(tiles.length);
    for(let t=0;t<tris;t++){const b=tiles[ids[t]];if(!b)continue;order[b.t0+fill[b.id]++]=t;}

    const hidden=new Uint8Array(tris);
    const res=new Map();
    const free=[];
    let used=0, firstFrame=true;
    let idxTmp=new Uint32Array(0), vtTmp=new Float32Array(0);

    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(capacity*stride),gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(count),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);

    function cmdAt(off){                    /* the command that owns this float offset */
      let l=0,r=buf.count;
      while(l<r){const m=(l+r)>>>1;if(buf.offset(m+1)<=off)l=m+1;else r=m;}
      return l;
    }
    function writeIndices(b,slot){
      if(!b.n)return;
      if(idxTmp.length<b.n)idxTmp=new Uint32Array(b.n);
      const tmp=idxTmp;
      let k=0;
      for(let i=0;i<b.cnt;i++){
        const t=order[b.t0+i];
        if(hidden[t]){tmp[k++]=slot;tmp[k++]=slot;tmp[k++]=slot;}
        else {const v=slot+3*i;tmp[k++]=v;tmp[k++]=v+1;tmp[k++]=v+2;}
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,b.first*4,tmp.subarray(0,b.n));
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    }
    function writeVerts(b,slot){
      const need=b.vn*stride;
      if(vtTmp.length<need)vtTmp=new Float32Array(need);
      const tmp=vtTmp;
      let i=0;
      while(i<b.cnt){
        const t=order[b.t0+i], off=t*step;
        const c=cmdAt(off), from=buf.offset(c), to=buf.offset(c+1);
        const cv=buf.original(from,to);
        let j=i;
        while(j<b.cnt){
          const off2=order[b.t0+j]*step;
          if(off2<from||off2+step>to)break;
          const src=off2-from, dst=j*step;
          for(let k=0;k<step;k++)tmp[dst+k]=cv[src+k];
          j++;
        }
        if(j===i){for(let k=0;k<step;k++)tmp[i*step+k]=0;j=i+1;}
        i=j;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,slot*stride*4,tmp.subarray(0,need));
      gl.bindBuffer(gl.ARRAY_BUFFER,null);
    }
    /* freed blocks are kept in slot order and merged with their neighbour: without this, a long
       drive leaves a heap of small holes that cannot hold one big tile, and a tile that cannot be
       placed is a district that never comes back */
    function freePush(slot,size){
      free.push({slot,size});
      free.sort((a,b)=>a.slot-b.slot);
      for(let i=free.length-1;i>0;i--){
        if(free[i-1].slot+free[i-1].size===free[i].slot){
          free[i-1].size+=free[i].size;free.splice(i,1);
        }
      }
    }
    function take(n){
      for(let i=0;i<free.length;i++){
        const f=free[i];
        if(f.size<n)continue;
        const slot=f.slot;
        if(f.size===n)free.splice(i,1);
        else {f.slot+=n;f.size-=n;}
        return slot;
      }
      if(used+n<=capacity){const slot=used;used+=n;return slot;}
      return -1;
    }
    function evictFar(except){
      let worst=-1, wd=-1;
      for(const [id,r] of res){ if(except.has(id))continue; const b=tiles[id]; const d=b._d||0; if(d>wd){wd=d;worst=id;} }
      if(worst<0)return false;
      const r=res.get(worst); res.delete(worst);
      freePush(r.slot,r.size);
      stats.evictions++;
      return true;
    }
    function upload(b,except){
      let slot=take(b.vn), guard=0;
      while(slot<0&&guard++<64&&evictFar(except))slot=take(b.vn);
      if(slot<0){stats.skipped++;return false;}
      writeVerts(b,slot);
      b.slot=slot;
      writeIndices(b,slot);
      res.set(b.id,{slot,size:b.vn});
      stats.uploads++;
      stats.resident=res.size;
      let live=0;
      for(const r2 of res.values())live+=r2.size;
      stats.live=live;
      return true;
    }
    function draw(matrix,x,z,shadow,desert) {
      const mode=modes[quality];
      const vis=[], want=[], except=new Set();
      for(let i=0;i<tiles.length;i++){
        const b=tiles[i];
        const dx=Math.max(0,b.x0-x,x-b.x1), dz=Math.max(0,b.z0-z,z-b.z1);
        const range=shadow?180:b.level===2?1500:b.level===1?(desert?650:mode.far):mode.near;
        if(dx*dx+dz*dz>range*range || !visible(b,matrix)) continue;
        b._d=dx*dx+dz*dz;
        except.add(b.id);
        vis.push(b);
        if(!res.has(b.id))want.push(b);
      }
      if(want.length){
        want.sort((p,q)=>p._d-q._d);
        /* three tiles a frame is fine while standing still, and hopeless the moment the view
           changes in one step: a jump, a camera cut, or a frame that took so long he covered a
           block. the tiles that miss their turn are simply not drawn, so buildings and the street
           under them vanish together until the queue catches up. catch up instead, but stay inside
           a time budget so a slow phone does not pay for it. */
        const budget=firstFrame?64:(want.length>perFrame?Math.min(48,want.length):perFrame);
        const t0=(typeof performance!=='undefined')?performance.now():0;
        let n=0;
        for(const b of want){
          if(n>=budget)break;
          if(n>=perFrame&&t0&&performance.now()-t0>5)break;
          if(upload(b,except))n++;
        }
        if(firstFrame&&res.size)firstFrame=false;
      }
      let vertices=0,calls=0,missing=0,needVerts=0;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);
      for(let i=0;i<vis.length;i++){
        const b=vis[i];
        needVerts+=b.vn;
        if(!res.has(b.id)){missing++;continue;}
        gl.drawElements(gl.TRIANGLES,b.n,gl.UNSIGNED_INT,b.first*4);
        vertices+=b.n;
        calls++;
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
      if(shadow) stats.shadow=vertices;
      else {stats.submitted=vertices;stats.calls=calls;stats.want=vis.length;stats.missing=missing;stats.needVerts=needVerts;stats.capacity=capacity;}
    }
    function hide(ranges){
      let n=0;
      for(const [s0,s1] of ranges){
        const t0=Math.round(s0/3), t1=Math.min(tris,Math.round(s1/3));
        for(let t=t0;t<t1;t++) if(!hidden[t]){hidden[t]=1;n++;}
      }
      if(n){for(const [id,r] of res){writeIndices(tiles[id],r.slot);stats.hideWrites++;}}
      return n;
    }
    function clearHidden(){
      let n=0;
      for(let t=0;t<hidden.length;t++) if(hidden[t]){hidden[t]=0;n++;}
      if(n){for(const [id,r] of res){writeIndices(tiles[id],r.slot);stats.hideWrites++;}}
      return n;
    }
    return {stats,draw,hide,clearHidden,vertexBuffer,ring:true,
      get hiddenCount(){let n=0;for(let t=0;t<hidden.length;t++)n+=hidden[t];return n;},
      get residentCount(){return res.size;}};
  }

  function cityIndex(gl,buf,stride,vertexBuffer) {
    const steps=cityIndexSteps(gl,buf,stride,vertexBuffer);
    let item;
    do {item=steps.next();} while(!item.done);
    return item.value;
  }

  root.BelalMobile={
    collisionGrid,cityIndex,cityIndexSteps,cityRingSteps,visible,add32,unitFloat,sideStreet,qualityFor,autoQuality,
    get mode(){return modes[quality];},
    get arrows(){return arrows;},
    cycle(){quality=(quality+1)%modes.length;remember();},
    toggleSteer(){arrows=!arrows;remember();}
  };
})(typeof window==='undefined'?module.exports:window);
