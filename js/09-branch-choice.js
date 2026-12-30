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

BranchingMission.prototype._complete = function () {
  this.state = 'done';
  this.outcome = (this.branch && this.branch.outcome) || this.def.outcome || null;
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
