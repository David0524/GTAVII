/**
 * Main-thread slicing for the staged build (Character.buildSteps, spawnAsync): long builders are generators that yield
 * once SLICE_MS has passed since they last resumed (checked every 128-1024 iterations of their loops, by how costly one is), so no main-thread
 * stage of a spawnAsync runs much past ~8 ms (engine's budget). A sync build runs them straight through (runToEnd): same
 * output either way.
 *
 *   let t0 = performance.now();
 *   for (...) { if ((i & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } ... }
 */
export const SLICE_MS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('slicems') ? +new URLSearchParams(location.search).get('slicems')! : 3;

export function runToEnd<T>(g: Generator<void, T>): T { let r = g.next(); while (!r.done) r = g.next(); return r.value; }

/** The builder step running now (buildAsync reports it with each stage's time: stats.stagesTag) */
export let stageTag = '';
export function tag(s: string) { stageTag = s; }
