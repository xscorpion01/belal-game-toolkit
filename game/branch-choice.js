/* ============================================================================
   الفرع والقرار (Branching Choice)
   ----------------------------------------------------------------------------
   ماكينة حالات المهمة في 07-mission-state-machine.js بتمشي مراحل ورا بعضها في
   خط واحد، وآخر المهمة نهاية واحدة. أول قرار في الحكاية — A4M1: الجامع الكبير
   ولا البيت — مش خط واحد: اللاعب بيوقف المهمة، بيختار، وبعدها المهمة بتكمل في
   مسار تاني ونهايتها مختلفة فعلًا.

   الملف ده بيحل حاجتين بس:
     1. خطوة نوعها choice: المهمة بتقف (state = 'choice') لحد ما حد ينادي
        choose(id). مش بتفشل، ومش بتعدّي لوحدها، والعدادات بتقف معاها.
     2. بعد الاختيار: المهمة بتدخل branches[id].stages، ولما تخلص بترجّع
        branches[id].outcome — يعني نهاية مختلفة، مش نفس النهاية باسم تاني.

   الحالات:
     idle → active → choice → active (الفرع) → done
     وأي وقت: failed → (retry) → active من آخر نقطة تفتيش.

   والطلب اللي محدش رد عليه (ده اللي بيحصل في اللعبة الحقيقية):
     choice → suspended → (في وقت لاحق) choice → active (الفرع) → done
     لو اللاعب مشي من غير ما يختار، المهمة مش بتفشل ومش بتعدّي: بتوقف على
     state = 'suspended'، والطلب بيتحط في PendingRequests (تحت) ويفضل مفتوح
     عبر مهام تانية. لما اللاعب يرجع ويختار، resume() بترجّع المهمة لنفس
     الخطوة بالظبط، وبعدها choose() بتمشي الفرع عادي. مفيش مؤقّت بيقتل الطلب.

   الاستخدام:
     var m = new BranchingMission({
       id: 'a4m1',
       stages: [
         { id: 'pickup', checkpoint: true, steps: [
             { id: 'reach_hall', type: 'reach', x: 0, z: 60, radius: 6 }
         ]},
         { id: 'decision', steps: [
             { id: 'pick', type: 'choice', prompt: 'الجامع الكبير ولا البيت؟',
               options: [
                 { id: 'mosque', label: 'الجامع الكبير', branch: 'mosque' },
                 { id: 'home',   label: 'البيت',         branch: 'home' }
               ]}
         ]}
       ],
       branches: {
         mosque: {
           stages: [{ id: 'run', steps: [
             { id: 'reach_mosque', type: 'reach', x: 85, z: 300, radius: 8 }
           ]}],
           outcome: { id: 'mosque', title: 'آخر مشوار',
                      flags: { requestClosed: true, toldMother: false } }
         },
         home: { stages: [], outcome: { id: 'home', title: 'آخر مشوار' } }  // نفس الشكل
       }
     }, {
       onStage: function (stage, i) {},
       onStep: function (step, state) {},
       onChoice: function (step) {},        // اعرض الأزرار هنا
       onBranch: function (id, branch) {},
       onOutcome: function (outcome, m) {}, // النهاية اللي اللاعب وصّلها
       onFail: function (reason, message) {},
       onComplete: function (outcome, m) {},
       onRestore: function (snapshot) {},
       takeSnapshot: function () {}         // اختياري، للـ retry
     });

     m.start();
     m.update(dt, { x: car.x, z: car.z });  // زي 07 بالظبط
     m.choose('home');                      // وقت ما اللاعب يدوس

   خطوات مدعومة: reach · timer · custom · waitFor · choice
   الأرقام اللي تعدلها: إحداثيات reach، ومدة timer، ومحتوى الفروع ونهايتها.
   ============================================================================ */

var BranchingMission = function (def, handlers) {
  this.def = def || {};
  this.h = handlers || {};

  this.seq = this.def.stages || [];   // المراحل الحالية: قبل القرار أو جوه فرع
  this.branchId = null;
  this.branch = null;
  this.outcome = null;
  this.choice = null;                 // { stepId, option }
  this.choiceStep = null;

  this.state = 'idle';                // idle | active | choice | done | failed
  this.stageIndex = 0;
  this.stepIndex = 0;
  this.stepState = 'pending';
  this.stepTimer = 0;
  this.checkpointStage = 0;
  this.snapshot = null;
  this.elapsed = 0;
  this.failReason = '';
  this.failMessage = '';
  this.history = [];                  // سجل الانتقالات، للديمو والتشخيص
};

BranchingMission.prototype._log = function (kind, id) {
  this.history.push({ kind: kind, id: id || '', t: this.elapsed });
  if (this.history.length > 64) this.history.shift();
};

BranchingMission.prototype.start = function () {
  this.seq = this.def.stages || [];
  this.branchId = null;
  this.branch = null;
  this.outcome = null;
  this.choice = null;
  this.choiceStep = null;
  this.stageIndex = 0;
  this.stepIndex = 0;
  this.stepState = 'pending';
  this.elapsed = 0;
  this.failReason = '';
  this.failMessage = '';
  this.state = 'active';
  this._log('start', this.def.id);
  this._enterStage(0);
};

BranchingMission.prototype._enterStage = function (i) {
  var stage = this.seq[i];
  if (!stage) return this._complete();
  this.stageIndex = i;
  this.stepIndex = 0;
  if (stage.checkpoint) this.checkpointStage = i;
  this._log('stage', stage.id);
  if (this.h.onStage) this.h.onStage(stage, i);
  this._enterStep(0);
};

BranchingMission.prototype._enterStep = function (j) {
  var stage = this.seq[this.stageIndex];
  if (!stage) return;
  var step = stage.steps[j];
  if (!step) return this._nextStage();

  this.stepIndex = j;
  this.stepTimer = 0;
  step._done = false;

  if (step.type === 'choice') {
    // المهمة بتقف هنا. مفيش عدّاد شغال، ومفيش خطوة بتخلص لوحدها.
    this.state = 'choice';
    this.stepState = 'active';
    this.choiceStep = step;
    this._log('choice-open', step.id);
    if (this.h.onStep) this.h.onStep(step, 'active');
    if (this.h.onChoice) this.h.onChoice(step);
    return;
  }

  this.state = 'active';
  this.stepState = 'active';
  this._log('step', step.id);
  if (this.h.onStep) this.h.onStep(step, 'active');
};

BranchingMission.prototype._nextStage = function () {
  var next = this.stageIndex + 1;
  if (next >= this.seq.length) return this._complete();
  this._enterStage(next);
};

/* قاعدة خارجية على النهاية: الدالة بترجع نهاية بدالها أو نفس النهاية.
   الماكينة نفسها مش عارفة حاجة عن الليل ولا عن اللي مستني — ده شغل اللعبة. */
BranchingMission.prototype.resolveWith = function (fn) {
  this._resolve = fn || null;
  return this;
};

BranchingMission.prototype._stepDone = function (skipped) {
  var stage = this.seq[this.stageIndex];
  var step = stage.steps[this.stepIndex];
  step._done = true;
  this.stepState = skipped ? 'skipped' : 'complete';
  if (this.h.onStep) this.h.onStep(step, this.stepState);

  this.snapshot = this.h.takeSnapshot ? this.h.takeSnapshot() : null;

  var j = this.stepIndex + 1;
  if (j >= stage.steps.length) this._nextStage();
  else this._enterStep(j);
};

/* القرار: بيتنادى مرة واحدة، وبعدها المهمة بتكمل في الفرع */
BranchingMission.prototype.choose = function (optionId) {
  if (this.state !== 'choice' || !this.choiceStep) return false;

  var step = this.choiceStep;
  var opt = null;
  for (var i = 0; i < step.options.length; i++) {
    if (step.options[i].id === optionId) { opt = step.options[i]; break; }
  }
  if (!opt) return false;

  this.choice = { stepId: step.id, option: opt };
  step._done = true;
  this.stepState = 'complete';
  this.choiceStep = null;
  this._log('chose', opt.id);
  if (this.h.onStep) this.h.onStep(step, 'complete');

  this.branchId = opt.branch;
  this.branch = (this.def.branches || {})[opt.branch] || null;
  this.seq = (this.branch && this.branch.stages) ? this.branch.stages : [];
  this.stageIndex = 0;
  this.stepIndex = 0;
  this.state = 'active';

  if (this.h.onBranch) this.h.onBranch(this.branchId, this.branch);

  if (!this.seq.length) { this._complete(); return true; }
  this._enterStage(0);
  return true;
};

/* اللاعب مشي من غير ما يختار: المهمة بتتعلّق، مش بتفشل ومش بتعدّي */
BranchingMission.prototype.ignore = function () {
  if (this.state !== 'choice') return false;
  this.state = 'suspended';
  this._log('ignored', this.choiceStep ? this.choiceStep.id : '');
  if (this.h.onIgnore) this.h.onIgnore(this.choiceStep, this);
  return true;
};

/* رجع للطلب: نفس الخطوة، نفس الاختيارات، ومفيش حاجة اتغيرت */
BranchingMission.prototype.resume = function () {
  if (this.state !== 'suspended') return false;
  this.state = 'choice';
  this._log('resumed', this.choiceStep ? this.choiceStep.id : '');
  if (this.h.onChoice) this.h.onChoice(this.choiceStep);
  return true;
};

BranchingMission.prototype._complete = function () {
  this.state = 'done';
  var out = (this.branch && this.branch.outcome) || this.def.outcome || null;
  // قاعدة فوق الماكينة (مثلًا: النهاية بتتغير لو فات فجر) بترجع نهاية بدالها
  if (this._resolve) out = this._resolve(out, this) || out;
  this.outcome = out;
  this._log('done', this.outcome ? this.outcome.id : '');
  if (this.h.onOutcome) this.h.onOutcome(this.outcome, this);
  if (this.h.onComplete) this.h.onComplete(this.outcome, this);
};

/* الفشل: نفس فكرة 07 — سبب ورسالة، وإعادة المحاولة من آخر نقطة تفتيش */
BranchingMission.prototype.fail = function (reason, message) {
  if (this.state !== 'active') return;
  this.state = 'failed';
  this.failReason = reason || 'unknown';
  this.failMessage = message || '';
  this.stepState = 'failed';
  this._log('fail', this.failReason);
  if (this.h.onFail) this.h.onFail(this.failReason, this.failMessage);
};

BranchingMission.prototype.retry = function () {
  if (this.state !== 'failed') return;
  this.state = 'active';
  this.failReason = '';
  this.failMessage = '';
  if (this.snapshot && this.h.onRestore) this.h.onRestore(this.snapshot);
  this._enterStage(this.checkpointStage);
};

BranchingMission.prototype.update = function (dt, ctx) {
  if (this.state !== 'active') return;   // وقت القرار المهمة واقفة خالص
  this.elapsed += dt;

  var stage = this.seq[this.stageIndex];
  if (!stage) return;
  var step = stage.steps[this.stepIndex];
  if (!step) return;

  if (step.type === 'reach') {
    var dx = ctx.x - step.x, dz = ctx.z - step.z;
    if (Math.sqrt(dx * dx + dz * dz) <= (step.radius || 5)) this._stepDone(false);

  } else if (step.type === 'timer') {
    this.stepTimer += dt;
    if (this.stepTimer >= (step.seconds || 1)) this._stepDone(false);

  } else if (step.type === 'custom' || step.type === 'waitFor') {
    if (step.check && step.check(ctx)) this._stepDone(false);
  }
};

/* اللي الواجهة بتحتاجه */

BranchingMission.prototype.currentStage = function () {
  return this.seq[this.stageIndex] || null;
};

BranchingMission.prototype.currentStep = function () {
  var stage = this.seq[this.stageIndex];
  return stage ? (stage.steps[this.stepIndex] || null) : null;
};

BranchingMission.prototype.options = function () {
  return this.choiceStep ? this.choiceStep.options : [];
};

BranchingMission.prototype.progress = function () {
  var frac = this.seq.length ? this.stageIndex / this.seq.length : 0;
  if (!this.branchId) return Math.min(0.5, frac * 0.5);
  return Math.min(1, 0.5 + frac * 0.5);
};

BranchingMission.prototype.reset = function () {
  this.state = 'idle';
  this.start();
};

/* ============================================================================
   الطلبات المفتوحة (PendingRequests)
   ----------------------------------------------------------------------------
   في اللعبة محدش بيقف على الناصية ويدوس زر. الطلب بيفضل مفتوح في التطبيق،
   واللاعب ممكن يمشي يعمل مشوار تاني ويرجع بعد ساعة. الكلاس ده هو الحاوية
   اللي بتخلي ده يشتغل:

     requests.add(mission)          // المهمة اللي واقفة على choice
     requests.list()                // اللي مفتوح دلوقتي، الأقدم الأول
     requests.answer(id, 'mosque')  // يرجّع المهمة ويكمّل الفرع
     requests.remove(id)            // لو اللاعب قفل الطلب بنفسه

   الطلب بيحمل نسخة من الاختيارات ونصّ السؤال، عشان الواجهة تعرضه من غير
   ما تسأل المهمة. والمهمة نفسها بتفضل في الـ PendingRequests، فلو اللاعب
   رد بعد نص ساعة، الفرع بيتنفّذ بنفس الحالة اللي وقف عليها.
   ============================================================================ */

var PendingRequests = function () {
  this.items = [];
  this.nextId = 1;
};

PendingRequests.prototype.add = function (mission, meta) {
  if (!mission || !mission.choiceStep) return null;
  var step = mission.choiceStep;
  var m = meta || {};
  var req = {
    id: 'req' + (this.nextId++),
    missionId: (mission.def && mission.def.id) || '',
    stepId: step.id,
    prompt: step.prompt || '',
    options: step.options.slice(),
    since: (m.now !== undefined ? m.now : mission.elapsed),
    waited: 0,                // كام فجر عدّى والطلب لسه مفتوح (حقل واحد، زي الفصل)
    meta: m,
    mission: mission
  };
  this.items.push(req);
  return req;
};

PendingRequests.prototype.list = function () {
  return this.items.slice();
};

PendingRequests.prototype.get = function (id) {
  for (var i = 0; i < this.items.length; i++) {
    if (this.items[i].id === id) return this.items[i];
  }
  return null;
};

PendingRequests.prototype.answer = function (id, optionId) {
  var req = this.get(id);
  if (!req) return false;
  if (req.mission.state === 'suspended') req.mission.resume();
  var ok = req.mission.choose(optionId);
  if (ok) this.remove(id);
  return ok;
};

PendingRequests.prototype.remove = function (id) {
  for (var i = 0; i < this.items.length; i++) {
    if (this.items[i].id === id) { this.items.splice(i, 1); return true; }
  }
  return false;
};

/* فجر جديد: كل طلب مفتوح بياخد فجر. مفيش مؤقّت، ومفيش طلب بيتقفل. */
PendingRequests.prototype.dawn = function (onEach) {
  for (var i = 0; i < this.items.length; i++) {
    var req = this.items[i];
    req.waited = (req.waited || 0) + 1;
    if (onEach) onEach(req, req.waited);
  }
  return this.items.length;
};

/* كم ثانية عدّت والطلب لسه مفتوح — للواجهة بس، مفيش مؤقّت بيقفله */
PendingRequests.prototype.age = function (id, nowElapsed) {
  var req = this.get(id);
  if (!req) return 0;
  return Math.max(0, nowElapsed - req.since);
};
