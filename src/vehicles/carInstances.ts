import * as THREE from 'three/webgpu';
import { abs, attribute, cos, floor, Fn, If, normalLocal, positionLocal, positionPrevious, sign, sin, varyingProperty, vec3, vec4 } from 'three/tsl';

/**
 * Traffic and parked cars drawn as copies of one mesh, without three's InstancedMesh.
 *
 * InstancedMesh put every slot's matrix (25 KB for 400 slots) in a uniform buffer, and three uploads a uniform buffer
 * at every draw, moved or not; the per-car values were 'dynamic' attributes, which it also uploads at every draw. That
 * was over half of a traffic draw's main-thread cost (PERF budget.ts, 6037f1df's tree: 38 of 65-80 us for bindings and
 * 13 for geometry, against 9 and 2 for a city draw). Here one buffer holds everything about a car, and only the cars
 * in use are uploaded, once, when they change.
 *
 * A car stands at x, y, z and turns by yaw: four numbers, and four more for where it was last frame (motion vectors).
 * `?vehinst=0` goes back to InstancedMesh.
 */
export const VEH_INST = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehinst') !== '0'; } catch { return true; } })();

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** Where a pixel sits on the car, and the way it faces: the paint's patterns stay with a car that moves and turns. */
const carPD: N = varyingProperty('vec4', 'vCarP');
export const carP: N = carPD.xyz, carN: N = varyingProperty('vec3', 'vCarN');
/** How far down the driver has ducked, 0..1: whole turns added to the heading carry it (`headingWith`), so it takes no attribute. */
export const carDuck: N = carPD.w;
const TURN = Math.PI * 2;
export const headingWith = (yaw: number, duck: number) => (duck > 0 ? yaw - Math.round(yaw / TURN) * TURN + Math.round(duck * 16) * TURN : yaw);
const turned = (v: N, yaw: N): N => { const s: N = sin(yaw), c: N = cos(yaw); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };
/** positionNode of every material drawn by CarInstances. */
export const carPosition: N = (Fn((builder: { needsPreviousData?(): boolean; hasGeometryAttribute(n: string): boolean }) => {
  const at: N = attribute('instAt', 'vec4'), p: N = (positionLocal as N).toVar();
  carPD.assign(vec4(p, floor(at.w.div(TURN).add(0.5)).div(16).clamp(0, 1)));
  const nrm = builder.hasGeometryAttribute('normal');
  if (nrm) carN.assign(normalLocal);
  // front wheels turn about their kingpin (steer.ts): the paint's patterns above stay with the unturned car
  if (builder.hasGeometryAttribute('kps') && builder.hasGeometryAttribute('instHead')) {
    const code: N = (attribute('kps', 'vec4') as N).w, a: N = (attribute('instHead', 'vec4') as N).w;
    If(code.greaterThan(0.5).and(abs(a).greaterThan(0.001)), () => {
      const k: N = floor(code.div(10000)), piv: N = vec3(code.sub(k.mul(10000)).div(1000).mul(sign(p.x)), 0, k.div(100).sub(8));
      p.assign(turned(p.sub(piv), a).add(piv));
      if (nrm) (normalLocal as N).assign(turned(normalLocal, a));
    });
  }
  if (nrm) (normalLocal as N).assign(turned(normalLocal, at.w));
  if (builder.needsPreviousData?.()) { const was: N = attribute('instWas', 'vec4'); (positionPrevious as N).assign(turned(p, was.w).add(was.xyz)); }
  return turned(p, at.w).add(at.xyz);
}) as any)();

/** `?vehindex=0`: triangles that share no corners, as before. */
const VEH_INDEX = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehindex') !== '0'; } catch { return true; } })();
/**
 * The same triangles with their equal corners shared (every attribute the same, bit for bit), so the graphics card works
 * a corner out once and not for each triangle at it. Same picture.
 */
export function shareCorners(g: THREE.BufferGeometry): THREE.BufferGeometry { const it = shareCornersSteps(g); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** The same, some corners a step. */
export function* shareCornersSteps(g: THREE.BufferGeometry): Generator<void, THREE.BufferGeometry> {
  if (!VEH_INDEX || g.index) return g;
  const n = g.getAttribute('position').count, atts = Object.entries(g.attributes) as [string, THREE.BufferAttribute][];
  const stride = atts.reduce((a, [, x]) => a + x.itemSize, 0), all = new Float32Array(n * stride), bits = new Uint32Array(all.buffer);
  let o = 0;
  for (const [, x] of atts) { for (let i = 0; i < n; i++) for (let k = 0; k < x.itemSize; k++) all[i * stride + o + k] = x.array[i * x.itemSize + k] + 0; o += x.itemSize; yield; } // (+ 0: no minus zero)
  const cap = 1 << Math.ceil(Math.log2(Math.max(4, n * 2))), table = new Int32Array(cap).fill(-1), keep: number[] = [], idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    if (i % 4096 === 4095) yield;
    let h = 2166136261; const a = i * stride;
    for (let k = 0; k < stride; k++) { h = Math.imul(h ^ bits[a + k], 16777619); h ^= h >>> 15; }
    for (let s = h & (cap - 1); ; s = (s + 1) & (cap - 1)) {
      const j = table[s];
      if (j < 0) { table[s] = keep.length; idx[i] = keep.length; keep.push(i); break; }
      const b = keep[j] * stride; let k = 0; while (k < stride && bits[a + k] === bits[b + k]) k++;
      if (k === stride) { idx[i] = j; break; }
    }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, x] of atts) {
    const arr = new Float32Array(keep.length * x.itemSize);
    keep.forEach((v, j) => { for (let k = 0; k < x.itemSize; k++) arr[j * x.itemSize + k] = x.array[v * x.itemSize + k] + 0; });
    out.setAttribute(name, new THREE.BufferAttribute(arr, x.itemSize)); yield;
  }
  out.setIndex(new THREE.BufferAttribute(keep.length > 65535 ? idx : Uint16Array.from(idx), 1));
  return out;
}

/** Copies of one geometry, each at its own place; `extra` lists more per-car values (name, size). */
export class CarInstances extends THREE.Mesh {
  readonly isCarInstances = true;
  private readonly data: THREE.InstancedInterleavedBuffer;
  private readonly stride: number;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly capacity: number, extra: readonly (readonly [string, number])[] = []) {
    const g = new THREE.InstancedBufferGeometry();
    for (const [n, a] of Object.entries(geo.attributes)) g.setAttribute(n, a);
    g.setIndex(geo.index); g.instanceCount = 0;
    const all = [['instAt', 4], ['instWas', 4], ...extra] as [string, number][];
    const stride = all.reduce((a, [, n]) => a + n, 0), data = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * stride), stride);
    let o = 0; for (const [name, n] of all) { g.setAttribute(name, new THREE.InterleavedBufferAttribute(data, n, o)); o += n; }
    super(g, mat);
    this.data = data; this.stride = stride;
    this.frustumCulled = false; this.visible = false;
  }
  value(name: string) { return this.geometry.getAttribute(name) as unknown as THREE.InterleavedBufferAttribute; }
  /** Put copy `i` at x, y, z, turned by yaw; `was` is where it stood last frame. */
  place(i: number, x: number, y: number, z: number, yaw: number, was?: Readonly<ArrayLike<number>>) {
    const a = this.data.array as Float32Array, o = i * this.stride;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw;
    a[o + 4] = was ? was[0] : x; a[o + 5] = was ? was[1] : y; a[o + 6] = was ? was[2] : z; a[o + 7] = was ? was[3] : yaw;
  }
  /** Draw the first n and upload them. */
  show(n: number) {
    (this.geometry as THREE.InstancedBufferGeometry).instanceCount = n; this.visible = n > 0;
    if (!n) return;
    this.data.clearUpdateRanges(); this.data.addUpdateRange(0, n * this.stride); this.data.needsUpdate = true;
  }
  /** Nothing picks traffic by ray (the sim answers that), and Mesh would test one copy at the origin. */
  override raycast() { /* none */ }
}
