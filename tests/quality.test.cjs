'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {BelalMobile:mobile}=require('../game/mobile.js');

test('the renderer table puts each kind of phone in the tier it can carry',()=>{
  const low=['SwiftShader Device (Subzero)','ANGLE (Google, Vulkan 1.0 (SwiftShader))','llvmpipe (LLVM 15)',
    'Mali-400 MP','Adreno (TM) 308','PowerVR SGX 544MP'];
  const mid=['Adreno (TM) 505','Adreno (TM) 640','Mali-G52 MC2','Apple GPU'];
  const high=['Adreno (TM) 740','Mali-G76 MP12','Mali-G78 MP14','Apple M1','NVIDIA GeForce RTX 3060'];
  for(const r of low) assert.equal(mobile.qualityFor(r),0,r);
  for(const r of mid) assert.equal(mobile.qualityFor(r),1,r);
  for(const r of high) assert.equal(mobile.qualityFor(r),2,r);
});

test('an unknown renderer gets the middle tier rather than the worst one',()=>{
  assert.equal(mobile.qualityFor(''),1);
  assert.equal(mobile.qualityFor('Some New GPU 9000'),1);
  assert.equal(mobile.qualityFor(null),1);
});
