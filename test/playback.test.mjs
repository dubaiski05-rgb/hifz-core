import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlan, decideFinish, getProgress, highlightedAyah } from '../dist/index.js';

const plan = createPlan({ surah: 1, toAyah: 3, repeatEachAyah: 2, repeatRange: 2 });
const event = { requestId: 'play-1', key: '1:1' };
const active = { progress: getProgress(plan, 0), requestId: event.requestId };

test('progress reports the current position, including the final step', () => {
  for (let i = 0; i < plan.totalSteps; i++) {
    assert.deepEqual(getProgress(plan, i), {
      step: plan.at(i), current: i + 1, total: 12, nextIndex: i < 11 ? i + 1 : null,
    });
  }
  for (const index of [-1, 0.3, 12, NaN]) assert.equal(getProgress(plan, index), null);
});

test('saved configuration and cursor resume on the same pass', () => {
  const saved = JSON.stringify({ config: plan.config, cursor: 9 });
  const { config, cursor } = JSON.parse(saved);
  assert.deepEqual(getProgress(createPlan(config), cursor), getProgress(plan, 9));
});

test('the current key stays highlighted on pause and completion', () => {
  for (const state of ['loading', 'playing', 'paused', 'completed']) {
    assert.equal(highlightedAyah(plan.at(8), state), '1:2');
  }
  for (const state of ['idle', 'error']) assert.equal(highlightedAyah(plan.at(0), state), null);
  assert.equal(highlightedAyah(null, 'playing'), null);
});

test('whole-surah playback never guesses a verse from the recording', () => {
  const recording = createPlan({ mode: 'surah', surah: 112, repeatRange: 2 });
  assert.equal(highlightedAyah(recording.at(0), 'playing'), null);
  const current = { requestId: 'a', progress: getProgress(recording, 1) };
  assert.deepEqual(decideFinish(current, { requestId: 'a', key: '112' }), { action: 'complete' });
});

test('an inactive session leaves normal playback alone', () => {
  assert.deepEqual(decideFinish(null, event), { action: 'unhandled' });
});

test('a late callback cannot skip another repetition of the same key', () => {
  const next = { requestId: 'play-2', progress: getProgress(plan, 1) };
  assert.equal(next.progress.step.key, event.key);
  assert.deepEqual(decideFinish(next, event), { action: 'ignore', reason: 'stale' });
});

test('an empty request ID is never accepted', () => {
  const missing = { ...active, requestId: '' };
  assert.deepEqual(decideFinish(missing, { ...event, requestId: '' }), {
    action: 'ignore', reason: 'stale',
  });
});

test('a callback for a different key is ignored', () => {
  assert.deepEqual(decideFinish(active, { ...event, key: '1:2' }), {
    action: 'ignore', reason: 'mismatch',
  });
});

test('only the final matching event completes a session', () => {
  for (const step of plan) {
    const progress = getProgress(plan, step.index);
    const requestId = String(step.index);
    const decision = decideFinish({ progress, requestId }, { requestId, key: step.key });
    assert.deepEqual(decision, step.index === 11
      ? { action: 'complete' }
      : { action: 'advance', nextIndex: step.index + 1 });
  }
});
