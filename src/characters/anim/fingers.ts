/**
 * Counting on the fingers: the thumb touches the tip of the index, middle, ring and little finger of the same hand, one after the other.
 * Which angles bring the tips together depends on the hand, so they are solved once on the body's own finger bones.
 */
import { JOINT_INDEX as JI } from '../rig';

type V = [number, number, number]; type Q = [number, number, number, number];
const D = Math.PI / 180, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, about = (x: V, deg: number): Q => { const s = Math.sin((deg * D) / 2); return [x[0] * s, x[1] * s, x[2] * s, Math.cos((deg * D) / 2)]; };
const mul = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const turn = (q: Q, v: V): V => { const t = cross([q[0], q[1], q[2]], v).map((x) => 2 * x) as V, u = cross([q[0], q[1], q[2]], t); return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]]; };
export const COUNTED = ['index', 'middle', 'ring', 'pinky'] as const;
export interface Touching { /** joint, local rotation */ thumb: [number, Q][]; finger: [number, Q][]; /** what is left between the two tips' middles (m) */ gap: number }

/** joints: rest positions in character space (rest rotations are identity); one entry a finger */
export function touchTips(joints: ArrayLike<number>, side: 'l' | 'r'): Touching[] {
  const at = (n: string): V => { const j = JI[`${n}_${side}`] * 3; return [joints[j], joints[j + 1], joints[j + 2]]; }, medial = side === 'l' ? -1 : 1;
  const knuckles = nrm(sub(at('index_01'), at('pinky_01'))), along = nrm(sub(at('middle_01'), at('hand'))); let palm = nrm(cross(along, knuckles)); if (palm[0] * medial < 0) palm = palm.map((x) => -x) as V;
  const curl = dot(cross(knuckles, along), palm) > 0 ? 1 : -1, chain = (f: string) => { const a = at(`${f}_01`), b = at(`${f}_02`), c = at(`${f}_03`), e = sub(c, b); return { a, ab: sub(b, a), bc: e, tip: e.map((x) => x * 0.85) as V }; };
  const tipOf = (c: ReturnType<typeof chain>, q: Q[]): V => { const q2 = mul(q[0], q[1]), q3 = mul(q2, q[2]), x = turn(q[0], c.ab), y = turn(q2, c.bc), z = turn(q3, c.tip); return [c.a[0] + x[0] + y[0] + z[0], c.a[1] + x[1] + y[1] + z[1], c.a[2] + x[2] + y[2] + z[2]]; };
  const T = chain('thumb'), sg = side === 'l' ? 1 : -1;
  return COUNTED.map((f, i) => {
    const C = chain(f), low = [0, -30, -35, 0, 5, 10], high = [70, 40, 35, 45, 75, 80], easy = [34, 0, 0, 18, 30, 40];
    const pose = (p: number[]) => ({ thumb: [mul(mul(about(along, sg * p[0]), about(knuckles, curl * p[1])), about(palm, p[2])), about(along, sg * p[3]), about(along, sg * p[3] * 0.6)] as Q[], finger: [about(knuckles, curl * p[4]), about(knuckles, curl * p[5]), about(knuckles, curl * p[5] * 0.6)] as Q[] });
    const gap = (p: number[]) => { const q = pose(p), d = sub(tipOf(T, q.thumb), tipOf(C, q.finger)); return Math.hypot(...d); };
    // the pads touch: the middles of the two tips stay a finger's thickness apart
    const cost = (p: number[]) => { const g = gap(p) - 0.013; let r = 0; for (let k = 0; k < 6; k++) r += ((p[k] - easy[k]) / 60) ** 2; return g * g * 1e4 + r * 0.02; };
    let p = easy.map((x, k) => (k === 0 ? x + 6 * i : x)), best = cost(p);
    for (let step = 24; step > 0.4; step *= 0.6) for (let n = 0; n < 6; n++) for (let k = 0; k < 6; k++) for (const s of [step, -step]) { const q = p.slice(); q[k] = Math.min(high[k], Math.max(low[k], q[k] + s)); const c = cost(q); if (c < best) { best = c; p = q; } }
    const q = pose(p), j = (n: string, k: number) => JI[`${n}_0${k + 1}_${side}`];
    return { thumb: q.thumb.map((x, k) => [j('thumb', k), x]), finger: q.finger.map((x, k) => [j(f, k), x]), gap: gap(p) } as Touching;
  });
}

/** The thumb of a hand at rest: its tip lies beside the index finger's first bone, two to three centimeters before the palm (turned about the hand's own line alone it stood 8 cm out, a claw) */
export function thumbAtRest(joints: ArrayLike<number>, side: 'l' | 'r'): [number, Q][] {
  const at = (n: string): V => { const j = JI[`${n}_${side}`] * 3; return [joints[j], joints[j + 1], joints[j + 2]]; }, medial = side === 'l' ? -1 : 1, hand = sub(at('middle_01'), at('hand')), size = Math.hypot(...hand) / 0.095;
  const knuckles = nrm(sub(at('index_01'), at('pinky_01'))), along = nrm(hand); let palm = nrm(cross(along, knuckles)); if (palm[0] * medial < 0) palm = palm.map((x) => -x) as V;
  const a = at('thumb_01'), ab = sub(at('thumb_02'), a), bc = sub(at('thumb_03'), at('thumb_02')), end = bc.map((x) => x * 0.85) as V, k = at('index_01'), goal = [0, 1, 2].map((c) => k[c] + (along[c] * 0.016 + knuckles[c] * 0.012 + palm[c] * 0.026) * size) as V;
  // the two outer joints bend toward the index finger, about the thumb's own crosswise axis
  const own = nrm(ab), hinge = nrm(cross(own, nrm(sub(goal, a)))), pose = (p: number[]): Q[] => [mul(mul(about(along, p[0]), about(knuckles, p[1])), about(palm, p[2])), about(hinge, p[3]), about(hinge, p[3] * 0.7)];
  const tip = (q: Q[]): V => { const q2 = mul(q[0], q[1]), q3 = mul(q2, q[2]), x = turn(q[0], ab), y = turn(q2, bc), z = turn(q3, end); return [a[0] + x[0] + y[0] + z[0], a[1] + x[1] + y[1] + z[1], a[2] + x[2] + y[2] + z[2]]; };
  const cost = (p: number[]) => { const d = sub(tip(pose(p)), goal); return dot(d, d) * 1e4 + 0.15 * ((p[0] / 60) ** 2 + (p[1] / 60) ** 2 + (p[2] / 60) ** 2 + ((p[3] - 14) / 30) ** 2); };
  let p = [0, 0, 0, 14], best = cost(p); const low = [-55, -45, -45, 0], high = [55, 45, 45, 35];
  for (let step = 24; step > 0.4; step *= 0.6) for (let n = 0; n < 6; n++) for (let c = 0; c < 4; c++) for (const s of [step, -step]) { const q = p.slice(); q[c] = Math.min(high[c], Math.max(low[c], q[c] + s)); const v = cost(q); if (v < best) { best = v; p = q; } }
  return pose(p).map((q, i) => [JI[`thumb_0${i + 1}_${side}`], q]);
}
