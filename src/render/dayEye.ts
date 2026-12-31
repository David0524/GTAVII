/**
 * The eye by day in a shaded street: when the ground ahead lies in shade it opens, by up to a stop on top of what it does anyway, and closes again as sunlit ground comes into view. Set only by the sun, the
 * houses and where one looks, so cars and signs don't move it, and it is the same on every tier, with baked light or without (look critic, docs/look/TARGETS.md, 2026-12-30:
 * the middle of a shaded street stood at 69 of 255, photographs have 87 to 145).
 */
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** where the ground is looked at, metres ahead */
export const AHEAD = [4, 8, 14, 22, 32, 45];
/** ?dayeye=: the most stops; 0 turns it off */
const MOST = Number(new URLSearchParams(globalThis.location?.search ?? '').get('dayeye') ?? 1);
type Ray = (x: number, y: number, z: number) => boolean;
/** share of the ground ahead that lies in the sun; `e`: the camera's world matrix. Straight up or down there is no ahead: null */
export function sunAhead(e: ArrayLike<number>, x: number, z: number, ground: (x: number, z: number) => number, inSun: Ray): number | null {
  const l = Math.hypot(e[8], e[10]); if (l < 0.05) return null; let n = 0;
  for (const d of AHEAD) { const px = x - (e[8] / l) * d, pz = z - (e[10] / l) * d; if (inSun(px, ground(px, pz) + 2.2 /* over the cars */, pz)) n++; }
  return n / AHEAD.length;
}
/** stops the eye opens for shaded ground: nothing for a sun at the horizon (evening stays evening: under half a stop at 19:40 in June), all of it from 15 degrees, less under a high
 *  sun (0.4 from 65 degrees), nothing under a closed cloud cover, where there is no sunlit street to compare with */
export function shadeStops(ahead: number, elevation: number, overcast: number): number {
  return MOST * (1 - ahead) * ramp(1, 16, elevation) * (1 - 0.6 * Math.min(1, Math.max(0, (elevation - 40) / 25))) * (1 - ramp(0.15, 0.5, overcast));
}
/** The nearest face on screen among people who stand here (feet at x, y, z): where it is and what part of the picture's height the head fills. For the stop a face in shade gets up close.
 *  `vp`: projection x view, column by column; `tan`: tangent of half the vertical field of view */
export function closeFace(people: Iterable<{ x: number; y: number; z: number; tall?: number }>, eye: { x: number; y: number; z: number }, vp: ArrayLike<number>, tan: number): { p: [number, number, number]; share: number } | null {
  let best: { p: [number, number, number]; share: number } | null = null;
  for (const q of people) {
    if (Math.abs(q.x - eye.x) > 3 || Math.abs(q.z - eye.z) > 3) continue; const y = q.y + (q.tall ?? 1.72) - 0.12, d = Math.hypot(q.x - eye.x, y - eye.y, q.z - eye.z), w = vp[3] * q.x + vp[7] * y + vp[11] * q.z + vp[15]; if (w < 0.2 || d < 0.35) continue; // (behind the lens, or the lens in his own head)
    if (Math.abs((vp[0] * q.x + vp[4] * y + vp[8] * q.z + vp[12]) / w) > 0.8 || Math.abs((vp[1] * q.x + vp[5] * y + vp[9] * q.z + vp[13]) / w) > 0.8) continue;
    const share = 0.24 / (2 * d * tan); if (!best || share > best.share) best = { p: [q.x, y, q.z], share };
  }
  return best;
}
/** the same for a build without baked light (Low): asks where the sun falls five times a second, follows over some 2 seconds; the exposure's factor */
export class DayEye {
  private t = 0; private want = 0; private ev = 0;
  update(e: ArrayLike<number>, on: boolean, elevation: number, overcast: number, night: number, dt: number, ground: (x: number, z: number) => number, inSun: Ray): number {
    if ((this.t -= dt) <= 0) { this.t = 0.2; const a = on && elevation > 1 && overcast < 0.5 && night < 1 ? sunAhead(e, e[12], e[14], ground, inSun) : null; this.want = a === null ? 0 : shadeStops(a, elevation, overcast) * (1 - night); }
    this.ev += (this.want - this.ev) * (1 - Math.exp(-dt)); return 2 ** this.ev;
  }
}
