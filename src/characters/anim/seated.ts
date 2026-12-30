/**
 * How people sit on a chair or a bench: six ways, solved for each body, so feet stand on the floor, the seat carries the hips and the
 * hands lie on the legs whatever the person's build. The clip (authored.ts, `seat_0` ...) carries the back and the head; the legs and
 * arms are placed here at the end of the Animator's update, so the near body and the crowd's baked walks sit alike.
 * The root is on the floor under the front half of the seat, facing out (interiors: slot pose 'sit', `seat` = its top above the root).
 * What was looked at for the poses: docs/refs/crowd.md, "Sitting".
 */
import { JOINTS, NUM_JOINTS, JOINT_INDEX as JI } from '../rig';

type V = [number, number, number]; type Q = [number, number, number, number]; type E = [number, number, number];
/** the seat height the poses are made for (m); others are raised or lowered by the difference (crowd: seatLift) */
export const SEAT_H = 0.46;
/** the hip joint above the seat, for a body 1.76 m tall: the thigh's own flesh */
const FLESH = 0.095;
interface Foot { /** outward, forward of the hips (m, for 1.76 m), toes outward (deg), heel up (m) */ x: number; z: number; yaw: number; up?: number; pitch?: number; /** the knee: outward of straight ahead */ knee: number; raise?: number }
interface Hand { /** on: which thigh ('own' | 'other' | 'lap'), how far to the knee, above it, outward; 'table': k forward of the root and `up` above the seat, metres for everybody (the counter does not grow with them); `up` for 'table': the wrist above the table's top */ on: 'own' | 'lap' | 'knee' | 'crossed' | 'table'; k: number; up: number; x: number; elbow: number }
export interface SeatPose { name: string; hips: number; l: Foot; r: Foot; hl: Hand; hr: Hand; spine: E; twist?: number; neck: E }
/** feet of the two that have something to lean on */
const AT_STOOL = { hips: 0.05, neck: [-9, 0, 0] as E, l: { x: 0.10, z: 0.33, yaw: 10, up: -0.10, knee: 0.13 }, r: { x: 0.11, z: 0.27, yaw: 12, up: -0.13, pitch: 14, knee: 0.14 } }, AT_TABLE = { hips: 0.04, neck: [-8, 0, 0] as E, l: { x: 0.11, z: 0.40, yaw: 9, knee: 0.12 }, r: { x: 0.12, z: 0.35, yaw: 11, knee: 0.13 } };
/** and what the arms do there besides lying side by side: no two hands alike (all sat with both hands in one mirrored pose: oversight, 30 Dec) */
const LEANING: { name: string; spine: E; hl: Hand; hr: Hand }[] = [
  { name: 'one hand in the lap', spine: [8, -5, 0], hl: { on: 'own', k: 0.55, up: 0.14, x: 0.0, elbow: 0.7 }, hr: { on: 'table', k: 0.35, up: 0.044, x: 0.06, elbow: 1 } },
  { name: 'arms folded on it', spine: [15, 2, 0], hl: { on: 'table', k: 0.29, up: 0.070, x: -0.05, elbow: 1 }, hr: { on: 'table', k: 0.34, up: 0.088, x: -0.03, elbow: 1 } },
];
export const SEATS: SeatPose[] = [
  { name: 'hands on the thighs', hips: 0, spine: [3, 0, 0], neck: [-2, 0, 0], l: { x: 0.12, z: 0.42, yaw: 8, knee: 0.10 }, r: { x: 0.12, z: 0.40, yaw: 8, knee: 0.10 }, hl: { on: 'own', k: 0.72, up: 0.135, x: 0.01, elbow: 0.5 }, hr: { on: 'own', k: 0.64, up: 0.135, x: 0.01, elbow: 0.5 } },
  { name: 'ankles crossed, hands in the lap', hips: 0, spine: [5, 0, 0], neck: [2, 0, 0], l: { x: -0.02, z: 0.40, yaw: 12, knee: 0.08 }, r: { x: -0.035, z: 0.53, yaw: 18, pitch: -12, knee: 0.08 }, hl: { on: 'lap', k: 0.62, up: 0.135, x: 0.05, elbow: 0.7 }, hr: { on: 'lap', k: 0.66, up: 0.165, x: 0.035, elbow: 0.7 } },
  { name: 'leaning on the knees', hips: 0.02, spine: [31, 0, 0], neck: [-22, 0, 0], l: { x: 0.17, z: 0.36, yaw: 14, knee: 0.17 }, r: { x: 0.17, z: 0.39, yaw: 14, knee: 0.17 }, hl: { on: 'knee', k: 1.08, up: 0.05, x: 0.03, elbow: 0.45 }, hr: { on: 'knee', k: 1.05, up: 0.075, x: 0.02, elbow: 0.45 } },
  { name: 'back in the seat, legs out', hips: 0.07, spine: [-11, 0, 0], neck: [10, 0, 0], l: { x: 0.10, z: 0.60, yaw: 16, pitch: -16, knee: 0.10 }, r: { x: 0.13, z: 0.50, yaw: 14, knee: 0.13 }, hl: { on: 'own', k: 0.50, up: 0.14, x: 0.02, elbow: 0.8 }, hr: { on: 'own', k: 0.60, up: 0.135, x: 0.01, elbow: 0.7 } },
  { name: 'one leg over the other', hips: 0.01, spine: [2, 0, 3], neck: [0, 0, -3], l: { x: 0.06, z: 0.41, yaw: 6, knee: 0.06 }, r: { x: -0.15, z: 0.55, yaw: -10, up: 0.17, pitch: 22, knee: -0.045, raise: 0.125 }, hl: { on: 'crossed', k: 0.86, up: 0.12, x: 0.05, elbow: 0.6 }, hr: { on: 'crossed', k: 0.74, up: 0.14, x: 0.03, elbow: 0.6 } },
  { name: 'turned to one side', hips: 0, spine: [4, 6, 0], neck: [0, 14, 0], l: { x: 0.15, z: 0.44, yaw: 20, knee: 0.15 }, r: { x: 0.08, z: 0.33, yaw: 2, up: 0.02, pitch: 12, knee: 0.08 }, hl: { on: 'own', k: 0.82, up: 0.125, x: 0.01, elbow: 0.6 }, hr: { on: 'own', k: 0.62, up: 0.14, x: -0.02, elbow: 0.7 } },
  // on a high stool at a counter (interiors: seats of 0.72 and 0.78 m, tops 0.28 above them, their edge 0.14 to 0.2 m ahead): the forearms on it, the feet on the rail
  { name: 'at a counter', hips: 0.05, spine: [13, 0, 0], neck: [-9, 0, 0], l: { x: 0.10, z: 0.33, yaw: 10, up: -0.10, knee: 0.13 }, r: { x: 0.11, z: 0.27, yaw: 12, up: -0.13, pitch: 14, knee: 0.14 }, hl: { on: 'table', k: 0.30, up: 0.044, x: 0.03, elbow: 1 }, hr: { on: 'table', k: 0.40, up: 0.044, x: 0.15, elbow: 1 } },
  // on a chair or in a booth with a table before it (0.26 to 0.28 above the seat): the same arms, the feet on the floor. The baked bodies sit so at counters too
  { name: 'at a table', hips: 0.04, spine: [11, 0, 0], neck: [-8, 0, 0], l: { x: 0.11, z: 0.40, yaw: 9, knee: 0.12 }, r: { x: 0.12, z: 0.35, yaw: 11, knee: 0.13 }, hl: { on: 'table', k: 0.30, up: 0.044, x: 0.04, elbow: 1 }, hr: { on: 'table', k: 0.41, up: 0.044, x: 0.15, elbow: 1 } },
  ...LEANING.flatMap((L) => [{ ...AT_STOOL, ...L, name: `at a counter, ${L.name}` }, { ...AT_TABLE, ...L, name: `at a table, ${L.name}` }]),
];
/** the ways of sitting on a chair or a bench; the two after them have something to lean on */
export const CHAIR_WAYS = 6, STOOL_WAY = 6, TABLE_WAY = 7;
/** each of the two in three ways, by the person's seed: 6, 8, 10 on a stool, 7, 9, 11 at a table */
export const leanOf = (seed: number) => (Math.imul(seed ^ 0x1ea2, 0x9e3779b1) >>> 9) % 3, isLeaning = (name: string) => /^seat_(6|7|8|9|10|11)$/.test(name);
/** the table's top above the seat the poses are made for; the Animator is told the real one (tableUp) */
export const TABLE_UP = 0.285;
export interface Seated { pose?: string; y?: number; seat?: number; sitting?: { top: number; floor: number; table?: number } }
/** which of the two, or 0: nothing in front of them. A seat higher than any chair is a stool at a counter; a table counts when it stands where arms can lie on it */
export const tableWay = (a: Seated): number => {
  if (a.pose !== 'sit') return 0; const s = a.sitting; if (!s) return (a.seat ?? 0) > 0.66 ? STOOL_WAY : 0;
  const up = s.table === undefined ? 0 : s.table - s.top; if (up < 0.18 || up > 0.36) return 0; return s.top - s.floor > 0.66 ? STOOL_WAY : TABLE_WAY;
};
/** a person sits the same way every time: which one, by their seed. In a skirt: ankles crossed or one leg over the other */
export const seatOf = (seed: number, skirt = false) => { const h = Math.imul(seed ^ 0x5ea7, 0x9e3779b1) >>> 8; return skirt ? (h & 1 ? 1 : 4) : h % CHAIR_WAYS; };
/** how much higher or lower than the clips someone sits: the hips go on the seat's top as built, wherever the room says the person's root is */
export const seatLift = (a: Seated) => (a.pose !== 'sit' ? 0 : a.sitting ? a.sitting.top - SEAT_H - (a.y ?? 0) : a.seat ? Math.max(-0.12, Math.min(0.4, a.seat - SEAT_H)) : 0);

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V) => Math.hypot(a[0], a[1], a[2]), unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (p: Q, q: Q): Q => [p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0], p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]], inv = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const rot = (q: Q, v: V): V => { const u: V = [q[0], q[1], q[2]], t = cross(u, v).map((x) => 2 * x) as V, w = cross(u, t); return [v[0] + q[3] * t[0] + w[0], v[1] + q[3] * t[1] + w[1], v[2] + q[3] * t[2] + w[2]]; };
const axis = (a: V, ang: number): Q => { const s = Math.sin(ang / 2), u = unit(a); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(ang / 2)]; };
const between = (a: V, b: V): Q => { const u = unit(a), v = unit(b), c = cross(u, v), w = 1 + dot(u, v); if (w < 1e-4) return axis(Math.abs(u[0]) < 0.9 ? cross(u, [1, 0, 0]) : cross(u, [0, 1, 0]), Math.PI); const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const D = Math.PI / 180;
const FINGERS = { l: [] as number[], r: [] as number[] }; for (const [j, J] of JOINTS.entries()) { const m = /^(thumb|index|middle|ring|pinky)_0\d_([lr])$/.exec(J.name); if (m) FINGERS[m[2] as 'l' | 'r'].push(j); }

/** Puts legs, arms and hips of pose `k` into `q` (local joint rotations) and `pelvis`, by `w` (0..1). `rest`: joint places standing, character metres. */
export function sitDown(q: Float32Array, pelvis: Float32Array, rest: Float32Array, k: number, w: number, tableUp = TABLE_UP) {
  const S = SEATS[k]; if (!S || w <= 0) return;
  const R = (n: string): V => [rest[JI[n] * 3], rest[JI[n] * 3 + 1], rest[JI[n] * 3 + 2]], size = R('Head')[1] / 1.57, shin = len(sub(R('foot_l'), R('calf_l')));
  // hips: on the seat and a hand's width back of the root
  const hip0 = R('thigh_l'), P0 = R('pelvis'), pl: V = [P0[0], SEAT_H + FLESH * size + (P0[1] - hip0[1]), P0[2] - 0.09 + S.hips];
  const W: Q[] = new Array(NUM_JOINTS), X: V[] = new Array(NUM_JOINTS), at = (j: number): Q => [q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]];
  const place = (j: number) => { const p = JOINTS[j].parent, r: V = [rest[j * 3], rest[j * 3 + 1], rest[j * 3 + 2]]; if (p < 0) { W[j] = at(j); X[j] = r; return; } const o = j === JI.pelvis ? sub(pl, X[p]) : rot(W[p], sub(r, [rest[p * 3], rest[p * 3 + 1], rest[p * 3 + 2]])); X[j] = add(X[p], o); W[j] = mul(W[p], at(j)); };
  const set = (j: number, world: Q) => { const p = JOINTS[j].parent, l = mul(inv(W[p]), world), c = at(j), s = l[0] * c[0] + l[1] * c[1] + l[2] * c[2] + l[3] * c[3] < 0 ? -1 : 1; let n = 0; const o = l.map((x, i) => c[i] + (x * s - c[i]) * w); for (const x of o) n += x * x; n = Math.sqrt(n) || 1; for (let i = 0; i < 4; i++) q[j * 4 + i] = o[i] / n; W[j] = world; };
  const down = (a: number, b: number, c: number, target: V, pole: V, keep?: V) => { // two bones a-b-c reach for the target, the middle joint toward `pole`
    const ra: V = [rest[a * 3], rest[a * 3 + 1], rest[a * 3 + 2]], rb: V = [rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]], rc: V = [rest[c * 3], rest[c * 3 + 1], rest[c * 3 + 2]], l1 = len(sub(rb, ra)), l2 = len(sub(rc, rb));
    const d0 = sub(target, X[a]), d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, len(d0))), dir = unit(d0), side = sub(pole, X[a]), up = unit(add(side, dir, -dot(side, dir))), ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const mid = add(add(X[a], dir, l1 * ca), up, l1 * sa), end = add(X[a], dir, d);
    // the bone's rest direction turned onto the new one; `keep`: a direction across the bones (the knee's hinge) that must follow the plane
    const turn = (r0: V, to: V): Q => { let t = between(r0, to); if (keep) { const k1 = rot(t, keep), n = unit(add(up, to, -dot(up, to))), h = unit(add(k1, to, -dot(k1, to))); t = mul(axis(to, Math.atan2(dot(cross(h, n), unit(to)), dot(h, n))), t); } return t; };
    set(a, turn(sub(rb, ra), sub(mid, X[a]))); X[b] = mid; set(b, turn(sub(rc, rb), sub(end, mid))); X[c] = end; return { mid, end };
  };
  for (let j = 0; j < NUM_JOINTS; j++) place(j);
  const knees: Record<string, V> = {}, hips: Record<string, V> = {};
  for (const s of ['l', 'r'] as const) {
    const o = Math.sign(R(`thigh_${s}`)[0]) || 1, F = S[s], th = JI[`thigh_${s}`], ca = JI[`calf_${s}`], fo = JI[`foot_${s}`], h = X[th];
    // the ankle stands at its own rest height; the longer the shin, the further forward it goes
    const ank: V = [o * F.x * size, R(`foot_${s}`)[1] + (F.up ?? 0) * size, h[2] + F.z * size + (shin - 0.42 * size)], pole: V = [o * F.knee * size, h[1] + 1 + (F.raise ?? 0) * 8, h[2] + 0.42 * size];
    const r = down(th, ca, fo, ank, pole, [0, 0, 1]); hips[s] = h; knees[s] = r.mid;
    set(fo, mul(axis([0, 1, 0], o * F.yaw * D), axis([1, 0, 0], (F.pitch ?? 0) * D)));
  }
  for (let j = 0; j < NUM_JOINTS; j++) if (/^(spine|neck|Head|clavicle|upperarm)/.test(JOINTS[j].name)) place(j);
  for (const s of ['l', 'r'] as const) {
    const H = S[s === 'l' ? 'hl' : 'hr'], o = Math.sign(R(`thigh_${s}`)[0]) || 1, up = JI[`upperarm_${s}`], lo = JI[`lowerarm_${s}`], ha = JI[`hand_${s}`], t = H.on === 'crossed' ? 'r' : s, on = add(hips[t], sub(knees[t], hips[t]), H.k);
    const wrist: V = [(H.on === 'lap' || H.on === 'knee' ? 0 : on[0]) + o * H.x * size, on[1] + H.up * size, on[2] - (H.on === 'knee' ? 0 : 0.05 * size)], sh = X[up];
    if (H.on === 'table') { wrist[0] = o * H.x * size; wrist[1] = SEAT_H + tableUp + H.up; wrist[2] = H.k; }
    if (H.on === 'lap') wrist[0] = o * H.x * size + o * 0.05 * size;
    const r = down(up, lo, ha, wrist, H.on === 'table' ? [sh[0] + o * 0.5, sh[1] - 0.42, sh[2] + 0.02] : [sh[0] + o * H.elbow * 0.35, sh[1] - 0.5, sh[2] - 0.12]);
    // the hand lies on what is under it: along the forearm, brought level, the palm down (or in, when the hands hold each other)
    const mid = R(`middle_01_${s}`), hr = R(`hand_${s}`), fwd0 = unit(sub(mid, hr)), th0 = unit(sub(R(`index_01_${s}`), R(`pinky_01_${s}`))), fore = unit(sub(r.end, r.mid)), leg = unit(sub(knees[t], hips[t]));
    const inn = H.on === 'lap' || H.on === 'knee', want: V = unit(H.on === 'table' ? [-o * 0.5, 0.05, 0.85] : inn ? [-o * 0.75, -0.28, 0.6] : [leg[0] * 0.8 - o * 0.1, leg[1] * 0.8 - 0.12, leg[2]]), fd = unit(add(want, fore, 0.55)), q1 = between(fwd0, fd), t1 = rot(q1, th0), tw: V = inn ? [0, 0.8, 0.6] : [-o, 0, 0], n = unit(add(tw, fd, -dot(tw, fd))), c = unit(add(t1, fd, -dot(t1, fd))), ang = Math.atan2(dot(cross(c, n), fd), dot(c, n));
    // (the forearm turns over with the hand: half of the twist)
    set(lo, mul(axis(fore, ang * 0.5), W[lo])); set(ha, mul(axis(fd, ang), q1));
    // on a table the fingers lie down on it: relaxed as they hang, their tips went three centimetres into it
    if (H.on === 'table') for (const j of FINGERS[s]) { const a = at(j), k = 0.62 * w, o: Q = [a[0] * (1 - k), a[1] * (1 - k), a[2] * (1 - k), a[3] + ((a[3] < 0 ? -1 : 1) - a[3]) * k], n = Math.hypot(...o); for (let i = 0; i < 4; i++) q[j * 4 + i] = o[i] / n; }
  }
  for (let c = 0; c < 3; c++) pelvis[c] += (pl[c] - pelvis[c]) * w;
}
