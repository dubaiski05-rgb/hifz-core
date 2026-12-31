import assert from 'node:assert/strict';
import { createPlan, getAyahCount } from '../dist/index.js';

// Independent loop order serves as a reference for the arithmetic in plan.at.
let plans = 0;
let steps = 0;
function verify(surah, fromAyah, toAyah, repeatEachAyah, repeatRange) {
  const plan = createPlan({ surah, fromAyah, toAyah, repeatEachAyah, repeatRange });
  let index = 0;
  for (let pass = 1; pass <= repeatRange; pass++) {
    for (let ayah = fromAyah; ayah <= toAyah; ayah++) {
      for (let repeat = 1; repeat <= repeatEachAyah; repeat++) {
        const step = plan.at(index);
        if (!step || step.ayah !== ayah || step.pass !== pass || step.repeat !== repeat ||
            step.surah !== surah || step.index !== index || step.kind !== 'ayah' ||
            step.repeatTotal !== repeatEachAyah || step.passTotal !== repeatRange) {
          throw new Error(JSON.stringify({ options: plan.config, index, step, ayah, pass, repeat }));
        }
        index++;
      }
    }
  }
  assert.equal(plan.totalSteps, index);
  assert.equal(plan.at(index), null);
  plans++;
  steps += index;
}

for (let surah = 1; surah <= 114; surah++) {
  const count = getAyahCount(surah);
  for (let first = 1; first <= count; first++) {
    for (let last = first; last <= count; last++) verify(surah, first, last, 1, 1);
  }
  // Also cover every pair of repeat counts on a short, offset range.
  for (let each = 1; each <= 20; each++) {
    for (let passes = 1; passes <= 20; passes++) verify(surah, 2, 3, each, passes);
  }
  verify(surah, 1, count, 20, 20);
}
assert.equal(plans, 333667 + 114 * 401);
console.log(`Verified ${plans} plans and ${steps} steps against nested loops.`);
