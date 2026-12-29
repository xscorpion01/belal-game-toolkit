/* ============================================================================
   حركة اللاعب على رجليه (Character Locomotion)
   ----------------------------------------------------------------------------
   مش سرعتين ثابتتين (ماشي/جاري) بيتنقلوا فجأة، لكن تسريع وتبطئة حقيقيين،
   وطول الخطوة بيتحدد بالسرعة، وسرعة الأنيميشن بتتحسب من السرعة ÷ طول الدورة ×
   عدد الفريمات، عشان الرجل ما تزحلقش على الأرض.

   كمان: لف في مكانه، ترنّح نص ثانية لما يتخبط، وقعدة صغيرة عند الهبوط.

   الأرقام اللي تعدلها:
     walkSpeed / jogSpeed / runSpeed   سرعات المشي والهرولة والجري (م/ث)
     strideWalk / strideRun            طول الخطوة الكاملة (متر)
     framesWalk / framesRun            عدد فريمات الأنيميشن في الدورة الكاملة
     accel / decel                     تسارع وتباطؤ (م/ث²)
     turnRate                          سرعة اللف (راديان/ث)
     staggerTime                       مدة الترنّح (ثانية)
   ============================================================================ */

var CharacterLocomotion = function (opts) {
  opts = opts || {};

  this.walkSpeed = opts.walkSpeed !== undefined ? opts.walkSpeed : 1.85;
  this.jogSpeed  = opts.jogSpeed  !== undefined ? opts.jogSpeed  : 4.0;
  this.runSpeed  = opts.runSpeed  !== undefined ? opts.runSpeed  : 6.5;

  this.accel = opts.accel !== undefined ? opts.accel : 9;
  this.decel = opts.decel !== undefined ? opts.decel : 14;
  this.turnRate = opts.turnRate !== undefined ? opts.turnRate : 7.0;

  this.strideWalk = opts.strideWalk !== undefined ? opts.strideWalk : 0.75;
  this.strideRun  = opts.strideRun  !== undefined ? opts.strideRun  : 1.4;
  this.framesWalk = opts.framesWalk !== undefined ? opts.framesWalk : 30;
  this.framesRun  = opts.framesRun  !== undefined ? opts.framesRun  : 22;

  this.staggerTime = opts.staggerTime !== undefined ? opts.staggerTime : 0.5;
  this.crouchTime  = opts.crouchTime  !== undefined ? opts.crouchTime  : 0.35;

  this.x = 0; this.z = 0;
  this.heading = 0;
  this.speed = 0;
  this.phase = 0;          // 0..1 في الدورة الواحدة
  this.animRate = 0;       // دورة/ثانية
  this.stagger = 0;
  this.crouch = 0;
  this.turningInPlace = false;
};

/* input: { dirX, dirZ, run }  — dirX/dirZ اتجاه الحركة في العالم، طولهم 0..1 */
CharacterLocomotion.prototype.update = function (dt, input) {
  dt = Math.min(dt, 0.1);
  input = input || {};

  var dirX = input.dirX || 0;
  var dirZ = input.dirZ || 0;
  var mag = Math.min(1, Math.sqrt(dirX * dirX + dirZ * dirZ));

  // ترنّح: مفيش تحكم، والسرعة بتقل بسرعة
  if (this.stagger > 0) {
    this.stagger -= dt;
    this.speed = Math.max(0, this.speed - this.decel * 1.6 * dt);
    this._move(dt);
    return this.state();
  }

  // قعدة الهبوط بتخلص لوحدها
  if (this.crouch > 0) this.crouch = Math.max(0, this.crouch - dt / this.crouchTime);

  var maxSpeed = input.run ? this.runSpeed : this.jogSpeed;
  var targetSpeed = mag * maxSpeed;

  // لف: ناحية اتجاه الحركة المطلوب
  var angleDiff = 0;
  if (mag > 0.08) {
    var wantHeading = Math.atan2(dirX, dirZ);
    angleDiff = cl_wrap(wantHeading - this.heading);
    var turn = this.turnRate * (0.55 + 0.45 * Math.min(1, this.speed / this.jogSpeed));
    var step = Math.max(-turn * dt, Math.min(turn * dt, angleDiff));
    this.heading = cl_wrap(this.heading + step);
  }

  // لف في مكانه: واقف واتجاه الحركة عكس الاتجاه الحالي
  this.turningInPlace = (this.speed < 0.4 && Math.abs(angleDiff) > Math.PI * 0.66);

  if (this.turningInPlace) {
    targetSpeed = 0;
  }

  // تسريع / تباطؤ (مش نقل فجائي)
  var diff = targetSpeed - this.speed;
  var rate = (diff > 0) ? this.accel : this.decel;
  var change = Math.max(-rate * dt, Math.min(rate * dt, diff));
  this.speed += change;

  // طول الدورة والفريمات بيتغيّروا مع السرعة
  var t = Math.max(0, Math.min(1, (this.speed - this.walkSpeed) / (this.runSpeed - this.walkSpeed)));
  var cycleLength = this.strideWalk + (this.strideRun - this.strideWalk) * t;   // متر/دورة
  var frames = this.framesWalk + (this.framesRun - this.framesWalk) * t;

  // أهم سطر: سرعة الأنيميشن = السرعة ÷ طول الدورة × عدد الفريمات
  // يعني الرجل بتوصل الأرض بالظبط لما الجسم يتحرك طول الخطوة
  this.animRate = (cycleLength > 0.01) ? (this.speed / cycleLength) : 0;

  if (this.speed > 0.02) {
    this.phase += this.animRate * dt;
    if (this.phase > 1) this.phase -= Math.floor(this.phase);
  } else {
    this.phase = 0;
  }

  this._move(dt);
  return this.state();
};

CharacterLocomotion.prototype._move = function (dt) {
  if (this.speed <= 0) return;
  this.x += Math.sin(this.heading) * this.speed * dt;
  this.z += Math.cos(this.heading) * this.speed * dt;
};

CharacterLocomotion.prototype.state = function () {
  return {
    x: this.x, z: this.z,
    heading: this.heading,
    speed: this.speed,
    phase: this.phase,
    animRate: this.animRate,
    crouch: this.crouch,
    stagger: this.stagger,
    turningInPlace: this.turningInPlace,
    vx: Math.sin(this.heading) * this.speed,
    vz: Math.cos(this.heading) * this.speed
  };
};

/* اتخبط: بيرنّ نص ثانية ويفقد جزء من سرعته */
CharacterLocomotion.prototype.hit = function (seconds) {
  this.stagger = Math.max(this.stagger, seconds !== undefined ? seconds : this.staggerTime);
  this.speed *= 0.4;
};

/* نزل من مكان عالي: قعدة صغيرة */
CharacterLocomotion.prototype.land = function (impactSpeed) {
  var k = Math.min(1, (impactSpeed || 4) / 12);
  this.crouch = this.crouchTime * (0.5 + 0.5 * k);
  this.speed *= 0.55;
};

function cl_wrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
