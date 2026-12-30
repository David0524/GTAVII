/**
 * Bryant Park as it stood in 1974 (vegetation stream, 2026-12-24): the 1934 formal plan, forty years on and neglected. An open lawn,
 * double rows of tall London planes down its north and south sides, and overgrown hedges on three sides that hid it from the
 * street (Bryant Park Corporation, SAH Archipedia and NYPL accounts agree on lawn, plane promenades, hedge and fence). The
 * pipeline scatters trees over any park at random; here they are replanted at load, so the map data stays as it is.
 * ?vegbryantold: the scattered trees.
 */
const BOX = { x0: -296, x1: -150, z0: -1494, z1: -1428 }; // every park tree inside belongs to the lawn
const ROWS = [-1487.2, -1481.4, -1451.4, -1445.6], X0 = -266, X1 = -200, STEP = 7.8;
const OLD = typeof location !== 'undefined' && location.search.includes('vegbryantold');
const rnd = (a: number, b: number) => { let h = Math.imul(a + 4099, 0x27d4eb2d) ^ Math.imul(b + 131, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** parks.json trees [x, z, h, r, kind, flag] with Bryant Park's replanted; everything else is passed through untouched */
export function plantBryant(trees: number[][]): number[][] {
  if (OLD) return trees;
  const out = trees.filter(([x, z, h]) => h < 13 || x < BOX.x0 || x > BOX.x1 || z < BOX.z0 || z > BOX.z1);
  if (out.length === trees.length) return out; // another map
  ROWS.forEach((z, j) => {
    for (let i = 0, x = X0 + (j % 2) * STEP * 0.5; x <= X1; i++, x += STEP) {
      if (rnd(i, j * 7 + 1) < 0.07) continue; // lost and never replaced
      const a = rnd(i, j * 7 + 2);
      out.push([+(x + (rnd(i, j * 7 + 3) - 0.5) * 0.5).toFixed(2), +(z + (rnd(i, j * 7 + 4) - 0.5) * 0.5).toFixed(2), 18.5 + a * 3.5, 5.4 + a, 0, 0]);
    }
  });
  return out;
}

/** hedge lines [x, z, x, z] on the lawn's north, west and south, outside the tree rows, with a gap in the middle of each to walk in
 *  (the east side, toward the library, was open) */
export const BRYANT_HEDGES: number[][] = OLD ? [] : [
  [-272, -1490, -239, -1490], [-231, -1490, -198.5, -1490],
  [-275, -1442.6, -239, -1442.6], [-231, -1442.6, -198.5, -1442.6],
  [-266, -1487.5, -264.2, -1470], [-263, -1461.5, -265, -1453],
];
