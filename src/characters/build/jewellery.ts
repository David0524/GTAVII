/**
 * The leads' jewellery, worn in every outfit and act because the story turns on it: Nick touches his signet ring before he lies, Delphine turns her
 * mother's bracelet. Fitted to the finger or wrist of this very body: the band follows the skin's own outline there, a hair's breadth over it.
 */
import { MeshBuilder } from './MeshBuilder';
import { JOINT_INDEX as JI } from '../rig';
import { loft, metalOf } from './beltGear';

type V3 = [number, number, number];
export type Jewel = 'signet_l' | 'band_r' | 'bracelet_l';
const GOLD = '#d9a441';
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** P: the body's points; joints; skin: four bones and weights (0..255) a point */
export function jewellery(mb: MeshBuilder, list: Jewel[], P: ArrayLike<number>, J: ArrayLike<number>, skinJ: ArrayLike<number>, skinW: ArrayLike<number>, count: number, /** a long coat's cuff lies over the wrist: the bangle sits close under it, or it comes through */ cuffed = false) {
  const jp = (n: string): V3 => { const j = JI[n as never] as number; return [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]]; }, N = 24, gold = metalOf(GOLD, 0.24);
  for (const id of list) {
    const s = id.slice(-1), wrist = id.startsWith('bracelet'), bones = wrist ? [`lowerarm_${s}`, `hand_${s}`] : id.startsWith('signet') ? [`pinky_01_${s}`, `pinky_02_${s}`] : [`ring_01_${s}`, `ring_02_${s}`];
    const a = jp(bones[0]), b = jp(bones[1]), L = Math.hypot(...sub(b, a)), D = nrm(sub(b, a)), h = jp(`hand_${s}`), along = nrm(sub(jp(`middle_01_${s}`), h)), palm = nrm(cross(along, nrm(sub(jp(`index_01_${s}`), jp(`pinky_01_${s}`)))));
    // the back of the hand (cross() of a right hand's frame points the other way than a left hand's)
    const thumb = sub(jp(`thumb_03_${s}`), h), back0: V3 = dot(palm, thumb) > 0 ? [-palm[0], -palm[1], -palm[2]] : palm, k0 = dot(back0, D), X = nrm([back0[0] - D[0] * k0, back0[1] - D[1] * k0, back0[2] - D[2] * k0]), Y = cross(D, X);
    const mid = wrist ? 0.955 : 0.5, half = wrist ? 0.012 : L * 0.16, own = JI[bones[0] as never] as number, pts: [number, number][] = [];
    for (let v = 0; v < count; v++) {
      let w = 0; for (let c = 0; c < 4; c++) if (skinJ[v * 4 + c] === own || (wrist && skinJ[v * 4 + c] === (JI[bones[1] as never] as number))) w += skinW[v * 4 + c]; if (w < 100) continue;
      const q = sub([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], a), t = dot(q, D); if (Math.abs(t - mid * L) > half) continue; const x = dot(q, X), y = dot(q, Y); if (Math.hypot(x, y) < (wrist ? 0.06 : 0.018)) pts.push([x, y]);
    }
    if (pts.length < 5) continue;
    let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / pts.length; cy += p[1] / pts.length; }
    // the outline's reach in each direction (its hull, so the band never cuts in)
    const reach = Array.from({ length: N }, (_, i) => { const t = (i / N) * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t); return Math.max(...pts.map((p) => (p[0] - cx) * c + (p[1] - cy) * z)); });
    const R = reach.map((r, i) => (r + reach[(i + 1) % N] + reach[(i + N - 1) % N]) / 3 + (wrist ? (cuffed ? -0.0012 : 0.0035) : 0.0004));
    const ring = (t: number, out: number, grow: (i: number) => number = () => 0): V3[] => R.map((r, i) => { const g = (i / N) * 2 * Math.PI, c = Math.cos(g), z = Math.sin(g), k = r + out + grow(i); return [0, 1, 2].map((e) => a[e] + D[e] * (mid * L + t) + X[e] * (cx + c * k) + Y[e] * (cy + z * k)) as V3; });
    mb.slot = 5;
    // [half width, thickness]: a thin bangle; a plain band; the signet's shank, broad under its face
    const [w, th] = wrist ? [0.0017, 0.0022] : id.startsWith('band') ? [0.0022, 0.0013] : [0.0019, 0.0013], face = id.startsWith('signet') ? (i: number) => Math.exp(-(((i > N / 2 ? i - N : i) / 2.6) ** 2)) : () => 0;
    const at = (t: number, out: number) => ring(t, out).map((p, i): V3 => { const f = face(i); return [0, 1, 2].map((e) => p[e] + D[e] * t * f * 1.3) as V3; });
    loft(mb, [at(-w, -0.0004), at(-w, th * 0.55), at(-w * 0.6, th), at(w * 0.6, th), at(w, th * 0.55), at(w, -0.0004)], gold, own, [], [false, false]);
    if (!id.startsWith('signet')) continue;
    // the face: an oval plate on the back of the finger, flat, its edge bevelled; no letters
    const top: V3 = [0, 1, 2].map((e) => a[e] + D[e] * mid * L + X[e] * (cx + R[0] + th * 0.6) + Y[e] * cy) as V3, oval = (k: number, out: number): V3[] => Array.from({ length: 18 }, (_, i) => { const g = (i / 18) * 2 * Math.PI; return [0, 1, 2].map((e) => top[e] + D[e] * Math.cos(g) * 0.0058 * k + Y[e] * Math.sin(g) * 0.0049 * k + X[e] * out) as V3; });
    loft(mb, [oval(0.8, -0.0012), oval(1, 0.0004), oval(1, 0.0012), oval(0.88, 0.0018)], gold, own, [2], [false, true]);
  }
}
