import assert from 'node:assert/strict';
import test from 'node:test';
import { getAyahCount } from '../dist/index.js';

test('surah numbers are one-based, including the shortest and longest surahs', () => {
  for (const [surah, count] of [[1, 7], [2, 286], [9, 129], [36, 83], [108, 3], [112, 4], [114, 6]]) {
    assert.equal(getAyahCount(surah), count, `surah ${surah}`);
  }
});

test('all 114 surahs have a positive integer count summing to 6,236', () => {
  let total = 0;
  for (let surah = 1; surah <= 114; surah++) {
    const count = getAyahCount(surah);
    assert.ok(Number.isInteger(count) && count > 0, `surah ${surah}`);
    total += count;
  }
  assert.equal(total, 6236);
});

test('invalid surah numbers raise RangeError without coercion', () => {
  for (const value of [-1, 0, 115, 1.5, NaN, Infinity, '2', true, null, undefined]) {
    assert.throws(() => getAyahCount(value), RangeError, String(value));
  }
});
