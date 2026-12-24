/** The city's trees as the shot checks see them: a trunk, and a crown the lens must not enter nor look through. From parks.json (x, z, height, radius). */
export type V3 = [number, number, number];
export type Tree = readonly number[];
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
