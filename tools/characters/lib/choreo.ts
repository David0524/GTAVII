/**
 * Movements nobody has captured for free (car doors, leaning, shoving, carts), written down as places: where the hips are, where each foot
 * stands, where each hand holds, how the trunk leans and the head looks. The limbs are solved to the places, so a standing foot cannot
 * drift and a hand stays on the door. Times and distances come from docs/refs/movement-keyed.md.
 *
 * Metres and degrees in the body's frame: +x its left, +y up from the ground, +z ahead. Angles: pitch (+ forward), yaw (+ to the left), roll (+ to the right).
 */
import * as THREE from 'three';
import { JOINT_INDEX as JI, JOINTS } from '../../../src/characters/rig.ts';
import type { Retargeter } from './retarget.ts';

type V3 = [number, number, number];
export interface FootKey { at: [number, number]; /** ankle height over standing */ up?: number; /** toes out from straight ahead (deg, + left) */ yaw?: number; /** heel up (+) */ pitch?: number }
/** a hand on a place (the wrist), the elbow pushed toward `elbow` (a direction); 'hang': as the arm hangs from the shoulder */
export type HandKey = 'hang' | { at: V3; elbow?: V3; /** turned about the forearm (deg) */ turn?: number };
export interface PoseKey { t: number; hips?: V3; /** hips' turn: pitch, yaw, roll */ hipTurn?: V3; chest?: V3; head?: V3; l?: FootKey; r?: FootKey; lh?: HandKey; rh?: HandKey }
export interface Choreo { /** the small living movement of a filmed person standing (a Rocketbox take), laid over the trunk */ live?: string; name: string; duration: number; loop?: boolean; fps?: number; keys: PoseKey[]; /** height of a foot's arc when it goes from one place to another (m) */ step?: number; mask?: 'upper'; events?: { t: number; type: string; data?: unknown }[]; note: string }

const D = Math.PI / 180, euler = (v: V3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(v[0] * D, v[1] * D, -v[2] * D, 'YXZ'));
/** a channel through its keys: smooth, at rest where two keys agree, never past them */
function track<T extends number[]>(keys: { t: number; v: T }[], t: number, dur: number, loop: boolean): number[] {
  const n = keys.length; if (n === 1) return keys[0].v; const ext = loop ? [{ t: keys[n - 1].t - dur, v: keys[n - 1].v }, ...keys, { t: keys[0].t + dur, v: keys[0].v }, { t: keys[1].t + dur, v: keys[1].v }] : keys;
  let i = 0; while (i < ext.length - 2 && ext[i + 1].t <= t) i++; const a = ext[i], b = ext[i + 1], h = b.t - a.t || 1, u = Math.min(1, Math.max(0, (t - a.t) / h));
  return a.v.map((_, c) => {
    const p = (k: number) => ext[Math.min(ext.length - 1, Math.max(0, k))], slope = (k: number) => { const P = p(k - 1), Q = p(k), R = p(k + 1), s0 = Q.t > P.t ? (Q.v[c] - P.v[c]) / (Q.t - P.t) : 0, s1 = R.t > Q.t ? (R.v[c] - Q.v[c]) / (R.t - Q.t) : 0; return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); };
    const m0 = slope(i) * h, m1 = slope(i + 1) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a.v[c] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b.v[c] + (u3 - u2) * m1;
  });
}
const jerk = (u: number) => u * u * u * (10 - 15 * u + 6 * u * u);

export interface Frames { W: THREE.Quaternion[][]; pel: THREE.Vector3[]; ank: Record<'l' | 'r', THREE.Vector3[]>; down: Record<'l' | 'r', boolean[]> }
/** base: a relaxed standing pose (world rotations) for whatever the keys leave alone; stand: hip height with the legs nearly straight */
export function perform(c: Choreo, R: Retargeter, base: THREE.Quaternion[], stand: number): Frames {
  const fps = c.fps ?? 30, n = Math.round(c.duration * fps) + (c.loop ? 0 : 1), out: Frames = { W: [], pel: [], ank: { l: [], r: [] }, down: { l: [], r: [] } }, K = c.keys, ankY = R.rest[JI.foot_l].y, ground = Math.min(...R.rest.map((p) => p.y)), J = (s: string) => JI[s];
  const chan = (get: (k: PoseKey) => number[] | undefined, dflt: number[]) => { const ks = K.flatMap((k) => { const v = get(k); return v ? [{ t: k.t, v }] : []; }); return ks.length ? ks : [{ t: 0, v: dflt }]; };
  const hips = chan((k) => k.hips, [0, 0, 0]), turn = chan((k) => k.hipTurn, [0, 0, 0]), chest = chan((k) => k.chest, [0, 0, 0]), head = chan((k) => k.head, [0, 0, 0]);
  const local = (j: number) => base[JOINTS[j].parent].clone().invert().multiply(base[j]);
  for (let f = 0; f < n; f++) {
    const t = f / fps, W = base.map((q) => q.clone()), at = (ks: { t: number; v: number[] }[]) => track(ks as { t: number; v: number[] }[], t, c.duration, !!c.loop) as V3;
    const h = at(hips), ch = at(chest), hd = at(head), P = new THREE.Vector3(h[0], stand + h[1], R.rest[JI.pelvis].z + h[2]);
    W[JI.pelvis] = euler(at(turn)).multiply(base[JI.pelvis]);
    // the chest's lean and turn over the whole spine, a third a bone, on top of the hips'
    const third = euler([ch[0] / 3, ch[1] / 3, ch[2] / 3] as V3); for (const s of ['spine_01', 'spine_02', 'spine_03']) W[J(s)] = W[JOINTS[J(s)].parent].clone().multiply(third).multiply(local(J(s)));
    W[J('neck_01')] = W[J('spine_03')].clone().multiply(euler([hd[0] * 0.4, hd[1] * 0.4, hd[2] * 0.4] as V3)).multiply(local(J('neck_01'))); W[J('Head')] = W[J('neck_01')].clone().multiply(euler([hd[0] * 0.6, hd[1] * 0.6, hd[2] * 0.6] as V3)).multiply(local(J('Head')));
    for (const s of ['l', 'r'] as const) {
      const ks = K.flatMap((k) => { const v = k[s]; return v ? [{ t: k.t, v }] : []; }), sg = s === 'l' ? 1 : -1; if (!ks.length) ks.push({ t: 0, v: { at: [0.1 * sg, 0], yaw: 8 * sg } });
      let i = 0; while (i < ks.length - 1 && ks[i + 1].t <= t) i++; const a = ks[i], b = ks[Math.min(ks.length - 1, i + 1)], span = b.t - a.t, u = span > 0 ? Math.min(1, Math.max(0, (t - a.t) / span)) : 0, e = jerk(u);
      const far = Math.hypot(b.v.at[0] - a.v.at[0], b.v.at[1] - a.v.at[1]), g = (x?: number, y?: number) => (x ?? 0) + ((y ?? 0) - (x ?? 0)) * e, arc = far > 0.03 ? (c.step ?? 0.09) * Math.sin(Math.PI * u) ** 1.2 : 0;
      const yaw = g(a.v.yaw ?? 8 * sg, b.v.yaw ?? 8 * sg), pit = g(a.v.pitch, b.v.pitch) + (far > 0.03 ? 22 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u < 0.625 ? 1 : 0) : 0), foot = new THREE.Quaternion().setFromEuler(new THREE.Euler(pit * D, yaw * D, 0, 'YXZ'));
      const rest = R.off[J(`ball_${s}`)], flat = Math.atan2(rest.x, rest.z); const Q = foot.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -flat)); W[J(`foot_${s}`)] = Q; W[J(`ball_${s}`)] = Q.clone();
      const y = ankY + g(a.v.up, b.v.up) + arc + Math.max(0, Math.sin(Math.max(0, pit) * D)) * 0.11, A = new THREE.Vector3(a.v.at[0] + (b.v.at[0] - a.v.at[0]) * e, y, a.v.at[1] + (b.v.at[1] - a.v.at[1]) * e); out.ank[s].push(A); out.down[s].push(far <= 0.03 && g(a.v.up, b.v.up) < 0.01 && pit < 8);
      // the thigh starts well ahead of the line from hip to ankle and the shin behind it: the solve then bends the knee forward and up, never back
      const hip = P.clone().add(R.off[J(`thigh_${s}`)].clone().applyQuaternion(W[JI.pelvis])), away = (Math.atan2(A.z - hip.z, hip.y - A.y) / D), open = (yaw - at(turn)[1]) * 0.5 + at(turn)[1];
      for (const [b2, bend] of [[`thigh_${s}`, away + 35], [`calf_${s}`, away - 35]] as const) W[J(b2)] = new THREE.Quaternion().setFromEuler(new THREE.Euler(-bend * D, open * D, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromUnitVectors(R.off[b2[0] === 't' ? J(`calf_${s}`) : J(`foot_${s}`)].clone().normalize(), new THREE.Vector3(0, -1, 0)));
      hand(s, t, W, P);
    }
    out.W.push(W); out.pel.push(P);
  }
  return out;

  function hand(s: 'l' | 'r', t: number, W: THREE.Quaternion[], P: THREE.Vector3) {
    const up = J(`upperarm_${s}`), lo = J(`lowerarm_${s}`), ha = J(`hand_${s}`), cl = J(`clavicle_${s}`), kids = JOINTS.map((_, i) => i).filter((i) => new RegExp(`^(thumb|index|middle|ring|pinky)_.*_${s}$`).test(JOINTS[i].name)), sg = s === 'l' ? 1 : -1;
    for (const j of [cl, up, lo, ha, ...kids]) W[j] = W[JOINTS[j].parent].clone().multiply(local(j));
    const ks = K.flatMap((k) => { const v = k[s === 'l' ? 'lh' : 'rh']; return v ? [{ t: k.t, v }] : []; }); if (!ks.length) return;
    const pos = (j: number): THREE.Vector3 => (JOINTS[j].parent <= 0 ? (j === JI.pelvis ? P.clone() : new THREE.Vector3()) : pos(JOINTS[j].parent).add(R.off[j].clone().applyQuaternion(W[JOINTS[j].parent])));
    const S = pos(up), hang = pos(ha), l1 = R.off[lo].length(), l2 = R.off[ha].length(), place = (v: HandKey) => (v === 'hang' ? hang.clone() : new THREE.Vector3(v.at[0], v.at[1] + ground, v.at[2])), pole = (v: HandKey) => (v === 'hang' || !v.elbow ? new THREE.Vector3(0.35 * sg, -0.6, -0.7) : new THREE.Vector3(...v.elbow)).normalize();
    let i = 0; while (i < ks.length - 1 && ks[i + 1].t <= t) i++; const a = ks[i], b = ks[Math.min(ks.length - 1, i + 1)], e = b.t > a.t ? jerk(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))) : 0;
    if (a.v === 'hang' && (b.v === 'hang' || e === 0)) return;
    // hands travel on a curve round the shoulder, not straight through the body
    const p0 = place(a.v).sub(S), p1 = place(b.v).sub(S), len = p0.length() + (p1.length() - p0.length()) * e, dir = p0.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(dir, p1.clone().normalize()), to = dir.applyQuaternion(new THREE.Quaternion().slerp(q, e)).multiplyScalar(Math.min(l1 + l2 - 0.004, Math.max(Math.abs(l1 - l2) + 0.02, len)));
    const d = to.length(), n0 = to.clone().normalize(), side = pole(a.v).lerp(pole(b.v), e); side.addScaledVector(n0, -side.dot(n0)).normalize(); const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), u1 = n0.clone().multiplyScalar(ca * l1).addScaledVector(side, Math.sqrt(Math.max(0, 1 - ca * ca)) * l1), low = to.clone().sub(u1);
    const w = (a.v === 'hang' ? e : b.v === 'hang' ? 1 - e : 1), set = (j: number, v: THREE.Vector3, bone: number) => { const cur = R.off[bone].clone().applyQuaternion(W[j]).normalize(); W[j] = new THREE.Quaternion().setFromUnitVectors(cur, v.clone().normalize()).multiply(W[j]); };
    set(up, u1, lo); W[lo] = W[up].clone().multiply(local(lo)); set(lo, low, ha); const tw = ((a.v === 'hang' ? 0 : a.v.turn ?? 0) * (1 - e) + (b.v === 'hang' ? 0 : b.v.turn ?? 0) * e) * D * w;
    if (tw) W[lo] = new THREE.Quaternion().setFromAxisAngle(low.clone().normalize(), tw).multiply(W[lo]);
    for (const j of [ha, ...kids]) W[j] = W[JOINTS[j].parent].clone().multiply(local(j));
  }
}
