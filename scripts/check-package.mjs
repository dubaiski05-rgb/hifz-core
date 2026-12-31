import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this check through npm run check');
const temp = mkdtempSync(join(tmpdir(), 'hifz-package-'));
const run = (args, cwd) => execFileSync(process.execPath, args, { cwd, encoding: 'utf8' });

try {
  const packed = run([npm, 'pack', '--json', '--ignore-scripts', '--pack-destination', temp]);
  const [pkg] = JSON.parse(packed);
  const expected = ['package.json', 'LICENSE', 'README.md', 'CHANGELOG.md',
    'CONTRIBUTING.md', 'docs/ru.md', 'docs/playback.md', 'examples/session.mjs'];
  for (const entry of ['counts', 'plan', 'playback', 'index']) {
    expected.push(`dist/${entry}.js`, `dist/${entry}.d.ts`);
  }
  assert.deepEqual(pkg.files.map(file => file.path).sort(), expected.sort());

  // Test the archive as a consumer, outside the source tree and with no registry access.
  writeFileSync(join(temp, 'package.json'), '{"private":true,"type":"module"}');
  run([npm, 'install', '--offline', '--ignore-scripts', '--no-fund', '--no-audit',
    './' + pkg.filename], temp);
  const consumer = `
    import { createPlan, getProgress } from '@dubaiski05-rgb/hifz-core';
    const plan = createPlan({ surah: 1, toAyah: 3, repeatEachAyah: 2, repeatRange: 2 });
    const final = getProgress(plan, 11);
    if (final?.step.key !== '1:3' || final.nextIndex !== null || final.total !== 12) {
      throw new Error('Incorrect final step');
    }
  `;
  writeFileSync(join(temp, 'consumer.mjs'), consumer);
  writeFileSync(join(temp, 'consumer.mts'), consumer);
  run(['consumer.mjs'], temp);
  run([resolve('node_modules/typescript/bin/tsc'), '--noEmit', '--strict',
    '--module', 'nodenext', '--target', 'es2020', 'consumer.mts'], temp);
  console.log(`Verified ${pkg.filename}: ${pkg.files.length} files, ${pkg.size} bytes, JS and TS passed.`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
