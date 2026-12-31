/**
 * Tree kit runtime (vegetation stream): loads the baked skeletons and the species textures, builds bark/leaf
 * geometry per species × variant × LOD on demand (a few ms each), and owns the bark and leaf materials.
 *
 * Materials (TSL, WebGPU and WebGL2):
 *   bark   CC0 scan albedo + normal (ambientCG), per-instance tint, wind
 *   leaves alpha-tested cluster cards, two-sided; bent normals for volume shading, crown-depth occlusion,
 *          back-lit translucency toward the sun, per-instance hue, alpha kept from thinning in the mips,
 *          wind (trunk bend, limb sway, twig sway, leaf flutter); alpha-tested shadows (maskShadowNode)
 */
import * as THREE from 'three/webgpu';
import {
  sign, cameraViewMatrix, positionLocal, attribute, uniform, vec3, vec4, float, sin, cos, texture, uv, mix, dot, max, pow, normalize,
  cameraPosition, positionWorld, smoothstep, mx_noise_float, length, clamp, dFdx, dFdy, log2, normalMap, vec2, normalLocal, normalViewGeometry, positionView, cross, abs,
  Fn, If, int, ivec2, textureLoad, uniformArray, varyingProperty, batchIndirectIndex, step,
} from 'three/tsl';
import { FORMS, SPECIES, STREET_FORMS, YOUNG_FORMS, type Species } from './gen/species';
import { lodFor, buildTree, unpackSkeleton, LOD0, LOD1, LOD0_FULL_BARK, type LodOpts, type MeshData, type SkeletonNode, type TreeMesh } from './gen/tree';
import { naturalBy, naturalGain, LEAF_OLD } from './foliage';
import { assembleArray } from '../render/MaterialLibrary';
import { whereBaked } from './gi';
import { barkWet, leafShine, soak } from './wet';
import type { QualityName } from '../render/textureTiers';
import { applyLampLight } from '../render/lampLight';
import { frameUniform } from '../render/frameUniform';

/** Shared uniforms: time and wind come from Parks (parkUniforms) when hooked; sun is refreshed by TreeField. */
/** A/B switches: ?vegquads full-quad leaf cards, ?vegbark=full the pre-15x LOD0 bark tubes */
function abOpts(o: LodOpts, lod: string): LodOpts {
  if (typeof location === 'undefined') return o;
  const q = location.search;
  return { ...o, ...(q.includes('vegquads') ? { hullK: 0 as const } : {}), ...(lod === 'lod0' && q.includes('vegbark=full') ? LOD0_FULL_BARK : {}) };
}
/** eye the near leaves were last laid out for, and how far they reach (0: none) */
export const nearLeaves = frameUniform(new THREE.Vector4(0, 0, 0, 0)) as never as ReturnType<typeof vec4>;
export const vegUniforms = {
  time: frameUniform(0), wind: frameUniform(1),
  sunDir: frameUniform(new THREE.Vector3(0.3, 0.8, 0.2)), sunColor: frameUniform(new THREE.Color(1, 0.95, 0.85)), skyColor: frameUniform(new THREE.Color(0.6, 0.64, 0.77)),
  /** global foliage multiplier (grade hook; June 1974 summer green) */
  leafTint: frameUniform(new THREE.Color(1, 1, 1)),
  /** tone matches across LODs, measured with tools/vegetation/deltae.py (?lod1tone=r,g,b / ?imptone=r,g,b to tune) */
  // refitted 2026-12-23 on the natural leaf albedo, HDR look (tools/vegetation/foliagelook.ts): each forced over the same street
  // view and matched to LOD0. The old pairs desaturated the neon scans to hide the switch, which left Low (all impostors) grey.
  lod1Tone: frameUniform(LEAF_OLD ? new THREE.Vector3(0.81, 0.8, 0) : new THREE.Vector3(0.92, 0.95, 0)), // (saturation, gain): LOD1 has no crown self-shadow
  impTone: frameUniform(LEAF_OLD ? new THREE.Vector3(0.54, 1.15, 0) : new THREE.Vector3(1, 0.86, 0)), // (saturation, gain): the bake is flat-lit leaf albedo
};

if (typeof location !== 'undefined') for (const [k, u] of [['lod1tone', vegUniforms.lod1Tone], ['imptone', vegUniforms.impTone]] as const) {
  const v = new URLSearchParams(location.search).get(k)?.split(',').map(Number);
  if (v?.length === 3 && v.every(Number.isFinite)) (u.value as THREE.Vector3).set(v[0], v[1], v[2]);
}

/** per-tree hue and value (summer: a little yellow/blue variation between trees) */
export const treeHue = (tint: THREE.Node) => (LEAF_OLD ? mix(vec3(0.92, 1.0, 0.86), vec3(1.06, 1.02, 0.9), tint as never) : mix(vec3(0.88, 0.96, 0.98), vec3(1.1, 1.04, 0.94), tint as never));

const has = (k: string) => typeof location !== 'undefined' && new URLSearchParams(location.search).has(k);
const WIND_OLD = has('vegwindold'), TRANS_OLD = has('vegtransold'); // A/B: pre close-up pass (2026-12-23)
/** share of the sky's light that comes through the blades, on every leaf and on the impostors (x0.4 in the baked block, where
 *  buildings hide ~60% of the sky at street level) */
export const SKY_THRU = TRANS_OLD ? 0 : 0.14;
const qp = (k: string, d: number) => (typeof location !== 'undefined' && new URLSearchParams(location.search).has(k) ? Number(new URLSearchParams(location.search).get(k)) : d);
const PINOAK_LOD1_SAT = qp('posat', 0.7);
const PINOAK_LOD1_GAIN = qp('pogain', 1.25); // measured with tools/vegetation/lodtone.py (?posat / ?pogain to tune)

/** leaves across one atlas tile */
const LEAVES = 11;
/** leaf-sized cells of a card (q in leaves), for where the texture's own leaves have shrunk to a few pixels: x opens or closes a
 *  cell (add to alpha), y is its shade. Fades out up close, and again under ~1 px, where it would only shimmer */
export const leafSpeck = (q: THREE.Node, seed: THREE.Node | number) => {
  const Q = q as ReturnType<typeof vec2>, px = float(1).div(max(length(dFdx(Q)), length(dFdy(Q))).max(1e-5)); // pixels per leaf
  const c = Q.floor().add(float(seed as number).mul(7).floor()), h = sin(dot(c, vec2(12.9898, 78.233))).mul(43758.547).fract(), g = sin(dot(c, vec2(39.346, 11.135))).mul(24634.634).fract();
  const w = smoothstep(13, 5, px).mul(smoothstep(0.9, 2, px));
  return vec2(h.sub(0.58).mul(w), g.sub(0.5).mul(w).mul(0.7).add(1));
};

export type LodName = 'lod0' | 'lod1';
export const LOD_OPTS: Record<LodName, LodOpts> = { lod0: LOD0, lod1: LOD1 };

export interface TreeGeom { bark: THREE.BufferGeometry; leaves: THREE.BufferGeometry; mesh: TreeMesh }

/** Compressed textures keep their mip data in the JS heap after upload; vegetation textures are never re-uploaded,
 *  so release it (Low: ~13 MB of heap, High: ~40 MB). */
function freeAfterUpload(t: THREE.Texture) {
  const c = t as THREE.CompressedTexture;
  if (!c.isCompressedTexture || !c.mipmaps?.length) return;
  t.onUpdate = () => { c.mipmaps = c.mipmaps.map((m) => ({ ...m, data: new Uint8Array(0) })) as never; t.onUpdate = null; };
}

function toGeometry(m: MeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2));
  g.setAttribute('windA', new THREE.BufferAttribute(m.windA, 4));
  g.setAttribute('windB', new THREE.BufferAttribute(m.windB, 4));
  const n = m.position.length / 3;
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(m.index) : m.index, 1));
  g.computeBoundingSphere();
  return g;
}

/** London plane bark: shared by the live material and the impostor bake, so far trunks match near ones */
function planeBark(scan: THREE.Node, pos: THREE.Node, sc: THREE.Node | number, phase: THREE.Node | number) {
  const p = pos as ReturnType<typeof vec3>, scale = float(sc as number), ph = float(phase as number);
  // Old bark comes off in broad, soft-edged sheets (0.2-0.5 m): grey-brown over olive over cream. How much has gone varies by
  // region of the trunk, not evenly; the upper trunk and limbs are mostly pale; the foot keeps its bark, brown and scaly
  // (oversight 2026-12-24: the first version was camouflage: too small, too even, too much contrast). The scan gives the fine
  // relief (its value only). Tree space, so the pattern does not slide in the wind; each tree is offset by its phase.
  const q = p.mul(scale).add(vec3(ph.mul(3.1), 0, ph.mul(1.7)));
  const warp = mx_noise_float(q.mul(vec3(5.5, 4, 5.5)));
  // flakes tear: the outline is ragged at 2-6 cm, and crisp (iNaturalist photographs, docs/refs/vegetation.md)
  const tear = mx_noise_float(q.mul(vec3(21, 15, 21)).add(4.3)).mul(0.1).add(mx_noise_float(q.mul(vec3(47, 33, 47))).mul(0.045));
  const a1 = mx_noise_float(q.mul(vec3(2.9, 1.8, 2.9)).add(warp.mul(0.4))).add(warp.mul(0.2)).add(tear);
  const a2 = mx_noise_float(q.mul(vec3(4.3, 2.8, 4.3)).add(19.7).add(warp.mul(0.35))).add(warp.mul(0.2)).add(tear);
  const region = mx_noise_float(q.mul(vec3(0.7, 0.35, 0.7)).add(7.3)).mul(0.3);
  const hgt = p.y.mul(scale), high = smoothstep(2.5, 9, hgt.add(region.mul(6)));
  const old = smoothstep(-0.01, 0.025, a1.sub(high.mul(0.42)).add(region).sub(0.02)).toVar(), fresh = smoothstep(-0.01, 0.025, a2.add(high.mul(0.4)).sub(region).sub(0.14)).toVar();
  const rim = smoothstep(0.05, 0.0, abs(a1.sub(high.mul(0.42)).add(region).add(0.09))).mul(0.12); // the lifted edge's shade
  const olive = vec3(0.236, 0.222, 0.142), cream = mix(vec3(0.345, 0.325, 0.215), vec3(0.4, 0.377, 0.265), high), grey = mix(vec3(0.186, 0.17, 0.123), vec3(0.205, 0.193, 0.142), high); // tan, olive and pale yellow-green, close in value
  const rel = dot(scan as ReturnType<typeof vec3>, vec3(0.2126, 0.7152, 0.0722)).div(0.244);
  const sheets = mix(mix(olive, cream, fresh), grey, old).mul(pow(rel, float(0.9))).mul(rim.oneMinus());
  // the foot: small upright plates with dark gaps, ending raggedly 1-2.5 m up
  const foot = smoothstep(2.6, 0.7, hgt.add(a1.mul(1.6)).add(region.mul(3)));
  const gap = smoothstep(0.1, 0.0, abs(mx_noise_float(q.mul(vec3(13, 3.6, 13)).add(warp.mul(0.5))))).mul(0.42);
  return mix(sheets, vec3(0.178, 0.143, 0.108).mul(pow(rel, float(1.2))).mul(gap.oneMinus()), foot) as never as ReturnType<typeof vec3>;
}
/** limbs lie in the crown's own shade: 1 on the trunk, down to 0.5 inside the leaves, lighter again toward the outside */
const limbShade = (p: THREE.Node, H: THREE.Node, W: THREE.Node, base: THREE.Node) => {
  const q = p as ReturnType<typeof vec3>, h = float(H as never), out = length(vec2(length(q.xz).div(float(W as never)), q.y.sub(h.mul(0.62)).div(h.mul(0.4))));
  return mix(float(1), mix(float(0.48), float(0.85), smoothstep(0.35, 1.05, out)), smoothstep(0.6, 1.05, q.y.div(float(base as never))));
};
/** American elm: the scan is a pale mauve grey; the living bark is a darker grey-brown */
const ELM_BARK = [0.72, 0.64, 0.5] as const;

/** what differs between species, looked up per tree (SPECIES order = layer in the texture arrays) */
// one buffer for all of it: three sends every uniform array again with every draw
const SP_ALL = /*@__PURE__*/ uniformArray(([
  (sp) => [sp.H, sp.crownWidth * sp.H, sp.crownBase * sp.H * 1.2, sp.key === 'plane' ? 0.6 : 1.2], // height, crown half-width, girth fade, bark relief
  (sp) => [...naturalGain(sp.key), sp.key === 'pinoak' ? PINOAK_LOD1_GAIN : 1], // leaf gain, LOD1 gain
  (sp) => [...(sp.key === 'elm' ? ELM_BARK : [1, 1, 1] as const), sp.key === 'pinoak' ? PINOAK_LOD1_SAT : 1], // bark tint, LOD1 saturation
] as ((sp: Species) => [number, number, number, number])[]).flatMap((f) => FORMS.map((sp) => new THREE.Vector4(...f(sp)))), 'vec4');
const spRow = (k: number) => ({ element: (i: ReturnType<typeof int>) => SP_ALL.element(i.add(k * FORMS.length)) });
const SP_FORM = spRow(0), SP_LEAF = spRow(1), SP_BARK = spRow(2);

export class TreeKit {
  /** form: index into FORMS (0-3 the species, then the street trees) */
  variants: { kind: number; form: number; seed: number; nodes: SkeletonNode[] | null }[] = [];
  private geoms = new Map<string, TreeGeom>();
  private mats: ReturnType<TreeKit['makeMaterials']> | null = null;
  private tex = new Map<string, THREE.Texture>();
  /** variants per species used on this tier */
  readonly perSpecies: number;

  constructor(readonly quality: QualityName) { this.perSpecies = quality === 'low' ? 2 : quality === 'medium' ? 3 : 4; }

  async load(base: string, loadTex: (path: string) => Promise<THREE.Texture>) {
    await this.loadSkeletons(base);
    await this.loadTextures(loadTex);
  }

  async loadSkeletons(base: string) {
    const [meta, bin] = await Promise.all([
      fetch(`${base}vegetation/skeletons.json`).then((r) => r.json()),
      fetch(`${base}vegetation/skeletons.bin`).then((r) => r.arrayBuffer()),
    ]);
    const all = new Float32Array(bin);
    const seen = new Map<number, number>();
    for (const v of meta.variants as { kind: number; seed: number; offset: number; nodes: number; form?: number }[]) {
      const form = v.form ?? v.kind, k = seen.get(form) ?? 0; if (k >= (v.form ? Math.min(2, this.perSpecies) : this.perSpecies)) continue; seen.set(form, k + 1);
      this.variants.push({ kind: v.kind, form, seed: v.seed, nodes: unpackSkeleton(all.subarray(v.offset, v.offset + v.nodes * 5)) });
    }
  }

  async loadTextures(loadTex: (path: string) => Promise<THREE.Texture>) {
    // one array per map, a layer per species: every tree shares a material (and a draw, TreeBatch.ts).
    // leaf_normal: how each leaf hangs and folds, for the near trees only (Low has none)
    const maps: ['leaf' | 'bark', 'albedo' | 'normal'][] = [['leaf', 'albedo'], ['bark', 'albedo'], ['bark', 'normal']]; if (this.quality !== 'low') maps.push(['leaf', 'normal']);
    await Promise.all(maps.map(async ([part, map]) => {
      const layers = await Promise.all(SPECIES.map((sp) => loadTex(`vegetation/tex/${part}_${sp.key}_${map}`)));
      const t = assembleArray(layers); for (const l of layers) l.dispose();
      if (part === 'leaf') t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.name = `vegetation:${part}_${map}`; freeAfterUpload(t); this.tex.set(`${part}_${map}`, t);
    }));
  }

  /** Bake materials are used once, at load: dispose them (each is a compiled program the backend keeps). */
  releaseBakeMaterials() { for (const m of this.bakeMats.values()) for (const mat of Object.values(m)) mat.dispose(); this.bakeMats.clear(); }
  /** Drop skeletons once every needed mesh is built (JS heap: thousands of small node objects per variant). */
  releaseSkeletons() { for (const v of this.variants) v.nodes = null; }
  /** Dispose a built LOD (GPU buffers and the CPU copies), e.g. LOD0 on Low once the impostors are baked. */
  disposeLod(lod: LodName) {
    for (const [k, g] of this.geoms) if (k.endsWith(`:${lod}`)) { g.bark.dispose(); g.leaves.dispose(); this.geoms.delete(k); }
  }

  /** variant indices (into this.variants) for a species */
  variantsOf(kind: number): number[] { return this.variants.map((v, i) => (v.form === kind ? i : -1)).filter((i) => i >= 0); }
  /** a species' street trees or young park trees, and their form */
  smallOf(kind: number, young: boolean): { form: Species; variants: number[] } | null { const f = FORMS.findIndex((s) => (young ? YOUNG_FORMS : STREET_FORMS).includes(s) && s.kind === kind), vs = f < 0 ? [] : this.variantsOf(f); return vs.length ? { form: FORMS[f], variants: vs } : null; }

  geometry(variant: number, lod: LodName): TreeGeom {
    const key = `${variant}:${lod}`;
    let g = this.geoms.get(key);
    if (!g) {
      const v = this.variants[variant], sp = FORMS[v.form];
      if (!v.nodes) throw new Error(`vegetation: skeleton ${variant} already released`);
      const mesh = buildTree(sp, v.nodes, v.seed, lodFor(sp, abOpts(LOD_OPTS[lod], lod)));
      g = { bark: toGeometry(mesh.bark), leaves: toGeometry(mesh.leaves), mesh };
      this.geoms.set(key, g);
    }
    return g;
  }

  /** trees: 2 texels a tree, (yaw, height scale, width scale, species) and (phase, tint, girth, form); tree number = batch index */
  materials(trees: THREE.DataTexture, places?: THREE.DataTexture) { return (this.mats ??= this.makeMaterials(trees, places)); }

  /** One bark, one leaf and one far-leaf material for all species: numbers come from the SP_ tables, scans from the arrays. */
  private makeMaterials(trees: THREE.DataTexture, places?: THREE.DataTexture) {
    const U = vegUniforms;
    // per tree. Vertex stage: read by batch index, which three sets just before positionNode runs; the fragment stage gets them as
    // varying properties written there (a plain varying would be evaluated before the index is known)
    const id = int(batchIndirectIndex), t0 = textureLoad(trees, ivec2(id.mul(2), 0)), t1 = textureLoad(trees, ivec2(id.mul(2).add(1), 0));
    const vA = varyingProperty('vec4', 'vTreeA'), vB = varyingProperty('vec4', 'vTreeB');
    const iXf = vA.xyz, iVar = vB.xyz;
    const passOn = () => { vA.assign(t0); vB.assign(t1); };
    const sp = int(vA.w.add(0.5)), fm = int(vB.w.add(0.5)), form = SP_FORM.element(fm) as never as ReturnType<typeof vec4>, spLeaf = SP_LEAF.element(sp) as never as ReturnType<typeof vec4>, spBark = SP_BARK.element(sp) as never as ReturnType<typeof vec4>;
    const uH = form.x, uW = form.y, uBase = form.z;
    const layer = <T extends THREE.Texture>(t: T) => texture(t, uv()).depth(sp);
    const ph = iVar.x;
    const wa = attribute('windA', 'vec4'), wb = attribute('windB', 'vec4');
    // three applies the instance matrix before positionNode, so positionLocal is already in instanced space here: all
    // tree-space maths reads the raw attributes, and the resulting offset is turned and scaled by iXf (yaw, s, sw)
    const p = attribute('position', 'vec3'), nRaw = attribute('normal', 'vec3');
    const toInstance = (o: THREE.Node) => {
      const v = (o as ReturnType<typeof vec3>).mul(vec3(iXf.z, iXf.y, iXf.z));
      const c = cos(iXf.x), sn = sin(iXf.x);
      return vec3(v.x.mul(c).add(v.z.mul(sn)), v.y, v.x.negate().mul(sn).add(v.z.mul(c)));
    };
    const H = uH;
    // gusts travel across the park downwind (~7 m/s, fronts ~70 m apart) with a little of each tree's own phase; they were
    // random per tree, so the canopy shivered everywhere at once. positionLocal is already in world space here
    const front = positionLocal.x.mul(0.8).add(positionLocal.z.mul(0.6)).mul(WIND_OLD ? 0 : 0.09);
    const gust = sin(U.time.mul(WIND_OLD ? 0.31 : 0.63).sub(front).add(ph.mul(WIND_OLD ? 1 : 0.15))).mul(0.5).add(0.5).mul(sin(U.time.mul(0.13).add(ph.mul(0.7))).mul(0.3).add(0.7));
    // a big plane sways at about 0.24 Hz (a broadleaf's 0.26 Hz: Jackson et al. 2019, docs/refs/vegetation.md); a small tree is stiffer for its
    // size and quicker, up to 1.8 times at 7 m (from general knowledge)
    const quick = mix(float(1.8), float(1), smoothstep(7, 18, uH.mul(iXf.y))), time = WIND_OLD ? U.time : U.time.mul(quick);
    const windOffset = (leaf: boolean) => {
      const h = clamp(p.y.div(H), 0, 1);
      // whole-tree bend (quadratic in height), slow and gusty
      const bend = U.wind.mul(float(WIND_OLD ? 0.006 : 0.002).add(gust.mul(WIND_OLD ? 0.012 : 0.007))).mul(sin(time.mul(WIND_OLD ? 0.7 : 1.5).add(ph)).mul(0.4).add(1)).mul(h.mul(h)).mul(H);
      // primary limb sway around its pivot (grows with the square of the distance, capped)
      const dA = length(p.sub(wa.xyz));
      const limb = sin(time.mul(1.45).add(wa.w).add(ph)).mul(U.wind).mul(gust.add(0.4)).mul(0.0022).mul(dA.mul(dA).min(60));
      // twig sway around its own pivot
      const dB = length(p.sub(wb.xyz));
      const twig = sin(time.mul(2.9).add(wb.w.mul(1.7)).add(ph)).mul(U.wind).mul(gust.add(0.3)).mul(0.03).mul(dB.min(3));
      let off: THREE.Node = vec3(bend.add(limb.mul(0.8)).add(twig), limb.mul(0.25).add(twig.mul(0.4)), bend.mul(0.35).add(limb.mul(0.6)).sub(twig.mul(0.5)));
      if (leaf) {
        const flutter = sin(U.time.mul(WIND_OLD ? 9.5 : 17).add(wb.w.mul(5)).add(p.x.mul(2.3)).add(p.z.mul(1.7))).mul(U.wind).mul(gust.add(0.2)).mul(0.022);
        off = (off as ReturnType<typeof vec3>).add(nRaw.mul(flutter));
      }
      return off as ReturnType<typeof vec3>;
    };
    const tint = iVar.y;

    // ---- bark
    const bark = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 });
    const scan = layer(this.tex.get('bark_albedo')!).rgb;
    // London plane: the bark sheds in plates (planeBark); the others are their scan, the elm's toned from mauve grey to grey-brown
    const wetB = barkWet().toVar(); // rain blackens bark and gives it a dull shine
    bark.roughnessNode = float(0.88).sub(wetB.mul(0.16));
    bark.colorNode = Fn(() => {
      const c = scan.mul(mix(0.85, 1.1, tint)).mul(spBark.xyz).toVar();
      If(sp.equal(0), () => { c.assign(planeBark(scan, p, iXf.y, ph).mul(mix(0.88, 1.1, tint))); });
      // the foot: soil splashed up by rain and dogs, a little moss in it, so bark and ground do not meet in a clean ring
      const up = p.y.mul(iXf.y), foot = smoothstep(0.34, 0.02, up.add(mx_noise_float(positionWorld.mul(5)).mul(0.16)));
      c.assign(mix(c, mix(vec3(0.125, 0.1, 0.074), vec3(0.07, 0.082, 0.036), smoothstep(0.1, 0.5, mx_noise_float(positionWorld.mul(3.1)))), foot.mul(0.8)));
      return c.mul(mix(float(1), float(0.5), wetB)).mul(limbShade(p, uH, uW, uBase));
    })();
    bark.normalNode = normalMap(layer(this.tex.get('bark_normal')!), vec2(form.w, form.w));
    // per-tree girth: widen the trunk (and the limb bases with it) about the axis, fading out up into the crown
    const girth = mix(iVar.z, float(1), smoothstep(0, uBase, p.y)).sub(1);
    bark.positionNode = Fn(() => { passOn(); return positionLocal.add(toInstance(windOffset(false).add(vec3(p.x.mul(girth), 0, p.z.mul(girth))))); })();

    if (this.quality !== 'low') applyLampLight(bark as never); // a park lamp lights the trunks round it

    // ---- leaves
    // Lambert: diffuse only. GGX on bent-normal cards gives a white Fresnel sheen at grazing back-lit angles (all
    // the crown top lit like wax); the leaves' real sheen is small next to the translucency. Cheaper on phones too.
    const leaf = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const lA = this.tex.get('leaf_albedo')!, tx = layer(lA);
    // keep coverage in the mips: sharpen alpha by the mip level (alpha averages toward 0 as leaves shrink)
    const size = uniform((lA.image as { width?: number } | undefined)?.width ?? 1024);
    const dUV = max(length(dFdx(uv().mul(size))), length(dFdy(uv().mul(size))));
    const mip = log2(max(dUV, 1)).max(0);
    // cards seen edge-on smear (anisotropic mips, sliver triangles): fade them out by the true face normal
    const faceN = normalize(cross(dFdx(positionView), dFdy(positionView)));
    const edge = smoothstep(0.17, 0.4, abs(dot(faceN, normalize(positionView))));
    // mid-distance breakup (oversight: "cotton-ball" crowns at 20-60 m): a gentle boost only, so sky gaps survive the mips
    const alpha = tx.a.mul(float(1).add(mip.mul(0.14))).mul(edge);
    leaf.maskShadowNode = alpha.greaterThan(0.5);
    // from ~12 m the mips melt a sprig's leaves into one blob with one outline: a crown of half-metre paper leaves (oversight
    // 2026-12-24). Leaf-sized cells of the card are opened or closed and shaded apart again while they are a few pixels across
    const speck = leafSpeck(uv().mul(LEAVES * 2), ph);
    leaf.opacityNode = tx.a.mul(float(1).add(mip.mul(0.2))).add(speck.x.mul(1.35).mul(smoothstep(0.1, 0.45, tx.a))).mul(edge); // (only at a leaf's own rim: beside it the scan is black, and opened cells there were black specks)
    // crown-depth occlusion: leaves deep inside the crown (near the trunk axis, low in the crown) are darker
    const cx = float(0), cy = uH.mul(0.62);
    const rel = vec2(length(vec2(p.x.sub(cx), p.z)).div(uW), p.y.sub(cy).div(uH.mul(0.4)));
    const outer = smoothstep(0.15, 1.05, length(rel));
    const ao = mix(0.42, 1.0, outer).mul(mix(0.8, 1.0, smoothstep(-1.0, 0.6, rel.y)));
    const hue = treeHue(tint);
    const leafRgb = naturalBy(tx.rgb, spLeaf.xyz);
    const albedo = leafRgb.mul(speck.y).mul(hue).mul(U.leafTint).mul(ao).mul(soak(0.78));
    leaf.colorNode = albedo;
    // two-sided with bent normals: both faces use the crown-outward normal (no back-face flip, which would turn
    // half the cards inward and black); the leaf normal map is not used on cards (it needs a flip-aware basis)
    leaf.normalNode = normalViewGeometry;
    // translucency: light through the leaf when looking toward the sun, scaled by occlusion (outer leaves glow)
    const V = normalize(positionWorld.sub(cameraPosition));
    const L = normalize(U.sunDir);
    // light through the blade: lit by the angle between the leaf's own face and the sun when the sun is on its far side
    // (view independent, a leaf is a diffuse transmitter), plus the old forward lobe at half strength
    const Lv = cameraViewMatrix.mul(vec4(L, 0)).xyz, toEye = normalize(positionView).negate();
    const Fv = faceN.mul(sign(dot(faceN, toEye)));
    const thru = max(dot(Fv, Lv).negate(), 0);
    const lobe = pow(max(dot(V, L), 0), 3.0);
    const back = TRANS_OLD ? lobe.mul(0.55).add(0.06) : thru.mul(1.0).add(lobe.mul(0.26)).add(0.03); // a leaf lets through nearly as much green as it reflects
    // transmitted light is yellower than reflected: a leaf passes little blue (chlorophyll and carotenoids absorb it twice)
    // one leaf against the sun is about as bright as a leaf lit from the front, and yellower; deeper in, leaves behind leaves pass little (look critic, 2026-12-25)
    // a leaf passes about half as much red as green (0.78 on this albedo): more, and a low red sun turned June crowns yellow (2026-12-23)
    // one leaf stands in the sun, the next in its shade: leaf-sized cells of the card pass more or less of it (no two or three flat tones)
    const lq = uv().mul(LEAVES * 2).floor(), sunny = smoothstep(0.25, 0.75, sin(lq.x.mul(12.99).add(lq.y.mul(78.23)).add(ph.mul(7))).mul(43758.5).fract()).mul(0.6).add(0.7), mass = sin(positionWorld.x.mul(1.9).add(ph)).add(sin(positionWorld.y.mul(2.3).add(ph.mul(3)))).add(sin(positionWorld.z.mul(2.1).add(ph.mul(5)))).mul(0.24).add(1); // leaves stand in masses a meter or two across, one lit, the next in its shade
    const glow = albedo.mul(sunny).mul(mass.mul(mass)).mul(LEAF_OLD ? vec3(1) : mix(vec3(0.72, 1.0, 0.44), vec3(1.0, 1.08, 0.34), outer)).mul(U.sunColor).mul(back).mul(outer.mul(outer).mul(outer));
    // and sky light through the crown: leaf masses overhead whose bent normals face down went black
    leaf.emissiveNode = TRANS_OLD ? glow : glow.add(albedo.mul(vec3(1.05, 1.12, 0.6)).mul(U.skyColor).mul(whereBaked(SKY_THRU, SKY_THRU * 0.4))).add(leafShine(faceN).mul(outer));
    // cards of the sprays that stand as real leaves round the camera (NearLeaves.ts) fold up to a point: by the place of their twig, the same for every corner
    leaf.positionNode = Fn(() => {
      passOn(); const out = positionLocal.add(toInstance(windOffset(true))); if (!places) return out;
      const root = textureLoad(places, ivec2(id, 0)).xyz, twig = root.add(toInstance(wb.xyz)), near = step(length(twig.sub(nearLeaves.xyz)), nearLeaves.w).mul(step(0.5, abs(vA.w.sub(2))));
      return mix(out, twig, near);
    })();
    if (places) (leaf as any).castShadowPositionNode = Fn(() => { passOn(); return positionLocal.add(toInstance(windOffset(true))); })(); // eslint-disable-line @typescript-eslint/no-explicit-any -- shadows keep the cards
    const dbg = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('vegdbg') : null;
    if (dbg === 'albedo') { leaf.colorNode = vec3(0); leaf.emissiveNode = tx.rgb; }
    if (dbg === 'nonormal') leaf.normalNode = null;
    if (dbg === 'nobark') bark.colorNode = vec3(1, 0, 0);
    if (dbg === 'nomip') { leaf.opacityNode = tx.a; }
    if (dbg === 'alpha') { leaf.colorNode = vec3(0); leaf.emissiveNode = vec3(tx.a); leaf.opacityNode = float(1); }
    if (dbg === 'noemit') leaf.emissiveNode = null;
    void vec4;
    // LOD1 leaves no longer cast shadows (light-facing proxies do), so they lose the crown's self-shadowing and read
    // lighter than LOD0 at the switch: a darker twin stands in for it
    const leafFar = leaf.clone() as THREE.MeshLambertNodeMaterial;
    // per-channel tone match to LOD0, measured (tools/vegetation/deltae.py, lab plane, same framing): colour and the
    // translucency term both, since LOD1's larger cards show more lit, more saturated outer faces
    const LOD1_TONE = U.lod1Tone;
    // per-species LOD1 gain (measured: the pin oak's LOD1 reads darker than its LOD0, unlike the other species)
    const speciesGain = spLeaf.w, speciesSat = spBark.w;
    const tone = (c: ReturnType<typeof vec3>) => mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, LOD1_TONE.x.mul(speciesSat)).mul(LOD1_TONE.y).mul(speciesGain);
    leafFar.colorNode = tone(albedo as never);
    leafFar.emissiveNode = tone(leaf.emissiveNode as ReturnType<typeof vec3>);
    // near trees: every leaf of a card at its own angle, folded on its midrib and waxy, on top of the crown's bent normal. As one flat
    // sheet a card read as a plate (oversight, photographs 2026-12-24)
    const hang = this.tex.get('leaf_normal');
    if (hang && !has('vegflatleaf')) {
      const tn = normalMap(layer(hang), vec2(1, 1)) as never as ReturnType<typeof vec3>; // view space, about the bent normal
      const lean = dot(tn, normalize(normalViewGeometry)); // 1: as the crown faces; lower: turned away from it
      leaf.normalNode = tn;
      leaf.colorNode = albedo.mul(mass).mul(1.16); // turned leaves catch less: back to the level the far trees are matched to (measured)
      leaf.emissiveNode = (leaf.emissiveNode as ReturnType<typeof vec3>).mul(mix(float(0.55), float(1.15), lean.clamp(0, 1))).add(leafShine(tn, 0.45).mul(outer));
    }
    return { bark, leaf, leafFar };
  }

  /** Unlit bake materials for impostors: albedo (with crown occlusion, no wind, no instance hue) and tree-space normals. */
  private bakeMats = new Map<number, ReturnType<TreeKit['makeBakeMaterials']>>();
  bakeMaterials(kind: number) {
    let m = this.bakeMats.get(kind); if (!m) { m = this.makeBakeMaterials(kind); this.bakeMats.set(kind, m); }
    return m;
  }
  private makeBakeMaterials(kind: number) {
    const sp = SPECIES[kind], p = positionLocal;
    const layer = (k: string) => texture(this.tex.get(k)!, uv()).depth(int(uniform(kind))), tx = layer('leaf_albedo'), scan = layer('bark_albedo').rgb;
    const gain = uniform(new THREE.Vector3(...naturalGain(sp.key)));
    const uH = uniform(sp.H), uW = uniform(sp.crownWidth * sp.H); // shared programs, as in makeMaterials
    const rel = vec2(length(vec2(p.x, p.z)).div(uW), p.y.sub(uH.mul(0.62)).div(uH.mul(0.4)));
    const ao = mix(0.42, 1.0, smoothstep(0.15, 1.05, length(rel))).mul(mix(0.8, 1.0, smoothstep(-1.0, 0.6, rel.y)));
    const mk = (color: THREE.Node, leaf: boolean) => {
      const m = new THREE.MeshBasicNodeMaterial({ side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? 0.5 : 0 });
      m.colorNode = color as never; if (leaf) m.opacityNode = tx.a;
      return m;
    };
    const enc = normalLocal.mul(0.5).add(0.5);
    return {
      // pin oak: its impostor read darker than its LOD1 at the switch (dE 3.1); brighter in the bake for that species only
      leafAlbedo: mk(naturalBy(tx.rgb, gain).mul(ao).mul(uniform(sp.key === 'pinoak' ? qp('poimp', 1.12) : 1)), true), leafNormal: mk(enc, true),
      barkAlbedo: mk((sp.key === 'plane' ? planeBark(scan, attribute('position', 'vec3'), 1, 0) : scan.mul(uniform(sp.key === 'elm' ? new THREE.Vector3(...ELM_BARK) : new THREE.Vector3(1, 1, 1)))).mul(limbShade(attribute('position', 'vec3'), uH, uW, uniform(sp.crownBase * sp.H * 1.2))), false), barkNormal: mk(enc, false),
    };
  }

  /** GPU bytes of the geometry built so far (positions, normals, uvs, wind, index) */
  get geometryBytes() {
    let b = 0;
    for (const g of this.geoms.values()) for (const geo of [g.bark, g.leaves]) {
      for (const a of Object.values(geo.attributes)) b += (a as THREE.BufferAttribute).array.byteLength;
      b += geo.index?.array.byteLength ?? 0;
    }
    return b;
  }
  get textureBytes() {
    let b = 0;
    for (const t of this.tex.values()) {
      const img = t.image as { width?: number; height?: number } | undefined;
      const w = img?.width ?? 0, h = img?.height ?? 0;
      b += w * h * 1.33 * ((img as { depth?: number } | undefined)?.depth ?? 1); // ~1 byte/px for compressed RGBA/UASTC with mips
    }
    return b;
  }
}
