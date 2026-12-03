/**
 * A horse (ours, generated): skinned body, ears, eyes and hair on one skeleton, procedural gaits,
 * per-horse coat, optional tack (police saddle, carriage harness) and live reins/lead.
 *
 *   const h = new Horse({ seed: 4, tack: 'police' });
 *   scene.add(h.object);
 *   h.setPose(x, y, z, yaw);           // yaw 0 faces -z, as the cars and the sim's views
 *   h.update(dt, { speed, state });    // state: stand | graze | walk | trot | bolt | eat | led
 *   h.anchors()                        // saddle seat, stirrups, bit rings, shaft tugs, trace hitch (world)
 *   h.setLod(0..3); h.dispose();
 */
import * as THREE from 'three/webgpu';
import { color, float, mix, positionGeometry, normalGeometry, texture, bumpMap, smoothstep, length, positionView, attribute, uv, modelViewMatrix, vec4, vec2, vec3, select, frontFacing } from 'three/tsl';
import { HairNodeMaterial } from './hairShading';
import { bones, B, BUILDS, withers, type HorseBuild } from './rig';
import { bodyGeometry, bodyCached, bodyGeometryAsync, type HorseLod } from './body';
import { hairGeometry, partsGeometry, strandTexture, type ManeStyle } from './hair';
import { coatFor, coatColours, coatFx, hairColour, type Coat, type CoatId } from './coat';
import { HorseGait, type GaitInput } from './gait';
import { buildTack, type TackKind, type TackSet } from './tack';
import type { Quality } from '../gen/materials';

export interface HorseOptions {
  /** seeds the coat, markings and idle timing */
  seed?: number;
  build?: HorseBuild;
  tack?: TackKind;
  /** narrows the coats (e.g. the police unit's bays and browns) */
  coats?: CoatId[];
  coat?: Coat;
  quality?: Quality;
  lod?: HorseLod;
  /** mane: full (default), pulled (police), braided (show plaits), roached */
  mane?: ManeStyle;
  /** generate missing LOD meshes in the worker (the horse shows once its first LOD is ready) */
  async?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const near = (d0: number, d1: number): N => smoothstep(float(d1), float(d0), length(positionView)) as N;

let detailTex: THREE.DataTexture | null = null;
/**
 * Coat detail (ours): short hair strokes, R8, N x N, tiling. Sampled triplanar in rest space (22 tiles/m).
 * The 256² copy is made at runtime; the KTX2 pack (public/vehicles/ktx2/coat.*) is the 1024² master.
 */
export function coatDetailData(N = 256) {
  const d = new Uint8Array(N * N);
  let s = 12345; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const f = new Float32Array(N * N);
  const k = N / 256;
  for (let i = 0; i < 9000 * k * k; i++) {
    const x0 = r() * N, y0 = r() * N, a = 1.2 + (r() - 0.5) * 0.5, L = (3 + r() * 7) * k, v = r() - 0.5;
    for (let t = 0; t < L; t++) { const x = Math.floor(x0 + Math.cos(a) * t) & (N - 1), y = Math.floor(y0 + Math.sin(a) * t) & (N - 1); f[y * N + x] += v; }
  }
  for (let i = 0; i < N * N; i++) d[i] = Math.max(0, Math.min(255, 128 + f[i] * 90));
  return d;
}
export function coatDetailTexture() {
  if (detailTex) return detailTex;
  const N = 256;
  detailTex = new THREE.DataTexture(coatDetailData(N), N, N, THREE.RedFormat);
  detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping; detailTex.generateMipmaps = true; detailTex.minFilter = THREE.LinearMipmapLinearFilter; detailTex.magFilter = THREE.LinearFilter;
  detailTex.needsUpdate = true;
  return detailTex;
}
let ktxDetail: THREE.Texture | null = null;
/** The engine's KTX2 copy of the coat detail (public/vehicles/ktx2/coat.*), when the shared loader is present. */
export async function preloadHorseTextures(renderer: THREE.Renderer, quality: Quality) {
  if (ktxDetail || quality === 'low') return !!ktxDetail;
  const mods = import.meta.glob('/src/render/Textures.ts') as Record<string, () => Promise<{ loadTexture(r: THREE.Renderer, base: string, o: { quality: Quality; kind?: 'data' }): Promise<THREE.Texture> }>>;
  const load = mods['/src/render/Textures.ts'];
  if (!load) return false;
  try { const { loadTexture } = await load(); ktxDetail = await loadTexture(renderer, 'vehicles/ktx2/coat', { quality, kind: 'data' }); ktxDetail.wrapS = ktxDetail.wrapT = THREE.RepeatWrapping; return true; } catch { return false; }
}

function bodyMaterial(q: Quality) {
  const physical = q === 'high' || q === 'ultra';
  const m = physical ? new THREE.MeshPhysicalNodeMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }) : new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
  if (q !== 'low') {
    const tex = ktxDetail ?? coatDetailTexture();
    // the coat's grain, laid along the hair: coordinates along the hair-flow tangent (T) and across it (B),
    // rotated so the texture's strokes (drawn at 1.2 rad) run along T
    const T = (attribute('tangent', 'vec4') as N).xyz, Bt = (normalGeometry as N).cross(T).normalize();
    const pT = (positionGeometry as N).dot(T), pB = (positionGeometry as N).dot(Bt);
    const ca = Math.cos(1.2), sa = Math.sin(1.2);
    const fuv = vec2(pT.mul(ca).sub(pB.mul(sa)), pT.mul(sa).add(pB.mul(ca))).mul(26);
    const h = (texture(tex, fuv) as N).r;
    // the hair's lie at a larger scale (strokes of 10-15 cm: whorls, brushed and rubbed patches): the same strokes,
    // coarser and offset, so the coat reads as hair at 3-6 m, not only up close
    const h2 = (texture(tex, fuv.mul(0.27).add(vec2(0.37, 0.61))) as N).r;
    const fx = attribute('coatFx', 'vec2') as N;
    // grain in the normal at both scales (the fine one fades by ~8 m, the coarse one carries further)
    m.normalNode = bumpMap(h.mul(0.0016).mul(near(1, 8)).add(h2.mul(0.006).mul(near(2.5, 16))) as N);
    // ... and in the colour: hair catches light along its lie, so the coarse strokes shade the coat +-8%
    // (the material multiplies colorNode by the vertex colours itself)
    m.colorNode = vec3(h2.sub(0.5).mul(0.24).add(1).mul(h.sub(0.5).mul(0.08).add(1))) as N;
    // a short coat is matte-ish: 0.6-0.72; damp sweat is glossier, dust matte
    m.roughnessNode = mix(mix(float(0.72), float(0.6), h), float(0.34), fx.x).add(fx.y.mul(0.2)).clamp(0.3, 0.95) as N;
    if (physical) {
      const pm = m as THREE.MeshPhysicalNodeMaterial;
      // the coat's lustre is a soft sheen along the hair, not a plastic hotspot
      pm.sheen = 0.6; pm.sheenRoughness = 0.55;
      pm.sheenColor = new THREE.Color(0.42, 0.4, 0.38); // neutral: a warm sheen greys a black coat
      // short hair: the highlight stretches across the lie of the coat (tangents = hair flow, body.ts)
      pm.anisotropy = 0.55; pm.specularIntensity = 0.35;
    }
  }
  return m;
}

/**
 * A per-horse geometry over cached arrays: new attribute objects (so disposing this horse frees only its
 * own GPU buffers, never another horse's) that share the CPU-side arrays.
 */
function wrap(src: THREE.BufferGeometry, names: string[]) {
  const g = new THREE.BufferGeometry();
  for (const n of names) { const a = src.getAttribute(n) as THREE.BufferAttribute; if (a) g.setAttribute(n, new THREE.BufferAttribute(a.array, a.itemSize, a.normalized)); }
  if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array, 1));
  if (src.boundingSphere) g.boundingSphere = src.boundingSphere.clone();
  return g;
}

/**
 * Duchess (narrative: side.garden_runaway): a chestnut show mare, about 16 hands, lean and groomed;
 * mane a shade lighter, white blaze, a sock on the near hind; plaited mane; red show halter with a brass
 * nameplate and a snapped, frayed lead rope hanging from it. No saddle or bridle.
 */
export const DUCHESS: HorseOptions = {
  build: 'light', tack: 'show', mane: 'braided',
  coat: { id: 'chestnut', body: 0x7d3c1a, points: 0x6a3214, mane: 0x9c5a2c, muzzle: 0x4a3024, hoof: 0x4a3a2c, blackPoints: false, face: 'blaze', socks: [0, 0, 0.17, 0], seed: 1974 },
};

export class Horse {
  readonly object = new THREE.Group();
  readonly build: HorseBuild;
  readonly coat: Coat;
  readonly tackKind: TackKind;
  readonly gait: HorseGait;
  readonly bones: THREE.Bone[];
  readonly skeleton: THREE.Skeleton;
  private lods = new Map<HorseLod, THREE.Group>();
  private lod: HorseLod = 3;
  private mats: THREE.Material[] = [];
  private bodyMat: THREE.Material;
  private hairMat: THREE.Material;
  private eyeMat: THREE.Material;
  private tack: TackSet | null = null;
  private quality: Quality;
  private disposed = false;
  /** world points for live reins (rider's or driver's hands) / lead (leader's hand), or null */
  reinsTo: THREE.Vector3 | null = null;
  leadTo: THREE.Vector3 | null = null;
  /** Carriage harness: world points the traces run back to (the singletree's ends, L and R); null = hang loose behind */
  traceTo: [THREE.Vector3, THREE.Vector3] | null = null;
  private lastYaw = 0; private yawRate = 0;

  constructor(o: HorseOptions = {}) {
    const seed = o.seed ?? 1;
    this.tackKind = o.tack ?? 'none';
    this.build = o.build ?? (this.tackKind === 'carriage' ? 'draft' : 'light');
    this.coat = o.coat ?? coatFor(seed, o.coats ?? (this.tackKind === 'police' ? ['bay', 'bay', 'darkBay', 'darkBay', 'chestnut', 'black'] : undefined));
    this.quality = o.quality ?? 'high';
    this.gait = new HorseGait(this.build, seed);
    const bd = bones(this.build);
    this.bones = bd.map((b) => { const bone = new THREE.Bone(); bone.name = b.name; return bone; });
    bd.forEach((b, i) => { const p = b.parent >= 0 ? bd[b.parent].pos : [0, 0, 0]; this.bones[i].position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]); if (b.parent >= 0) this.bones[b.parent].add(this.bones[i]); });
    this.object.add(this.bones[0]);
    this.object.name = `horse:${this.coat.id}:${this.tackKind}`;
    this.skeleton = new THREE.Skeleton(this.bones);
    this.object.updateMatrixWorld(true);
    this.skeleton.calculateInverses();
    this.bodyMat = bodyMaterial(this.quality);
    // hair: Marschner-lite (characters' model) on medium and up; strand direction and volume depth from the cards
    const hm = this.quality === 'low' ? new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.45 })
      : new HairNodeMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.4 });
    if (hm instanceof HairNodeMaterial) {
      hm.hairTangentNode = (modelViewMatrix as N).mul(vec4(attribute('hairT', 'vec3'), 0)).xyz.normalize();
      hm.hairDepthNode = attribute('hairD', 'float') as N;
      hm.hairRoughnessNode = float(0.32) as N;
      hm.hairDensityNode = float(0.8) as N;
      // the stock physical model's sky reflection (IBL) turns cards seen edge-on into grey slabs; the hair lobes carry the highlight
      hm.specularIntensity = 0;
      hm.hairSpecularNode = (select as N)(frontFacing, float(0.3), float(0.06)) as N; // our sun is bright: the cuticle highlight reads as grey plastic at full strength; the backs of cards seen edge-on (the near side of a mane falling off) get little
    }
    hm.colorNode = (texture(strandTexture(), uv()) as N).rgb as N; // x vertex colour (vertexColors: the material applies it)
    // the strand mips thin out with distance and the cards turn to see-through grey against a bright ground: hold coverage up
    hm.opacityNode = (texture(strandTexture(), uv()) as N).a.mul((length(positionView) as N).sub(1.2).mul(0.45).clamp(0, 2.2).add(1)) as N;
    this.hairMat = hm;
    this.eyeMat = new THREE.MeshPhysicalNodeMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.38 });
    this.mats.push(this.bodyMat, this.hairMat, this.eyeMat);
    this.async = !!o.async;
    this.mane = o.mane ?? (this.tackKind === 'police' ? 'pulled' : 'full');
    void color;
    this.setLod(o.lod ?? 1);
    this.update(0, { speed: 0, state: 'stand' });
  }

  get withers() { return withers(this.build); }

  private buildLod(l: HorseLod) {
    const g = new THREE.Group();
    const body = bodyGeometry(this.build, l);
    const bodyGeo = wrap(body.geo, ['position', 'normal', 'skinIndex', 'skinWeight', 'tangent']);
    const bd = bones(this.build);
    bodyGeo.setAttribute('color', new THREE.BufferAttribute(coatColours(this.coat, body.geo.getAttribute('position').array as Float32Array, body.part, body.leg, bd[B.head].pos, BUILDS[this.build].k, body.ao), 3));
    bodyGeo.setAttribute('coatFx', new THREE.BufferAttribute(coatFx(body.geo.getAttribute('position').array as Float32Array, body.part, BUILDS[this.build].k, this.tackKind === 'carriage' || this.tackKind === 'police' ? 0.7 : 0.35), 2));
    bodyGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, -0.3), 1.8);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
      const m = new THREE.SkinnedMesh(geo, mat);
      m.bind(this.skeleton, new THREE.Matrix4());
      m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
      g.add(m); return m;
    };
    add(bodyGeo, this.bodyMat);
    const parts = partsGeometry(this.build, l);
    const earGeo = wrap(parts.ears, ['position', 'normal', 'skinIndex', 'skinWeight', 'uv']);
    const ec = new Float32Array(parts.earTag.length);
    const bodyC = coatColours(this.coat, new Float32Array([0, 1.95, -1.2]), new Uint8Array([2]), new Int8Array([-1]), bd[B.head].pos);
    const mane = hairColour(this.coat, 0.2, 3);
    for (let v = 0; v < ec.length / 3; v++) {
      const t = parts.earTag[v * 3 + 1], inside = parts.earTag[v * 3 + 2];
      const tip = this.coat.blackPoints ? Math.min(1, Math.max(0, (t - 0.6) / 0.3)) : 0;
      for (let c = 0; c < 3; c++) ec[v * 3 + c] = (bodyC[c] * (1 - tip) + mane[c] * tip) * (inside ? 0.55 : 1);
    }
    earGeo.setAttribute('color', new THREE.BufferAttribute(ec, 3));
    // the coat material reads hair-flow tangents and coat effects: ears and lids get the flow up the ear / round
    // the eye (any tangent across the normal will do) and no sweat or dust
    {
      const n = earGeo.getAttribute('normal') as THREE.BufferAttribute, tg = new Float32Array(n.count * 4);
      for (let v = 0; v < n.count; v++) {
        const nx = n.getX(v), ny = n.getY(v), nz = n.getZ(v);
        let tx = -nx * ny, ty = 1 - ny * ny, tz = -nz * ny; const l = Math.hypot(tx, ty, tz);
        if (l < 1e-3) { tx = 1; ty = 0; tz = 0; } else { tx /= l; ty /= l; tz /= l; }
        tg.set([tx, ty, tz, 1], v * 4);
      }
      earGeo.setAttribute('tangent', new THREE.BufferAttribute(tg, 4));
      earGeo.setAttribute('coatFx', new THREE.BufferAttribute(new Float32Array(n.count * 2), 2));
    }
    add(earGeo, this.bodyMat);
    add(wrap(parts.eyes, ['position', 'normal', 'skinIndex', 'skinWeight', 'uv', 'color']), this.eyeMat, false);
    const style = this.mane;
    const hair = hairGeometry(this.build, l, style);
    const hairGeo = wrap(hair.geo, ['position', 'normal', 'skinIndex', 'skinWeight', 'uv', 'hairT', 'hairD']);
    const hc = new Float32Array(hair.tag.length);
    // root-to-tip: darker and denser at the roots, the coat's own bleaching toward the tips
    for (let v = 0; v < hc.length / 3; v++) { const t = hair.tag[v * 3 + 1]; const col = hairColour(this.coat, t, hair.tag[v * 3 + 2]); const k2 = 0.62 + 0.38 * Math.min(1, t * 1.6); hc.set([col[0] * k2, col[1] * k2, col[2] * k2], v * 3); }
    hairGeo.setAttribute('color', new THREE.BufferAttribute(hc, 3));
    add(hairGeo, this.hairMat, l <= 2);
    if (this.tackKind !== 'none') {
      if (!this.tack) this.tack = buildTack(this.tackKind, this.build, this.quality, this.coat.seed);
      for (const [geo, mat] of this.tack.meshes(l)) add(wrap(geo, Object.keys(geo.attributes)), mat, l <= 2);
    }
    this.object.add(g);
    this.lods.set(l, g);
    return g;
  }

  setLod(l: HorseLod) {
    this.wantLod = l;
    if (!this.lods.has(l)) {
      if (this.async && !bodyCached(this.build, l)) {
        // keep showing what we have; switch when the worker is done
        if (this.pendingLod !== l) { this.pendingLod = l; void bodyGeometryAsync(this.build, l).then(() => { if (this.pendingLod === l) this.pendingLod = -1; if (!this.disposed && this.wantLod === l) this.setLod(l); }); }
        if (this.lods.size) return;
        this.object.visible = false;
        return;
      }
      this.buildLod(l);
    }
    for (const [k, g] of this.lods) g.visible = k === l;
    this.lod = l;
    if (!this.hidden) this.object.visible = true;
  }
  private mane: ManeStyle = 'full';
  private wantLod: HorseLod = 3;
  private pendingLod = -1;
  private async = false;
  /** Ground height (world x, z) to stand on: when set, the root follows it and the hooves land on it (slopes,
   *  kerbs). Absent = the flat plane at the root's own height. */
  heightAt: ((x: number, z: number) => number) | null = null;
  /** HorseViews' distance cull (setLod must not undo it) */
  hidden = false;
  /** true once a mesh is showing */
  get ready() { return this.lods.size > 0; }
  get currentLod() { return this.lod; }

  setPose(x: number, y: number, z: number, yaw: number) {
    this.object.position.set(x, y, z);
    this.object.rotation.set(0, yaw, 0);
  }

  update(dt: number, inp: GaitInput) {
    const yaw = this.object.rotation.y;
    if (dt > 0) { let d = yaw - this.lastYaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.yawRate += (d / dt - this.yawRate) * Math.min(1, dt * 6); }
    this.lastYaw = yaw;
    let ground = inp.ground;
    const hAt = this.heightAt;
    if (hAt && !ground) {
      // stand the root on the ground under the horse; the gait samples the rest relative to it
      const o = this.object.position, c = Math.cos(yaw), sn = Math.sin(yaw);
      o.y = hAt(o.x, o.z);
      const y0 = o.y;
      ground = (x, z) => hAt(o.x + x * c + z * sn, o.z - x * sn + z * c) - y0;
    }
    this.gait.update(dt, { ...inp, ground, yawRate: inp.yawRate ?? this.yawRate });
    this.gait.apply(this.bones);
    this.object.updateMatrixWorld(true);
    this.tack?.update(this, dt);
  }

  /** World-space anchors for riders, drivers, leads and the carriage hitch (null where the tack has none). */
  anchors() {
    this.object.updateMatrixWorld(true);
    const w = (b: number, p: [number, number, number]) => {
      const bd = bones(this.build)[b].pos;
      return new THREE.Vector3(p[0] - bd[0], p[1] - bd[1], p[2] - bd[2]).applyMatrix4(this.bones[b].matrixWorld);
    };
    return this.tack ? this.tack.anchors(this, w) : { bitL: null, bitR: null, saddle: null, stirrupL: null, stirrupR: null, tugL: null, tugR: null, traceL: null, traceR: null, terretL: null, terretR: null };
  }

  /** Bone world matrix (rider attachment, camera). */
  boneMatrix(name: string) { return this.bones.find((b) => b.name === name)?.matrixWorld ?? null; }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.object.removeFromParent();
    // every mesh's geometry is this horse's own wrapper (own attribute objects over shared arrays)
    for (const g of this.lods.values()) g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    for (const m of this.mats) m.dispose();
    this.tack?.dispose();
  }
}
