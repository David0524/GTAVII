/**
 * Street trees of a broke city (vegetation stream, 2026-12-23). parks.json gives every sidewalk pit a healthy 7-11 m tree; by 1974
 * many had died of salt, gas, dogs and drought, and the city replaced few. Each pit gets a state from its own position, so every
 * tier, tool and session sees the same street:
 *   gone    paved over: no pit, no tree          empty   the pit is left: dirt, weeds, litter
 *   dead    bare limbs, still standing           young   a recent replacement, 5-7 m, tied between two stakes
 *   tired   an older tree: shorter than the data, narrow crown
 * Park trees (13 m and up) are not touched. ?vegstreetold: as the data has them.
 */
export type StreetState = 'gone' | 'empty' | 'dead' | 'young' | 'tired';
/** [x, z, height, crownRadius, kind, guard flag] */
export interface Pit { x: number; z: number; guard: boolean; state: StreetState; /** height and crown radius (m) of the tree that stands, if any */ h: number; r: number; kind: number }
export const isStreetTree = (h: number) => h < 13;
const SHARE: [StreetState, number][] = [['gone', 0.16], ['empty', 0.1], ['dead', 0.08], ['young', 0.24], ['tired', 0.42]];
const rnd = (a: number, b: number, k: number) => { let h = Math.imul(Math.round(a * 10) + k * 7919, 0x27d4eb2d) ^ Math.imul(Math.round(b * 10) - k * 104729, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

/** stretches of sidewalk photographs show without a tree or a pit: [x0, x1, z0, z1]. W 34th, south side, Sixth to Seventh: fifteen house photographs of the 1980s (building research 2, 2026-12-31) */
const BARE: number[][] = [[-560, -400, -912, -888]];

export function streetPlan(trees: number[][]): Pit[] {
  const old = typeof location !== 'undefined' && location.search.includes('vegstreetold');
  return trees.filter((t) => isStreetTree(t[2]) && !BARE.some(([a, b, c, d]) => t[0] > a && t[0] < b && t[1] > c && t[1] < d)).map(([x, z, h, r, kind, flag, keep]) => {
    if (keep) return { x, z, guard: false, state: 'tired' as const, h, r, kind }; // placed by hand (squares.ts)
    let u = rnd(x, z, 1), state: StreetState = 'tired'; for (const [s, p] of SHARE) { if (u < p) { state = s; break; } u -= p; }
    if (old) return { x, z, guard: !!flag, state: 'tired' as const, h, r, kind };
    const v = rnd(x, z, 2), w = rnd(x, z, 3);
    if (state === 'young') return { x, z, guard: !!flag && w < 0.6, state, h: 5.2 + v * 1.6, r: 1.0 + w * 0.5, kind };
    if (state === 'dead') return { x, z, guard: !!flag, state, h: h * (0.6 + v * 0.25), r: r * 0.7, kind };
    return { x, z, guard: !!flag, state, h: h * (0.74 + v * 0.26), r: r * (0.62 + w * 0.3), kind };
  });
}
