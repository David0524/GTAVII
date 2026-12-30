import { VEH_ONE } from './gen/join';
import * as THREE from 'three/webgpu';
import { generate, type GeneratedModel } from './gen/body';
import { addDamageMorphs, damageMorphSteps, stripDamageMorphs, DMG_P, DMG_N } from './gen/morphs';
import { GeoBuilder, rng } from './gen/builder';
import { strHash } from './gen/rng';
import { FLEET_LIVERIES, fleetLiveryIndex } from './brands';
import { unpackModel, type PackedModel } from './geoTransfer';
import type { ModelSpec } from './gen/spec';

export interface Variant {
  seed: number;
  /** Paint as seen: the palette colour with this car's own fade/respray shade (private and trade vehicles). */
  paint: number; metallic: boolean;
  /** The palette colour before the per-car shade: what two cars share when they are "the same colour". */
  paintBase: number;
  vinyl: 'none' | 'full' | 'landau'; vinylColor: number;
  whitewall: boolean; wheelStyle: ModelSpec['wheelStyle'];
  dirt: number;
  wear: Wear;
  /** Seat vinyl colour (dash and door cards take a darker shade). */
  interior: number;
}

/**
 * Age and wear, seeded per car (1974 NYC: fleets ran hard; cabs and trucks dirtiest).
 *   age: sun-faded, chalky paint on the up-facing panels. rust: arch lips and rockers.
 *   mismatch: one replacement panel in another colour or primer. dents: small old dings.
 */
export interface Wear {
  age: number; rust: number;
  mismatch: { part: 'hood' | 'door' | 'trunk'; door: number; color: number } | null;
  dents: number;
}
const PRIMERS = [0x7a7a74, 0x6e3a2a, 0x8a8478, 0x5a5e5a];
let wearEnabled = true;
/** Test/compare switch: false gives factory-clean variants (old dirt, no wear). */
export function setWearEnabled(on: boolean) { wearEnabled = on; }

const VINYLS = [0xe6e1d2, 0x141414, 0x3a281a, 0xb8a684, 0x141414, 0xe6e1d2];

/** A palette colour drifted per car: lightness ±6%, saturation ±10%, hue ±1.5% (sRGB hex in, out). */
const _sc = new THREE.Color();
export function shadeOf(hex: number, h: number): number {
  const u = (k: number) => (((h >>> (k * 8)) & 255) / 255) * 2 - 1; // three independent [-1, 1] draws from one hash
  const hsl = { h: 0, s: 0, l: 0 };
  _sc.setHex(hex, THREE.SRGBColorSpace).getHSL(hsl, THREE.SRGBColorSpace);
  _sc.setHSL((hsl.h + u(0) * 0.015 + 1) % 1, Math.min(1, Math.max(0, hsl.s * (1 + u(1) * 0.1))), Math.min(1, Math.max(0, hsl.l * (1 + u(2) * 0.06))), THREE.SRGBColorSpace);
  return _sc.getHex(THREE.SRGBColorSpace);
}

/** A cab's own yellow: one paint code, but two years of sun, polish and touch-up between one cab and the next. */
export function cabPaint(hex: number, age: number, h: number): number {
  const u = (k: number) => (((h >>> (k * 8)) & 255) / 255) * 2 - 1, hsl = { h: 0, s: 0, l: 0 };
  _sc.setHex(hex, THREE.SRGBColorSpace).getHSL(hsl, THREE.SRGBColorSpace);
  _sc.setHSL(hsl.h + u(0) * 0.005, Math.max(0, hsl.s * (1 - age * 0.13 + u(1) * 0.04)), Math.max(0, hsl.l * (1 - age * 0.06 + u(2) * 0.1)), THREE.SRGBColorSpace);
  return _sc.getHex(THREE.SRGBColorSpace);
}

/**
 * HDR audit (oversight): body paint base colour at most sRGB 214 per channel (~0.67 linear). Real white and cream car
 * paint sits near 0.6-0.7 linear; the palette's near-whites (sRGB 240) rendered near clip on every face at night.
 * Hue is kept (all three channels scale together).
 */
export const PAINT_MAX_SRGB = 214;
function capPaint(hex: number): number {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255, m = Math.max(r, g, b);
  if (m <= PAINT_MAX_SRGB) return hex;
  const k = PAINT_MAX_SRGB / m;
  return (Math.round(r * k) << 16) | (Math.round(g * k) << 8) | Math.round(b * k);
}
/** Deterministic variant from an integer: paint, trim level, vinyl roof, wheels, grime. */
export function variantOf(spec: ModelSpec, variant: number): Variant {
  const r = rng((variant * 977 + strHash(spec.id)) >>> 0);
  let paint = capPaint(spec.palette[Math.floor(r() * spec.palette.length)]);
  const metallic = r() < spec.metallicChance;
  const car = spec.cls === 'sedan' || spec.cls === 'coupe' || spec.cls === 'compact' || spec.cls === 'wagon';
  const hasVinyl = r() < spec.vinylChance;
  let vinylColor = VINYLS[Math.floor(r() * VINYLS.length)];
  if (Math.abs(vinylColor - paint) < 0x101010) vinylColor = VINYLS[(VINYLS.indexOf(vinylColor) + 1) % VINYLS.length];
  const whitewall = spec.whitewall ? r() < 0.8 : car && r() < 0.1;
  let wheelStyle = spec.wheelStyle;
  if (car && spec.wheelStyle === 'fullcover' && r() < 0.3) wheelStyle = 'hubcap';
  const dirt = spec.cls === 'taxi' ? 0.35 + r() * 0.45 : spec.cls === 'garbage' ? 0.7 + r() * 0.3 : 0.12 + r() * 0.55;
  // wear draws come last so every earlier choice (paint, vinyl, wheels, dirt) is unchanged
  const fleetHard = spec.cls === 'taxi' || ['boxtruck', 'garbage', 'stepvan', 'mail', 'icecream', 'bus', 'van'].includes(spec.cls);
  const kept = spec.cls === 'police' || spec.cls === 'ambulance' || spec.cls === 'fire' || spec.cls === 'ladder';
  const a = r(), b = r(), c = r(), d = r(), e = r();
  let wDirt = dirt, age: number, rust: number;
  if (kept) { age = 0.1 + a * 0.35; rust = b * 0.25; wDirt = Math.max(dirt * 0.7, 0.2); }
  else if (fleetHard) { age = 0.45 + a * 0.5; rust = 0.25 + b * 0.65; wDirt = Math.max(dirt, spec.cls === 'garbage' ? 0.75 : 0.5 + c * 0.35); }
  else { age = a * a * 0.95; rust = Math.max(0, b * b * 1.1 - 0.1) * (0.4 + age); wDirt = Math.min(0.95, dirt * (0.45 + 1.1 * age) + 0.04); } // a new car is washed, an old one is not
  const mismatchChance = kept ? 0 : spec.cls === 'taxi' ? 0.16 : fleetHard ? 0.14 : 0.2 * (0.3 + age);
  const mismatch = d < mismatchChance ? {
    // a whole hood in primer is one worn cab among many (1 in 60), not every fourth patched one
    part: spec.cls === 'taxi' ? (e < 0.1 ? 'hood' : e < 0.4 ? 'trunk' : 'door') : (['door', 'door', 'hood', 'trunk'] as const)[Math.floor(e * 4)],
    door: Math.floor(r() * 4),
    color: r() < 0.55 ? PRIMERS[Math.floor(r() * PRIMERS.length)] : spec.palette[Math.floor(r() * spec.palette.length)],
  } : null;
  const dents = kept ? (c < 0.2 ? 1 : 0) : Math.floor((age + c) * (fleetHard ? 2.2 : 1.6));
  // interior: a period vinyl colour (fleets plain; private cars often matched to the paint)
  const ir = r();
  const pick = (a: number[]) => a[Math.floor(ir * a.length)];
  const PRIVATE = [0x5a1a1a, 0xa8865a, 0x8a5a2e, 0x26402c, 0x2a3c66, 0x1c1a18, 0x6a2a2a, 0xb89a72, 0xd2c8b4];
  const near = (c: number) => PRIVATE.reduce((b, x) => { const d = (h: number) => (((c >> 16) & 255) - ((h >> 16) & 255)) ** 2 + (((c >> 8) & 255) - ((h >> 8) & 255)) ** 2 + ((c & 255) - (h & 255)) ** 2; return d(x) < d(b) ? x : b; }, PRIVATE[0]);
  const interior = spec.cls === 'taxi' ? pick([0x1c1a18, 0xa8865a])
    : spec.cls === 'police' ? pick([0x5a5c5e, 0x2a3a5a])
      : ['bus', 'boxtruck', 'garbage', 'stepvan', 'mail', 'icecream', 'ambulance', 'fire', 'ladder', 'van', 'pickup'].includes(spec.cls) ? pick([0x2a2a2a, 0x4a4a46, 0x3a2e24])
        : r() < 0.4 ? near(paint) : pick(PRIVATE);
  // street variety (oversight audit): no two private cars are quite the same shade in 1974; fade, resprays and
  // dealer batches drift a palette colour a little. Fleet liveries stay exact. Hashed apart from the rng stream
  // above, so every other choice is unchanged.
  const paintBase = paint;
  const LIVERY = ['taxi', 'police', 'bus', 'garbage', 'ambulance', 'fire', 'ladder', 'mail', 'icecream'];
  if (!LIVERY.includes(spec.cls)) paint = shadeOf(paintBase, (variant * 2654435761 + strHash(spec.id) * 40503) >>> 0);
  if (spec.cls === 'taxi') paint = cabPaint(paintBase, age, (variant * 2654435761 + strHash(spec.id) * 40503) >>> 0);
  // a firm that paints its own vans: Moretti's are dark green
  if (spec.cls === 'van' && FLEET_LIVERIES[fleetLiveryIndex(variant)] === 'brand.moretti_sons_wholesale_florists') paint = 0x1f3d2b;
  if (!wearEnabled) return { seed: variant, paint, paintBase, metallic, vinyl: hasVinyl ? (spec.cls === 'coupe' ? 'landau' : 'full') : 'none', vinylColor, whitewall, wheelStyle, dirt, wear: { age: 0, rust: 0, mismatch: null, dents: 0 }, interior };
  return { seed: variant, paint, paintBase, metallic, vinyl: hasVinyl ? (spec.cls === 'coupe' ? 'landau' : 'full') : 'none', vinylColor, whitewall, wheelStyle, dirt: wDirt, wear: { age, rust, mismatch, dents }, interior };
}

/** The small old dings a car starts with, in car space: spawned cars bend their panels, parked cars draw them as relief. */
export function oldDents(spec: ModelSpec, v: Variant, g: { minZ: number; maxZ: number; halfW: number }) {
  return Array.from({ length: v.wear.dents }, (_, k) => {
    // (bits of a small product: every ding of a low-numbered car came out at the least size and depth)
    const f = rng((Math.imul(v.seed + 1, 2654435761) ^ Math.imul(k + 1, 40503) ^ strHash(spec.id)) >>> 0);
    const side = f() < 0.5 ? -1 : 1;
    const z = g.minZ + 0.5 + f() * (g.maxZ - g.minZ - 1.0);
    const y = spec.sillY + 0.05 + f() * Math.max(0.1, spec.beltY - spec.sillY - 0.1);
    return { x: side * g.halfW, y, z, amount: 0.012 + f() * 0.025, radius: 0.16 + f() * 0.14, seed: v.seed * 13.1 + k * 3.3 };
  });
}

export interface ModelAsset {
  spec: ModelSpec;
  lod0: GeneratedModel;
  lod1: GeneratedModel;
  /** Box impostor (paint / glass / rubber / paint2 slots). */
  lod2: THREE.BufferGeometry;
}

const cache = new Map<string, ModelAsset>();

const assetKey = (spec: ModelSpec, v: Pick<Variant, 'vinyl' | 'whitewall' | 'wheelStyle'>) => `${spec.id}|${v.vinyl}|${v.whitewall ? 1 : 0}|${v.wheelStyle}`;
/** Whether getAsset would return a cached asset (no generation this frame). */
export function hasAsset(spec: ModelSpec, v: Pick<Variant, 'vinyl' | 'whitewall' | 'wheelStyle'>) { return cache.has(assetKey(spec, v)); }
/** Geometry depends only on the trim options, not on paint, so it is shared across variants. */
export function getAsset(spec: ModelSpec, v: Pick<Variant, 'vinyl' | 'whitewall' | 'wheelStyle'>): ModelAsset {
  const key = assetKey(spec, v);
  let a = cache.get(key);
  if (a) return a;
  const lod0 = generate(spec, { lod: 0, ...v });
  // no damage morphs here: most assets only feed the instanced traffic and parked renderers (Low heap P0: morphs for
  // every asset held ~40 MB). A physics Vehicle bakes them once per asset (ensureDamageMorphs).
  const lod1 = generate(spec, { lod: 1, ...v }); // keeps the whitewalls: LOD1 must read like LOD0 across the crossfade
  a = { spec, lod0, lod1, lod2: impostor(spec, lod0) };
  cache.set(key, a);
  return a;
}

const morphed = new WeakSet<ModelAsset>();
/** Bake the four damage-zone morphs into the asset's LOD0 panels (once per asset; physics cars only). */
export function ensureDamageMorphs(a: ModelAsset) {
  if (morphed.has(a)) return;
  // a spawn that cannot wait: bake here, synchronously, never through the worker. (Stepping damageMorphBake here
  // hung the page: with a worker it yields 'wait' until the reply, which cannot land while this thread spins;
  // engine P0, a792fd3b5.) A worker job under way is dropped (its reply is ignored), and a staged generator
  // finds the morphs done.
  const job = morphJobs.get(a);
  if (job) { morphJobs.delete(a); morphJobById.delete(job.id); }
  bakeHere(a);
}
function bakeHere(a: ModelAsset) {
  const l = a.lod0, seed = strHash(a.spec.id) % 97;
  for (const g of panels(l)) addDamageMorphs(g, l, seed);
  morphed.add(a);
}
const baking = new Map<ModelAsset, Generator<void | 'wait', void>>();
/** Worker morph bakes in flight, by asset (assets.ts M| jobs); the generator waits on `done`. */
const morphJobs = new Map<ModelAsset, { id: string; done: boolean }>();
const morphJobById = new Map<string, ModelAsset>();
let morphJobSeq = 0;
/**
 * The same bake for prepared spawns: in the worker where there is one (PERF 9.4 Low: a zone step was 22-30 ms on
 * the main thread, the walk and car-enter spikes), stepped as 'wait' until the zone morphs come back; without a
 * worker, a zone at a time on this thread. The spawn finds the morphs done. A bake under way is shared.
 */
export function damageMorphBake(a: ModelAsset): Generator<void | 'wait', void> {
  const cur = baking.get(a);
  if (cur) return cur;
  const w = heroWorker();
  const it = (function* (): Generator<void | 'wait', void> {
    try {
      if (morphed.has(a)) return;
      const l = a.lod0, seed = strHash(a.spec.id) % 97;
      if (w) {
        let job = morphJobs.get(a);
        if (!job) {
          job = { id: `M|${++morphJobSeq}`, done: false };
          morphJobs.set(a, job); morphJobById.set(job.id, a);
          const geos = panels(l).map((g) => ({
            position: (g.getAttribute('position').array as Float32Array).slice(),
            normal: (g.getAttribute('normal').array as Float32Array).slice(),
            index: g.index ? (g.index.array as Uint16Array | Uint32Array).slice() : null,
          }));
          w.postMessage({ key: job.id, morphs: { geos, e: { minZ: l.minZ, maxZ: l.maxZ, halfW: l.halfW, height: l.height }, seed } }, geos.flatMap((x) => [x.position.buffer, x.normal.buffer, ...(x.index ? [x.index.buffer] : [])]));
        }
        while (!job.done && morphJobs.get(a) === job && !morphed.has(a)) yield 'wait';
        if (morphed.has(a)) return;
        if (job.done) return; // morphArrived set them (and marked the asset)
        // the job was dropped (worker error): bake here, a zone a step
      }
      for (const g of panels(l)) yield* damageMorphSteps(g, l, seed);
      morphed.add(a);
    } finally { baking.delete(a); }
  })();
  baking.set(a, it);
  return it;
}
function morphArrived(key: string, morphs?: { p: Float32Array[]; n: Float32Array[] }[], error?: string) {
  const a = morphJobById.get(key); if (!a) return;
  morphJobById.delete(key);
  const job = morphJobs.get(a);
  if (!job || job.id !== key) return; // superseded (baked here meanwhile)
  morphJobs.delete(a);
  if (error || !morphs || morphed.has(a)) { if (error) console.warn('[vehicles] morph worker', error); return; }
  const ps = panels(a.lod0);
  ps.forEach((g, i) => {
    const m = morphs[i]; if (!m) return;
    m.p.forEach((arr, k) => g.setAttribute(DMG_P[k], new THREE.BufferAttribute(arr, 3)));
    m.n.forEach((arr, k) => g.setAttribute(DMG_N[k], new THREE.BufferAttribute(arr, 3)));
  });
  morphed.add(a);
  job.done = true;
}
const panels = (l: GeneratedModel) => [l.body, l.hood, l.bumperF, l.bumperR, ...l.doors.map((d) => d.geo), l.trunkLid?.geo ?? null].filter((g): g is THREE.BufferGeometry => !!g);

// ---- who holds the morphed meshes: an asset's zone morphs (and a hero mesh's GPU copy) live only while a car uses them
const holds = new Map<object, number>();
/** A physics car takes the asset: bakes its damage morphs if needed and counts the car. Pair with releaseAsset. */
export function holdAsset(a: ModelAsset) { idle.delete(a); ensureDamageMorphs(a); holds.set(a, (holds.get(a) ?? 0) + 1); }
/** Unheld assets whose morphs are kept a while, oldest first: a car demoted to traffic and promoted again (or the next
 * car of the same trim) does not bake them again (~40-80 ms on Low). ~1.5 MB each. */
const idle = new Set<ModelAsset>();
let IDLE_KEEP = 4;
function stripMorphs(a: ModelAsset) {
  idle.delete(a);
  if (!morphed.has(a)) return;
  morphed.delete(a);
  for (const g of panels(a.lod0)) stripDamageMorphs(g);
}
/**
 * The car is gone. When no car holds the asset, its zone morphs are dropped (the morph arrays and three's morph
 * texture) and the panels' GPU copies freed, after the IDLE_KEEP most recent ones: the next car of this trim bakes
 * them again (Low heap: the warm-up spawns every model, and their morphs alone held ~45 MB).
 */
export function releaseAsset(a: ModelAsset) {
  const n = (holds.get(a) ?? 0) - 1;
  if (n > 0) { holds.set(a, n); return; }
  holds.delete(a);
  if (!morphed.has(a)) return;
  idle.add(a);
  if (idle.size > IDLE_KEEP) stripMorphs(idle.values().next().value!);
}
/** Drop the kept morphs of every asset no car holds now (the warm-up's disposer: its cars are not coming back). */
export function releaseIdleAssets(keep = 0) { while (idle.size > keep) stripMorphs(idle.values().next().value!); }
/**
 * Hero meshes no car shows, oldest first (key → model). Beyond HERO_KEEP they leave heroCache and their GPU copies
 * are freed; a car that wants one again has it rebuilt in the worker. PERF Low heap diff (3a883d02 vs a5b2c0c8):
 * heroCache kept every prepared car's hero model to the end of the route (+29 MB).
 */
const heroIdle = new Map<string, GeneratedModel>();
const heroKeyOf = new WeakMap<GeneratedModel, string>();
let HERO_KEEP = 8;
/**
 * PERF 15x: High/Ultra also cap the unshown heroes' bytes (CPU arrays), 64 MB: bytes are what the budget is about and
 * a bus hero is ~4x a coupe's. 0 = count cap only (`?herocap=0`, and Low/Medium).
 */
let HERO_BYTES = 0;
const HEROCAP = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('herocap') !== '0'; } catch { return true; } })();
const heroBytesOf = new WeakMap<GeneratedModel, number>();
let heroIdleBytes = 0;
function bytesOf(g: GeneratedModel): number {
  let b = heroBytesOf.get(g);
  if (b === undefined) {
    b = 0;
    for (const x of geosOf(g)) {
      const seen = new Set<unknown>();
      for (const a of Object.values(x.attributes)) { const arr = (a as THREE.BufferAttribute).array; if (arr && !seen.has(arr)) { seen.add(arr); b += arr.byteLength; } }
      for (const list of Object.values(x.morphAttributes)) for (const a of list) b += (a as THREE.BufferAttribute).array?.byteLength ?? 0;
      b += x.index?.array.byteLength ?? 0;
    }
    heroBytesOf.set(g, b);
  }
  return b;
}
function geosOf(g: GeneratedModel): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const take = (x: unknown) => {
    if (!x || typeof x !== 'object') return;
    if ((x as THREE.BufferGeometry).isBufferGeometry) { out.push(x as THREE.BufferGeometry); return; }
    const geo = (x as { geo?: unknown }).geo; if (geo) take(geo);
  };
  for (const v of Object.values(g)) { if (Array.isArray(v)) v.forEach(take); else take(v); }
  return out;
}
function heroIdleAdd(g: GeneratedModel) {
  const k = heroKeyOf.get(g); if (!k) return;
  if (heroIdle.delete(k)) heroIdleBytes -= bytesOf(g);
  heroIdle.set(k, g); heroIdleBytes += bytesOf(g);
  // (PERF 30-min soak: heroCache 103 MB in 793 GPU buffers) an unshown hero keeps only its CPU arrays: every GPU
  // buffer is freed now, not at eviction, and three uploads them again if a car takes the mesh back (~15 MB, one car
  // at a time through the hero ring). GPU-resident hero memory is then the shown heroes only.
  for (const x of geosOf(g)) x.dispose();
  while (heroIdle.size > HERO_KEEP || (HERO_BYTES > 0 && heroIdleBytes > HERO_BYTES && heroIdle.size > 1)) {
    const [k0, g0] = heroIdle.entries().next().value!;
    heroIdle.delete(k0); heroIdleBytes -= bytesOf(g0);
    if (heroCache.get(k0) === g0) heroCache.delete(k0);
  }
}
function heroCached(key: string, g: GeneratedModel) { heroCache.set(key, g); heroKeyOf.set(g, key); heroIdleAdd(g); }
/**
 * Cache budgets by tier: hero meshes kept unshown (HERO_KEEP) and assets keeping their baked morphs unheld
 * (IDLE_KEEP). Low keeps the fewest (PERF: vehicles caches ≤ 3a883d02's ~73 MB).
 */
export function setVehicleCacheBudget(q: 'low' | 'medium' | 'high' | 'ultra') {
  HERO_KEEP = q === 'low' ? 3 : q === 'medium' ? 4 : 8;
  HERO_BYTES = HEROCAP && (q === 'high' || q === 'ultra') ? 64 * 1024 * 1024 : 0;
  IDLE_KEEP = q === 'low' ? 2 : 4;
  while (idle.size > IDLE_KEEP) stripMorphs(idle.values().next().value!);
  const any = heroIdle.values().next().value; if (any) heroIdleAdd(any); // trims to the new budget
}
/** Hero meshes in the cache, and how many no car shows (tests and the heap report). */
export function heroCacheSize() { return { cached: heroCache.size, idle: heroIdle.size }; }
/** Bytes (CPU arrays) the unshown hero meshes keep (tests and the heap report). */
export function heroIdleBytesNow() { return heroIdleBytes; }
/** A car shows this hero mesh. Pair with releaseHero. */
export function holdHero(g: GeneratedModel) { const k = heroKeyOf.get(g); if (k && heroIdle.delete(k)) heroIdleBytes -= bytesOf(g); holds.set(g, (holds.get(g) ?? 0) + 1); }
/** No car shows the hero mesh any more: free its GPU copy and three's morph texture (the mesh stays cached for reuse). */
export function releaseHero(g: GeneratedModel) {
  const n = (holds.get(g) ?? 0) - 1;
  if (n > 0) { holds.set(g, n); return; }
  holds.delete(g);
  heroIdleAdd(g); // frees every GPU buffer (panels included)
}
/** Cars holding the asset (tests and the heap report). */
export function assetHolds(a: ModelAsset) { return holds.get(a) ?? 0; }
export function hasDamageMorphs(a: ModelAsset) { return morphed.has(a); }

const heroCache = new Map<string, GeneratedModel>();
type TrimKey = Pick<Variant, 'vinyl' | 'whitewall' | 'wheelStyle'>;
let heroDensity = 1;
/** Hero mesh density: 1 standard, 2 close-up tier (ultra quality; photo mode / cutscenes). New hero meshes only. */
export function setHeroDensity(n: 1 | 2) { heroDensity = n; }
/** The reference cars' close-up detail on hero meshes (High and Ultra). */
let heroPhoto = false;
export function setHeroPhoto(on: boolean) { heroPhoto = on; }
export function heroDensityLevel() { return heroDensity; }
/** Which hero mesh: 'near' the tier's full mesh for the car beside you, 'mid' the same at standard density, 'street' the lean one for traffic beside the camera. */
export type HeroDetail = 'near' | 'mid' | 'street';
const heroBuild = (d: HeroDetail) => ({ heroSub: d === 'near' ? heroDensity : d === 'mid' ? 1 : 0, photo: heroPhoto, lean: d === 'street' });
const heroKey = (spec: ModelSpec, v: TrimKey, d: HeroDetail) => { const b = heroBuild(d); return `${spec.id}|${v.vinyl}|${v.whitewall ? 1 : 0}|${v.wheelStyle}|h${b.heroSub}${b.photo && spec.photo ? 'p' : ''}`; };

// ---- worker pipeline: hero meshes are built off the main thread, never during a frame
let worker: Worker | null | undefined;
const pending = new Map<string, Promise<GeneratedModel>>();
const waiters = new Map<string, { resolve: (g: GeneratedModel) => void; reject: (e: unknown) => void }>();
/** Worker generation times (ms), for the budget report. */
export const heroGenTimes: number[] = [];
export function heroWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = typeof Worker !== 'undefined' ? new Worker(new URL('./heroWorker.ts', import.meta.url), { type: 'module' }) : null;
    worker?.addEventListener('message', (e: MessageEvent<{ key: string; packed?: PackedModel; packed1?: PackedModel; ms?: number; error?: string }>) => {
      if (e.data.key.startsWith('A|')) { assetArrived(e.data.key.slice(2), e.data.packed, e.data.packed1, e.data.error); return; }
      if (e.data.key.startsWith('M|')) { morphArrived(e.data.key, (e.data as { morphs?: { p: Float32Array[]; n: Float32Array[] }[] }).morphs, e.data.error); return; }
      const w = waiters.get(e.data.key); if (!w) return;
      waiters.delete(e.data.key);
      if (e.data.error || !e.data.packed) { pending.delete(e.data.key); w.reject(e.data.error); return; }
      const g = unpackModel(e.data.packed);
      pending.delete(e.data.key);
      heroCached(e.data.key, g);
      if (e.data.ms) heroGenTimes.push(e.data.ms);
      w.resolve(g);
    });
  } catch { worker = null; }
  return worker;
}
// ---- physics-car assets off the main thread: LOD0 (damage morphs baked) + LOD1 from the worker, so a car the player
// walks up to (prepare) is not generated and baked on a frame (PERF 9.3.1 Low: a 144 ms walk frame, builder make/build)
const assetWaits = new Map<string, { spec: ModelSpec; p: Promise<ModelAsset>; resolve: (a: ModelAsset) => void; reject: (e: unknown) => void }>();
function assetArrived(key: string, p0?: PackedModel, p1?: PackedModel, error?: string) {
  const w = assetWaits.get(key); if (!w) return;
  assetWaits.delete(key);
  const have = cache.get(key);
  if (have) { w.resolve(have); return; } // generated here meanwhile (a spawn that could not wait)
  if (error || !p0 || !p1) { w.reject(error ?? 'no asset'); return; }
  const lod0 = unpackModel(p0), lod1 = unpackModel(p1);
  const a: ModelAsset = { spec: w.spec, lod0, lod1, lod2: impostor(w.spec, lod0) };
  cache.set(key, a);
  // morphs came baked: unheld until a car takes it, so it joins the kept-morphs LRU like a released asset
  morphed.add(a); idle.add(a);
  if (idle.size > IDLE_KEEP) stripMorphs(idle.values().next().value!);
  w.resolve(a);
}
/**
 * The asset with its damage morphs, built in the worker (no frame cost but the unpack); resolves at once when it
 * is cached. Without a worker it is generated in an idle callback.
 */
export function requestAsset(spec: ModelSpec, v: Pick<Variant, 'vinyl' | 'whitewall' | 'wheelStyle'>): Promise<ModelAsset> {
  const key = assetKey(spec, v);
  const have = cache.get(key);
  if (have) return Promise.resolve(have);
  const cur = assetWaits.get(key);
  if (cur) return cur.p;
  let resolve!: (a: ModelAsset) => void, reject!: (e: unknown) => void;
  const p = new Promise<ModelAsset>((res, rej) => { resolve = res; reject = rej; });
  const w = heroWorker();
  if (w) {
    assetWaits.set(key, { spec, p, resolve, reject });
    w.postMessage({ key: 'A|' + key, specId: spec.id, v: { vinyl: v.vinyl, whitewall: v.whitewall, wheelStyle: v.wheelStyle }, asset: true });
  } else {
    const run = () => { try { resolve(getAsset(spec, v)); } catch (e) { reject(e); } };
    const ric = (globalThis as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback;
    if (ric) ric(run); else setTimeout(run, 0);
  }
  return p;
}

/** The hero mesh if it has been built, else null (and nothing is generated). */
export function heroModelIfReady(spec: ModelSpec, v: TrimKey, d: HeroDetail = 'near'): GeneratedModel | null { return heroCache.get(heroKey(spec, v, d)) ?? null; }
/**
 * Build the hero mesh in the background: in a Web Worker where available, otherwise in an idle
 * callback. Call at spawn / when a car approaches; promote it (setHero) once the promise resolves.
 */
export function requestHeroModel(spec: ModelSpec, v: TrimKey, d: HeroDetail = 'near'): Promise<GeneratedModel> {
  const key = heroKey(spec, v, d);
  const have = heroCache.get(key);
  if (have) return Promise.resolve(have);
  let p = pending.get(key);
  if (p) return p;
  const w = heroWorker();
  p = new Promise<GeneratedModel>((resolve, reject) => {
    if (w) { waiters.set(key, { resolve, reject }); w.postMessage({ key, specId: spec.id, v: { vinyl: v.vinyl, whitewall: v.whitewall, wheelStyle: v.wheelStyle }, ...heroBuild(d), join: VEH_ONE }); }
    else {
      const run = () => { pending.delete(key); try { resolve(getHeroModel(spec, v, d)); } catch (e) { reject(e); } };
      const ric = (globalThis as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback;
      if (ric) ric(run); else setTimeout(run, 0);
    }
  });
  pending.set(key, p);
  return p;
}

/** Hero LOD0, generated synchronously on this thread (tools / tests; the game uses requestHeroModel). */
export function getHeroModel(spec: ModelSpec, v: TrimKey, d: HeroDetail = 'near'): GeneratedModel {
  const key = heroKey(spec, v, d);
  let g = heroCache.get(key);
  if (g) return g;
  g = generate(spec, { lod: 0, hero: true, ...heroBuild(d), ...v });
  if (d !== 'street') for (const bg of [g.body, g.hood, g.bumperF, g.bumperR, ...g.doors.map((q) => q.geo), g.trunkLid?.geo ?? null]) if (bg) addDamageMorphs(bg, g, strHash(spec.id) % 97);
  heroCached(key, g);
  return g;
}

function impostor(spec: ModelSpec, g: GeneratedModel): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const zc = (z0: number, z1: number) => (z0 + z1) / 2;
  const mid = spec.sF + spec.wheelbase / 2;
  const cabEnd = spec.L - mid;
  b.box('paint', 0, (spec.sillY + spec.beltY) / 2, zc(g.minZ, cabEnd), g.halfW * 2, spec.beltY - spec.sillY, cabEnd - g.minZ);
  const gh = spec.gh;
  b.box('glass', 0, (spec.beltY + gh.roofY) / 2, zc(gh.sA0 - mid, gh.sC0 - mid) + 0.1, gh.roofHalfW * 2 + 0.1, gh.roofY - spec.beltY, (gh.sC0 + gh.sC1) / 2 - (gh.sA0 + gh.sA1) / 2);
  for (const c of (spec.cargo ?? []).filter((k) => !k.dressing)) b.box(c.slot === 'paint' ? 'paint' : 'paint2', 0, (c.y0 + c.y1) / 2, zc(c.s0 - mid, c.s1 - mid), c.hw * 2, c.y1 - c.y0, c.s1 - c.s0);
  for (const w of g.wheels) b.box('rubber', w.x, w.r, w.z, spec.tireW, w.r * 2, w.r * 2);
  return b.build();
}

export function clearAssetCache() {
  for (const a of cache.values()) {
    for (const g of [a.lod0, a.lod1]) { g.body.dispose(); g.hood?.dispose(); g.wheelR.dispose(); g.wheelL.dispose(); g.beacon?.dispose(); }
    a.lod2.dispose();
  }
  cache.clear();
}
