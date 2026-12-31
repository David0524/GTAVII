/**
 * People and cars in the light of windows and signs. Those lights are wide and stand upright, and so do people: seen from a point, how much of a window somebody
 * covers is the overlap of two upright rectangles. No shadow map, no noise, soft by itself. Pure; tests/blocks.test.ts.
 * The buffer: BLOCK_CELLS squared cells with eight numbers each (-1 none), then two times four numbers a box: x, z, foot, top | the way it points x z, half length, half width
 */
import type { V3 } from './areaLight';
export interface Block { x: number; z: number; y0: number; y1: number; /** unit, along its length */ dx: number; dz: number; long: number; wide: number }
export const BLOCK_CELL = 4, BLOCK_CELLS = 24, BLOCK_SLOTS = 8, BLOCK_MOST = 160, /** a shadow's end, m: a wide light fills it in */ BLOCK_REACH = 5, BLOCK_SIZE = (BLOCK_CELLS * BLOCK_CELLS * 2 + BLOCK_MOST * 2) * 4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 0..1 of an upright light (middle `c`, half sides u and v) that a box hides from p */
export function hiddenShare(b: Block, c: V3, u: V3, v: V3, p: V3): number {
  const cx = c[0] - p[0], cz = c[2] - p[2], d = Math.max(Math.hypot(cx, cz), 0.05), kx = cx / d, kz = cz / d, bx = b.x - p[0], bz = b.z - p[2], w = bx * kx + bz * kz; if (w < 0.03 || w > d - 0.1) return 0;
  // on the body itself, over the shoes: it does not shade its own front
  const lx = Math.abs(bx * b.dx + bz * b.dz), lz = Math.abs(-bx * b.dz + bz * b.dx); if (lx < b.long + 0.15 && lz < b.wide + 0.15 && p[1] > b.y0 + 0.2) return 0;
  const near = Math.max(w - Math.abs(b.dx * kx + b.dz * kz) * b.long - Math.abs(-b.dx * kz + b.dz * kx) * b.wide, 0.05); // its face toward the point is what covers
  const hx = Math.max(Math.abs(-u[0] * kz + u[2] * kx) + Math.abs(-v[0] * kz + v[2] * kx), 0.03) / d, hy = Math.max(Math.abs(u[1]) + Math.abs(v[1]), 0.03) / d, my = (c[1] - p[1]) / d;
  const s = (-bx * kz + bz * kx) / w, hb = (Math.abs(-b.dx * kz + b.dz * kx) * b.long + Math.abs(b.dx * kx + b.dz * kz) * b.wide) / near, lo = (b.y0 - p[1]) / near - my, hi = (b.y1 - p[1]) / near - my;
  const across = clamp((Math.min(hx, s + hb) - Math.max(-hx, s - hb)) / (2 * hx), 0, 1), up = clamp((Math.min(hy, hi) - Math.max(-hy, lo)) / (2 * hy), 0, 1);
  return across * up * (1 - smooth(BLOCK_REACH * 0.6, BLOCK_REACH, Math.max(w - Math.max(b.long, b.wide), 0)));
}
/** fills `out` for a camera at (x, z); nearest boxes first in `blocks` */
export function fillBlocks(blocks: readonly Block[], x: number, z: number, out: Float32Array): { ox: number; oz: number; used: number; crowded: number } {
  const C = BLOCK_CELL, N = BLOCK_CELLS, ox = (Math.floor(x / C) - N / 2) * C, oz = (Math.floor(z / C) - N / 2) * C, used = Math.min(blocks.length, BLOCK_MOST); let crowded = 0; out.fill(-1, 0, N * N * 8);
  for (let q = 0; q < used; q++) { const b = blocks[q], r = Math.max(b.long, b.wide) + BLOCK_REACH; out.set([b.x, b.z, b.y0, b.y1, b.dx, b.dz, b.long, b.wide], (N * N * 2 + q * 2) * 4);
    for (let j = Math.max(0, Math.floor((b.z - r - oz) / C)); j <= Math.min(N - 1, Math.floor((b.z + r - oz) / C)); j++) for (let i = Math.max(0, Math.floor((b.x - r - ox) / C)); i <= Math.min(N - 1, Math.floor((b.x + r - ox) / C)); i++) {
      const fx = Math.max(ox + i * C - b.x, 0, b.x - ox - (i + 1) * C), fz = Math.max(oz + j * C - b.z, 0, b.z - oz - (j + 1) * C); if (fx * fx + fz * fz > r * r) continue;
      const c = (j * N + i) * 8; let k = 0; while (k < 8 && out[c + k] >= 0) k++; if (k < 8) out[c + k] = q; else crowded++; } }
  return { ox, oz, used, crowded };
}
