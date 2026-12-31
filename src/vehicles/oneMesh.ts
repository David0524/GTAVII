import * as THREE from 'three/webgpu';
import type { GeneratedModel } from './gen/body';
import { DMG_P, DMG_N } from './gen/morphs';
import type { JoinedSet } from './gen/materials';
import { VEH_ONE, MAX_PARTS, modelParts, slotJoinOf, ZONE_STRIDE, type SlotJoin } from './gen/join';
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
export { VEH_ONE };

interface Joined { geo: THREE.BufferGeometry; shadow: THREE.BufferGeometry; first: number[]; zones: boolean; dup: ArrayLike<number>; plain: number }

/** A joined model for one material set: the join's arrays, with the look of each vertex and the draws put in order. */
export function dress(j: SlotJoin, set: JoinedSet, body: THREE.BufferGeometry): Joined {
  const geo = new THREE.BufferGeometry(), N = j.slot.length;
  geo.setAttribute('position', new THREE.BufferAttribute(j.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(j.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(j.uv, 2));
  // one buffer for the eight zone attributes: WebGPU binds at most eight vertex buffers
  if (j.zones) zoneAttributes(geo, new THREE.InterleavedBuffer(j.zones, ZONE_STRIDE));
  const id = new Float32Array(N * 2), looks = Float32Array.from(set.looks);
  for (let v = 0; v < N; v++) { id[v * 2] = j.part[v]; id[v * 2 + 1] = looks[j.slot[v]]; }
  geo.setAttribute('vcar', new THREE.BufferAttribute(id, 2));
  const index = new Uint32Array(j.index.length); let at = 0;
  set.mats.forEach((_, b) => {
    const start = at;
    for (const r of j.runs) if (set.bins[r.slot] === b) { index.set(j.index.subarray(r.start, r.start + r.count), at); at += r.count; }
    if (at > start) geo.addGroup(start, at - start, b);
  });
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  bound(geo, body);
  return { geo, shadow: shadowOf(geo), first: j.first, zones: !!j.zones, dup: j.dup, plain: j.plain };
}
const zoneAttributes = (geo: THREE.BufferGeometry, ib: THREE.InterleavedBuffer) => [...DMG_P, ...DMG_N].forEach((n, k) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 3, k * 3)));
/** Room for open doors, a raised hood and a hanging bumper: the parts move in the shader. */
function bound(geo: THREE.BufferGeometry, b: THREE.BufferGeometry) {
  if (!b.boundingSphere) b.computeBoundingSphere();
  geo.boundingSphere = b.boundingSphere!.clone(); geo.boundingSphere.radius += 1.2;
  geo.boundingBox = new THREE.Box3().setFromCenterAndSize(geo.boundingSphere.center, new THREE.Vector3().setScalar(geo.boundingSphere.radius * 2));
}
/**
 * The material a car's shadow is drawn with: the first opaque one, both faces. Back faces alone let the sun through
 * wherever the shell is one sheet thick: bright holes under the car, and a shadow that stood off from the tires.
 */
function casterOf(set: JoinedSet): THREE.Material {
  const m = set.mats.find((x) => !x.transparent)!;
  if (m.shadowSide !== THREE.DoubleSide) m.shadowSide = THREE.DoubleSide;
  return m;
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
  if (!j) { const t = performance.now(); by.set(key, (j = { ...dress(slotJoinOf(g, zones), set, g.body), holds: 0 })); joinTimes.push(performance.now() - t); }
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
  constructor(private root: THREE.Object3D, level: THREE.Object3D, private parts: Map<string, THREE.Mesh>, private set: JoinedSet) {
    const sync = () => this.sync();
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), set.mats);
    this.mesh.name = 'car'; this.mesh.receiveShadow = true;
    this.mesh.updateMatrixWorld = function (force?: boolean) { sync(); THREE.Mesh.prototype.updateMatrixWorld.call(this, force); };
    this.shadow = new THREE.Mesh(this.mesh.geometry, casterOf(set));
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
    const ib = new THREE.InterleavedBuffer(new Float32Array(this.own.geo.getAttribute('position').count * ZONE_STRIDE), ZONE_STRIDE);
    zoneAttributes(this.own.geo, ib); zoneAttributes(this.own.shadow, ib);
    this.mesh.geometry = this.own.geo; this.shadow.geometry = this.own.shadow;
  }
  private frozen = false;
  /** The parts are changing over to another model: keep drawing the present one until setModel. */
  waiting = false;
  /** Draw this model's parts (at spawn and when the hero mesh comes or goes). */
  setModel(g: GeneratedModel) {
    if (g === this.model) { if (this.waiting) { this.waiting = false; this.use(this.own ?? this.base!); } return; }
    this.waiting = false;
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
    // what the join holds is the model's own vertices: a part already dented differs, and sync takes it over
    this.seen = modelParts(this.model!).map(([, g]) => { const pos = g.getAttribute('position') as THREE.BufferAttribute, nrm = g.getAttribute('normal') as THREE.BufferAttribute; return { pos, nrm, pv: pos.version, nv: nrm.version }; });
  }
  private dropOwn() {
    const o = this.own, b = this.base; if (!o) return;
    this.own = null;
    // three frees the buffers a geometry holds as it goes: take the model's own out first, another car draws them
    for (const g of [o.shadow, o.geo]) {
      if (b) { for (const [n, a] of Object.entries(g.attributes)) if (b.geo.getAttribute(n) === a) g.deleteAttribute(n); g.setIndex(null); }
      g.dispose();
    }
  }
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
    if (!this.base) return; // (also while this level is hidden: it may be shown later in the same frame)
    this.names.forEach((n, i) => {
      const m = this.parts.get(n)!;
      // dents: the part's mesh has a copy of its own (Vehicle.ensureDentGeo), or lost it again (repair)
      const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute, nrm = m.geometry.getAttribute('normal') as THREE.BufferAttribute, s = this.seen[i];
      if (!this.frozen && !this.waiting && (pos !== s.pos || pos.version !== s.pv)) { this.take('position', pos, i); s.pos = pos; s.pv = pos.version; }
      if (!this.frozen && !this.waiting && (nrm !== s.nrm || nrm.version !== s.nv)) { this.take('normal', nrm, i); s.nrm = nrm; s.nv = nrm.version; }
      partMatrix(m, this.root, this.partM, i * 16);
      if (n.startsWith('wheel')) setWheel(this.partM, i * 16, this.model?.wheels[0].r ?? 0);
    });
  }
  private take(name: 'position' | 'normal', a: THREE.BufferAttribute, part: number) {
    if (!this.own) { this.own = this.copy(this.base!); this.mesh.geometry = this.own.geo; this.shadow.geometry = this.own.shadow; }
    const to = this.own.geo.getAttribute(name) as THREE.BufferAttribute, start = this.base!.first[part] * 3, len = a.count * 3;
    // (a part knocked off is packed with its other attributes in one buffer: copied raw, the car became a heap of spikes)
    if ((a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) for (let i = 0, o = start; i < a.count; i++) { to.array[o++] = a.getX(i); to.array[o++] = a.getY(i); to.array[o++] = a.getZ(i); }
    else (to.array as Float32Array).set((a.array as Float32Array).subarray(0, len), start);
    to.addUpdateRange(start, len);
    const { dup, plain } = this.base!;
    if (dup.length) { // the split copies follow
      const arr = to.array as Float32Array, end = start + len;
      for (let d = 0; d < dup.length; d++) { const v = dup[d]; if (v * 3 >= start && v * 3 < end) arr.copyWithin((plain + d) * 3, v * 3, v * 3 + 3); }
      to.addUpdateRange(plain * 3, dup.length * 3);
    }
    to.needsUpdate = true;
  }
  dispose() {
    this.dropOwn();
    if (this.model && this.base) { release(this.model, this.base); this.model = null; this.base = null; }
  }
}

/** The wheel's radius and about its rim's, in the two spare places of its matrix: the shader sets the car's weight on the tire. */
function setWheel(out: Float32Array, at: number, r: number) { if (out[at + 15] === 0) return; out[at + 3] = r; out[at + 7] = r * 0.6; }

/** A parked car that never moves its parts: the joined mesh and its shadow, with the parts where they were built. */
export function fixedMeshes(g: GeneratedModel, set: JoinedSet, dualGap: number) {
  const partM = new Float32Array(MAX_PARTS * 16), T = new THREE.Matrix4();
  let on = g, j = hold(g, set, false), front: number[] = [], doorPart: number[] = [], turned = 0;
  const swung = new Map<number, number>();
  const place = () => {
    const at = [...on.wheels.flatMap((w) => (w.dual ? [[w.x, w.y, w.z], [w.x - w.side * dualGap, w.y, w.z]] : [[w.x, w.y, w.z]]))], names = modelParts(on);
    let k = 0; front = [];
    names.forEach(([, , wheel], i) => {
      if (wheel) { const [x, y, z] = at[k++]; T.makeTranslation(x, y, z); if (on.wheels.some((q) => q.front && q.x === x && q.z === z)) front.push(i); } else T.identity();
      T.toArray(partM, i * 16);
      if (wheel) setWheel(partM, i * 16, on.wheels[0].r);
    });
    doorPart = on.doors.map((_, i) => names.findIndex(([n]) => n === `door${i}`));
  };
  place();
  const mesh = new THREE.Mesh(j.geo, set.mats), shadow = new THREE.Mesh(j.shadow, casterOf(set));
  mesh.receiveShadow = true; shadow.castShadow = true; shadow.layers.set(SHADOW_ONLY_LAYER);
  mesh.name = 'car'; shadow.name = 'car-shadow';
  mesh.userData.partM = shadow.userData.partM = partM;
  // the front wheels turn about their own upright; no upload: the matrices go up with the car's draw anyway
  const steer = (a: number) => { turned = a; const c = Math.cos(a), s = Math.sin(a); for (const i of front) { const o = i * 16; partM[o] = c; partM[o + 2] = -s; partM[o + 8] = s; partM[o + 10] = c; } };
  // a door turns about its hinge line the same way (`angle` in radians, signed as in Vehicle: side * swing)
  const door = (i: number, angle: number) => {
    const d = on.doors[i], o = doorPart[i] * 16; if (!d || o < 0) return;
    swung.set(i, angle);
    const c = Math.cos(angle), s = Math.sin(angle), [hx, , hz] = d.hinge;
    partM[o] = c; partM[o + 2] = -s; partM[o + 8] = s; partM[o + 10] = c; partM[o + 12] = hx - hx * c - hz * s; partM[o + 14] = hz + hx * s - hz * c;
  };
  /** Draws another mesh of the same car (its parts and materials are the same), wheels and doors as they stand. */
  const use = (g2: GeneratedModel) => {
    if (g2 === on) return;
    const was = on, old = j;
    j = hold(g2, set, false); on = g2; place(); steer(turned); for (const [i, a] of swung) door(i, a);
    mesh.geometry = j.geo; shadow.geometry = j.shadow;
    release(was, old);
  };
  return { mesh, shadow, steer, door, use, dispose: () => release(on, j) };
}
