/* Portable progress for the two Android packages and the web game.
   A code is a local copy, not an account or an authentication token. */
const BelalTransfer=(()=>{
  'use strict';
  const prefix='belalCity.',journal=prefix+'transfer.pending.v1';
  const slots=['v1','free.v1','paint','corniche.time','trial.v1.0','trial.v1.1','trial.v1.2','extras'];
  const limit=196608;
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const requireValue=ok=>{if(!ok)throw Error('Invalid game save');};

  // The code detects copy errors. Only the explicit progress keys above
  // are transferable. Device options and other apps' storage stay local.
  function checksum(text){
    let a=1,b=0;
    for(let i=0;i<text.length;i++){
      a=(a+text.charCodeAt(i))%65521;
      b=(b+a)%65521;
    }
    return (b*65536+a).toString(16).padStart(8,'0');
  }
  function safeTree(v,depth=0){
    requireValue(depth<13);
    if(v===null||typeof v==='boolean')return;
    if(typeof v==='number')return requireValue(Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER);
    if(typeof v==='string')return requireValue(v.length<=768&&!/[<>"\\\x00-\x1f]/.test(v));
    requireValue(typeof v==='object');
    const keys=Object.keys(v);
    requireValue(keys.length<=4096);
    for(const k of keys){
      requireValue(k.length<=96&&!(k in Object.prototype)&&k!=='prototype'&&!/[<>"'\\\x00-\x1f]/.test(k));
      safeTree(v[k],depth+1);
    }
  }
  function validate(data,trial){
    requireValue(obj(data)&&Object.keys(data).length);
    safeTree(data);
    for(const k of Object.keys(data)){
      requireValue(slots.includes(k));
      const v=data[k];
      if(k==='extras'){
        requireValue(obj(v)&&obj(v.lanterns)&&typeof v.gold==='boolean');
        requireValue(Object.keys(v).every(key=>key==='gold'||key==='lanterns'));
        const modes=Object.keys(v.lanterns);
        requireValue(modes.length||v.gold);
        for(const mode of modes){
          const ids=v.lanterns[mode];
          requireValue((mode==='free'||mode==='story')&&Array.isArray(ids)&&ids.length<=30);
          requireValue(new Set(ids).size===ids.length&&ids.every(n=>Number.isInteger(n)&&n>=0&&n<30));
        }
      }else if(k==='paint'){
        requireValue(Number.isInteger(v)&&v>=0&&(v<6||(v===6&&data.extras&&data.extras.gold===true)));
      }else if(k==='corniche.time'){
        requireValue(Number.isFinite(v)&&v>0);
      }else if(k.startsWith('trial.')){
        requireValue(trial(Number(k.slice(-1)),v));
      }else{
        requireValue(obj(v)&&(v.v===undefined||v.v===6||v.v===7));
        requireValue(Number.isFinite(v.money)||(v.gift&&v.money===undefined&&k==='free.v1'));
        for(const field of ['x','z','seed','clock','prayed'])if(v[field]!=null)requireValue(Number.isFinite(v[field]));
        for(const field of ['items','apts','story','marina','goal','qp','shift','finale'])
          if(v[field]!=null)requireValue(obj(v[field]));
        if(v.story&&v.story.sc!=null)requireValue(typeof v.story.sc==='string');
        if(v.rally!=null)requireValue(Array.isArray(v.rally)&&v.rally.length<=3);
        if(v.items)for(const id of Object.keys(v.items))requireValue(Number.isFinite(v.items[id]));
      }
    }
    return data;
  }
  function read(storage){
    const data={};
    for(const k of slots){
      const raw=storage.getItem(prefix+k);
      if(raw===null)continue;
      if(k!=='extras'){data[k]=JSON.parse(raw);continue;}
      // Only collectibles and the unlock travel. Radio and weather stay local.
      const state=JSON.parse(raw),lanterns={};
      if(!obj(state))continue;
      for(const mode of ['free','story']){
        const ids=state.lanterns&&state.lanterns[mode];
        if(Array.isArray(ids)&&ids.length)lanterns[mode]=Array.from(new Set(ids));
      }
      if(Object.keys(lanterns).length||state.gold===true)data[k]={lanterns,gold:state.gold===true};
    }
    return data;
  }
  function encode(data,trial){
    const bytes=new TextEncoder().encode(JSON.stringify(validate(data,trial)));
    requireValue(bytes.length<=limit);
    let raw='';
    for(let i=0;i<bytes.length;i+=4096)raw+=String.fromCharCode.apply(null,bytes.subarray(i,i+4096));
    return 'BELAL1.'+checksum(raw)+'.'+btoa(raw);
  }
  function decode(text,trial){
    requireValue(typeof text==='string'&&text.length<=limit*2);
    const fields=text.replace(/\s/g,'').split('.');
    requireValue(fields.length===3&&fields[0]==='BELAL1'&&fields[2].length<=limit*4/3);
    const raw=atob(fields[2]);
    requireValue(checksum(raw)===fields[1]&&btoa(raw)===fields[2]);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
    return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),trial);
  }
  function restore(storage,raw){
    for(const k of slots)if(own(raw,k)){
      if(raw[k]===null)storage.removeItem(prefix+k);
      else storage.setItem(prefix+k,raw[k]);
    }
  }
  function recover(storage){
    const saved=storage.getItem(journal);
    if(saved===null)return;
    const before=JSON.parse(saved);
    requireValue(obj(before));
    restore(storage,before);
    storage.removeItem(journal);
  }
  // Journal only the changed slots. Interrupted writes can be rolled back
  // on the next launch. Absent slots in an imported code are left alone.
  function apply(storage,changes){
    recover(storage);
    const before={};
    for(const k of slots)if(own(changes,k))before[k]=storage.getItem(prefix+k);
    storage.setItem(journal,JSON.stringify(before));
    try{
      restore(storage,changes);
      storage.removeItem(journal);
    }catch(e){
      recover(storage);
      throw e;
    }
    return before;
  }
  function importCode(storage,text,trial){
    const data=decode(text,trial),changes={};
    for(const k of Object.keys(data)){
      if(k!=='extras'){changes[k]=JSON.stringify(data[k]);continue;}
      const prior=JSON.parse(storage.getItem(prefix+k)||'{}');
      requireValue(obj(prior));
      const lanterns={...prior.lanterns,...data.extras.lanterns};
      const gold=prior.gold===true||data.extras.gold;
      changes[k]=JSON.stringify({...prior,lanterns,gold});
    }
    const before=apply(storage,changes);
    return ()=>{
      for(const k of Object.keys(changes))
        requireValue(storage.getItem(prefix+k)===changes[k]);
      apply(storage,before);
    };
  }
  return {read,encode,decode,importCode,recover};
})();
if(typeof module!=='undefined')module.exports=BelalTransfer;
