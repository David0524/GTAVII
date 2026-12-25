import * as THREE from 'three';
import type { WarmProvider } from './warmup';

/**
 * A warm-up provider whose objects are built once and kept until a pass has really drawn them.
 *
 * Each warm pass asks every provider for its objects. Characters' nine whole people take longer than a pass waits (6 s
 * on a slow machine), so they were built by one pass, thrown away at its cap, and built again by the next one, with a
 * build of their own beside it: three times in one New Game (load reports, 25 Dec). Here the first call builds, and any
 * later one joins that build or gets what it made.
 *
 * A pass that stopped waiting (its signal is aborted by the time the build is in) only lets go of the group; the pass
 * that resumes it takes the same one. The first pass after the title's that had them in time disposes of them when done.
 */
export function keepWarm(build: (g: THREE.Group) => (() => void) | void | Promise<(() => void) | void>): WarmProvider & { builds: number } {
  let kept: { holder: THREE.Group; made: Promise<(() => void) | void> } | null = null;
  const provider = (async (group, { signal, tag }) => {
    if (!kept) {
      const holder = new THREE.Group(); holder.name = 'warm:kept'; provider.builds++;
      const mine = kept = { holder, made: Promise.resolve().then(() => build(holder)) };
      mine.made.catch(() => { if (kept === mine) kept = null; }); // a failed build is tried again by the next pass
    }
    const k = kept, dispose = await k.made;
    if (signal.aborted) return undefined; // too late for this pass: it stays for the one that resumes
    group.add(k.holder);
    // (the title's pass lends them on: the arrival's pass wants the same people minutes or seconds later)
    return () => { k.holder.removeFromParent(); if (tag !== 'title' && kept === k) { kept = null; dispose?.(); } };
  }) as WarmProvider & { builds: number };
  provider.builds = 0;
  return provider;
}
