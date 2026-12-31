# Contributing to Hifz Core

A useful report starts with a short practice routine. Give the surah, inclusive bounds, counts, step index, and the expected and actual key. For whole-surah mode, identify the pass. Use invented callback IDs and leave private listening data out of reports.

## Local development

Use Node.js 22 or 24, then run `npm ci` and `npm run check`. Only the TypeScript compiler is required for development. The tests use the Node test runner.

- `npm test` rebuilds and runs the unit tests.
- `npm run check:ranges` checks every contiguous range at one repeat and one pass. It also checks all 400 count combinations on a two-ayah selection and the maximum plan in every surah.
- `npm run demo` serves the planner on the loopback interface. Restart the server after changing the demo.
- `npm run demo:build` creates a self-contained HTML example.

## Proposing a change

Keep one behavior change per pull request. Include an example that fails before the fix and passes afterwards. For API changes, update the declarations, consumer examples and both language guides. The unit tests in `test/` import the built public entry point.

The library must work without network access, a particular player, a UI framework or user storage. Use numeric fixtures and invented identifiers. Please keep recordings, translations, private assets and user files out of the repository.

## Release checks

Build in a clean checkout, run the checks above, verify the release version and changelog, and inspect `npm pack --dry-run`. Test opening the standalone HTML offline. The CI workflow only verifies the code and builds the demo. Publication is a separate maintainer action.
