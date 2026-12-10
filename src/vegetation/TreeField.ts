/**
 * TreeField (vegetation stream): every tree in parks.json, instanced per species variant and LOD, re-sorted by
 * distance on a 0.5 s tick (same cadence as the old Parks blobs).
 *
 *   const trees = new TreeField(quality, parksData.trees, { time: parkUniforms.time, wind: parkUniforms.wind });
 *   await trees.load(base, renderer);  root.add(trees.root);  ...  trees.update(dt, camera.position);
 *
 * Tree record: [x, z, height, crownRadius, kind, flag] (kind 0 plane, 1 elm, 2 honey locust, 3 pin oak).
 * Per instance: variant, yaw, a little lean, height scale from the data, crown width nudged toward the data radius.
 * LOD radii per tier below; beyond lod1 trees become impostors (V3) — until then LOD1 runs out to `far`.
 */
import * as THREE from 'three/webgpu';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { SPECIES, speciesByKind } from './gen/species';
import { TreeKit, vegUniforms, type LodName } from './TreeKit';
import { loadTexture } from '../render/Textures';
import type { QualityName } from '../render/textureTiers';
import type { Node as TslNode } from 'three/webgpu';

export const TREE_LOD: Record<QualityName, { lod0: number; lod1: number; far: number; shadowLod1: boolean }> = {
  ultra: { lod0: 120, lod1: 1400, far: 1400, shadowLod1: true },
  high: { lod0: 70, lod1: 1400, far: 1400, shadowLod1: true },
  medium: { lod0: 40, lod1: 900, far: 900, shadowLod1: false },
  low: { lod0: 0, lod1: 700, far: 700, shadowLod1: false },
};

interface Inst { x: number; y: number; z: number; s: number; sw: number; yaw: number; lean: number; leanDir: number; variant: number }
interface Bucket { variant: number; lod: LodName; bark: THREE.InstancedMesh; leaves: THREE.InstancedMesh; n: number }

const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

export class TreeField {
  readonly root = new THREE.Group();
  kit: TreeKit;
  private inst: Inst[] = [];
  private buckets: Bucket[] = [];
  private bucketOf = new Map<string, Bucket>();
  private t = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  private lod: (typeof TREE_LOD)[QualityName];
  private sunLight: THREE.DirectionalLight | null | undefined;

  constructor(readonly quality: { name: QualityName }, private trees: number[][], opts?: { time?: TslNode; wind?: TslNode }) {
    this.root.name = 'vegetation';
    this.kit = new TreeKit(quality.name);
    this.lod = TREE_LOD[quality.name];
    // share the engine's park wind/time uniforms when given (one clock for every swaying thing)
    if (opts?.time) { (vegUniforms as { time: unknown }).time = opts.time; this.sharedTime = true; }
    if (opts?.wind) (vegUniforms as { wind: unknown }).wind = opts.wind;
  }

  async load(base: string, renderer: THREE.Renderer) {
    await this.kit.load(base, (path) => loadTexture(renderer, path, { quality: this.quality.name }));
    const count = new Map<string, number>();
    for (const [x, z, h, r, kind] of this.trees) {
      const sp = speciesByKind(kind), vs = this.kit.variantsOf(sp.kind);
      const variant = vs[Math.floor(hash1(x * 3, z) * vs.length) % vs.length];
      const s = h / sp.H;
      const want = r / (sp.crownWidth * sp.H * s);
      const sw = s * Math.max(0.82, Math.min(1.18, 1 + (want - 1) * 0.5));
      this.inst.push({ x, y: heightAt(x, z) + CURB_HEIGHT, z, s, sw, yaw: hash1(z, x * 7) * Math.PI * 2, lean: hash1(x, z * 3) * 0.05, leanDir: hash1(z * 5, x) * Math.PI * 2, variant });
      count.set(`${variant}`, (count.get(`${variant}`) ?? 0) + 1);
    }
    const lods: LodName[] = this.lod.lod0 > 0 ? ['lod0', 'lod1'] : ['lod1'];
    for (const [vk, n] of count) {
      const variant = Number(vk), kind = this.kit.variants[variant].kind, mats = this.kit.materials(kind);
      for (const lod of lods) {
        const g = this.kit.geometry(variant, lod);
        const bark = new THREE.InstancedMesh(g.bark, mats.bark, n), leaves = new THREE.InstancedMesh(g.leaves, mats.leaf, n);
        for (const im of [bark, leaves]) {
          im.count = 0; im.frustumCulled = false; im.receiveShadow = true;
          im.castShadow = lod === 'lod0' || this.lod.shadowLod1;
          im.name = `tree:${SPECIES[kind].key}:${variant}:${lod}`;
        }
        const b: Bucket = { variant, lod, bark, leaves, n: 0 };
        this.buckets.push(b); this.bucketOf.set(`${variant}:${lod}`, b);
        this.root.add(bark, leaves);
      }
    }
    this.t = 0;
  }

  update(dt: number, cam: THREE.Vector3) {
    const tu = vegUniforms.time as unknown as { value: number }; if (this.ownsTime) tu.value += dt;
    this.refreshSun();
    if ((this.t -= dt) > 0 || !this.buckets.length) return;
    this.t = 0.5;
    for (const b of this.buckets) b.n = 0;
    const { lod0, far } = this.lod;
    for (const it of this.inst) {
      const d = Math.hypot(it.x - cam.x, it.z - cam.z); if (d > far) continue;
      const lod: LodName = d <= lod0 ? 'lod0' : 'lod1';
      const b = this.bucketOf.get(`${it.variant}:${lod}`); if (!b) continue;
      this.e.set(Math.cos(it.leanDir) * it.lean, it.yaw, Math.sin(it.leanDir) * it.lean, 'YXZ');
      this.m.compose(this.p.set(it.x, it.y - 0.05 * it.s, it.z), this.q.setFromEuler(this.e), this.s.set(it.sw, it.s, it.sw));
      b.bark.setMatrixAt(b.n, this.m); b.leaves.setMatrixAt(b.n, this.m); b.n++;
    }
    for (const b of this.buckets) for (const im of [b.bark, b.leaves]) { im.count = b.n; im.visible = b.n > 0; im.instanceMatrix.needsUpdate = true; }
  }

  /** false when no engine uniform was handed over: the field advances its own clock */
  private sharedTime = false;
  get ownsTime() { return !this.sharedTime; }

  private refreshSun() {
    if (this.sunLight === undefined) {
      let scene: THREE.Object3D = this.root; while (scene.parent) scene = scene.parent;
      if (scene === this.root) return;
      let best: THREE.DirectionalLight | null = null;
      scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && (!best || (l.castShadow && !best.castShadow))) best = l; });
      this.sunLight = best;
    }
    const l = this.sunLight; if (!l) return;
    const dir = vegUniforms.sunDir.value as THREE.Vector3;
    dir.copy(l.position).sub(l.target.position).normalize();
    (vegUniforms.sunColor.value as THREE.Color).copy(l.color).multiplyScalar(Math.min(1.5, l.intensity / 3));
  }

  get stats() {
    let draws = 0, tris = 0; const per: Record<string, number> = {};
    for (const b of this.buckets) {
      if (!b.n) continue;
      draws += 2; per[b.lod] = (per[b.lod] ?? 0) + b.n;
      tris += b.n * (((b.bark.geometry.index?.count ?? 0) + (b.leaves.geometry.index?.count ?? 0)) / 3);
    }
    return { trees: this.inst.length, draws, tris: Math.round(tris), ...per, geometryMB: +(this.kit.geometryBytes / 1048576).toFixed(1), textureMB: +(this.kit.textureBytes / 1048576).toFixed(1) };
  }
}
