import { expect, test } from 'bun:test'

/**
 * Old Buns corrupt QuickJS on x64, so this suite refuses to run on one.
 *
 * The scripts run in QuickJS compiled to wasm, and Bun 1.1.38 - what CI was
 * pinned to - now and then ran that wasm wrongly on x86-64. What came out was
 * down to luck: `Out of bounds memory access`, `call_indirect to a null table
 * entry`, QuickJS's own `ref_count == 0` assertion, a segfault of Bun itself. It
 * landed on whichever test was running, and that test had done nothing wrong.
 *
 * It was not our handles. The first one seen trapped in QuickJS's parser,
 * reading through a pointer its caller had just read through and never
 * reassigned, which correct wasm cannot do. One of the segfaults was in Bun's
 * background wasm compiler thread, where no code of ours runs. With that compiler
 * off it never happened, ARM never showed it, and 1.5.0 did not either: on the workload below
 * 1.1.38 crashed in 4 runs of 36 and 1.5.0 in none of 98. Which release in
 * between fixed it is not known, only that 1.2.3 had not.
 *
 * So this fails every time on a Bun that has the fault, and says why, rather
 * than once in a hundred runs with a stack full of numbers.
 *
 * To put the question to another version, on x64 Linux, run the files that use
 * QuickJS (`grep -l quickjs-wasmfile`) about a hundred times, three at once,
 * with these set to make functions compile early:
 *
 *     BUN_JSC_thresholdForBBQOptimizeAfterWarmUp=10
 *     BUN_JSC_thresholdForBBQOptimizeSoon=5
 */
const KNOWN_GOOD = '>=1.5.0'

test.if(process.arch === 'x64')(`QuickJS needs Bun ${KNOWN_GOOD} on x64`, () => {
  expect(Bun.semver.satisfies(Bun.version, KNOWN_GOOD)).toBe(true)
})
