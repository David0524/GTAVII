/** Which fronts stand on another street, behind the block in between: from the sidewalk of W 29th the fronts of W 28th face the camera and are within 90 m, but not one window of theirs
 *  can be seen, and they were drawn in full. Lines of sight from the camera to points along a front's roof line, against the other fronts and side walls as upright screens of their own
 *  height. Pure plan geometry, a few hundred segment tests for a group; ExteriorHeroes asks for one or two groups a frame and shows the far version of those out of sight. */
import { HERO_BUILDINGS, HERO_GROUPS } from './buildings';

/** x0, z0, x1, z1, height over the sidewalk, the group's index */
type Screen = [number, number, number, number, number, number];
interface Own { /** x, z, height, normal */ points: number[][]; near: Screen[] }
/** screens farther than this from both ends of a sight line can't cross it: fronts asked about stand within 90 m */
const REACH = 100, STEP = 6, EYE = 1.7;
let all: { ids: string[]; screens: Screen[][] } | null = null;
const groups = () => {
  if (all) return all; const ids = Object.keys(HERO_GROUPS);
  return (all = { ids, screens: ids.map((id, n) => HERO_GROUPS[id].flatMap((q): Screen[] => { const s = HERO_BUILDINGS[q], up = (s.base ?? 0) + (s.lift ?? 0); if (up || !(s.roofH > 4)) return [];
    return [...s.faces.filter((f) => f.kind !== 'party').map((f): Screen => [f.a[0], f.a[1], f.b[0], f.b[1], s.roofH, n]), ...(s.lots ?? []).filter((w) => w.from < 3).map((w): Screen => [w.a[0], w.a[1], w.b[0], w.b[1], Math.min(s.roofH, w.to ?? s.roofH), n])]; })) });
};
const owned = new Map<string, Own>();
function own(id: string): Own {
  let o = owned.get(id); if (o) return o; const { ids, screens } = groups(), me = ids.indexOf(id), points: number[][] = [];
  for (const q of HERO_GROUPS[id]) { const s = HERO_BUILDINGS[q], h = s.roofH + (s.base ?? 0) + (s.lift ?? 0); if (h < 1.5) continue; for (const f of s.faces) { if (f.kind === 'party') continue; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), n = Math.max(1, Math.ceil(L / STEP)), nx = -(f.b[1] - f.a[1]) / (L || 1), nz = (f.b[0] - f.a[0]) / (L || 1); for (let i = 0; i <= n; i++) { const t = Math.min(0.98, Math.max(0.02, i / n)); for (const y of h > 8 ? [h, 5] : [h]) points.push([f.a[0] + (f.b[0] - f.a[0]) * t + nx * 0.6, f.a[1] + (f.b[1] - f.a[1]) * t + nz * 0.6, y, nx, nz]); } } } // (the roof line, and the second floor: over a parking lot the foot of a front shows whose roof is behind something taller)
  const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]), x0 = Math.min(...xs) - REACH, x1 = Math.max(...xs) + REACH, z0 = Math.min(...zs) - REACH, z1 = Math.max(...zs) + REACH;
  const near = screens.flatMap((q, n) => (n === me ? [] : q.filter((s) => Math.max(s[0], s[2]) > x0 && Math.min(s[0], s[2]) < x1 && Math.max(s[1], s[3]) > z0 && Math.min(s[1], s[3]) < z1)));
  owned.set(id, (o = { points, near })); return o;
}
/** no point of the group's street fronts that faces (x, z) can be seen from there or from `ring` m to any side (as far as the camera gets before it is asked again), `eye` m over the sidewalk */
export function outOfSight(id: string, x: number, z: number, eye = EYE, ring = 5): boolean {
  const { points, near } = own(id); if (!points.length) return false;
  for (const [ox, oz] of [[0, 0], [ring, 0], [-ring, 0], [0, ring], [0, -ring]]) { const cx = x + ox, cz = z + oz;
    for (const [px, pz, h, nx, nz] of points) { if ((cx - px) * nx + (cz - pz) * nz <= 0) continue; const dx = px - cx, dz = pz - cz; let shut = false;
      for (const s of near) { const ex = s[2] - s[0], ez = s[3] - s[1], q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const wx = s[0] - cx, wz = s[1] - cz, t = (wx * ez - wz * ex) / q; if (t <= 0.02 || t >= 0.985) continue; const u = (wx * dz - wz * dx) / q; if (u < 0 || u > 1) continue; if (eye + (h - eye) * t < s[4] - 2 /* (the streets rise and fall) */) { shut = true; break; } }
      if (!shut) return false; } }
  return true;
}
