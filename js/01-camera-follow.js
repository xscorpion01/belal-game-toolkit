/* ============================================================================
   كاميرا تالت شخص (Follow Camera)
   ----------------------------------------------------------------------------
   كاميرا بتمشي ورا اللاعب بنوابض مخمّدة (critically damped) مش lerp لكل محور.
   الفرق إن الـ lerp بيعمل "زحلقة" وإحساس خفيف، والنابض بيقفل بسرعة من غير ما
   يعدّي على الهدف (overshoot) ولا يرجّع نفسه.

   بتمشي ورا اتجاه الحركة لوحدها، وبتوسّع الـ FOV مع السرعة، وبتاخد 2 درجة roll
   بسيطة في المنحنيات عشان الإحساس بالسرعة.

   الأرقام اللي تعدلها:
     distCar / distFoot    مسافة الكاميرا في العربية وعلى رجليك (متر)
     heightCar / heightFoot ارتفاع الكاميرا عن الأرض
     smoothTime            قد إيه الكاميرا "تتأخر" ورا اللاعب (أكبر = أنعم)
     lookAhead             قدّام اللاعب بكام قد ثانية من سرعته
     fovMin / fovMax       أضيق وأوسع زاوية رؤية
     rollDeg               أقصى ميل للكاميرا في المنحنيات (درجات)
   ============================================================================ */

var CameraFollow = function (opts) {
  opts = opts || {};

  this.distFoot = opts.distFoot !== undefined ? opts.distFoot : 3.4;   // متر
  this.distCar  = opts.distCar  !== undefined ? opts.distCar  : 7.0;   // متر
  this.heightFoot = opts.heightFoot !== undefined ? opts.heightFoot : 1.35; // صدر اللاعب
  this.heightCar  = opts.heightCar  !== undefined ? opts.heightCar  : 1.95;

  this.smoothTime = opts.smoothTime !== undefined ? opts.smoothTime : 0.20;  // ثانية
  this.yawSmoothTime = opts.yawSmoothTime !== undefined ? opts.yawSmoothTime : 0.32;
  this.lookAhead = opts.lookAhead !== undefined ? opts.lookAhead : 0.25;     // ثانية
  this.lookAheadMax = opts.lookAheadMax !== undefined ? opts.lookAheadMax : 4.0; // متر

  this.fovMin = opts.fovMin !== undefined ? opts.fovMin : 58;
  this.fovMax = opts.fovMax !== undefined ? opts.fovMax : 73;
  this.fovSpeedMax = opts.fovSpeedMax !== undefined ? opts.fovSpeedMax : 42; // م/ث
  this.rollDeg = opts.rollDeg !== undefined ? opts.rollDeg : 2;

  this.minAlignSpeed = opts.minAlignSpeed !== undefined ? opts.minAlignSpeed : 1.5;

  this.mode = 'car';

  // الحالة
  this.x = 0; this.y = 2; this.z = -7;
  this.vx = 0; this.vy = 0; this.vz = 0;      // سرعات النابض
  this.yaw = 0; this.yawVel = 0;
  this.fov = this.fovMin;
  this.roll = 0;
  this._fovVel = 0;
  this._rollVel = 0;

  this.ready = false;
};

/* نابض مخمّد (نسخة SmoothDamp): بيرجّع الموضع الجديد وبيحدّث السرعة في state */
function cf_damp(cur, target, state, key, smoothTime, dt) {
  var omega = 2 / Math.max(0.0001, smoothTime);
  var x = omega * dt;
  var exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  var change = cur - target;
  var temp = (state[key] + omega * change) * dt;
  state[key] = (state[key] - omega * temp) * exp;
  return target + (change + temp) * exp;
}

function cf_wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

CameraFollow.prototype.setMode = function (mode) {
  this.mode = (mode === 'foot') ? 'foot' : 'car';
};

CameraFollow.prototype.reset = function (target) {
  var yaw = target.heading || 0;
  var dist = this.mode === 'foot' ? this.distFoot : this.distCar;
  var h = this.mode === 'foot' ? this.heightFoot : this.heightCar;
  this.yaw = yaw;
  this.x = target.x - Math.sin(yaw) * dist;
  this.z = target.z - Math.cos(yaw) * dist;
  this.y = h;
  this.vx = this.vy = this.vz = 0;
  this.yawVel = 0;
  this.fov = this.fovMin;
  this.roll = 0;
  this._fovVel = 0;
  this._rollVel = 0;
  this.ready = true;
};

/* target: { x, z, heading, vx, vz, speed, crouch } */
CameraFollow.prototype.update = function (dt, target) {
  if (!this.ready) this.reset(target);
  dt = Math.min(dt, 0.1);

  var speed = target.speed || 0;

  // 1) اتجاه الكاميرا: ورا اتجاه الحركة، ولو واقف ورا اتجاه الجسم
  var desiredYaw = this.yaw;
  if (speed > this.minAlignSpeed) {
    desiredYaw = Math.atan2(target.vx || 0, target.vz || 0);
  } else if (target.heading !== undefined) {
    desiredYaw = target.heading;
  }

  var dYaw = cf_wrapAngle(desiredYaw - this.yaw);
  var yawState = { v: this.yawVel };
  this.yaw = cf_wrapAngle(this.yaw + cf_damp(0, dYaw, yawState, 'v', this.yawSmoothTime, dt));
  this.yawVel = yawState.v;

  // 2) نقطة النظر: اللاعب + شوية قدّامه في اتجاه سرعته
  var laScale = Math.min(this.lookAhead, this.lookAheadMax / Math.max(speed, 0.001));
  var pivotX = target.x + (target.vx || 0) * laScale;
  var pivotZ = target.z + (target.vz || 0) * laScale;
  var crouch = target.crouch || 0;

  var dist = this.mode === 'foot' ? this.distFoot : this.distCar;
  var h = (this.mode === 'foot' ? this.heightFoot : this.heightCar) - crouch * 0.35;

  var wantX = pivotX - Math.sin(this.yaw) * dist;
  var wantZ = pivotZ - Math.cos(this.yaw) * dist;

  this.x = cf_damp(this.x, wantX, this, 'vx', this.smoothTime, dt);
  this.z = cf_damp(this.z, wantZ, this, 'vz', this.smoothTime, dt);
  this.y = cf_damp(this.y, h, this, 'vy', this.smoothTime, dt);

  // 3) الـ FOV بيكبر مع السرعة (إحساس بالسرعة)
  var fovWant = this.fovMin + (this.fovMax - this.fovMin) * Math.min(1, speed / this.fovSpeedMax);
  this.fov = cf_damp(this.fov, fovWant, this, '_fovVel', 0.5, dt);

  // 4) ميل بسيط في المنحنيات
  var latAccel = (target.yawRate || 0) * speed;
  var rollWant = Math.max(-1, Math.min(1, latAccel / 12)) * (this.rollDeg * Math.PI / 180);
  this.roll = cf_damp(this.roll, rollWant, this, '_rollVel', 0.25, dt);

  return {
    x: this.x, y: this.y, z: this.z,
    lookX: pivotX, lookY: (this.mode === 'foot' ? 1.45 : 1.2) - crouch * 0.3, lookZ: pivotZ,
    fov: this.fov,
    roll: this.roll
  };
};
