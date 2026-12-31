import type { Plan, Step } from './plan.js';

export interface Progress {
  readonly step: Step;
  /** One-based position of the current step, suitable for a display. */
  readonly current: number;
  readonly total: number;
  readonly nextIndex: number | null;
}

/** The last step is still current until its finish event arrives. */
export function getProgress(plan: Plan, index: number): Progress | null {
  const step = plan.at(index);
  if (!step) return null;
  const current = index + 1;
  const total = plan.totalSteps;
  return { step, current, total, nextIndex: current < total ? current : null };
}

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'completed' | 'error';

/** Whole-surah recordings require timing information from the player. */
export function highlightedAyah(step: Step | null, status: PlaybackStatus): string | null {
  if (step?.kind !== 'ayah') return null;
  switch (status) {
    case 'loading':
    case 'playing':
    case 'paused':
    case 'completed':
      return step.key;
    default:
      return null;
  }
}

/** Give each play request a unique ID, including repeats of the same key. */
export interface PlaybackEvent {
  readonly requestId: string;
  readonly key: string;
}

export type FinishDecision =
  | { readonly action: 'unhandled' }
  | { readonly action: 'ignore'; readonly reason: 'stale' | 'mismatch' }
  | { readonly action: 'advance'; readonly nextIndex: number }
  | { readonly action: 'complete' };

/**
 * Decide how to handle an ended event. Pass null when no session is active.
 * Only 'unhandled' should fall through to the player's normal advance logic.
 * The caller owns request IDs and must retire the current ID on success.
 */
export function decideFinish(
  active: { readonly progress: Progress; readonly requestId: string } | null,
  event: PlaybackEvent,
): FinishDecision {
  if (active === null) return { action: 'unhandled' };
  if (!active.requestId || active.requestId !== event.requestId) {
    return { action: 'ignore', reason: 'stale' };
  }
  const { step, nextIndex } = active.progress;
  if (step.key !== event.key) return { action: 'ignore', reason: 'mismatch' };
  return nextIndex === null ? { action: 'complete' } : { action: 'advance', nextIndex };
}
