# Hifz Core

Plan Quran memorization sessions in TypeScript or JavaScript. Repeat each ayah a few times, then return to the start of the selected range. A player can ask for any step, display progress, and handle delayed playback events.

**Runs offline · No runtime dependencies · ES modules · TypeScript declarations**

[Download the offline demo](https://github.com/dubaiski05-rgb/hifz-core/releases/download/v0.1.0/hifz-core.html) · [Русское руководство](docs/ru.md) · [Player integration](docs/playback.md) · [Working example](examples/session.mjs)

## How repetition works

Suppose a learner selects the first three ayahs of Surah 1, repeats each twice and makes two passes.

```text
             Ayah 1     Ayah 2     Ayah 3
Pass 1       1:1  1:1   1:2  1:2   1:3  1:3
Pass 2       1:1  1:1   1:2  1:2   1:3  1:3
             ↑
             Step 7 starts the second pass
```

```js
import { createPlan, getProgress } from '@dubaiski05-rgb/hifz-core';

const plan = createPlan({
  surah: 1,
  fromAyah: 1,
  toAyah: 3,
  repeatEachAyah: 2,
  repeatRange: 2,
});

console.log(plan.totalSteps);            // 12
console.log(plan.at(6).key);             // '1:1'
console.log(getProgress(plan, 6).current); // 7

for (const step of plan) {
  console.log(step.key, step.repeat, step.pass);
}
```

Use the zero-based **index** to remember a position. The same ayah key appears at several positions in a session.

## Try it locally

Use Node.js 22 or 24 and npm. From the repository root, run

```sh
npm ci
npm run example
npm run demo
```

Open the loopback address printed by the demo. To get one file that also works offline, run `npm run demo:build` and open `artifacts/hifz-core.html`.

## Use the library in another project

Download the [package archive for version 0.1.0](https://github.com/dubaiski05-rgb/hifz-core/releases/download/v0.1.0/dubaiski05-rgb-hifz-core-0.1.0.tgz) or build it from this checkout with `npm ci` followed by `npm pack`. Copy the archive into your app and run the following command from that app.

```sh
npm install ./dubaiski05-rgb-hifz-core-0.1.0.tgz
```

Use the package name in the example above. The archive contains JavaScript, declarations, the package manifest, a runnable example, the license and documentation. No registry release is required.

## Choose a playback unit

```js
// One ayah, five times.
const single = createPlan({ surah: 2, fromAyah: 255, toAyah: 255, repeatEachAyah: 5 });

// Each individual ayah of Surah 112, in sequence, for three passes.
const verses = createPlan({ surah: 112, repeatRange: 3 }); // 12 steps

// One continuous recording of Surah 112 for each pass.
const tracks = createPlan({ mode: 'surah', surah: 112, repeatRange: 3 }); // 3 steps
```

| Option | Meaning | Default |
| --- | --- | --- |
| `surah` | Integer from 1 to 114 | Required |
| `mode` | `'ayah'` for individual ayahs or `'surah'` for a continuous recording | `'ayah'` |
| `fromAyah`, `toAyah` | Inclusive bounds in the same surah | First and last ayah |
| `repeatEachAyah` | Consecutive plays per ayah, 1–20 | 1 |
| `repeatRange` | Number of passes including the first, 1–20 | 1 |

Surah mode accepts no ayah bounds or per-ayah repeat count. Numeric fields require integers. Invalid numeric values throw `RangeError`. Invalid modes and conflicting options throw `TypeError`.

## Read a plan

- `createPlan(options)` returns a frozen, reusable iterable. Both construction and `plan.at(index)` use constant time and space. The longest plan contains 114,400 steps. Iterating all steps takes time proportional to the plan length.
- `plan.config` contains the resolved options. Save it with the cursor, then call `createPlan(saved.config)` to restore the plan.
- `plan.at(index)` returns a frozen step or `null` for invalid indices, including negative numbers. A step has `index`, `kind`, `key`, `surah`, `ayah`, `repeat`, `repeatTotal`, `pass` and `passTotal`. Repeats and passes start at 1.
- An ayah step has a key such as `'2:255'`. A continuous recording uses a key such as `'112'`, with `ayah: null` and a repeat counter of 1. Its pass counter identifies the current play.
- `getAyahCount(surah)` returns the number of ayahs in that surah.
- `getProgress(plan, index)` returns `{ step, current, total, nextIndex }` or `null`. The current position starts at 1. On the last step, `nextIndex` is `null`.
- `highlightedAyah(step, status)` and `decideFinish(active, event)` help a player handle highlighting and delayed callbacks. See the [integration guide](docs/playback.md).

## Scope and origin

Hifz Core grew out of the repetition logic of a Quran reader. Its public API separates the order of practice from the app's player, storage and interface. The package uses one numeric table of 114 ayah counts (6,236 ayahs), checked against the [chapter metadata from Quran.com](https://api.quran.com/api/v4/chapters). Each plan stays within one surah.

The host app supplies its own text, recordings, alignment and playback. The library stores no personal information and makes no network requests.

## Development

Run `npm run check` to type-check, execute the tests and example, and install the packed archive into a temporary consumer project. The final install uses npm's offline mode. Run `npm run check:ranges` for a separate check covering all 333,667 contiguous ranges at one repeat and one pass, plus repeated selections. See [Contributing](CONTRIBUTING.md) and [Changelog](CHANGELOG.md).

[MIT license](LICENSE)
