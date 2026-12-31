/* The desert mesh and ground collision both use the same height function.
   Dunes may overlap. Index the complete footprint and take the highest surface. */
const BelalTerrain = (() => {
  'use strict';

  function field(dunes) {
    const side = 32;
    const bins = new Map();
    const cell = value => Math.floor(value / side);
    const key = (i, j) => i * 65536 + j;
    for (const {x, z, r, h} of dunes) {
      const record = {x, z, h, r2:r*r};
      const right = cell(x+r), bottom = cell(z+r);
      for (let i = cell(x-r); i <= right; i++) {
        for (let j = cell(z-r); j <= bottom; j++) {
          const id = key(i,j);
          const list = bins.get(id);
          if (list) list.push(record);
          else bins.set(id, [record]);
        }
      }
    }

    function height(x,z) {
      const near = bins.get(key(cell(x),cell(z)));
      if (!near) return 0;
      let best = 0;
      for (let i = 0; i < near.length; i++) {
        const d = near[i], dx = x-d.x, dz = z-d.z;
        const q = (dx*dx + dz*dz) / d.r2;
        if (q < 1) {
          const f = 1-q, value = d.h*f*f;
          if (value > best) best = value;
        }
      }
      return best;
    }

    // Each successive strip reuses two corners of every quad. Keep double
    // precision and the original iteration order, including the final cell
    // that may extend a little beyond a dune's footprint.
    function* patchSteps(roadZ, clearance, emit) {
      const step = 7;
      let left = [], right = [];
      for (let i = 0; i < dunes.length; i++) {
        if (i && i % 12 === 0) yield i / dunes.length;
        const d = dunes[i], z0 = d.z-d.r, end = d.z+d.r;
        const start = d.x-d.r;
        left[0] = height(start,z0);
        for (let z = z0, k = 0; z < end; z += step) {
          left[++k] = height(start,z+step);
        }
        for (let x = start; x < d.x+d.r; x += step) {
          right[0] = height(x+step,z0);
          for (let z = z0, k = 0; z < end; z += step, k++) {
            const a = left[k], b = right[k], c = left[k+1];
            const e = right[k+1] = height(x+step,z+step);
            if (a < .06 && b < .06 && c < .06 && e < .06) continue;
            if (Math.abs(z+step*.5-roadZ) < clearance) continue;
            emit(i,x,z,step,a,b,c,e);
          }
          const tmp = left;
          left = right;
          right = tmp;
        }
      }
    }
    return {height,patchSteps};
  }
  return {field};
})();
if (typeof module !== 'undefined') module.exports = BelalTerrain;
