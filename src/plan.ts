import { getAyahCount, integerIn } from './counts.js';

type CommonOptions = {
  /** One-based surah number, 1–114. */
  readonly surah: number;
  /** Number of passes over the selection, 1–20. Defaults to 1. */
  readonly repeatRange?: number;
};

export type AyahOptions = CommonOptions & {
  readonly mode?: 'ayah';
  /** First included ayah. Defaults to 1. */
  readonly fromAyah?: number;
  /** Last included ayah. Defaults to the last ayah of the surah. */
  readonly toAyah?: number;
  /** Consecutive plays of each ayah per pass, 1–20. Defaults to 1. */
  readonly repeatEachAyah?: number;
};

export type SurahOptions = CommonOptions & {
  /** Each pass plays one uninterrupted surah recording. */
  readonly mode: 'surah';
  readonly fromAyah?: never;
  readonly toAyah?: never;
  readonly repeatEachAyah?: never;
};

export type PlanOptions = AyahOptions | SurahOptions;
export type PlanConfig = Required<AyahOptions> | {
  readonly mode: 'surah';
  readonly surah: number;
  readonly repeatRange: number;
};

type Position = {
  /** Zero-based position. All other counters start at one. */
  readonly index: number;
  readonly surah: number;
  readonly repeat: number;
  readonly repeatTotal: number;
  readonly pass: number;
  readonly passTotal: number;
};

export type Step = Position & (
  | { readonly kind: 'ayah'; readonly key: string; readonly ayah: number }
  | { readonly kind: 'surah'; readonly key: string; readonly ayah: null }
);

export interface Plan extends Iterable<Step> {
  /** Normalized options. Store this object and a cursor to resume later. */
  readonly config: PlanConfig;
  readonly totalSteps: number;
  /** Get a step by zero-based position. Invalid positions return null. */
  readonly at: (index: number) => Step | null;
}

function normalize(options: PlanOptions): PlanConfig {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('Expected a plan options object');
  }

  const { mode = 'ayah', surah, repeatRange = 1 } = options;
  const count = getAyahCount(surah);
  integerIn(repeatRange, 'repeatRange', 1, 20);

  if (mode === 'surah') {
    if (options.fromAyah !== undefined || options.toAyah !== undefined ||
        options.repeatEachAyah !== undefined) {
      throw new TypeError('Surah mode accepts only surah, mode and repeatRange');
    }
    return Object.freeze({ mode, surah, repeatRange });
  }
  if (mode !== 'ayah') throw new TypeError("mode must be 'ayah' or 'surah'");

  const { fromAyah = 1, toAyah = count, repeatEachAyah = 1 } = options;
  integerIn(fromAyah, 'fromAyah', 1, count);
  integerIn(toAyah, 'toAyah', fromAyah, count);
  integerIn(repeatEachAyah, 'repeatEachAyah', 1, 20);
  return Object.freeze({ mode, surah, fromAyah, toAyah, repeatEachAyah, repeatRange });
}

/**
 * Construct a reusable, immutable plan. Looking up one step takes constant
 * time and space even for a long surah with both repeats set to 20.
 */
export function createPlan(options: PlanOptions): Plan {
  const config = normalize(options);
  const { surah, repeatRange: passTotal } = config;
  const repeatTotal = config.mode === 'ayah' ? config.repeatEachAyah : 1;
  const width = config.mode === 'ayah' ? config.toAyah - config.fromAyah + 1 : 1;
  const stepsPerPass = width * repeatTotal;
  const totalSteps = stepsPerPass * passTotal;

  function stepAt(index: number): Step {
    const pass = Math.floor(index / stepsPerPass) + 1;
    const repeat = (index % repeatTotal) + 1;
    const position = { index, surah, repeat, repeatTotal, pass, passTotal };
    if (config.mode === 'surah') {
      return Object.freeze({ ...position, kind: 'surah', key: String(surah), ayah: null });
    }
    const ayah = config.fromAyah + Math.floor((index % stepsPerPass) / repeatTotal);
    return Object.freeze({ ...position, kind: 'ayah', key: `${surah}:${ayah}`, ayah });
  }

  return Object.freeze({
    config,
    totalSteps,
    at(index: number) {
      return Number.isInteger(index) && index >= 0 && index < totalSteps ? stepAt(index) : null;
    },
    *[Symbol.iterator]() {
      for (let index = 0; index < totalSteps; index++) yield stepAt(index);
    },
  });
}
