/**
 * A photograph of someone (photo objectives): is the subject in the frame, big enough, and in plain sight? Pure.
 * minScreenFraction is how much of the frame's height a standing person fills: 0.06 is about 25 m through a normal lens.
 */
import type { V3 } from '../core/vec';

export interface PhotoCamera { origin: V3; dir: V3; /** vertical field of view, degrees */ fov?: number; aspect?: number }
export interface PhotoSubject { id: string; /** feet */ pos: V3; height?: number }
export type PhotoMiss = 'gone' | 'frame' | 'far' | 'blocked';
export interface PhotoObjective { subject?: string; with?: string; minScreenFraction?: number; /** the subject is a building or a square: in the frame, from far enough to take it in */ place?: { x: number; z: number } }
/** a landmark is aimed at above the traffic, from this near to this far (m) */
const PLACE = { up: 12, near: 18, far: 220 } as const;
const HEIGHT = 1.72;
/** the frame's edge as a share of its half width and height: a subject cut in two is not in the picture */
const EDGE = 0.92;

/** null: a good picture. Else what is wrong with it, the worst first. */
export function judgePhoto(o: PhotoObjective, cam: PhotoCamera, find: (id: string) => PhotoSubject | null, clear: (from: V3, to: V3) => boolean): PhotoMiss | null {
  const ids = [o.subject, o.with].filter((x): x is string => !!x); if (!ids.length) return 'gone';
  const L = Math.hypot(...cam.dir) || 1, f: V3 = [cam.dir[0] / L, cam.dir[1] / L, cam.dir[2] / L];
  const rl = Math.hypot(f[0], f[2]) || 1e-6, right: V3 = [-f[2] / rl, 0, f[0] / rl], up: V3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
  const ty = Math.tan(((cam.fov ?? 60) * Math.PI) / 360), tx = ty * (cam.aspect ?? 16 / 9);
  let worst: PhotoMiss | null = null;
  if (o.place) {
    const d: V3 = [o.place.x - cam.origin[0], PLACE.up, o.place.z - cam.origin[2]], flat = Math.hypot(d[0], d[2]), z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    if (flat < PLACE.near) return 'frame';
    if (flat > PLACE.far) return 'far';
    // its foot or its head in the frame will do: a tower does not fit whole
    return z > 0.5 && Math.abs((d[0] * right[0] + d[2] * right[2]) / (z * tx)) <= 0.6 ? null : 'frame';
  }
  for (const id of ids) {
    const s = find(id); if (!s) return 'gone';
    const h = s.height ?? HEIGHT, chest: V3 = [s.pos[0], s.pos[1] + h * 0.75, s.pos[2]], d: V3 = [chest[0] - cam.origin[0], chest[1] - cam.origin[1], chest[2] - cam.origin[2]];
    const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    if (z < 0.5 || Math.abs((d[0] * right[0] + d[1] * right[1] + d[2] * right[2]) / (z * tx)) > EDGE || Math.abs((d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / (z * ty)) > EDGE) return 'frame';
    if (h / (2 * z * ty) < (o.minScreenFraction ?? 0.05)) worst = 'far';
    else if (!worst && !clear(cam.origin, chest)) worst = 'blocked';
  }
  return worst;
}

/** a car, van, truck or bus as the lens sees it: the middle of its floor, the way it points (radians, 0 = -z), half its length and width, its top (m) */
export interface PhotoCar { x: number; y?: number; z: number; yaw: number; vclass?: string }
const TALL = /bus|truck|van|ambulance|garbage|sanitation|semi|trailer|step/i, LONG = /bus|truck|garbage|sanitation|semi|trailer/i;
/** Does one of them stand between the lens and him? (Traffic is drawn, and no ray meets it: a bus went through every picture.) */
export function carBetween(a: V3, b: V3, cars: Iterable<PhotoCar>): boolean {
  for (const c of cars) {
    if (Math.hypot(c.x - (a[0] + b[0]) / 2, c.z - (a[2] + b[2]) / 2) > Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 7) continue;
    const v = c.vclass ?? '', half = LONG.test(v) ? 3.8 : 2.4, wide = TALL.test(v) ? 1.1 : 0.9, top = (c.y ?? Math.min(a[1], b[1]) - 1.3) + (LONG.test(v) ? 2.8 : TALL.test(v) ? 2.1 : 1.35), s = Math.sin(c.yaw), k = Math.cos(c.yaw);
    // the line in the car's own frame (long side along z), cut by its box
    const at = (p: V3): [number, number] => { const dx = p[0] - c.x, dz = p[2] - c.z; return [dx * k - dz * s, dx * s + dz * k]; }, A = at(a), B = at(b); let t0 = 0, t1 = 1;
    for (const [i, h] of [[0, wide], [1, half]] as const) { const d = B[i] - A[i]; if (Math.abs(d) < 1e-6) { if (Math.abs(A[i]) > h) { t1 = -1; break; } continue; } const u = (-h - A[i]) / d, w = (h - A[i]) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
    if (t0 < t1 && Math.min(a[1] + (b[1] - a[1]) * t0, a[1] + (b[1] - a[1]) * t1) < top) return true;
  }
  return false;
}
