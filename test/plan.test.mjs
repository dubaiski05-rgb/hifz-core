import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlan, getAyahCount } from '../dist/index.js';

test('by default, each ayah in a surah plays once in order', () => {
  for (let surah = 1; surah <= 114; surah++) {
    const plan = createPlan({ surah });
    const count = getAyahCount(surah);
    assert.equal(plan.config.mode, 'ayah');
    assert.equal(plan.totalSteps, count);
    assert.equal(plan.at(0).key, `${surah}:1`);
    assert.equal(plan.at(count - 1).key, `${surah}:${count}`);
    assert.equal(plan.at(count), null);
  }
});

test('omitted bounds default independently to the first and last ayahs', () => {
  const keys = (options) => Array.from(createPlan(options), (step) => step.key);
  assert.deepEqual(keys({ surah: 112, fromAyah: 3 }), ['112:3', '112:4']);
  assert.deepEqual(keys({ surah: 112, toAyah: 2 }), ['112:1', '112:2']);
});

test('equal bounds select one ayah, even inside a long surah', () => {
  const plan = createPlan({ surah: 2, fromAyah: 255, toAyah: 255, repeatEachAyah: 5 });
  assert.equal(plan.totalSteps, 5);
  assert.deepEqual(Array.from(plan, (step) => step.key), Array(5).fill('2:255'));
  assert.deepEqual(Array.from(plan, (step) => step.repeat), [1, 2, 3, 4, 5]);
});

test('repeating three ayahs twice, then repeating the range, gives twelve steps', () => {
  const plan = createPlan({ surah: 1, fromAyah: 1, toAyah: 3, repeatEachAyah: 2, repeatRange: 2 });
  assert.equal(plan.totalSteps, 12);
  assert.deepEqual(Array.from(plan, (step) => step.ayah), [1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3]);
  assert.equal(plan.at(5).pass, 1);
  assert.equal(plan.at(6).pass, 2);
  assert.equal(plan.at(6).repeat, 1);
});

test('iteration and random access agree with nested passes, ayahs and repeats', () => {
  // Distinct counts and a nonzero offset catch swapped counters and off-by-one errors.
  const plan = createPlan({ mode: 'ayah', surah: 1, fromAyah: 4, toAyah: 7, repeatEachAyah: 3, repeatRange: 2 });
  const steps = Array.from(plan);
  let index = 0;
  for (let pass = 1; pass <= 2; pass++) {
    for (let ayah = 4; ayah <= 7; ayah++) {
      for (let repeat = 1; repeat <= 3; repeat++) {
        assert.deepEqual(steps[index], {
          index, kind: 'ayah', key: `1:${ayah}`, surah: 1, ayah,
          repeat, repeatTotal: 3, pass, passTotal: 2,
        });
        assert.deepEqual(plan.at(index), steps[index]);
        index++;
      }
    }
  }
  assert.equal(steps.length, index);
  assert.equal(plan.totalSteps, index);
});

test('whole-surah playback emits one step per pass, with no individual ayah', () => {
  const plan = createPlan({ mode: 'surah', surah: 112, repeatRange: 3 });
  assert.equal(plan.totalSteps, 3);
  assert.deepEqual(Array.from(plan, (step) => step.pass), [1, 2, 3]);
  assert.deepEqual(plan.at(2), {
    index: 2, kind: 'surah', key: '112', surah: 112, ayah: null,
    repeat: 1, repeatTotal: 1, pass: 3, passTotal: 3,
  });
  assert.equal(plan.at(3), null);
  assert.equal(createPlan({ mode: 'surah', surah: 112 }).totalSteps, 1);
  assert.equal(createPlan({ surah: 112, repeatEachAyah: 2 }).totalSteps, 8);
});

test('the largest plan supports direct access across pass boundaries', () => {
  const plan = createPlan({ surah: 2, repeatEachAyah: 20, repeatRange: 20 });
  assert.equal(plan.totalSteps, 114400);
  assert.equal(plan.at(5720).key, '2:1');
  assert.equal(plan.at(5720).pass, 2);
  const last = plan.at(plan.totalSteps - 1);
  assert.equal(last.key, '2:286');
  assert.equal(last.repeat, 20);
  assert.equal(last.pass, 20);
});

test('invalid step indices return null, including negative indices', () => {
  const plan = createPlan({ surah: 1 });
  for (const index of [-1, 7, 0.5, NaN, Infinity, '1', null, undefined]) {
    assert.equal(plan.at(index), null, String(index));
  }
});

test('plans have independent cursors and preserve their original settings', () => {
  const input = { surah: 112, repeatRange: 2 };
  const plan = createPlan(input);
  input.surah = 1;
  assert.ok(Object.isFrozen(plan));
  assert.ok(Object.isFrozen(plan.config));
  assert.ok(Object.isFrozen(plan.at(0)));
  assert.equal(plan.config.surah, 112);
  assert.equal(plan.at(0).key, '112:1');
  const cursor = plan[Symbol.iterator]();
  assert.equal(cursor.next().value.index, 0);
  assert.equal(plan[Symbol.iterator]().next().value.index, 0);
  assert.equal(cursor.next().value.index, 1);
});

test('construction rejects an invalid surah, mode or inclusive range', () => {
  for (const input of [
    null, undefined, {}, { surah: 0 }, { surah: 115 }, { surah: '1' },
    { surah: 1, mode: 'chapter' }, { surah: 1, fromAyah: 4, toAyah: 3 },
    { surah: 112, toAyah: 5 }, { surah: 114, fromAyah: 7 },
  ]) {
    assert.throws(() => createPlan(input), JSON.stringify(input));
  }
});

test('range and repetition fields only accept positive integers', () => {
  for (const field of ['fromAyah', 'toAyah', 'repeatEachAyah', 'repeatRange']) {
    for (const value of [-1, 0, 1.5, NaN, Infinity, '2', true, null]) {
      assert.throws(() => createPlan({ surah: 1, [field]: value }), `${field} = ${value}`);
    }
  }
  assert.throws(() => createPlan({ surah: 1, repeatEachAyah: 21 }));
  assert.throws(() => createPlan({ surah: 1, repeatRange: 21 }));
  assert.throws(() => createPlan({ mode: 'surah', surah: 1, repeatRange: 21 }));
});

test('whole-surah mode rejects ayah options even if they span the whole surah', () => {
  for (const option of [{ fromAyah: 1 }, { toAyah: 7 }, { repeatEachAyah: 1 }]) {
    assert.throws(() => createPlan({ mode: 'surah', surah: 1, ...option }));
  }
});
