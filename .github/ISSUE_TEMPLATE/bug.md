---
name: Bug report
about: Report an unexpected step, state transition or demo behavior
---

## What happened?

Include the library version, runtime and the smallest plan that reproduces the problem.

```js
const plan = createPlan({ surah: 1, toAyah: 3, repeatEachAyah: 2 });
console.log(plan.at(2));
```

## Expected and actual behavior

Give the zero-based step index and the expected and actual key, repeat and pass.
For player integrations, include the order of callbacks with invented request IDs.
Please omit personal reading history, audio, private URLs and credentials.
