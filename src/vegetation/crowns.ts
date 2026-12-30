/**
 * How much sun comes through the crowns to a point (vegetation stream, 2026-12-25). The eye's opening asks whether the ground ahead lies in
 * the sun, with a ray against the buildings; a park's trees were not in it, so under a closed canopy at golden hour the eye stayed shut
 * and the park went black. TreeField registers its trees; no graphics needed.
 *   gi.sunAt = (x, y, z, d) => physics.ray(...) === null && crownLight(x, y, z, d) > 0.4;
 */
export interface Crown { x: number; y: number; z: number; /** half width and half height */ r: number; h: number }
/** a plane's crown stops about this share of the sun on a middling path (measured on the leaf meshes: 57%) */
const STOPS = 0.57;
let crowns: Crown[] = []; const G = 16; let grid = new Map<string, Crown[]>();
export function setCrowns(list: Crown[]) { crowns = list; grid = new Map(); for (const c of list) { const k = `${Math.floor(c.x / G)},${Math.floor(c.z / G)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(c); } }
/** 1: open sky toward the sun .. 0: none of it. d: unit vector to the sun */
export function crownLight(x: number, y: number, z: number, d: { x: number; y: number; z: number }): number {
  if (!crowns.length || d.y < 0.02) return 1;
  const flat = Math.hypot(d.x, d.z), far = Math.min(90, (24 / d.y) * flat); let T = 1; const seen = new Set<Crown>();
  for (let s = 0; s <= far + G; s += G * 0.6) {
    const gx = Math.floor((x + (flat ? d.x / flat : 0) * s) / G), gz = Math.floor((z + (flat ? d.z / flat : 0) * s) / G);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of grid.get(`${gx + i},${gz + j}`) ?? []) {
      if (seen.has(c)) continue; seen.add(c);
      // the ray through an ellipsoid: length of its path inside, against the full height of the crown
      const ox = (x - c.x) / c.r, oy = (y - c.y) / c.h, oz = (z - c.z) / c.r, dx = d.x / c.r, dy = d.y / c.h, dz = d.z / c.r, a = dx * dx + dy * dy + dz * dz, b = ox * dx + oy * dy + oz * dz, q = b * b - a * (ox * ox + oy * oy + oz * oz - 1);
      if (q <= 0) continue; const t1 = (-b + Math.sqrt(q)) / a, t0 = Math.max(0, (-b - Math.sqrt(q)) / a); if (t1 <= 0) continue;
      T *= Math.pow(1 - STOPS, (t1 - t0) / (c.h * 1.4)); if (T < 0.02) return T;
    }
  }
  return T;
}
