# Integrating a player

A **step** describes what to play. A **request ID** identifies one attempt to play it. Consecutive steps may have the same key. If a player retries a step or replays an ayah, give every attempt a fresh ID and capture it in the callback.

## Example controller

The host supplies a player with two operations. Its `play(key, onEnded)` starts one recording and calls `onEnded` when it finishes. Its `pause()` stops playback. Use a single controller instance for the lifetime of those callbacks.

```js
import { createPlan, decideFinish, getProgress } from '@dubaiski05-rgb/hifz-core';

export function practice(player, options, onComplete) {
  const plan = createPlan(options);
  let serial = 0;
  let active = null;

  function start(index = 0) {
    const progress = getProgress(plan, index);
    if (!progress) throw new RangeError('Invalid step index');

    const requestId = String(++serial);
    const key = progress.step.key;
    active = { requestId, progress };
    player.play(key, () => {
      const result = decideFinish(active, { requestId, key });
      if (result.action === 'ignore' || result.action === 'unhandled') return;

      // Retire this request before touching the player, even if pause emits an event.
      active = null;
      player.pause();
      if (result.action === 'advance') start(result.nextIndex);
      else onComplete();
    });
  }

  return {
    start,
    stop() {
      active = null;
      player.pause();
    },
  };
}
```

This example registers callbacks for practice recordings only. With a shared player event handler, delegate `unhandled` events to the normal player only when they belong to the normal queue. Remove stale listeners when switching queues. The host controls cancellation, errors, persistence and recording availability.

| Decision | When it occurs | What the host should do |
| --- | --- | --- |
| `unhandled` | Active request is null | Leave practice state alone |
| `ignore` | Empty or stale ID, or mismatched key | Discard this callback |
| `advance` | Matching completion with another step | Retire the request and play `nextIndex` |
| `complete` | Matching completion of the final step | Retire the request and finish the session |

The helper is stateless. Reusing an active request after completion can accept a duplicate event. Record or clear the decision before starting asynchronous work.

## Highlighting

For individual ayahs, `highlightedAyah(step, status)` returns the current key during `loading`, `playing`, `paused` and `completed`. It returns `null` for `idle`, `error`, a missing step or a continuous recording. A whole-surah step has no verse timings.

## Saving a position

```js
const saved = JSON.stringify({ config: plan.config, index: progress.step.index });
const restored = JSON.parse(saved);
const resumed = getProgress(createPlan(restored.config), restored.index);
```

Validate stored input and handle malformed JSON or plan options. A null progress result means the cursor falls outside the plan. Starting the last step and finishing it are separate events.
