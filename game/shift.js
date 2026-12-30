/* Serialize only the live fare, never references to a mesh, NPC, timer or map. */
const BelalShift = (() => {
  function point(p) {
    return p && Number.isFinite(p.x) && Number.isFinite(p.z) &&
           Math.abs(p.x) < 650 && Math.abs(p.z) < 650;
  }
  function label(text) {
    return typeof text === 'string' && text.trim() && text.length <= 100 && !/[<>]/.test(text);
  }
  function snapshot(ride, car, story) {
    if (!ride || !ride.on || !car || car.dead || car.bike) return null;
    return read({
      story, st: ride.st, name: ride.name, fare: ride.fare,
      from: ride.from, to: ride.to, car
    }, story);
  }
  function read(d, story) {
    if (!d || d.story !== story || !['pickup', 'ride'].includes(d.st) ||
        !Number.isInteger(d.fare) || d.fare < 1 || d.fare > 150 || !label(d.name) ||
        !point(d.from) || !point(d.to) || !label(d.to.name) ||
        !point({x:d.from.px, z:d.from.pz}) || !point(d.car) ||
        !Number.isFinite(d.car.yaw)) return null;
    const {x,z,px,pz} = d.from, to = d.to;
    const len = Math.round(Math.abs(to.x-x)+Math.abs(to.z-z));
    if (len < 40 || len > 800 || Math.hypot(px-x,pz-z) > 12) return null;
    return {
      story, st:d.st, name:d.name, fare:d.fare,
      from:{x,z,px,pz}, to:{x:to.x,z:to.z,name:to.name,len},
      car:{x:d.car.x,z:d.car.z,yaw:d.car.yaw % (Math.PI*2)}
    };
  }
  return {read, snapshot};
})();
if (typeof module !== 'undefined') module.exports = BelalShift;
