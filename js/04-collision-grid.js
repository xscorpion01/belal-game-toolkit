/* ============================================================================
   شبكة التصادم (Collision Broadphase — Uniform Grid)
   ----------------------------------------------------------------------------
   بدل ما كل عربية/واحد بيمشي يلف على كل المباني في المدينة كل فريم (مكلف
   جدًا)، بنحط كل الأجسام في شبكة مربعات 8–10 متر. أي كائن بيسأل بس عن
   المربعات اللي حواليه.

   الاستخدام:
     var grid = new SpatialGrid(9);
     grid.insertBox({minX:-5, minZ:-5, maxX:5, maxZ:5, tag:'building'});
     var hits = [];
     grid.queryBox(x-3, z-3, x+3, z+3, hits);     // اللي حواليك بس
     var res = grid.pushOutCircle(x, z, 1.0);     // يرجعك بره المبنى

   الأرقام اللي تعدلها: حجم الخلية (cellSize) — خليه حوالي 8–10 متر.
   ============================================================================ */

var SpatialGrid = function (cellSize) {
  this.cellSize = cellSize || 9;
  this.cells = {};        // "cx,cz" -> [box, box, ...]
  this.boxes = [];
};

SpatialGrid.prototype._key = function (cx, cz) { return cx + ',' + cz; };

SpatialGrid.prototype.clear = function () {
  this.cells = {};
  this.boxes.length = 0;
};

/* box: { minX, minZ, maxX, maxZ, tag, ref } */
SpatialGrid.prototype.insertBox = function (box) {
  var cs = this.cellSize;
  var x0 = Math.floor(box.minX / cs), x1 = Math.floor(box.maxX / cs);
  var z0 = Math.floor(box.minZ / cs), z1 = Math.floor(box.maxZ / cs);
  this.boxes.push(box);
  for (var cx = x0; cx <= x1; cx++) {
    for (var cz = z0; cz <= z1; cz++) {
      var k = this._key(cx, cz);
      if (!this.cells[k]) this.cells[k] = [];
      this.cells[k].push(box);
    }
  }
};

/* بيرجّع كل المربعات اللي بتلمس المستطيل ده (ممكن يتكرر، فبنشيل التكرار) */
SpatialGrid.prototype.queryBox = function (minX, minZ, maxX, maxZ, out) {
  out = out || [];
  var cs = this.cellSize;
  var x0 = Math.floor(minX / cs), x1 = Math.floor(maxX / cs);
  var z0 = Math.floor(minZ / cs), z1 = Math.floor(maxZ / cs);
  var seen = this._seen || (this._seen = []);
  var stamp = (this._stamp = (this._stamp || 0) + 1);
  for (var cx = x0; cx <= x1; cx++) {
    for (var cz = z0; cz <= z1; cz++) {
      var arr = this.cells[this._key(cx, cz)];
      if (!arr) continue;
      for (var i = 0; i < arr.length; i++) {
        var b = arr[i];
        if (b._stamp === stamp) continue;   // اتضاف خلاص
        b._stamp = stamp;
        out.push(b);
      }
    }
  }
  return out;
};

/* دايرة ضد كل المستطيلات اللي حوالينها: بترجّع أقرب تصادم وتزيح الدايرة بره */
SpatialGrid.prototype.pushOutCircle = function (x, z, radius) {
  var list = this.queryBox(x - radius, z - radius, x + radius, z + radius, this._tmp || (this._tmp = []));
  var best = null;
  var bestDist = Infinity;

  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    var cx = Math.max(b.minX, Math.min(x, b.maxX));
    var cz = Math.max(b.minZ, Math.min(z, b.maxZ));
    var dx = x - cx, dz = z - cz;
    var d2 = dx * dx + dz * dz;

    if (d2 < radius * radius) {
      var d = Math.sqrt(d2);
      if (d < bestDist) {
        bestDist = d;
        best = { box: b, nx: d > 0.0001 ? dx / d : 1, nz: d > 0.0001 ? dz / d : 0, depth: radius - d, x: cx, z: cz };
      }
    }
  }
  this._tmp.length = 0;

  if (!best) return null;

  // زوّد بره المبنى على طول اتجاه الخروج
  var push = best.depth + 0.01;
  return {
    hit: true,
    nx: best.nx, nz: best.nz,
    depth: best.depth,
    pushX: x + best.nx * push,
    pushZ: z + best.nz * push,
    box: best.box
  };
};

/* مسافة من نقطة لأقرب جسم (للتصادم مع الأرصفة مثلًا) */
SpatialGrid.prototype.nearest = function (x, z, maxDist) {
  var r = maxDist || 50;
  var list = this.queryBox(x - r, z - r, x + r, z + r, []);
  var best = null, bd = Infinity;
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    var cx = Math.max(b.minX, Math.min(x, b.maxX));
    var cz = Math.max(b.minZ, Math.min(z, b.maxZ));
    var d = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz));
    if (d < bd) { bd = d; best = b; }
  }
  return best ? { box: best, dist: bd } : null;
};

/* ---------- مساعد: تصادم عربية (دايرة) مع الشبكة ---------- */
/* بيرجّع التصادم وأثر التصادم على السرعة لو حصل */
function collideCircleWithGrid(grid, body, radius, bounce) {
  var res = grid.pushOutCircle(body.x, body.z, radius);
  if (!res) return null;

  body.x = res.pushX;
  body.z = res.pushZ;

  // نقل أثر التصادم على السرعة: نشيل المركبة اللي داخلة في الحيطة
  var s = Math.sin(body.psi || 0), c = Math.cos(body.psi || 0);
  // سرعة في العالم
  var wvx = s * (body.vLong || 0) + c * (body.vLat || 0);
  var wvz = c * (body.vLong || 0) - s * (body.vLat || 0);

  var into = wvx * res.nx + wvz * res.nz;
  if (into < 0) {
    var k = (bounce === undefined ? 0.15 : bounce);
    wvx -= res.nx * into * (1 + k);
    wvz -= res.nz * into * (1 + k);
    // رجّع للجسم
    body.vLong = s * wvx + c * wvz;
    body.vLat = c * wvx - s * wvz;
    body.r = (body.r || 0) * 0.6;
  }
  return res;
}
