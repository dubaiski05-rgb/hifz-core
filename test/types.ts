import { createPlan, decideFinish, getProgress, highlightedAyah } from '../src/index.js';
import type { Plan, PlanOptions, Step } from '../src/index.js';

const options: PlanOptions = { surah: 1, repeatEachAyah: 2 };
const plan: Plan = createPlan(options);
const step: Step | null = plan.at(0);
if (step?.kind === 'ayah') step.ayah.toFixed();
if (step?.kind === 'surah') {
  // @ts-expect-error a whole recording has no ayah number
  step.ayah.toFixed();
}
const progress = getProgress(createPlan(plan.config), 0);
if (progress) {
  const decision = decideFinish(
    { requestId: 'one', progress }, { requestId: 'one', key: progress.step.key },
  );
  if (decision.action === 'advance') plan.at(decision.nextIndex);
}
highlightedAyah(step, 'paused');
createPlan({ mode: 'surah', surah: 112, repeatRange: 2 });
// @ts-expect-error whole-surah mode has no ayah bounds
createPlan({ mode: 'surah', surah: 1, toAyah: 2 });
// @ts-expect-error a surah number is required
createPlan({ repeatRange: 2 });
// @ts-expect-error steps cannot be mutated
if (step) step.index = 4;
// @ts-expect-error configuration is immutable
plan.config.surah = 5;
