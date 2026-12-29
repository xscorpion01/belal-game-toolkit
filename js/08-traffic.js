/* ============================================================================
   المرور (Traffic): IDM للسير + MOBIL لتغيير الحارة + سرعة المنحنيات
   ----------------------------------------------------------------------------
   IDM (Intelligent Driver Model) = موديل معروف أكاديميًا بيدي تسارع طبيعي:
   بيسرّع لو الطريق فاضي، وبيبطّأ بسلاسة لو في عربية قدامه، وبيمسك مسافة
   أمان بتزيد مع السرعة. مش "لو المسافة أقل من X اقف".

   MOBIL = قرار تغيير الحارة: بيتأكد الأول إنه آمن (مش هيقطع على حد) وبعدين
   إنه مفيد (هيكسب وقت).

   سرعة المنحنى: v = sqrt(a_lat_max / |الانحناء|) وبعدها ناخد الأقل مع سرعة
   الشارع. كل نوع عربية (تاكسي، عربية نقل، ملاكي) ليه جدول أرقامه.

   الاستخدام:
     var a = Traffic.idm(Traffic.PROFILES.taxi, v, v0, gap, dv);
     var corner = Traffic.cornerSpeed(Traffic.PROFILES.taxi, curvature);

   الأرقام اللي تعدلها: PROFILES تحت (سرعة، تسارع، مسافة أمان، تسارع جانبي).
   ============================================================================ */

var Traffic = (function () {

  var PROFILES = {
    sedan:  { v0: 14, aMax: 2.2, bComf: 2.6, timeHeadway: 1.2, minGap: 2.0, latAccel: 3.4, length: 4.6 },
    taxi:   { v0: 15, aMax: 2.6, bComf: 2.2, timeHeadway: 1.0, minGap: 1.8, latAccel: 3.8, length: 4.7 },
    truck:  { v0: 10, aMax: 1.2, bComf: 1.8, timeHeadway: 1.8, minGap: 3.5, latAccel: 2.2, length: 7.5 },
    bus:    { v0: 11, aMax: 1.1, bComf: 1.6, timeHeadway: 2.0, minGap: 4.0, latAccel: 2.0, length: 10.0 },
    police: { v0: 20, aMax: 3.2, bComf: 3.0, timeHeadway: 0.9, minGap: 1.6, latAccel: 4.2, length: 4.8 }
  };

  /* IDM: بيرجّع التسارع (م/ث²)
     v   = السرعة الحالية
     v0  = السرعة اللي عايزها
     gap = المسافة الصافية للعربية اللي قدامه (متر)
     dv  = سرعتك − سرعة اللي قدامك (م/ث، موجبة لو بتقرب)
     laneFree = مفيش حد قدامه خالص
  */
  function idm(profile, v, v0, gap, dv, laneFree) {
    var aMax = profile.aMax;
    var bComf = profile.bComf;
    var free = aMax * (1 - Math.pow(Math.max(0, v) / Math.max(0.1, v0), 4));

    if (laneFree || gap === null || gap === undefined || gap > 250) {
      return free;
    }

    var sStar = profile.minGap + Math.max(0, v * profile.timeHeadway + (v * dv) / (2 * Math.sqrt(aMax * bComf)));
    var s = Math.max(0.5, gap);
    var interact = aMax * Math.pow(sStar / s, 2);
    return free - interact;
  }

  /* MOBIL: هل يغيّر الحارة؟
     بياخد: التسارع لو فضل في حارته، والتسارع المتوقع في الحارة التانية،
     وهل فيه عربية ورا في الحارة الجديدة هتتأثر بشكل خطر.
  */
  function mobil(opts) {
    var p = opts.politeness !== undefined ? opts.politeness : 0.3;
    var threshold = opts.threshold !== undefined ? opts.threshold : 0.2;
    var aSelfNew = opts.aSelfNew;
    var aSelfOld = opts.aSelfOld;
    var aFollowerNew = opts.aFollowerNew;   // تسارع اللي ورا في الحارة الجديدة
    var aFollowerOld = opts.aFollowerOld;   // تسارع اللي ورا في الحارة القديمة

    if (aFollowerNew < -3.0) return false;                 // هيخلي اللي ورا يفرمل فجأة
    var gain = (aSelfNew - aSelfOld) + p * ((aFollowerNew - aFollowerOld) + (aFollowerOld - aFollowerNew) * 0);
    gain = (aSelfNew - aSelfOld) + p * (aFollowerNew - aFollowerOld);
    return gain > threshold;
  }

  /* سرعة آمنة في منحنى: v = sqrt(a_lat / |k|) */
  function cornerSpeed(profile, curvature) {
    var k = Math.abs(curvature);
    if (k < 0.0005) return profile.v0;
    var v = Math.sqrt(profile.latAccel / k);
    return Math.min(profile.v0, v);
  }

  /* مسار بولي لاين: بيرجّع نقطة قدّام بمسافة lookahead + اتجاهها */
  function pathPoint(points, s) {
    var total = 0;
    for (var i = 1; i < points.length; i++) {
      var dx = points[i].x - points[i - 1].x;
      var dz = points[i].z - points[i - 1].z;
      var len = Math.sqrt(dx * dx + dz * dz);
      if (total + len >= s) {
        var t = (s - total) / len;
        return {
          x: points[i - 1].x + dx * t,
          z: points[i - 1].z + dz * t,
          heading: Math.atan2(dx, dz),
          segment: i - 1
        };
      }
      total += len;
    }
    var last = points[points.length - 1];
    var prev = points[points.length - 2] || last;
    return {
      x: last.x, z: last.z,
      heading: Math.atan2(last.x - prev.x, last.z - prev.z),
      segment: points.length - 2
    };
  }

  function pathLength(points) {
    var total = 0;
    for (var i = 1; i < points.length; i++) {
      total += Math.sqrt(Math.pow(points[i].x - points[i - 1].x, 2) + Math.pow(points[i].z - points[i - 1].z, 2));
    }
    return total;
  }

  /* انحناء تقريبي عند نقطة على المسار (1/نصف القطر) */
  function curvatureAt(points, i) {
    var a = points[Math.max(0, i - 1)];
    var b = points[i];
    var c = points[Math.min(points.length - 1, i + 1)];
    var ab = Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.z - a.z, 2));
    var bc = Math.sqrt(Math.pow(c.x - b.x, 2) + Math.pow(c.z - b.z, 2));
    var ca = Math.sqrt(Math.pow(a.x - c.x, 2) + Math.pow(a.z - c.z, 2));
    var area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) * 0.5;
    if (ab * bc * ca < 0.0001) return 0;
    return (4 * area) / (ab * bc * ca);
  }

  return {
    PROFILES: PROFILES,
    idm: idm,
    mobil: mobil,
    cornerSpeed: cornerSpeed,
    pathPoint: pathPoint,
    pathLength: pathLength,
    curvatureAt: curvatureAt
  };
})();
