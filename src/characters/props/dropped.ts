/**
 * Something let go of (a shopping bag in a tackle): the same triangles of the body mesh, drawn by a mesh of their own that falls and
 * lies on the ground. It shares the body's buffers and material, and a skeleton of the same size whose bones all stand for the
 * thing itself, so no shader is built for it: a new one would stall the frame of the tackle.
 */
import * as THREE from 'three/webgpu';
import type { CarriedRange } from '../build/accessories';

export interface DroppedProp { mesh: THREE.SkinnedMesh; bone: THREE.Bone; broad: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; half: number; t: number; rest: boolean; end(): void }
const _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3(), _c = new THREE.Vector3();

export function dropProp(body: THREE.SkinnedMesh, r: CarriedRange, vel: [number, number, number], n: number): DroppedProp | null {
  const g = body.geometry, I = g.index!.array, P = g.attributes.position, sj = g.attributes.skinIndex, tri: number[] = [];
  for (let i = 0; i < I.length; i += 3) if (I[i] >= r.v0 && I[i] < r.v1) tri.push(I[i], I[i + 1], I[i + 2]);
  if (!tri.length) return null;
  const sk = body.skeleton, hand = sj.getX(r.v0), src = sk.bones[hand];
  // in the hand's own frame: the centre it turns about, and its broad side (the largest face's normal), which ends upright
  const inv = sk.boneInverses[hand], bb = new THREE.Box3(), p = new THREE.Vector3(); for (let v = r.v0; v < r.v1; v++) bb.expandByPoint(p.fromBufferAttribute(P as THREE.BufferAttribute, v).applyMatrix4(body.bindMatrix).applyMatrix4(inv));
  const c = bb.getCenter(new THREE.Vector3()), at = (v: number) => new THREE.Vector3().fromBufferAttribute(P as THREE.BufferAttribute, v).applyMatrix4(body.bindMatrix).applyMatrix4(inv), broad = new THREE.Vector3(0, 1, 0); let big = 0;
  for (let i = 0; i < tri.length; i += 3) { const a = at(tri[i]), n1 = at(tri[i + 1]).sub(a).cross(at(tri[i + 2]).sub(a)), l = n1.length(); if (l > big) { big = l; broad.copy(n1).divideScalar(l); } }
  let lo = Infinity, hi = -Infinity; for (let v = r.v0; v < r.v1; v++) { const q = at(v).dot(broad); lo = Math.min(lo, q); hi = Math.max(hi, q); }
  const bone = new THREE.Bone(); src.matrixWorld.decompose(bone.position, bone.quaternion, bone.scale); bone.position.copy(c).applyMatrix4(src.matrixWorld);
  const toC = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z);
  const bones = sk.bones.map(() => bone), geo = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) geo.setAttribute(k, a); geo.setIndex(tri); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const mesh = new THREE.SkinnedMesh(geo, body.material); mesh.name = `dropped:${r.id}`; mesh.castShadow = body.castShadow; mesh.receiveShadow = body.receiveShadow; mesh.frustumCulled = false;
  mesh.add(bone); // (the bone moves in the world: the mesh stays at the origin)
  mesh.bind(new THREE.Skeleton(bones, sk.boneInverses.map(() => toC.clone().multiply(inv))), body.bindMatrix.clone()); mesh.bindMode = THREE.DetachedBindMode; mesh.bindMatrixInverse.identity();
  const s = n % 2 ? -1 : 1;
  return { mesh, bone, broad, half: (hi - lo) / 2, t: 0, rest: false, v: new THREE.Vector3(vel[0] * 0.75, vel[1] + 0.6, vel[2] * 0.75).add(_d.set(vel[2], 0, -vel[0]).multiplyScalar(0.08 * s)), w: new THREE.Vector3(2.2 * s, 1.4, -1.8 * s),
    end() { mesh.removeFromParent(); mesh.skeleton.dispose(); for (const k of Object.keys(geo.attributes)) geo.deleteAttribute(k); geo.dispose(); } };
}
/** falls, slides to a stop and turns onto its broad side */
export function stepDropped(d: DroppedProp, dt: number, ground: ((x: number, z: number) => { y: number } | null | undefined) | null | undefined) {
  if (dt <= 0) return; const b = d.bone; d.t += dt; d.v.y -= 9.8 * dt; b.position.addScaledVector(d.v, dt);
  const floor = (ground?.(b.position.x, b.position.z)?.y ?? 0) + d.half + 0.004, low = b.position.y <= floor;
  _n.copy(d.broad).applyQuaternion(b.quaternion); if (_n.y < 0) _n.negate();
  if (!low) { const a = d.w.length() * dt; if (a > 0) b.quaternion.premultiply(_q.setFromAxisAngle(_c.copy(d.w).normalize(), a)); }
  // near and on the ground the broad side comes down
  const near = Math.max(0, 1 - Math.max(0, b.position.y - floor) / 0.35), k = 1 - Math.exp(-dt * 14 * near); if (k > 0) { _q.setFromUnitVectors(_n, _up); b.quaternion.premultiply(_q.slerp(new THREE.Quaternion(), 1 - k)); }
  if (low) { b.position.y = floor; if (d.v.y < -1) d.v.y *= -0.18; else d.v.y = 0; const f = Math.exp(-dt * 7); d.v.x *= f; d.v.z *= f; if (d.t > 0.6 && Math.hypot(d.v.x, d.v.z) < 0.03 && _n.y > 0.999) d.rest = true; }
  b.updateMatrixWorld(true);
}
