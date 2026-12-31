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
import { FORMS, speciesByKind } from './gen/species';
import { TreeKit, vegUniforms, type LodName } from './TreeKit';
import { loadTexture } from '../render/Textures';
import { Impostors } from './Impostors';
import { BRYANT_HEDGES, plantBryant } from './bryant';
import { plantSquares } from './squares';
import { setCrowns } from './crowns';
import { parkLife } from '../wildlife/ParkLife';
import { standing, trunkProfile, type Profile, type Trunk } from '../wildlife/trunks';
import { inPenn, railsHere } from './penn';
import { Florists, type Shop } from './Florists';
import { streetPlan, type Pit } from './streetPlan';
import { TreeBatch } from './TreeBatch';
import { NearLeaves } from './NearLeaves';
import { FallenLeaves } from './Fallen';
import { Drips, updateWet } from './wet';
import { VEG_NEW, ViewSet, perPass, setCounts } from './view';
import { TreeGround } from './Ground';
import { Lawns } from './Lawn';
import { ParkDressing, benchRows } from './ParkDressing';
import { LitterDrift } from './Litter';
import { Shrubs } from './Shrubs';
import { SurfaceRoots } from './Roots';
import { FlowerBeds } from './Flowers';
import { Ivy } from './Ivy';
import { streetLightUniforms } from '../world/StreetLights';
import type { QualityName } from '../render/textureTiers';
import type { Node as TslNode } from 'three/webgpu';

/** LOD radii (m): full mesh to lod0, reduced mesh to lod1, impostors to far. Low has no full mesh. */
// proxyLod0: LOD0 trees cast through the light-facing impostor proxies too (High: -1.4 M shadow-pass tris at the
// Madison mid view, frame mean-colour dE00 0.87; near-path dappling is softer, so Ultra keeps real casters)
// radii (15x directive, 2026-12-17): ultra 80/200 -> 60/150, high 45/120 -> 35/80, medium lod1 80 -> 60, low 40 -> 30;
// ?veglodold=1 restores the old radii for A/B
export const TREE_LOD_OLD: Record<QualityName, { lod0: number; lod1: number }> = { ultra: { lod0: 80, lod1: 200 }, high: { lod0: 45, lod1: 120 }, medium: { lod0: 30, lod1: 80 }, low: { lod0: 0, lod1: 40 } };
export const TREE_LOD: Record<QualityName, { lod0: number; lod1: number; far: number; shadowLod1: boolean; proxyLod0?: boolean }> = {
  ultra: { lod0: 45, lod1: 150, far: 1600, shadowLod1: true }, // 60 -> 45 (2026-12-23): 125-180k fewer triangles, a few twigs' difference
  high: { lod0: 35, lod1: 80, far: 1400, shadowLod1: true, proxyLod0: true },
  medium: { lod0: 30, lod1: 60, far: 900, shadowLod1: true, proxyLod0: true },
  low: { lod0: 0, lod1: 25, far: 700, shadowLod1: false }, // 25 m + impostor clusters: Low back to +1% fragments vs the pre-canopy baseline
};

const OLD_STREET = typeof location !== 'undefined' && location.search.includes('vegstreetform=0'); // A/B: street trees as shrunken park trees
interface Inst { /** a dead street tree: bark only, at every distance it is drawn */ dead: boolean; id: number; x: number; y: number; z: number; s: number; sw: number; /** the same for its card, whose drawing may be another form's */ cs: number; csw: number; /** height (m) */ ht: number; yaw: number; lean: number; leanDir: number; variant: number; impVariant: number; phase: number; tint: number; thick: number; cr: number; park: boolean; cl?: Cluster }
/** Low: 2-4 overlapping park crowns drawn far away as one widened impostor card (overdraw, oversight 2026-12-17) */
interface Cluster { leader: Inst; x: number; z: number; sw: number; s: number }
/** one variant at one detail level: who stands in range (seen: in the covered view), and the crown's middle and radius */
interface Bucket { variant: number; lod: LodName; seen: Inst[]; rest: Inst[]; cy: number; r: number }

const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

export class TreeField {
  readonly root = new THREE.Group();
  kit: TreeKit;
  private inst: Inst[] = [];
  private buckets: Bucket[] = [];
  private bucketOf = new Map<string, Bucket>();
  /** bark: every tree twice, full mesh (number i) and reduced (i + trees), as the two share a material */
  private bark: TreeBatch | null = null; private leaves: Partial<Record<LodName, TreeBatch>> = {};
  private t = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  private lod: (typeof TREE_LOD)[QualityName];
  private hemiLight: THREE.HemisphereLight | null = null;
  private sunLight: THREE.DirectionalLight | null | undefined;
  impostors: Impostors | null = null;
  private shadows: Impostors | null = null;
  // ?vegshadow=proxy forces LOD0 onto the proxies, ?vegshadow=real forces real LOD0 casters (A/B)
  private shadowParam = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('vegshadow') : null;
  private get proxyAll() { return this.shadowParam === 'proxy' || (!!this.lod?.proxyLod0 && this.shadowParam !== 'real'); }
  /** near trees cast LOD1 bark with their own leaves (tiers whose near trees cast at all, i.e. Ultra); ?vegshadow=real: all of the full mesh */
  private get lightCasters() { return !this.proxyAll && this.lod.shadowLod1 && this.shadowParam !== 'real'; }
  ground: TreeGround | null = null;
  lawns: Lawns | null = null;
  dressing: ParkDressing | null = null;
  litter: LitterDrift | null = null; florists: Florists | null = null;
  shrubs: Shrubs | null = null;
  roots: SurfaceRoots | null = null;
  flowers: FlowerBeds | null = null;
  ivy: Ivy | null = null;
  near: NearLeaves | null = null; private fallen: FallenLeaves | null = null; private drips: Drips | null = null; private trunks: Trunk[] = []; private girths = new Map<string, number>();
  /** true once park furniture from exteriors' kit is built: Parks skips its own (ENGINE_REQUESTS vegetation 3) */
  get dressesPark() { return !!this.dressing?.dressed; }
  /** sidewalk tree pits, standing tree or not (streetPlan.ts) */
  private pits: Pit[] = [];
  private dataBase = '';
  /** true once trees, impostors, ground and lawns are all built (capture tools wait on it) */
  complete = false;

  constructor(readonly quality: { name: QualityName }, private trees: number[][], opts?: { time?: TslNode; wind?: TslNode }) {
    this.root.name = 'vegetation'; this.root.userData.field = this; // capture tools read stats through the scene
    this.kit = new TreeKit(quality.name);
    const l1 = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('veglod1') : null;
    this.lod = typeof location !== 'undefined' && location.search.includes('veglodold') ? { ...TREE_LOD[quality.name], ...TREE_LOD_OLD[quality.name] } : TREE_LOD[quality.name];
    const l01 = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('veglods')?.split(',').map(Number) : null;
    if (l01?.length === 2) this.lod = { ...this.lod, lod0: l01[0], lod1: l01[1] }; // ?veglods=<lod0>,<lod1> (m): force one LOD for tone fitting
    if (l1) this.lod = { ...this.lod, lod1: Number(l1) }; // ?veglod1=<m>: LOD1 radius override (tuning)
    // share the engine's park wind/time uniforms when given (one clock for every swaying thing)
    if (opts?.time) { (vegUniforms as { time: unknown }).time = opts.time; this.sharedTime = true; }
    if (opts?.wind) (vegUniforms as { wind: unknown }).wind = opts.wind;
  }

  /**
   * Load skeletons and textures, then build the instanced buckets. Without a renderer (the Parks hook passes only the
   * data base), the KTX2 loader still needs one to pick GPU formats: a one-triangle probe catches it on the first
   * render and the trees appear a frame or two later.
   */
  async load(_dataBase?: string, renderer?: THREE.Renderer) {
    // vegetation assets live at <BASE_URL>vegetation/ whatever data folder the caller loads parks.json from
    await this.kit.loadSkeletons(import.meta.env.BASE_URL);
    this.dataBase = _dataBase ?? `${import.meta.env.BASE_URL}data/`;
    await this.thinPark(this.dataBase);
    // trees on lawns the map does not have (Penn South), baked with those lawns
    const grounds = await fetch(`${import.meta.env.BASE_URL}vegetation/grounds.json`).then((r) => r.json() as Promise<{ trees: number[][] }>).catch(() => ({ trees: [] as number[][] }));
    this.trees = [...plantSquares(plantBryant(this.trees)), ...grounds.trees.map(([x, z, h, r, k]) => [x, z, h, r, k, 2])]; // 2: planted 1962
    this.pits = streetPlan(this.trees).filter((p) => p.state !== 'gone');
    this.trees = [...this.trees.filter((t) => t[2] >= 13), ...this.pits.filter((p) => p.state !== 'empty').map((p) => [p.x, p.z, p.h, p.r, p.kind, 0, p.state === 'dead' ? 1 : 0])];
    if (renderer) return this.finish(renderer);
    const probe = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicNodeMaterial({ colorWrite: false, depthWrite: false }));
    probe.frustumCulled = false; probe.name = 'vegetation:renderer-probe';
    this.ready = new Promise<void>((res, rej) => {
      probe.onBeforeRender = ((r: THREE.Renderer) => {
        probe.onBeforeRender = () => undefined; this.root.remove(probe);
        this.finish(r).then(res, (e) => { console.warn('[vegetation] load failed', e); rej(e); });
      }) as unknown as THREE.Mesh['onBeforeRender'];
    });
    this.root.add(probe);
  }
  /**
   * 1970s park plan: planes and elms line the walks, the lawns between are open. The pipeline scatters park trees on a
   * jittered grid, so keep most trees within ~10 m of a walk (benches and lamps in parks.json stand on the walks) and
   * only a few out on the lawns. Street trees are untouched.
   */
  private async thinPark(dataBase: string) {
    const pts: number[][] = await fetch(`${dataBase}parks.json`).then((r) => r.json()).then((d) => [...(d.benches ?? []), ...(d.lamps ?? [])]).catch(() => []);
    if (!pts.length) return;
    const G = 20, grid = new Map<string, number[][]>();
    for (const q of pts) { const k = `${Math.floor(q[0] / G)},${Math.floor(q[1] / G)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(q); }
    const near = (x: number, z: number) => {
      let best = Infinity; const gx = Math.floor(x / G), gz = Math.floor(z / G);
      for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) for (const q of grid.get(`${i},${j}`) ?? []) best = Math.min(best, Math.hypot(q[0] - x, q[1] - z));
      return best;
    };
    const oldThin = typeof location !== 'undefined' && location.search.includes('vegcanopy=0');
    this.trees = this.trees.filter(([x, z, h]) => {
      if (h < 13) return true; // street tree
      // Madison Square is heavily canopied, most of all its south (23rd St, z > -150) and west (Fifth Ave, x < 60) halves:
      // keep nearly every tree there; elsewhere walk-side planting still dominates (oversight 2026-12-17)
      const inMad = x > -20 && x < 140 && z > -280 && z < -30;
      const sw = inMad ? (z > -150 ? 0.25 : 0) + (x < 60 ? 0.25 : 0) : 0;
      const d = near(x, z);
      // ?vegcanopy=0: the pre-canopy thinning (baseline for the 15x accounting)
      const keep = oldThin ? (d < 10 ? 0.92 : d < 16 ? 0.55 : 0.22) : Math.min(1, (d < 10 ? 1 : d < 16 ? 0.9 : 0.6) + sw);
      return hash1(x * 19, z * 23) < keep;
    });
  }

  /** resolves once textures and buckets exist (immediately after load() when a renderer was passed) */
  ready: Promise<void> = Promise.resolve();

  private async finish(renderer: THREE.Renderer) {
    const heap = (tag: string) => { const w = window as unknown as { gc?: () => void; __vegHeap?: Record<string, number> }; if (!w.gc || !location.search.includes('vegheap=1')) return; w.gc(); (w.__vegHeap ??= {})[tag] = Math.round(((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576); };
    heap('0-skeletons');
    await this.kit.loadTextures((path) => loadTexture(renderer, path, { quality: this.quality.name, upload: false })); // layers of our arrays, never drawn themselves
    heap('1-textures');
    const count = new Map<string, number>();
    const oldCanopy = typeof location !== 'undefined' && location.search.includes('vegcanopy=0');
    for (const [x, z, h, r, kind, flag, dead] of this.trees) {
      const big = speciesByKind(kind), bigs = this.kit.variantsOf(big.kind), a = hash1(x * 29, z * 31), st = OLD_STREET || (h >= 13 && a >= 0.25 && flag !== 2) ? null : this.kit.smallOf(big.kind, h >= 13), sp = st?.form ?? big, vs = st?.variants ?? bigs;
      const variant = vs[Math.floor(hash1(x * 3, z) * vs.length) % vs.length];
      const park = h >= 13;
      // park: 10% veterans (1890s plantings), 25% young fill (postwar replacements), the rest mature
      const twelve = park && (flag === 2 || inPenn(x, z)), age = !park ? 1 : twelve ? 0.68 + a * 0.3 : a > 0.9 ? 1.28 + (a - 0.9) * 1.5 : a < 0.25 ? 0.62 + a * 0.4 : 0.9 + (a - 0.25) * 0.25;
      const s = (h / sp.H) * age;
      const want = r / (sp.crownWidth * sp.H * s);
      // park crowns: mature 1970s planes spread wider than the data's radius suggests (canopy read from above)
      const sw = s * Math.max(park ? 0.82 : 0.62, Math.min(1.18, 1 + (want - 1) * (park ? 0.5 : 0.8))) * (park && a > 0.9 && !twelve ? 1.15 : 1) * (park && a >= 0.25 && !oldCanopy ? 1.2 : 1);
      // extra trunk girth on top of the uniform scale: veterans x1.7, young x0.75 (with scale: ~3.5x diameter range)
      const thick = st ? 0.9 + a * 0.3 : !park ? 0.85 : twelve ? 0.7 : a > 0.9 ? 1.7 : a < 0.25 ? 0.75 : 1 + (a - 0.25) * 0.35;
      // impostors bake at most 2 variants per species (texture memory): far trees use their variant's pair
      const impVariant = bigs[Math.max(0, vs.indexOf(variant)) % Math.min(2, bigs.length)];
      // a street tree's card is a park tree's, made small: past the switch its leaves are under a pixel, and the atlas need not grow
      const cs = st ? (h * age) / big.H : s, csw = st ? (sw * sp.crownWidth * sp.H) / (big.crownWidth * big.H) : sw;
      this.inst.push({ dead: !!dead, id: this.inst.length + 1, cr: sp.crownWidth * sp.H * sw * 0.5, park, x, y: heightAt(x, z) + CURB_HEIGHT, z, s, sw, cs, csw, ht: s * sp.H, yaw: hash1(z, x * 7) * Math.PI * 2, lean: hash1(x, z * 3) * 0.05, leanDir: hash1(z * 5, x) * Math.PI * 2, variant, impVariant, phase: hash1(x * 13, z * 3) * 6.283, tint: hash1(z * 11, x * 17), thick });
      count.set(`${variant}`, (count.get(`${variant}`) ?? 0) + 1);
    }
    setCrowns(this.inst.filter((i) => !i.dead).map((i) => ({ x: i.x, y: i.y + i.ht * 0.62, z: i.z, r: Math.max(1, i.cr * 1.6), h: i.ht * 0.34 }))); // cr is half the crown's half width
    if (this.quality.name === 'low' && !(typeof location !== 'undefined' && location.search.includes('vegcluster=0'))) this.cluster();
    const lods: LodName[] = this.lod.lod0 > 0 ? ['lod0', 'lod1'] : ['lod1'];
    // every tree once, in every batch, with the same number: the passes pick from them (TreeBatch.ts)
    const N = this.inst.length, slots = [...count.keys()].map(Number), slotOf = new Uint8Array(N), mats4 = new Float32Array(N * 16), data = new Float32Array(N * 16);
    this.inst.forEach((it, i) => {
      slotOf[i] = slots.indexOf(it.variant);
      this.e.set(Math.cos(it.leanDir) * it.lean, it.yaw, Math.sin(it.leanDir) * it.lean, 'YXZ');
      this.m.compose(this.p.set(it.x, it.y - 0.05 * it.s, it.z), this.q.setFromEuler(this.e), this.s.set(it.sw, it.s, it.sw)).toArray(mats4, i * 16);
      data.set([it.yaw, it.s, it.sw, this.kit.variants[it.variant].kind, it.phase, it.tint, it.thick, this.kit.variants[it.variant].form], i * 8);
    });
    { // the park trunks squirrels climb, off the reduced bark (the same limbs)
      const prof = new Map<number, Profile>(), P = (v: number) => prof.get(v) ?? prof.set(v, trunkProfile(this.kit.geometry(v, 'lod1').bark.getAttribute('position').array)).get(v)!;
      this.inst.forEach((it, i) => { if (!it.park || it.dead) return; const sp = FORMS[this.kit.variants[it.variant].form], tk = standing(P(it.variant), new THREE.Matrix4().fromArray(mats4, i * 16), it.y, it.yaw, it.sw, it.s, it.thick, sp.crownBase * sp.H * 1.2); this.trunks.push(tk); this.girths.set(`${it.x},${it.z}`, tk.at(0.1)[2]); });
    }
    data.copyWithin(N * 8, 0, N * 8); // the second copy, for the bark's second set of numbers
    const treeTex = new THREE.DataTexture(data, N * 4, 1, THREE.RGBAFormat, THREE.FloatType); treeTex.name = 'vegetation:trees'; treeTex.needsUpdate = true;
    const sheet = NearLeaves.on(this.quality.name) ? await loadTexture(renderer, 'vegetation/tex/leaf_single_albedo', { quality: this.quality.name }) : null;
    if (sheet && this.lod.lod0 > 0) this.near = new NearLeaves(this.quality.name, this.inst.map((it, i) => ({ ...it, kind: this.kit.variants[it.variant].kind, H: FORMS[this.kit.variants[it.variant].form].H, W: FORMS[this.kit.variants[it.variant].form].crownWidth * FORMS[this.kit.variants[it.variant].form].H, m: new THREE.Matrix4().fromArray(mats4, i * 16) })), (v) => this.kit.geometry(v, 'lod0').mesh, sheet);
    const mats = this.kit.materials(treeTex, this.near?.places);
    for (const lod of lods) {
      const gs = slots.map((v) => this.kit.geometry(v, lod));
      const leaves = new TreeBatch(`tree:leaves:${lod}`, gs.map((g) => g.leaves), slotOf, mats4, lod === 'lod1' ? mats.leafFar : mats.leaf, this.view);
      // Ultra: near trees cast LOD1 bark (a fifth of the triangles, the same limbs) and their own leaves: LOD1's fewer, larger
      // cards closed the sun flecks up. Every other tree and tier casts light-facing cards (shadowProxy)
      leaves.castShadow = !this.proxyAll && lod === 'lod0'; if (this.near && lod === 'lod0') this.root.add(this.near.root);
      this.leaves[lod] = leaves; this.root.add(leaves);
      gs.forEach((g, k) => {
        const bb = new THREE.Box3().setFromBufferAttribute(g.bark.getAttribute('position') as THREE.BufferAttribute).union(new THREE.Box3().setFromBufferAttribute(g.leaves.getAttribute('position') as THREE.BufferAttribute));
        const b: Bucket = { variant: slots[k], lod, seen: [], rest: [], cy: (bb.min.y + bb.max.y) / 2, r: Math.hypot(Math.max(-bb.min.x, bb.max.x), Math.max(-bb.min.z, bb.max.z), (bb.max.y - bb.min.y) / 2) + 0.5 }; // + sway
        this.buckets.push(b); this.bucketOf.set(`${b.variant}:${lod}`, b);
      });
    }
    {
      const two = lods.length > 1, K = slots.length, both = new Uint8Array(N * 2), m2 = new Float32Array(N * 32);
      both.set(slotOf); for (let i = 0; i < N; i++) both[N + i] = slotOf[i] + (two ? K : 0); m2.set(mats4); m2.set(mats4, N * 16);
      this.bark = new TreeBatch('tree:bark', lods.flatMap((lod) => slots.map((v) => this.kit.geometry(v, lod).bark)), both, m2, mats.bark, this.view);
      this.bark.castShadow = !this.proxyAll; this.root.add(this.bark);
    }
    heap('2-buckets');
    const impVariants = [...new Set(this.inst.map((i) => i.impVariant))];
    this.impostors = new Impostors(this.kit, this.quality.name, this.inst.length);
    this.impostors.bake(renderer, impVariants);
    // heap: skeletons are no longer needed; on Low the full meshes existed only for the bake
    this.kit.releaseSkeletons(); this.kit.releaseBakeMaterials();
    this.kit.disposeLod('lod0'); this.kit.disposeLod('lod1'); // the batches hold their own copies
    heap('3-baked');
    this.root.add(this.impostors.mesh);
    this.drips = new Drips(this.quality.name); this.root.add(this.drips.mesh);
    if (this.lod.shadowLod1) { this.shadows = this.impostors.shadowProxy(this.inst.length); perPass(this.shadows.mesh, this.view); this.root.add(this.shadows.mesh); }
    // ground under the trees (wear, pits); textures are small and optional: trees stand without them
    if (new URLSearchParams(location.search).get('vegground') !== '0') {
      const lt = (p: string) => loadTexture(renderer, p, { quality: this.quality.name });
      await Promise.all([lt('vegetation/tex/ground_wear_albedo'), lt('vegetation/tex/ground_dirt_albedo')])
        .then(([wear, dirt]) => { this.ground = new TreeGround(this.trees, this.pits); this.ground.build({ wear, dirt }, this.view); this.root.add(this.ground.root); })
        .catch((e) => console.warn('[vegetation] ground textures', e));
      // lawns: textured, mottled turf on every tier (one draw), grass tufts near the camera on High/Ultra
      const lawns = new Lawns(this.quality.name);
      await lawns.load(import.meta.env.BASE_URL)
        .then(() => Promise.all([lt('vegetation/tex/lawn_albedo'), lt('vegetation/tex/ground_wear_albedo'), lt('vegetation/tex/tuft_albedo'), lt('vegetation/tex/paver_albedo'), lt('vegetation/tex/paver_normal')]))
        .then(([lawn, wear, tuft, paver, paverN]) => { lawns.build({ lawn, wear, tuft, paver, paverN }, { time: vegUniforms.time as never, wind: vegUniforms.wind as never }); this.lawns = lawns; this.root.add(lawns.root); })
        .catch((e) => console.warn('[vegetation] lawns', e));
      this.lawns?.setTrees(this.trees.filter((t) => t[2] >= 13).map((t) => [t[0], t[1], this.girths.get(`${t[0]},${t[1]}`) ?? 0.4]));
      if (this.lawns) this.ground?.clipToLawn((x: number, z: number) => this.lawns!.lawnAt(x, z)); // decals stay off walks and pavement
      if (this.lawns) { const L = this.lawns; if (sheet && VEG_NEW) { this.fallen = new FallenLeaves(sheet, (x, z) => (L.lawnAt(x, z) ? 1 : L.walkAt(x, z) ? 2 : 0), (x, z) => L.trunkDist(x, z)); this.root.add(this.fallen.mesh); } parkLife.plant(this.trunks, (x, z) => L.lawnAt(x, z), (x, z) => heightAt(x, z) + CURB_HEIGHT); }
      // weeds at the rail bases (High/Ultra, inside the tuft radius): ?novegrailweeds
      if (this.lawns) await Promise.all([fetch(`${this.dataBase}parks.json`).then((r) => r.json()), benchRows()]).then(([d, rows]) => { this.lawns!.setRails(railsHere(d.rails)); this.lawns!.setBenches([...(d.benches ?? []), ...rows]); this.lawns!.setPits(this.pits); }).catch(() => undefined);
      // shrub borders inside the Madison hoop fences (eye-level pass): ?novegshrubs
      if (!new URLSearchParams(location.search).has('novegshrubs') && this.lawns) {
        await Promise.all([fetch(`${this.dataBase}parks.json`).then((r) => r.json()), lt('vegetation/tex/leaf_privet_albedo'), lt('vegetation/tex/ground_dirt_albedo')])
          .then(([d, leaf, dirt]) => { const sh = new Shrubs(this.quality.name); sh.build(railsHere(d.rails), leaf, (x: number, z: number) => this.lawns!.lawnAt(x, z), this.trees.map((t) => [t[0], t[1]]), dirt, BRYANT_HEDGES, this.view); this.shrubs = sh; this.root.add(sh.root); })
          .catch((e) => console.warn('[vegetation] shrubs', e));
      }
      // surface roots at the park trunks, as geometry (eye-level pass): ?novegroots
      if (!new URLSearchParams(location.search).has('novegroots')) {
        await lt('vegetation/tex/bark_plane_albedo')
          .then((bark) => { const rs = new SurfaceRoots(this.quality.name); rs.build(this.trees, bark, this.view, this.lawns ? (x: number, z: number) => this.lawns!.lawnAt(x, z) : undefined, this.girths); this.roots = rs; this.root.add(rs.root); })
          .catch((e) => console.warn('[vegetation] roots', e));
      }
      // ivy on shaded hoops and lamp bases (eye-level pass): ?novegivy
      if (!new URLSearchParams(location.search).has('novegivy')) {
        await Promise.all([fetch(`${this.dataBase}parks.json`).then((r) => r.json()), lt('vegetation/tex/ivy_albedo')])
          .then(([d, tex]) => { const iv = new Ivy(this.quality.name); iv.build(railsHere(d.rails), d.lamps ?? [], this.trees, tex); this.ivy = iv; this.root.add(iv.root); })
          .catch((e) => console.warn('[vegetation] ivy', e));
      }
      // flower beds by the Madison walk mouths (eye-level pass): ?novegflowers
      if (!new URLSearchParams(location.search).has('novegflowers') && this.lawns) {
        await Promise.all([fetch(`${this.dataBase}parks.json`).then((r) => r.json()), lt('vegetation/tex/flowers_albedo')])
          .then(([d, tex]) => { const f = new FlowerBeds(this.quality.name); f.build(railsHere(d.rails), tex, (x: number, z: number) => this.lawns!.lawnAt(x, z)); this.flowers = f; this.root.add(f.root); })
          .catch((e) => console.warn('[vegetation] flowers', e));
      }
      // plants for sale on W 28th Street (exteriors 3's list of shops; none until it is there): ?vegnoflorists
      if (!new URLSearchParams(location.search).has('vegnoflorists')) {
        const list = Object.values(import.meta.glob('../../content/exteriors/florists_w28.json'))[0];
        if (list) await list().then((d) => { const f = new Florists(this.quality.name, this.view); f.build(((d as { default?: { shops: Shop[] } }).default ?? (d as { shops: Shop[] })).shops); this.florists = f; this.root.add(f.root); }).catch((e) => console.warn('[vegetation] florists', e));
      }
      // litter and leaf drift along the park fences (one draw, every tier)
      if (!new URLSearchParams(location.search).has('noveglitter')) {
        const sides = fetch(`${import.meta.env.BASE_URL}vegetation/railsides.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
        await Promise.all([fetch(`${this.dataBase}parks.json`).then((r) => r.json()), lt('vegetation/tex/litter_albedo'), lt('vegetation/tex/litter_nr'), sides])
          .then(([d, albedo, nr, sb]) => { const l = new LitterDrift(this.quality.name); l.build(railsHere(d.rails), { albedo, nr }, this.lawns ? (x: number, z: number) => this.lawns!.lawnAt(x, z) : undefined, sb ? new Uint8Array(sb) : undefined, location.search.includes('veglawnold') ? [] : this.lawns?.walkEdges(-20, 140, -280, -30), this.pits, BRYANT_HEDGES, this.view, this.lawns && VEG_NEW ? [...this.lawns.turf(-20, 140, -280, -30), ...this.lawns.turf(-300, -180, -1500, -1430)] : []); this.litter = l; this.root.add(l.root); })
          .catch((e) => console.warn('[vegetation] litter', e));
      }
      // park furniture from exteriors' kit (board accepted 2026-12-17): on by default, ?novegdress kills it; when built,
      // dressesPark is true and engine's Parks skips its own benches, lamps and rails
      if (!new URLSearchParams(location.search).has('novegdress')) {
        const dress = new ParkDressing(this.quality.name, this.view);
        await dress.build(this.dataBase, lt, streetLightUniforms.lightsOn, this.lawns ? (x: number, z: number) => this.lawns!.lawnAt(x, z) : undefined).then(() => {
          if (dress.dressed) { this.dressing = dress; this.root.add(dress.root); }
        }).catch((e) => console.warn('[vegetation] park dressing', e));
      }
    }
    heap('4-ground');
    this.t = 0; this.complete = true;
  }

  /** greedy: biggest park trees lead; up to 3 neighbours whose crowns overlap heavily join (centres < 0.7 (rA + rB)) */
  private clusterMargin = typeof location !== 'undefined' && new URLSearchParams(location.search).has('vegclm') ? Number(new URLSearchParams(location.search).get('vegclm')) : 5;
  private cluster() {
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('vegclk') : null;
    const CLUSTER_K = q ? Number(q) : 0.9;
    const G = 12, grid = new Map<string, Inst[]>();
    for (const it of this.inst) if (it.park) { const k = `${Math.floor(it.x / G)},${Math.floor(it.z / G)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(it); }
    for (const L of [...this.inst].filter((i) => i.park).sort((a, b) => b.s - a.s)) {
      if (L.cl) continue;
      const near: Inst[] = [], gx = Math.floor(L.x / G), gz = Math.floor(L.z / G);
      for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) for (const o of grid.get(`${i},${j}`) ?? []) {
        if (o !== L && !o.cl && Math.hypot(o.x - L.x, o.z - L.z) < CLUSTER_K * (o.cr + L.cr)) near.push(o);
      }
      if (!near.length) continue;
      const mem = [L, ...near.sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z)).slice(0, 3)];
      const cx = mem.reduce((t, m) => t + m.x, 0) / mem.length, cz = mem.reduce((t, m) => t + m.z, 0) / mem.length;
      const half = Math.max(...mem.map((m) => Math.hypot(m.x - cx, m.z - cz) + m.cr));
      const cl: Cluster = { leader: L, x: cx, z: cz, sw: L.sw * Math.min(2.2, half / L.cr), s: Math.max(...mem.map((m) => m.s)) };
      for (const m of mem) m.cl = cl;
    }
  }

  /** what the main pass draws of the trees, shrubs, roots and furniture (view.ts) */
  private view = new ViewSet();
  /** camera: the one the frame is drawn with; without it everything is drawn, as before */
  update(dt: number, cam: THREE.Vector3, camera?: THREE.Camera) {
    const tu = vegUniforms.time as unknown as { value: number }; if (this.ownsTime) tu.value += dt;
    this.refreshSun();
    updateWet(dt); this.drips?.update(dt, cam, this.inst);
    this.ground?.update(dt, cam);
    const turned = !!camera && !this.view.covers(camera);
    if (turned) { this.view.aim(camera); this.t = 0; }
    this.lawns?.update(cam, camera && this.view, turned); this.near?.update(cam, camera && this.view, turned); this.fallen?.update(cam, camera && this.view, turned);
    this.dressing?.update(dt, cam, this.view, turned);
    this.litter?.update(dt, cam, this.view, turned); this.florists?.update(dt, cam, turned);
    this.shrubs?.update(dt, cam, this.view, turned);
    this.roots?.update(dt, cam, this.view, turned);
    this.flowers?.update(cam);
    this.ivy?.update(cam);
    if ((this.t -= dt) > 0 || !this.buckets.length) return;
    this.t = 0.5;
    for (const b of this.buckets) { b.seen.length = 0; b.rest.length = 0; }
    const { lod0, lod1, far } = this.lod;
    const imp = this.impostors; imp?.begin(); const sh = this.shadows; sh?.begin();
    for (const it of this.inst) {
      const d = Math.hypot(it.x - cam.x, it.z - cam.z); if (d > far) continue;
      if (it.cl && imp && Math.hypot(it.cl.x - cam.x, it.cl.z - cam.z) > lod1 + this.clusterMargin) {
        // far cluster: the leader draws one widened card at the cluster's centre, the others draw nothing
        if (it.cl.leader === it) imp.add(it.impVariant, it.cl.x, it.y - 0.05 * it.s, it.cl.z, it.yaw, it.cl.s, it.cl.sw, it.tint);
        continue;
      }
      if (it.dead && d > lod1 * 2) continue; // bare limbs are a few pixels by then, and the cards are all in leaf
      if (d > lod1 && imp && !it.dead) { imp.add(it.impVariant, it.x, it.y - 0.05 * it.cs, it.z, it.yaw, it.cs, it.csw, it.tint); continue; }
      const lod: LodName = d <= lod0 ? 'lod0' : 'lod1';
      if ((lod === 'lod1' || this.proxyAll) && sh && !it.dead) sh.add(it.impVariant, it.x, it.y - 0.05 * it.cs, it.z, it.yaw, it.cs, it.csw, it.tint);
      const b = this.bucketOf.get(`${it.variant}:${lod}`); if (!b) continue;
      const w = Math.max(it.s, it.sw); (this.view.sees(it.x, it.y + b.cy * it.s, it.z, b.r * w) ? b.seen : b.rest).push(it);
    }
    // Ultra: the near trees cast with their own meshes into the finest cascade only. The far cascades (13 cm a texel and up, from
    // ~100 m out) take their cards, like every other tree's; those come last, so the finest cascade can leave them out
    const nearCards = sh?.count ?? 0, cards = !!sh && !this.proxyAll;
    if (cards) for (const b of this.buckets) if (b.lod === 'lod0') for (const l of [b.seen, b.rest]) for (const it of l) if (!it.dead) sh!.add(it.impVariant, it.x, it.y - 0.05 * it.cs, it.z, it.yaw, it.cs, it.csw, it.tint);
    imp?.end();
    if (sh) { sh.end(); setCounts(sh.mesh, -1, nearCards, sh.count); } // shadows only: the main pass skips them
    const near = cards || (!this.proxyAll && !sh);
    const ids = (lod: LodName, rest: boolean, leaves: boolean) => { const out: number[] = []; for (const b of this.buckets) if (b.lod === lod) for (const l of rest ? [b.seen, b.rest] : [b.seen]) for (const it of l) if (!leaves || !it.dead) out.push(it.id - 1); return out; };
    for (const lod of ['lod0', 'lod1'] as const) {
      const t = this.leaves[lod]; if (t) t.setLists(ids(lod, false, true), ids(lod, true, true), near && t.castShadow ? ids('lod0', true, true) : []);
    }
    const N = this.inst.length, far1 = (l: number[]) => l.map((i) => i + N), all = (rest: boolean) => [...ids('lod0', rest, false), ...far1(ids('lod1', rest, false))], c0 = near && this.bark?.castShadow ? ids('lod0', true, false) : [];
    this.bark?.setLists(all(false), all(true), this.lightCasters ? far1(c0) : c0);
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
      let hemi: THREE.HemisphereLight | null = null;
      scene.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight && !hemi) hemi = o as THREE.HemisphereLight; });
      // the baked light takes the hemisphere light out of the scene; Atmosphere still drives it (sky colour and level)
      if (!hemi) scene.traverse((o) => { const h = (o as unknown as { gi?: { atmosphere?: { hemi?: THREE.HemisphereLight } } }).gi?.atmosphere?.hemi; if (h && !hemi) hemi = h; });
      this.hemiLight = hemi;
    }
    // sky level for the under-canopy fill: the engine's hemisphere sky colour x intensity (rises under overcast, unlike the sun)
    const h = this.hemiLight;
    if (h) (vegUniforms.skyColor.value as THREE.Color).copy(h.color).multiplyScalar(h.intensity / 1.7);
    const l = this.sunLight; if (!l) return;
    const dir = vegUniforms.sunDir.value as THREE.Vector3;
    dir.copy(l.position).sub(l.target.position).normalize();
    (vegUniforms.sunColor.value as THREE.Color).copy(l.color).multiplyScalar(Math.min(1.5, l.intensity / 3));
  }

  get stats() {
    let draws = 0, tris = 0; const per: Record<string, number> = {};
    for (const b of this.buckets) { const n = b.seen.length; per[b.lod] = (per[b.lod] ?? 0) + n + b.rest.length; per[`${b.lod}Seen`] = (per[`${b.lod}Seen`] ?? 0) + n; }
    let geo = 0; for (const m of [this.bark, ...Object.values(this.leaves)]) if (m) { draws += m.mainCount ? 1 : 0; tris += m.mainTris; geo += m.bytes; }
    const ni = this.impostors?.count ?? 0;
    if (ni) { draws += 1; tris += ni * 2; per.impostor = ni; }
    if (this.shadows?.count) per.shadowProxies = this.shadows.count;
    draws += (this.ground?.draws ?? 0) + (this.lawns?.draws ?? 0); // dressing meshes are culled per 300 m cell: counted apart
    if (this.dressing) { per.dressTris = this.dressing.tris; per.dressMeshes = this.dressing.draws; }
    if (this.ivy) { per.ivyPatches = this.ivy.patches; per.ivyTris = this.ivy.tris; }
    if (this.flowers) { per.flowerBeds = this.flowers.beds; per.flowerPlants = this.flowers.plants; per.flowerTris = this.flowers.tris; }
    if (this.roots) { per.rootTrees = this.roots.count; per.rootSkipped = this.roots.skipped; if (this.ground) per.decalsClipped = this.ground.clipped; per.rootTris = this.roots.tris; per.rootDraws = this.roots.draws; }
    if (this.shrubs) { per.shrubs = this.shrubs.count; per.shrubTris = this.shrubs.tris; per.shrubDraws = this.shrubs.draws; }
    if (this.litter) { per.litterTris = this.litter.tris; per.litterPieces = this.litter.pieces; per.litterDraws = this.litter.draws; per.litterCells = this.litter.cellCount; }
    if (this.near) { per.nearSprays = this.near.count; per.nearTris = this.near.tris; }
    if (this.lawns) per.tufts = this.lawns.tuftCount;
    return { trees: this.inst.length, draws, tris: Math.round(tris), ...per, geometryMB: +(geo / 1048576).toFixed(1), textureMB: +((this.kit.textureBytes + (this.impostors?.textureBytes ?? 0)) / 1048576).toFixed(1) };
  }
}
