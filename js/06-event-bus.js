/* ============================================================================
   باص الأحداث (Event Bus) + رد فعل الشرطة
   ----------------------------------------------------------------------------
   أي حاجة بتحصل في المدينة (طلقة، صرخة، خبطة عربية) بتتحول لحدث له:
     - مدى سماع (hearing)   : الناس تسمعه من بعيد قد إيه
     - مدى نظر (sight)      : لازم تشوفه بعينك
     - عمر (life)           : الحدث بيفضل موجود كام ثانية
     - ذعر (panicRadius)    : الناس اللي حواليه بتجري
     - نقاط جريمة (crime)   : بتزود الـ wanted level لو الشرطة شافته

   والشرطة بترصد الجرم لو هي جوه مخروط نظر 60 متر، واليقين بيزيد في حوالي
   ثانية، وبعدها الـ wanted level بيطلع من نقاط الجرائم اللي اتشافت.

   الاستخدام:
     var bus = new EventBus();
     var police = new PoliceResponse(bus, { units: [{x:0,z:20}, {x:40,z:5}] });
     bus.emit('gunshot', x, z, { by: 'player' });
     // كل فريم:
     bus.update(dt);
     police.update(dt, { x: playerX, z: playerZ, isCriminal: true });

   الأرقام اللي تعدلها: جدول EVENT_TYPES تحت، وأرقام الشرطة في opts.
   ============================================================================ */

var EVENT_TYPES = {
  gunshot:  { hearing: 60, sight: 70, life: 8, panicRadius: 20, crime: 3, label: 'gunshot' },
  scream:   { hearing: 25, sight: 30, life: 4, panicRadius: 15, crime: 0, label: 'scream' },
  carCrash: { hearing: 45, sight: 60, life: 5, panicRadius: 12, crime: 0, label: 'carCrash' },
  punch:    { hearing: 10, sight: 25, life: 3, panicRadius: 6,  crime: 1, label: 'punch' },
  carJack:  { hearing: 30, sight: 45, life: 6, panicRadius: 18, crime: 2, label: 'carJack' }
};

var EventBus = function () {
  this.events = [];       // الأحداث الحية
  this.listeners = {};    // نوع -> [fn]
  this.time = 0;
  this.log = [];          // آخر الأحداث (للديمو والتشخيص)
};

EventBus.prototype.on = function (type, fn) {
  if (!this.listeners[type]) this.listeners[type] = [];
  this.listeners[type].push(fn);
};

EventBus.prototype.emit = function (type, x, z, extra) {
  var def = EVENT_TYPES[type] || { hearing: 10, sight: 15, life: 3, panicRadius: 5, crime: 0, label: type };
  var ev = {
    type: type,
    x: x, z: z,
    t: this.time,
    age: 0,
    life: def.life,
    def: def,
    data: extra || {}
  };
  this.events.push(ev);
  this.log.push(ev);
  if (this.log.length > 60) this.log.shift();

  var ls = this.listeners[type] || [];
  for (var i = 0; i < ls.length; i++) ls[i](ev);
  var all = this.listeners['*'] || [];
  for (var j = 0; j < all.length; j++) all[j](ev);
  return ev;
};

EventBus.prototype.update = function (dt) {
  this.time += dt;
  for (var i = this.events.length - 1; i >= 0; i--) {
    var e = this.events[i];
    e.age += dt;
    if (e.age >= e.life) this.events.splice(i, 1);
  }
};

/* أقرب حدث من نوع معين في مدى معين */
EventBus.prototype.nearest = function (x, z, types, maxDist) {
  var best = null, bd = maxDist;
  for (var i = 0; i < this.events.length; i++) {
    var e = this.events[i];
    if (types && types.indexOf(e.type) < 0) continue;
    var d = Math.sqrt((e.x - x) * (e.x - x) + (e.z - z) * (e.z - z));
    if (d < bd) { bd = d; best = e; }
  }
  return best;
};

/* الناس اللي حوالين الحدث بيجرى (ذعر) */
EventBus.prototype.panicNear = function (event, people) {
  var r = event.def.panicRadius;
  for (var i = 0; i < people.length; i++) {
    var p = people[i];
    var dx = p.x - event.x, dz = p.z - event.z;
    if (dx * dx + dz * dz <= r * r && p.panic !== undefined) {
      p.panic = Math.max(p.panic, 3.5);
    }
  }
};

/* ---------------------------------------------------------------------------
   رد فعل الشرطة
   opts: { units: [{x,z,heading}], sightRange, fovDeg, certaintyTime, onWitness }
   --------------------------------------------------------------------------- */
var PoliceResponse = function (bus, opts) {
  opts = opts || {};
  this.bus = bus;
  this.sightRange = opts.sightRange !== undefined ? opts.sightRange : 60;
  this.fovDeg = opts.fovDeg !== undefined ? opts.fovDeg : 120;
  this.certaintyTime = opts.certaintyTime !== undefined ? opts.certaintyTime : 1.0;
  this.onWitness = opts.onWitness || null;
  this.onWantedChange = opts.onWantedChange || null;

  this.units = [];
  var src = opts.units || [];
  for (var i = 0; i < src.length; i++) {
    this.units.push({
      x: src[i].x, z: src[i].z,
      heading: src[i].heading || 0,
      certainty: 0,
      state: 'patrol',        // patrol | investigate | chase
      targetX: src[i].x, targetZ: src[i].z,
      lastSeenX: 0, lastSeenZ: 0,
      timer: 0
    });
  }

  this.wantedPoints = 0;
  this.wanted = 0;          // 0..5 نجوم
};

/* هل الجرم جوه مخروط نظر الوحدة؟ */
PoliceResponse.prototype.canSee = function (unit, x, z) {
  var dx = x - unit.x, dz = z - unit.z;
  var d = Math.sqrt(dx * dx + dz * dz);
  if (d > this.sightRange) return false;
  if (d < 0.001) return true;
  var fx = Math.sin(unit.heading), fz = Math.cos(unit.heading);
  var cosA = (dx / d) * fx + (dz / d) * fz;
  var halfFov = Math.cos((this.fovDeg * 0.5) * Math.PI / 180);
  return cosA >= halfFov;
};

PoliceResponse.prototype.update = function (dt, suspect) {
  var i, u, e, ev;

  // 1) الشرطة بتسمع الأحداث اللي في مدى سمعها
  for (i = 0; i < this.units.length; i++) {
    u = this.units[i];
    var heard = this.bus.nearest(u.x, u.z, ['gunshot', 'scream', 'carCrash', 'punch', 'carJack'], 80);
    if (heard && u.state === 'patrol') {
      var hd = Math.sqrt((heard.x - u.x) * (heard.x - u.x) + (heard.z - u.z) * (heard.z - u.z));
      if (hd <= heard.def.hearing) {
        u.state = 'investigate';
        u.targetX = heard.x;
        u.targetZ = heard.z;
        u.timer = 6;
      }
    }
  }

  // 2) شهادة الجرم: لو الجرم جوه مخروط النظر، اليقين بيزيد في حوالي ثانية
  //    ولما يوصل 1، الجرم بيتحسب مرة واحدة وبيتزود الـ wanted
  for (i = 0; i < this.units.length; i++) {
    u = this.units[i];
    var seesCrime = false;

    for (e = 0; e < this.bus.events.length; e++) {
      ev = this.bus.events[e];
      if (!ev.def.crime) continue;
      if (ev.age > 2.5) continue;                 // الجرم القديم مش شهادة

      if (this.canSee(u, ev.x, ev.z)) {
        seesCrime = true;
        if (!ev.data._cert) ev.data._cert = {};
        var key = 'u' + i;
        ev.data._cert[key] = Math.min(1, (ev.data._cert[key] || 0) + dt / Math.max(0.05, this.certaintyTime));

        if (ev.data._cert[key] >= 1 && !ev.data._counted) {
          ev.data._counted = true;
          this.wantedPoints += ev.def.crime;
          this._recalcWanted();
          if (this.onWitness) this.onWitness(ev, this.wantedPoints);
        }
      }
    }

    // 3) شاف المشتبه فيه؟ اليقين بيعلى والوحدة بتبدأ تطارد
    var seesSuspect = suspect && suspect.isCriminal && this.canSee(u, suspect.x, suspect.z);
    if (seesSuspect) {
      u.certainty = Math.min(1, u.certainty + dt / Math.max(0.05, this.certaintyTime));
      u.lastSeenX = suspect.x;
      u.lastSeenZ = suspect.z;
      u.state = 'chase';
      u.timer = 8;
    } else if (seesCrime) {
      u.state = 'investigate';
      u.timer = 6;
    } else {
      u.certainty = Math.max(0, u.certainty - dt / (this.certaintyTime * 3));
      if (u.state === 'chase' && u.certainty <= 0.05) {
        u.state = 'investigate';
        u.targetX = u.lastSeenX;
        u.targetZ = u.lastSeenZ;
        u.timer = 5;
      }
    }
  }

  // 4) حركة الوحدات
  for (i = 0; i < this.units.length; i++) {
    u = this.units[i];
    if (u.timer > 0) u.timer -= dt;
    else if (u.state !== 'patrol') { u.state = 'patrol'; }

    var tx = u.x, tz = u.z;
    if (u.state === 'chase' && suspect) { tx = suspect.x; tz = suspect.z; }
    else if (u.state === 'investigate') { tx = u.targetX; tz = u.targetZ; }

    var dx = tx - u.x, dz = tz - u.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 1.2) {
      var speed = (u.state === 'chase') ? 5.2 : 2.6;
      var step = Math.min(dist, speed * dt);
      u.x += (dx / dist) * step;
      u.z += (dz / dist) * step;
      u.heading = Math.atan2(dx, dz);
    }
  }
};

PoliceResponse.prototype._recalcWanted = function () {
  var p = this.wantedPoints;
  var w = 0;
  if (p >= 1) w = 1;
  if (p >= 3) w = 2;
  if (p >= 6) w = 3;
  if (p >= 10) w = 4;
  if (p >= 15) w = 5;
  if (w !== this.wanted) {
    this.wanted = w;
    if (this.onWantedChange) this.onWantedChange(w);
  }
};

PoliceResponse.prototype.clear = function () {
  this.wantedPoints = 0;
  this._recalcWanted();
  for (var i = 0; i < this.units.length; i++) {
    this.units[i].certainty = 0;
    this.units[i].state = 'patrol';
  }
};
