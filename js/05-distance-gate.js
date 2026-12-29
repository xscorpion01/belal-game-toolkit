/* ============================================================================
   بوابة المسافة (Distance Gate / Culling)
   ----------------------------------------------------------------------------
   في مدينة كبيرة مش كل حاجة على الشاشة. القاعدة:
     1) ارسم بس اللي في نطاق 120–150 متر ومن قدّام الكاميرا.
     2) اللي بعيد: حدّثه كل رابع فريم بس (مش كل فريم).
   ده بيوفر وقت كبير على الموبايل من غير ما اللاعب يحس بفرق.

   الاستخدام:
     var gate = new DistanceGate({ near: 130, far: 150, updateEvery: 4 });
     gate.update(cameraPos, cameraForward, frameIndex);
     if (gate.shouldDraw(x, z)) { ... }
     if (gate.shouldUpdate(x, z, frameIndex, id)) { ... }

   الأرقام اللي تعدلها: near / far (المدى بالأمتار) و updateEvery.
   ============================================================================ */

var DistanceGate = function (opts) {
  opts = opts || {};
  this.near = opts.near !== undefined ? opts.near : 130;   // كل حاجة جوه ده بتترسم
  this.far  = opts.far  !== undefined ? opts.far  : 150;   // بينهم بتختفي بالتدريج
  this.updateEvery = opts.updateEvery !== undefined ? opts.updateEvery : 4;
  this.behindMargin = opts.behindMargin !== undefined ? opts.behindMargin : -0.15;

  this.camX = 0; this.camZ = 0;
  this.fwdX = 0; this.fwdZ = 1;
  this.frame = 0;
  this.drawCount = 0;
  this.totalCount = 0;
};

DistanceGate.prototype.update = function (camX, camZ, fwdX, fwdZ, frameIndex) {
  this.camX = camX; this.camZ = camZ;
  var len = Math.sqrt(fwdX * fwdX + fwdZ * fwdZ) || 1;
  this.fwdX = fwdX / len; this.fwdZ = fwdZ / len;
  this.frame = (frameIndex === undefined) ? this.frame + 1 : frameIndex;
  this.drawCount = 0;
  this.totalCount = 0;
};

DistanceGate.prototype.distance = function (x, z) {
  var dx = x - this.camX, dz = z - this.camZ;
  return Math.sqrt(dx * dx + dz * dz);
};

/* هل ده قدّام الكاميرا؟ (بيتنطبق على المباني الكبيرة بس) */
DistanceGate.prototype.inFront = function (x, z) {
  var dx = x - this.camX, dz = z - this.camZ;
  var d = Math.sqrt(dx * dx + dz * dz) || 1;
  return (dx / d) * this.fwdX + (dz / d) * this.fwdZ > this.behindMargin;
};

DistanceGate.prototype.shouldDraw = function (x, z) {
  this.totalCount++;
  var d = this.distance(x, z);
  if (d > this.far) return false;
  if (d > this.near && !this.inFront(x, z)) return false;
  this.drawCount++;
  return true;
};

/* كل الكائنات البعيدة بتتحدث كل 4 فريمات، وكل واحد ليه فريم خاص بيه
   عشان ما يتحدثوش كلهم في نفس الفريم */
DistanceGate.prototype.shouldUpdate = function (x, z, frameIndex, id) {
  var f = (frameIndex === undefined) ? this.frame : frameIndex;
  if (this.distance(x, z) <= this.near) return true;
  var phase = (id || 0) % this.updateEvery;
  return (f % this.updateEvery) === phase;
};

/* للأجسام اللي عايزة تُحدّث بنسبة: 1 = كل فريم، 0.25 = كل 4 فريمات */
DistanceGate.prototype.updateRate = function (x, z) {
  var d = this.distance(x, z);
  if (d <= this.near) return 1;
  if (d >= this.far) return 1 / this.updateEvery;
  var t = (d - this.near) / (this.far - this.near);
  return 1 - t * (1 - 1 / this.updateEvery);
};
