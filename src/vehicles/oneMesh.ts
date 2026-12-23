import * as THREE from 'three/webgpu';
import type { GeneratedModel } from './gen/body';
import { DMG_P, DMG_N } from './gen/morphs';
import { MAX_PARTS, type JoinedSet } from './gen/materials';
import { SLOTS } from './gen/builder';
import { SHADOW_ONLY_LAYER } from './shadowLayer';
import { partMatrix } from './partMatrix';

/**
 * A near car as one mesh (PERF 15x: a hero taxi was 90 colour draws, and as many again in every shadow map).
 *
 * The car's own meshes (body, hood, doors, bumpers, deck lid, steering wheel, wheels) stay in the scene graph as the
 * truth about where each part is, whether it is still on the car and how it is dented; they just draw nothing (no
 * layers). One mesh draws them all: their geometries joined, with a part number per vertex (`vcar`) and each part's
 * matrix in the vertex shader (gen/materials damagePosition, userData.partM). Its materials are one per kind of surface
 * (JoinedSet: paint, trim, chrome, glass, lamp lens), with a look number per vertex. A second mesh with the same buffers is the whole car's shadow: one draw per shadow map.
 *
 * `?vehone=0` draws the parts themselves again.
 */
export const VEH_ONE = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehone') !== '0'; } catch { return true; } })();

/** The parts of a model in part-number order: [name, geometry, is a wheel]. A dual wheel is two parts. */
export function modelParts(g: GeneratedModel): [string, THREE.BufferGeometry, boolean][] {
  const out: [string, THREE.BufferGeometry, boolean][] = [['body', g.body, false]];
  if (g.hood) out.push(['hood', g.hood, false]);
  if (g.bumperF) out.push(['bumperF', g.bumperF, false]);
  if (g.bumperR) out.push(['bumperR', g.bumperR, false]);
  if (g.trunkLid) out.push(['trunk', g.trunkLid.geo, false]);
  if (g.steering) out.push(['steering', g.steering.geo, false]);
  g.doors.forEach((d, i) => out.push([`door${i}`, d.geo, false]));
  g.wheels.forEach((w, i) => { for (let k = 0; k < (w.dual ? 2 : 1); k++) out.push([`wheel${i}.${k}`, w.side > 0 ? g.wheelR : g.wheelL, true]); });
  return out;
}

interface Joined { geo: THREE.BufferGeometry; shadow: THREE.BufferGeometry; first: number[]; zones: boolean; /** Split vertices, from `plain` on: the vertex each copies. */ dup: number[]; plain: number }
const NAMES = ['position', 'normal', 'uv'] as const, SIZE = { position: 3, normal: 3, uv: 2 } as const;

/** Join part geometries: indices binned by material, each vertex with its part and look. */
export function joinParts(parts: [string, THREE.BufferGeometry, boolean][], set: JoinedSet, zones: boolean): Joined {
  const nMats = set.mats.length, S = SLOTS.length;
  if (parts.length > MAX_PARTS) throw new Error(`vehicle has ${parts.length} parts, the shader takes ${MAX_PARTS}`);
  const first: number[] = []; let n = 0;
  for (const [, g] of parts) { first.push(n); n += g.getAttribute('position').count; }
  // index: count per material, then place. A vertex two slots share is split (`dup`: the vertex each extra one copies).
  const count = new Uint32Array(nMats);
  const each = (f: (bin: number, idx: ArrayLike<number>, start: number, len: number, part: number, look: number) => void) => parts.forEach(([, g, wheel], i) => {
    const idx = g.index!.array;
    for (const gr of g.groups) { const s = (gr.materialIndex ?? 0) + (wheel ? S : 0); f(set.bins[s], idx, gr.start, gr.count, i, set.looks[s]); }
  });
  each((b, _i, _s, len) => { count[b] += len; });
  const geo = new THREE.BufferGeometry(), at = new Uint32Array(nMats); let total = 0;
  for (let b = 0; b < at.length; b++) { at[b] = total; if (count[b]) geo.addGroup(total, count[b], b); total += count[b]; }
  const index = new Uint32Array(total), look = new Int16Array(n).fill(-1), dup: number[] = [], dupLook: number[] = [], split = new Map<number, number>();
  each((b, idx, s, len, part, lk) => {
    let o = at[b]; const base = first[part];
    for (let k = s; k < s + len; k++) {
      let v = idx[k] + base;
      if (look[v] < 0) look[v] = lk;
      else if (look[v] !== lk) {
        const key = v * 128 + lk; let d = split.get(key);
        if (d === undefined) { split.set(key, (d = n + dup.length)); dup.push(v); dupLook.push(lk); }
        v = d;
      }
      index[o++] = v;
    }
    at[b] = o;
  });
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const N = n + dup.length;
  for (const name of NAMES) {
    const size = SIZE[name], arr = new Float32Array(N * size);
    parts.forEach(([, g], i) => { const a = g.getAttribute(name) as THREE.BufferAttribute | undefined; if (a) arr.set((a.array as Float32Array).subarray(0, a.count * size), first[i] * size); });
    dup.forEach((v, d) => arr.copyWithin((n + d) * size, v * size, (v + 1) * size));
    geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  if (zones) {
    // one buffer for the eight zone attributes: WebGPU binds at most eight vertex buffers
    const names = [...DMG_P, ...DMG_N], stride = names.length * 3, all = new Float32Array(N * stride), ib = new THREE.InterleavedBuffer(all, stride);
    names.forEach((name, k) => {
      parts.forEach(([, g], i) => {
        const a = g.getAttribute(name) as THREE.BufferAttribute | undefined; if (!a) return;
        const src = a.array as Float32Array;
        for (let v = 0, o = first[i] * stride + k * 3; v < a.count; v++, o += stride) { all[o] = src[v * 3]; all[o + 1] = src[v * 3 + 1]; all[o + 2] = src[v * 3 + 2]; }
      });
      geo.setAttribute(name, new THREE.InterleavedBufferAttribute(ib, 3, k * 3));
    });
    dup.forEach((v, d) => all.copyWithin((n + d) * stride, v * stride, (v + 1) * stride));
  }
  const id = new Float32Array(N * 2);
  parts.forEach(([, g], i) => { for (let v = first[i], e = v + g.getAttribute('position').count; v < e; v++) { id[v * 2] = i; id[v * 2 + 1] = Math.max(0, look[v]); } });
  dup.forEach((v, d) => { id[(n + d) * 2] = id[v * 2]; id[(n + d) * 2 + 1] = dupLook[d]; });
  geo.setAttribute('vcar', new THREE.BufferAttribute(id, 2));
  bound(geo, parts);
  return { geo, shadow: shadowOf(geo), first, zones, dup, plain: n };
}
/** Room for open doors, a raised hood and a hanging bumper: the parts move in the shader. */
function bound(geo: THREE.BufferGeometry, parts: [string, THREE.BufferGeometry, boolean][]) {
  const b = parts[0][1]; if (!b.boundingSphere) b.computeBoundingSphere();
  geo.boundingSphere = b.boundingSphere!.clone(); geo.boundingSphere.radius += 1.2;
  geo.boundingBox = new THREE.Box3().setFromCenterAndSize(geo.boundingSphere.center, new THREE.Vector3().setScalar(geo.boundingSphere.radius * 2));
}
/** The same buffers without groups: one draw. */
function shadowOf(geo: THREE.BufferGeometry) {
  const s = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(geo.attributes)) if (n !== 'uv') s.setAttribute(n, a);
  s.setIndex(geo.index); s.boundingSphere = geo.boundingSphere; s.boundingBox = geo.boundingBox;
  return s;
}

// ---- joined geometries by model, held while a car draws them
const joined = new Map<GeneratedModel, Map<string, Held>>();
/** Milliseconds each join took (tests and the perf report). */
export const joinTimes: number[] = [];
export type Held = Joined & { holds: number };
/** The model's joined geometry for these materials, with its damage zones or without; pair with release. */
export function hold(g: GeneratedModel, set: JoinedSet, zones = !!g.body.getAttribute(DMG_P[0])): Held {
  // two trims of a model can map its slots differently (a second paint colour or none)
  const key = [zones ? 1 : 0, ...set.bins, ...set.looks].join();
  let by = joined.get(g); if (!by) joined.set(g, (by = new Map()));
  let j = by.get(key);
  if (!j) { const t = performance.now(); by.set(key, (j = { ...joinParts(modelParts(g), set, zones), holds: 0 })); joinTimes.push(performance.now() - t); }
  j.holds++;
  return j;
}
function drop(j: Joined) { j.shadow.dispose(); j.geo.dispose(); }
export function release(g: GeneratedModel, j: Held) {
  if (--j.holds > 0) return;
  const by = joined.get(g);
  if (by) { for (const [k, x] of by) if (x === j) by.delete(k); if (!by.size) joined.delete(g); }
  drop(j);
}
export function joinedCount() { return joined.size; }

export class OneMesh {
  readonly mesh: THREE.Mesh;
  readonly shadow: THREE.Mesh;
  private model: GeneratedModel | null = null;
  private base: Held | null = null;
  /** This car's own copy (positions and normals) once it is dented. */
  private own: Joined | null = null;
  private seen: { pos: THREE.BufferAttribute; nrm: THREE.BufferAttribute; pv: number; nv: number }[] = [];
  private readonly partM = new Float32Array(MAX_PARTS * 16);

  /**
   * `parts`: the car's meshes by part name (modelParts). `level`: the LOD group they and this mesh belong to.
   * `root`: the car.
   */
  constructor(private root: THREE.Object3D, private level: THREE.Object3D, private parts: Map<string, THREE.Mesh>, private set: JoinedSet) {
    const sync = () => this.sync();
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), set.mats);
    this.mesh.name = 'car'; this.mesh.receiveShadow = true;
    this.mesh.updateMatrixWorld = function (force?: boolean) { sync(); THREE.Mesh.prototype.updateMatrixWorld.call(this, force); };
    this.shadow = new THREE.Mesh(this.mesh.geometry, set.mats.find((m) => !m.transparent)!);
    this.shadow.name = 'car-shadow'; this.shadow.castShadow = true; this.shadow.layers.set(SHADOW_ONLY_LAYER);
    this.mesh.userData.partM = this.shadow.userData.partM = this.partM;
    for (const m of parts.values()) m.layers.mask = 0; // still there, never drawn
    level.add(this.mesh, this.shadow);
  }
  setZones(w: THREE.Vector4) { this.mesh.userData.dmgW = this.shadow.userData.dmgW = w; }
  /** The part wearing the set's replacement paint (null: none). */
  setPanel(m: THREE.Mesh | null) {
    const i = m ? this.names.findIndex((n) => this.parts.get(n) === m) : -1;
    this.mesh.userData.misPart = this.shadow.userData.misPart = i;
  }
  /** Warm-up only: draw with zero damage zones, the layout a physics car has, before the asset's are baked. */
  useProxy() {
    if (!this.base || this.base.zones) return;
    this.dropOwn(); this.own = this.copy(this.base); this.frozen = true;
    const names = [...DMG_P, ...DMG_N], stride = names.length * 3;
    const ib = new THREE.InterleavedBuffer(new Float32Array(this.own.geo.getAttribute('position').count * stride), stride);
    for (const g of [this.own.geo, this.own.shadow]) names.forEach((n, k) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 3, k * 3)));
    this.mesh.geometry = this.own.geo; this.shadow.geometry = this.own.shadow;
  }
  private frozen = false;
  /** Draw this model's parts (at spawn and when the hero mesh comes or goes). */
  setModel(g: GeneratedModel) {
    if (g === this.model) return;
    const old = this.model, was = this.base;
    this.model = g; this.dropOwn();
    this.frozen = false;
    this.base = hold(g, this.set);
    this.names = modelParts(g).map(([n]) => n);
    this.use(this.base);
    if (old && was) release(old, was);
  }
  private names: string[] = [];
  private use(j: Joined) {
    this.mesh.geometry = j.geo; this.shadow.geometry = j.shadow;
    this.seen = this.names.map((n) => { const g = this.parts.get(n)!.geometry, pos = g.getAttribute('position') as THREE.BufferAttribute, nrm = g.getAttribute('normal') as THREE.BufferAttribute; return { pos, nrm, pv: pos.version, nv: nrm.version }; });
  }
  private dropOwn() { if (this.own) { this.own.geo.dispose(); this.own.shadow.dispose(); this.own = null; } }
  /** A dent gives the car its own positions and normals; everything else stays shared with the model. */
  private copy(b: Joined): Joined {
    const geo = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(b.geo.attributes)) geo.setAttribute(n, n === 'position' || n === 'normal' ? (a as THREE.BufferAttribute).clone() : a);
    geo.setIndex(b.geo.index); for (const gr of b.geo.groups) geo.addGroup(gr.start, gr.count, gr.materialIndex);
    geo.boundingSphere = b.geo.boundingSphere; geo.boundingBox = b.geo.boundingBox;
    return { geo, shadow: shadowOf(geo), first: b.first, zones: b.zones, dup: b.dup, plain: b.plain };
  }
  /** Take over what changed on the parts: matrices, on or off the car, dents. Runs with the scene's matrix update. */
  private sync() {
    if (!this.base || !this.level.visible) return;
    this.names.forEach((n, i) => {
      const m = this.parts.get(n)!;
      // dents: the part's mesh has a copy of its own (Vehicle.ensureDentGeo), or lost it again (repair)
      const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute, nrm = m.geometry.getAttribute('normal') as THREE.BufferAttribute, s = this.seen[i];
      if (!this.frozen && (pos !== s.pos || pos.version !== s.pv)) { this.take('position', pos, i); s.pos = pos; s.pv = pos.version; }
      if (!this.frozen && (nrm !== s.nrm || nrm.version !== s.nv)) { this.take('normal', nrm, i); s.nrm = nrm; s.nv = nrm.version; }
      partMatrix(m, this.root, this.partM, i * 16);
    });
  }
  private take(name: 'position' | 'normal', a: THREE.BufferAttribute, part: number) {
    if (!this.own) { this.own = this.copy(this.base!); this.mesh.geometry = this.own.geo; this.shadow.geometry = this.own.shadow; }
    const to = this.own.geo.getAttribute(name) as THREE.BufferAttribute, start = this.base!.first[part] * 3, len = a.count * 3;
    (to.array as Float32Array).set((a.array as Float32Array).subarray(0, len), start);
    to.addUpdateRange(start, len);
    const { dup, plain } = this.base!;
    if (dup.length) { // the split copies follow
      const arr = to.array as Float32Array, end = start + len;
      dup.forEach((v, d) => { if (v * 3 >= start && v * 3 < end) arr.copyWithin((plain + d) * 3, v * 3, v * 3 + 3); });
      to.addUpdateRange(plain * 3, dup.length * 3);
    }
    to.needsUpdate = true;
  }
  dispose() {
    this.dropOwn();
    if (this.model && this.base) { release(this.model, this.base); this.model = null; this.base = null; }
  }
}

/** A parked car that never moves its parts: the joined mesh and its shadow, with the parts where they were built. */
export function fixedMeshes(g: GeneratedModel, set: JoinedSet, dualGap: number) {
  const j = hold(g, set, false), partM = new Float32Array(MAX_PARTS * 16), T = new THREE.Matrix4();
  const at = [...g.wheels.flatMap((w) => (w.dual ? [[w.x, w.y, w.z], [w.x - w.side * dualGap, w.y, w.z]] : [[w.x, w.y, w.z]]))];
  let k = 0;
  modelParts(g).forEach(([, , wheel], i) => { if (wheel) { const [x, y, z] = at[k++]; T.makeTranslation(x, y, z); } else T.identity(); T.toArray(partM, i * 16); });
  const mesh = new THREE.Mesh(j.geo, set.mats), shadow = new THREE.Mesh(j.shadow, set.mats.find((m) => !m.transparent)!);
  mesh.receiveShadow = true; shadow.castShadow = true; shadow.layers.set(SHADOW_ONLY_LAYER);
  mesh.name = 'car'; shadow.name = 'car-shadow';
  mesh.userData.partM = shadow.userData.partM = partM;
  return { mesh, shadow, dispose: () => release(g, j) };
}
