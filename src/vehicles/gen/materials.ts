import * as THREE from 'three/webgpu';
import { modelWorldMatrixInverse, min, dFdx, dFdy, faceDirection, fwidth, normalView, normalViewGeometry, uniform, mix, smoothstep, color, float, vec2, vec3, positionLocal as meshPosition, positionView, normalLocal as meshNormal, normalWorld, varyingProperty, buffer, positionViewDirection, materialEmissive, mx_worley_noise_float, clamp, fract, abs, sin, time, step, atan, length, max, bumpMap, select, interleavedGradientNoise, screenCoordinate, triplanarTexture, positionPrevious } from 'three/tsl';
import { noise, fractal } from './noiseTex';
import { SLOTS, type Slot } from './builder';
import { sign, texture, texture3D, uv, attribute, Fn, If, vec4, materialReference, pmremTexture, reflectVector, pow, property, cameraViewMatrix, positionWorld, transformNormalToView } from 'three/tsl';
import { neutralCavity, type CavityField } from './cavity';
import { DMG_P, DMG_N } from './morphs';
import { MAX_PARTS } from './join';
import { setVehicleEnvironmentNight, prepareVehicleEnvironment } from './reflectEnv';
import { frameUniform } from '../../render/frameUniform';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';

/* eslint-disable @typescript-eslint/no-explicit-any */
// TSL's generic node typings collapse to `never` for several mixed-type expressions in this
// three.js release, so node expressions here are typed loosely.
type N = any;
// ------------------------------------------------------------------ one mesh per car (oneMesh.ts)
const isJoined = (b: { geometry?: THREE.BufferGeometry }) => !!b.geometry?.getAttribute('vcar');
const bodyP: N = varyingProperty('vec3', 'vVehP'), bodyN: N = varyingProperty('vec3', 'vVehN');
/** Which look a pixel of a joined mesh wears (LOOK), the same over a whole triangle. */
const lookV: N = varyingProperty('float', 'vVehLook');
/**
 * Where a pixel sits on the car's body, and the way it faces, in the part's own space at rest: the wear, dirt and
 * grain follow the metal. On a joined mesh the parts move in the vertex shader (damagePosition), so the usual
 * positionLocal would slide the pattern as a door opens or a wheel turns; there the shader passes these on instead.
 */
const positionLocal: N = Fn((b: N) => (isJoined(b) ? bodyP : meshPosition))() as N;
const normalLocal: N = Fn((b: N) => (isJoined(b) ? bodyN : meshNormal))() as N;
/** Each part's matrix on the car (OneMesh.sync: userData.partM); a part off the car has a zero matrix. */
const REST = (() => { const a = new Float32Array(MAX_PARTS * 16); for (let i = 0; i < MAX_PARTS; i++) for (let k = 0; k < 4; k++) a[i * 16 + k * 5] = 1; return a; })();
export const partM: N = buffer(REST, 'mat4', MAX_PARTS);
partM.onObjectUpdate(({ object }: { object?: THREE.Object3D }) => (object?.userData.partM as Float32Array | undefined) ?? REST);
/** How far a tire gives under the car (m); `?vehload=0` keeps wheels round and their rubber one tone. */
const TIRE_SAG = 0.013;
const TIRE_LOAD = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehload') !== '0'; } catch { return true; } })();
/** The part wearing the replacement paint (userData.misPart), -1 for none. */
const misPart: N = uniform(-1).onObjectUpdate(({ object }) => (object?.userData.misPart as number | undefined) ?? -1);
/**
 * The looks of a joined mesh. A joined car draws with one material per kind of surface (paint, trim, chrome, glass,
 * lamp lenses), and each vertex says which look its triangle has, so a slot is a number here and not a draw.
 */
const LOOK = { paint: 0, paint2: 1, roof: 2, mismatch: 3, trim: 10, refl: 50, glass: 60 } as const;
// ------------------------------------------------------------------ per-car values (shared material sets)
/**
 * Every per-car value in a car's materials (paint, dirt, wear, damage, lamps...) is created through cu(). Outside a
 * shared build it is a plain uniform, as before. In a shared build (createMaterialSet with `share`) it is a uniform
 * updated per drawn object from that car's value store (userData.mv on the car root, found from any mesh under it),
 * so every car of a structure draws with ONE set of materials: three's node builds are keyed by node ids, and a
 * car with its own material instances built ~40-50 node graphs the first time it was drawn (perf: car-enter).
 */
interface Rec { vals: unknown[]; nodes: N[] | null; made: N[]; sig: string[] }
let rec: Rec | null = null;
const sigOf = (v: unknown) => (typeof v === 'number' ? 'f' : (v as { isColor?: boolean }).isColor ? 'c' : (v as { isVector4?: boolean }).isVector4 ? 'v4' : (v as { isVector3?: boolean }).isVector3 ? 'v3' : (v as { isVector2?: boolean }).isVector2 ? 'v2' : '?');
type Vals = unknown[];
/** The car's value store for a drawn object: its own, else its nearest ancestor's (cached on the object). */
function valsOf(o: THREE.Object3D | undefined): Vals | null {
  if (!o) return null;
  let v = o.userData.mv as Vals | undefined;
  if (v) return v;
  for (let p = o.parent; p; p = p.parent) if ((v = p.userData.mv as Vals | undefined)) { o.userData.mv = v; return v; }
  return null;
}
/**
 * three drops a node build when no render object uses it any more: the next car of a structure, spawned after the
 * last one went (a carjack replacing the traffic car, a respawn), built its panels' graphs again (~14 on Low).
 * Builds for shared car materials are kept for the session (bounded: structures x geometry layouts).
 */
const pinnedNodes = new WeakSet<object>();
export function pinVehicleBuilds(renderer: unknown) {
  const nm = (renderer as { _nodes?: { _createNodeBuilderState?: (nb: unknown) => { usedTimes: number } } } | undefined)?._nodes;
  if (!nm?._createNodeBuilderState || pinnedNodes.has(nm)) return;
  pinnedNodes.add(nm);
  const make = nm._createNodeBuilderState.bind(nm);
  const rr = (nm as { renderer?: { _currentSourceMaterial?: THREE.Material | null } }).renderer;
  nm._createNodeBuilderState = (nb: unknown) => {
    const st = make(nb);
    const m = (nb as { material?: THREE.Material & { isShadowPassMaterial?: boolean } }).material;
    // the shadow pass builds with the light's override material; the car's own one is the renderer's source material
    // (unpinned, a car's ~55 shadow builds went with the warm-up's cars: perf Medium car-enter, 'Shadow Map' setups)
    const src = m?.isShadowPassMaterial ? rr?._currentSourceMaterial : m;
    if (src?.userData.pinBuilds) st.usedTimes++;
    return st;
  };
  depthOnlyShadows(rr);
}
/**
 * Opaque car materials cast depth-only shadows. three's shadow pass reads `colorNode.a` from any material with a colour
 * node, so each car material's whole colour graph (paint wear, chrome, seats...) went into its own shadow program and
 * ran per shadow texel, for an alpha nothing reads (opaque, no alpha test). With this the shadow pass sees only the
 * car's position (damage morphs) and LOD dither mask: one shadow program for all of them.
 */
function depthOnlyShadows(renderer: unknown) {
  const r = renderer as { _getShadowNodes?: (m: THREE.Material) => unknown; _vehDepthShadows?: boolean } | undefined;
  if (!r?._getShadowNodes || r._vehDepthShadows) return;
  r._vehDepthShadows = true;
  const orig = r._getShadowNodes.bind(r);
  const proxies = new WeakMap<THREE.Material, object>();
  r._getShadowNodes = (m: THREE.Material) => {
    const x = m as THREE.Material & { castShadowNode?: unknown };
    if (!m.userData.vehShadow || m.transparent || m.alphaTest > 0 || x.castShadowNode) return orig(m);
    let px = proxies.get(m);
    if (!px) {
      const k = m as unknown as Record<string, unknown>;
      // the fields _getShadowNodes reads, minus map and colorNode (its cache is per object, keyed by this proxy)
      px = { get version() { return m.version; }, get maskNode() { return k.maskNode; }, get maskShadowNode() { return k.maskShadowNode; },
        get depthNode() { return k.depthNode; }, get positionNode() { return k.positionNode; }, get castShadowPositionNode() { return k.castShadowPositionNode; } };
      proxies.set(m, px);
    }
    return orig(px as THREE.Material);
  };
}
let unbound = false;
function cu(v0: unknown): N {
  const r = rec;
  if (!r) return uniform(v0 as never) as N;
  const i = r.vals.length;
  r.vals.push(v0); r.sig.push(sigOf(v0));
  let n: N | undefined = r.nodes?.[i];
  if (!n) {
    n = (uniform(v0 as never) as N).onObjectUpdate(({ object, renderer }: { object?: THREE.Object3D; renderer?: unknown }) => {
      pinVehicleBuilds(renderer); // (no-op once installed; the factory installs it before the first build when it has the renderer)
      const mv = valsOf(object);
      if (!mv && !unbound) { unbound = true; console.warn('[vehicles] a shared car material drew on an object outside any car (no userData.mv)', object?.name); }
      return mv ? mv[i] : v0;
    });
  }
  r.made.push(n);
  return n;
}
/** A recorded 3D-texture slot (the cavity field): each car's own texture, bound per drawn object (gen/objTex's way). */
function cuTex3D(fb: THREE.Data3DTexture): N {
  const r = rec;
  if (!r) return texture3D(fb) as N;
  const i = r.vals.length;
  r.vals.push(fb); r.sig.push('t3');
  let n: N | undefined = r.nodes?.[i];
  if (!n) n = (texture3D(fb) as N).onObjectUpdate(({ object }: { object?: THREE.Object3D | null }) => (valsOf(object ?? undefined)?.[i] as THREE.Texture | undefined) ?? fb);
  r.made.push(n);
  return n;
}
/** Run `f` outside the shared build (cached materials made once for every car: their uniforms are plain). */
function noRec<T>(f: () => T): T { const r = rec; rec = null; try { return f(); } finally { rec = r; } }
const fu = (v: number) => cu(v);
const v3u = () => cu(new THREE.Vector3());
/** A per-car value: the uniform node while the graphs are built; for the car's code, a handle on its own value. */
type FloatUniform = N;
type Vec4Uniform = N;

/** Per-vehicle uniforms the damage and weather systems drive. */
export interface MatUniforms {
  dirt: FloatUniform;
  wet: FloatUniform;
  burnt: FloatUniform;
  cracked: FloatUniform;
  /** Wear (seeded per car, see Variant.wear): sun fade / chalky clearcoat, and rust. */
  age: FloatUniform;
  rust: FloatUniform;
  /** Tinted glass (garage mod): 0 clear, 1 dark (cabin barely visible). */
  tint: FloatUniform;
  /** The last DENT_SLOTS dents (body local): centre + radius, and depth (m), for the paint chips along their creases. */
  dents: { p: Vec4Uniform[]; a: Vec4Uniform[] };
}
export const DENT_SLOTS = 8;

/**
 * Where rust starts on a body (local space): the wheel-arch lips (up to 3 axles, |x| mirrored)
 * and the rockers below the sill. Passed per car as uniforms, so all cars share one shader.
 */
export interface WearShape {
  arches: { z: number; y: number; r: number }[]; halfW: number; sillY: number;
  /** Cargo box (box trucks, step vans, vendor trucks): rain streaks, soot on the top edge, dirty corner posts. */
  box?: { y0: number; y1: number; hw: number; z0: number; z1: number };
  /** Door shut lines (z, local): road grime packs into the gaps below the belt. Up to 8. */
  seams?: number[]; belt?: number;
  /** Windscreen base (belt height, z) and half width: the wiper pivots, for the wiped arcs. */
  screen?: { y: number; z: number; hw: number };
  /** The cabin over the belt, for its mirror image in hood and deck: windshield foot and top (z), rear glass top and foot (z), belt and roof (y). */
  cabin?: { f0: number; f1: number; r1: number; r0: number; belt: number; roof: number };
  /** Tyre outer radius and rim radius: the moulded sidewall lettering band and kerb scuffs. */
  wheel?: { r: number; rim: number };
  /** 0..1: working enamel on flat steel (trucks, vans, buses): a soft sheen, never a mirror of the street. */
  fleet?: number;
}
export interface WearOptions { age: number; rust: number; shape?: WearShape; /** per-car: where the rust took hold */ seed?: number }
/** Cabin wear (hero interiors): the driver's H-point, belt and floor heights (car local), and how hard the car is used (a cab ~1). */
export interface CabinWear { driver: [number, number, number]; belt: number; floor: number; heavy: number; /** a cab's partition plane */ partZ?: number }

/** What a joined mesh draws with: slot i of the body, or i + SLOTS.length of a wheel, is look looks[i] of mats[bins[i]]. */
export interface JoinedSet { mats: THREE.Material[]; bins: number[]; looks: number[] }
/** The far version of a joined car as one material and one draw (`?vehfar=0`: one per kind of surface, as up close). */
const VEH_FAR = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehfar') !== '0'; } catch { return true; } })();

export interface MaterialSet {
  /** Indexed by SLOTS order (matches geometry group materialIndex). */
  array: THREE.Material[];
  /** Same, with the tyre material (tread / sidewall detail) in the rubber slot: for wheels. */
  wheelArray: THREE.Material[];
  bySlot: Record<Slot, THREE.Material>;
  u: MatUniforms;
  /** The materials of a joined mesh (oneMesh.ts). */
  joined: JoinedSet;
  /** The same for its far version (LOD1): one material for every surface, glass opaque. Null: use `joined`. */
  joinedFar: JoinedSet | null;
  /** Per-pane glass state uniforms (0/1). */
  panes: Record<'front' | 'rear' | 'left' | 'right', { cracked: FloatUniform; broken: FloatUniform; hit: ReturnType<typeof v3u> }>;
  setPaint(hex: number): void;
  /** Hand the paint its cavity field (gap grime and occlusion); null turns it off. */
  setCavity(f: CavityField | null, strength?: number): void;
  /** Another paint with the same wear/dirt/damage uniforms (a mismatched replacement panel). */
  extraPaint(hex: number): THREE.Material;
  dispose(): void;
  /** Lamp intensities (the materials' emission x this): Vehicle drives them every frame. */
  lamps: Record<'headlamp' | 'taillamp' | 'indicator' | 'reverse' | 'gauge' | 'needle' | 'dome' | 'meter', FloatUniform>;
  /** Headlamp base colour (dark when smashed). */
  headColor: { value: THREE.Color };
  /** A shared set draws each object with its car's values: call once with the car's root (no-op for own sets). */
  bind(root: THREE.Object3D): void;
}
type BuiltSet = MaterialSet & { paintBase: N; cav: { on: N; tex: N; min: N; size: N; off: N }; mismatch: THREE.Material | null };

const DIRT = new THREE.Color(0x4a3f33);
const CHAR = new THREE.Color(0x1a1714);

/** Dirt mask: low on the body + fractal noise, times a per-vehicle amount. Burnt overrides all. */
function grime(base: N, u: MatUniforms, lowCut = 0.95, scanned = false, keep: N = float(1)): { col: N; mask: N } {
  const n: N = (fractal(positionLocal.mul(2.6), 3) as N).mul(0.5).add(0.5);
  const low: N = smoothstep(float(lowCut), float(0.15), positionLocal.y);
  // scanned CC0 grime: rain-run streaks and blotches (dark = clean in the map)
  const streak: N = scanned ? smoothstep(float(0.18), float(0.55), tri('grime', 0.55)) : float(0.5);
  const mask: N = (clamp(low.mul(0.75).add(n.mul(0.35)).add(streak.mul(0.35)).sub(0.32), 0, 1) as N).mul(u.dirt as N).mul(keep);
  const dirty: N = mix(base, color(DIRT), mask);
  return { col: mix(dirty, color(CHAR), u.burnt as N), mask };
}

// ------------------------------------------------------------------ damage zones (gen/morphs DMG_P / DMG_N)
const ZERO4 = new THREE.Vector4();
/** Per-object zone weights (front, rear, left, right): mesh.userData.dmgW, set by Vehicle.refreshDamage. */
const dmgW: N = uniform(new THREE.Vector4()).onObjectUpdate(({ object }) => (object?.userData.dmgW as THREE.Vector4 | undefined) ?? ZERO4);
/**
 * Panel crumple: position + sum(zone delta x weight), normals likewise. One node for every car material: a geometry
 * without the zone attributes builds the plain position, so the same material serves panels and fixed parts.
 */
const damagePosition: N = (Fn((builder: { geometry?: THREE.BufferGeometry; needsPreviousData?(): boolean }) => {
  const zones = !!builder.geometry?.getAttribute(DMG_P[0]);
  if (isJoined(builder)) {
    let p: N = meshPosition, n: N = meshNormal;
    if (zones) DMG_P.forEach((a, i) => {
      const w: N = (dmgW as N)[(['x', 'y', 'z', 'w'] as const)[i]];
      p = p.add((attribute(a, 'vec3') as N).mul(w)); n = n.add((attribute(DMG_N[i], 'vec3') as N).mul(w));
    });
    p = p.toVar(); n = n.toVar();
    bodyP.assign(p); bodyN.assign(n);
    const c: N = attribute('vcar', 'vec2'); // part, look
    lookV.assign(select((c.x as N).sub(misPart).abs().lessThan(0.5).and((c.y as N).lessThan(0.5)), float(LOOK.mismatch), c.y));
    const m: N = partM.element((c.x as N).add(0.5).toInt()).toVar();
    (meshNormal as N).assign(m.mul(vec4(n, 0)).xyz);
    const at: N = m.mul(vec4(p, 1)).xyz.toVar();
    if (TIRE_LOAD) {
      // a wheel's matrix carries its radius and its rim's (oneMesh setWheel; 0 on every other part): the car's weight
      // flattens the tire where it stands and pushes its flanks out just above
      const R: N = (m.element(0) as N).w, rim: N = (m.element(1) as N).w;
      If(R.greaterThan(0.01), () => {
        const off: N = at.sub((m.element(3) as N).xyz).toVar(), rho: N = length(off.yz).max(0.001), k: N = clamp(rho.sub(rim).div(R.sub(rim).max(0.01)), 0, 1);
        const down: N = clamp(off.y.negate().div(rho), 0, 1).pow(5);
        at.addAssign((m.element(0) as N).xyz.normalize().mul(sign(p.x)).mul(sin(k.mul(Math.PI)).mul(down).mul(0.016)));
        at.y.assign((m.element(3) as N).y.add(max(off.y, R.negate().add(TIRE_SAG))).sub(TIRE_SAG));
      });
    }
    // motion vectors: the part where it sits on the car (unset, a wheel's came from the car's middle)
    if (builder.needsPreviousData?.()) (positionPrevious as N).assign(at);
    return at;
  }
  if (!zones) return meshPosition;
  const c = ['x', 'y', 'z', 'w'] as const;
  let dp: N = vec3(0, 0, 0), dn: N = vec3(0, 0, 0);
  DMG_P.forEach((n, i) => {
    const w: N = (dmgW as N)[c[i]];
    dp = dp.add((attribute(n, 'vec3') as N).mul(w));
    dn = dn.add((attribute(DMG_N[i], 'vec3') as N).mul(w));
  });
  (meshNormal as N).addAssign(dn);
  return (meshPosition as N).add(dp);
}) as N)();
/** Car materials draw the damage zones (see damagePosition). */
export function withDamage<T extends THREE.Material>(m: T): T {
  const x = m as unknown as { positionNode: N | null; isNodeMaterial?: boolean };
  if (x.isNodeMaterial && !x.positionNode) x.positionNode = damagePosition;
  m.userData.vehShadow = true; // depth-only shadow when opaque (depthOnlyShadows)
  return m;
}

// ------------------------------------------------------------------ dithered LOD crossfade
/**
 * Per-object LOD fade read in every vehicle material (see FadeLOD). Encoded in
 * mesh.userData.lodFade: v in [0,1] shows pixels whose dither < v (outgoing level),
 * v in [2,3] shows pixels whose dither >= v-2 (incoming level). Complementary, so no holes.
 * Default 1 = fully shown.
 */
const lodFade: N = uniform(1).onObjectUpdate(({ object, renderer }) => {
  depthOnlyShadows(renderer); // (no-op once installed; the factory installs it before the first build when it has the renderer)
  return (object?.userData.lodFade as number | undefined) ?? 1;
});
let crossfade = true;
/** Off on phones: an always-present discard costs early-z on tiled GPUs. Set before creating cars. */
export function setLodCrossfade(on: boolean) { crossfade = on; }
export function lodCrossfadeEnabled() { return crossfade; }
function lodMask(): N {
  const n: N = interleavedGradientNoise(screenCoordinate.xy);
  return select(lodFade.lessThan(1.5), n.lessThan(lodFade), n.greaterThanEqual(lodFade.sub(2)));
}
/** Add the LOD dither mask to a material (no-op when crossfade is off). */
export function withLodMask<T extends THREE.Material>(m: T): T {
  if (crossfade) (m as unknown as { maskNode: N }).maskNode = lodMask();
  return m;
}

// ------------------------------------------------------------------ CC0 texture set (ambientCG)
/**
 * Scanned CC0 maps from ambientCG (docs/licenses/ASSETS.md), greyscale 512² JPEGs in
 * public/vehicles/tex, sampled triplanar in body space (generated UVs aren't world-scaled).
 * Not used on low (phone) quality.
 */
type TexKey = 'rubberH' | 'rubberR' | 'leatherH' | 'leatherR' | 'metalR' | 'grime' | 'rust';
const TEX = new Map<TexKey, THREE.Texture>();
const TEX_FILE: Record<TexKey, string> = { rubberH: 'rubber_h.jpg', rubberR: 'rubber_r.jpg', leatherH: 'leather_h.jpg', leatherR: 'leather_r.jpg', metalR: 'metal_r.jpg', grime: 'grime.jpg', rust: 'rust.jpg' };
/** Texture tier: '512' (default) or '2k' (ultra quality: the 2048² versions in public/vehicles/tex2k). */
let texTier: '512' | '2k' = '512';
export function textureTier() { return texTier; }
/** One JPEG map, fetched on first use (rust alone used to fetch all seven). Rust is a chip mask: its 512 map holds 1 mm a texel, 51 KB against 364. */
function cc0(k: TexKey): THREE.Texture {
  let t = TEX.get(k); if (t) return t;
  const base = ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/') + (texTier === '2k' && k !== 'rust' ? 'vehicles/tex2k/' : 'vehicles/tex/');
  t = new THREE.TextureLoader().load(base + TEX_FILE[k]);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  TEX.set(k, t);
  return t;
}
/** Triplanar sample (red channel) of a CC0 map, `scale` tiles per metre. */
/**
 * Compressed tier (the engine's shared KTX2 pipeline, docs/TEXTURES.md): the six greyscale maps packed
 * two per texture (R = height or chrome wear, G = roughness or grime) and encoded as UASTC data maps in
 * public/vehicles/ktx2/<pack>.{512,1024,2048}.ktx2. The engine's loadTexture picks the tier per preset
 * (High and Ultra get 2K, about 5.3 MiB each on the GPU instead of 16 MiB uncompressed per map).
 * Call preloadCompressedTextures(renderer, quality) before the first car is made (the factory's `ready`
 * does it when given the renderer); without the engine's loader the JPEG maps above are used.
 */
type Pack = 'rubber' | 'leather' | 'surface';
const PACKED: Record<Exclude<TexKey, 'rust'>, [Pack, 'r' | 'g']> = { rubberH: ['rubber', 'r'], rubberR: ['rubber', 'g'], leatherH: ['leather', 'r'], leatherR: ['leather', 'g'], metalR: ['surface', 'r'], grime: ['surface', 'g'] };
let KTX: Record<Pack, THREE.Texture> | null = null;
export async function preloadCompressedTextures(renderer: THREE.Renderer, quality: Quality): Promise<boolean> {
  if (KTX || quality === 'low') return !!KTX;
  const mods = import.meta.glob('/src/render/Textures.ts') as Record<string, () => Promise<{ loadTexture(r: THREE.Renderer, base: string, o: { quality: Quality; kind?: 'data' }): Promise<THREE.Texture> }>>;
  const load = mods['/src/render/Textures.ts'];
  if (!load) return false;
  try {
    const { loadTexture } = await load();
    const [rubber, leather, surface] = await Promise.all((['rubber', 'leather', 'surface'] as Pack[]).map((n) => loadTexture(renderer, `vehicles/ktx2/${n}`, { quality, kind: 'data' })));
    KTX = { rubber, leather, surface };
    return true;
  } catch { return false; }
}
export const compressedTexturesInUse = () => !!KTX;
const tri = (k: TexKey, scale: number): N => {
  if (KTX && k !== 'rust') { const [pack, ch] = PACKED[k]; return (triplanarTexture(texture(KTX[pack]) as N, null, null, float(scale), positionLocal, normalLocal) as N)[ch]; }
  return (triplanarTexture(texture(cc0(k)) as N, null, null, float(scale), positionLocal, normalLocal) as N).r;
};

/** Fades high-frequency detail out with distance (it would only shimmer further away). */
/** Electroplated chromium, linear reflectance at normal incidence (Ultra uses it as the chrome base colour). */
const CHROME_F0 = new THREE.Color().setRGB(0.549, 0.556, 0.554, THREE.LinearSRGBColorSpace);
const near = (d0: number, d1: number): N => smoothstep(float(d1), float(d0), length(positionView));

/**
 * Metallic flake map for the 2k tier: 2048² of sparse flakes (about 7% coverage), each a few texels
 * with its own brightness, so the sparkle breaks up like real aluminium flake under a clearcoat.
 * Generated (ours, no licence); sampled triplanar in body space.
 */
let flakeTex: THREE.DataTexture | null = null;
function flakeTexture() {
  if (flakeTex) return flakeTex;
  const N = 2048, d = new Uint8Array(N * N); // one channel (R8): 4 MB rather than 16 MB as RGBA
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const count = Math.floor(N * N * 0.018);
  for (let k = 0; k < count; k++) {
    const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N), v = 80 + Math.floor(rnd() * 175), r = rnd() < 0.3 ? 2 : 1;
    for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r; dx++) { const i = ((y + dy) % N) * N + ((x + dx) % N); d[i] = Math.max(d[i], v); }
  }
  flakeTex = new THREE.DataTexture(d, N, N, THREE.RedFormat);
  // no mip averaging: sparse flakes would average to nothing; unfiltered sampling glitters like real flake
  flakeTex.wrapS = flakeTex.wrapT = THREE.RepeatWrapping; flakeTex.generateMipmaps = false; flakeTex.minFilter = THREE.NearestFilter; flakeTex.magFilter = THREE.NearestFilter;
  flakeTex.needsUpdate = true;
  return flakeTex;
}

/**
 * Moulded sidewall lettering: generic period tyre wording (size code, construction, load), no
 * brand. One strip wrapped twice around the tyre; sampled by angle and radius in wheel space.
 */
let letterTex: THREE.Texture | null | undefined;
function sidewallLetters(): THREE.Texture | null {
  if (letterTex !== undefined) return letterTex;
  if (typeof document === 'undefined') return (letterTex = null);
  const c = document.createElement('canvas'); c.width = 2048; c.height = 32;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
  const text = ['G78-15', 'BELTED', 'TUBELESS', '2 PLY POLYESTER CORD  2 PLY GLASS BELTS', 'MAX LOAD 1620 LBS AT 32 PSI'];
  for (let half = 0; half < 2; half++) {
    let x = half * 1024 + 40;
    for (const [i, t] of text.entries()) {
      g.font = `bold ${i === 0 ? 26 : 18}px sans-serif`;
      const w = g.measureText(t).width;
      g.fillText(t, x + w / 2, 16); x += w + 46;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
  return (letterTex = t);
}

/**
 * Instrument face: a near-black dial with white ticks over a 260° sweep and invented numerals
 * (0-120), used both as the colour map (light markings on a dark face) and as the emissive map
 * (only the markings glow when the panel lights are on). One face serves every dial.
 */
let dialTex: THREE.Texture | null | undefined;
function dialFace(): THREE.Texture | null {
  if (dialTex !== undefined) return dialTex;
  if (typeof document === 'undefined') return (dialTex = null);
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!, R = N / 2;
  g.fillStyle = '#121416'; g.fillRect(0, 0, N, N);
  g.translate(R, R);
  const a0 = (-220 * Math.PI) / 180, a1 = (40 * Math.PI) / 180; // canvas angles, clockwise from +x
  g.strokeStyle = '#e8eee6'; g.lineCap = 'butt';
  for (let k = 0; k <= 24; k++) {
    const a = a0 + ((a1 - a0) * k) / 24, major = k % 4 === 0;
    g.lineWidth = major ? 5 : 2.5;
    const r0 = R * (major ? 0.7 : 0.78), r1 = R * 0.9;
    g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
  }
  g.fillStyle = '#e8eee6'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 0; k <= 6; k++) { const a = a0 + ((a1 - a0) * k) / 6; g.fillText(String(k * 20), Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); }
  g.font = 'bold 15px sans-serif'; g.fillText('MPH', 0, R * 0.34);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return (dialTex = t);
}

/**
 * Fare meter window: number wheels (no cab had a digital meter in 1974), "FARE" and "EXTRAS" readouts and a
 * small RATE legend (an invented meter, no maker's name). Colour map and emissive map in one.
 */
let meterTex: THREE.Texture | null | undefined;
let whiteTex: THREE.DataTexture | undefined;
/** 1x1 white, sRGB like the dial and meter faces: the face map of a lamp with no markings. */
function whiteFace(): THREE.Texture {
  if (!whiteTex) { whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); whiteTex.colorSpace = THREE.SRGBColorSpace; whiteTex.needsUpdate = true; }
  return whiteTex;
}
function meterFace(): THREE.Texture | null {
  if (meterTex !== undefined) return meterTex;
  if (typeof document === 'undefined') return (meterTex = null);
  const W = 256, H = 96, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // a mechanical meter: cream enamel plate, white figures on black number wheels behind two windows, lit from inside
  g.fillStyle = '#0b0a0a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6b6252'; g.fillRect(4, 4, W - 8, H - 8);
  const wheels = (x: number, y: number, w: number, h: number, text: string) => {
    g.fillStyle = '#050505'; g.fillRect(x - 3, y - 3, w * text.length + 6, h + 6);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    [...text].forEach((ch, i) => {
      const lg = g.createLinearGradient(0, y, 0, y + h); // the wheel curves away top and bottom
      lg.addColorStop(0, '#060606'); lg.addColorStop(0.5, '#24211d'); lg.addColorStop(1, '#060606');
      g.fillStyle = lg; g.fillRect(x + i * w + 1, y, w - 2, h);
      g.fillStyle = '#f3e8c8'; g.font = `bold ${Math.round(h * 0.78)}px sans-serif`; g.fillText(ch, x + (i + 0.5) * w, y + h * 0.54);
    });
  };
  wheels(16, 26, 31, 46, '1.15'); wheels(170, 32, 22, 34, '.00');
  g.fillStyle = '#17130e'; g.font = 'bold 14px sans-serif'; g.textBaseline = 'alphabetic';
  g.fillText('FARE', 78, 19); g.fillText('EXTRAS', 203, 22); g.font = 'bold 11px sans-serif'; g.fillText('RATE 1', 203, 84);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return (meterTex = t);
}

/**
 * Tyre detail. Wheels are lathed around local X, centred on the hub. Crown: tread blocks and
 * circumferential grooves. Sidewall: fine moulding rings and dust; with per-car `ext` also the
 * raised lettering band, kerb scuffs on the shoulder, and road dust that follows the car's dirt.
 */
/** The tyre's look as outputs (colour, roughness, bump height): a branch of the uber trim materials. */
function tyreOut(ext?: { dirt: N; wheel: N; age?: N }): UberOut {
  const p: N = positionLocal;
  const side: N = abs(normalLocal.x);
  const crown: N = float(1).sub(smoothstep(float(0.35), float(0.75), side));
  const ang: N = atan(p.y, p.z);
  const groove: N = smoothstep(float(0.38), float(0.46), abs(fract(p.x.mul(1 / 0.03)).sub(0.5)));
  const sipe: N = smoothstep(float(0.4), float(0.48), abs(fract(ang.mul(56 / (2 * Math.PI)).add(abs(p.x).mul(9))).sub(0.5)));
  const treadH: N = float(1).sub(max(groove, sipe.mul(0.8)));
  const rad: N = length(p.yz);
  const rings: N = (sin(rad.mul(520)) as N).mul(0.5).add(0.5).mul(0.25);
  const dust: N = (noise(p.mul(30)) as N).mul(0.5).add(0.5);
  const rub: N = tri('rubberH', 9);
  let sideCol: N = mix(color(0x262422), color(0x36322d), dust.mul(0.7));
  let sideH: N = rings.mul(0.0015);
  let sideR: N = float(0.82);
  if (ext) {
    const W: N = ext.wheel; // (outer radius, rim radius)
    const sw: N = smoothstep(float(0.55), float(0.8), side); // sidewall faces only
    // lettering band in the black ring outside the whitewall: R-46 mm .. R-18 mm
    const l0: N = W.x.sub(0.046), l1: N = W.x.sub(0.018);
    const tv: N = clamp(rad.sub(l0).div(l1.sub(l0)), 0, 1);
    const inBand: N = (step(l0, rad) as N).mul(step(rad, l1));
    const uu: N = ang.div(2 * Math.PI).add(0.5);
    const tex = sidewallLetters();
    const letters: N = tex ? (texture(tex, vec2(select(p.x.greaterThan(0), uu, float(1).sub(uu)), tv)) as N).r.mul(inBand).mul(sw).mul(near(0.6, 7)) : float(0);
    // kerb scuffs: grey-brown rubs on the shoulder, patchy round the tyre
    const shoulder: N = smoothstep(W.x.sub(0.045), W.x.sub(0.022), rad).mul(smoothstep(W.x.add(0.002), W.x.sub(0.01), rad));
    const scuffN: N = (fractal(vec3(ang.mul(4), rad.mul(30), p.x.mul(3)), 3) as N).mul(0.5).add(0.5);
    const scuff: N = smoothstep(float(0.58), float(0.78), scuffN).mul(shoulder).mul(sw);
    // road dust: settles in the moulding rings and on the lower sidewall, by the car's dirt
    const dustM: N = clamp((ext.dirt as N).mul(float(0.5).add(dust.mul(0.6)).add(rings.mul(0.8))), 0, 0.85);
    sideCol = mix(mix(mix(sideCol, color(0x3f3a33), dustM.mul(0.55)), color(0x55504a), scuff.mul(0.8)), color(0x47443f), letters.mul(0.75));
    sideH = sideH.add(letters.mul(0.0016)).sub(scuff.mul(0.0004)); // raised letters: their edges catch a lamp
    sideR = mix(mix(float(0.72), float(0.95), max(dustM, scuff)), float(0.5), letters.mul(0.7)); // rubber keeps a soft sheen off the arch shadow
    if (ext.age) {
      // Ultra: an aged tyre blooms (the antiozonant wax works out as a brown-grey haze, patchy and
      // heaviest on the upper sidewall away from the road spray) and crazes in fine ozone cracks
      // that run round the tyre in the flex zone just above the rim
      const A: N = ext.age;
      const bloomN: N = (fractal(vec3(ang.mul(2.5), rad.mul(12), p.x.mul(4)), 2) as N).mul(0.5).add(0.5);
      const bloom: N = clamp(A.mul(1.2).sub(0.1), 0, 1).mul(smoothstep(float(0.35), float(0.75), bloomN)).mul(sw).mul(float(1).sub(letters));
      const flex: N = smoothstep(W.y.add(0.01), W.y.add(0.035), rad).mul(smoothstep(W.x.sub(0.03), W.x.sub(0.06), rad));
      const craze: N = (smoothstep(float(0.035), float(0.0), abs(noise(vec3(ang.mul(70), rad.mul(900), p.x)) as N)) as N)
        .mul(flex).mul(sw).mul(clamp(A.mul(1.5).sub(0.35), 0, 1)).mul(near(0.3, 2.5));
      sideCol = mix(mix(sideCol, color(0x5b4c3d), bloom.mul(0.45)), color(0x0a0a0a), craze.mul(0.8));
      sideR = mix(sideR, float(0.97), bloom.mul(0.6));
      sideH = sideH.sub(craze.mul(0.00025));
    }
  }
  // little light gets to the rubber where it meets the road, or up inside the arch (car space: the road is at y 0)
  const up: N = (modelWorldMatrixInverse as N).mul(vec4(positionWorld, 1)).y;
  const shut: N = ext && TIRE_LOAD ? mix(float(0.22), float(1), smoothstep(float(0.0), float(0.1), up)).mul(mix(float(1), float(0.4), smoothstep(ext.wheel.x.mul(1.35), ext.wheel.x.mul(1.95), up).mul(step(float(0.05), ext.wheel.x)))) : float(1);
  return {
    h: mix(sideH, treadH.mul(0.006), crown).add(rub.mul(0.0007)).mul(near(1, 9)),
    col: mix(sideCol, mix(color(0x0b0b0b), color(0x181818), treadH), crown).mul(shut),
    rough: mix(sideR, mix(float(0.97), float(0.86), treadH), crown).mul(mix(float(0.85), float(1.1), tri('rubberR', 9))),
    metal: float(0),
  };
}

// ------------------------------------------------------------------ uber materials (one program for many slots)
/** One slot's look: base colour, roughness, metalness, optional bump height (metres) and emission. */
type UberOut = { col: N; rough: N; metal: N; h?: N; emis?: N };
/**
 * Materials for several slots that all draw with ONE program: every material carries the same node graph, a chain of
 * branches on its own slot number (a material uniform, `vehSlot`), so the branch is uniform per draw (textures and the
 * bump's derivatives stay legal in WGSL, a draw runs only its slot's branch). Same node objects on every material, so
 * three also shares the node build. Each output gets its own branch chain and calls the slot factories afresh: no
 * temporary is shared between two branches (it would be declared in the first one's scope).
 * Factories run when the program builds: they may only read uniforms made beforehand (record mode slots them then).
 */
function uberMaterials(slots: (() => UberOut)[], opts: { emissive?: boolean; look?: N } = {}): THREE.MeshStandardNodeMaterial[] {
  // a joined mesh (opts.look) picks the look per triangle and needs one material. Its branches are not uniform per
  // draw, but they are over each triangle and so over every quad: the derivatives inside them hold (three turns
  // WGSL's uniformity diagnostic off).
  const slot: N = opts.look ?? materialReference('vehSlot', 'float');
  const chain = (pick: (o: UberOut) => N, init: () => N) => Fn(() => {
    const v = init().toVar();
    let c = If(slot.lessThan(1.5), () => { v.assign(pick(slots[0]())); });
    for (let k = 1; k < slots.length; k++) { const kk = k; c = c.ElseIf(slot.lessThan(kk + 1.5), () => { v.assign(pick(slots[kk]())); }); }
    return v;
  })() as N;
  const cr = chain((o) => vec4(o.col, o.rough), () => vec4(0, 0, 0, 1));
  const metal = chain((o) => o.metal, () => float(0));
  const h = chain((o) => o.h ?? float(0), () => float(0));
  const emis = opts.emissive ? chain((o) => o.emis ?? vec3(0, 0, 0), () => vec3(0, 0, 0)) : null;
  const nrm = bumpMap(h);
  return (opts.look ? slots.slice(0, 1) : slots).map((_, k) => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
    (m as unknown as { vehSlot: number }).vehSlot = k + 1; // never 0: three's cache key reduces numbers to on/off
    m.colorNode = cr.xyz; m.roughnessNode = cr.w; m.metalnessNode = metal; m.normalNode = nrm;
    if (emis) m.emissiveNode = emis;
    return m;
  });
}

// ------------------------------------------------------------------ vehicle reflection environment
/**
 * Every reflective car material (paint, glass, chrome, lamp lenses) reflects one static,
 * prefiltered street-canyon panorama (gen/reflectEnv.ts) rather than whatever scene.environment
 * is: cars always have a city and a sky to reflect, on every tier. Set once at startup
 * (setVehicleEnvironment); the time of day only scales it (setVehicleEnvironmentIntensity).
 */
let vehEnv: THREE.Texture | null = null;
let vehEnvK = 1;
const envMats = new Map<THREE.MeshStandardMaterial, number>();
export function setVehicleEnvironment(t: THREE.Texture | null) {
  if (t === vehEnv) return;
  vehEnv = t;
  for (const m of envMats.keys()) { m.envMap = t; m.needsUpdate = true; }
}
/**
 * A panel's normal bent by a height in meters computed in the shader. three's bumpMap moves the texture coordinate to
 * find its slope, so a height made from the position came out flat; this takes the slope across the pixel instead.
 */
function relief(h: N): N {
  const n: N = normalView, sx: N = dFdx(positionView), sy: N = dFdy(positionView);
  const r1: N = sy.cross(n), r2: N = n.cross(sx), det: N = sx.dot(r1).mul(faceDirection);
  const grad: N = det.sign().mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2)));
  return max(det.abs(), 1e-12).mul(n).sub(grad).normalize();
}
/** `?vehcrown=0`: paint mirrors as if its panels were dead flat, at one gain for sky and street. */
export const CROWN = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehcrown') !== '0'; } catch { return true; } })();
/**
 * The normal paint mirrors with. Sheet metal is never flat: a hood is crowned about 3 m across and a flank rolls in above
 * and below its widest line, so the street comes back small, sky over a horizon line over road. The panels here are flat
 * between their edges and spread a few windows over the whole hood. `p`: the place on the car (m, y up from the road);
 * `up`: how far the panel faces up (a material whose own normal this is must not ask for the world's: that asks for itself);
 * its directions are found from how it runs along the ground beside the world position, so nothing more is handed down.
 */
export function crownNormal(p: N, base: N = normalView, up: N = normalWorld.y, roll: N = float(1)): N {
  if (!CROWN) return base;
  const flat: N = smoothstep(float(0.7), float(0.92), up), side: N = smoothstep(float(0.6), float(0.3), abs(up));
  const lx: N = (dFdx(p) as N).xz, ly: N = (dFdy(p) as N).xz, wx: N = (dFdx(positionWorld) as N).xz, wy: N = (dFdy(positionWorld) as N).xz;
  const turn: N = vec2(lx.dot(wx).add(ly.dot(wy)), lx.x.mul(wx.y).sub(lx.y.mul(wx.x)).add(ly.x.mul(wy.y).sub(ly.y.mul(wy.x)))), t: N = turn.div(max(turn.length(), 1e-12));
  // the raised middle of a hood or deck: a fold either side of it, where the mirrored sky breaks off
  const fold: N = smoothstep(float(0.075), float(0), abs(abs(p.x).sub(0.44))).mul(p.x.sign()).mul(smoothstep(float(1.2), float(1.08), p.y)).mul(0.13);
  // along the car a hood and a deck are crowned about their own middle, some 1.65 m from the car's (about the car's, a hood tipped
  // forward by 12 degrees, and never showed the windshield standing behind it)
  const own: N = SHARP ? p.z.sub(p.z.sign().mul(1.65).mul(smoothstep(float(1.2), float(1.08), p.y))) : p.z;
  const c: N = vec2(p.x.div(3).add(fold), own.div(12)).mul(flat), dy: N = p.y.sub(0.66);
  const lift: N = dy.mul(float(1.6)).mul(smoothstep(float(0.75), float(0.5), abs(dy))).mul(side).mul(roll); // (`roll`: a van's or a truck's flat sheet hardly rolls)
  const w: N = vec3(c.x.mul(t.x).sub(c.y.mul(t.y)), lift, c.x.mul(t.y).add(c.y.mul(t.x)));
  return base.add((cameraViewMatrix as N).mul(vec4(w, 0)).xyz).normalize();
}
/** `?vehlensnight=0`: unlit headlamps as silver by night as by day. */
const NIGHT_LENS = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehlensnight') !== '0'; } catch { return true; } })();
/** `?vehtrim=0`: window strips mirror as sharply far off as from near. */
const FINE_TRIM = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehtrim') !== '0'; } catch { return true; } })();
/** `?vehkeep=0..1`: how much of its own color paint keeps under the mirror at a flat angle. */
const KEEP = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('vehkeep') ?? 1) : 1;
/** `?vehsharp=0`: the lacquer's mirror as soft and doubled as before. */
const SHARP = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehsharp') !== '0'; } catch { return true; } })();
const SELF_MIRROR = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehself') !== '0'; } catch { return true; } })();
/** Where the panel's mirrored look meets the car's own cabin: x its glass, y the whole of it, pillars and roof edge too: the ray against the sloped pane in car space. */
function cabinInHood(p: N, F: N, R: N): N {
  const r: N = (modelWorldMatrixInverse as N).mul(vec4(mirrored(crownNormal(p)), 0)).xyz;
  const pane = (z0: N, z1: N, dir: number): N => {
    const m: N = z1.sub(z0).div(max(F.w.sub(F.z), 0.05)), d: N = r.z.sub(m.mul(r.y)).mul(dir), t: N = z0.add(m.mul(p.y.sub(F.z))).sub(p.z).mul(dir).div(max(d, 1e-3));
    const h: N = p.y.add(r.y.mul(t)), x: N = abs(p.x.add(r.x.mul(t))), half: N = mix(float(0.78), float(0.6), clamp(h.sub(F.z).div(max(F.w.sub(F.z), 0.05)), 0, 1)), soft: N = t.mul(SHARP ? 0.012 : 0.03).add(SHARP ? 0.006 : 0.015);
    const inside = (out: number, top: number): N => smoothstep(half.add(out).add(soft), half.add(out).sub(soft), x).mul(smoothstep(F.w.add(top).add(soft), F.w.add(top).sub(soft), h));
    return (vec2(inside(0, -0.05), inside(0.09, 0.05)) as N).mul(step(1e-3, d).mul(step(0, t)));
  };
  return (max(pane(F.x, F.y, 1), pane(R.x, R.y, -1)) as N).mul(R.z).mul(smoothstep(float(0.6), float(0.85), normalLocal.y)).mul(step(p.y, F.z.add(0.12)));
}
/** The normal glass mirrors with: a windshield curves across the car, a side window leans out a little below its middle. */
export function paneNormal(p: N, nx: N = normalLocal.x): N {
  if (!CROWN) return normalView;
  const lx: N = (dFdx(p) as N).xz, ly: N = (dFdy(p) as N).xz, wx: N = (dFdx(positionWorld) as N).xz, wy: N = (dFdy(positionWorld) as N).xz;
  const turn: N = vec2(lx.dot(wx).add(ly.dot(wy)), lx.x.mul(wx.y).sub(lx.y.mul(wx.x)).add(ly.x.mul(wy.y).sub(ly.y.mul(wy.x)))), t: N = turn.div(max(turn.length(), 1e-12));
  const end: N = smoothstep(float(0.6), float(0.3), abs(nx)), cx: N = p.x.mul(end).mul(float(0.35)), cz: N = p.z.mul(float(1).sub(end)).mul(0.06);
  const w: N = vec3(cx.mul(t.x).sub(cz.mul(t.y)), p.y.sub(1.15).mul(float(0.5)), cx.mul(t.y).add(cz.mul(t.x)));
  return normalView.add((cameraViewMatrix as N).mul(vec4(w, 0)).xyz).normalize();
}
/** Chrome mirrors the open sky at its real range too: the panorama holds it near a wall's level, and bumpers came out brushed steel. */
const chromeSky = (f0: N, rough: N = float(0.05)): N | undefined => { if (!vehEnv) return undefined; const c: N = (pmremTexture(vehEnv, reflectVector, rough) as N).rgb; return c.mul(smoothstep(float(0.3), float(0.95), c.dot(vec3(0.2126, 0.7152, 0.0722)))).mul(float(2)).mul(f0).mul(lacquerK).mul(REFLECTED); };
/** Where a view-space normal `n` mirrors the eye to, in the world. */
const mirrored = (n: N): N => (n === normalView ? reflectVector : ((positionViewDirection as N).negate().reflect(n) as N).transformDirection(cameraViewMatrix));
/** The panorama holds the sky near a lit wall's level (it also fills the shade): a mirror sees it at its real range. */
const ranged = (t: N, n: N, top: N = float(4)): N => { const c: N = t.rgb; return CROWN && n !== normalView ? c.mul(smoothstep(float(0.3), float(0.95), c.dot(vec3(0.2126, 0.7152, 0.0722))).mul(top).add(1)) : c; };
/** The same for glass: a window shows the sky once, not five times over (at 19:40 rear windows stood white and shut). */
export const GLASS_RANGE = 0.15;
/** Glass over a 4% mirror: 6% face on. At 7.6% and the range above, side windows at 19:40 were a white film over the driver. */
export const GLASS_WEIGHT = 1.5;
const lacquerK = frameUniform(1), dayK = frameUniform(1);
/**
 * How much of the panorama the scene's lights let a pixel mirror: 1 in the open, less in a building's shade (the baked
 * street light dims three's own reflections there, render/gi/BakedLight). The sheens below are added as emitted light,
 * which no light dims: a yellow cab in open shade kept the mirror of a sunlit street and came out tan. `?vehshade=0`: as before.
 */
const REFLECTED: N = property('float', 'vehReflected');
const SHADE = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehshade') !== '0'; } catch { return true; } })();
/** `?vehcoat=0..1`: how much of a building's shade the lacquer's own mirror is spared by day. */
const OPEN_COAT = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('vehcoat') ?? 0.75) : 0.75;
/** Reads that dimming off the lighting model: whatever scales the reflections it is given also scales the 1 handed to it here. */
function readsReflected(m: THREE.Material) {
  const mm = m as unknown as { setupLightingModel(b: unknown): N; setupLighting(b: unknown): N; emissiveNode: N }, make = mm.setupLightingModel.bind(m), light = mm.setupLighting.bind(m);
  // three works out the emitted light before the lights: it is held back here and added when they are done
  let glow: N = null;
  mm.setupLighting = (b) => { const e = mm.emissiveNode; glow = e ?? null; if (e) mm.emissiveNode = vec3(0, 0, 0); try { return light(b); } finally { mm.emissiveNode = e; } };
  mm.setupLightingModel = (b) => {
    const model = make(b);
    if (!model?.start || !glow) return model;
    const out = glow, finish = model.finish.bind(model), start = model.start.bind(model), indirect = model.indirect.bind(model);
    let probing = false, got: N = null, slot: N = null;
    model.start = (builder: N) => {
      // the slot three hands a clearcoat's reflection to; without a clearcoat, one that keeps nothing
      const wrap = (c: N): N => { const add = c.addAssign?.bind(c); c.addAssign = (x: N) => { if (probing) { got = x; return x; } if (!add) return x;
        if (!(SHADE && OPEN_COAT > 0)) return add(x);
        // the lacquer's own mirror: the panorama already holds this street's walls and its strip of sky, so the shade the baked
        // light takes off (`x` comes with it) is mostly given back by day; along a hood paint mirrors over half of what is there
        const was = got; probing = true; c.addAssign(float(1)); probing = false; const k: N = got; got = was;
        return add(x.mul(mix(k, float(1), (dayK as N).mul(OPEN_COAT)).div(max(k, 0.02))));
      }; return c; };
      const coat = !!model.clearcoat;
      if (!coat) slot = model.clearcoatRadiance = wrap({});
      else { let v: N = null; Object.defineProperty(model, 'clearcoatRadiance', { configurable: true, get: () => v, set: (x: N) => { v = slot = x ? wrap(x) : x; } }); }
      start(builder);
    };
    model.indirect = (builder: N) => {
      if (SHADE && slot) { probing = true; slot.addAssign(float(1)); probing = false; }
      REFLECTED.assign(got ?? float(1));
      indirect(builder);
    };
    model.finish = (builder: N) => { finish(builder); builder.context.outgoingLight.addAssign(out); };
    return model;
  };
}
/** How bright the night street stands in paint, glass and chrome, 1 as it is. `?vehnightmirror=0`: as before (0.12). */
const NIGHT_MIRROR = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('vehnightmirror') ?? 1) : 1;
/** Day or night for looks painted into colors: 1 by day to ~0.12 with the street lights on, whatever the clouds do. */
export function vehicleSkyNode(): N { return dayK as N; }
/** Extra specular-only sky gain on the High/Ultra lacquer (A/B: `?vehlacq=0`). */
const LACQUER_GAIN = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('vehlacq') ?? 2.2) : 2.2;
/** With the crown: how much more than a 4% mirror the lacquer gives (the sky's own range is put back in `ranged`). */
export const COAT_GAIN = 1.4;
/** The same by night: shop windows and signs are many times a wall's light, and slid over the doors of every car on the street. `?vehnightcoat=1.4`: as by day. */
const NIGHT_COAT = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('vehnightcoat') ?? 3.5) : 3.5;
/** More of it on doors and fenders. */
const SIDE_GAIN = 3.2;
/**
 * The clearcoat's reflection without the clearcoat lighting model (Medium `?vehphys=fake`): the car panorama at the
 * lacquer's roughness, Schlick Fresnel (F0 0.04), times the lacquer weight; once per pixel, not per light. Point and
 * key-light highlights stay on the base specular lobe.
 */
function lacquerLobe(weight: N, rough: N, own?: N, n: N = normalView, top?: N): N | null {
  if (!vehEnv) return null;
  const nv: N = n.dot(positionViewDirection).clamp(0, 1);
  const F: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(nv), 5)));
  // `own`: the gain over a clearcoat that already gives F of the light. Together they never return more than arrives
  // (a flat van side seen along its length came out near white: 5 x 0.4 of the street)
  const share: N = own ? max(F.mul(weight).div(F.mul(weight).add(1)).sub(F), 0).mul(own) : F.mul(weight);
  return ranged(pmremTexture(vehEnv, mirrored(n), rough), n, top).mul(share).mul(lacquerK).mul(REFLECTED);
}
/** The street mirrored in a traffic car's paint and glass: one read of the panorama, `weight` over a 4% Fresnel mirror, never above 1. */
export function streetMirror(weight: N, rough: N, coat: N, n: N = normalView, top?: N): N | null {
  if (!vehEnv) { console.warn('[vehicles] a mirror was built before the panorama: these cars reflect nothing'); return null; }
  const nv: N = n.dot(positionViewDirection).clamp(0, 1);
  const k: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(nv), 5))).mul(weight);
  return ranged(pmremTexture(vehEnv, mirrored(n), rough), n, top).mul(k.div(k.add(1)).mul(coat)).mul(lacquerK).mul(REFLECTED);
}
/**
 * `k`: the hour, 1 by day to ~0.12 with the street lights on. `sky`: how bright the sky is against a clear one, about
 * 1/6 under full cloud. Without it cars mirrored a clear sky in the rain while the camera opened up for the dark
 * street: every body came out silver.
 */
export function setVehicleEnvironmentIntensity(k: number, sky = 1) {
  // the street lights' panorama once they are mostly on (engine: k = 1 - 0.88 lightsOn), with some hysteresis
  if (k < 0.5) setVehicleEnvironmentNight(true); else if (k > 0.62) setVehicleEnvironmentNight(false);
  if (k < 0.9 && k >= 0.5) prepareVehicleEnvironment(1); // dusk: the night floats (8 MB, freed on upload) at idle
  dayK.value = k; vehEnvK = k * sky;
  // by night the mirror shows the night panorama, whose shops, signs and lamps are already at their own brightness: `k` is
  // for the day's one, and dimmed by it a lit shop front stood in a windshield at an eighth of itself (black glass)
  const n = Math.max(0, Math.min(1, (0.5 - k) / 0.38)); lacquerK.value = vehEnvK + (Math.max(NIGHT_MIRROR, vehEnvK) - vehEnvK) * n;
  (cabinCloud as unknown as { value: number }).value = sky;
  for (const [m, base] of envMats) m.envMapIntensity = base * vehEnvK;
}
/** Register a material for the car reflection panorama (the instanced traffic and parked proxies use it too). */
export function reflective<T extends THREE.Material>(m: T, intensity = 1): T {
  const sm = m as unknown as THREE.MeshStandardMaterial;
  envMats.set(sm, intensity);
  sm.envMap = vehEnv; sm.envMapIntensity = intensity * vehEnvK;
  readsReflected(m);
  const d = m.dispose.bind(m);
  m.dispose = () => { envMats.delete(sm); d(); };
  return m;
}

let shared: Partial<Record<Slot, THREE.Material>> & { _q?: Quality; tyre?: THREE.Material } = {};
/** The shared trims' looks, by material (joined meshes draw them all with one). */
const sharedLooks = new Map<THREE.Material, () => UberOut>();
function sharedMats(q: Quality) {
  if (shared._q === q) return shared;
  const std = (o: THREE.MeshStandardNodeMaterialParameters) => new THREE.MeshStandardNodeMaterial(o);
  shared = {
    _q: q,
    chrome: std({ color: 0xd6d4cf, metalness: 1, roughness: 0.16 }),
    trim: std({ color: 0x1c1d1e, metalness: 0.2, roughness: 0.55 }),
    rubber: std({ color: 0x141414, metalness: 0, roughness: 0.92 }),
    under: std({ color: 0x0d0c0b, metalness: 0, roughness: 1 }),
    white: std({ color: 0xe6e3da, metalness: 0, roughness: 0.6 }),
    grille: std({ color: 0x090909, metalness: 0.3, roughness: 0.6 }),
    interior: std({ color: 0x171310, metalness: 0, roughness: 0.95 }),
    reverse: std({ color: 0xd8d6d0, metalness: 0, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0 }),
    tyre: std({ color: 0x161616, metalness: 0, roughness: 0.9 }),
    satin: std({ color: 0xa9a7a2, metalness: 1, roughness: 0.42 }),
  };
  if (q !== 'low') {
    const p: N = positionLocal;
    // chrome: fine pitting and polish swirl in the roughness, a whisper of bump up close
    const pit: N = (noise(p.mul(260)) as N).mul(0.5).add(0.5);
    const chrome = shared.chrome as THREE.MeshStandardNodeMaterial;
    chrome.roughnessNode = float(0.11).add(pit.mul(0.05).mul(near(1, 6))).add(tri('metalR', 1.5).sub(0.4).mul(0.12));
    chrome.normalNode = bumpMap(smoothstep(float(0.78), float(0.9), pit).mul(0.00025).mul(near(0.8, 4)));
    if (q === 'ultra') chrome.color.copy(CHROME_F0);
    // the opaque non-reflective trims: one program (uberMaterials)
    const flat = (hex: number, rough: number, metal: number) => (): UberOut => ({ col: color(hex), rough: float(rough), metal: float(metal) });
    const grille = (): UberOut => {
      // grille: egg-crate bars (raised, catching light at the edges)
      const q0: N = positionLocal;
      const gx: N = abs(fract(q0.x.mul(1 / 0.034)).sub(0.5)), gy: N = abs(fract(q0.y.mul(1 / 0.028)).sub(0.5));
      const bars: N = max(smoothstep(float(0.36), float(0.44), gx), smoothstep(float(0.36), float(0.44), gy));
      return { col: mix(color(0x050505), color(0x2e2d2b), bars), rough: mix(float(0.75), float(0.35), bars), metal: float(0.3), h: bars.mul(0.004).mul(near(1, 10)) };
    };
    const wood = (): UberOut => {
      // woodgrain: long streaks along the body with knots, framed lighter edges come from geometry
      const g: N = (noise(positionLocal.mul(vec3(18, 30, 0.6))) as N).mul(0.5).add(0.5);
      const streak: N = (sin(positionLocal.y.mul(140).add(g.mul(6))) as N).mul(0.5).add(0.5);
      return { col: mix(color(0x5a341a), color(0x8a5a32), streak.mul(0.6).add(g.mul(0.4))), rough: float(0.5), metal: float(0) };
    };
    const looks = [
      flat(0x1c1d1e, 0.55, 0.2), flat(0x141414, 0.92, 0), flat(0x0d0c0b, 1, 0), flat(0xe6e3da, 0.6, 0), grille,
      flat(0x171310, 0.95, 0), flat(0xa9a7a2, 0.42, 1), () => tyreOut(), wood];
    const made = uberMaterials(looks), [trim, rubber, under, white, grilleM, interior, satin, tyre, woodM] = made;
    sharedLooks.clear(); made.forEach((m, i) => sharedLooks.set(m, looks[i]));
    Object.assign(shared, { trim, rubber, under, white, grille: grilleM, interior, satin, tyre, wood: woodM });
  }
  for (const k of Object.keys(shared)) if (k !== '_q') { const m = withDamage(withLodMask(shared[k as Slot] as THREE.Material)); m.userData.shared = true; }
  reflective(shared.chrome!);
  if (q !== 'low') return shared; // wood is one of the uber trims
  // Woodgrain: long streaks along the body with knots, framed lighter edges come from geometry.
  const wood = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0 });
  const g: N = (noise(positionLocal.mul(vec3(18, 30, 0.6))) as N).mul(0.5).add(0.5);
  const streak: N = (sin(positionLocal.y.mul(140).add(g.mul(6))) as N).mul(0.5).add(0.5);
  wood.colorNode = mix(color(0x5a341a), color(0x8a5a32), streak.mul(0.6).add(g.mul(0.4)));
  shared.wood = withDamage(withLodMask(wood));
  return shared;
}

const VINYL_CACHE = new Map<number, THREE.Material>();
function vinylMat(hex: number, scanned: boolean) {
  // shared sets: the colour is a per-car value (a set per vinyl colour split structures: 38 keys on the roster, not 10)
  if (rec) return vinylBuild(cu(new THREE.Color(hex)), scanned);
  const key = hex * 2 + (scanned ? 1 : 0);
  let m = VINYL_CACHE.get(key);
  if (!m) {
    VINYL_CACHE.set(key, (m = vinylBuild(uniform(new THREE.Color(hex)), scanned)));
    m.userData.shared = true; // one per colour, across cars
  }
  return m;
}
/** The vinyl roof's look (joined meshes). */
const vinylOut = (col: N, scanned: boolean) => (): UberOut => ({
  col: col.add((noise(positionLocal.mul(140)) as N).mul(0.012)), metal: float(0),
  rough: scanned ? mix(float(0.62), float(0.86), tri('leatherR', 6)) : float(0.78),
  h: scanned ? tri('leatherH', 6).mul(0.0007).mul(near(0.8, 6)) : undefined,
});
function vinylBuild(col: N, scanned: boolean) {
  {
    const v = new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0 });
    // fine grain texture in the colour
    const g: N = noise(positionLocal.mul(140));
    v.colorNode = col.add(g.mul(0.012));
    // pebbled vinyl grain
    if (scanned) {
      v.normalNode = bumpMap(tri('leatherH', 6).mul(0.0007).mul(near(0.8, 6)));
      v.roughnessNode = mix(float(0.62), float(0.86), tri('leatherR', 6));
    }
    v.userData.look = vinylOut(col, scanned);
    return withLodMask(v);
  }
}

/**
 * Cabin fill: real cabins are lit by sky through the glass, which a forward renderer without probes
 * leaves nearly black. A local fill (emissive = albedo x fill) brightens interior surfaces by day,
 * stronger toward window height (light falls off down into the footwells), fading at night.
 * Replace with the engine's probes when they land (setCabinDaylight(0) disables it).
 */
const cabinDay = frameUniform(1);
// the fill is set for a clear noon: under cloud the eye opens up to eight times further, and the seats glowed (setVehicleEnvironmentIntensity)
const cabinCloud = frameUniform(1);
/** The cabin daylight level (1 by day … 0.15 at night) as a node, for cabins lit their own way (the coach's interior). */
export function cabinDaylightNode() { return cabinDay; }
export function setCabinDaylight(day: number) { (cabinDay as unknown as { value: number }).value = day; }
/**
 * The cabin fill's per-car colour (a uniform, so every trim colour shares a program). Dark trims (a cab's black vinyl)
 * still get some fill: the colour leans toward a warm grey, so a black cabin reads as dark surfaces in a lit space.
 */
function cabinFillU(albedo: number): N {
  const c = new THREE.Color(albedo), lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return cu(c.clone().lerp(new THREE.Color(0x77716a), Math.min(0.8, Math.max(0, 0.45 - lum) * 1.8)));
}
/**
 * How much of the windows a cabin surface sees: the footwells and undersides (dash, visors) fall away dark, which the
 * scene's ambient light can't know. `k`: 0 off (no cabin).
 */
function cabinOcc(floorY: N, k: N): N {
  const h: N = smoothstep(floorY.sub(0.05), floorY.add(0.62), positionLocal.y as N);
  const down: N = smoothstep(float(0.2), float(-0.8), normalLocal.y as N);
  return mix(float(1), mix(float(0.3), float(1), h).mul(float(1).sub(down.mul(0.55))), smoothstep(float(0), float(0.4), k));
}
/** The cabin fill's emission from its colour uniform. */
function cabinFillE(fill: N, strength: number): N {
  const y: N = positionLocal.y;
  const window: N = float(0.35).add(smoothstep(float(0.25), float(1.15), y).mul(0.65)); // brighter near the glass
  return fill.mul(cabinDay as N).mul(cabinCloud as N).mul(window).mul(strength);
}

let NEUTRAL_CAV: THREE.Data3DTexture | undefined;
/** Dev view: paint shows the cavity mask (red = recess, blue = open panel). */
const cavDebug = frameUniform(0);
export function setCavityDebug(on: boolean) { (cavDebug as unknown as { value: number }).value = on ? 1 : 0; }
/**
 * A/B flag `?vehphys=0`: Medium cars on Low's standard material model (no MeshPhysical clearcoat), for PERF's link
 * and frame A/B (New Game freeze: Medium car materials linked at 10-13 s each on SwiftShader against ~1 s on Low).
 * Off by default; whether Medium keeps physical is oversight's call on the A/B board.
 */
const VEHPHYS = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehphys'); } catch { return null; } })();
const MEDIUM_STANDARD = VEHPHYS === '0';
/** `?vehphys=std`: Medium keeps every physical-tier feature (wear, grime, edges, cabin) but paints with MeshStandard
 * (no clearcoat lobe): isolates what the clearcoat itself costs to link, against what the features cost. */
const MEDIUM_STD_CLASS = VEHPHYS === 'std' || VEHPHYS === 'fake';
/** `?vehphys=fake`: std plus a faked lacquer layer (lacquerLobe). */
const MEDIUM_FAKE = VEHPHYS === 'fake';
/** A paint's own values (makePaint leaves them on userData). */
interface PaintVals { base: N; metK: N; metal: N; rough0: N; coat: N }
/** In steps, about a millisecond each (createMaterialSetSteps); `buildSet` in one go. */
function* buildSetSteps(q: Quality, o: { paint: number; paint2?: number; roof: 'paint' | 'paint2' | number; metallic: boolean; vinyl: number; dirt: number; seat?: number; interior?: number; seeThroughGlass?: boolean; wear?: WearOptions; cabin?: CabinWear }): Generator<void, BuiltSet> {
  if (q === 'low') crossfade = false; // phones: no always-on discard
  // light trims (cream, white vinyl) clip in sun: cap the albedo near 0.75 so the grain and seams hold
  if (o.seat !== undefined) {
    const c = new THREE.Color(o.seat), sr = c.clone().convertLinearToSRGB(), mx = Math.max(sr.r, sr.g, sr.b);
    if (mx > 0.75) o = { ...o, seat: sr.multiplyScalar(0.75 / mx).convertSRGBToLinear().getHex() };
  }
  if (q === 'ultra' && !TEX.size) texTier = '2k'; // first ultra material set picks the 2048² CC0 maps
  const s = noRec(() => sharedMats(q));
  const u: MatUniforms = { dirt: cu(o.dirt), wet: cu(0), burnt: cu(0), cracked: cu(0), age: cu(o.wear?.age ?? 0), rust: cu(o.wear?.rust ?? 0), tint: cu(0),
    dents: { p: Array.from({ length: DENT_SLOTS }, () => cu(new THREE.Vector4(0, -99, 0, 0.001))), a: [cu(new THREE.Vector4()), cu(new THREE.Vector4())] } };
  // arch lips (z, y, r, on) and rocker line, per car
  const sh = o.wear?.shape;
  const archU = [0, 1, 2].map((i) => { const a = sh?.arches[i]; return cu(new THREE.Vector4(a?.z ?? 0, a?.y ?? 0, a?.r ?? 0, a ? 1 : 0)); });
  const sideU = cu(new THREE.Vector2(sh?.halfW ?? 1, sh?.sillY ?? 0.3));
  const boxA = cu(new THREE.Vector4(sh?.box?.y0 ?? 0, sh?.box?.y1 ?? 0, sh?.box?.hw ?? 0, sh?.box ? 1 : 0));
  const boxB = cu(new THREE.Vector2(sh?.box?.z0 ?? 0, sh?.box?.z1 ?? 0));
  const wearOn = !!o.wear && (o.wear.age > 0 || o.wear.rust > 0);
  // door shut lines (8 slots, unused far away), belt, windscreen base, tyre radii
  const sz = (i: number) => sh?.seams?.[i] ?? 99;
  const seamU = [cu(new THREE.Vector4(sz(0), sz(1), sz(2), sz(3))), cu(new THREE.Vector4(sz(4), sz(5), sz(6), sz(7)))];
  const beltU = cu(sh?.belt ?? 0.9);
  const screenU = cu(new THREE.Vector4(sh?.screen?.y ?? 0, sh?.screen?.z ?? 0, sh?.screen?.hw ?? 0.6, sh?.screen ? 1 : 0));
  const cb = sh?.cabin, cabF = cu(new THREE.Vector4(cb?.f0 ?? 0, cb?.f1 ?? 0, cb?.belt ?? 0, cb?.roof ?? 0)), cabR = cu(new THREE.Vector4(cb?.r0 ?? 0, cb?.r1 ?? 0, cb ? 1 : 0, cb && cb.roof > 1.75 ? 0.2 : 1));
  const fleetU: N = cu(sh?.fleet ?? 0);
  const partZ: N = cu(o.cabin?.partZ ?? -99); // the partition's plane (car local z)
  const wheelU = cu(new THREE.Vector2(sh?.wheel?.r ?? 0.36, sh?.wheel?.rim ?? 0.22));
  const physical = q !== 'low' && !(q === 'medium' && MEDIUM_STANDARD), ultra = q === 'ultra';
  const owned: THREE.Material[] = [];
  // cavity field (gaps, recesses): a neutral placeholder until the car's field is built
  const cavTex = cuTex3D(NEUTRAL_CAV ??= neutralCavity()); // shared sets: each car's own field, per drawn object
  const cavMin = v3u(), cavSize = cu(new THREE.Vector3(1, 1, 1)), cavOn = cu(0), cavOff = cu(0.075);

  /** `all`: the joined mesh's paint, which wears whichever of these paints the triangle's look asks for. */
  const makePaint = (hex: number, metallic: boolean, all?: PaintVals[]) => {
    // the other paints are never metallic: past the base colour, only the first look has values of its own
    const first: N = all ? step(lookV, float(0.5)) : null;
    const p = physical && !(q === 'medium' && MEDIUM_STD_CLASS)
      ? new THREE.MeshPhysicalNodeMaterial({ metalness: metallic ? 0.55 : 0.0, roughness: metallic ? 0.34 : 0.42, clearcoat: metallic ? 0.9 : 0.75, clearcoatRoughness: 0.12 })
      : new THREE.MeshStandardNodeMaterial({ metalness: metallic ? 0.45 : 0.0, roughness: 0.3 }); // Low: no clearcoat layer, so a glossier base carries the reflection
    const base: N = !all ? cu(new THREE.Color(hex)) : select(lookV.lessThan(0.5), all[0].base, select(lookV.lessThan(1.5), all[1].base, select(lookV.lessThan(2.5), all[2].base, all[3].base)));
    // metallic is a per-car value, not a graph switch: metallic and solid paints share one program
    const metK: N = all ? all[0].metK.mul(first) : cu(metallic ? 1 : 0);
    const metalU: N = all ? null : cu(metallic ? (p instanceof THREE.MeshPhysicalNodeMaterial || (q === 'medium' && MEDIUM_FAKE) ? 0.55 : 0.45) : 0);
    p.metalnessNode = all ? all[0].metal.mul(first) : metalU;
    let wearCol: N = base, rustM: N = float(0), rustEdge: N = float(0), chipPit: N = float(0), chipF: N | null = null, ageN: N = float(0), aboveBox: N = float(0), dullN: N = float(0);
    if (wearOn) {
      const pl0: N = positionLocal;
      // sun fade: up-facing panels (roof, hood, deck) go pale and chalky; blotchy, never uniform
      const up: N = smoothstep(float(0.2), float(0.85), normalLocal.y);
      const blot: N = (fractal(pl0.mul(1.7), 3) as N).mul(0.5).add(0.5);
      // panels weather differently: roof and hood (sun-facing) most, doors and sides much less, and
      // a low-frequency term so neighbouring panels don't match
      const panelN: N = (noise(pl0.mul(vec3(0.9, 0.6, 0.55)).add(7.3)) as N).mul(0.5).add(0.5);
      ageN = (u.age as N).mul(float(0.12).add(up.mul(0.88))).mul(float(0.45).add(blot.mul(0.45)).add(panelN.mul(0.45)));
      // the shine goes with the years, on every side: a 1970s car wears one layer of enamel, polished by hand or not at
      // all. In broad patches (where it was rubbed, where it was not), worst on the tops. 0 = as delivered.
      dullN = (u.age as N).mul(float(0.35).add(blot.mul(0.75)).add(panelN.mul(0.3))).mul(float(0.75).add(up.mul(0.45)));
      const luma: N = (base as N).dot(vec3(0.3, 0.55, 0.15));
      const chalk: N = mix(base, vec3(luma, luma, luma).add(float(0.03)), 0.45); // paler, still its own color (a dark paint stays dark: 0.14 of white turned every brown car pink)
      wearCol = mix(base, chalk, clamp(ageN, 0, 0.85).mul(float(1).sub(fleetU.mul(0.6)))); // (cabs were resprayed often: their yellow stays full)
      // rust: bubbling along the arch lips (a band just outside each opening) and the rockers
      const sideV: N = sideU;
      // on the sides only (fender and rocker faces, not the hood or deck tops)
      const side: N = (smoothstep(sideV.x.mul(0.55), sideV.x.mul(0.85), abs(pl0.x)) as N).mul(smoothstep(float(0.35), float(0.75), abs(normalLocal.x)));
      // per car: which side and which arches went first (one side parks in the gutter slush)
      const sd = ((o.wear?.seed ?? 0) * 0.6180339) % 1;
      // per-car values are uniforms (never constants in the graph): every car of a material structure shares one program
      const seedV: N = cu(sd * 37.1);
      const sideBias: N = float(1).add((cu(sd < 0.5 ? 0.3 : -0.3) as N).mul(step(float(0), pl0.x).mul(2).sub(1)));
      let arch: N = float(0);
      archU.forEach((a, ai) => {
        const A: N = a; // (z, y, r, on)
        const dy: N = pl0.y.sub(A.y), dz: N = pl0.z.sub(A.x);
        const d: N = length(vec2(dy, dz)).sub(A.z); // metres outside the arch radius
        // not a ring: the lip goes at the bottom-rear first (spray), in uneven bites round the arc
        const ang: N = atan(dy, dz);
        const bite: N = (fractal(vec3(ang.mul(2.2), seedV.add(ai * 5.3), pl0.x.sign().mul(3)), 2) as N).mul(0.5).add(0.5);
        const rear: N = float(0.65).add(smoothstep(float(-0.1), float(0.3), dz).mul(0.35)).add(smoothstep(A.y.add(0.1), A.y.sub(0.15), pl0.y).mul(0.4));
        // a narrow lip (up to ~12 cm out), worst on the lower half of the arc where the spray sits; the top of the
        // arch stays mostly paint (rust up the fender read as sprayed blotches)
        const width: N = float(0.03).add(bite.mul(0.09));
        const low: N = (smoothstep(A.y.add(A.z.mul(0.7)), A.y.sub(A.z.mul(0.1)), pl0.y) as N).mul(0.75).add(0.25);
        const lip: N = (smoothstep(width, float(0.015), d) as N).mul(smoothstep(float(-0.02), float(0.03), d)).mul(A.w).mul(rear).mul(low).mul(smoothstep(float(0.3), float(0.65), bite).mul(0.6).add(0.6));
        arch = max(arch, lip);
      });
      const rockerBand: N = smoothstep(sideV.y.add(0.14), sideV.y.sub(0.02), pl0.y);
      // lower doors and quarters rot from the drain line up: a patchy band along the length
      const lowDoor: N = (smoothstep(sideV.y.add(0.34), sideV.y.add(0.06), pl0.y) as N).mul(smoothstep(float(0.5), float(0.75), (noise(vec3(pl0.z.mul(1.3), seedV, pl0.x.sign())) as N).mul(0.5).add(0.5)));
      const rocker: N = max(rockerBand, lowDoor.mul(1.1));
      const n1: N = (fractal(pl0.mul(7.5), 3) as N).mul(0.5).add(0.5);
      // light rust stays a few freckles at the lips; heavy rust eats the lips, rockers and door bottoms
      const rr: N = (u.rust as N).mul(u.rust as N).mul(0.55).add((u.rust as N).mul(0.45));
      const raw: N = max(arch, rocker.mul(0.75)).mul(side).mul(rr).mul(1.5).mul(sideBias);
      // where rust is due (soft), the CC0 chip field (PaintedMetal008 relief as a signed distance: 0.5 on a
      // chip's edge, higher inside) decides it: crisp chip edges that grow with the rust, solid at the core
      const rs: N = smoothstep(float(0.24), float(0.66), raw.add(n1.sub(0.5).mul(0.7)));
      const chipV: N = tri('rust', 1.7);
      const chipT: N = mix(float(0.78), float(0.12), rs);
      chipF = chipV;
      chipPit = chipV; // the scan's pitting inside the chips (relief only)
      rustM = max(smoothstep(chipT.sub(0.025), chipT.add(0.025), chipV), smoothstep(float(0.88), float(1), rs)).mul(smoothstep(float(0.02), float(0.12), rs));
      const rustCol: N = mix(color(0x4a2210), color(0x8a4a1e), (noise(pl0.mul(31)) as N).mul(0.5).add(0.5));
      // a paler halo of stain around the rust (bleed under the paint), then the rust itself
      const halo: N = smoothstep(float(0.3), float(0.48), raw.add(n1.sub(0.5).mul(0.9))).mul(0.25);
      wearCol = mix(mix(wearCol, color(0x7a5a3a), halo), rustCol, rustM);
      // the paint just outside the rust is lifted in blisters (rust creeping under it)
      rustEdge = (smoothstep(chipT.sub(0.14), chipT.sub(0.03), chipV) as N).mul(smoothstep(float(0.02), float(0.15), rs)).mul(float(1).sub(rustM));
      // vertical rain streaks on upright panels (dirt washed down from the edges above): strong on
      // cargo boxes, faint on cars
      const vert: N = smoothstep(float(0.75), float(0.35), abs(normalLocal.y));
      const streakN: N = (fractal(pl0.mul(vec3(9, 0.7, 9)), 2) as N).mul(0.5).add(0.5); // a few broad runs, not a comb
      const BA: N = boxA, BB: N = boxB;
      const inBox: N = (step(BA.x, pl0.y) as N).mul(step(pl0.y, BA.y.add(0.02))).mul(step(BB.x.sub(0.02), pl0.z)).mul(step(pl0.z, BB.y.add(0.02))).mul(BA.w);
      const fromTop: N = clamp(BA.y.sub(pl0.y).div(max(BA.y.sub(BA.x), float(0.1))), 0, 1); // 0 at the top edge, 1 at the floor
      // a vehicle with a box keeps its streaks in the box: above it (a coach's cream window band) the panels stay clean
      aboveBox = (step(BA.y.add(0.02), pl0.y) as N).mul(BA.w);
      const streakAmt: N = mix(float(0.18), float(0.5).mul(float(1).sub(fromTop.mul(0.55))), inBox).mul(vert).mul(float(1).sub(aboveBox));
      const streaks: N = smoothstep(float(0.6), float(0.86), streakN).mul(streakAmt).mul(clamp((u.dirt as N).mul(1.3).add(0.15), 0, 1));
      // soot and diesel film along the top edge of the box, and dirty corner posts (hands, rain run-off)
      const soot: N = smoothstep(float(0.35), float(0.0), BA.y.sub(pl0.y)).mul(inBox).mul(float(0.55).add(n1.mul(0.45)));
      const cornerX: N = smoothstep(BA.z.mul(0.85), BA.z.mul(0.99), abs(pl0.x));
      const cornerZ: N = max(smoothstep(BB.x.add(0.18), BB.x, pl0.z), smoothstep(BB.y.sub(0.18), BB.y, pl0.z));
      const posts: N = cornerX.mul(cornerZ).mul(inBox).mul(float(0.5).add(n1.mul(0.5)));
      const grimeAll: N = clamp(streaks.add(soot.mul(0.8)).add(posts.mul(0.75)), 0, 0.9).mul(float(0.6).add((u.dirt as N).mul(0.6)));
      wearCol = mix(wearCol, color(0x3e352b), grimeAll);
      // city soot on the tops (roof, hood, a coach's roof above the clean window band): settled in blotches
      // and thicker toward the panel edges where rain leaves it, by the vehicle's dirt
      const topN: N = (fractal(pl0.mul(vec3(4.2, 3, 2.6)).add(3.1), 3) as N).mul(0.5).add(0.5);
      const roofSoot: N = smoothstep(float(0.6), float(0.92), normalLocal.y).mul(smoothstep(float(1.15), float(1.4), pl0.y)).mul(smoothstep(float(0.2), float(0.8), topN)).mul(clamp((u.dirt as N).mul(0.42).add((u.age as N).mul(0.14)), 0, 0.45));
      wearCol = mix(wearCol, color(0x4c463c), roofSoot);
    }
    const g0 = grime(wearCol, u, 0.95, physical, float(1).sub(aboveBox.mul(0.75)));
    // road spray: a radial fan of dried mud thrown onto the arch lips (heaviest behind each wheel),
    // splash along the rockers, and grime packed into the door shut lines below the belt
    let spray: N = float(0);
    if (sh && physical) {
      const pl1: N = positionLocal, sideV: N = sideU;
      const sideF: N = smoothstep(float(0.3), float(0.7), abs(normalLocal.x));
      let arch: N = float(0);
      for (const a of archU) {
        const A: N = a; // (z, y, r, on)
        const dy: N = pl1.y.sub(A.y), dz: N = pl1.z.sub(A.x);
        const d: N = length(vec2(dy, dz)).sub(A.z);
        const fan: N = (noise(vec3(atan(dy, dz).mul(9), d.mul(5), A.x.mul(3))) as N).mul(0.5).add(0.5);
        const band: N = (smoothstep(float(0.42), float(0.0), d) as N).mul(smoothstep(float(-0.03), float(0.005), d));
        const behind: N = float(0.4).add(smoothstep(float(-0.15), float(0.35), dz).mul(0.6)); // the car faces -z
        const low: N = smoothstep(A.y.add(A.z).add(0.3), A.y.sub(0.05), pl1.y);
        arch = max(arch, band.mul(behind).mul(low).mul(smoothstep(float(0.25), float(0.85), fan).mul(1.1)).mul(A.w));
      }
      const nR: N = (fractal(pl1.mul(vec3(3, 9, 1.2)), 2) as N).mul(0.5).add(0.5);
      const rocker: N = smoothstep(sideV.y.add(0.42), sideV.y.sub(0.04), pl1.y).mul(float(0.45).add(nR.mul(0.8)));
      let seam: N = float(0);
      for (const su of seamU) for (const c of ['x', 'y', 'z', 'w'] as const) seam = max(seam, smoothstep(float(0.024), float(0.004), abs(pl1.z.sub((su as N)[c]))));
      const belt: N = beltU;
      seam = seam.mul(step(pl1.y, belt.sub(0.01))).mul(float(0.35).add(smoothstep(belt, sideV.y, pl1.y).mul(0.65)));
      spray = (clamp(arch.mul(0.95).add(rocker.mul(0.9)).add(seam.mul(0.75)), 0, 1) as N).mul(sideF).mul(clamp((u.dirt as N).mul(1.6).add(0.06), 0, 1)).mul(float(1).sub(u.burnt as N));
    }
    const sprayCol: N = mix(color(0x453b30), color(0x6e6353), (noise(positionLocal.mul(40)) as N).mul(0.5).add(0.5));
    // use wear (physical tiers): edges rubbed through to primer and then metal on worn cars
    // (screen-space curvature: creases, panel edges, the fender peak, the roof edge), fine
    // scratches on the sides, and fingernail scuffs round the door handles
    let rub: N = float(0), scratch: N = float(0);
    if (physical) {
      const pe: N = positionLocal;
      const curv: N = length(fwidth(normalView)).div(max(length(fwidth(positionView)), float(1e-5))); // 1/m
      const wearAmt: N = clamp((u.age as N).mul(1.3).add(0.08), 0, 1);
      const nE: N = (fractal(pe.mul(14), 3) as N).mul(0.5).add(0.5);
      const edge: N = smoothstep(float(9), float(30), curv);
      if (chipF) {
        // the same chip scan as the rust, by how due an edge is: hard-edged flakes, and a row of them down the shut
        // lines where door meets door
        let shut: N = float(9);
        for (const su of seamU) for (const c of ['x', 'y', 'z', 'w'] as const) shut = min(shut, abs(pe.z.sub((su as N)[c])));
        const lipK: N = smoothstep(float(0.022), float(0.006), shut).mul(step(pe.y, beltU as N)).mul(smoothstep(float(0.4), float(0.8), abs(normalLocal.x))).mul(0.75);
        const due: N = max(edge, lipK).mul(smoothstep(float(0.7), float(0.35), nE.sub(wearAmt.mul(0.35)))).mul(wearAmt);
        const t: N = mix(float(0.95), float(0.38), due);
        rub = smoothstep(t.sub(0.03), t.add(0.03), chipF).mul(smoothstep(float(0.03), float(0.15), due)).mul(near(1.5, 12));
      } else rub = edge.mul(smoothstep(float(0.62), float(0.3), nE.sub(wearAmt.mul(0.35)))).mul(wearAmt).mul(near(1.5, 12));
      // scratches: thin wandering lines along the body (iso-lines of stretched noise), in patches
      const sl: N = abs(noise(vec3(pe.z.mul(2.5), pe.y.mul(38), pe.x.mul(2.5))) as N);
      const patch: N = smoothstep(float(0.55), float(0.8), (noise(pe.mul(1.6).add(3.7)) as N).mul(0.5).add(0.5));
      const sideS: N = smoothstep(float(0.4), float(0.8), abs(normalLocal.x));
      scratch = (smoothstep(float(0.012), float(0.0), sl) as N).mul(patch).mul(sideS).mul(clamp(wearAmt.mul(1.4), 0.15, 1)).mul(near(0.8, 5));
      { // a car without seams has them at z = 99 (no handles): the same program either way
        // handles: 16 cm ahead of each seam but the first, just under the belt
        let hd: N = float(9);
        const zs: N[] = [];
        for (const su of seamU) for (const c of ['x', 'y', 'z', 'w'] as const) zs.push((su as N)[c]);
        for (let i = 1; i < zs.length; i++) hd = min(hd, length(vec2(pe.z.sub(zs[i].sub(0.16)), pe.y.sub((beltU as N).sub(0.07)))));
        const nail: N = abs(noise(vec3(pe.z.mul(90), pe.y.mul(14), pe.x)) as N);
        scratch = max(scratch, (smoothstep(float(0.1), float(0.03), hd) as N).mul(smoothstep(float(0.06), float(0.0), nail)).mul(sideS).mul(near(0.8, 5)));
      }
    }
    // dent chips (round 3 follow-up): paint flakes off where a dent folds the panel: a ring at the
    // dent's rim (the crease, where the slope is steepest) and its crumple ridges (high curvature
    // inside it), in speckled flakes sized by how deep the dent went; primer at the flake edge,
    // bare steel in the middle of the bigger ones
    // old dings of a car whose panels are not bent (parked cars share them): a negative depth, drawn as relief only
    let dentH: N = float(0);
    if (physical) {
      const pc: N = positionLocal;
      const curvD: N = length(fwidth(normalView)).div(max(length(fwidth(positionView)), float(1e-5)));
      let dm: N = float(0);
      u.dents.p.forEach((dp, i) => {
        const D: N = dp as unknown as N, A: N = (u.dents.a[i >> 2] as unknown as N)[(['x', 'y', 'z', 'w'] as const)[i & 3]];
        const f: N = float(1).sub(length(pc.sub(D.xyz)).div(D.w));
        const f0: N = clamp(f, 0, 1);
        dentH = dentH.add(min(A, float(0)).mul(f0).mul(f0).mul(float(3).sub(f0.mul(2))));
        // a narrow band at the rim (the fold line) and the sharpest crumple ridges only; flat areas stay clean
        const rim: N = smoothstep(float(0.06), float(0.16), f).mul(smoothstep(float(0.34), float(0.2), f));
        const inside: N = smoothstep(float(0.0), float(0.2), f).mul(smoothstep(float(35), float(80), curvD));
        dm = max(dm, max(rim, inside).mul(smoothstep(float(0.006), float(0.05), A)));
      });
      // few, larger flakes (5-20 mm): Worley cells ~7 cm across, a flake where the cell centre is
      // close, and only in about half the cells (a coarse noise gate) so they don't tile
      const flakeN: N = (mx_worley_noise_float(pc.mul(14)) as N);
      const gate: N = smoothstep(float(-0.05), float(0.2), noise(pc.mul(5).add(3.1)) as N);
      const chipD: N = dm.mul(gate).mul(smoothstep(float(0.24), float(0.12), flakeN.add((noise(pc.mul(40)) as N).mul(0.05))));
      rub = max(rub, chipD.mul(near(1.5, 14)));
    }
    const primer: N = mix(color(0x8a8378), color(0x6e6a66), smoothstep(float(0.5), float(0.9), rub)); // grey primer, then dull steel
    const lifted: N = mix(g0.col, vec3(0.78, 0.77, 0.74), 0.55); // a scratch through the clear: pale, matte
    // cavities: grime packed into gaps and recesses (cowl, shut lines, grille, bumper joins),
    // heavier on dirty and old cars, and a soft occlusion there on every car
    let cav: N = float(0), cavG: N = float(0);
    if (physical) {
      // sampled out along the normal: only what is in front of the panel counts (a recess, a
      // neighbouring part), never the structure behind it
      const uvw: N = (positionLocal as N).add((normalLocal as N).mul(cavOff)).sub(cavMin).div(cavSize);
      const before: N = (cavTex as N).sample(uvw).r, front: N = smoothstep(float(0.04), float(0.32), before);
      // joints: a tight symmetric read at the surface, high only within a few cm of where two
      // surfaces meet (deck/backlight, cowl/windscreen, drip rails, moulding steps)
      const uvj: N = (positionLocal as N).add((normalLocal as N).mul(0.004)).sub(cavMin).div(cavSize);
      const joint: N = smoothstep(float(0.56), float(0.8), (cavTex as N).sample(uvj).g)
        .mul(smoothstep(float(0.01), float(0.06), before)); // (nothing outside: it's a brace under the skin, a dirty band across a clean hood)
      cav = (max(front, joint) as N).mul(cavOn);
      const nC: N = (fractal(positionLocal.mul(11), 2) as N).mul(0.5).add(0.5);
      const amt: N = clamp((u.dirt as N).mul(0.9).add((u.age as N).mul(0.7)).add(0.12), 0, 1);
      cavG = (smoothstep(float(0.12), float(0.7), cav.mul(float(0.8).add(nC.mul(0.35)))) as N).mul(amt).mul(float(1).sub(u.burnt as N));
      if (chipF) {
        // packed dirt ends in crumbs, not a soft brown cloud: a thin film, and solid grime where the scan says so
        const t: N = mix(float(0.92), float(0.2), cavG);
        cavG = cavG.mul(0.38).add(smoothstep(t.sub(0.12), t.add(0.12), chipF).mul(smoothstep(float(0.4), float(0.75), cavG)).mul(0.14)); // (a faint trace stays film: crumbs of it peppered a clean hood)
      }
    }
    const cavCol: N = mix(color(0x2c251d), color(0x4a3f32), (noise(positionLocal.mul(23)) as N).mul(0.5).add(0.5));
    const col1: N = mix(mix(mix(mix(g0.col, cavCol, cavG.mul(0.85)), primer, rub), lifted, scratch.mul(0.7)), sprayCol, spray.mul(0.85));
    // the last hand's width over the sill sees the road and the car's own shadow, not the sky
    const tuck: N = !physical ? float(0) : (smoothstep((sideU as N).y.add(0.2), (sideU as N).y.sub(0.02), positionLocal.y) as N).mul(smoothstep(float(0.3), float(0.7), abs(normalLocal.x))).mul(0.38);
    const g = { col: (col1 as N).mul(float(1).sub(cav.mul(0.3))).mul(float(1).sub(tuck)), mask: max(max(max(g0.mask, cavG.mul(0.9)), spray), max(rub, scratch.mul(0.6))) };
    const wet: N = u.wet;
    const pl: N = positionLocal;
    const flatR = physical ? 0.42 : 0.3;
    const rough0: N = all ? mix(float(flatR), all[0].rough0, first) : cu(physical ? (metallic ? 0.34 : 0.42) : 0.3);
    const coat: N = !physical ? null : all ? mix(float(0.9), all[0].coat, first) : cu(metallic ? 0.95 : 0.9);
    // metallic flake: sparse bright specks that lower the roughness (faded with distance)
    const flake: N = metK.mul(texTier === '2k' && physical
        ? ((triplanarTexture(texture(flakeTexture()) as N, null, null, float(1.2), positionLocal, normalLocal) as N).r as N).mul(2.2).mul(near(1.0, 7))
        : (smoothstep(float(0.55), float(0.8), noise(pl.mul(700))) as N).mul(near(0.6, 5)));
    // wet: water darkens the paint and the dirt, the clearcoat sharpens, beads stand on the panels
    const upF: N = smoothstep(float(-0.2), float(0.8), normalWorld.y);
    const cells: N = mx_worley_noise_float(pl.mul(85));
    const bead: N = (smoothstep(float(0.32), float(0.0), cells) as N).mul(wet).mul(float(0.35).add(upF.mul(0.65))).mul(clamp(float(1).sub(g.mask.mul(1.5)), 0, 1));
    p.colorNode = mix((mix(g.col, (g.col as N).mul(0.72), wet.mul(0.8)) as N).add(flake.mul(0.06)), mix(vec3(0.2, 0.5, 0.9), vec3(1, 0.15, 0.05), cav), cavDebug);
    p.roughnessNode = mix(mix(rough0.sub(flake.mul(0.2)).add(ageN.mul(0.3)), rough0.mul(0.45), wet), float(0.95), clamp(g.mask.mul(float(1).sub(wet.mul(0.5))).add(u.burnt).add(rustM), 0, 1));
    if (physical) {
      const pm = p as THREE.MeshPhysicalNodeMaterial;
      // a thin film of dust still lets the street through; only thick dirt kills the mirror
      const film: N = smoothstep(float(0.35), float(0.95), g.mask);
      pm.clearcoatRoughnessNode = mix(SHARP ? float(0.02).add(dullN.mul(float(0.05))).add(film.mul(0.3)).add(fleetU.mul(0.01)) : float(0.035).add(dullN.mul(float(0.2))).add(film.mul(0.3)).add(fleetU.mul(0.045)), float(0.02).add(fleetU.mul(0.02)), wet); // new: a mirror; a hard-run cab still shows the street, a little soft (at 0.2-0.35 its hood mirrored nothing: blind test, 6 of 100)
      // old lacquer is gone in patches (chalky), rust has none
      // the clearcoat carries the sharp sky and city reflection; old lacquer is gone in patches
      // (chalky), rust has none, and road dirt and spray kill it locally
      pm.clearcoatNode = coat.mul(float(1).sub(clamp(dullN.mul(0.45), 0, 0.5))).mul(float(1).sub(rustM)).mul(float(1).sub(film.mul(0.85))).mul(float(1).sub(fleetU.mul(0.15)));
      // seen low from the front, a hood mirrors the car's own windshield, seen from behind the deck its rear window: dark, with
      // the street only beside and above it. Without that the whole hood stood under one pale film of sky. `?vehself=0`
      if (q !== 'medium' && SELF_MIRROR) {
        const own: N = cabinInHood(pl, cabF, cabR).toVar(), c0: N = pm.clearcoatNode;
        pm.clearcoatNode = c0.mul(float(1).sub(own.x.mul(0.85)));
        if (SHARP) {
          // what the lacquer mirrors it takes from the paint below: seen this low over half, so the glass lies on the hood as a
          // dark shape with an edge. Its pillars and roof edge have the hood's own color: there the paint stays as it is.
          const nv: N = (crownNormal(pl) as N).dot(positionViewDirection).clamp(0, 1), F: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(nv), 5)));
          pm.clearcoatNode = c0.mul(float(1).sub(own.y.mul(0.9)));
          p.colorNode = (p.colorNode as N).mul(float(1).sub(F.mul(c0).mul(own.x).mul(0.85)));
        }
      }
      // the pigment lies in the lacquer, with no air above it: a second 4% mirror under the coat greyed every dark color
      pm.specularIntensityNode = mix(float(0.25), float(1), clamp(rustM.add(film), 0, 1));
      // orange peel (subtle, only in reflections) + water beads
      const peel: N = (noise(pl.mul(170)) as N).mul(0.000006).mul(near(0.8, 3));
      const blister: N = smoothstep(float(0.35), float(0.8), noise(pl.mul(140)) as N);
      const bubbles: N = wearOn ? rustM.mul((noise(pl.mul(60)) as N).mul(0.0004).sub(0.0005)).add(rustM.mul(chipPit).mul(0.0003)).add(rustEdge.mul(blister).mul(0.0004)).mul(near(1, 6)) : float(0);
      pm.normalNode = relief(peel.add(bead.mul(0.0008).mul(near(1, 5))).add(bubbles).add(dentH));
      // both layers of the lacquer's mirror bend the street the same way: one flat and one crowned laid two shifted
      // pictures over each other, and no house in either could be made out
      if (SHARP && !ultra && q !== 'medium') pm.clearcoatNormalNode = crownNormal(pl, pm.normalNode as N, normalWorld.y, (cabR as N).w);
      if (ultra) {
        // Ultra: a layered finish. Orange peel is a property of the lacquer, so it moves to the
        // clearcoat normal (two scales: the ~8 mm peel and a finer spray texture) and the water beads
        // sit on top of it; the base coat underneath gets the metallic flakes as tilted facets that
        // glint individually under a streetlight. Solid colours keep a flat base.
        const peelU: N = (fractal(pl.mul(90), 2) as N).mul(0.00001).add((noise(pl.mul(260)) as N).mul(0.000003)).mul(near(0.8, 4));
        pm.clearcoatNormalNode = crownNormal(pl, relief(peelU.add(bead.mul(0.0008).mul(near(1, 5))).add(dentH)), normalWorld.y, (cabR as N).w);
        const facet: N = metK.mul((noise(pl.mul(1300)) as N).mul(0.00001).mul(near(0.4, 1.5)));
        pm.normalNode = relief(facet.add(bubbles).add(dentH));
      }
      if (q !== 'medium') {
        // dust: a dry film on the up-facing panels of cars that stand outside (age, dirt), blotchy,
        // washed off where it's wet; dulls the clearcoat and greys the colour
        const dN: N = (fractal(pl.mul(9), 3) as N).mul(0.5).add(0.5);
        const dust: N = clamp((u.age as N).mul(0.5).add((u.dirt as N).mul(0.6)), 0, 0.85).mul(smoothstep(float(0.6), float(0.97), normalWorld.y))
          .mul(float(0.55).add(smoothstep(float(0.3), float(0.8), dN).mul(0.45))).mul(float(1).sub(wet.mul(0.85))).mul(float(1).sub(u.burnt as N));
        p.colorNode = mix(p.colorNode as N, color(0x9a907f), dust.mul(float(0.07)));
        p.roughnessNode = mix(p.roughnessNode as N, float(0.7), dust.mul(0.6));
        pm.clearcoatNode = (pm.clearcoatNode as N).mul(float(1).sub(dust.mul(0.15)));
        pm.clearcoatRoughnessNode = max(pm.clearcoatRoughnessNode as N, mix(pm.clearcoatRoughnessNode as N, float(SHARP ? 0.035 : 0.08), dust));
      }
    }
    if (q === 'medium' && MEDIUM_FAKE) {
      const pm = p as THREE.MeshPhysicalNodeMaterial; // the clearcoat nodes were built above (unused by Standard)
      // the real coat's own reflection (1) plus the extra sky gain the physical paint adds below
      const lobe = pm.clearcoatNode ? lacquerLobe((pm.clearcoatNode as N).mul(1 + LACQUER_GAIN), pm.clearcoatRoughnessNode as N) : null;
      // the coat takes its Fresnel share from the base under it
      if (pm.clearcoatNode) {
        const nv: N = (normalView as N).dot(positionViewDirection).clamp(0, 1);
        p.colorNode = (p.colorNode as N).mul(float(1).sub((pm.clearcoatNode as N).mul(float(0.04).add(float(0.96).mul(pow(float(1).sub(nv), 5))))));
      }
      if (lobe) p.emissiveNode = p.emissiveNode ? (p.emissiveNode as N).add(lobe) : lobe;
    } else if (physical && LACQUER_GAIN > 0) {
      // day sky in the lacquer: the panorama's sky is held near a lit wall's level because it also fills the
      // diffuse; the clearcoat alone sees it at its real range (hood/roof: sky gradient and skyline, doors: the street)
      const pm = p as THREE.MeshPhysicalNodeMaterial;
      // the upright panels show the street more than a 4% mirror would: the panorama's walls are far below a lit wall's
      // real range, so doors came out one smooth color
      const upright: N = smoothstep(float(0.75), float(0.35), abs(normalWorld.y));
      const lobe = lacquerLobe(CROWN ? mix(float(NIGHT_COAT), float(COAT_GAIN), dayK as N) : upright.mul(SIDE_GAIN).add(LACQUER_GAIN).add(1.6), max(pm.clearcoatRoughnessNode as N, float(1).sub(upright).mul(float(SHARP ? 0.02 : 0.045))), pm.clearcoatNode as N, crownNormal(pl, normalView, normalWorld.y, (cabR as N).w));
      if (lobe) p.emissiveNode = p.emissiveNode ? (p.emissiveNode as N).add(lobe) : lobe;
      if (KEEP > 0 && CROWN) {
        // Seen flat, lacquer trades over half of the paint's color for what it mirrors, mostly gray fronts in the shade: a yellow
        // cab had a brown hood and a yellow nose, "two different paints" (blind test, 3 of 3). So toward a flat angle the plain
        // mirror steps back (the sky's bright streaks are the layer above, which stays) and the paint gets back what is still taken.
        const c0: N = pm.clearcoatNode, nv: N = (crownNormal(pl, normalView, normalWorld.y, (cabR as N).w) as N).dot(positionViewDirection).clamp(0, 1), F: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(nv), 5)));
        const c1: N = c0.mul(float(1).sub(smoothstep(float(0.04), float(0.3), F).mul(0.8 * KEEP)));
        pm.clearcoatNode = c1;
        p.colorNode = (p.colorNode as N).div(float(1).sub(F.mul(c1).mul(0.85 * KEEP)));
      }
    }
    withLodMask(p); reflective(p);
    Object.assign(p.userData, { base, metK, metal: metalU, rough0, coat });
    owned.push(p);
    return p;
  };
  const paint = makePaint(o.paint, o.metallic);
  const paint2 = o.paint2 !== undefined ? makePaint(o.paint2, false) : paint;
  const roof = o.roof === 'paint' ? paint : o.roof === 'paint2' ? paint2 : makePaint(o.roof, false);

  // Glass: dark, glossy; rain streaks when wet; crazed when cracked; per pane so a bullet or a
  // smashed window affects only that pane. 'broken' = shattered out: you see the dark cabin.
  const makeGlass = (cracked0: FloatUniform | N, broken0: FloatUniform | N, seeThrough = false, impact?: { hit: N; laminated: boolean | N }, wiper: boolean | N = false) => {
    const glass = new THREE.MeshPhysicalNodeMaterial({ color: 0x0b0e10, metalness: 0.1, roughness: 0.05, clearcoat: 0 });
    const p: N = positionLocal;
    // a cab's partition draws in the back window's slot: its own clear, scratched sheet, untouched by the window's damage
    const part: N = seeThrough ? step(abs((p.z as N).sub(partZ)), float(0.012)) : float(0);
    const cracked: N = seeThrough ? (cracked0 as N).mul(float(1).sub(part)) : cracked0, broken: N = seeThrough ? (broken0 as N).mul(float(1).sub(part)) : broken0;
    const nz = (x: N): N => noise(x);
    const wob: N = nz(p.mul(vec3(6, 0.8, 6))).mul(0.6);
    const streak: N = (smoothstep(float(0.82), float(0.98), fract(p.x.add(p.z).mul(23).add(wob).add(nz(p.mul(vec3(40, 2, 40))).mul(0.3)))) as N)
      .mul(smoothstep(float(0.2), float(0.9), fract(p.y.mul(3).add((time as N).mul(0.35)).add(p.x.mul(7)))));
    // Every pane draws with one program (per transparency): the pane's kind is a uniform, not structure. Which
    // crack pattern (none: random crazing; laminated: spider web; tempered: dice) is a uniform branch.
    const hasImp: N = uniform(impact ? 1 : 0), lam: N = typeof impact?.laminated === 'object' ? impact.laminated : uniform(impact?.laminated ? 1 : 0);
    const hit: N = impact ? impact.hit : (v3u() as N);
    const crack: N = Fn(() => {
      const v = float(0).toVar();
      If(hasImp.lessThan(0.5), () => {
        v.assign((step(abs(nz(p.mul(11))), float(0.018)) as N).add(step(abs(nz(p.mul(4.5).add(3.1))), float(0.012))));
      }).Else(() => {
        // cracks radiate from the impact point, in the pane's own plane
        const d: N = p.sub(hit);
        const r: N = length(d);
        const nl: N = normalLocal;
        const t1: N = nl.cross(vec3(0, 1, 0)).normalize();
        const t2: N = nl.cross(t1);
        const a: N = atan(d.dot(t2), d.dot(t1));
        const wob: N = nz(vec3(r.mul(7), a.mul(2), 0)).mul(0.22);
        // spokes: ~17 main ones, thinner further out, reaching most of the pane
        const spokeW: N = mix(float(0.06), float(0.012), smoothstep(float(0.0), float(0.5), r));
        const spokes: N = (step(float(0.5).sub(spokeW), abs(fract(a.mul(17 / (2 * Math.PI)).add(wob)).sub(0.5))) as N).mul(smoothstep(float(0.95), float(0.35), r));
        const fine: N = (step(float(0.485), abs(fract(a.mul(41 / (2 * Math.PI)).add(wob.mul(2.3)).add(0.37)).sub(0.5))) as N).mul(smoothstep(float(0.45), float(0.1), r));
        If(lam.greaterThan(0.5), () => {
          // laminated windscreen: a spider web (concentric rings between the spokes) and a crushed core
          const rings: N = (step(float(0.44), abs(fract(r.mul(16).add(nz(vec3(a.mul(3), r.mul(3), 1)).mul(0.35))).sub(0.5))) as N).mul(smoothstep(float(0.32), float(0.05), r));
          const core: N = smoothstep(float(0.045), float(0.015), r);
          v.assign(spokes.add(fine).add(rings).add(core));
        }).Else(() => {
          // tempered side glass: a dice pattern that spreads out from the hit
          const cells: N = step(abs(nz(p.mul(38))), float(0.028));
          v.assign(spokes.mul(0.6).add(cells.mul(smoothstep(float(0.38), float(0.04), r)).mul(0.8)));
        });
      });
      return v;
    })() as N;
    const crazed: N = (clamp(crack, 0, 1) as N).mul(cracked as N);
    // road film / dried rain on the glass, from the scanned grime streaks, scaled by the car's dirt
    let film: N = physical ? (smoothstep(float(0.25), float(0.7), tri('grime', 0.8)) as N).mul(0.7).add(0.3).mul(u.dirt as N).mul(0.6).mul(float(0.15)) : float(0);
    if (physical) {
      // grime collects along the bottom edge of every pane (the belt seal)
      const belt: N = beltU;
      film = film.add(smoothstep(belt.add(0.1), belt.add(0.01), p.y).mul(u.dirt as N).mul(0.45));
      {
        // two overlapping wiped arcs from pivots at the windscreen base: clean inside, a crescent
        // of packed grime at the end of the stroke, dirty corners and centre top
        const S: N = screenU; // (y, z, hw, on)
        const sw: N = S.w.mul(typeof wiper === 'object' ? wiper : uniform(wiper ? 1 : 0)); // the windscreen only
        const R: N = S.z.mul(0.64);
        let clean: N = float(0), edge: N = float(0);
        for (const px of [-0.55, 0.05]) { // the parked wiper pivots (body.ts: windscreen wipers)
          const r: N = length(p.sub(vec3(S.z.mul(px), S.x, S.y)));
          clean = max(clean, (smoothstep(R, R.sub(0.025), r) as N).mul(smoothstep(float(0.05), float(0.09), r)));
          edge = max(edge, smoothstep(float(0.035), float(0.0), abs(r.sub(R.add(0.012)))));
        }
        film = film.mul(float(1).sub(clean.mul(0.9).mul(sw))).add(edge.mul(float(1).sub(clean)).mul(u.dirt as N).mul(0.5).mul(sw));
      }
    }
    if (physical) glass.normalNode = bumpMap(crazed.mul(0.0005));
    const wet: N = u.wet, burnt: N = u.burnt, br: N = broken;
    // Ultra: period green-tinted safety glass, and dried water spots (mineral rings left by rain
    // that evaporated) on dirty cars, thicker low on the pane; wet glass hides them
    const tintC: N = ultra ? color(0x09110d) : color(0x0b0e10);
    if (ultra) {
      const wsp: N = mx_worley_noise_float(p.mul(34)) as N;
      const ring: N = (smoothstep(float(0.2), float(0.16), wsp) as N).mul(smoothstep(float(0.08), float(0.15), wsp));
      const gate: N = smoothstep(float(0.0), float(0.35), noise(p.mul(4.5).add(1.7)) as N);
      film = film.add(ring.mul(gate).mul(clamp((u.dirt as N).mul(1.2).add(0.1), 0, 1)).mul(0.35).mul(float(1).sub(wet)).mul(near(0.5, 5)));
    }
    const lit: N = (mix(mix(tintC, color(0x5c6266), streak.mul(wet).mul(0.5)), color(0xa8aeb0), crazed.mul(0.75)) as N).mul(float(1).sub(burnt.mul(0.6)));
    glass.colorNode = mix(mix(lit, color(0x6a6356), clamp(film.mul(0.85), 0, 0.8)), color(0x050404), br);
    glass.roughnessNode = mix(mix(float(0.05), float(0.5), crazed.add(burnt).add(film.mul(0.6))), float(1), br);
    // the pane mirrors the car panorama (street, sky and lamp heads), not each of the scene's lights: what direct light
    // is left on the surface is a faint glint. Cheaper too: no clearcoat per light
    if (physical) {
      const mirror = lacquerLobe(float(1).sub(br).mul(float(GLASS_WEIGHT)).mul(float(1).sub(part.mul(0.8))), mix(float(0.05), float(0.4), clamp(crazed.add(film.mul(0.35)), 0, 1)), undefined, paneNormal(p), float(GLASS_RANGE));
      if (mirror) glass.emissiveNode = mirror;
      glass.specularIntensityNode = mix(float(0.12), float(0.6), crazed);
    }
    glass.metalnessNode = physical ? float(0) : mix(float(0.1), float(0), br);
    if (seeThrough) {
      // tinted, partly transparent so the cabin reads; cracked glass goes milky, shattered is open
      glass.transparent = true; glass.depthWrite = false;
      glass.opacityNode = mix(mix(mix(mix(mix(float(0.35), float(0.16), part), float(0.9), (u.tint as N).mul(mix(float(1), float(0.3), lam))), float(0.9), clamp(film.mul(0.9), 0, 1)), float(0.88), (cracked as N)), float(0.0), br);
    }
    withLodMask(glass); reflective(glass, physical && vehEnv ? 0 : 1.15); // (the mirror above reads it instead)
    owned.push(glass);
    return glass;
  };
  yield;
  const panes = {
    front: { cracked: fu(0), broken: fu(0), hit: v3u() }, rear: { cracked: fu(0), broken: fu(0), hit: v3u() },
    left: { cracked: fu(0), broken: fu(0), hit: v3u() }, right: { cracked: fu(0), broken: fu(0), hit: v3u() },
  };
  const glass = makeGlass(u.cracked, fu(0));
  const see = o.seeThroughGlass ?? false;
  const glassF = makeGlass(panes.front.cracked, panes.front.broken, see, { hit: panes.front.hit, laminated: true }, true), glassB = makeGlass(panes.rear.cracked, panes.rear.broken, see, { hit: panes.rear.hit, laminated: true });
  yield;
  const glassL = makeGlass(panes.left.cracked, panes.left.broken, see, { hit: panes.left.hit, laminated: false }), glassR = makeGlass(panes.right.cracked, panes.right.broken, see, { hit: panes.right.hit, laminated: false });
  // lamp intensities are per car (brake lights, dash): a uniform each, the material's own emissiveIntensity stays 1
  const lampK = new Map<THREE.Material, N>();
  const lamp = (c: number, e: number) => {
    const m = withLodMask(new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.15, metalness: 0, emissive: e, emissiveIntensity: 1 }));
    const k: N = fu(0); lampK.set(m, k); m.emissiveNode = (materialEmissive as N).mul(k);
    m.userData.lamp = { c, e, k }; owned.push(m); return m;
  };
  // Per-car opaque trims (seat, webbing, cabin interior, shut faces, whitewall, tyre) draw with one program per car
  // structure (uberMaterials, built below with the shut faces). Their per-car values are uniforms made here, in a fixed
  // order (record mode slots them now); the looks are factories, run when the program builds.
  const seatHex = o.seat ?? 0x5a4632;
  const seatCol: N = cu(new THREE.Color(seatHex));
  const seatFill = q !== 'low' ? cabinFillU(seatHex) : null;
  // the car's own interior colour (dash, door cards, carpet: a darker shade of the seat vinyl) with the cabin fill
  // Every car of a tier has the same parts in this program (one program for all): a car without its own interior
  // colour gets the shared interior's look (no fill), one without a cabin gets the scuffs and seat wear switched off
  // by their uniforms (floor far below, strength 0).
  let interiorMat: THREE.Material = s.interior!;
  let imOut: (() => UberOut) | null = null;
  if (q !== 'low') {
    const own = o.interior !== undefined;
    const imCol: N = cu(new THREE.Color(own ? o.interior : 0x171310)), imFill = own ? cabinFillU(o.interior!) : cu(new THREE.Color(0));
    const imR: N = cu(own ? 0.85 : 0.95);
    const cw = own ? o.cabin : undefined;
    // kick panels and door-card bottoms scuffed by shoes (lighter scrapes, darker smudges), and the
    // floor mat worn through to a smooth pale patch under the driver's heel
    const scuffU = physical ? { floorY: cu(cw ? cw.floor : -100) as N, drv: cu(cw ? new THREE.Vector3(cw.driver[0], 0, cw.driver[2] - 0.72) : new THREE.Vector3()) as N, k: cu(cw ? 0.5 + 0.5 * cw.heavy : 0) as N } : null;
    imOut = () => {
      const emis = cabinFillE(imFill, 0.42);
      if (!scuffU) return { col: imCol, rough: imR, metal: float(0), emis };
      const p: N = positionLocal, { floorY, drv, k } = scuffU;
      const occ: N = cabinOcc(floorY, k);
      const low: N = float(1).sub(smoothstep(floorY.add(0.12), floorY.add(0.3), p.y)).mul(smoothstep(floorY.add(0.015), floorY.add(0.04), p.y));
      const streak: N = smoothstep(float(0.55), float(0.85), noise(vec3(p.x.mul(6), p.y.mul(40), p.z.mul(9))) as N);
      const smudge: N = smoothstep(float(0.2), float(0.7), noise(p.mul(5)) as N);
      const heel: N = float(1).sub(smoothstep(float(0.06), float(0.2), length(vec3(p.x.sub(drv.x), p.y.sub(floorY).mul(4), p.z.sub(drv.z))) as N)).mul(k);
      let c: N = mix(imCol, imCol.mul(0.6), smudge.mul(low).mul(k.mul(0.5)));
      c = mix(c, vec3(0.42, 0.4, 0.37), streak.mul(low).mul(k.mul(0.45)));
      c = mix(c, imCol.mul(1.35).add(0.05), heel.mul(0.7));
      return { col: c.mul(occ), rough: imR.sub(heel.mul(0.3)).sub(streak.mul(low).mul(0.15)), metal: float(0), emis: emis.mul(occ) };
    };
  }
  // seat wear (physical tiers, cabin cars): where the driver slides in and sits, the outboard cushion and back
  // bolsters and the seat spot go faded and shiny, with fine cracking on a hard-used car (a cab)
  const seatWear = physical ? (() => {
    if (!o.cabin) return { k: cu(0) as N, spots: [0, 1, 2].map(() => ({ c: cu(new THREE.Vector3()) as N, w: 1 })), heavy: cu(0) as N, light: cu(0) as N };
    const cw = o.cabin, [dx, dy, dz] = cw.driver, out = dx < 0 ? -1 : 1;
    const k: N = cu(Math.min(1, (0.55 + 0.6 * (o.wear?.age ?? 0.4)) * (0.65 + 0.35 * cw.heavy)));
    const spots = [[dx + out * 0.2, dy - 0.02, dz - 0.18, 1], [dx + out * 0.2, cw.belt + 0.06, dz + 0.2, 1], [dx, dy - 0.02, dz - 0.08, 0.8]]
      .map(([x, y, z, w]) => ({ c: cu(new THREE.Vector3(x, y, z)) as N, w }));
    const heavy: N = cu(cw.heavy);
    const sc = new THREE.Color(seatHex), light: N = cu(sc.r * 0.3 + sc.g * 0.59 + sc.b * 0.11 > 0.35 ? 1 : 0);
    return { k, spots, heavy, light };
  })() : null;
  const seatOut = (): UberOut => {
    const emis0 = seatFill ? cabinFillE(seatFill, 0.36) : undefined;
    if (!physical) return { col: seatCol, rough: float(0.55), metal: float(0), emis: emis0 };
    // vinyl: broad sheen variation (panels stretched differently) over the fine grain
    const sheen: N = (noise(positionLocal.mul(3.2)) as N).add((noise(positionLocal.mul(9.5)) as N).mul(0.5));
    // tuck-and-roll shading (hero rolls carry it in uv, see body.ts bench): each seam between rolls
    // goes dark (cavity AO) and rougher, the crowns keep a soft sheen; rolls next to the seat-to-back
    // crease sit in its shadow
    const isRoll: N = step(float(1.5), uv().y as N);
    const crown: N = uv().x as N, crease: N = clamp((uv().y as N).sub(2), float(0), float(1));
    const seamAO: N = mix(float(0.32), float(1), smoothstep(float(-0.35), float(0.7), crown)).mul(float(1).sub(crease.mul(0.5)));
    const ao: N = mix(float(1), seamAO, isRoll);
    let rough: N = mix(float(0.45), float(0.7), tri('leatherR', 5)).add(sheen.mul(0.1)).add(float(1).sub(seamAO).mul(isRoll).mul(0.25));
    let wornN: N = float(0);
    let col: N = seatCol.mul(float(1).add((noise(positionLocal.mul(11)) as N).mul(0.035)));
    if (seatWear) {
      const { k, spots, heavy, light } = seatWear;
      const spot = (c: N): N => float(1).sub(smoothstep(float(0.22 * 0.35), float(0.22), length(positionLocal.sub(c)) as N));
      const worn: N = max(max(spot(spots[0].c), spot(spots[1].c)), spot(spots[2].c).mul(0.8)).mul(k);
      const cracks: N = smoothstep(float(0.04), float(0.0), abs(mx_worley_noise_float(positionLocal.mul(38)) as N).sub(0.5).abs()).mul(worn).mul(heavy);
      // dark vinyl fades pale where it's rubbed; light vinyl (cream, white) picks up grime and greys
      const rubbed: N = mix(mix(col, vec3(0.2, 0.185, 0.16), 0.8), col.mul(vec3(0.5, 0.46, 0.4)), light);
      col = mix(col, rubbed, clamp(worn, float(0), float(1))).mul(float(1).sub(cracks.mul(0.35)));
      rough = rough.sub(worn.mul(0.3));
      wornN = clamp(worn, float(0), float(1));
    }
    // vinyl bunching where cushion meets back: folds running across the crease (front-back on the
    // cushion, up-down on the back), 2-4 cm apart, in clusters, deepest right at the crease and
    // where the driver sits. Bump only (no geometry); the fold valleys also take a little AO.
    const pz: N = positionLocal;
    const creaseW: N = crease.mul(crease).mul(step(float(1.5), uv().y as N));
    const warp: N = (noise(pz.mul(vec3(6, 9, 9))) as N).mul(1.8);
    const s0: N = sin(pz.x.mul(95).add(warp)), fold: N = float(1).sub(float(1).sub(abs(s0)).pow(1.6)); // soft valleys, rounded crowns
    const cluster: N = smoothstep(float(-0.15), float(0.45), noise(pz.mul(vec3(14, 3, 3)).add(7.3)) as N);
    const amp: N = creaseW.mul(cluster.mul(0.75).add(0.25)).mul(wornN.mul(1.2).add(1));
    const wr: N = fold.mul(amp);
    col = col.mul(float(1).sub(float(1).sub(fold).mul(amp).mul(0.22)));
    return { col: col.mul(ao), rough: clamp(rough, float(0.18), float(0.9)), metal: float(0),
      h: tri('leatherH', 5).mul(0.0006).add(wr.mul(0.006)).mul(near(0.4, 4)), emis: emis0 ? emis0.mul(ao) : undefined };
  };
  // belt webbing: the seat colour pulled toward a period tan, a 1 mm twill (diagonal ribs from uv:
  // u across the 34 mm strap, v along it), darker woven selvedges, matte
  const webHex = new THREE.Color(seatHex).lerp(new THREE.Color(0x8a7c5e), 0.68);
  const webCol: N = cu(webHex.clone()), webFill = q !== 'low' ? cabinFillU(webHex.getHex()) : null;
  const webOut = (): UberOut => {
    const emis = webFill ? cabinFillE(webFill, 0.36) : undefined;
    if (!physical) return { col: webCol, rough: float(0.85), metal: float(0), emis };
    const u0: N = uv().x as N, v0: N = uv().y as N;
    const rib: N = mix(float(0.5), sin(u0.mul(34).add(v0.mul(60)).mul(Math.PI * 2)).mul(0.5).add(0.5), near(0.25, 1.2)); // fades before it aliases
    const edge: N = smoothstep(float(0.1), float(0.03), u0).add(smoothstep(float(0.9), float(0.97), u0));
    return { col: webCol.mul(float(0.88).add(rib.mul(0.16))).mul(float(1).sub(edge.mul(0.28))), rough: float(0.92).sub(rib.mul(0.1)), metal: float(0),
      h: rib.mul(0.00025).add(edge.mul(0.0004)).mul(near(0.3, 2)), emis };
  };
  const headlamp = lamp(0xe8e4d8, 0xfff0cc);
  // glass lens over a chrome reflector: tall block prisms (9 x 22 mm pillow bumps) in the normal,
  // see-through up close so the reflector and bulb read, opaque further out (LOD1 has no reflector)
  headlamp.metalness = 0; headlamp.roughness = 0.04; reflective(headlamp, 0.6);
  // base colour per car: Vehicle darkens it when the lamp is smashed
  const headCol: N = cu(new THREE.Color(0xd8dcdc));
  headlamp.colorNode = headCol;
  if (physical) {
    // Clear glass over the chrome bowl (body.ts: reflector + bulb). Unlit, the lens is a dark, glossy
    // pane with block prisms in its normal, so it reads as glass over a chrome bowl, not white paint.
    // Up close it is mostly see-through; further out (LOD1 has no bowl) it turns into a silvery
    // stand-in for the bowl behind. Lit, the emission peaks at the lens centre (the dome's normal
    // faces straight out there) and falls off to the rim, broken up by the prisms. A smashed lamp
    // (Vehicle sets the base colour dark) goes dull and loses the see-through.
    const pp: N = positionLocal;
    // pressed glass: upright flutes (12 mm), crossed by a few block edges; a fine checker read as wire mesh from 3 m
    const flute: N = (sin(pp.x.mul((2 * Math.PI) / 0.012)) as N).mul(0.5).add(0.5);
    const block: N = smoothstep(float(0.08), float(0.0), abs((pp.y.div(0.034) as N).fract().sub(0.5)));
    const prism: N = flute.mul(float(1).sub(block.mul(0.6)));
    headlamp.normalNode = bumpMap(prism.mul(0.0011).mul(near(0.5, 5)));
    const intact: N = smoothstep(float(0.1), float(0.3), (headCol as N).r);
    const far: N = float(1).sub(near(9, 24));
    const crest: N = smoothstep(float(0.55), float(0.95), prism).mul(near(0.5, 6));
    // what the silvered bowl shows: a hollow mirror turns the street over, so its lower half holds the sky and its
    // upper half the road, with a dark ring where it meets the bezel. (The real bowl sits in the bezel's shadow and
    // read as gray mesh at noon.)
    const dn: N = (normalLocal as N).normalize(), lean: N = dn.y.div(0.258);
    const bowlSky: N = smoothstep(float(0.35), float(-0.6), lean.add(flute.sub(0.5).mul(0.5)));
    const ringD: N = smoothstep(float(0.8), float(1), length(dn.xy).div(0.258));
    const mirror: N = mix(mix(color(0x4a4e52), color(0xf2f5f6), bowlSky), color(0x2a2c2e), ringD.mul(0.7));
    let lensCol: N = mix(mix(mirror, color(0xffffff), crest.mul(0.25)), color(0xa8acae), far); // unlit sealed beams read silvery // the silvered bowl seen through the glass
    const emis: N = (materialEmissive as N).mul(lampK.get(headlamp));
    const lit: N = clamp(emis.dot(vec3(0.3, 0.55, 0.15)), 0, 1);
    const core: N = smoothstep(float(0.93), float(0.999), (normalLocal.z as N).negate());
    let opac: N = mix(float(0.78), float(0.9), far);
    let rough: N = float(0.04);
    if (ultra) {
      // Ultra: a fake of refraction through the lens. The reflector's facets sit ~25 mm behind the
      // glass, so they are sampled with view-direction parallax and bent by the prism slope; where a
      // reflector facet and a prism crest line up the lens sparkles. The rim goes mirror-like at
      // grazing angles (Fresnel).
      const vd: N = positionViewDirection;
      const bend: N = prism.sub(0.5).mul(0.006);
      const behind: N = pp.add(vec3(vd.x.mul(0.025).add(bend), vd.y.mul(0.025).add(bend), 0));
      const refl: N = (sin(length(behind.xy).mul(2 * Math.PI / 0.012)) as N).mul(0.5).add(0.5);
      const spark: N = smoothstep(float(0.75), float(1), refl.mul(prism)).mul(near(0.4, 5));
      const fres: N = float(1).sub(abs(normalView.z)).pow(3);
      lensCol = lensCol.add(spark.mul(0.25));
      rough = mix(float(0.04), float(0.015), fres);
      opac = mix(opac, float(0.95), fres);
    }
    // the silver above stands for the sky in the bowl: with the sky gone it is dark glass (it stood there as a pink disc under the
    // street lamps), and what shines in it is the street's own lights
    if (NIGHT_LENS) lensCol = lensCol.mul(mix(float(0.22), float(1), dayK as N));
    headlamp.colorNode = mix(color(0x141312), lensCol, intact);
    headlamp.roughnessNode = mix(float(0.6), rough, intact);
    // up close: a hot filament image at the center, the fluted glass falling to a dim rim; from down the street the
    // whole lens fuses to one bright lamp, as it did
    const close: N = near(8, 20);
    // how far out from the lens's middle, 0 to 1, by the lean of its shallow dome (body.ts: 12 mm over a 9 cm radius)
    const nz: N = (normalLocal as N).normalize().z.negate().max(0.2);
    const out: N = float(1).div(nz.mul(nz)).sub(1).max(0).sqrt().div(0.267);
    // the filament stands a little above and to the curb side of the middle, as a low beam's does
    const spotAt: N = length(vec2((normalLocal as N).normalize().x.div(0.258).sub(0.14), (normalLocal as N).normalize().y.div(0.258).sub(0.12)));
    const hot: N = smoothstep(float(0.42), float(0.06), spotAt), bowl: N = smoothstep(float(1.05), float(0.2), out);
    const flutes: N = mix(float(0.7).add(prism.mul(0.6)), mix(float(0.25).add(prism.mul(1.3)), float(1), hot.mul(0.7)), close);
    const all0: N = float(0.1).add(core.mul(core).mul(2.4));
    // it throws its light ahead: the brightest thing in the street from the front, a dim lens from the side
    const throwK: N = float(0.45).add(pow((normalViewGeometry as N).dot(positionViewDirection).clamp(0, 1), float(6)).mul(1.8));
    headlamp.emissiveNode = emis.mul(mix(all0, float(0.03).add(bowl.mul(bowl).mul(0.7)).add(hot.mul(hot).mul(9)), close)).mul(flutes).mul(throwK);
    if (NIGHT_LENS && vehEnv) {
      // the bowl by night: a hollow mirror, so the lights come back turned over and small, cut up by the flutes
      const hollow: N = (transformNormalToView(vec3(dn.x.mul(-2.2), dn.y.mul(-2.2), dn.z)) as N).normalize();
      const lights: N = (pmremTexture(vehEnv, mirrored(hollow), float(0.08)) as N).rgb;
      headlamp.emissiveNode = (headlamp.emissiveNode as N).add(lights.mul(float(0.35).add(prism.mul(0.7))).mul(float(1).sub(ringD.mul(0.7))).mul(float(1).sub(dayK as N)).mul(0.6).mul(intact).mul(lacquerK));
    }
    headlamp.transparent = true; headlamp.depthWrite = false;
    headlamp.opacityNode = max(mix(float(0.95), opac, intact), lit.mul(0.8));
  } // glassy lens over a silvered reflector
  const taillamp = lamp(0x5a0806, 0xff1a0a);
  const indicator = lamp(0x8a4a08, 0xff8a10);
  const reverse = lamp(0xd8d6d0, 0xffffff);
  // instrument lighting (soft green-white behind the dials, orange needles) and the dome lamp
  // dark faces with backlit markings, as in a real 1970s cluster (the markings glow, not the face)
  const gauge = lamp(0x26292c, 0xa8f0c8); gauge.roughness = 0.35;
  { const ft = dialFace(); if (ft) { gauge.color.setHex(0xffffff); gauge.map = ft; gauge.emissiveMap = ft; } }
  const needle = lamp(0xd2501a, 0xff6a20);
  const dome = lamp(0xe6e0d2, 0xfff0d6); dome.roughness = 0.4;
  const meter = lamp(0x1a1408, 0xffc890); meter.roughness = 0.2;
  { const mt = meterFace(); if (mt) { meter.color.setHex(0xffffff); meter.map = mt; meter.emissiveMap = mt; } }
  // every plain lamp carries a (white) face map too, so tail, indicator, reverse, needle, dome, gauge and meter
  // all draw with one program (a texture's identity is not part of it)
  if (gauge.map) for (const m of [taillamp, indicator, reverse, needle, dome, meter]) if (!m.map) { m.map = whiteFace(); m.emissiveMap = m.map; }

  yield;
  // chrome per car: polish swirl and pitting as shared, plus water spots and road film by the car's
  // dirt (heaviest low on the bumpers) and rust freckles in the plating on old cars
  let chrome: THREE.Material = s.chrome!;
  let tyre: THREE.Material = s.tyre!;
  let wheelChrome: THREE.Material | null = null, wheelTrim: THREE.Material | null = null;
  let tyOut: (() => UberOut) | null = null;
  let reflOuts: (() => UberOut)[] | null = null;
  if (physical && o.wear) {
    // one reflective program for the car's chrome, wheel chrome and wheel trim (uberMaterials; per-car values are the
    // car's uniforms made above). Factories run at program build and make their nodes afresh for each branch.
    const chromeH = (pc: N, freck: N): N => {
      const pit: N = (noise(pc.mul(260)) as N).mul(0.5).add(0.5);
      return smoothstep(float(0.78), float(0.9), pit).mul(0.00025).mul(near(0.8, 4)).add(freck.mul(0.0004).mul(near(0.8, 5)));
    };
    const freckOf = (pc: N): N => (smoothstep(float(0.8), float(0.92), (noise(pc.mul(90)) as N).mul(0.5).add(0.5)) as N).mul(clamp((u.age as N).mul(1.4).sub(0.2), 0, 1));
    const chromeOut = (): UberOut => {
      const pc: N = positionLocal;
      const pit: N = (noise(pc.mul(260)) as N).mul(0.5).add(0.5);
      const spots: N = (smoothstep(float(0.16), float(0.02), mx_worley_noise_float(pc.mul(48))) as N).mul(near(0.8, 6));
      const smudge: N = (fractal(pc.mul(5), 3) as N).mul(0.5).add(0.5);
      const lowC: N = smoothstep(float(0.62), float(0.18), pc.y);
      const freck: N = freckOf(pc);
      const dirtC: N = clamp((u.dirt as N).mul(smudge.mul(0.5).add(lowC.mul(0.6))), 0, 0.8);
      // Ultra: measured chromium reflectance, and polish marks (fine buffing arcs that catch the light as a
      // soft streak along the bumper) in the roughness
      const chromeBase: N = ultra ? vec3(CHROME_F0.r, CHROME_F0.g, CHROME_F0.b) : color(0xd6d4cf);
      const buff: N = ultra ? (smoothstep(float(0.6), float(0.95), (noise(vec3(pc.x.mul(3), pc.y.mul(120), pc.z.mul(3))) as N).mul(0.5).add(0.5)) as N).mul(near(0.5, 4)) : float(0);
      // The strips round windows and along the drip rail are a pixel wide from some 4 m on, with a bright and a dark face each:
      // mirrored sharply they came out as rows of white dots. There the strip shows the whole street at once, an even silver.
      const strip: N = !FINE_TRIM ? float(0) : smoothstep(float(0.74), float(0.8), pc.y).mul(float(1).sub(near(2.5, 7)));
      return {
        // what faces down mirrors the road close under it, in the car's own shade: the dark lower half of a bumper
        col: mix(mix(chromeBase, color(0x8c877e), dirtC.mul(0.55)), color(0x6a4a2e), freck.mul(0.7)).mul(mix(mix(float(0.45), float(1), smoothstep(float(-0.3), float(0.04), (reflectVector as N).y)), float(0.75), strip)),
        rough: float(0.03).add(pit.mul(0.05).mul(near(1, 6))).add(tri('metalR', 1.5).sub(0.4).mul(float(0.05))).add((u.dirt as N).mul(spots.mul(0.3).add(smudge.mul(0.1))).mul(float(0.4))).add(dirtC.mul(float(0.2))).max(0.02).add(freck.mul(0.5)).add(buff.mul(0.06))
          .add(float(1).sub(near(7, 22)).mul(0.14)).add(strip.mul(0.75)), // farther off a moulding is a pixel wide: a sharp mirror there flickers
        metal: float(1), h: chromeH(pc, freck),
        emis: FINE_TRIM ? chromeSky(chromeBase.mul(float(1).sub(strip.mul(0.8))), float(0.05).add(strip.mul(0.6))) : chromeSky(chromeBase),
      };
    };
    // wheels: brake dust and road grime on the covers and steel wheels (wheel space: radius from
    // the hub), heaviest toward the rim and in the cover's recesses; brown-black, matte
    const dustOut = (metal: number, rough: number, col: number, bump: boolean) => (): UberOut => {
      const pw: N = positionLocal;
      const rr: N = length(pw.yz);
      // brake dust: thick toward the rim and in a fine speckle; the cap's centre stays bright (big blotches
      // over the dome read as a grey blob at night)
      const nW: N = (fractal(vec3(atan(pw.y, pw.z).mul(10), rr.mul(90), pw.x.mul(60)), 2) as N).mul(0.5).add(0.5);
      const rimD: N = smoothstep((wheelU as N).y.mul(0.45), (wheelU as N).y.mul(0.95), rr);
      const dust: N = clamp(rimD.mul(0.85).add(nW.mul(0.45).mul(rimD.mul(0.8).add(0.2))).sub(0.1), 0, 1).mul(clamp((u.dirt as N).mul(1.4).add((u.age as N).mul(0.5)).add(0.15), 0, 0.95));
      return {
        col: mix(color(col), color(0x3a3027), dust.mul(0.85)), rough: mix(float(rough), float(0.85), dust), metal: mix(float(metal), float(0.2), dust),
        h: bump ? chromeH(pw, freckOf(pw)) : undefined,
      };
    };
    reflOuts = [chromeOut, dustOut(1, 0.12, 0xd6d4cf, true), dustOut(0.2, 0.55, 0x1c1d1e, false)];
    const refl = uberMaterials(reflOuts, { emissive: true });
    for (const m of refl) { withLodMask(m); reflective(m); owned.push(m); }
    [chrome, wheelChrome, wheelTrim] = refl;
    // a car without a shaped wheel: no lettering band or kerb scuffs (wheel radii 0), no dust or bloom (off)
    const tyW: N = cu(new THREE.Vector2(sh?.wheel?.r ?? 0, sh?.wheel?.rim ?? 0)), tyOn: N = cu(sh?.wheel ? 1 : 0);
    tyOut = () => tyreOut({ dirt: (u.dirt as N).mul(tyOn), wheel: tyW, age: ultra ? (u.age as N).mul(tyOn) : undefined });
  }
  // shut faces: the car's own paint, darkened as if in the gap's shadow (follows resprays)
  const paintBase = (paint as unknown as { userData: { base: N } }).userData.base as N;
  const shutOut = (): UberOut => ({ col: paintBase.mul(0.32), rough: float(0.6), metal: float(0) });
  // whitewalls take road dirt: brown on the lower half of the band and in blotches, by the car's dirt
  const wwOut = o.wear ? (): UberOut => {
    const pw: N = positionLocal;
    const nW: N = (fractal(pw.mul(14), 2) as N).mul(0.5).add(0.5);
    const lowW: N = smoothstep(float(0.15), float(-0.3), pw.y); // wheel space: y is up from the hub
    return { col: mix(color(0xe0ddd4), color(0x5e4e3c), clamp((u.dirt as N).mul(float(0.55).add(lowW.mul(0.7)).add(nW.mul(0.5))), 0, 0.9)), rough: float(0.7), metal: float(0) };
  } : null;
  yield;
  const trimOuts = [shutOut, seatOut, webOut, imOut, wwOut, tyOut].filter((f): f is () => UberOut => !!f);
  const trimMats = uberMaterials(trimOuts, { emissive: q !== 'low' });
  for (const m of trimMats) { withLodMask(m); owned.push(m); }
  const [shut, seat, webbing] = trimMats;
  let at = 3;
  if (imOut) interiorMat = trimMats[at++];
  const whitewall: THREE.Material | null = wwOut ? trimMats[at++] : null;
  if (tyOut) tyre = trimMats[at++];
  const bySlot: Record<Slot, THREE.Material> = {
    shut,
    paint, paint2, roof, vinyl: vinylMat(o.vinyl, physical), chrome, trim: s.trim!, rubber: s.rubber!, glass, glassF, glassB, glassL, glassR, under: s.under!, wood: s.wood!,
    white: s.white!, headlamp, taillamp, indicator, reverse, grille: s.grille!, interior: interiorMat, seat, gauge, needle, dome, meter, satin: s.satin!, webbing,
  };
  const array = SLOTS.map((sl) => bySlot[sl]);
  // Name every material by slot and structure (no digits: engine's warm-up class key strips them). Engine's warm-up
  // (render/warmup.ts) draws one mesh per object/material-name/attribute class, so the names must split exactly where
  // the shader code does: two cars of one structure share every program (per-car values are uniforms).
  const flags = `paint${wearOn ? '-worn' : ''}${sh ? '-shaped' : ''}${o.cabin ? '-cab' : ''}${see ? '-see' : ''}${o.interior !== undefined ? '-trim' : ''}${q}`;
  const named = (m: THREE.Material | null, tag: string) => { if (m && !m.name) m.name = `veh-${tag}-${flags}`; };
  for (const [slot, m] of Object.entries(bySlot)) named(m, slot.replace(/\d/g, 'x'));
  named(chrome, 'chrome'); named(tyre, 'tyre'); named(wheelChrome, 'wheelchrome'); named(wheelTrim, 'wheeltrim'); named(whitewall, 'whitewall');
  for (const m of owned) named(m, 'part');
  const wheelArray = array.map((m) => (m === s.rubber ? tyre : m === chrome && wheelChrome ? wheelChrome : m === s.trim && wheelTrim ? wheelTrim : m === s.white && whitewall ? whitewall : m));
  for (const m of [...array, ...wheelArray, ...owned]) withDamage(m);
  // shared sets: the replacement-panel paint (wear mismatch, extraPaint) is part of the set, its colour a per-car
  // value; made after extraPaint's time it was one material per car with a mismatched door (perf Low car-enter)
  /** One material per kind of surface for a joined mesh (oneMesh.ts); a slot whose material fits none keeps it. */
  let joinedFar: JoinedSet | null = null;
  /**
   * Every look in one material for LOD1: the joined paint, with the trims, chrome, opaque glass and lamps mixed in over
   * it. Fine relief is left out (it has faded by this distance). Mixed, not branched: the paint's outputs share
   * temporaries, which a branch would declare out of the others' reach.
   */
  const farSet = (vals: PaintVals[], outs: [THREE.Material, () => UberOut][], own: (m: THREE.Material, tag: string) => THREE.Material): JoinedSet => {
    const p = makePaint(o.paint, o.metallic, vals) as THREE.MeshPhysicalNodeMaterial, fullSpec = !!p.isMeshPhysicalNodeMaterial;
    const glassFar = (): UberOut => {
      const crazed: N = u.cracked as N, film: N = clamp((u.dirt as N).mul(0.5), 0, 0.5), rough: N = mix(float(0.05), float(0.4), clamp(crazed.add(film.mul(0.35)), 0, 1));
      const mirror = physical ? lacquerLobe(float(fullSpec ? 1.9 : 0.9), rough) : null; // (the panorama in the base's own specular too, unless that is turned down below)
      return { col: mix(mix(color(0x0b0e10), color(0x6e675a), film.mul(0.25)), vec3(0.3, 0.32, 0.33), crazed.mul(0.5)), rough, metal: float(0), emis: mirror ?? undefined };
    };
    const headFar = (): UberOut => {
      const intact: N = smoothstep(float(0.1), float(0.3), (headCol as N).r), core: N = smoothstep(float(0.93), float(0.999), (normalLocal.z as N).negate());
      return { col: mix(color(0x141312), color(0x9ea2a4), intact), rough: mix(float(0.6), float(0.04), intact), metal: float(0), emis: (color(0xfff0cc) as N).mul(lampK.get(headlamp)).mul(float(0.1).add(core.mul(core).mul(2.4))) };
    };
    const list: [THREE.Material[], () => UberOut][] = outs.map(([m, f]) => [[m], f]);
    if (reflOuts) [chrome, wheelChrome!, wheelTrim!].forEach((m, i) => list.push([[m], reflOuts![i]]));
    list.push([[glass, glassF, glassB, glassL, glassR], glassFar], [[headlamp], headFar]);
    const t = uberMaterials(list.map(([, f]) => f), { emissive: true, look: lookV.sub(LOOK.trim - 1) })[0];
    const k: N = step(float(LOOK.trim - 0.5), lookV);
    p.colorNode = mix((p.colorNode as N).rgb, t.colorNode as N, k); p.roughnessNode = mix(p.roughnessNode as N, t.roughnessNode as N, k); p.metalnessNode = mix(p.metalnessNode as N, t.metalnessNode as N, k);
    p.emissiveNode = mix((p.emissiveNode as N) ?? vec3(0, 0, 0), t.emissiveNode as N, k);
    p.normalNode = null;
    if (p.isMeshPhysicalNodeMaterial) { p.clearcoatNormalNode = null; if (p.clearcoatNode) p.clearcoatNode = (p.clearcoatNode as N).mul(float(1).sub(k));
      const gl: N = float(LOOK.trim + list.length - 2); // glass: its mirror is the lobe above, as up close
      p.specularIntensityNode = select((lookV as N).sub(gl).abs().lessThan(0.5), float(0.12), float(1)); }
    own(p, 'jfar');
    const look = new Map<THREE.Material, number>();
    list.forEach(([ms, ], i) => ms.forEach((m) => look.set(m, LOOK.trim + i)));
    look.set(roof, LOOK.roof); look.set(paint2, LOOK.paint2); look.set(paint, LOOK.paint);
    const mats: THREE.Material[] = [p], bins: number[] = [], looks: number[] = [];
    for (const m of [...array, ...wheelArray]) {
      const l = look.get(m);
      if (l === undefined) { let b = mats.indexOf(m); if (b < 0) b = mats.push(m) - 1; bins.push(b); looks.push(99); } else { bins.push(0); looks.push(l); }
    }
    return { mats, bins, looks };
  };
  const joinSet = (): JoinedSet => {
    const at = new Map<THREE.Material, [THREE.Material, number]>();
    if (q !== 'low') {
      const own = (m: THREE.Material, tag: string) => { withDamage(m); named(m, tag); owned.push(m); return m; };
      const vals = (m: THREE.Material | null) => m!.userData as unknown as PaintVals;
      const pj = own(makePaint(o.paint, o.metallic, [vals(paint), vals(paint2), vals(roof), vals(mismatch ?? paint)]), 'jpaint');
      // (a slot painted with the body colour is the body's look: the first match wins)
      for (const [m, k] of [[roof, LOOK.roof], [paint2, LOOK.paint2], [paint, LOOK.paint]] as const) at.set(m, [pj, k]);
      // trims and plain lamps
      const outs: [THREE.Material, () => UberOut][] = [];
      const mats = new Set([...array, ...wheelArray]);
      for (const m of mats) {
        const ti = trimMats.indexOf(m as THREE.MeshStandardNodeMaterial), f = sharedLooks.get(m) ?? (ti >= 0 ? trimOuts[ti] : undefined) ?? (m.userData.look as (() => UberOut) | undefined);
        const l = m.userData.lamp as { c: number; e: number; k: N } | undefined;
        if (f) outs.push([m, f]);
        else if (l && !m.transparent) {
          const sm = m as THREE.MeshStandardNodeMaterial, map = sm.map ?? null, bc = sm.color.getHex(), r = sm.roughness;
          outs.push([m, () => { const t: N = map ? (texture(map) as N).rgb : vec3(1, 1, 1); return { col: (color(bc) as N).mul(t), rough: float(r), metal: float(0), emis: (color(l.e) as N).mul(t).mul(l.k) }; }]);
        }
      }
      const tj = own(withLodMask(uberMaterials(outs.map(([, f]) => f), { emissive: true, look: lookV.sub(LOOK.trim - 1) })[0]), 'jtrim');
      outs.forEach(([m], i) => at.set(m, [tj, LOOK.trim + i]));
      if (reflOuts) {
        const rj = own(reflective(withLodMask(uberMaterials(reflOuts, { emissive: true, look: lookV.sub(LOOK.refl - 1) })[0])), 'jchrome');
        [chrome, wheelChrome!, wheelTrim!].forEach((m, i) => at.set(m, [rj, LOOK.refl + i]));
      }
      if (VEH_FAR) joinedFar = farSet([vals(paint), vals(paint2), vals(roof), vals(mismatch ?? paint)], outs, own);
      const by = (f: N, b: N, l: N, r: N): N => select(lookV.lessThan(LOOK.glass + 0.5), f, select(lookV.lessThan(LOOK.glass + 1.5), b, select(lookV.lessThan(LOOK.glass + 2.5), l, r)));
      const P = panes, gj = own(makeGlass(by(P.front.cracked, P.rear.cracked, P.left.cracked, P.right.cracked), by(P.front.broken, P.rear.broken, P.left.broken, P.right.broken), see,
        { hit: by(P.front.hit, P.rear.hit, P.left.hit, P.right.hit), laminated: by(float(1), float(1), float(0), float(0)) }, by(float(1), float(0), float(0), float(0))), 'jglass');
      [glassF, glassB, glassL, glassR].forEach((m, i) => at.set(m, [gj, LOOK.glass + i]));
    }
    const mats: THREE.Material[] = [], bins: number[] = [], looks: number[] = [];
    for (const m of [...array, ...wheelArray]) {
      const [mat, look] = at.get(m) ?? [m, 99]; // 99: a material of its own reads no look
      let b = mats.indexOf(mat); if (b < 0) b = mats.push(mat) - 1;
      bins.push(b); looks.push(look);
    }
    return { mats, bins, looks };
  };
  yield;
  const mismatch = rec ? withDamage(makePaint(0x808080, false)) : null;
  named(mismatch, 'mismatch');
  yield;
  const joined = joinSet();
  return {
    array, bySlot, u, panes, mismatch, joined, joinedFar,
    wheelArray,
    setCavity(f: CavityField | null, strength = 1) {
      if (f) { (cavTex as unknown as { value: THREE.Texture }).value = f.tex; cavMin.value.copy(f.min); cavSize.value.copy(f.size); cavOff.value = f.offset; cavOn.value = strength; }
      else { (cavTex as unknown as { value: THREE.Texture }).value = NEUTRAL_CAV!; cavOn.value = 0; }
    },
    setPaint(hex: number) { ((paint as unknown as { userData: { base: { value: THREE.Color } } }).userData.base.value).setHex(hex); },
    extraPaint(hex: number) { return withDamage(makePaint(hex, false)); },
    dispose() { for (const m of owned) m.dispose(); },
    lamps: { headlamp: lampK.get(headlamp), taillamp: lampK.get(taillamp), indicator: lampK.get(indicator), reverse: lampK.get(reverse), gauge: lampK.get(gauge), needle: lampK.get(needle), dome: lampK.get(dome), meter: lampK.get(meter) },
    headColor: headCol,
    bind() { /* plain uniforms: nothing per object */ },
    paintBase: (paint as unknown as { userData: { base: N } }).userData.base,
    cav: { on: cavOn, tex: cavTex, min: cavMin, size: cavSize, off: cavOff },
  };
}

type SetOptions = Parameters<typeof buildSetSteps>[1];
function runAll<T>(it: Generator<void, T>): T { for (;;) { const r = it.next(); if (r.done) return r.value; } }
const buildSet = (q: Quality, o: SetOptions) => runAll(buildSetSteps(q, o));
/** `it` with every step in record mode `r`, and other cars free to build between its steps. */
function* recorded<T>(it: Generator<void, T>, r: Rec): Generator<void, T> {
  for (;;) { let n: IteratorResult<void, T>; const was = rec; rec = r; try { n = it.next(); } finally { rec = was; } if (n.done) return n.value; yield; }
}
/**
 * Tiers whose cars share material sets (per-car values, cavity textures included, are per-object slots). Every tier
 * shares; `?vehshare=0` turns it off (a set per car, the old High/Ultra path) for an A/B.
 */
const SHARE_TIERS = new Set<Quality>(typeof location !== 'undefined' && new URLSearchParams(location.search).get('vehshare') === '0' ? ['low', 'medium'] : ['low', 'medium', 'high', 'ultra']);
/** Whether cars on this tier draw with shared materials (createMaterialSet's share, gen/objTex's one-offs). */
export const sharesMaterials = (q: Quality) => SHARE_TIERS.has(q);
const SHARED = new Map<string, { set: BuiltSet; nodes: N[]; sig: string; slot: Map<N, number> }>();
let sigWarned = false;
/**
 * A roof in the body's color or in its own, a second color or none: one structure all the same (`?vehroof=0`: a set each,
 * which built the paint, glass, chrome and trims again for every combination). The set always has all three paints; which
 * of them a slot draws with is the car's own choice (`tied`).
 */
const ONE_ROOF = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehroof') !== '0'; } catch { return true; } })();
function tied<T extends { array: THREE.Material[]; wheelArray: THREE.Material[]; joined: JoinedSet; joinedFar: JoinedSet | null; bySlot: Record<Slot, THREE.Material> }>(b: T, o: SetOptions): T {
  const second: Slot = o.paint2 === undefined ? 'paint' : 'paint2', roof: Slot = typeof o.roof === 'number' ? 'roof' : o.roof === 'paint2' ? second : 'paint';
  const from = SLOTS.map((s) => SLOTS.indexOf(s === 'roof' ? roof : s === 'paint2' ? second : s)), n = SLOTS.length;
  const pickJ = (j: JoinedSet): JoinedSet => { const at = j.bins.map((_, i) => from[i % n] + (i >= n ? n : 0)); return { mats: j.mats, bins: at.map((i) => j.bins[i]), looks: at.map((i) => j.looks[i]) }; };
  return { ...b, array: from.map((i) => b.array[i]), wheelArray: from.map((i) => b.wheelArray[i]), joined: pickJ(b.joined), joinedFar: b.joinedFar && pickJ(b.joinedFar), bySlot: { ...b.bySlot, paint2: b.bySlot[second], roof: b.bySlot[roof] } };
}
/** What shapes the graphs (everything else is a per-car value). The signature check below catches anything missed. */
export function shareKey(q: Quality, o: SetOptions) {
  const sh = o.wear?.shape, wearOn = !!o.wear && (o.wear.age > 0 || o.wear.rust > 0);
  return [q, wearOn, !!o.wear, !!sh, !!sh?.wheel, !!sh?.box, !!sh?.seams?.length, !!sh?.screen, !!o.cabin, o.seeThroughGlass ?? false,
    o.interior !== undefined, ...(ONE_ROOF ? [] : [typeof o.roof === 'number' ? 'own' : o.roof, o.paint2 !== undefined]), o.seat !== undefined].join('|');
}
const matSig = (b: BuiltSet) => [...b.array, ...b.wheelArray].map((m) => `${m.type}${m.transparent ? 't' : ''}`).join(',');
/**
 * A car's materials. With `share` (Vehicle), on SHARE_TIERS, every car of one structure (shareKey) draws with the
 * same material instances, so a new car costs no node builds; its values (paint, dirt, wear, damage, glass, lamps)
 * live in its own store (bind) and reach the shared uniforms per drawn object. Without `share` it is one set per car.
 */
export function createMaterialSet(q: Quality, o: SetOptions & { share?: boolean }): MaterialSet { return runAll(createMaterialSetSteps(q, o)); }
export function* createMaterialSetSteps(q: Quality, o0: SetOptions & { share?: boolean }): Generator<void, MaterialSet> {
  if (!o0.share || !SHARE_TIERS.has(q)) return yield* buildSetSteps(q, o0);
  const o = ONE_ROOF ? { ...o0, paint2: o0.paint2 ?? o0.paint, roof: typeof o0.roof === 'number' ? o0.roof : o0.paint } : o0, own = (m: MaterialSet) => (ONE_ROOF ? tied(m, o0) : m);
  const key = shareKey(q, o), hit = SHARED.get(key);
  // build in record mode: every per-car value gets its slot (the cached set's node for that slot on a hit)
  const r: Rec = { vals: [], nodes: hit?.nodes ?? null, made: [], sig: [] };
  const fresh: BuiltSet = yield* recorded(buildSetSteps(q, o), r);
  yield;
  const sig = `${r.sig.join(',')}|${matSig(fresh)}`;
  let base = hit ?? SHARED.get(key); // (another car of this structure may have finished meanwhile)
  if (!base) {
    base = { set: fresh, nodes: r.made, sig, slot: new Map(r.made.map((n, i) => [n, i])) };
    SHARED.set(key, base);
    for (const m of [...fresh.array, ...fresh.wheelArray, ...fresh.joined.mats, ...(fresh.mismatch ? [fresh.mismatch] : [])]) m.userData.pinBuilds = true;
  } else if (base.sig !== sig) {
    // the key missed a structural difference: this car keeps its own set (correct, just not shared)
    if (!sigWarned) { sigWarned = true; console.warn('[vehicles] material set structure differs within share key', key); }
    fresh.dispose();
    const r2: Rec = { vals: [], nodes: null, made: [], sig: [] };
    rec = r2;
    let mine: BuiltSet;
    try { mine = buildSet(q, o); } finally { rec = null; }
    return own(carView({ set: mine, slot: new Map(r2.made.map((n, i) => [n, i])) }, r2.vals, mine, false));
  }
  // a set another car already draws: staged promotions must not hide its materials (traffic.ts promote)
  if (base.set !== fresh) for (const m of [...base.set.array, ...base.set.wheelArray, ...base.set.joined.mats, ...(base.set.mismatch ? [base.set.mismatch] : [])]) if (m) m.userData.shareReused = true;
  return own(carView(base, r.vals, fresh, base.set !== fresh));
}
/** One car's view of a shared set: the shared materials, handles on its own values. */
function carView(base: { set: BuiltSet; slot: Map<N, number> }, vals: Vals, fresh: BuiltSet, discardFresh: boolean): MaterialSet {
  const h = <T>(n: N): { value: T } => {
    const i = base.slot.get(n);
    if (i === undefined) return n as { value: T }; // a plain uniform (made outside the record): its own value
    return { get value() { return vals[i] as T; }, set value(v: T) { vals[i] = v; } };
  };
  const b = base.set, u = b.u;
  const mu: MatUniforms = {
    dirt: h(u.dirt), wet: h(u.wet), burnt: h(u.burnt), cracked: h(u.cracked), age: h(u.age), rust: h(u.rust), tint: h(u.tint),
    dents: { p: u.dents.p.map((n: N) => h(n)), a: u.dents.a.map((n: N) => h(n)) },
  };
  const panes = Object.fromEntries(Object.entries(b.panes).map(([k, p]) => [k, { cracked: h(p.cracked), broken: h(p.broken), hit: h(p.hit) }])) as MaterialSet['panes'];
  const lamps = Object.fromEntries(Object.entries(b.lamps).map(([k, n]) => [k, h(n)])) as MaterialSet['lamps'];
  const paint = h<THREE.Color>(b.paintBase), cavOn = h<number>(b.cav.on), cavTex = h<THREE.Texture>(b.cav.tex);
  const cavMin = h<THREE.Vector3>(b.cav.min), cavSize = h<THREE.Vector3>(b.cav.size), cavOff = h<number>(b.cav.off);
  const mis = b.mismatch ? h<THREE.Color>((b.mismatch.userData as { base: N }).base) : null;
  if (discardFresh) fresh.dispose(); // this car's rebuild only supplied its values (and its extraPaint)
  return {
    array: b.array, wheelArray: b.wheelArray, joined: b.joined, joinedFar: b.joinedFar, bySlot: b.bySlot, u: mu, panes, lamps, headColor: h<THREE.Color>(b.headColor),
    setPaint(hex: number) { paint.value.setHex(hex); },
    // the car's own field, bound per drawn object (cuTex3D): shared graphs, per-car textures
    setCavity(f: CavityField | null, strength = 1) {
      if (f) { cavTex.value = f.tex; cavMin.value = f.min.clone(); cavSize.value = f.size.clone(); cavOff.value = f.offset; cavOn.value = strength; } else cavOn.value = 0;
    },
    // the set's replacement-panel paint in this car's colour (one per car, as Vehicle uses it); else its own material
    extraPaint: mis ? (hex: number) => { mis.value.setHex(hex); return b.mismatch!; } : fresh.extraPaint,
    dispose() { /* shared materials stay for the next car of this structure */ },
    bind(root: THREE.Object3D) { root.userData.mv = vals; },
  };
}

/** Flat material list for low-cost / instanced use: one standard material per slot, vertex-free. */
export function trafficSlotColor(slot: Slot): number | null {
  switch (slot) {
    case 'chrome': return 0xb8b6b0;
    case 'trim': return 0x1c1d1e;
    case 'rubber': return 0x151515;
    case 'shut': return 0x0a0a09;
    case 'glass': case 'glassF': case 'glassB': case 'glassL': case 'glassR': return 0x101315;
    case 'under': return 0x0d0c0b;
    case 'wood': return 0x6e4426;
    case 'white': return 0xe0ddd4;
    case 'headlamp': return 0xe8e4d8;
    case 'indicator': return 0xd8842a;
    case 'reverse': return 0xd8d6d0;
    case 'gauge': return 0x26292c;
    case 'needle': return 0xd2501a;
    case 'dome': return 0xe6e0d2;
    case 'meter': return 0x1a0806;
    case 'satin': return 0xa9a7a2;
    case 'webbing': return 0x6a5e4a;
    case 'grille': return 0x0a0a0a;
    case 'interior': return 0x171310;
    case 'seat': return 0x4a3828;
    case 'vinyl': return 0x2a2420;
    default: return null; // paint-like (instance colour) or taillamp (instance brake)
  }
}
