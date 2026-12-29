/* ============================================================================
   ماكينة حالات المهمة (Mission State Machine)
   ----------------------------------------------------------------------------
   المهمة = مراحل (stages)، كل مرحلة فيها خطوات (steps). كل خطوة ليها 5 حالات:
     pending   — لسه ما بدأتش
     active    — شغالة دلوقتي
     complete  — خلصت
     failed    — فشلت
     skipped   — اتخطّت (مثلًا اختيارية أو فاتت)

   فيه دالة فشل واحدة بس (fail) بتاخد سبب ورسالة، وإعادة المحاولة بترجعك من
   آخر نقطة تفتيش (checkpoint) مش من أول المهمة. وفي الآخر مكافأة.

   الاستخدام:
     var m = new MissionStateMachine({
       id: 'first_job',
       stages: [
         { id: 'go', checkpoint: true, steps: [
             { id: 'reach_shop', type: 'reach', x: 40, z: -10, radius: 6 },
             { id: 'wait', type: 'timer', seconds: 3 }
         ]},
         { id: 'escape', checkpoint: true, steps: [
             { id: 'outrun', type: 'custom', check: function (ctx) { return ctx.wanted === 0; } }
         ]}
       ],
       reward: { money: 500 }
     }, {
       onStage: function (stage) {},
       onStep: function (step, state) {},
       onFail: function (reason, message) {},
       onComplete: function (reward) {},
       onRestore: function (snapshot) {}
     });

     m.start();
     m.update(dt, { x: player.x, z: player.z, wanted: police.wanted });
     m.fail('died', 'مات في وسط المهمة');   // مثال

   الأرقام اللي تعدلها: إحداثيات ونصف قطر خطوات reach، ومدة خطوات timer.
   ============================================================================ */

var MissionStateMachine = function (def, handlers) {
  this.def = def;
  this.h = handlers || {};

  this.stageIndex = 0;
  this.stepIndex = 0;
  this.state = 'idle';          // idle | active | done | failed
  this.failReason = '';
  this.failMessage = '';
  this.stepState = 'pending';
  this.stepTimer = 0;
  this.checkpointStage = 0;
  this.snapshot = null;
  this.reward = def.reward || null;
  this.elapsed = 0;
};

MissionStateMachine.prototype.start = function () {
  this.stageIndex = 0;
  this.stepIndex = 0;
  this.state = 'active';
  this.elapsed = 0;
  this._enterStage(0);
};

MissionStateMachine.prototype._enterStage = function (i) {
  var stage = this.def.stages[i];
  if (!stage) return this._complete();
  this.stageIndex = i;
  this.stepIndex = 0;
  if (stage.checkpoint) this.checkpointStage = i;
  if (this.h.onStage) this.h.onStage(stage, i);
  this._enterStep(0);
};

MissionStateMachine.prototype._enterStep = function (j) {
  var stage = this.def.stages[this.stageIndex];
  var step = stage.steps[j];
  if (!step) return this._nextStage();

  this.stepIndex = j;
  this.stepState = 'active';
  this.stepTimer = 0;
  step._done = false;
  step._entered = true;
  if (this.h.onStep) this.h.onStep(step, 'active');
};

MissionStateMachine.prototype._nextStage = function () {
  var next = this.stageIndex + 1;
  if (next >= this.def.stages.length) return this._complete();
  this._enterStage(next);
};

MissionStateMachine.prototype._complete = function () {
  this.state = 'done';
  if (this.h.onComplete) this.h.onComplete(this.reward);
};

MissionStateMachine.prototype._stepDone = function (skipped) {
  var stage = this.def.stages[this.stageIndex];
  var step = stage.steps[this.stepIndex];
  step._done = true;
  this.stepState = skipped ? 'skipped' : 'complete';
  if (this.h.onStep) this.h.onStep(step, this.stepState);

  // خد نقطة تفتيش بعد كل خطوة خلصت
  this.snapshot = this.h.takeSnapshot ? this.h.takeSnapshot() : null;

  var j = this.stepIndex + 1;
  if (j >= stage.steps.length) this._nextStage();
  else this._enterStep(j);
};

/* الدالة الوحيدة للفشل */
MissionStateMachine.prototype.fail = function (reason, message) {
  if (this.state !== 'active') return;
  this.state = 'failed';
  this.failReason = reason || 'unknown';
  this.failMessage = message || '';
  this.stepState = 'failed';
  if (this.h.onFail) this.h.onFail(this.failReason, this.failMessage);
};

/* إعادة المحاولة من آخر نقطة تفتيش */
MissionStateMachine.prototype.retry = function () {
  if (this.state !== 'failed') return;
  this.state = 'active';
  this.failReason = '';
  this.failMessage = '';
  if (this.snapshot && this.h.onRestore) this.h.onRestore(this.snapshot);
  this._enterStage(this.checkpointStage);
};

MissionStateMachine.prototype.update = function (dt, ctx) {
  if (this.state !== 'active') return;
  this.elapsed += dt;

  var stage = this.def.stages[this.stageIndex];
  if (!stage) return;
  var step = stage.steps[this.stepIndex];
  if (!step) return;

  if (step.type === 'reach') {
    var dx = (ctx.x - step.x), dz = (ctx.z - step.z);
    if (Math.sqrt(dx * dx + dz * dz) <= (step.radius || 5)) this._stepDone(false);

  } else if (step.type === 'timer') {
    this.stepTimer += dt;
    if (this.stepTimer >= (step.seconds || 1)) this._stepDone(false);

  } else if (step.type === 'custom') {
    if (step.check && step.check(ctx)) this._stepDone(false);

  } else if (step.type === 'waitFor') {
    if (step.check && step.check(ctx)) this._stepDone(false);
  }
};

MissionStateMachine.prototype.progress = function () {
  var stages = this.def.stages.length || 1;
  var inStage = this.stageIndex / stages;
  return Math.min(1, inStage);
};
