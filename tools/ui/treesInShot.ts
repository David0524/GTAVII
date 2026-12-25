/** The city's trees as the shot checks see them: a trunk, and a crown the lens must not enter nor look through. From parks.json (x, z, height, radius). */
import { speciesByKind } from '../../src/vegetation/gen/species'; import { streetPlan } from '../../src/vegetation/streetPlan';
const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; // TreeField's own
export type V3 = [number, number, number];
export type Tree = readonly number[];
/** as the game draws them, not as the city file plans them: a park's veterans stand a third taller and crowns spread far past the file's radius
 *  (src/vegetation/TreeField.ts; the opening's lens flew into one at 9 m from a trunk whose file said 5). Street trees go by streetPlan. */
export function asDrawn(trees: readonly Tree[]): Tree[] {
  const park = trees.filter((t) => t[2] >= 13).map(([x, z, h, r, kind]) => {
    const sp = speciesByKind(kind), a = hash1(x * 29, z * 31), age = a > 0.9 ? 1.28 + (a - 0.9) * 1.5 : a < 0.25 ? 0.62 + a * 0.4 : 0.9 + (a - 0.25) * 0.25, s = (h / sp.H) * age, want = r / (sp.crownWidth * sp.H * s);
    const sw = s * Math.max(0.82, Math.min(1.18, 1 + (want - 1) * 0.5)) * (a > 0.9 ? 1.15 : 1) * (a >= 0.25 ? 1.12 : 1); return [x, z, sp.H * s, sp.crownWidth * sp.H * sw, kind];
  });
  return [...park, ...streetPlan(trees as number[][]).filter((p) => p.state !== 'gone' && p.state !== 'empty' && p.state !== 'dead').map((p) => [p.x, p.z, p.h, p.r, p.kind])];
}
const CROWN = { mid: 0.64, half: 0.4, wide: 0.92 };
/** Is the point inside a crown (or a hand's breadth from it)? */
export function inCrown(p: V3, trees: readonly Tree[], ground: (x: number, z: number) => number, slack = 0.4): Tree | null {
  for (const t of trees) {
    const r = t[3] * CROWN.wide + slack, dx = p[0] - t[0], dz = p[2] - t[1]; if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
    const y = p[1] - ground(t[0], t[1]); if (Math.hypot(dx, dz) < 0.6 && y < t[2] * 0.6) return t;
    if ((dx * dx + dz * dz) / (r * r) + ((y - t[2] * CROWN.mid) / (t[2] * CROWN.half + slack)) ** 2 < 1) return t;
  }
  return null;
}
/** Metres of leaves between two points: past about 2 m nothing shows through. */
export function leavesBetween(a: V3, b: V3, trees: readonly Tree[], ground: (x: number, z: number) => number): number {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(L / 0.5)); let m = 0;
  const near = trees.filter((t) => { const u = Math.max(0, Math.min(1, ((t[0] - a[0]) * (b[0] - a[0]) + (t[1] - a[2]) * (b[2] - a[2])) / Math.max(1e-6, (b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2))); return Math.hypot(a[0] + (b[0] - a[0]) * u - t[0], a[2] + (b[2] - a[2]) * u - t[1]) < t[3] + 1; });
  if (near.length) for (let i = 1; i < n; i++) { const u = i / n; if (inCrown([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], near, ground, 0)) m += L / n; }
  return m;
}
