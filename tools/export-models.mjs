// Export the exact geometry used by the game, without WebGL or external libraries.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const source=['mesh','models','fleet'].map(n=>readFileSync('game/'+n+'.js','utf8')).join('\n');
const models=runInNewContext(source+`
  [coupe,taxi,palm,lighthouse,sailboat,barq,balloon,arch,mawg,pylon,yacht,ferris,...Object.values(BelalFleet.builds)].map(build=>{
    const m=new Mesh();
    build(m);
    return [build.name,m.vertices];
  })
`);
const dir='assets/models/corniche';
mkdirSync(dir,{recursive:true});
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const metadata=[];
for(const [name,v] of models) {
  const index=new Map(), indices=[], vertices=[];
  const low=[Infinity,Infinity,Infinity], high=low.map(x=>-x);
  for(let i=0;i<v.length;i+=12){
    const data=v.slice(i,i+9);
    if(data.some(n=>!Number.isFinite(n)))throw new Error('Invalid '+name);
    const key=data.join(',');
    if(!index.has(key)){
      index.set(key,index.size);
      for(let j=0;j<3;j++){
        const x=Math.fround(data[j]);
        low[j]=Math.min(low[j],x); high[j]=Math.max(high[j],x);
      }
      vertices.push(...data.slice(0,6),...data.slice(6).map(n=>linear(n/255)));
    }
    indices.push(index.get(key));
  }
  if(index.size>65535||indices.length%3)throw new Error('Bad index count');
  const vb=Buffer.from(new Float32Array(vertices).buffer);
  const ib=Buffer.from(new Uint16Array(indices).buffer);
  const bin=Buffer.concat([vb,ib,Buffer.alloc((4-ib.length%4)%4)]);
  const gltf={
    asset:{version:'2.0',generator:'Belal Toolkit · Corniche'},
    scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],
    meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],
    materials:[{doubleSided:['palm','sailboat'].includes(name),pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.7}}],
    accessors:[...[0,1,2].map(i=>({bufferView:0,byteOffset:i*12,componentType:5126,count:index.size,
      type:'VEC3',...(i===0?{min:low,max:high}:{})})),
      {bufferView:1,componentType:5123,count:indices.length,type:'SCALAR'}],
    bufferViews:[{buffer:0,byteLength:vb.length,byteStride:36,target:34962},
      {buffer:0,byteOffset:vb.length,byteLength:ib.length,target:34963}],
    buffers:[{byteLength:bin.length}]
  };
  const json=Buffer.from(JSON.stringify(gltf));
  const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const len=28+padded.length+bin.length;
  const words=(...a)=>Buffer.from(new Uint32Array(a).buffer);
  const out=Buffer.concat([words(0x46546c67,2,len,padded.length,0x4e4f534a),padded,words(bin.length,0x004e4942),bin]);
  writeFileSync(dir+'/'+name+'.glb',out);
  metadata.push({name,tris:indices.length/3,bytes:out.length,size_xyz_m:high.map((x,i)=>+(x-low[i]).toFixed(3)).join('x')});
}
console.table(metadata);
writeFileSync(dir+'/models.json',JSON.stringify(metadata,null,2)+'\n');
