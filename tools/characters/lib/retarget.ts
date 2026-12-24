/**
 * Motion capture (BVH) onto our rig, offline.
 *  - Every joint takes the source's world rotation since its zero pose, after a rotation that lines our rest bone up with the source's.
 *  - Trunk, neck and head are calibrated on the performer standing at ease: that stance becomes our upright rest, so a capture suit's
 *    offsets and the difference in spine shape do not turn into a stoop.
 *  - Legs are then solved so that the ankles go where the performer's went (scaled by leg length), which keeps contact on other proportions.
 */
import * as THREE from 'three';
import { JOINTS, JOINT_INDEX as JI, NUM_JOINTS } from '../../../src/characters/rig.ts';
import { bvhWorld, type Bvh } from './bvh.ts';

export type JointMap = Record<string, string>;
const sided = (m: (s: 'l' | 'r', S: 'Left' | 'Right') => JointMap): JointMap => ({ ...m('l', 'Left'), ...m('r', 'Right') });
export const MAP_100STYLE: JointMap = { pelvis: 'Hips', spine_01: 'Chest', spine_02: 'Chest2', spine_03: 'Chest4', neck_01: 'Neck', Head: 'Head',
  ...sided((s, S) => ({ [`clavicle_${s}`]: `${S}Collar`, [`upperarm_${s}`]: `${S}Shoulder`, [`lowerarm_${s}`]: `${S}Elbow`, [`hand_${s}`]: `${S}Wrist`, [`thigh_${s}`]: `${S}Hip`, [`calf_${s}`]: `${S}Knee`, [`foot_${s}`]: `${S}Ankle`, [`ball_${s}`]: `${S}Toe` })) };
export const MAP_ACCAD: JointMap = { pelvis: 'Hips', spine_01: 'ToSpine', spine_02: 'Spine', spine_03: 'Spine1', neck_01: 'Neck', Head: 'Head',
  ...sided((s, S) => ({ [`clavicle_${s}`]: `${S}Shoulder`, [`upperarm_${s}`]: `${S}Arm`, [`lowerarm_${s}`]: `${S}ForeArm`, [`hand_${s}`]: `${S}Hand`, [`thigh_${s}`]: `${S}UpLeg`, [`calf_${s}`]: `${S}Leg`, [`foot_${s}`]: `${S}Foot`, [`ball_${s}`]: `${S}ToeBase` })) };
export const MAP_BIPED: JointMap = { pelvis: 'Bip01 Pelvis', spine_01: 'Bip01 Spine', spine_02: 'Bip01 Spine1', spine_03: 'Bip01 Spine2', neck_01: 'Bip01 Neck', Head: 'Bip01 Head',
  ...sided((s, S) => ({ [`clavicle_${s}`]: `Bip01 ${S[0]} Clavicle`, [`upperarm_${s}`]: `Bip01 ${S[0]} UpperArm`, [`lowerarm_${s}`]: `Bip01 ${S[0]} Forearm`, [`hand_${s}`]: `Bip01 ${S[0]} Hand`, [`thigh_${s}`]: `Bip01 ${S[0]} Thigh`, [`calf_${s}`]: `Bip01 ${S[0]} Calf`, [`foot_${s}`]: `Bip01 ${S[0]} Foot`, [`ball_${s}`]: `Bip01 ${S[0]} Toe0` })) };
/** the joints a body-only capture moves (fingers, jaw and eyes come from the runtime's own layers) */
export const BODY_JOINTS = JOINTS.map((j, i) => (/^(thumb|index|middle|ring|pinky)_|^jaw$|^eye_|^root$/.test(j.name) ? -1 : i)).filter((i) => i >= 0);
/**
 * Joints whose standing pose is ours, and only the change from it is taken over: how a skeleton is built there says nothing about how its owner stands.
 * The collarbones belong here: turned to run the way the source's collarbones run, they carried every shoulder 6 cm forward (round back, head thrust out).
 */
const TRUNK = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r'];

export interface Calib { q: Map<string, THREE.Quaternion>; hipY: number; ankleY: Record<'l' | 'r', number>; toeY: Record<'l' | 'r', number>; /** source world rotation -> ours, per joint, when taken from one standing frame */ A?: (THREE.Quaternion | null)[] }
export interface Take { frames: number; dt: number; /** frames x joints: world rotation */ world: THREE.Quaternion[][]; pelvis: THREE.Vector3[]; ankle: Record<'l' | 'r', THREE.Vector3[]>; ball: Record<'l' | 'r', THREE.Vector3[]>; facing: number[]; scale: number }

const yawOf = (q: THREE.Quaternion) => { const v = new THREE.Vector3(0, 0, 1).applyQuaternion(q); return Math.atan2(v.x, v.z); };
const Y = new THREE.Vector3(0, 1, 0);

export class Retargeter {
  readonly rest: THREE.Vector3[]; readonly off: THREE.Vector3[];
  constructor(restJoints: number[][], readonly map: JointMap) {
    const lo = Math.min(...restJoints.map((p) => p[1]));
    this.rest = restJoints.map((p) => new THREE.Vector3(p[0], p[1] - 0 * lo, p[2]));
    this.off = this.rest.map((p, j) => (JOINTS[j].parent < 0 ? p.clone() : p.clone().sub(this.rest[JOINTS[j].parent])));
  }
  private arrays(b: Bvh) { return { Q: new Float64Array(b.joints.length * 4), P: new Float64Array(b.joints.length * 3) }; }
  private src(b: Bvh, n: string) { const i = b.index.get(this.map[n]); if (i === undefined) throw new Error(`retarget: no source joint for ${n}`); return i; }

  /** The mean standing pose of a neutral take, turned to face +Z. */
  calibrate(b: Bvh, from: number, to: number): Calib {
    const { Q, P } = this.arrays(b), sum = new Map(TRUNK.map((n) => [n, new THREE.Vector4()])), c: Calib = { q: new Map(), hipY: 0, ankleY: { l: 0, r: 0 }, toeY: { l: 0, r: 0 } }; let n = 0;
    for (let f = from; f < to; f += 5) {
      bvhWorld(b, f, Q, P); n++;
      const un = new THREE.Quaternion().setFromAxisAngle(Y, -yawOf(new THREE.Quaternion().fromArray(Q, this.src(b, 'spine_02') * 4)));
      for (const t of TRUNK) { const q = un.clone().multiply(new THREE.Quaternion().fromArray(Q, this.src(b, t) * 4)), s = sum.get(t)!, k = s.x * q.x + s.y * q.y + s.z * q.z + s.w * q.w < 0 ? -1 : 1; s.x += q.x * k; s.y += q.y * k; s.z += q.z * k; s.w += q.w * k; }
      c.hipY += P[this.src(b, 'pelvis') * 3 + 1];
      for (const s of ['l', 'r'] as const) { c.ankleY[s] += P[this.src(b, `foot_${s}`) * 3 + 1]; c.toeY[s] += P[this.src(b, `ball_${s}`) * 3 + 1]; }
    }
    for (const t of TRUNK) { const s = sum.get(t)!; c.q.set(t, new THREE.Quaternion(s.x, s.y, s.z, s.w).normalize()); }
    c.hipY /= n; for (const s of ['l', 'r'] as const) { c.ankleY[s] /= n; c.toeY[s] /= n; }
    return c;
  }

  /**
   * From one frame of the performer standing with the arms down, for files whose zero pose is no pose at all (ACCAD): the trunk upright,
   * the feet flat, every limb along the performer's own.
   */
  calibrateAt(b: Bvh, f: number): Calib {
    const { Q, P } = this.arrays(b); bvhWorld(b, f, Q, P);
    const p = (n: string) => new THREE.Vector3().fromArray(P, this.src(b, n) * 3), S = (n: string) => new THREE.Quaternion().fromArray(Q, this.src(b, n) * 4);
    const across = p('thigh_l').sub(p('thigh_r')), yaw = Math.atan2(-across.z, across.x), face = new THREE.Quaternion().setFromAxisAngle(Y, yaw), c: Calib = { q: new Map(), hipY: p('pelvis').y, ankleY: { l: p('foot_l').y, r: p('foot_r').y }, toeY: { l: p('ball_l').y, r: p('ball_r').y } };
    const next = (n: string) => { const s = n.slice(-1); return ({ upperarm: `lowerarm_${s}`, lowerarm: `hand_${s}`, thigh: `calf_${s}`, calf: `foot_${s}` } as Record<string, string>)[n.slice(0, -2)]; };
    c.A = JOINTS.map((j, i) => {
      if (!this.map[j.name]) return null; const n = j.name; let O = face.clone();
      if (next(n)) O = new THREE.Quaternion().setFromUnitVectors(this.off[JI[next(n)]].clone().applyQuaternion(face).normalize(), p(next(n)).sub(p(n)).normalize()).multiply(face);
      else if (/^hand_/.test(n)) { const s = n.slice(-1); O = new THREE.Quaternion().setFromUnitVectors(this.off[JI[`middle_01_${s}`]].clone().applyQuaternion(face).normalize(), p(n).sub(p(`lowerarm_${s}`)).normalize()).multiply(face); }
      else if (/^(foot|ball)_/.test(n)) { const s = n.slice(-1), o = this.off[JI[`ball_${s}`]], u = p(`ball_${s}`).sub(p(`foot_${s}`)); O = new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(u.x, u.z) - Math.atan2(o.x, o.z)); }
      void i; return S(n).invert().multiply(O);
    });
    return c;
  }

  take(b: Bvh, cal: Calib): Take {
    const { Q, P } = this.arrays(b); bvhWorld(b, -1, Q, P);
    const v = (n: string) => new THREE.Vector3().fromArray(P, this.src(b, n) * 3), child: Record<string, string> = {};
    for (const s of ['l', 'r']) Object.assign(child, { [`clavicle_${s}`]: `upperarm_${s}`, [`upperarm_${s}`]: `lowerarm_${s}`, [`lowerarm_${s}`]: `hand_${s}`, [`thigh_${s}`]: `calf_${s}`, [`calf_${s}`]: `foot_${s}` });
    // our rest bone -> the source's zero-pose bone
    const A: (THREE.Quaternion | null)[] = cal.A ?? JOINTS.map((j, i) => {
      if (!this.map[j.name]) return null;
      if (TRUNK.includes(j.name)) return cal.q.get(j.name)!.clone().invert();
      const s = j.name.slice(-1);
      if (/^(foot|ball)_/.test(j.name)) { // flat on the ground in both: only the way the foot points differs
        const o = this.rest[JI[`ball_${s}`]].clone().sub(this.rest[JI[`foot_${s}`]]), u = v(`ball_${s}`).sub(v(`foot_${s}`));
        return new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(u.x, u.z) - Math.atan2(o.x, o.z));
      }
      if (/^hand_/.test(j.name)) return new THREE.Quaternion().setFromUnitVectors(this.rest[JI[`middle_01_${s}`]].clone().sub(this.rest[i]).normalize(), v(`hand_${s}`).sub(v(`lowerarm_${s}`)).normalize());
      return new THREE.Quaternion().setFromUnitVectors(this.rest[JI[child[j.name]]].clone().sub(this.rest[i]).normalize(), v(child[j.name]).sub(v(j.name)).normalize());
    });
    const legS = v('thigh_l').distanceTo(v('calf_l')) + v('calf_l').distanceTo(v('foot_l')), legO = this.off[JI.calf_l].length() + this.off[JI.foot_l].length(), k = legO / legS;
    const T: Take = { frames: b.frames, dt: b.dt, world: [], pelvis: [], ankle: { l: [], r: [] }, ball: { l: [], r: [] }, facing: [], scale: k };
    for (let f = 0; f < b.frames; f++) {
      bvhWorld(b, f, Q, P); const W: THREE.Quaternion[] = [];
      for (let j = 0; j < NUM_JOINTS; j++) {
        const n = this.map[JOINTS[j].name];
        if (!n) { W.push(j === 0 ? new THREE.Quaternion() : W[JOINTS[j].parent].clone()); continue; }
        W.push(new THREE.Quaternion().fromArray(Q, b.index.get(n)! * 4).multiply(A[j]!).normalize());
      }
      const hp = new THREE.Vector3().fromArray(P, this.src(b, 'pelvis') * 3), pel = new THREE.Vector3(hp.x * k, 0, hp.z * k);
      // the hips as high over the ankles as the performer's (our rest pose stands with the legs spread, a centimetre lower: every knee stayed bent)
      { const up = (P[this.src(b, 'thigh_l') * 3 + 1] + P[this.src(b, 'thigh_r') * 3 + 1] - cal.ankleY.l - cal.ankleY.r) / 2, o = this.off[JI.thigh_l].clone().add(this.off[JI.thigh_r]).multiplyScalar(0.5).applyQuaternion(W[JI.pelvis]); pel.y = (this.rest[JI.foot_l].y + this.rest[JI.foot_r].y) / 2 + up * k - o.y; }
      T.pelvis.push(pel); T.facing.push(yawOf(W[JI.spine_02]));
      for (const s of ['l', 'r'] as const) {
        // where the performer's ankle was from his own hip, on our hip; its height over the ground from standing
        const hipO = pel.clone().add(this.off[JI[`thigh_${s}`]].clone().applyQuaternion(W[JI.pelvis])), d = new THREE.Vector3().fromArray(P, this.src(b, `foot_${s}`) * 3).sub(new THREE.Vector3().fromArray(P, this.src(b, `thigh_${s}`) * 3)).multiplyScalar(k);
        const a = hipO.add(d); a.y = this.rest[JI[`foot_${s}`]].y + (P[this.src(b, `foot_${s}`) * 3 + 1] - cal.ankleY[s]) * k;
        T.ankle[s].push(a); T.ball[s].push(a.clone().add(this.off[JI[`ball_${s}`]].clone().applyQuaternion(W[JI[`foot_${s}`]])));
      }
      T.world.push(W);
    }
    return T;
  }

  /** Two-bone solve in world rotations: the ankle to its target, the knee in the plane it was in. Returns how far short the leg fell (m). */
  solveLeg(W: THREE.Quaternion[], pelvis: THREE.Vector3, s: 'l' | 'r', target: THREE.Vector3): number {
    const th = JI[`thigh_${s}`], ca = JI[`calf_${s}`], fo = JI[`foot_${s}`], hip = pelvis.clone().add(this.off[th].clone().applyQuaternion(W[JI.pelvis]));
    const u0 = this.off[ca].clone().applyQuaternion(W[th]), l0 = this.off[fo].clone().applyQuaternion(W[ca]), l1 = u0.length(), l2 = l0.length();
    const to = target.clone().sub(hip), full = l1 + l2 - 5e-4, dist = Math.min(to.length(), full), miss = to.length() - dist, dir = to.normalize();
    // the knee's side: as captured, and forward when the leg is straight
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(W[JI.pelvis]), side = u0.clone().addScaledVector(dir, -u0.dot(dir)).addScaledVector(fwd, 0.02); side.addScaledVector(dir, -side.dot(dir)).normalize();
    const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), a = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const u1 = dir.clone().multiplyScalar(Math.cos(a) * l1).addScaledVector(side, Math.sin(a) * l1), low = hip.clone().addScaledVector(dir, dist).sub(hip.clone().add(u1));
    W[th] = new THREE.Quaternion().setFromUnitVectors(u0.normalize(), u1.normalize()).multiply(W[th]);
    W[ca] = new THREE.Quaternion().setFromUnitVectors(l0.normalize(), low.normalize()).multiply(W[ca]);
    return miss;
  }
  locals(W: THREE.Quaternion[]): THREE.Quaternion[] { return W.map((q, j) => (JOINTS[j].parent < 0 ? q.clone() : W[JOINTS[j].parent].clone().invert().multiply(q)).normalize()); }
}
