/* ============================ world seed ============================ */
/* the city is the same city every launch. it used to be built straight off wrnd, so every
   launch reshuffled the buildings: his mental map, the shop he learned the way to, the apartment
   he bought and the destination pin he was driving to were all measured against geometry that
   changed under him. one number seeds the whole world build; change it deliberately, never per
   session. */
var WORLD_SEED=20251228;
var __wseed=WORLD_SEED>>>0;
function wrnd(){
  __wseed=BelalMobile.add32(__wseed,0x6D2B79F5);
  var t=__wseed;
  t=Math.imul(t^(t>>>15),t|1);
  t^=BelalMobile.add32(t,Math.imul(t^(t>>>7),t|61));
  return BelalMobile.unitFloat(t^(t>>>14));
}
function rndW(a,b){return a+wrnd()*(b-a);}
