/**
 * The street furniture's draws, few whatever stands there (PERF, 24 Dec: 40 draws a frame, each about 50 us of main thread).
 *   NearPool  up close: every kind, step and look that shares a material in one BatchedMesh; a slot is written only when what stands in it changes
 *   FarSet    past that: every kind in at most two draws. A vertex shader reads the model from a small table, so one instanced draw holds
 *             all kinds; the short kinds go in one draw, the long ones in the other, so that little is spent on empty triangles
 */
import * as THREE from 'three/webgpu';
import { attribute, cos, float, int, ivec2, select, sin, textureLoad, transformNormalToView, varying, vec3, vertexIndex } from 'three/tsl';
import { applyLampLight } from '../../render/lampLight';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export interface Placed { x: number; y: number; z: number; yaw: number; /** the sidewalk's rise per meter along x and z, for goods that stand flat on it: uprights stay upright, feet follow */ rx?: number; rz?: number }
/** a piece's matrix, laid along the slope under it */
export function onSlope(m: THREE.Matrix4, at: Placed): THREE.Matrix4 { const e = m.elements, a = at.rx ?? 0, b = at.rz ?? 0; for (const c of [0, 4, 8]) e[c + 1] += a * e[c] + b * e[c + 2]; return m; }
export interface Model { position: Float32Array; normal: Float32Array; uv?: Float32Array; color?: Float32Array; index: Uint32Array | Uint16Array }

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);

export class NearPool {
  readonly mesh: THREE.BatchedMesh;
  private ids: number[] = [];
  private held: number[] = [];
  private n = 0; private shown = 0;
  /** `models`: everything of this material, in the order `put` names it */
  constructor(private name: string, private models: Model[], private material: THREE.Material, readonly cap: number) {
    const nv = models.reduce((s, m) => s + m.position.length / 3, 0), ni = models.reduce((s, m) => s + m.index.length, 0), b = (this.mesh = new THREE.BatchedMesh(cap, nv, ni, material));
    for (const m of models) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
      if (m.uv) { g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(m.color!, 3)); }
      g.setIndex(new THREE.BufferAttribute(m.index, 1)); this.ids.push(b.addGeometry(g));
    }
    // culling and sorting each piece would cost the main thread every pass; the list is chosen by distance twice a second
    b.perObjectFrustumCulled = name.endsWith('fruitskin'); /* few and heavy: whole pieces out of view are dropped; everything else is many and light */ b.sortObjects = false; b.frustumCulled = false; b.name = name; b.visible = false;
    for (let i = 0; i < cap; i++) { b.addInstance(this.ids[0]); b.setVisibleAt(i, false); this.held.push(-1); }
  }
  begin() { this.n = 0; }
  /** `item` names the thing that stands there (its place never changes); false when the pool is full */
  put(model: number, item: number, at: Placed): boolean {
    if (this.n >= this.cap) return false; const i = this.n++, key = item * 4096 + model;
    if (this.held[i] !== key) { this.held[i] = key; this.mesh.setGeometryIdAt(i, this.ids[model]); this.mesh.setMatrixAt(i, onSlope(M.compose(P.set(at.x, at.y, at.z), Q.setFromAxisAngle(UP, at.yaw), ONE), at)); }
    return true;
  }
  end() {
    for (let i = this.shown; i < this.n; i++) this.mesh.setVisibleAt(i, true); for (let i = this.n; i < this.shown; i++) this.mesh.setVisibleAt(i, false);
    this.shown = this.n; this.mesh.visible = this.n > 0;
  }
  get count() { return this.n; }
  get full() { return this.n >= this.cap; }
  /** the same draw with one piece in it, for the warm pass */
  one(): THREE.BatchedMesh { const p = new NearPool(this.name, this.models.slice(0, 1), this.material, 1); p.begin(); p.put(0, 0, { x: 0, y: 0, z: 0, yaw: 0 }); p.end(); return p.mesh; }
}

/** kinds of up to this many triangles share the first far draw */
export const SHORT = 80;
const WIDE = 256;
/** every model's triangles laid out in one table, two texels a corner: place and tilt of the light, then color */
export function farTable(models: Model[]) {
  const at: { start: number; corners: number }[] = []; let n = 0; for (const m of models) { at.push({ start: n, corners: m.index.length }); n += m.index.length; }
  const h = Math.max(1, Math.ceil((n * 2) / WIDE)), data = new Float32Array(WIDE * h * 4); let o = 0;
  for (const m of models) for (const i of m.index) {
    // the normal in one number: two parts of 0 to 1 in steps of 1/1023, and the sign of y
    const nx = Math.round((m.normal[i * 3] * 0.5 + 0.5) * 1023), nz = Math.round((m.normal[i * 3 + 2] * 0.5 + 0.5) * 1023), up = m.normal[i * 3 + 1] < 0 ? 1 : 0;
    data.set([m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2], nx + nz * 1024 + up * 1048576], o); data.set([m.color![i * 3], m.color![i * 3 + 1], m.color![i * 3 + 2], 1], o + 4); o += 8;
  }
  return { data, width: WIDE, height: h, at };
}
export function unpackNormal(v: number): [number, number, number] { const down = v >= 1048576, r = down ? v - 1048576 : v, z = Math.floor(r / 1024), x = (r - z * 1024) / 1023 * 2 - 1, w = z / 1023 * 2 - 1, y = Math.sqrt(Math.max(0, 1 - x * x - w * w)); return [x, down ? -y : y, w]; }

export class FarSet {
  readonly meshes: THREE.Mesh[] = [];
  private at: { start: number; corners: number }[];
  private sets: { place: THREE.InstancedBufferAttribute; kind: THREE.InstancedBufferAttribute; g: THREE.InstancedBufferGeometry; mesh: THREE.Mesh; n: number }[] = [];
  constructor(name: string, models: Model[], cap: number) {
    const t = farTable(models); this.at = t.at;
    const tex = new THREE.DataTexture(t.data, t.width, t.height, THREE.RGBAFormat, THREE.FloatType); tex.name = 'furniture:far'; tex.needsUpdate = true;
    const mat = farMaterial(tex);
    for (const long of [false, true]) {
      const c = Math.max(0, ...this.at.filter((a) => a.corners > SHORT * 3 === long).map((a) => a.corners)); const g = new THREE.InstancedBufferGeometry();
      // the shader places the corners; this only says how many there are
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(3, c) * 3), 3));
      const place = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), kind = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
      place.setUsage(THREE.DynamicDrawUsage); kind.setUsage(THREE.DynamicDrawUsage); g.setAttribute('place', place); g.setAttribute('kind', kind); g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.visible = false; mesh.name = `${name}.${long ? 'long' : 'short'}`;
      this.sets.push({ place, kind, g, mesh, n: 0 }); this.meshes.push(mesh);
    }
  }
  begin() { for (const s of this.sets) s.n = 0; }
  put(model: number, at: Placed): boolean {
    const a = this.at[model], s = this.sets[a.corners > SHORT * 3 ? 1 : 0]; if (s.n >= s.place.count) return false;
    s.place.setXYZW(s.n, at.x, at.y, at.z, at.yaw); s.kind.setXY(s.n, a.start, a.corners); s.n++; return true;
  }
  end() { for (const s of this.sets) { s.g.instanceCount = s.n; s.mesh.visible = s.n > 0; s.place.needsUpdate = s.kind.needsUpdate = true; } }
  get count() { return this.sets.reduce((n, s) => n + s.n, 0); }
}

function farMaterial(tex: THREE.DataTexture): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.65, metalness: 0.08 }); m.name = 'furnitureFar';
  const place: N = attribute('place', 'vec4'), kind: N = attribute('kind', 'vec2'), v: N = int(vertexIndex as N), from: N = int(kind.x);
  const corner: N = from.add(select(v.lessThan(int(kind.y)), v, int(0))).mul(2).toVar(); // corners past the model's last all fall on its first: nothing to draw
  const read = (i: N): N => textureLoad(tex, ivec2(i.mod(int(WIDE)), i.div(int(WIDE))) as N), a: N = read(corner).toVar(), c: N = cos(place.w).toVar(), s: N = sin(place.w).toVar();
  const turn = (x: N, y: N, z: N): N => vec3(x.mul(c).add(z.mul(s)), y, z.mul(c).sub(x.mul(s)));
  m.positionNode = turn(a.x, a.y, a.z).add(place.xyz);
  const down: N = a.w.greaterThanEqual(1048576), r: N = a.w.sub(select(down, float(1048576), float(0))).toVar(), zi: N = r.div(1024).floor().toVar(), nx: N = r.sub(zi.mul(1024)).div(1023).mul(2).sub(1).toVar(), nz: N = zi.div(1023).mul(2).sub(1).toVar(), ny: N = float(1).sub(nx.mul(nx)).sub(nz.mul(nz)).max(0).sqrt();
  m.normalNode = (varying(transformNormalToView(turn(nx, select(down, ny.negate(), ny), nz)) as N) as N).normalize();
  const col: N = varying(read(corner.add(1)).xyz as N); m.colorNode = col; applyLampLight(m, col);
  return m;
}
