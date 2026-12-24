/**
 * Surface cells ("surfels") that carry bounced light: every surface in the scene, cut into cells of 1 m near the baked
 * block and 3 m beyond, split by which way the surface faces. A hash over (cell, facing) finds the one a ray hits.
 */
export interface SurfelTable { keys: Int32Array; vals: Int32Array; mask: number; near: number[] }
const NUDGE = 0.06; // m along the normal: a wall lying exactly on a cell border always falls to the same side

const K = [0, 0];
function key(t: { near: number[] }, x: number, y: number, z: number, nx: number, ny: number, nz: number, leaf: boolean) {
  const n = t.near, fine = x > n[0] && x < n[1] && z > n[2] && z < n[3] && y < n[4], s = fine ? 1 : 3;
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
  const f = leaf ? 6 : ay >= ax && ay >= az ? (ny > 0 ? 0 : 1) : ax >= az ? (nx > 0 ? 2 : 3) : nz > 0 ? 4 : 5;
  const i = Math.floor((x + nx * NUDGE) / s) + 4096, j = Math.floor((y + ny * NUDGE) / s) + 64, k = Math.floor((z + nz * NUDGE) / s) + 4096;
  K[0] = (i << 13) | k; K[1] = (j << 5) | (f << 1) | (fine ? 1 : 0) | (1 << 30); return K;
}
const slot = (a: number, b: number, mask: number) => { let h = Math.imul(a, 0x85ebca6b) ^ Math.imul(b, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2d); return (h ^ (h >>> 13)) & mask; };
export function surfelLookup(t: SurfelTable, x: number, y: number, z: number, nx: number, ny: number, nz: number, leaf: boolean, insert = -1): number {
  const [a, b] = key(t, x, y, z, nx, ny, nz, leaf); let h = slot(a, b, t.mask);
  for (;;) {
    const kb = t.keys[h * 2 + 1];
    if (kb === 0) { if (insert < 0) return -4; t.keys[h * 2] = a; t.keys[h * 2 + 1] = b; t.vals[h] = insert; return insert; }
    if (t.keys[h * 2] === a && kb === b) return t.vals[h];
    h = (h + 1) & t.mask;
  }
}
export function makeTable(bits: number, near: number[]): SurfelTable {
  const n = 1 << bits; return { keys: new Int32Array(new SharedArrayBuffer(n * 8)), vals: new Int32Array(new SharedArrayBuffer(n * 4)), mask: n - 1, near };
}
