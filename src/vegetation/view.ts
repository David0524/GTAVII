/**
 * Which instances the main pass draws (vegetation stream, 2026-12-23). One InstancedMesh is one draw for the whole park, so three
 * cannot cull inside it: trees behind the camera cost as much as those in front. Owners fill their buffers with what the camera
 * can see first and the rest after; the main pass draws the first part, shadow passes draw all of it (a tree behind you still
 * shades the ground ahead).
 *
 *   refill   when the camera leaves the covered range (turned TURN degrees, moved MOVE metres, zoomed) or on the owner's tick
 *   covered  the view grown by GROW degrees each way and PAD metres, so nothing enters it between refills
 *   cut      a camera outside the covered range (a cut, a map or mirror view) draws everything that frame: nothing goes missing
 * ?vegcullold: everything, every pass (A/B).
 */
import * as THREE from 'three/webgpu';

/** ?vegnew=0: without what came on 2026-12-30/31 near the eye: grass blades, bench rows, litter on the lawn, dry leaves, animals (timing's A/B; the leaves have ?novegnear) */
export const VEG_NEW = !(typeof location !== 'undefined' && location.search.includes('vegnew=0'));
const OFF = typeof location !== 'undefined' && location.search.includes('vegcullold');
const RAD = Math.PI / 180, TURN = 13, GROW = 18, MOVE = 2.5, PAD = 3;

const camPos = (c: THREE.Camera, out: THREE.Vector3) => out.setFromMatrixPosition(c.matrixWorld), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3();

export class ViewSet {
  private pos = new THREE.Vector3(1e9, 0, 0); private quat = new THREE.Quaternion(); private inv = new THREE.Matrix4();
  private tx = 0; private ty = 0; private sx = 1; private cx = 0; private sy = 1; private cy = 0; private on = false;

  /** aim the set at a camera; without one (or a flat camera) it covers everything */
  aim(cam?: THREE.Camera | null) {
    const c = cam as THREE.PerspectiveCamera | undefined; this.on = !OFF && !!c?.isPerspectiveCamera; if (!this.on) return;
    c!.updateMatrixWorld(); c!.matrixWorld.decompose(this.pos, this.quat, _s); this.inv.copy(c!.matrixWorld).invert();
    this.tx = 1 / c!.projectionMatrix.elements[0]; this.ty = 1 / c!.projectionMatrix.elements[5];
    const a = Math.min(89 * RAD, Math.atan(this.tx) + GROW * RAD), b = Math.min(89 * RAD, Math.atan(this.ty) + GROW * RAD);
    this.sx = Math.sin(a); this.cx = Math.cos(a); this.sy = Math.sin(b); this.cy = Math.cos(b);
  }
  /** is this camera's view inside what the set was aimed for? */
  covers(cam?: THREE.Camera | null): boolean {
    const c = cam as THREE.PerspectiveCamera | undefined; if (!this.on || !c?.isPerspectiveCamera) return false;
    const e = c.projectionMatrix.elements; if (1 / e[0] > this.tx * 1.02 || 1 / e[5] > this.ty * 1.02) return false;
    if (camPos(c, _p).distanceToSquared(this.pos) > MOVE * MOVE) return false;
    c.matrixWorld.decompose(_p, _q, _s); return _q.angleTo(this.quat) < TURN * RAD;
  }
  /** can a sphere show in the covered range? */
  sees(x: number, y: number, z: number, r: number): boolean {
    if (!this.on) return true;
    const v = _v.set(x, y, z).applyMatrix4(this.inv), R = r + PAD, d = -v.z;
    return d > -R && Math.abs(v.x) * this.cx - d * this.sx < R && Math.abs(v.y) * this.cy - d * this.sy < R;
  }
}

/** the widest-spread sun cascade seen lately is not the near one: `near` tells the every-frame, finest map from the cached far ones */
let finest = Infinity, finestAt = 0;
export const nearShadow = (sc: THREE.Camera) => {
  const o = sc as THREE.OrthographicCamera; if (!o.isOrthographicCamera) return true; // lamp spots
  const w = o.right - o.left, t = performance.now(); if (w <= finest * 1.02 || t - finestAt > 2000) { finest = w; finestAt = t; return true; }
  return false;
};

interface Counts { main: number; shadow: number; far: number }
type Passes = { counts?: Counts; inShadow?: boolean };
/** Hook one mesh's draw count to the pass that draws it. Call once; then setCounts() at every refill. */
export function perPass(mesh: THREE.Mesh, view: ViewSet) {
  const u = mesh.userData as Passes, put = (n: number) => { const im = mesh as THREE.InstancedMesh; if (im.isInstancedMesh) im.count = n; else (mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n; };
  u.counts = { main: 0, shadow: 0, far: 0 };
  mesh.onBeforeShadow = ((_r: unknown, _o: unknown, _c: unknown, sc: THREE.Camera) => { u.inShadow = true; put(nearShadow(sc) ? u.counts!.shadow : u.counts!.far); }) as never;
  mesh.onAfterShadow = (() => { u.inShadow = false; }) as never;
  mesh.onBeforeRender = ((_r: unknown, _s: unknown, cam: THREE.Camera) => { if (!u.inShadow) put(u.counts!.main < 0 ? 0 : view.covers(cam) ? u.counts!.main : u.counts!.shadow); }) as never;
}
/** main: seen by the covered view (-1: shadows only) · shadow: all of them · far: what the coarse cached cascades draw (default all) */
export function setCounts(mesh: THREE.Mesh, main: number, shadow: number, far = shadow) {
  const c = (mesh.userData as Passes).counts!; c.main = main; c.shadow = shadow; c.far = far;
  const all = Math.max(shadow, far); mesh.visible = all > 0;
  if ((mesh as THREE.InstancedMesh).isInstancedMesh) (mesh as THREE.InstancedMesh).count = all; else (mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = all;
}
/** instances the main pass draws right now */
export const mainCount = (mesh: THREE.Mesh) => Math.max(0, (mesh.userData as Passes).counts?.main ?? (mesh as THREE.InstancedMesh).count ?? 0);

/** a cheap order-sensitive fingerprint: buffers whose contents did not change are not sent again */
export const mixSig = (h: number, a: number) => (Math.imul(h ^ (a | 0), 0x01000193) + 0x9e3779b9) | 0;
