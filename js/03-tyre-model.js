/* ============================================================================
   فيزيكس العربية — موديل الكاوتش بزاوية الانزلاق (Tyre Model / Slip Angle)
   ----------------------------------------------------------------------------
   الفكرة: الحالة مش "سرعة وعجلة" بس، لكن كمان زاوية انزلاق الجسم beta
   = atan2(vLat, vLong). كل محور (قدّام/ورا) ليه زاوية انزلاق خاصة بيه
   = beta + (معدل اللف × المسافة للمحور) − زاوية الدركسيون.

   قوة الكاوتش الجانبية بتزيد مع الزاوية لحد "قمة" عند 8–11 درجة، وبعد كده
   بتهبط شوية بسيطة (0.93–0.95 من القمة). القمة والقيمة بعد الانزلاق قريبين
   من بعض — وده بالظبط اللي بيخلي العربية تحافظ على زاوية درفت ثابتة بدل ما
   تتزحلق وتلف حول نفسها.

   كمان: دايرة احتكاك (الشد بيقلل الجانبي)، نقل حمل، ودركسيون حساس للسرعة،
   وخطوة زمن ثابتة مع accumulator عشان الفيزيكس ما تتغيرش مع الـ FPS.

   الأرقام اللي تعدلها: الجدول TYRE_PRESETS تحت (كتلة، أبعاد، mu، قمة، نسبة
   الانزلاق، قوة الموتور والفرامل...). عدّل في الجدول مش جوه الكود.
   ============================================================================ */

var TYRE_PRESETS = {
  // عربية عادية دفع خلفي — الافتراضي
  sedan: {
    mass: 1280, a: 1.25, b: 1.45, iz: 1900,
    mu: 1.28, peakDeg: 9.0, slideRatio: 0.94, slideDrag: 0.40,
    driveForce: 6200, brakeForce: 14000, drag: 0.50, rolling: 28,
    maxSteerLow: 0.58, maxSteerHigh: 0.16, steerRate: 3.4,
    yawDamp: 2000, drive: 'rwd', rearGrip: 0.985, handbrakeGrip: 0.65, handbrakeForce: 2400,
    wheelRadius: 0.33, topSpeed: 62
  },
  // دفع أمامي: بيتسحب من قدام، الدرفت معاه أصعب
  fwd: {
    mass: 1150, a: 1.05, b: 1.55, iz: 1650,
    mu: 1.25, peakDeg: 9.5, slideRatio: 0.95, slideDrag: 0.40,
    driveForce: 5800, brakeForce: 12000, drag: 0.48, rolling: 26,
    maxSteerLow: 0.55, maxSteerHigh: 0.17, steerRate: 3.4,
    yawDamp: 1800, drive: 'fwd', rearGrip: 0.99, handbrakeGrip: 0.58, handbrakeForce: 2000,
    wheelRadius: 0.31, topSpeed: 58
  },
  // دفع رباعي: ثبات أعلى ودررفت أقل
  awd: {
    mass: 1500, a: 1.30, b: 1.50, iz: 2350,
    mu: 1.30, peakDeg: 10.0, slideRatio: 0.95, slideDrag: 0.40,
    driveForce: 8200, brakeForce: 14500, drag: 0.54, rolling: 30,
    maxSteerLow: 0.56, maxSteerHigh: 0.16, steerRate: 3.2,
    yawDamp: 2200, drive: 'awd', rearGrip: 0.99, handbrakeGrip: 0.64, handbrakeForce: 2400,
    wheelRadius: 0.35, topSpeed: 60
  },
  // بوكس/عربية شرطة: أثقل وأبطأ في اللف
  police: {
    mass: 1560, a: 1.30, b: 1.50, iz: 2500,
    mu: 1.32, peakDeg: 8.5, slideRatio: 0.94, slideDrag: 0.40,
    driveForce: 8200, brakeForce: 15000, drag: 0.56, rolling: 32,
    maxSteerLow: 0.56, maxSteerHigh: 0.15, steerRate: 3.0,
    yawDamp: 2300, drive: 'rwd', rearGrip: 0.99, handbrakeGrip: 0.62, handbrakeForce: 2400,
    wheelRadius: 0.35, topSpeed: 58
  },
  // رالي: كاوتش طري، قمة أعلى، بيحافظ على الدرفت أحسن
  rally: {
    mass: 1200, a: 1.20, b: 1.40, iz: 1750,
    mu: 1.22, peakDeg: 11.0, slideRatio: 0.95, slideDrag: 0.50,
    driveForce: 7600, brakeForce: 12000, drag: 0.50, rolling: 34,
    maxSteerLow: 0.62, maxSteerHigh: 0.19, steerRate: 3.8,
    yawDamp: 1900, drive: 'awd', rearGrip: 0.99, handbrakeGrip: 0.62, handbrakeForce: 2200,
    wheelRadius: 0.34, topSpeed: 55
  }
};

var CarPhysics = function (presetName, x, z, heading, opts) {
  opts = opts || {};
  // مساعد الدركسيون: بيخلي أقصى زاوية للعجل القدّام قريبة من اتجاه الحركة وقت
  // الانزلاق (زي سواق بيعمل counter-steer). 0 = مقفول، 1 = مساعد كامل.
  this.assist = opts.assist !== undefined ? opts.assist : 0;
  this.p = TYRE_PRESETS[presetName] || TYRE_PRESETS.sedan;
  this.presetName = TYRE_PRESETS[presetName] ? presetName : 'sedan';

  this.x = x || 0;
  this.z = z || 0;
  this.psi = heading || 0;

  this.vLong = 0;   // السرعة في اتجاه العربية (م/ث)
  this.vLat = 0;    // السرعة الجانبية (موجبة = شمال)
  this.r = 0;       // معدل اللف (راديان/ث، موجبة = شمال)

  this.steer = 0;
  this.ax = 0; this.ay = 0;

  this.alphaF = 0; this.alphaR = 0;   // زوايا انزلاق المحاور (راديان)
  this.beta = 0;                       // زاوية انزلاق الجسم (راديان)
  this.wheelSpin = 0;

  this.dt = 1 / 120;      // خطوة الفيزيكس الثابتة
  this.acc = 0;
  this.handbrake = false;
};

/* منحنى الكاوتش: بيطلع لقمة عند peakDeg وبعدها بيهبط لـ slideRatio من القمة */
function tyre_curve(alphaRad, peakDeg, slideRatio) {
  var deg = Math.abs(alphaRad) * 180 / Math.PI;
  if (deg < 0.0001) return 0;
  var f;
  if (deg <= peakDeg) {
    f = Math.sin((Math.PI / 2) * (deg / peakDeg));
  } else {
    var t = Math.min(1, (deg - peakDeg) / 12);   // 12 درجة للوصول لنسبة الانزلاق
    f = 1 - (1 - slideRatio) * t;
  }
  return (alphaRad > 0 ? 1 : -1) * f;
}

function tyre_clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

/* خطوة واحدة بخطوة ثابتة h. input = {throttle, brake, steer, handbrake} */
CarPhysics.prototype.step = function (h, input) {
  var p = this.p;
  var throttle = tyre_clamp(input.throttle || 0, 0, 1);
  var brake    = tyre_clamp(input.brake || 0, 0, 1);
  var steerIn  = tyre_clamp(input.steer || 0, -1, 1);
  var hb = !!input.handbrake;

  var vLong = this.vLong, vLat = this.vLat, r = this.r;
  var speed = Math.sqrt(vLong * vLong + vLat * vLat);

  // ---- الدركسيون: أقصى زاوية بتقل مع السرعة، ومعدل دوران محدود ----
  var maxSteer = p.maxSteerLow + (p.maxSteerHigh - p.maxSteerLow) * tyre_clamp(speed / 28, 0, 1);
  var steerTarget = steerIn * maxSteer;

  // ---- مساعد الدركسيون (اختياري) ----
  // وقت الانزلاق، بيمنع العجل القدّام إنه يعدّي اتجاه الحركة بكتير، وده اللي
  // بيخلي العربية ترجع تستقيم بدل ما تلف حول نفسها بالدركسيون الكامل.
  var betaNow = Math.atan2(vLat, Math.max(Math.abs(vLong), 0.5));
  if (this.assist > 0 && speed > 4 && Math.abs(betaNow) > 0.06) {
    var travelAngle = Math.atan2(vLat + r * p.a, Math.max(Math.abs(vLong), 1.2));
    // المساعد بيحدد زاوية انزلاق المحور القدّام عشان تعمل عزم يعارض اللف
    // (ده الـ counter-steer اللي السواق بيعمله): alpha = k × معدل اللف
    var alphaTarget = tyre_clamp(0.22 * r, -0.32, 0.32);
    var assistSteer = travelAngle - alphaTarget;
    var w = Math.min(1, this.assist) * Math.min(1, (Math.abs(betaNow) - 0.06) / 0.30);
    steerTarget = steerTarget * (1 - w) + assistSteer * w;
  }
  var maxDelta = p.steerRate * h;
  this.steer += tyre_clamp(steerTarget - this.steer, -maxDelta, maxDelta);

  // ---- الأحمال على المحاور + نقل حمل بسيط ----
  var g = 9.81, L = p.a + p.b;
  var FzF = p.mass * g * (p.b / L);
  var FzR = p.mass * g * (p.a / L);
  var transfer = tyre_clamp(this.ax * 0.05, -0.30, 0.30);
  FzF *= (1 - transfer);
  FzR *= (1 + transfer);

  // ---- قوة الموتور على المحاور ----
  var driveF = 0, driveR = 0;
  var engine = p.driveForce * throttle;
  if (p.drive === 'rwd') { driveR = engine; }
  else if (p.drive === 'fwd') { driveF = engine; }
  else { driveF = engine * 0.4; driveR = engine * 0.6; }

  // ---- فرامل ----
  var brakeDir = (vLong > 0.1) ? -1 : (vLong < -0.1 ? 1 : 0);
  var brakeTotal = p.brakeForce * brake * brakeDir;
  var brakeF = brakeTotal * 0.6;
  var brakeR = brakeTotal * 0.4;

  // ---- هندبريك: بيقفل الكاوتش الوراني (احتكاك أقل + فرملة) ----
  var muR = p.mu * p.rearGrip;
  if (hb) {
    muR *= p.handbrakeGrip;
    brakeR += p.handbrakeForce * brakeDir;
  }

  // ---- زوايا الانزلاق لكل محور ----
  var vSafe = Math.max(Math.abs(vLong), 1.2);
  var alphaF = Math.atan2(vLat + r * p.a, vSafe) - this.steer;
  var alphaR = Math.atan2(vLat - r * p.b, vSafe);

  // ---- قوة الكاوتش الجانبية مع دايرة الاحتكاك ----
  var fyFmax = p.mu * FzF;
  var fyRmax = muR * FzR;

  var fxF = driveF + brakeF;
  var fxR = driveR + brakeR;

  var kF = Math.sqrt(Math.max(0, 1 - Math.pow(fxF / Math.max(fyFmax, 1), 2)));
  var kR = Math.sqrt(Math.max(0, 1 - Math.pow(fxR / Math.max(fyRmax, 1), 2)));

  var FyF = -tyre_curve(alphaF, p.peakDeg, p.slideRatio) * fyFmax * kF;
  var FyR = -tyre_curve(alphaR, p.peakDeg, p.slideRatio) * fyRmax * kR;

  // ---- احتكاك الانزلاق: لما الكاوتش يبقى ماشي بزاوية كبيرة، بيقاوم الحركة نفسها
  //      (ده اللي بيخلي الدرفت يخسّر سرعة، والعربية اللي بتلف تهدى بدل ما تلف للأبد)
  var peakRad = p.peakDeg * Math.PI / 180;
  var slideF = Math.max(0, (Math.abs(alphaF) - peakRad) / (Math.PI / 2 - peakRad));
  var slideR = Math.max(0, (Math.abs(alphaR) - peakRad) / (Math.PI / 2 - peakRad));
  var dirLong = (vLong >= 0 ? 1 : -1);
  fxF -= dirLong * fyFmax * p.slideDrag * Math.min(1, slideF);
  fxR -= dirLong * fyRmax * p.slideDrag * Math.min(1, slideR);

  // الاحتكاك الطولي الكلي ما يعديش دايرة الكاوتش (وإلا بيبلع القوة الجانبية كلها)
  var fxCapF = fyFmax * 0.95, fxCapR = fyRmax * 0.95;
  if (fxF > fxCapF) fxF = fxCapF; else if (fxF < -fxCapF) fxF = -fxCapF;
  if (fxR > fxCapR) fxR = fxCapR; else if (fxR < -fxCapR) fxR = -fxCapR;

  // ---- مقاومة الهوا والاحتكاك ----
  var dragF = -p.drag * vLong * Math.abs(vLong);
  var rollF = -p.rolling * vLong;

  var Fx = fxF + fxR + dragF + rollF;
  var Fy = FyF * Math.cos(this.steer) + FyR;
  var Mz = p.a * FyF * Math.cos(this.steer) - p.b * FyR;
  // تخميد اللف: بيمثل استرخاء الكاوتش، وبيمنع اللفة إنها تتحول لسرعة دوران مجنونة
  Mz -= (p.yawDamp || 2000) * r;

  var aLong = Fx / p.mass + r * vLat;
  var aLat  = Fy / p.mass - r * vLong;
  var aYaw  = Mz / p.iz;

  // ---- التكامل ----
  this.vLong += aLong * h;
  this.vLat  += aLat * h;
  this.r     += aYaw * h;

  // منع الزحف على السرعات الصغيرة
  if (Math.abs(this.vLong) < 0.35 && throttle < 0.05 && brake < 0.05) {
    this.vLong *= 0.90;
    this.vLat *= 0.90;
    this.r *= 0.90;
  }

  // سقف السرعة القصوى
  var top = p.topSpeed;
  if (this.vLong > top) this.vLong = top;
  if (this.vLong < -top * 0.35) this.vLong = -top * 0.35;

  this.psi += this.r * h;
  if (this.psi > Math.PI) this.psi -= Math.PI * 2;
  if (this.psi < -Math.PI) this.psi += Math.PI * 2;

  var s = Math.sin(this.psi), c = Math.cos(this.psi);
  this.x += (s * this.vLong + c * this.vLat) * h;
  this.z += (c * this.vLong - s * this.vLat) * h;

  this.ax = aLong;
  this.ay = aLat;
  this.alphaF = alphaF;
  this.alphaR = alphaR;
  this.beta = Math.atan2(this.vLat, Math.max(Math.abs(this.vLong), 0.5));
  this.handbrake = hb;
  this.wheelSpin += (this.vLong / p.wheelRadius) * h;
};

/* اللي بيتنادى كل فريم: بيكمّل الخطوات الثابتة */
CarPhysics.prototype.update = function (dt, input) {
  dt = Math.min(dt, 0.1);
  this.acc += dt;
  var guard = 0;
  while (this.acc >= this.dt && guard < 30) {
    this.step(this.dt, input);
    this.acc -= this.dt;
    guard++;
  }
  if (guard >= 30) this.acc = 0;
};

CarPhysics.prototype.speed = function () {
  return Math.sqrt(this.vLong * this.vLong + this.vLat * this.vLat);
};

CarPhysics.prototype.slipDeg = function () {
  return this.beta * 180 / Math.PI;
};

CarPhysics.prototype.frontSlipDeg = function () {
  return this.alphaF * 180 / Math.PI;
};

CarPhysics.prototype.rearSlipDeg = function () {
  return this.alphaR * 180 / Math.PI;
};

CarPhysics.prototype.reset = function (x, z, heading) {
  this.x = x; this.z = z; this.psi = heading || 0;
  this.vLong = 0; this.vLat = 0; this.r = 0;
  this.steer = 0; this.acc = 0;
  this.beta = 0; this.ax = 0; this.ay = 0;
};
