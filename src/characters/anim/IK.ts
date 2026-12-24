/**
 * Procedural layers on a posed skeleton (world space): analytic two-bone IK (legs on curbs,
 * stairs and slopes; arms to doors, rails and steering wheels), and a look-at that spreads the
 * turn over spine, neck, head and eyes with limits.
 */
import * as THREE from 'three/webgpu';
import { softReach, KNEE_SOFT } from './reach';
export { KNEE_SOFT };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _pole = new THREE.Vector3();
// per-call scratch (lever 3a: no allocations per IK call; tools/characters/alloc-probe.ts)
const _bend = new THREE.Vector3(), _dirT = new THREE.Vector3(), _side = new THREE.Vector3(), _midT = new THREE.Vector3(), _cs = new THREE.Vector3();
const _up = new THREE.Vector3(), _inv = new THREE.Quaternion(), _rw = new THREE.Quaternion(), _ID = new THREE.Quaternion();
const _qa = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1), _X = new THREE.Vector3(1, 0, 0);
// alignToNormal handed rotateWorld its own parent-quaternion scratch (_q2) as the rotation, so the foot was turned by the
// calf's world rotation rather than to the ground normal (an already-level foot moved 1.14 rad, scratch/aliascheck.mts).
// Fixed: rotateWorld's parent scratch is now private. ?oldalign restores the old aliasing for the A/B.
export const OLD_ALIGN = typeof location !== 'undefined' && location.search.includes('oldalign');

export function worldPos(b: THREE.Object3D, out: THREE.Vector3) { return out.setFromMatrixPosition(b.matrixWorld); }

const _qe = new THREE.Quaternion();
/** Rotate bone `b` (local) by a world-space rotation `qw`, then refresh its subtree matrices. */
export function rotateWorld(b: THREE.Object3D, qw: THREE.Quaternion) {
  const parentQ = OLD_ALIGN ? _q2 : _rw;
  if (b.parent) b.parent.getWorldQuaternion(parentQ); else parentQ.identity();
  // local' = parent^-1 * qw * parent * local
  const inv = _inv.copy(parentQ).invert();
  b.quaternion.premultiply(inv.multiply(qw).multiply(parentQ));
  b.updateMatrixWorld(true);
}

/**
 * Two-bone IK: rotates `upper` and `mid` so `end` reaches `target` (clamped to reach), keeping
 * the bend in the plane towards `pole` (world point). Blend 0..1.
 */
export function twoBoneIK(upper: THREE.Bone, mid: THREE.Bone, end: THREE.Bone, target: THREE.Vector3, pole: THREE.Vector3 | null, blend = 1, soft = 0) {
  if (blend <= 0) return;
  worldPos(upper, _a); worldPos(mid, _b); worldPos(end, _c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _t.copy(target);
  if (blend < 1) _t.lerpVectors(_c, target, blend);
  const toT = _v1.subVectors(_t, _a);
  const dist = Math.min(Math.max(softReach(toT.length(), l1 + l2, soft), Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-4);
  if (soft) _t.copy(_a).addScaledVector(toT, dist / (toT.length() || 1));
  // current bend plane normal
  const curDir = _v2.subVectors(_c, _a);
  const bendAxis = _bend.set(0, 0, 0);
  if (pole) bendAxis.crossVectors(curDir, _pole.subVectors(pole, _a)).normalize();
  if (!pole || bendAxis.lengthSq() < 1e-8) bendAxis.crossVectors(curDir, _cs.subVectors(_b, _a)).normalize();
  if (bendAxis.lengthSq() < 1e-8) return;
  // 1) set the knee angle: desired angle at the upper joint from the law of cosines
  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const angA = Math.acos(Math.min(1, Math.max(-1, cosA)));
  // build desired mid position in the plane spanned by toT and the bend direction
  const dirT = _dirT.copy(toT).normalize();
  const side = _side.crossVectors(bendAxis, dirT).normalize();
  const midTarget = _midT.copy(_a).addScaledVector(dirT, Math.cos(angA) * l1).addScaledVector(side, Math.sin(angA) * l1);
  // keep the bend on the same side as the current knee
  const curSide = _cs.subVectors(_b, _a); curSide.addScaledVector(dirT, -curSide.dot(dirT));
  if (curSide.dot(side) < 0 && !pole) midTarget.copy(_a).addScaledVector(dirT, Math.cos(angA) * l1).addScaledVector(side, -Math.sin(angA) * l1);
  // rotate upper so mid goes to midTarget
  _q.setFromUnitVectors(_v1.subVectors(_b, _a).normalize(), _v2.subVectors(midTarget, _a).normalize());
  rotateWorld(upper, _q);
  // rotate mid so end goes to target
  worldPos(mid, _b); worldPos(end, _c);
  _q.setFromUnitVectors(_v1.subVectors(_c, _b).normalize(), _v2.subVectors(_t, _b).normalize());
  rotateWorld(mid, _q);
}

/** Orient a bone so its local +Y (up) axis aligns with a world normal, blended (foot to slope). */
/**
 * Set a foot after the leg IK: its animated world orientation (taken before the IK) tilted by the ground's slope only. On
 * flat ground that is the clip's own foot, heel strike and toe-off included; aligning the foot's up to the normal
 * (alignToNormal) flattened both (board 163: level swing foot, planted toes bent up).
 */
export function setFootWorld(foot: THREE.Object3D, animQ: THREE.Quaternion, n: THREE.Vector3, blend: number) {
  _q.setFromUnitVectors(_Y, n); if (blend < 1) _q.slerp(_ID, 1 - blend);
  _q.multiply(animQ);
  if (foot.parent) foot.quaternion.copy(foot.parent.getWorldQuaternion(_rw).invert()).multiply(_q); else foot.quaternion.copy(_q);
  foot.updateMatrixWorld(true);
}

export function alignToNormal(b: THREE.Bone, n: THREE.Vector3, blend: number) {
  if (blend <= 0) return;
  b.getWorldQuaternion(_q);
  const up = _up.copy(_Y).applyQuaternion(_q);
  _q2.setFromUnitVectors(up, n);
  _q2.slerp(_ID, 1 - blend);
  rotateWorld(b, _q2);
}

/**
 * Look-at: turns the chain [spine_03, neck, head] (weights sum ≈ 1) towards a world target,
 * clamped to a cone, then aims the eyes the rest of the way.
 */
export function lookAt(chain: { bone: THREE.Bone; w: number }[], eyes: THREE.Bone[], head: THREE.Bone, target: THREE.Vector3, blend: number, maxYaw = 1.4, maxPitch = 0.6) {
  if (blend <= 0) return;
  head.updateMatrixWorld(true);
  head.getWorldQuaternion(_q);
  const fwd = _v1.copy(_Z).applyQuaternion(_q);
  worldPos(head, _a);
  const to = _v2.subVectors(target, _a);
  if (to.lengthSq() < 1e-4) return;
  to.normalize();
  // clamp in the body's frame (yaw/pitch relative to the current head forward)
  const yaw = Math.atan2(to.x, to.z) - Math.atan2(fwd.x, fwd.z);
  let dy = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const pitch = Math.asin(Math.max(-1, Math.min(1, to.y))) - Math.asin(Math.max(-1, Math.min(1, fwd.y)));
  dy = Math.max(-maxYaw, Math.min(maxYaw, dy)) * blend;
  const dp = Math.max(-maxPitch, Math.min(maxPitch, pitch)) * blend;
  for (const { bone, w } of chain) {
    _qa.setFromAxisAngle(_Y, dy * w);
    bone.getWorldQuaternion(_q2);
    const right = _ax.copy(_X).applyQuaternion(_q2);
    const qp = _qp.setFromAxisAngle(right, -dp * w);
    rotateWorld(bone, _qa.multiply(qp));
  }
  // eyes: residual
  for (const e of eyes) {
    e.updateMatrixWorld(true);
    e.getWorldQuaternion(_q);
    const ef = _up.copy(_Z).applyQuaternion(_q);
    worldPos(e, _b);
    const et = _ax.subVectors(target, _b).normalize();
    const lim = 0.45;
    const ang = ef.angleTo(et);
    const tt = ang > lim ? lim / ang : 1;
    // (a quaternion of its own: rotateWorld keeps the parent's rotation in _q2, so handed _q2 it turned the eyes by the head's
    // heading instead, up to 177 degrees: empty sockets whenever someone who looks at something faces away from +z)
    rotateWorld(e, _qe.setFromUnitVectors(ef, et).slerp(_ID, 1 - tt * blend));
  }
  void _m;
}
