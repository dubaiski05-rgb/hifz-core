import { createPlan, decideFinish, getProgress } from '@dubaiski05-rgb/hifz-core';

const plan = createPlan({ surah: 1, toAyah: 3, repeatEachAyah: 2, repeatRange: 2 });
let index = 0;
let serial = 0;

// Simulate one ended event per play. In a real player, keep the same request ID
// with its callback, even when two consecutive steps have the same ayah key.
while (true) {
  const progress = getProgress(plan, index);
  const { step, current, total } = progress;
  const requestId = `play-${++serial}`;
  console.log(`${current}/${total}  ${step.key}  repeat ${step.repeat}  pass ${step.pass}`);

  const decision = decideFinish({ requestId, progress }, { requestId, key: step.key });
  if (decision.action === 'complete') break;
  if (decision.action !== 'advance') throw new Error('Unexpected playback event');
  index = decision.nextIndex;
}
