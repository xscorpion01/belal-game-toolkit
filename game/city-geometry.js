/* Keep the construction parameters on the CPU. Replay them through the
   existing vertex writers in bounded batches, in the original float order.
   Both BOXES offsets and the GPU indices refer to this same logical buffer. */
const BelalCityGeometry=(()=>{
  'use strict';
  const BOX=0,QUAD=1,SURFACE=2,MODEL=3;
  const perBlock=2048,fields=16; // float offset, command, up to 14 arguments
  const uploadVertices=24576;
  class CityGeometry {
    constructor(Buf,stride,models){
      this.Buf=Buf;
      this.stride=stride;
      this.models=models;
      this.blocks=[];
      this.names=[];
      this.count=0;
      this.n=0;
      this.largest=36;
    }
    // Use doubles until Buf writes Float32 vertices. Rounding the input
    // coordinates here would change normals, seams and bucket boundaries.
    append(type,vertices,args){
      const k=this.count%perBlock;
      if(k===0)this.blocks.push(new Float64Array(perBlock*fields));
      const a=this.blocks[this.blocks.length-1],i=k*fields;
      a[i]=this.n;
      a[i+1]=type;
      for(let j=0;j<args.length;j++)a[i+2+j]=args[j]===undefined?0:args[j];
      this.count++;
      this.n+=vertices*this.stride;
    }
    box(){this.append(BOX,36,arguments);}
    quad(){this.append(QUAD,12,arguments);}
    surf(){this.append(SURFACE,12,arguments);}
    recordProp(name,vertices,x,y,z,yaw,scale){
      let id=this.names.indexOf(name);
      if(id<0)id=this.names.push(name)-1;
      this.largest=Math.max(this.largest,vertices);
      this.append(MODEL+id,vertices,[x,y,z,yaw,scale]);
    }
    offset(i){
      return i===this.count?this.n:this.blocks[Math.floor(i/perBlock)][i%perBlock*fields];
    }
    emit(i,b){
      const a=this.blocks[Math.floor(i/perBlock)],p=i%perBlock*fields+2;
      const type=a[p-1];
      if(type===BOX){
        b.box(a[p],a[p+1],a[p+2],a[p+3],a[p+4],a[p+5],a[p+6],
          a[p+7],a[p+8],a[p+9],a[p+10],a[p+11],a[p+12]);
      }else if(type===QUAD){
        b.quad(a[p],a[p+1],a[p+2],a[p+3],a[p+4],a[p+5],a[p+6],
          a[p+7],a[p+8],a[p+9],a[p+10],a[p+11],a[p+12],a[p+13]);
      }else if(type===SURFACE){
        b.surf(a[p],a[p+1],a[p+2],a[p+3],a[p+4],a[p+5],
          a[p+6],a[p+7],a[p+8],a[p+9],a[p+10],a[p+11]);
      }else{
        this.models.place(b,this.names[type-MODEL],a[p],a[p+1],a[p+2],a[p+3],a[p+4]);
      }
    }
    // A story camera temporarily hides individual boxes. Rebuild just the
    // requested command, without replaying the preceding part of the city.
    original(from,to){
      let l=0,r=this.count;
      while(l<r){
        const m=(l+r)>>>1;
        if(this.offset(m)<from)l=m+1;else r=m;
      }
      if(l===this.count||this.offset(l)!==from||this.offset(l+1)!==to)throw Error('Invalid prop range');
      const b=new this.Buf(Math.max(36*this.stride,to-from));
      this.emit(l,b);
      if(b.n!==to-from)throw Error('Invalid prop size');
      return b.a.subarray(0,b.n);
    }
    get bytes(){return this.blocks.length*perBlock*fields*8;}
    get batchSize(){return this.count?(uploadVertices+this.largest)*this.stride:0;}
    // The same scratch buffer is reused on each yield. Callers must consume
    // a batch before requesting the next one. Never split a primitive.
    *batches(hidden){
      if(!this.count)return;
      const b=new this.Buf(this.batchSize);
      let first=0;
      for(let i=0;i<this.count;i++){
        this.emit(i,b);
        if(b.n<uploadVertices*this.stride&&i+1<this.count)continue;
        const end=first+b.n;
        if(end!==this.offset(i+1))throw Error('City vertex count changed during upload');
        if(hidden)for(const h of hidden){
          if(h.s0>=first&&h.s0<end)b.a.set(h.hidden,h.s0-first);
        }
        yield {first,a:b.a,n:b.n};
        first=end;
        b.n=0;
      }
    }
  }
  return CityGeometry;
})();
if(typeof module!=='undefined')module.exports=BelalCityGeometry;
