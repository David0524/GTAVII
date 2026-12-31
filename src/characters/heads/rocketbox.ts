/**
 * Rocketbox heads (MIT; docs/CHARACTER_SOURCES.md §6) on our parametric bodies.
 *   - Leads: altered heads built from appearance sheets (tools/characters/rb_leads.json).
 *   - Near ring (Medium and above): a pool matched to each pedestrian's sex, age, ancestry,
 *     tone and hair, tinted to the template's tone so the hand-off to the instanced LOD is quiet,
 *     never repeated within a view.
 *   - Far crowd and Low keep our generated heads.
 * One draw per head (face skin and hair/lash cards share one material), so a character is
 * 2 draws: main (body, clothes) + head.
 */
import { own, ownTexture, smoothPixel, type Look } from '../render/perObject';
import { releaseAfterUpload } from '../render/releaseTexture';
import { fastTangentsSteps } from '../render/tangents';
import { SLICE_MS, runToEnd } from '../slice';
import * as THREE from 'three/webgpu';
import { mx_noise_float, fwidth, positionGeometry, varying, vec4, frontFacing, screenCoordinate, fract, sin, step, texture, uv, attribute, float, vec2, vec3, normalMap, normalView, positionViewDirection, reflect, pow, max, mix, dot, smoothstep, parallaxUV } from 'three/tsl';
import { SkinNodeMaterial, catchDir, catchSize, updateCatchLight } from '../render/skinLighting';
import { readContainer, formatReady } from '../format';
import type { GeoArrays } from '../build/MeshBuilder';
import { DEEP_SKIN, DEEP_SPEC, hairMaterial, hairStrands } from '../render/materials';
import { strandTangentsSteps } from '../render/meshes';
import { eyeIsland, eyeColour } from './eyeUV';
import { JOINT_INDEX as JI } from '../rig';
import type { Appearance } from '../body/appearance';

export interface HeadTag { sex: 0 | 1; age: [number, number]; anc: [number, number, number]; hair: 'short' | 'long' | 'curly' | 'bald' | 'tied' }
export interface HeadIndexEntry { id: string; source: string; bytes: number; tag: HeadTag | null; skinRGB: number[]; lead: string | null; ownHair?: boolean; /** maps also shipped as KTX2 (tools/characters/ktx2.ts) */ ktx2?: string[]; /** lighter LOD of another head: textures are that head's */ tex?: string; lodOf?: string; /** maps shipped as KTX2 quality tiers (<tex>_<m>.{512,1024,2048}.ktx2 + .json, tools/characters/head-ktx2.ts) */ tiers?: string[] }
export interface HeadAsset {
  id: string;
  meta: { bbox: { min: number[]; max: number[] }; skinIdx: number; cardIdx: number; skinRGB: number[]; neckRGB: number[]; neckMinY: number; neckRing?: number[]; face?: { /** where the arms of glasses run, right and left: head-space points from beside the eye to the top of the ear */ arms?: number[][][]; browZ: number; hx: number; zmin: number; zmax: number; /** crown to chin (m, head space): pool heads only, for fitHead's size */ tall?: number }; landmarks: Record<string, number[]>; tag: HeadTag | null; lead: string | null };
  pos: Float32Array; nrm: Float32Array; uv: Float32Array; sj: Uint16Array; sw: Float32Array; kind: Float32Array; idx: Uint16Array | Uint32Array;
  /** ICT heads: per-vertex scalp-hair weight (0..255) for the runtime coil shells. */
  hair?: Uint8Array;
  /** ICT heads: per-vertex brow weight (0..255) for the brow shells. */
  brow?: Uint8Array;
  color: THREE.Texture; normal: THREE.Texture; opacity: THREE.Texture | null;
  bytes: number;
}

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toLin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

/* ---- head lifetimes (perf soak, 30 min: 70 MB of head arrays, and evicted heads' maps were never disposed) ----
 * Characters hold the library heads they draw (acquireHead/releaseHead). A head the LRU evicts is retired: its maps are
 * disposed once no character holds it, after a grace period (a near-ped build in flight may still be on its way to the
 * scene with it). A disposed head must not be drawn again: headLive() says whether it still can be. */
const owned = new WeakSet<HeadAsset>(), dead = new WeakSet<HeadAsset>(), retired = new WeakSet<HeadAsset>();
const headRefs = new Map<HeadAsset, number>(), retireTimers = new Map<HeadAsset, ReturnType<typeof setTimeout>>();
export const headStats = { retired: 0, disposed: 0, held: () => headRefs.size };
const RETIRE_GRACE_MS = 15000;
export const headLive = (a: HeadAsset) => !dead.has(a);
export function acquireHead(a: HeadAsset) {
  if (!owned.has(a)) return; // (warm-up placeholders and other copies)
  const t = retireTimers.get(a); if (t !== undefined) { clearTimeout(t); retireTimers.delete(a); }
  headRefs.set(a, (headRefs.get(a) ?? 0) + 1);
}
export function releaseHead(a: HeadAsset) {
  if (!owned.has(a) || !headRefs.has(a)) return;
  const n = headRefs.get(a)! - 1;
  if (n > 0) { headRefs.set(a, n); return; }
  headRefs.delete(a);
  if (retired.has(a)) scheduleDispose(a);
}
function retireHead(a: HeadAsset) { if (retired.has(a)) return; retired.add(a); headStats.retired++; if (!headRefs.has(a)) scheduleDispose(a); }
function scheduleDispose(a: HeadAsset) {
  if (retireTimers.has(a) || dead.has(a)) return;
  retireTimers.set(a, setTimeout(() => {
    retireTimers.delete(a);
    if (headRefs.has(a) || dead.has(a)) return;
    dead.add(a); headStats.disposed++;
    a.color.dispose(); a.normal.dispose(); a.opacity?.dispose();
  }, RETIRE_GRACE_MS));
}

/** pool heads nobody gets: they do not clearly read as grown adults at a glance (oversight's rule: 25 or older, and looks it). All 31 were
 *  looked at side by side on 24 December: smooth, full-lipped, narrow-jawed faces are out, and what stays shows its years (lines, a beard,
 *  a heavy jaw): Female 02, 09; Male 03, 04, 05, 12, 13, 15, 17, 20. The passers-by of tools/faces/pool.py take their place */
const POOL_OUT = new Set([...[1, 3, 4, 5, 7, 8, 11, 12, 13, 14, 15, 17].map((n) => `Female_Adult_${String(n).padStart(2, '0')}`), 'Female_Party_01',
  ...[1, 2, 6, 8, 9, 10, 11, 16].map((n) => `Male_Adult_${String(n).padStart(2, '0')}`)]);
export class HeadLibrary {
  /** called with each head the LRU evicts (the factory drops its own references to it) */
  onEvict: ((a: HeadAsset) => void) | null = null;
  /** is the cut this person would wear on a common head loaded? asks for it when not (the factory sets this; none on Low) */
  cutReady: ((app: Appearance) => boolean) | null = null;
  /** set (Low): whose own hair can grow on a common head gets only such a head, and waits for the hair if need be */
  grows: ((app: Appearance) => boolean) | null = null;
  private cache = new Map<string, Promise<HeadAsset>>();
  index: HeadIndexEntry[] = [];
  /** tiered: loads a KTX2 tier set by quality (src/render/Textures.ts loadTexture); maps without tiers keep the old path */
  constructor(private base: string, private ktx2: { loadAsync(url: string): Promise<THREE.Texture> } | null = null, private tiered: ((urlBase: string) => Promise<THREE.Texture>) | null = null, private o: { /** maps at half their size (Low) */ half?: boolean; /** how many heads stay loaded */ cap?: number } = {}) {}
  async init() {
    try { this.index = (await (await fetch(this.base + 'index.json')).json()).heads; } catch { this.index = []; }
    return this;
  }
  get pool() { return this.index.filter((h) => !h.lead && h.tag && !POOL_OUT.has(h.id)); }
  lead(name: string) { return this.index.find((h) => h.lead === name) ?? null; }
  /** LRU cap on cached assets (perf soak: the unbounded cache held 68 MB of head/hair arrays by 30 min; 20 > Ultra's 14-ped near ring). Leads are pinned. An
   *  evicted asset a live ped still draws stays alive through that ped and goes with it; the next request reloads it. */
  static CAP = (() => { const v = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('headcache')) : NaN; return Number.isFinite(v) && v > 0 ? v : 20; })();
  load(id: string): Promise<HeadAsset> {
    let p = this.cache.get(id);
    if (p) { this.cache.delete(id); this.cache.set(id, p); return p; } // most recent last
    const e = this.index.find((h) => h.id === id);
    const tierMaps = this.tiered ? this.index.find((h) => h.id === (e?.tex ?? id))?.tiers ?? [] : [];
    p = loadHead(this.base, id, this.ktx2 ? (e?.ktx2 ?? []) : [], this.ktx2, e?.tex, tierMaps, this.tiered, this.o.half);
    this.cache.set(id, p);
    p.catch(() => { if (this.cache.get(id) === p) this.cache.delete(id); }); // a failed load is retried, not cached
    let n = 0; for (const k of this.cache.keys()) if (!this.isLead(k)) n++;
    for (const k of this.cache.keys()) {
      if (n <= (this.o.cap ?? HeadLibrary.CAP)) break;
      if (k !== id && !this.isLead(k)) { const ev = this.cache.get(k)!; this.cache.delete(k); n--; ev.then((a) => { this.onEvict?.(a); retireHead(a); }, () => undefined); }
    }
    return p;
  }
  /** drops every cached head (leads too): each one's maps go once no character holds it (the Low cine library, releaseCine) */
  releaseAll() { const ps = [...this.cache.values()]; this.cache.clear(); for (const p of ps) p.then((a) => { this.onEvict?.(a); retireHead(a); }, () => undefined); }
  /** the lighter LOD of a head when one is indexed (lead_delphine_l1), else the head */
  lod1(id: string) { return this.index.find((h) => h.lodOf === id)?.id ?? id; }
  /** pinned: the three playable leads' heads. Not the cast's baked identities (lead_cast_*): pinned too, all ~34 of them
   *  (~1.35 MB of arrays each, plus their maps) stayed loaded for the session once met (perf soak: 70 MB at 30 min) */
  private isLead(id: string) { const l = this.index.find((h) => h.id === id)?.lead; return !!l && !l.startsWith('lead_cast_'); }
  /**
   * Best pool head for a generated appearance: same sex; age band; ancestry close (the pool is
   * thin for darker skin, so a poor match returns null and the person keeps our head rather than
   * being given a face that doesn't fit); tone close enough that a ≤ 25% tint matches it.
   */
  /** loose: wider gates (a cast member's fallback: a pool face a little off in age or tone beats our generated head) */
  /** A head for anybody: a fair match, a loose one, else the nearest of the same sex and age group (its colour drawn further to the body's: fitTint). Null only while
   *  the hair for it is on its way, or with no library: then wait, or draw the far body; the generated head is nobody's face any more (oversight, 31 Dec).
   *  exclude: never these; others: rather not these (somebody near wears one) */
  always(app: Appearance, exclude: Iterable<string>, others: Iterable<string> = []): string | null {
    const no = new Set(exclude), all = new Set([...no, ...others]);
    return this.pick(app, all) ?? this.pick(app, no) ?? this.pick(app, no, true) ?? this.pick(app, no, 'nearest');
  }
  pick(app: Appearance, exclude: Set<string>, loose: boolean | 'nearest' = false): string | null {
    const sex = app.sex >= 0.5 ? 1 : 0;
    const m = app.body.macro as unknown as { african: number; asian: number; caucasian: number };
    const s = m.african + m.asian + m.caucasian || 1;
    const anc = [m.african / s, m.asian / s, m.caucasian / s];
    const tone = hexRGB(app.skin.tone).map(toLin);
    const grows = !!this.grows?.(app); let best: string | null = null, bestScore = Infinity;
    for (const h of this.pool) {
      const t = h.tag!;
      if (t.sex !== sex || exclude.has(h.id) || (!h.ownHair && grows)) continue;
      // heads with their own scalp hair (ICT pool) grow shells: close crops, afros, bald only, and
      // only the hair their weights were baked for (a 'bald' head holds a fringe, an afro head a full scalp)
      // every other style grows as a cut on the same scalp (face/groom.ts), once that cut is here: until then the head is not offered,
      // so nobody is ever seen without their hair
      const shell = SHELL_STYLES.has(app.hair.style), cut = h.ownHair && !shell;
      if (h.ownHair && (shell ? hairCat(app.hair.style) !== t.hair : !this.cutReady?.(app))) continue;
      const ageGap = app.age < t.age[0] ? t.age[0] - app.age : app.age > t.age[1] ? app.age - t.age[1] : 0;
      const ancGap = Math.abs(anc[0] - t.anc[0]) + Math.abs(anc[1] - t.anc[1]) + Math.abs(anc[2] - t.anc[2]);
      const hl = h.skinRGB.map(toLin);
      const toneRatio = Math.max(...[0, 1, 2].map((i) => Math.abs(Math.log((tone[i] + 0.01) / (hl[i] + 0.01)))));
      // gate on what the player will see: the head's skin after the clamped tint vs the body's
      // tone, in CIELAB (an RGB ratio let hue/chroma breaks through on darker heads)
      const tint = loose === 'nearest' ? fitTint(h, app.skin.tone) : tintFor(h, app.skin.tone), tinted = hl.map((c, i) => c * tint[i]);
      const dE = labDist(tinted, tone);
      if (loose === 'nearest' ? ageGap > 25 : ancGap > (loose ? 0.8 : 0.6) || dE > (loose ? 12 : 7) || ageGap > (loose ? 25 : 15)) continue;
      const hairGap = cut || hairCat(app.hair.style) === t.hair ? 0 : 0.3;
      const score = ancGap * 2 + toneRatio * 2 + ageGap / 10 + hairGap + (loose === 'nearest' ? dE / 1.5 : 0);
      if (score < bestScore) { bestScore = score; best = h.id; }
    }
    return best;
  }
}

/** tintFor, and past its limits where a head was taken as the nearest one: the face must have the body's colour */
export function fitTint(h: HeadAsset | HeadIndexEntry, targetHex: string): [number, number, number] {
  const t = tintFor(h, targetHex), src = ('meta' in h ? h.meta.skinRGB : h.skinRGB).map(toLin), dst = hexRGB(targetHex).map(toLin);
  return labDist(src.map((c, i) => c * t[i]), dst) > 7 ? tintFor(h, targetHex, 0.35, 2.6) : t;
}
/** hairstyles the scalp-shell hair (scalpHair.ts) can show */
export const SHELL_STYLES = new Set(['afro', 'afroShort', 'buzz', 'bald']);
const hexRGB = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** CIE76 distance between two linear-sRGB colours (0..1). */
function labDist(a: number[], b: number[]) {
  const lab = (c: number[]) => {
    const x = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047, y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883;
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  };
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
function hairCat(style: string): HeadTag['hair'] {
  if (style === 'bald' || style === 'buzz') return 'bald';
  if (/afro|curly|setCurls/.test(style)) return 'curly';
  if (/ponytail|braid|updo/.test(style)) return 'tied';
  if (/long|bob|flip|shag|feathered/.test(style)) return 'long';
  return 'short';
}

const topoCache = new Map<string, Promise<Map<string, ArrayBufferView>>>();
function sharedTopo(base: string, id: string) {
  let p = topoCache.get(base + id);
  if (!p) { p = fetch(`${base}${id}.bin`).then((r) => r.arrayBuffer()).then((b) => readContainer(b).blobs); topoCache.set(base + id, p); }
  return p;
}
/**
 * Vertex normals from quantised positions: area-weighted face normals, averaged over every vertex at
 * the same position (UV seams split vertices; their normals must agree or the seam shows).
 */
function seamNormals(qp: Uint16Array, idx: ArrayLike<number>, ext: number[]) {
  const n = qp.length / 3, acc = new Float64Array(n * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    // positions are quantised per axis over the bbox: scale back to metres' proportions
    const e1 = [(qp[b] - qp[a]) * ext[0], (qp[b + 1] - qp[a + 1]) * ext[1], (qp[b + 2] - qp[a + 2]) * ext[2]], e2 = [(qp[c] - qp[a]) * ext[0], (qp[c + 1] - qp[a + 1]) * ext[1], (qp[c + 2] - qp[a + 2]) * ext[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) acc[v + k] += cr[k];
  }
  const key = (v: number) => (qp[v * 3] * 65536 + qp[v * 3 + 1]) * 65536 + qp[v * 3 + 2];
  const sum = new Map<number, [number, number, number]>();
  for (let v = 0; v < n; v++) { const k = key(v), s = sum.get(k); if (s) { s[0] += acc[v * 3]; s[1] += acc[v * 3 + 1]; s[2] += acc[v * 3 + 2]; } else sum.set(k, [acc[v * 3], acc[v * 3 + 1], acc[v * 3 + 2]]); }
  const out = new Int8Array(n * 3);
  for (let v = 0; v < n; v++) { const s = sum.get(key(v))!, l = Math.hypot(s[0], s[1], s[2]) || 1; for (let k = 0; k < 3; k++) out[v * 3 + k] = Math.round((s[k] / l) * 127); }
  return out;
}

/** The two Rocketbox leads' photos are far more orange than the tone written down for them (their sheet's), so the tint started from the
 *  wrong colour and left them orange. Median of the skin in the map itself (Teddy's a little less than
 *  all the way: the full correction left his forehead mauve). */
const SKIN_AS_IS: Record<string, number[]> = { lead_teddy: [199, 137, 93], lead_nick: [203, 150, 115] };
/** Low: a passer-by's 10k triangles as about 5k, the same choice for every head of the shared topology; seams, the neck's edge and every vertex stay where they are */
const thinned = new Map<string, Promise<Uint32Array>>();
async function thin(key: string, pos: Float32Array, uv: Float32Array, idx: ArrayLike<number>, skin: number, tris = 5000): Promise<Uint32Array> {
  let p = thinned.get(key); if (p) return p;
  p = (async () => { const { MeshoptSimplifier: M } = await import('meshoptimizer'); await M.ready; const [a] = M.simplifyWithAttributes(Uint32Array.from({ length: skin }, (_, i) => idx[i]), pos, 3, uv, 2, [0.5, 0.5], null, tris * 3, 0.02, ['LockBorder']); return a; })();
  thinned.set(key, p); return p;
}
/** a picture at half its width and height, a quarter of the memory (Low). Its alpha stays apart from its colour, as a texture's must */
export async function halfTexture(url: string, k = 0.5): Promise<THREE.Texture> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); const blob = await r.blob(), whole = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const img = await createImageBitmap(whole, { resizeWidth: Math.round(whole.width * k), resizeHeight: Math.round(whole.height * k), resizeQuality: 'high', imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); whole.close();
  const t = new THREE.Texture(img); t.flipY = false; t.needsUpdate = true; return t;
}
async function loadHead(base: string, id: string, ktxMaps: string[] = [], ktx: { loadAsync(url: string): Promise<THREE.Texture> } | null = null, tex = id, tierMaps: string[] = [], tiered: ((urlBase: string) => Promise<THREE.Texture>) | null = null, half = false): Promise<HeadAsset> {
  const buf = await (await fetch(`${base}${id}.bin`)).arrayBuffer();
  await formatReady();
  const c = readContainer(buf);
  const meta = c.meta;
  // pool heads (ICT): uv, kind and index live in a shared topology file, fetched once
  const sh = meta.shared ? await sharedTopo(base, meta.shared) : null;
  const B = (k: string) => (c.blobs.get(k) ?? sh?.get(k)) as any;
  const qp = B('pos') as Uint16Array, qn = (B('nrm') as Int8Array | undefined) ?? seamNormals(qp, B('idx'), meta.bbox.min.map((m: number, i: number) => meta.bbox.max[i] - m)), quv = B('uv') as Uint16Array, qsj = B('sj') as Uint8Array, qsw = B('sw') as Uint8Array, kd = B('kind') as Uint8Array;
  const n = qp.length / 3, mn = meta.bbox.min, mx = meta.bbox.max;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uvs = new Float32Array(n * 2), sj = new Uint16Array(n * 4), sw = new Float32Array(n * 4), kind = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    for (let a = 0; a < 3; a++) { pos[v * 3 + a] = mn[a] + (qp[v * 3 + a] / 65535) * (mx[a] - mn[a]); nrm[v * 3 + a] = qn[v * 3 + a] / 127; }
    uvs[v * 2] = quv[v * 2] / 65535; uvs[v * 2 + 1] = quv[v * 2 + 1] / 65535;
    let t = 0; for (let k = 0; k < 4; k++) { sj[v * 4 + k] = qsj[v * 4 + k]; sw[v * 4 + k] = qsw[v * 4 + k] / 255; t += sw[v * 4 + k]; }
    if (t > 0) for (let k = 0; k < 4; k++) sw[v * 4 + k] /= t;
    kind[v] = kd[v];
  }
  let index = B('idx');
  if (half && meta.shared) { const a = await thin(meta.shared, pos, uvs, index, meta.skinIdx), all = new (n > 65535 ? Uint32Array : Uint16Array)(a.length + index.length - meta.skinIdx); all.set(a); all.set(index.subarray(meta.skinIdx), a.length); index = all; meta.skinIdx = a.length; }
  const tl = new THREE.TextureLoader();
  const load = async (f: string, srgb: boolean) => {
    // KTX2 when shipped and a transcoder is up (pre-flipped in the file: flipY stays false)
    const m = /_([a-z])\.webp$/.exec(f)?.[1], name = `head:${f.replace(/\.webp$/, '')}`;
    // KTX2 quality tiers (Low 512, Medium 1024, High/Ultra 2048): compressed on the GPU. The 2048 WebP masters uploaded as
    // RGBA8, ~21 MB a map with mips (9.4 blocker, PERF bd78e2ce). The colour space stays the map's own (the packed _o is
    // read sRGB-decoded, as its WebP was); clamped (the atlas doesn't tile)
    if (tiered && m && tierMaps.includes(m)) {
      try { const t = releaseAfterUpload(await tiered(`${base}${f.replace(/\.webp$/, '')}`)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.name = name; return t; }
      catch (e) { console.warn('characters: KTX2 tier head map failed, WebP', f, e); }
    }
    if (ktx && m && ktxMaps.includes(m)) {
      try { const t = releaseAfterUpload(await ktx.loadAsync(`${base}${f.replace(/\.webp$/, '.ktx2')}`)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.name = name; return t; }
      catch (e) { console.warn('characters: KTX2 head map failed, WebP', f, e); }
    }
    const t = half ? await halfTexture(`${base}${f}`) : await tl.loadAsync(`${base}${f}`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.name = name; return t;
  };
  const [color, normal, opacity] = await Promise.all([load(`${tex}_c.webp`, true), load(`${tex}_n.webp`, false), meta.cardIdx > 0 ? load(`${tex}_o.webp`, true).catch(() => null) : Promise.resolve(null)]); // a missing card map (Nick ships none) must not take down the head
  if (SKIN_AS_IS[id] && !(typeof location !== 'undefined' && location.search.includes('sheettone'))) meta.skinRGB = SKIN_AS_IS[id];
  meta.face = faceOf(pos, kind, meta.landmarks);
  if (meta.face) meta.face.arms = armsOf(pos, kind, meta.landmarks);
  if (!meta.lead) { // (the leads and the cast's own heads are sized by their sheets: body.head)
    const L = meta.landmarks.LEye, R = meta.landmarks.REye, ey = (L[1] + R[1]) / 2, ez = (L[2] + R[2]) / 2, cx = (L[0] + R[0]) / 2; let top = -Infinity, chin = Infinity;
    for (let v = 0; v < n; v++) { if (kind[v]) continue; const y = pos[v * 3 + 1]; if (y > top) top = y; if (Math.abs(pos[v * 3] - cx) < 0.012 && pos[v * 3 + 2] > ez - 0.012 && y > ey - 0.17 && y < chin) chin = y; }
    if (top - chin > 0.15 && top - chin < 0.35) meta.face.tall = top - chin;
  }
  if (!meta.neckRing) meta.neckRing = neckRingOf(meta.landmarks.Neck, pos, kind, index, meta.skinIdx);
  const asset: HeadAsset = { id, meta, pos, nrm, uv: uvs, sj, sw, kind, idx: index, color, normal, opacity, bytes: buf.byteLength, hair: c.blobs.get('hair') as Uint8Array | undefined, brow: c.blobs.get('brow') as Uint8Array | undefined };
  owned.add(asset);
  return asset;
}

/** The arms of glasses lie on the head's own temples (they ran straight to a guess and sank into the skin half way: Marjorie, cast board of 30 December). */
function armsOf(pos: Float32Array, kind: ArrayLike<number>, lm: Record<string, number[]>): number[][][] | undefined {
  const L = lm.LEye, R = lm.REye; if (!L || !R) return undefined; const mx = (L[0] + R[0]) / 2, ey = (L[1] + R[1]) / 2, ez = (L[2] + R[2]) / 2, STEP = 0.01, N = 11;
  return [1, -1].map((s) => {
    const hi = new Float32Array(N), lo = new Float32Array(N); // widest skin by depth: just over the ear, and across its top
    for (let v = 0; v < pos.length / 3; v++) { if (kind[v]) continue; const x = (pos[v * 3] - mx) * s, y = pos[v * 3 + 1] - ey, i = Math.round((ez - pos[v * 3 + 2]) / STEP); if (x <= 0 || i < 0 || i >= N) continue; if (Math.abs(y - 0.012) < 0.007) hi[i] = Math.max(hi[i], x); if (Math.abs(y) < 0.008) lo[i] = Math.max(lo[i], x); }
    let ear = 7; for (let i = 5; i < N; i++) if (hi[i] && lo[i] > hi[i] + 0.005) { ear = i; break; }
    const out: number[][] = []; let w = 0; for (let i = 2; i <= ear + 1 && i < N; i++) { if (!hi[i]) continue; w = Math.max(w, Math.min(hi[i], (hi[i - 1] || hi[i]) + 0.008)); out.push([mx + s * (w + 0.0022), ey + 0.01, ez - i * STEP]); } return out;
  });
}

const RING = 16;
/**
 * The bottom edge of the head's neck by angle around the neck landmark (head space): Rocketbox
 * necks are cut on a slant (higher at the nape), so a level cut through our body leaves gaps.
 */
function neckRingOf(neck: number[], pos: Float32Array, kind: Float32Array, idx: ArrayLike<number>, nSkin: number) {
  if (OLD_STITCH) return neckRingOld(neck, pos, kind, idx, nSkin);
  // the cut edge itself: edges of the welded skin used by one triangle. (Unwelded, every UV seam counted as an edge, and the ring
  // stood up to 27 mm over the real one at the throat: Female_Adult_15, Male_Adult_02.) At each angle the lowest crossing: hair
  // modelled into the head hangs outside the neck and ends higher
  const n = kind.length, weld = new Map<string, number>(), id = new Int32Array(n), edges = new Map<number, number>();
  for (let v = 0; v < n; v++) { const k = `${Math.round(pos[v * 3] * 5e3)},${Math.round(pos[v * 3 + 1] * 5e3)},${Math.round(pos[v * 3 + 2] * 5e3)}`; let w = weld.get(k); if (w === undefined) weld.set(k, (w = v)); id[v] = w; }
  for (let t = 0; t < nSkin; t += 3) for (let e = 0; e < 3; e++) { const a = id[idx[t + e]], b = id[idx[t + (e + 1) % 3]]; if (a === b) continue; const k = Math.min(a, b) * n + Math.max(a, b); edges.set(k, (edges.get(k) ?? 0) + 1); }
  const y = new Array<number>(RING).fill(Infinity), r = new Array<number>(RING).fill(0), TAU = 2 * Math.PI;
  for (const [k, c] of edges) {
    if (c !== 1) continue;
    const p = [Math.floor(k / n), k % n].map((v) => { const x = pos[v * 3] - neck[0], z = pos[v * 3 + 2] - neck[2]; return { a: Math.atan2(x, z) + Math.PI, y: pos[v * 3 + 1], r: Math.hypot(x, z) }; });
    if (p.some((q) => q.r > 0.1 || q.y > neck[1] + 0.08)) continue;
    let d = p[1].a - p[0].a; d -= Math.round(d / TAU) * TAU; if (Math.abs(d) < 1e-6 || Math.abs(d) > 1.5) continue;
    for (let s = 0; s < RING; s++) { let u = ((s + 0.5) / RING) * TAU - p[0].a; u -= Math.round(u / TAU) * TAU; u /= d; if (u < 0 || u > 1) continue; const h = p[0].y + (p[1].y - p[0].y) * u; if (h < y[s]) { y[s] = h; r[s] = p[0].r + (p[1].r - p[0].r) * u; } }
  }
  if (y.some((v) => !Number.isFinite(v))) return neckRingOld(neck, pos, kind, idx, nSkin); // (an open edge: the average over what there is)
  // a notch in the cut (Teddy's, 30 mm wide and 25 mm deep, at each side of the nape) let you look into the hollow neck: the ring
  // runs on the line between its neighbours, and the edge's points come down to it
  const at = (s: number) => y[((s % RING) + RING) % RING], ring = y.map((v, s) => { let m = v; for (let i = 1; i <= 2; i++) for (let j = 1; j <= 2; j++) m = Math.min(m, at(s - i) + ((at(s + j) - at(s - i)) * i) / (i + j)); return m; });
  const low = new Map<number, number>();
  for (const [k, c] of edges) if (c === 1) for (const v of [Math.floor(k / n), k % n]) {
    const x = pos[v * 3] - neck[0], z = pos[v * 3 + 2] - neck[2], f = ((Math.atan2(x, z) + Math.PI) / TAU) * RING - 0.5, a0 = Math.floor(f), g = (s: number) => ring[((s % RING) + RING) % RING], h = g(a0) + (g(a0 + 1) - g(a0)) * (f - a0), up = pos[v * 3 + 1] - h;
    const g2 = (s: number) => r[((s % RING) + RING) % RING], rr = g2(a0) + (g2(a0 + 1) - g2(a0)) * (f - a0);
    if (up > 0.004 && up < 0.035 && Math.abs(Math.hypot(x, z) - rr) < 0.009) low.set(v, h);
  }
  if (low.size) for (let v = 0; v < n; v++) { const h = low.get(id[v]); if (h !== undefined) pos[v * 3 + 1] = h; }
  return [...ring, ...r];
}
function neckRingOld(neck: number[], pos: Float32Array, kind: Float32Array, idx: ArrayLike<number>, nSkin: number) {
  // boundary edges of the skin surface (used by one triangle) below the jaw are the neck's cut edge
  const edges = new Map<number, number>(), n = kind.length;
  for (let t = 0; t < nSkin; t += 3) for (let e = 0; e < 3; e++) {
    const a = idx[t + e], b = idx[t + (e + 1) % 3], k = Math.min(a, b) * n + Math.max(a, b);
    edges.set(k, (edges.get(k) ?? 0) + 1);
  }
  const sum = new Float64Array(RING), cnt = new Float64Array(RING), rsum = new Float64Array(RING);
  for (const [k, c] of edges) {
    if (c !== 1) continue;
    for (const v of [Math.floor(k / n), k % n]) {
      const x = pos[v * 3] - neck[0], y = pos[v * 3 + 1], z = pos[v * 3 + 2] - neck[2];
      if (Math.hypot(x, z) > 0.1 || y > neck[1] + 0.08) continue;
      const a = Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * RING) % RING;
      sum[a] += y; rsum[a] += Math.hypot(x, z); cnt[a]++;
    }
  }
  const fill = (src: Float64Array) => {
    const ring = Array.from(src, (v, a) => (cnt[a] ? v / cnt[a] : NaN));
    // fill gaps from neighbours, then smooth once around the loop
    for (let it = 0; it < RING; it++) for (let a = 0; a < RING; a++) if (Number.isNaN(ring[a])) {
      const l = ring[(a + RING - 1) % RING], r = ring[(a + 1) % RING];
      ring[a] = Number.isNaN(l) ? r : Number.isNaN(r) ? l : (l + r) / 2;
    }
    return ring.map((y, a) => (ring[(a + RING - 1) % RING] + 2 * y + ring[(a + 1) % RING]) / 4);
  };
  // [0, RING): edge height; [RING, 2 RING): edge radius around the neck landmark's vertical axis
  return [...fill(sum), ...fill(rsum)];
}

/** The colour (linear) our own neck takes under a drawn head. A pool head's neck fades to the person's skin tone at its lower
 *  edge (headMaterial seamC), so ours is that tone too. It used to take the head texture's neck sample, which lands on hair
 *  or shadow (Female_Adult_01: 138,96,60 under a face of 178,129,98): a brown neck with a ragged edge under a paler one.
 *  Packed (ICT) heads carry an exact neck colour of their own. (?oldneckrgb) */
export function neckColour(h: HeadAsset, tone: string, tint: readonly number[]): number[] {
  const own = !!(h.meta as { packed?: boolean }).packed || (typeof location !== 'undefined' && location.search.includes('oldneckrgb'));
  return own ? h.meta.neckRGB.map((c, i) => toLin(c) * tint[i]) : hexRGB(tone).map(toLin);
}
/** Fit (uniform scale by interocular distance, eye midpoints coincide) and the seam height (pre-lift). */
/** Heads to the height for a drawn head that came out at `heads` (`mid`: the median it came from): around 7.6, 7.2 to 8.0, a small head
 *  staying a rather small one. (Clamped to a range, most of the cast stood at exactly its limit: oversight on board 178) */
export const naturalHeads = (heads: number, mid: number) => 7.6 + Math.max(-0.38, Math.min(0.38, (heads - mid) * 0.4));
const OLD_HEAD_FIT = typeof location !== 'undefined' && location.search.includes('oldheadfit');
export function fitHead(h: { meta: Pick<HeadAsset['meta'], 'landmarks' | 'neckMinY' | 'neckRing' | 'face'> }, joints: Float32Array) {
  const our = (j: number) => [joints[j * 3], joints[j * 3 + 1], joints[j * 3 + 2]];
  const oL = our(JI.eye_l), oR = our(JI.eye_r);
  const oMid = [(oL[0] + oR[0]) / 2, (oL[1] + oR[1]) / 2, (oL[2] + oR[2]) / 2];
  const rL = h.meta.landmarks.LEye, rR = h.meta.landmarks.REye;
  const rMid = [(rL[0] + rR[0]) / 2, (rL[1] + rR[1]) / 2, (rL[2] + rR[2]) / 2];
  let s = Math.hypot(oL[0] - oR[0], oL[1] - oR[1], oL[2] - oR[2]) / Math.hypot(rL[0] - rR[0], rL[1] - rR[1], rL[2] - rR[2]);
  // (the eyes' distance says little about a head's height: pool heads came out at a median of 8.35 heads to the height, up to 9.7,
  // small heads on wide shoulders: oversight on board 174. Brought within an adult's range about our head joint. ?oldheadfit)
  if (h.meta.face?.tall && !OLD_HEAD_FIT) {
    const heads = oMid[1] / 0.936 / (h.meta.face.tall * s), k = heads / naturalHeads(heads, 8.35);
    { const p = our(JI.Head); s *= k; for (let c = 0; c < 3; c++) oMid[c] = p[c] + (oMid[c] - p[c]) * k; }
  }
  const map = (x: number, y: number, z: number): [number, number, number] => [(x - rMid[0]) * s + oMid[0], (y - rMid[1]) * s + oMid[1], (z - rMid[2]) * s + oMid[2]];
  const neckBottom = map(0, h.meta.neckMinY, 0)[1];
  // the seam by angle (our space, pre-lift): ring bottom around the mapped neck landmark
  const ring = h.meta.neckRing, nk = map(h.meta.landmarks.Neck[0], h.meta.landmarks.Neck[1], h.meta.landmarks.Neck[2]);
  const ringY = (x: number, z: number) => {
    if (!ring) return neckBottom;
    const f = (((Math.atan2(x - nk[0], z - nk[2]) + Math.PI) / (2 * Math.PI)) * RING) - 0.5;
    const a0 = Math.floor(f), t = f - a0, a = (i: number) => ring[((i % RING) + RING) % RING];
    return (a(a0) * (1 - t) + a(a0 + 1) * t - rMid[1]) * s + oMid[1];
  };
  const ringR = (x: number, z: number) => {
    if (!ring || ring.length < 2 * RING) return 0;
    const f = (((Math.atan2(x - nk[0], z - nk[2]) + Math.PI) / (2 * Math.PI)) * RING) - 0.5;
    const a0 = Math.floor(f), t = f - a0, a = (i: number) => ring[RING + (((i % RING) + RING) % RING)];
    return (a(a0) * (1 - t) + a(a0 + 1) * t) * s;
  };
  return { s, map, neckBottom, cutY: neckBottom + 0.018, ringY, ringR, neckAxis: [nk[0], nk[2]] as [number, number] };
}

/** The head's face in head space (eye-midpoint frame): brow depth in front of the eyes, half-width and depth at eye height. */
function faceOf(pos: Float32Array, kind: Float32Array, lm: Record<string, number[]>) {
  const L = lm.LEye, R = lm.REye, mid = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2, (L[2] + R[2]) / 2];
  let browZ = -Infinity, hx = 0, zmin = Infinity, zmax = -Infinity;
  for (let v = 0; v < kind.length; v++) {
    if (kind[v]) continue;
    const x = pos[v * 3] - mid[0], dy = pos[v * 3 + 1] - mid[1], z = pos[v * 3 + 2];
    if (Math.abs(x) < 0.045 && dy > -0.015 && dy < 0.03) browZ = Math.max(browZ, z);
    if (Math.abs(dy) < 0.012) { hx = Math.max(hx, Math.abs(x)); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
  }
  return { browZ, hx, zmin, zmax };
}
/**
 * The substituted head's face in our space (pre-lift), so glasses sit on *its* face, not on the
 * hidden one of ours. Works from the meta alone (the near-ring build worker has no geometry).
 */
/** packed heads with our hair: drop their neck up to this far above the seam ring (m); our neck runs 22 mm above it, tucked
 * under (?icttrim=). Trimming more (+12 mm) opened gaps under the jaw (Mayhew); the flange is the ICT neck stitch, open. */
const ICT_TRIM = typeof location !== 'undefined' && location.search.includes('icttrim=') ? +new URLSearchParams(location.search).get('icttrim')! : -0.002;
const EDGE_DITHER = !(typeof location !== 'undefined' && location.search.includes('edgeblend')); // ?edgeblend: alpha blending (no visible fade with the skin material yet)
/** hair weight from which a head's painted crop is covered with plain skin (0: from its first trace, a finger's breadth down a real forehead, which went smooth). ?bare0 */
const BARE_FROM = typeof location !== 'undefined' && location.search.includes('bare0') ? 0 : 0.3;
const EDGE_FADE = (typeof location !== 'undefined' && location.search.includes('edgefade=') ? +new URLSearchParams(location.search).get('edgefade')! : 6) / 1000; // 8 mm: at 4 the dither's band read as a speckled necklace (Odessa, board 113); 12 read best but took Mei-lin's open seam ΔE from 8.4 to 10.2 (8 mm: 8.96)
const NAPE_OUT = (typeof location !== 'undefined' && location.search.includes('napeout=') ? +new URLSearchParams(location.search).get('napeout')! : 6) / 1000;
const NECK_DROP = (typeof location !== 'undefined' && location.search.includes('neckdrop=') ? +new URLSearchParams(location.search).get('neckdrop')! : 10) / 1000;
const DROP_W = (typeof location !== 'undefined' && location.search.includes('dropw=') ? +new URLSearchParams(location.search).get('dropw')! : 14) / 1000;
// the drop is tapered over ?dropw= mm: taken over the last 8 mm it buckled the neck's outline into a notch on both sides
// (Delphine from behind, boards 161/162). 14, not 22: at 22 the seam test opened an edge on Odessa, at 14 none on six heads.
// ?dropstep: the abrupt one
const BAND_MM = (typeof location !== 'undefined' && location.search.includes('bandmm=') ? +new URLSearchParams(location.search).get('bandmm')! : 4) / 1000; // (ICT: 4 mm, was 14: deeper in, the band's pull folded it into light fins; on the 0.19 neck cut the stitch lies under most collars, board 143)
const NO_STITCH = typeof location !== 'undefined' && location.search.includes('nostitch');
const OLD_EDGE = typeof location !== 'undefined' && location.search.includes('oldedge');
const OLD_DROP = typeof location !== 'undefined' && location.search.includes('dropstep');
const HIT_SLACK = (typeof location !== 'undefined' && location.search.includes('hitslack=') ? +new URLSearchParams(location.search).get('hitslack')! : 0) / 1000;
const RING_CAP = typeof location !== 'undefined' && location.search.includes('ringcap=') ? +new URLSearchParams(location.search).get('ringcap')! : 1.0;
const COLLAR_GAP = (typeof location !== 'undefined' && location.search.includes('collargap=') ? +new URLSearchParams(location.search).get('collargap')! : 1.5) / 1000;
/** ?nrmup=: how far the head's neck normals above the stitch band ease toward our neck's (0 = ICT's own) */
const NRM_DBG = typeof location !== 'undefined' && location.search.includes('nrmdbg') ? { v: 0, f: 0, r: 0, n: 0 } : null;
/** ?nrmprofile: our neck's normal from the profile where the ray finds no triangle (off: it lit a bright crescent at the front V cut) */
const NRM_PROFILE = typeof location !== 'undefined' && location.search.includes('nrmprofile');
const CUT_FACE_NRM = typeof location !== 'undefined' && location.search.includes('cutfacenrm');
const NRM_UP_W = typeof location !== 'undefined' && location.search.includes('nrmupw=') ? +new URLSearchParams(location.search).get('nrmupw')! / 1000 : 0.065;
const NRM_UP = typeof location !== 'undefined' && location.search.includes('nrmup=') ? +new URLSearchParams(location.search).get('nrmup')! : 0;
const BAND_OFF = (typeof location !== 'undefined' && location.search.includes('bandoff=') ? +new URLSearchParams(location.search).get('bandoff')! : 2) / 1000;
const BAND_PLAT = (typeof location !== 'undefined' && location.search.includes('bandplat=') ? +new URLSearchParams(location.search).get('bandplat')! : 0) / 1000;
const COLLAR_TUCK = (typeof location !== 'undefined' && location.search.includes('collartuck=') ? +new URLSearchParams(location.search).get('collartuck')! : 1.6) / 1000;
export function headFaceExtents(h: { meta: Pick<HeadAsset['meta'], 'face'> & Partial<Pick<HeadAsset['meta'], 'landmarks'>> }, fit: ReturnType<typeof fitHead>) {
  const f = h.meta.face;
  if (!f) return undefined;
  const z = (v: number) => fit.map(0, 0, v)[2];
  // the head's own eyes (glasses sit on them: placed on our hidden head's eyes they rode low on Carmen's face, board 84)
  const lm = h.meta.landmarks, eye = (k: string) => (lm?.[k] ? fit.map(lm[k][0], lm[k][1], lm[k][2]) as [number, number, number] : undefined);
  return { browZ: z(f.browZ), hx: f.hx * fit.s, hz: ((f.zmax - f.zmin) / 2) * fit.s, cz: z((f.zmax + f.zmin) / 2), eyeL: eye('LEye'), eyeR: eye('REye'), arms: f.arms?.map((a) => a.map((p) => fit.map(p[0], p[1], p[2]) as [number, number, number])) };
}
export type HeadFace = NonNullable<ReturnType<typeof headFaceExtents>>;

/**
 * Radial profile of our neck around the neck joint (pre-lift), for stitching the head's neck ring
 * onto our body: radius at (height, angle).
 */
export interface NeckData { r: Float32Array; y0: number; y1: number; cx: number; cz: number }
const NA = 32, NY = 8;
/** the bin's direction points to the side (toward a shoulder): |sin| of its angle round the neck > 0.6 */
const sideA = (a: number) => Math.abs(Math.sin(((a + 0.5) / NA) * 2 * Math.PI - Math.PI)) > 0.6;
/** ?oldneck=1: the previous ICT neck stitch (tall-window profile, 35 mm band, no tuck), for A/B */
const OLD_STITCH = typeof location !== 'undefined' && location.search.includes('oldstitch');
/** Heads whose neck is laid on ours: all of them. The Rocketbox heads (Teddy, Nick, the street pool) used to overlap our neck loose: a
 *  ledge standing 5 mm off Teddy's throat, and our skin through theirs in teeth where the two crossed. (?oldstitch: ICT heads only) */
export const stitched = (meta: object) => !OLD_STITCH || !!(meta as { packed?: boolean }).packed;
export const OLD_NECK = typeof location !== 'undefined' && location.search.includes('oldneck');
/** Raw neck profile (transferable from the build worker). */
/** ring: the head's seam height by angle. Given, the profile is one radius per angle measured in a thin window at the
 *  seam (6 mm under to 10 mm over it): any taller window also measured our hidden jaw underside and skull base (which
 *  lie nearly flat 1-3 cm over the seam) or, lower, the trapezius, and the stitched head neck was pulled out to them as
 *  a jagged collar in close-ups (Delphine, board 75). */
export function neckProfileData(pos: Float32Array, joints: Float32Array, y0: number, y1: number, ring?: (x: number, z: number) => number): NeckData {
  const cx = joints[JI.neck_01 * 3], cz = joints[JI.neck_01 * 3 + 2];
  const r = new Float32Array(NA * NY);
  for (let k = 0; k < pos.length / 3; k++) {
    const x = pos[k * 3] - cx, y = pos[k * 3 + 1], z = pos[k * 3 + 2] - cz;
    if (y < y0 || y > y1 || Math.abs(x) > 0.09 || Math.abs(z) > 0.09) continue;
    // the jaw and chin overhang the front of the neck: keep the front to the throat
    if (z > 0.015 && y > y0 + 0.042) continue;
    const a = Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * NA) % NA, b = Math.min(NY - 1, Math.floor(((y - y0) / (y1 - y0)) * NY));
    r[b * NA + a] = Math.max(r[b * NA + a], Math.hypot(x, z));
  }
  for (let it = 0; it < 4; it++) for (let b = 0; b < NY; b++) for (let a = 0; a < NA; a++) if (!r[b * NA + a]) r[b * NA + a] = Math.max(r[b * NA + (a + 1) % NA], r[b * NA + (a + NA - 1) % NA], b > 0 ? r[(b - 1) * NA + a] : 0);
  if (RING_CAP > 0) for (let b = 0; b < NY; b++) { const row = r.subarray(b * NA, (b + 1) * NA), med = Float32Array.from(row).sort()[NA >> 1]; for (let a = 0; a < NA; a++) if (sideA(a)) row[a] = Math.min(row[a], med * RING_CAP); }
  if (ring && !OLD_NECK) {
    const r1 = new Float32Array(NA);
    for (let k = 0; k < pos.length / 3; k++) {
      const x = pos[k * 3] - cx, y = pos[k * 3 + 1], z = pos[k * 3 + 2] - cz;
      if (Math.abs(x) > 0.09 || Math.abs(z) > 0.09) continue;
      const t = ring(pos[k * 3], pos[k * 3 + 2]);
      if (y < t - 0.006 || y > t + 0.01) continue;
      const a = Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * NA) % NA;
      r1[a] = Math.max(r1[a], Math.hypot(x, z));
    }
    for (let it = 0; it < 6; it++) for (let a = 0; a < NA; a++) if (!r1[a]) r1[a] = Math.max(r1[(a + 1) % NA], r1[(a + NA - 1) % NA]);
    // no further out than RING_CAP × the median radius: at the side the ring's window took in the trapezius, and the
    // head's band was stitched out to it as a fin over Albertine's lapel (board 110 'torn edge'). ?ringcap=0 off
    if (RING_CAP > 0) { const med = Float32Array.from(r1).sort()[NA >> 1]; for (let a = 0; a < NA; a++) if (sideA(a)) r1[a] = Math.min(r1[a], med * RING_CAP); }
    // a light smoothing round the neck (single stray vertices)
    const sm1 = r1.map((v, a) => (r1[(a + NA - 1) % NA] + 2 * v + r1[(a + 1) % NA]) / 4);
    for (let b = 0; b < NY; b++) for (let a = 0; a < NA; a++) r[b * NA + a] = sm1[a];
  }
  return { r, y0, y1, cx, cz };
}
export function neckSampler(d: NeckData) {
  return (x: number, y: number, z: number) => {
    const a = Math.floor(((Math.atan2(x - d.cx, z - d.cz) + Math.PI) / (2 * Math.PI)) * NA) % NA, b = Math.min(NY - 1, Math.max(0, Math.floor(((y - d.y0) / (d.y1 - d.y0)) * NY)));
    return { r: d.r[b * NA + a], cx: d.cx, cz: d.cz };
  };
}
/**
 * Our neck as actually built (assemble's tucks and cuts applied): the outermost skin surface along a horizontal ray from
 * the neck axis, so a baked head's bottom edge can be laid on it (a weld, not an edge floating beside our neck: oversight
 * board 97, test/seamCheck.ts). Falls back to the shape profile where no skin is hit (under a collar cut).
 */
/** Triangles (9 floats each) bucketed into 4 mm height slices: a horizontal ray at y can only hit those whose height range holds y. */
function ySlices(T: number[], y0: number, y1: number) {
  const H = 0.004, N = Math.max(1, Math.ceil((y1 - y0) / H) + 2), sl: number[][] = Array.from({ length: N }, () => []);
  const at = (y: number) => Math.min(N - 1, Math.max(0, Math.floor((y - y0) / H) + 1));
  for (let i = 0; i < T.length; i += 9) { const lo = at(Math.min(T[i + 1], T[i + 4], T[i + 7]) - 1e-6), hi = at(Math.max(T[i + 1], T[i + 4], T[i + 7]) + 1e-6); for (let k = lo; k <= hi; k++) sl[k].push(i); }
  return (y: number) => sl[at(y)];
}
export function builtNeckSampler(g: { position: Float32Array; index: Uint32Array; m1: Float32Array; normal?: Float32Array; skinIndex?: Uint16Array; skinWeight?: Float32Array }, lift: number, y0: number, y1: number, base: ReturnType<typeof neckSampler>, cut?: Float32Array) {
  const P = g.position, I = g.index, T: number[] = [], TV: number[] = [];
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (g.m1[a * 4] !== 0 || g.m1[b * 4] !== 0 || g.m1[c * 4] !== 0) continue; // skin only
    const ya = P[a * 3 + 1] - lift, yb = P[b * 3 + 1] - lift, yc = P[c * 3 + 1] - lift;
    if (Math.max(ya, yb, yc) < y0 || Math.min(ya, yb, yc) > y1) continue;
    T.push(P[a * 3], ya, P[a * 3 + 2], P[b * 3], yb, P[b * 3 + 2], P[c * 3], yc, P[c * 3 + 2]); TV.push(a, b, c);
  }
  // and our neck under the head, which the cut dropped (assemble's neckCut, pre-lift): without it the ray found no surface
  // above the ring, so the head's neck never took our neck's normal (Odessa's dark collar, board 113; ?noneckcut)
  if (cut && !(typeof location !== 'undefined' && location.search.includes('noneckcut'))) for (let i = 0; i < cut.length; i += 9) {
    if (Math.max(cut[i + 1], cut[i + 4], cut[i + 7]) < y0 || Math.min(cut[i + 1], cut[i + 4], cut[i + 7]) > y1) continue;
    for (let j = 0; j < 9; j++) T.push(cut[i + j]);
    TV.push(-1, -1, -1); // (positions only: no skin to sample)
  }
  const SJ = g.skinIndex, SW = g.skinWeight, NG = typeof location !== 'undefined' && location.search.includes('facenrm') ? undefined : g.normal;
  const slice = ySlices(T, y0, y1);
  return (x: number, y: number, z: number) => {
    const s = base(x, y, z), dx0 = x - s.cx, dz0 = z - s.cz, l = Math.hypot(dx0, dz0) || 1, dx = dx0 / l, dz = dz0 / l;
    let best = -1, bn: [number, number, number] | undefined, bt = -1, bu = 0, bv = 0;
    // and, toward a shoulder, the ray's hit no further out than that profile + HIT_SLACK (the outermost hit within 12 cm
    // could be the trapezius). ?hitslack= mm
    const tMax = s.r > 0 && RING_CAP > 0 && Math.abs(dx) > 0.6 ? Math.min(0.12, s.r + HIT_SLACK) : 0.12;
    for (const i of slice(y)) {
      // ray (cx, y, cz) + t (dx, 0, dz) against the triangle (Möller–Trumbore)
      const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
      const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-14) continue;
      const inv = 1 / det, sx = s.cx - T[i], sy = y - T[i + 1], sz = s.cz - T[i + 2], u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (tt > 0.01 && tt < tMax && tt > best) { best = tt; bt = i / 3; bu = u; bv = v; const nx0 = e1y * e2z - e1z * e2y, ny0 = e1z * e2x - e1x * e2z, nz0 = e1x * e2y - e1y * e2x, nl = Math.hypot(nx0, ny0, nz0) || 1, sg = nx0 * dx + nz0 * dz >= 0 ? 1 : -1; bn = [sg * nx0 / nl, sg * ny0 / nl, sg * nz0 / nl]; }
    }
    // our skin's weights at the hit (barycentric over the body triangle): the head's bottom edge, laid on this point,
    // takes them so both deform alike (with neck_01 alone the edge lifted off our neck in some idle poses: the seam check
    // showed 1-2 open edges on Odessa for 3 of 6 seeds)
    let sk: Map<number, number> | undefined;
    if (best > 0 && SJ && SW) {
      sk = new Map();
      const add = (vv: number, f: number) => { for (let c = 0; c < 4; c++) { const wv = SW[vv * 4 + c] * f; if (wv > 0) sk!.set(SJ[vv * 4 + c], (sk!.get(SJ[vv * 4 + c]) ?? 0) + wv); } };
      if (TV[bt] >= 0) { const bw = [1 - bu - bv, bu, bv]; for (let k = 0; k < 3; k++) add(TV[bt + k], bw[k]); }
      else {
        // a hit on the cut neck (no skin of its own): the nearest of our skin's vertices in the band
        const hx = s.cx + dx * best, hz = s.cz + dz * best;
        let bd = Infinity, bvx = -1;
        for (let i = 0; i < TV.length; i++) { const vv = TV[i]; if (vv < 0) continue; const d2 = (P[vv * 3] - hx) ** 2 + (P[vv * 3 + 1] - lift - y) ** 2 + (P[vv * 3 + 2] - hz) ** 2; if (d2 < bd) { bd = d2; bvx = vv; } }
        if (bvx >= 0) add(bvx, 1); else sk = undefined;
      }
    }
    // the normal our skin is drawn with at the hit (its vertex normals, barycentric), not the triangle's face normal: our
    // neck's top is shaded radial and level under the head (assemble's neck normals) and smooth below, and the head's band
    // took the faceted, upward-tilted face normals, so it lit lighter than the skin it lies on (?nrmdbg view, the band
    // left after the colour match). ?facenrm: the face normal
    if (best > 0 && bn && NG && TV[bt] >= 0) {
      const bw = [1 - bu - bv, bu, bv]; let nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < 3; k++) { const vv = TV[bt + k]; nx += NG[vv * 3] * bw[k]; ny += NG[vv * 3 + 1] * bw[k]; nz += NG[vv * 3 + 2] * bw[k]; }
      const nl = Math.hypot(nx, ny, nz);
      if (nl > 1e-6 && (nx * bn[0] + ny * bn[1] + nz * bn[2]) / nl > 0.2) bn = [nx / nl, ny / nl, nz / nl];
    }
    // a hit on our neck under the head (the cut, positions only: no vertex normals): radial and level, as our neck's top
    // is shaded (assemble's neck normals). Its face normals were the hidden jaw's and skull base's facets: easing the head's
    // neck toward them (?nrmup) blotched faces. ?cutfacenrm: the face normal
    if (best > 0 && bn && TV[bt] < 0 && !CUT_FACE_NRM) bn = [dx, 0, dz];
    return best > 0 ? { r: best, cx: s.cx, cz: s.cz, n: bn, sk } : s;
  };
}
/**
 * The innermost garment surface along the same horizontal ray from the neck axis (0: none), so a baked head's neck can
 * be tucked inside a collar: wider than ours above the stitched band, it swallowed the shirt collar's upper part and
 * their intersection read as a saw-tooth collar edge (Marjorie, boards 109-110).
 */
export function garmentNeckSampler(g: { position: Float32Array; index: Uint32Array; m1: Float32Array }, lift: number, y0: number, y1: number, base: ReturnType<typeof neckSampler>) {
  const P = g.position, I = g.index, T: number[] = [];
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (g.m1[a * 4] === 0 && g.m1[b * 4] === 0 && g.m1[c * 4] === 0) continue; // garments only
    const ya = P[a * 3 + 1] - lift, yb = P[b * 3 + 1] - lift, yc = P[c * 3 + 1] - lift;
    if (Math.max(ya, yb, yc) < y0 || Math.min(ya, yb, yc) > y1) continue;
    T.push(P[a * 3], ya, P[a * 3 + 2], P[b * 3], yb, P[b * 3 + 2], P[c * 3], yc, P[c * 3 + 2]);
  }
  const slice = ySlices(T, y0, y1);
  return (x: number, y: number, z: number) => {
    const s = base(x, y, z), dx0 = x - s.cx, dz0 = z - s.cz, l = Math.hypot(dx0, dz0) || 1, dx = dx0 / l, dz = dz0 / l;
    let best = Infinity;
    for (const i of slice(y)) {
      const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
      const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-14) continue;
      const inv = 1 / det, sx = s.cx - T[i], sy = y - T[i + 1], sz = s.cz - T[i + 2], u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (tt > 0.01 && tt < 0.12 && tt < best) best = tt;
    }
    return { r: best < Infinity ? best : 0, cx: s.cx, cz: s.cz };
  };
}
/** Radial profile of our neck (pre-lift), for stitching the head's neck ring onto our body. */
export function neckProfile(pos: Float32Array, joints: Float32Array, y0: number, y1: number, ring?: (x: number, z: number) => number) { return neckSampler(neckProfileData(pos, joints, y0, y1, ring)); }

export interface HeadMeshOpts {
  /** the character's age: ICT heads take age folds (nasolabial, tear trough, marionette) from 30 to 65 */
  age?: number;
  lift: number; tint?: [number, number, number]; neck?: ReturnType<typeof neckProfile>;
  /** Body skin tone (hex): the neck's bottom fades into it, so the painted neck shading doesn't ring. */
  bodyTone?: string;
  /** Pull our hair this much further in (m) when conforming it to the head: pomaded styles lie tight. */
  hairTight?: number;
  /** Drop the head's own hair/lash cards (our strand cards are drawn instead). */
  noCards?: boolean;
  /** grown hair (hair/index.ts): the close crop painted into a generated head's skin map (ict_tex.py hairM) goes back to bare skin */
  bareScalp?: boolean;
  /** the jaw's shade on the neck: height of the jaw's underside, the neck's middle and the eyes in depth, how strong (jawShade) */
  jaw?: [number, number, number, number, number];
  /** a passer-by's thinned-out cut: the scalp under it takes this hair colour (linear), so partings read as roots, not as bald strips */
  roots?: number[];
  /** the innermost garment surface round the neck (garmentNeckSampler): the head's neck is tucked inside a collar */
  collar?: ReturnType<typeof garmentNeckSampler>;
}

/**
 * Our neck's outward normal at a point: the ray hit's triangle normal where the sampler has one, else from the profile
 * (the horizontal direction off the neck axis, tilted by how the radius changes with height). Our neck is trimmed under
 * the head, so the ray found nothing there and the band blend had no normal to take: ICT's own normals stayed, and its
 * neck lit as a dark collar (Odessa, ?nrmdbg counted 0 normals).
 */
function neckNrm(neck: NonNullable<HeadMeshOpts['neck']>, x: number, y: number, z: number): { r: number; n?: number[] } {
  const s = neck(x, y, z) as { r: number; cx: number; cz: number; n?: number[] };
  if (s.n || !(s.r > 0) || !NRM_PROFILE) return s;
  const dx = x - s.cx, dz = z - s.cz, d = Math.hypot(dx, dz) || 1, h = 0.004;
  const ra = neck(x, y + h, z).r, rb = neck(x, y - h, z).r;
  const drdy = ra > 0 && rb > 0 ? (ra - rb) / (2 * h) : 0;
  const nx = dx / d, nz = dz / d, ny = Math.max(-0.3, Math.min(0.3, -drdy)), l = Math.hypot(nx, ny, nz) || 1;
  return { r: s.r, n: [nx / l, ny / l, nz / l] };
}

// ?nobodyskin: the band's bottom takes neck_01 alone (as before), not our skin's own weights where it lies on them
const NO_BODYSKIN = typeof location !== 'undefined' && location.search.includes('nobodyskin');
function* neckWeights(h: HeadAsset, MP: Float64Array, RB: Float64Array, bandW: Float32Array, skeleton: THREE.Skeleton, n: number, bodySk?: (Map<number, number> | undefined)[]): Generator<void, { sj: Uint16Array; sw: Float32Array }> {
  let t0 = performance.now();
  const neck = skeleton.bones.findIndex((b) => b.name === 'neck_01');
  if (neck < 0 || !(h.meta as { packed?: boolean }).packed || (typeof location !== 'undefined' && location.search.includes('neckw0'))) return { sj: h.sj, sw: h.sw };
  const sj = Uint16Array.from(h.sj as ArrayLike<number>), sw = Float32Array.from(h.sw as ArrayLike<number>);
  for (let v = 0; v < n; v++) {
    if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    if (h.kind[v]) continue;
    const p = [MP[v * 3], MP[v * 3 + 1], MP[v * 3 + 2]], rb = RB[v];
    const k = Math.max(bandW[v], sm(rb + 0.04, rb + 0.004, p[1]));
    if (!(k > 0)) continue;
    const m = new Map<number, number>();
    for (let c = 0; c < 4; c++) if (sw[v * 4 + c] > 0) m.set(sj[v * 4 + c], (m.get(sj[v * 4 + c]) ?? 0) + sw[v * 4 + c] * (1 - k));
    // the target: neck_01, and over the stitched band toward our skin's own weights under the edge (all of them at its bottom)
    const bs = bodySk?.[v], f = bs ? bandW[v] : 0;
    m.set(neck, (m.get(neck) ?? 0) + k * (1 - f));
    if (bs) { let tot = 0; for (const x of bs.values()) tot += x; if (tot > 0) for (const [j, x] of bs) m.set(j, (m.get(j) ?? 0) + k * f * x / tot); else m.set(neck, (m.get(neck) ?? 0) + k * f); }
    const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((t, e) => t + e[1], 0) || 1;
    for (let c = 0; c < 4; c++) { sj[v * 4 + c] = top[c]?.[0] ?? 0; sw[v * 4 + c] = (top[c]?.[1] ?? 0) / tot; }
  }
  return { sj, sw };
}

/** The head as one skinned draw on the character's skeleton. */
export function headMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, o: HeadMeshOpts) {
  return runToEnd(headMeshSteps(h, fit, skeleton, bindMatrix, o));
}
/** headMesh as a generator, sliced for the staged build (slice.ts). */
export function* headMeshSteps(h: HeadAsset, fit: ReturnType<typeof fitHead>, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, o: HeadMeshOpts): Generator<void, THREE.SkinnedMesh> {
  const n = h.pos.length / 3;
  let t0 = performance.now();
  // each vertex fitted and its ring height, once (the loops below called fit.map ~5 times per vertex: ~30 ms on 20k)
  const MP = new Float64Array(n * 3), RB = new Float64Array(n);
  for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const q = fit.map(h.pos[v * 3], h.pos[v * 3 + 1], h.pos[v * 3 + 2]); MP[v * 3] = q[0]; MP[v * 3 + 1] = q[1]; MP[v * 3 + 2] = q[2]; RB[v] = fit.ringY(q[0], q[2]); }
  const mp = (v: number) => [MP[v * 3], MP[v * 3 + 1], MP[v * 3 + 2]];
  // a neck baked long (neckCut 0.19: the 29 cast identities, board 143) takes the thin band; the older bakes (0.125, the
  // seam-tested five) keep 14 mm, which their short necks need to land their edge on our neck (the seam test). Read from
  // the bake's own depth: eye line to the neck's lowest point (head units, m), with ?bandmm= forcing a width for every head
  const lmE = h.meta.landmarks, eyeYh = (lmE.LEye[1] + lmE.REye[1]) / 2;
  const deepNeck = (typeof location !== 'undefined' && location.search.includes('bandmm=')) || eyeYh - h.meta.neckMinY > 0.16;
  const pos = new Float32Array(n * 3);
  // the stitched band takes our neck's own surface normal (lighting parity: with ICT's normals it lit brighter than the
  // skin under it, a visible band at the seam; ?bandnrm0 keeps ICT's)
  const bandW = new Float32Array(n);
  const bodySk: (Map<number, number> | undefined)[] = new Array(n);
  const nrmOut = Float32Array.from(h.nrm), BAND_NRM = !(typeof location !== 'undefined' && location.search.includes('bandnrm0'));
  for (let v = 0; v < n; v++) {
    if ((v & 63) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } // (band vertices ray-cast our neck: check often)
    let p = mp(v);
    // neck stitch: the bottom 25 mm of the head's neck blends onto our neck surface
    if (o.neck && !h.kind[v] && !NO_STITCH) {
      // band: 25 mm (ICT heads: 35 mm, matching assemble's lower trim of our neck, headBand)
      // (ICT: 14 mm, with the thin-window profile; our neck's teeth above it are tucked in by assemble)
      const band = stitched(h.meta) ? (OLD_NECK ? 0.035 : deepNeck ? BAND_MM : 0.014) : 0.025;
      // (ICT: the full pull holds up past our neck's level top, BAND_PLAT, then fades: fading from the ring, the band's upper
      // part fell back toward ICT's thinner neck while our neck (to ring + 10 mm) stayed full width, and showed through the
      // head there: ?bandgap counted 582 of 2837 band vertices inside our skin, by up to 30 mm, Jimmy)
      const plat = stitched(h.meta) && !OLD_NECK ? BAND_PLAT : 0;
      const rb = RB[v], isICT = !!(h.meta as { packed?: boolean }).packed; let w = sm(rb + plat + band, rb + plat, p[1]);
      // ICT: below the ring the head's own neck carries on down our neck (ICT_TRIM), laid 1 mm over our surface: its
      // edge ends on our skin or under the collar, never in the air (oversight board 97 seam test, test/seamCheck.ts)
      const packed = stitched(h.meta) && !OLD_NECK;
      bandW[v] = w;
      // above the band, up the colour fade (hfade, 10-65 mm over the ring), the head's normals ease toward our neck's too:
      // ICT's neck under the jaw faces down, so it lit as a dark collar over the forward-facing lit skin below it with a
      // step at the dissolve (Odessa at 85 mm, flat grey skin and no head shadow: still there; oversight 'neck patch')
      if (packed && BAND_NRM && w <= 0 && NRM_UP > 0) {
        if (NRM_DBG) NRM_DBG.v++;
        const f = sm(rb + NRM_UP_W, rb + Math.min(0.01, NRM_UP_W * 0.3), p[1]) * NRM_UP;
        if (f > 0) { const s1 = neckNrm(o.neck, p[0], p[1], p[2]); /* our real neck (and jaw) under the head at this height: assemble's neckCut */ if (NRM_DBG) { NRM_DBG.f++; if (s1.r > 0) NRM_DBG.r++; if (s1.n) NRM_DBG.n++; } if (s1.r > 0 && s1.n) { let nx = nrmOut[v * 3] * (1 - f) + s1.n[0] * f, ny = nrmOut[v * 3 + 1] * (1 - f) + s1.n[1] * f, nz = nrmOut[v * 3 + 2] * (1 - f) + s1.n[2] * f; const nl = Math.hypot(nx, ny, nz) || 1; nrmOut[v * 3] = nx / nl; nrmOut[v * 3 + 1] = ny / nl; nrmOut[v * 3 + 2] = nz / nl; } }
      }
      if (w > 0) {
        const { r, cx, cz } = o.neck(p[0], p[1], p[2]);
        // ICT: the last few mm dive inside our neck surface, so the edge passes behind a garment collar instead of standing
        // on it as a flat skin plate (cast close-ups, board 89 'collar plate'; ?collartuck= mm, 0 = off)
        const tuck = packed ? COLLAR_TUCK * sm(rb + 0.009, rb, p[1]) : 0;
        // and its bottom few mm stretched down over our neck (NECK_DROP): wherever our neck stops short under the jaw (the
        // head-part cull), the head's edge still lands on skin we draw (Mi-sook's v3 identity opened a band at the front)
        const drop = packed ? (isICT || h.meta.lead ? NECK_DROP : NECK_DROP * 0.2) * (OLD_DROP ? sm(rb + 0.006, rb - 0.002, p[1]) : sm(rb + DROP_W, rb - 0.002, p[1])) : 0; // (?dropstep: the old, abrupt one)
        if (r > 0) { const dx = p[0] - cx, dz = p[2] - cz, d = Math.hypot(dx, dz) || 1; if (isICT && !FLAT_CHIN) { w *= sm(0.05, 0.022, d - r); bandW[v] = w; } /* (a low-set head's chin is in the band's height and 5 cm out from the neck: drawn back onto it, its underside was a flat blade: Nick in profile. ?flatchin) */ if (!isICT) { w *= sm(0.03, 0.014, d - r) * sm(-NAPE_OUT - 0.01, -NAPE_OUT, d - r); bandW[v] = w; } /* (hair modelled into a pool head hangs round the neck, and stays; nor is the nape dragged out onto the shoulder slope) */ const y2 = p[1] - drop * (isICT ? 1 : w), r2 = drop > 0 ? (o.neck(p[0], y2, p[2]).r || r) : r; const tr = d + (r2 + BAND_OFF - tuck - d) * w; p = [cx + (dx / d) * tr, y2, cz + (dz / d) * tr]; if (packed && !NO_BODYSKIN) bodySk[v] = (o.neck(p[0], p[1], p[2]) as { sk?: Map<number, number> }).sk; const bnS = packed && BAND_NRM ? neckNrm(o.neck, p[0], y2, p[2]).n : undefined; if (bnS) { const k = Math.min(1, w * 1.3); let nx = nrmOut[v * 3] * (1 - k) + bnS[0] * k, ny = nrmOut[v * 3 + 1] * (1 - k) + bnS[1] * k, nz = nrmOut[v * 3 + 2] * (1 - k) + bnS[2] * k; const nl = Math.hypot(nx, ny, nz) || 1; nrmOut[v * 3] = nx / nl; nrmOut[v * 3 + 1] = ny / nl; nrmOut[v * 3 + 2] = nz / nl; } }
      }
    }
    // inside a collar: where the head's neck lies outside a garment's inner surface (and less than 6 cm above the ring),
    // it goes COLLAR_GAP inside it, so the collar's edge is drawn over skin instead of cutting through it (?collargap=0 off)
    if (o.collar && COLLAR_GAP > 0 && !h.kind[v] && stitched(h.meta)) {
      const rb = fit.ringY(p[0], p[2]);
      if (p[1] < rb + 0.06) { const c = o.collar(p[0], p[1], p[2]); if (c.r > 0) { const dx = p[0] - c.cx, dz = p[2] - c.cz, d = Math.hypot(dx, dz) || 1; if (d > c.r - COLLAR_GAP) { const tr = c.r - COLLAR_GAP; p = [c.cx + (dx / d) * tr, p[1], c.cz + (dz / d) * tr]; } } }
    }
    pos[v * 3] = p[0]; pos[v * 3 + 1] = p[1] + o.lift; pos[v * 3 + 2] = p[2];
  }
  if (NRM_DBG) { const hist: Record<string, number> = {}; for (let v = 0; v < n; v++) { if (h.kind[v] || !(bandW[v] > 0)) continue; let bi = 0; for (let c = 1; c < 4; c++) if (h.sw[v * 4 + c] > h.sw[v * 4 + bi]) bi = c; const key = `${skeleton.bones[h.sj[v * 4 + bi]]?.name}:${(h.sw[v * 4 + bi]).toFixed(1)}`; hist[key] = (hist[key] ?? 0) + 1; } console.log('CHAR bandw', JSON.stringify(hist)); }
  // ?bandgap: the head's band over our neck as the sampler sees it (m): band vertices' distance from the neck axis minus our
  // neck's radius there (negative: the head's vertex is inside our skin)
  if (o.neck && typeof location !== 'undefined' && location.search.includes('bandgap')) {
    const g: number[] = [];
    for (let v = 0; v < n; v++) { if (h.kind[v] || !(bandW[v] > 0.05)) continue; const x = pos[v * 3], y = pos[v * 3 + 1] - o.lift, z = pos[v * 3 + 2], s2 = o.neck(x, y, z); if (!(s2.r > 0)) continue; g.push(Math.hypot(x - s2.cx, z - s2.cz) - s2.r); }
    g.sort((a2, b2) => a2 - b2); const q = (f: number) => (g[Math.floor(f * (g.length - 1))] * 1000).toFixed(2);
    const bins = new Map<string, [number, number]>();
    for (let v = 0; v < n; v++) { if (h.kind[v] || !(bandW[v] > 0.05)) continue; const x = pos[v * 3], y = pos[v * 3 + 1] - o.lift, z = pos[v * 3 + 2], s2 = o.neck(x, y, z); if (!(s2.r > 0)) continue; const gap = Math.hypot(x - s2.cx, z - s2.cz) - s2.r; const key = `y${Math.round((y - RB[v]) * 500) * 2}mm w${bandW[v].toFixed(1)}`; const e = bins.get(key) ?? [0, 0]; e[0]++; if (gap < 0) e[1]++; bins.set(key, e); }
    console.log('CHAR bandgap bins', JSON.stringify([...bins].filter(([, e]) => e[1] > 5).sort((a2, b2) => b2[1][1] - a2[1][1]).slice(0, 14)));
    console.log('CHAR bandgap mm', g.length, 'min', q(0), 'p5', q(0.05), 'p50', q(0.5), 'p95', q(0.95), 'neg', g.filter((x) => x < 0).length);
  }
  if (NRM_DBG) console.log('CHAR nrmup', JSON.stringify(NRM_DBG), 'packed', !!(h.meta as { packed?: boolean }).packed, 'neck', !!o.neck);
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  // (a written head's skin gives way to the body's one tone over 26 mm; over 65 the chin, its shadow of beard and the whole throat went flat)
  const FADE = (h.meta as { packed?: boolean }).packed && !(typeof location !== 'undefined' && location.search.includes('longfade')) ? 0.032 : 0.065;
  const fade = new Float32Array(n);
  for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } if (h.kind[v]) { fade[v] = 0; continue; } const y = MP[v * 3 + 1], rb = RB[v]; fade[v] = sm(rb + FADE, rb + (FADE < 0.05 ? 0.006 : 0.01), y); }
  // the edge fade: a packed head dissolves (alpha-to-coverage) over its bottom 12 mm into our neck under it, rather than
  // ending on a hard horizontal line (Mi-sook's open collar read it as a flesh patch; the tone metric's seam step)
  const edge = new Float32Array(n).fill(1);
  // (off by default since the level neck top: our neck now runs continuous, matched in colour and normal, under the head's
  // edge, and the dither's stipple read as a pale grainy line under the jaw at 50 mm (oversight on board 149: Carl, Augie,
  // Bernard, Sam, Ricky, Gordon, Otto) where a plain edge reads as skin. ?edgedissolve: the dissolve; ?noedgefade: off)
  // (31 Dec: on again. Blended now, not dithered, it is smooth; the plain edge showed its triangles' teeth on Delphine's neck in low sun. ?hardedge)
  const EDGE_DISSOLVE = !(typeof location !== 'undefined' && location.search.includes('hardedge'));
  if ((h.meta as { packed?: boolean }).packed && o.neck && EDGE_DISSOLVE && !(typeof location !== 'undefined' && location.search.includes('noedgefade'))) {
    // from the head's own lowest skin point at each angle round the neck (48 bins; its front edge can sit well above the
    // ring: Mi-sook's open collar), dissolving over EDGE_FADE
    const NB = OLD_EDGE ? 48 : 96, low = new Float32Array(NB).fill(Infinity), s0 = o.neck(0, fit.ringY(0, 0), 0), bin = (x: number, z: number) => Math.floor(((Math.atan2(x - s0.cx, z - s0.cz) + Math.PI) / (2 * Math.PI)) * NB) % NB;
    for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } if (h.kind[v]) continue; const b = bin(pos[v * 3], pos[v * 3 + 2]); low[b] = Math.min(low[b], pos[v * 3 + 1]); }
    // the dissolve starts from a smooth line over the edge, not each bin's lowest vertex: the edge's triangle teeth (the
    // trim cuts by whole triangles) sit between their tips and valleys, and a fade measured from the tips kept them all
    // (board 142: Jimmy Brannock, Janos Tibor). Upper envelope of the bin minima over +-2 bins, smoothed. ?oldedge
    const env = new Float32Array(NB);
    if (!OLD_EDGE) {
      for (let b = 0; b < NB; b++) { let m = -Infinity; for (let k = -2; k <= 2; k++) { const x = low[(b + k + NB) % NB]; if (Number.isFinite(x)) m = Math.max(m, x); } env[b] = Number.isFinite(m) ? m : 0; }
      for (let it = 0; it < 2; it++) { const e0 = Float32Array.from(env); for (let b = 0; b < NB; b++) env[b] = (e0[(b + NB - 1) % NB] + 2 * e0[b] + e0[(b + 1) % NB]) / 4; }
    }
    for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } if (h.kind[v]) continue; const b = bin(pos[v * 3], pos[v * 3 + 2]), lo = OLD_EDGE ? Math.min(low[b], low[(b + 1) % NB], low[(b + NB - 1) % NB]) : env[b]; edge[v] = Math.max(Math.min(1, Math.max(0, (pos[v * 3 + 1] - lo) / EDGE_FADE)), 1 - Math.min(1, bandW[v] * 1.5), Math.min(1, Math.max(0, (-0.25 - nrmOut[v * 3 + 1]) / 0.25))); } // ...and not where it faces down (the jaw's underside is in deep shade; the lit neck under it read as a speckle necklace) // only where the head lies on our neck (the stitched band): the jaw underside never dissolves
  }
  // ---- age folds (oversight step 2, the adult read; board 144: skin detail alone did not read): the ICT identities are
  // smooth-skinned, and a 33-year-old read young and soft-jawed. Valleys laid into the face's shading from its own
  // landmarks: the nasolabial folds (nose wing to just outside the mouth corner), the tear troughs under the eyes and the
  // marionette lines (mouth corner down): the vertex normals tilt into each crease and an hage attribute darkens it
  // (headMaterial). Strength from the character's age: smoothstep 20-70 x 2.2 (a light touch at 33, full past 60). hage clamped to 0.45. ?noagefold
  const hage = new Float32Array(n);
  const ageK = (h.meta as { packed?: boolean }).packed && o.age !== undefined && !(typeof location !== 'undefined' && location.search.includes('noagefold')) ? sm(20, 70, o.age) * 2.2 * (typeof location !== 'undefined' && location.search.includes('agefold=') ? +new URLSearchParams(location.search).get('agefold')! : 1) : 0;
  const lmA = h.meta.landmarks;
  if (ageK > 0 && lmA.MNose && lmA.LMouthCorner && lmA.RMouthCorner && lmA.LEye && lmA.REye) {
    const L = (k: string) => fit.map(lmA[k][0], lmA[k][1], lmA[k][2]);
    const nose = L('MNose'), eL = L('LEye'), eR = L('REye'), s = fit.s, iod = Math.hypot(eL[0] - eR[0], eL[1] - eR[1]);
    type Seg = { a: number[]; b: number[]; w: number; depth: number; dark: number };
    const segs: Seg[] = [];
    for (const [mc, eye] of [[L('LMouthCorner'), eL], [L('RMouthCorner'), eR]] as const) {
      const sx = Math.sign(mc[0] - nose[0]) || 1;
      const alar = [nose[0] + sx * 0.27 * iod, nose[1] + 0.06 * iod, nose[2] - 0.2 * iod];
      // nasolabial: from the nose wing down to 15% of an eye distance outside the mouth corner, a little under it
      segs.push({ a: alar, b: [mc[0] + sx * 0.16 * iod, mc[1] - 0.1 * iod, mc[2] - 0.05 * iod], w: 0.075 * iod, depth: 1, dark: 0.2 });
      // marionette: the mouth corner down and a little out
      segs.push({ a: [mc[0] + sx * 0.05 * iod, mc[1] - 0.06 * iod, mc[2]], b: [mc[0] + sx * 0.12 * iod, mc[1] - 0.42 * iod, mc[2] - 0.08 * iod], w: 0.06 * iod, depth: 0.55, dark: 0.1 });
      // tear trough: under the eye, from the inner corner down and out
      segs.push({ a: [eye[0] - sx * 0.2 * iod, eye[1] - 0.2 * iod, eye[2]], b: [eye[0] + sx * 0.3 * iod, eye[1] - 0.33 * iod, eye[2] - 0.08 * iod], w: 0.07 * iod, depth: 0.6, dark: 0.18 });
    }
    void s;
    for (let v = 0; v < n; v++) {
      if (h.kind[v]) continue;
      const x = MP[v * 3], y = MP[v * 3 + 1], z = MP[v * 3 + 2];
      if (z < nose[2] - 0.9 * iod) continue; // the face's front only
      for (const g of segs) {
        // distance in the face plane (x, y) to the segment, signed by side
        const ax = g.a[0], ay = g.a[1], bx = g.b[0], by = g.b[1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
        const px = ax + dx * t, py = ay + dy * t, ex = x - px, ey = y - py, d = Math.hypot(ex, ey);
        if (d > 3 * g.w) continue;
        const end = sm(0, 0.15, t) * sm(1, 0.8, t), q = d / g.w, prof = Math.exp(-q * q) * end * ageK;
        hage[v] = Math.min(0.45, Math.max(hage[v], prof * g.dark));
        // the crease: normals on each side tilt toward its centre line (the slope of a gaussian valley)
        if (d > 1e-6) { const k = 1.6 * g.depth * q * Math.exp(-q * q) * end * ageK; nrmOut[v * 3] -= (ex / d) * k * 0.5; nrmOut[v * 3 + 1] -= (ey / d) * k * 0.5; }
      }
      const l = Math.hypot(nrmOut[v * 3], nrmOut[v * 3 + 1], nrmOut[v * 3 + 2]) || 1; nrmOut[v * 3] /= l; nrmOut[v * 3 + 1] /= l; nrmOut[v * 3 + 2] /= l;
    }
  }
  // packed heads: the neck between the jaw and the stitched band, its normals smoothed with their neighbours (4 passes).
  // On a short neck the band's pull folds ICT's neck under the jaw, and neighbouring vertices kept very different normals:
  // a zigzag of light and dark triangles under the chin, flat grey or not (Gordon, the tone step on board 150). The band's
  // own vertices (on our neck's normals) stay pinned. ?nobandsmooth
  if ((h.meta as { packed?: boolean }).packed && o.neck && !(typeof location !== 'undefined' && location.search.includes('nobandsmooth'))) {
    const sk = h.idx.subarray(0, h.meta.skinIdx), wv = new Float32Array(n);
    let any = false;
    for (let v = 0; v < n; v++) { if (h.kind[v]) continue; const y = MP[v * 3 + 1], rb = RB[v]; wv[v] = sm(rb + 0.055, rb + 0.035, y) * (bandW[v] > 0 ? 0.6 : 1); if (wv[v] > 0) any = true; } // (the band too, lighter: its normals came from two sources, our neck's vertex normals or the cut's radial level, alternating vertex to vertex into a zigzag under Gordon's jaw)
    if (any) {
      // welded by position: UV seams split vertices, and copies smoothed apart left a straight line down the band
      const canon = new Int32Array(n), seen = new Map<string, number>();
      for (let v = 0; v < n; v++) { const key = `${Math.round(MP[v * 3] * 1e4)},${Math.round(MP[v * 3 + 1] * 1e4)},${Math.round(MP[v * 3 + 2] * 1e4)}`; const c0 = seen.get(key); if (c0 === undefined) { seen.set(key, v); canon[v] = v; } else canon[v] = c0; }
      const acc = new Float32Array(n * 3);
      for (let it = 0; it < 4; it++) {
        acc.fill(0);
        for (let i = 0; i < sk.length; i += 3) for (let e = 0; e < 3; e++) { const a2 = canon[sk[i + e]], b2 = canon[sk[i + (e + 1) % 3]]; if (!(wv[a2] > 0) && !(wv[b2] > 0)) continue; for (let c = 0; c < 3; c++) { acc[a2 * 3 + c] += nrmOut[b2 * 3 + c]; acc[b2 * 3 + c] += nrmOut[a2 * 3 + c]; } }
        for (let v = 0; v < n; v++) { if (canon[v] !== v) continue; const k = wv[v] * 0.8; if (!(k > 0)) continue; const al = Math.hypot(acc[v * 3], acc[v * 3 + 1], acc[v * 3 + 2]); if (!(al > 0)) continue; let x = nrmOut[v * 3] + (acc[v * 3] / al - nrmOut[v * 3]) * k, y = nrmOut[v * 3 + 1] + (acc[v * 3 + 1] / al - nrmOut[v * 3 + 1]) * k, z = nrmOut[v * 3 + 2] + (acc[v * 3 + 2] / al - nrmOut[v * 3 + 2]) * k; const l = Math.hypot(x, y, z) || 1; nrmOut[v * 3] = x / l; nrmOut[v * 3 + 1] = y / l; nrmOut[v * 3 + 2] = z / l; }
        for (let v = 0; v < n; v++) { const c0 = canon[v]; if (c0 !== v && wv[c0] > 0) { nrmOut[v * 3] = nrmOut[c0 * 3]; nrmOut[v * 3 + 1] = nrmOut[c0 * 3 + 1]; nrmOut[v * 3 + 2] = nrmOut[c0 * 3 + 2]; } }
      }
    }
  }
  const geo = new THREE.BufferGeometry(); if ((h.meta as { packed?: boolean }).packed) geo.userData.faceMoves = true;
  // the lids' shadow on the eyeball (packed heads): dark under the upper lid's edge, hardly any over the lower one, where the wet line lies, deeper in the corners.
  // Measured from each eye's own opening; without it the whites stood flat and bright. ?noeyeshade
  if ((h.meta as { packed?: boolean }).packed && lmA.LEye && lmA.REye && !(typeof location !== 'undefined' && location.search.includes('noeyeshade'))) for (const k of ['LEye', 'REye']) {
    const E = fit.map(lmA[k][0], lmA[k][1], lmA[k][2]), s = fit.s, B = 17, W = 0.017 * s, up = new Float32Array(B).fill(9), lo = new Float32Array(B).fill(-9);
    const cell = (v: number) => (h.uv[v * 2] < 0.5 ? (h.uv[v * 2 + 1] > 0.5 ? 0 : h.uv[v * 2] < 0.25 && h.uv[v * 2 + 1] > 0.25 ? 1 : 2) : 2); // 0 face, 1 eyeball
    for (let v = 0; v < n; v++) {
      if (h.kind[v] || cell(v) !== 0) continue; const x = MP[v * 3] - E[0], y = MP[v * 3 + 1] - E[1]; if (Math.abs(x) > W || Math.abs(y) > 0.012 * s || MP[v * 3 + 2] < E[2]) continue;
      const b = Math.round(((x / W + 1) / 2) * (B - 1)); if (y > 0.0005 * s) up[b] = Math.min(up[b], y); else lo[b] = Math.max(lo[b], y);
    }
    const at = (a: Float32Array, x: number, none: number) => { const f = ((x / W + 1) / 2) * (B - 1), i = Math.max(0, Math.min(B - 2, Math.floor(f))), t = f - i, p = Math.abs(a[i]) > 1 ? none : a[i], q = Math.abs(a[i + 1]) > 1 ? none : a[i + 1]; return p * (1 - t) + q * t; };
    for (let v = 0; v < n; v++) {
      if (h.kind[v] || cell(v) !== 1) continue; const x = MP[v * 3] - E[0], y = MP[v * 3 + 1] - E[1]; if (Math.abs(x) > W || Math.abs(y) > 0.02 * s) continue;
      const u = Math.max(0, at(up, x, 0.004 * s) - y) / (0.0038 * s), d = Math.max(0, y - at(lo, x, -0.004 * s)) / (0.0016 * s), c = Math.max(0, Math.abs(x) / (0.0135 * s) - 0.4) / 0.6;
      hage[v] = Math.min(0.8, 0.76 * Math.exp(-u * u) + 0.08 * Math.exp(-d * d) + 0.55 * Math.min(1, c * c));
    }
  }
  geo.setAttribute('hage', new THREE.BufferAttribute(hage, 1));
  geo.setAttribute('hfade', new THREE.BufferAttribute(fade, 1));
  geo.setAttribute('hedge', new THREE.BufferAttribute(edge, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrmOut, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(h.uv, 2));
  // the head's neck follows our neck bone: ICT's bottom rows were skinned to the jaw and Head (Odessa's band: 67 verts
  // jaw 1.0, the rest Head 0.5-0.9, a few neck_01 0.5), so as the pose pitched the head the stitched band left our neck
  // and its normals turned down with the head: the dark collar and the night seam line (board 113). Full neck_01 in the
  // band, easing back to ICT's weights 40 mm over the ring (?neckw0 keeps ICT's)
  const { sj, sw } = yield* neckWeights(h, MP, RB, bandW, skeleton, n, bodySk);
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(sj, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setAttribute('hkind', new THREE.BufferAttribute(h.kind, 1));
  // lead heads (close-ups) drop the Rocketbox hair cards: on Teddy's short crop they stood up as a grey shard on the crown
  // at 85 mm; the painted hair reads cleanly on its own
  // packed (ICT) heads with our hair: their neck below the seam ring stood out past garment collars as a flat skin plate
  // (cast identities, board 89); our neck (tucked under theirs) carries on there. ?keepneckrim keeps it.
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  let idx0 = o.noCards || h.meta.lead || (typeof location !== 'undefined' && location.search.includes('rbnocards')) ? h.idx.slice(0, h.meta.skinIdx) : h.idx;
  if ((h.meta as { packed?: boolean }).packed && o.noCards && !(typeof location !== 'undefined' && location.search.includes('keepneckrim'))) {
    const below = new Uint8Array(n);
    for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } if (h.kind[v]) continue; below[v] = MP[v * 3 + 1] < RB[v] + ICT_TRIM ? 1 : 0; }
    const keep: number[] = [];
    for (let i = 0; i < idx0.length; i += 3) { const a = idx0[i], b = idx0[i + 1], c = idx0[i + 2]; if (below[a] && below[b] && below[c]) continue; keep.push(a, b, c); }
    // the kept edge triangles' vertices under the trim line come up onto it: culled by whole triangles the edge was a
    // sawtooth of small triangles hanging under the jaw (board 141, Gordon Whitlock at 85 mm). ?oldtrim
    if (!(typeof location !== 'undefined' && location.search.includes('oldtrim'))) for (const v of keep) if (below[v]) pos[v * 3 + 1] = Math.max(pos[v * 3 + 1], RB[v] + ICT_TRIM + o.lift);
    idx0 = (idx0 instanceof Uint32Array ? Uint32Array : Uint16Array).from(keep) as typeof idx0;
  }
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  geo.setIndex(new THREE.BufferAttribute(idx0, 1));
  // packed (ICT) heads: tangents for the iris parallax (and a stable tangent frame for the normal map)
  if ((h.meta as { packed?: boolean }).packed) yield* fastTangentsSteps(geo);
  geo.computeBoundingSphere();
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  const bt = o.bodyTone ? hexRGB(o.bodyTone).map(toLin) : null;
  const bare = !!((o.bareScalp || o.roots) && h.hair && (h.meta as { packed?: boolean }).packed);
  // the painted area is the baked hair weight; two rings wider, so its hard edge is covered too
  if (bare) { let w = Float32Array.from(h.hair!, (x) => (x > BARE_FROM ? 1 : 0)); for (let it = 0; it < (o.roots ? 0 : 1); it++) { const q = Float32Array.from(w); for (let i = 0; i < h.meta.skinIdx; i += 3) { const k = Math.max(w[h.idx[i]], w[h.idx[i + 1]], w[h.idx[i + 2]]); for (let e = 0; e < 3; e++) q[h.idx[i + e]] = Math.max(q[h.idx[i + e]], k); } w = q; if (it === 0) yield; } geo.setAttribute('hbare', new THREE.BufferAttribute(w, 1)); }
  else if ((h.meta as { packed?: boolean }).packed) geo.setAttribute('hbare', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count), 1)); // (none bare: one shader for both)
  const lk = headLook(h, o.tint ?? [1, 1, 1], bt as [number, number, number] | null, o.roots, o.jaw), m = new THREE.SkinnedMesh(geo, headMaterial(h, !!bt, (lk.far as number) > 0.01)); m.userData.look = lk; m.userData.maps = { get c() { return h.color; }, n: h.normal, get o() { return h.opacity ?? opaque(); } }; // (read as they are now: a film puts a larger colour map under a face on screen, setHeadColour)
  m.bind(skeleton, bindMatrix);
  if (typeof location !== 'undefined' && location.search.includes('nohead')) m.visible = false; // debug: our neck alone
  m.frustumCulled = false; m.castShadow = !(typeof location !== 'undefined' && location.search.includes('hshadow0'));
  // receives shadows like our body under it (the default false let a collar's or jaw's shadow on our neck stop at the head's
  // edge; headless WebGL2 draws no shadows, so the stitch gate never saw it: board 157 follow-up). ?hrecv0: the old flag
  m.receiveShadow = !(typeof location !== 'undefined' && location.search.includes('hrecv0'));
  m.onBeforeRender = (r: any, scene: THREE.Object3D, camera: THREE.Camera) => { updateEyeLight(scene, r?.info?.render?.frame ?? 0); updateCatchLight(scene, camera, r?.info?.render?.frame ?? 0); };
  return m;
}

/**
 * A common head's eyelashes: its only cards, dropped with the photo heads' hair cards for every written character, so no close-up had
 * any. Their own small blended draw (in the head's dithered opaque one they broke into dots), on the head's own vertices: the lids'
 * movement reaches them with no extra work. Call it once the head's buffers are packed. ?nolashes
 */
export function lashMesh(hm: THREE.SkinnedMesh, h: HeadAsset): THREE.SkinnedMesh | null {
  if (!(h.meta as { packed?: boolean }).packed || !h.meta.cardIdx || !h.opacity || (typeof location !== 'undefined' && location.search.includes('nolashes'))) return null;
  const g = new THREE.BufferGeometry(), a = hm.geometry.attributes; for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, a[k] as THREE.BufferAttribute);
  g.setIndex(new THREE.BufferAttribute(h.idx.slice(h.meta.skinIdx), 1)); g.boundingSphere = hm.geometry.boundingSphere;
  // unlit and nearly black: hairs this thin are dark in any light, and lit they turned white under the baked light's fill. The cards' own
  // edges fade out (six strips lie close together in the map: a neighbour's roots drew an outline)
  const m = (LASHES ??= (() => {
  const t = ownTexture('o', h.opacity!), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }); m.fog = false;
  // (and at the tips and the ends, by a pixel more than the card: an edge pixel reads past the card, where the map is solid skin, and
  // drew a hairline loop round each eye at three quarters)
  const sv: any = uv().y.sub(0.25).mul(4).sub(0.006).div(0.988).mul(6), su: any = uv().x.sub(0.75).mul(4).sub(0.006).div(0.988), pv: any = fwidth(sv).min(0.35), pu: any = fwidth(su).min(0.2), strip: any = fract(sv);
  const edge: any = smoothstep(pv.add(0.03), pv.add(0.16), strip).mul(smoothstep(float(0.985).sub(pv.mul(0.8)), float(0.84).sub(pv.mul(0.8)), strip)).mul(smoothstep(pu, pu.add(0.02), su)).mul(smoothstep(pu, pu.add(0.02), float(1).sub(su))).mul(step(0, sv)).mul(step(sv, 6));
  m.colorNode = t.rgb.mul(0.08); m.opacityNode = t.a.mul(1.25).min(0.95).mul(edge);
  return m; })()); // (one for every head: its picture comes from the mesh)
  const r = new THREE.SkinnedMesh(g, m); r.name = 'lashes'; r.userData.maps = { o: h.opacity }; r.bind(hm.skeleton, hm.bindMatrix); r.frustumCulled = false; r.renderOrder = 1; return r;
}

/**
 * The eyes' texture regions (Rocketbox heads paint the eyes into the face texture on a handful of vertices: the eye
 * landmark's vertex, then the lid ring ~16 mm out): [u, v, radius] per eye, the radius 0.72 of the way to the ring.
 * The skin tint and skin lighting stay off them (the tint turned Nick's sclera yellow and his irises jaundiced).
 */
/**
 * The scene's fill level for the eye light (0..~1): the sky hemisphere's intensity × luminance, 1 under the studio set
 * and the noon atmosphere, ~0.07 at night. Set per frame from the first head drawn in a scene (heads' onBeforeRender);
 * the eye fill and catchlight scale with it, so at night the eyes take the scene's light like the skin does (board 110:
 * a constant fill made every sclera a bright disc in the night row, on Odessa the only thing visible).
 */
const NO_EYE_SKY = typeof location !== 'undefined' && location.search.includes('noeyesky');
export { eyeLight } from '../render/skinLighting';
import { eyeLight, eyeSky, eyeSkyOn } from '../render/skinLighting';
const hemiOf = new WeakMap<THREE.Object3D, THREE.HemisphereLight[]>();
let eyeLightFrame = -1;
export function updateEyeLight(scene: THREE.Object3D, frame: number) {
  if (frame === eyeLightFrame) return; eyeLightFrame = frame;
  let hs = hemiOf.get(scene);
  if (!hs) { hs = []; scene.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) hs!.push(o as THREE.HemisphereLight); }); hemiOf.set(scene, hs); }
  let f = 0; for (const h of hs) if (h.visible) f += h.intensity * (0.2126 * h.color.r + 0.7152 * h.color.g + 0.0722 * h.color.b);
  eyeLight.value = hs.length ? Math.min(1, f / 1.0) : 1;
}
/** Sclera albedo cap (linear luminance): ~0.62 sRGB, a real sclera's 0.55-0.65; the ICT texels were 0.9+ */
const SCLERA_MAX = 0.44;

/** Skin and cards in one material: the per-vertex kind picks the texture set. */
const sm01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const chins = new WeakMap<HeadAsset, number>();
/** how far under the eyes a head's chin ends (head units, m), measured on it: 100 to 150 mm, a heavy man's lowest. It was 110 for all, so half the
 *  men wore the jaw's shade, the end of their beard and the cords of the neck across the chin itself */
export function chinDrop(h: HeadAsset): number {
  let d = chins.get(h); if (d !== undefined) return d; const L = h.meta.landmarks, ey = (L.LEye[1] + L.REye[1]) / 2, ez = (L.LEye[2] + L.REye[2]) / 2, mx = (L.LEye[0] + L.REye[0]) / 2; let y = ey - 0.09;
  for (let v = 0; v < h.pos.length / 3; v++) if (!h.kind[v] && Math.abs(h.pos[v * 3] - mx) < 0.012 && h.pos[v * 3 + 2] > ez - 0.012 && h.pos[v * 3 + 1] < y) y = h.pos[v * 3 + 1];
  chins.set(h, (d = ey - Math.max(y, h.meta.neckMinY + 0.01))); return d;
}
/** how much light a jaw leaves on the neck under it (1 = all): most just below it, in front, gone a hand's breadth lower. The neck stood as bright
 *  as the chin, which no neck does; measured openness covers the head alone (Nick, board 1). ?nojaw */
export const NO_JAW = typeof location !== 'undefined' && location.search.includes('nojaw');
export function jawShade(j: readonly number[], y: number, z: number): number { const d = j[0] - y; return 1 - j[3] * sm01(-0.02, 0.014, d) * Math.exp(-Math.max(0, d - 0.012) / 0.05) * (0.45 + 0.55 * sm01(-0.03, 0.03, z - j[1])) * (1 - sm01(-0.045, -0.02, z - j[2])); }
/** a shaved beard's shade goes on down the throat, gone at the Adam's apple: what is taken from the skin's red, green and blue */
const BEARD_TAKES = [0.27, 0.2, 0.13] as const;
export function beardShade(j: readonly number[], y: number): [number, number, number] { const w = (j[4] ?? 0) * (1 - sm01(0.035, 0.08, j[0] - y)); return BEARD_TAKES.map((k) => 1 - k * w) as [number, number, number]; }
/** what a person brings to the head they wear (userData.look, render/perObject.ts): the tint to their tone, the tone itself, how far a pale photo is
 *  spread for deep skin (below), the skin's mirror share. scalp: bare skin, or under a passer-by's thinned cut mostly the hair's colour. mouth: how far the lips part, set each frame (Character faceLayer) */
function headLook(h: HeadAsset, tint: [number, number, number], bodyLin: [number, number, number] | null, roots?: number[], jaw: number[] = [0, 0, 0, 0]): Look {
  const packed = !!(h.meta as { packed?: boolean }).packed, deep = bodyLin ? deepOf(bodyLin) : 0, deepK = typeof location !== 'undefined' && location.search.includes('oldbrick') ? 0 : deep, skin = h.meta.skinRGB.map(toLin), toneL = skin.map((c, i) => c * tint[i]), greyL = toneL[0] * 0.3 + toneL[1] * 0.6 + toneL[2] * 0.1;
  const ownL = skin[0] * 0.3 + skin[1] * 0.6 + skin[2] * 0.1, far = Math.min(1, Math.max(0, (ownL / Math.max(1e-3, greyL) - 1.05) / 0.2)) * deepK; // (a head photographed dark needs none of it)
  return { tint: new THREE.Color(tint[0], tint[1], tint[2]), neck: bodyLin ? new THREE.Vector3(...bodyLin) : new THREE.Vector3(), tone: new THREE.Vector3(toneL[0], toneL[1], toneL[2]), far, spec: packed ? 0.62 + (DEEP_SPEC - 0.62) * deep : 0.7 + (DEEP_SPEC - 0.7) * deep, skin: new THREE.Vector3(skin[0], skin[1], skin[2]), scalp: new THREE.Vector3(...(roots ? skin.map((c, i) => c * 0.22 + (roots[i] * 0.78) / Math.max(0.2, tint[i])) : skin) as [number, number, number]), mouth: 0, jaw: new THREE.Vector3(jaw[0], jaw[1], jaw[2]), jawK: jaw[3], beard: jaw[4] ?? 0 };
}
const FLAT_CHIN = typeof location !== 'undefined' && location.search.includes('flatchin');
const CARVED = typeof location !== 'undefined' && location.search.includes('carved');
/** another size of the same colour map, under every face that wears this head (their meshes read it from the head: userData.maps); the one before goes */
export function setHeadColour(h: HeadAsset, t: THREE.Texture) {
  if (h.color === t) return; const old = h.color; h.color = t;
  requestAnimationFrame(() => requestAnimationFrame(() => old.dispose())); // (a frame may be on its way with the old one)
}
const HEAD_MATS = new Map<string, SkinNodeMaterial>();
let LASHES: THREE.MeshBasicNodeMaterial | null = null;
let WHITE: THREE.DataTexture | null = null;
/** what a head without cards has in their place; sampled like the real ones (warmPicture below) */
const opaque = () => (WHITE ??= smoothPixel([255, 255, 255, 255]));
/** one for all heads of a kind (common, or photographed; with cards or without): each mesh brings its pictures and its person (userData). onBody: its bottom edge takes our neck's tone; spread: a pale photo on deep skin */
export function headMaterial(h: Pick<HeadAsset, 'meta' | 'color' | 'normal' | 'opacity'>, onBody: boolean, spread: boolean) {
  const key = `${(h.meta as { packed?: boolean }).packed ? 'p' : 'r'}${onBody ? 1 : 0}${spread ? 1 : 0}`, had = HEAD_MATS.get(key); if (had) return had;
  const m = new SkinNodeMaterial({ side: typeof location !== 'undefined' && location.search.includes('rbfront') ? THREE.FrontSide : THREE.DoubleSide, roughness: 0.5 });
  // ICT heads pack roughness (r), cavity (g) and skin weight (b) into the card texture's RGB on
  // the non-card texels (stored sRGB-encoded so the sampled linear value is the datum)
  const packed = !!(h.meta as { packed?: boolean }).packed, bare = packed; // (a head without a bare scalp has hbare 0, one without cards an opaque picture: their own shaders cost 160,000 characters each to compile)
  // kind, neck fade, bottom edge, age folds: one value passed to the pixels, not four (WebGPU gives 16 in all; with the bare scalp's there were 17)
  const HV: any = varying(vec4(attribute('hkind', 'float'), attribute('hfade', 'float'), attribute('hedge', 'float'), attribute('hage', 'float')));
  const kind = HV.x;
  const isCard = kind.greaterThan(0.5);
  // ICT eyes: the iris sits ~2.5 mm behind the cornea; parallax shifts it against the corneal
  // dome as the view turns (eye texels: packed roughness < 0.1; the eye atlas cell is centred at
  // (0.125, 0.375) with the iris inside a radius of ~0.031)
  const packedH = !!(h.meta as { packed?: boolean }).packed;
  const irisW = packedH ? ownTexture('o', h.opacity ?? opaque()).r.lessThan(0.1).select(smoothstep(0.042, 0.035, uv().distance(vec2(0.125, 0.375))), float(0)) : float(0);
  const uvC: any = packedH ? (mix as any)(uv(), parallaxUV(uv(), float(0.011)), irisW) : uv();
  const farU = own('far', 0), skinU = own('skin', new THREE.Vector3(0.45, 0.3, 0.22));
  const tc0 = ownTexture('c', h.color, uvC), tn = ownTexture('n', h.normal);
  // bare scalp: the head's own mean skin tone, mottled like the rest of it, where the crop was painted
  const bareW: any = bare ? smoothstep(0.15, 0.85, attribute('hbare', 'float')).mul(float(1).sub(step(0.5, HV.x))) : float(0);
  const tc: any = bare ? vec4(mix(tc0.rgb, own('scalp', new THREE.Vector3(0.45, 0.3, 0.22)).mul(mx_noise_float(positionGeometry.mul(60)).mul(0.07).add(mx_noise_float(positionGeometry.mul(420)).mul(0.05)).add(1)), bareW), tc0.a) : tc0;
  const to = ownTexture('o', h.opacity ?? opaque());
  const tintU = own('tint', new THREE.Color(1, 1, 1)), neckU = own('neck', new THREE.Vector3());
  const fadeW = HV.y.mul(onBody ? 1 : 0);
  // keep the texture's fine detail (luminance ratio) while the colour moves to the body tone
  const eyeW = packed ? float(0) : eyeIsland(uv());
  const EYEDBG = typeof location !== 'undefined' && location.search.includes('eyedbg');
  // deep skin: a pale head's photo tinted dark keeps its small contrast, and one saturated tone over all of it read as brick (Walter,
  // oversight on board 185). The photo's own differences (sockets, jaw, cheeks, ears) are spread wider about the tone. ?oldbrick
  const ratio: any = tc.rgb.add(0.004).div(skinU.add(0.004)).clamp(0.08, 1.3); // (grey brows keep their grey)
  const tinted = spread ? pow(ratio, vec3(farU.mul(0.8).add(1), farU.add(1), farU.add(1))).mul(own('tone', new THREE.Vector3(0.3, 0.2, 0.15))) : packed ? mix(tc.rgb, tc.rgb.mul(tintU), to.b) : tc.rgb.mul(tintU); // (packed: the skin only; the tint coloured the teeth and the eyes)
  const skinC: any = mix(tinted, EYEDBG ? vec3(1, 0, 1) : eyeColour(tc.rgb, uv()), eyeW).mul(packedH ? float(1).sub(HV.w) : float(1)); // (age folds: the crease's shade, headMeshSteps)
  const neckV = neckU;
  const neckC = neckV.mul(dot(skinC, vec3(0.3, 0.6, 0.1)).div(dot(neckV, vec3(0.3, 0.6, 0.1)).add(1e-4)).clamp(0.6, 1.4));
  // at the seam itself the body colour wins outright (luminance too), so the edge disappears
  const seamC = mix(neckC, neckV, smoothstep(0.55, 1, HV.y));
  const cavity: any = packed ? (bare ? mix(to.g, float(1), bareW) : to.g) : float(1);
  // hair painted onto a Rocketbox scalp (no ICT packing): texels much darker than the head's own
  // measured skin colour. Lit as hair, not skin: rough, no subsurface, a fine strand break-up (the
  // skin lobes made it a glossy moulded helmet with clumped highlights)
  const hairM = packed ? float(0) : smoothstep(0.5, 0.28, dot(tc.rgb, vec3(0.3, 0.6, 0.1)).div(dot(skinU, vec3(0.3, 0.6, 0.1)).add(1e-4))).mul(isCard.select(float(0), float(1)));
  const strands = texture(hairStrands(), uv().mul(vec2(70, 9))).r;
  const hairC = tc.rgb.mul(tintU).mul(mix(float(0.78), float(1.12), strands));
  // measured openness is about light from all round: all of it on the sky's and the room's fill, but under a lamp or the sun the shadow map
  // and the relief already shade a fold, and it carved Nick's mouth and eyes (look critic, 25 December). There only what is truly closed
  // (nostrils, inner corners, the ear) keeps it. ?carved: as before
  const deepC: any = CARVED ? cavity : mix(cavity, float(1), smoothstep(0.28, 0.72, cavity).mul(0.8));
  if (packed && !CARVED) (m as any).aoNode = isCard.select(float(1), mix(cavity.div(deepC.max(0.05)).pow(1.7), float(1), fadeW));
  // (the head's own strip of neck: the same shade as on the body's, jawShade)
  const jU: any = own('jaw', new THREE.Vector3()), jK: any = own('jawK', 0), pg: any = positionGeometry, jd: any = jU.x.sub(pg.y), jawN: any = packed ? float(1).sub(jK.mul(smoothstep(-0.02, 0.014, jd)).mul(jd.sub(0.012).max(0).div(-0.05).exp()).mul(smoothstep(-0.03, 0.03, pg.z.sub(jU.y)).mul(0.55).add(0.45)).mul(float(1).sub(smoothstep(-0.045, -0.02, pg.z.sub(jU.z))))) : float(1);
  if (packed && onBody) m.facetGuard = fadeW; // (the strip as the body it lies on, so no step where they meet)
  const beardW: any = packed ? own('beard', 0).mul(float(1).sub(smoothstep(0.035, 0.08, jd))) : float(0), hairs: any = packed ? smoothstep(0.05, 0.5, mx_noise_float(pg.mul(1500))).mul(smoothstep(0.0011, 0.0004, fwidth(pg).length())) : float(0); // (cut hairs, a point each, gone before they are smaller than a pixel)
  const beardN: any = packed ? vec3(1).sub(vec3(...BEARD_TAKES).mul(beardW).mul(hairs.mul(0.8).add(0.85))).max(0.2) : vec3(1); // (on the strip that has the body's tone; above it the map has the beard)
  m.colorNode = isCard.select(to.rgb, mix(mix(skinC.mul(deepC), hairC, hairM), seamC.mul(beardN), fadeW).mul(jawN));
  // ?ictdbg=eye: the ICT eye texels in magenta (are the eyeballs drawn, and where)
  if (typeof location !== 'undefined' && location.search.includes('ictdbg=eye') && packed) m.colorNode = mix(m.colorNode as any, vec3(1, 0, 1), smoothstep(0.12, 0.08, to.r));
  // ?neckdbg: the head's mesh in red, fading to blue with its edge dissolve (hedge): which draw a neck fragment belongs to
  if (typeof location !== 'undefined' && location.search.includes('neckdbg')) m.colorNode = mix(vec3(0, 0, 1), vec3(1, 0, 1), HV.z) as any; // (magenta, not red: a red shirt read as the head in the stitch gate)
  // ?headlike: the head shaded like the body (no normal map, full skin weight): which term makes the seam band differ
  if (typeof location !== 'undefined' && location.search.includes('nrmview')) { (m as any).outputNode = vec4(normalView.mul(0.5).add(0.5), 1); }
  if (typeof location !== 'undefined' && location.search.includes('headlike')) { m.normalNode = normalView as any; m.skinWeightNode = isCard.select(float(0), float(1)); }
  // ?flatskin: head and body skin a flat 0.5 grey, so a step left at the seam is lighting/normals, not albedo
  if (typeof location !== 'undefined' && location.search.includes('flatskin')) m.colorNode = isCard.select(to.rgb, vec3(0.5));
  // ICT eyes (packed roughness < 0.1): out of the skin lighting. The warm transmission and the skin lobes reached the
  // sclera, which read red-brown, darker than the skin, in the theatre's dim warm key (Mrs. Cho at 85 mm, board_cine_09)
  // ...never in the neck band (hfade: 1 at the head's bottom edge, 0 from 65 mm up). The neck's lowest rows lie past the painted
  // maps, where roughness reads 0: they were shaded as eyeballs (capped luminance, no skin lighting), the dark strip with a
  // saw-tooth top above every ICT seam (boards 157, 161, 162; ?ictdbg=eye paints it). ?eyeneck
  const inBand = packed && !(typeof location !== 'undefined' && location.search.includes('eyeneck')) ? HV.y : float(0);
  const eyeP = packed ? smoothstep(0.12, 0.08, to.r).mul(float(1).sub(smoothstep(0.05, 0.5, inBand))) : float(0);
  m.skinWeightNode = isCard.select(float(0), packed ? mix(bare ? mix(to.b, float(1), bareW) : to.b, float(1), smoothstep(0.85, 0.99, inBand)).mul(float(1).sub(eyeP)) : float(1).sub(hairM).mul(float(1).sub(eyeW)));
  // inside the mouth it is dark: the lips shade the gums, the tongue's place and, less, the teeth (the maps' lower middle cells; lit
  // as if in the open they glowed orange behind a talking mouth). ?openmouth
  if (packed && !(typeof location !== 'undefined' && location.search.includes('openmouth'))) {
    const mouthOpen = own('mouth', 0);
    const row = step(0.25, uv().y).mul(step(uv().y, 0.5)), gum = row.mul(step(0.5, uv().x)).mul(step(uv().x, 0.75)), tooth = row.mul(step(0.25, uv().x)).mul(step(uv().x, 0.5));
    m.colorNode = (m.colorNode as any).mul(mix(vec3(1), vec3(0.2, 0.17, 0.17), gum)).mul(mix(float(1), mix(float(0.05), float(0.5), mouthOpen), tooth)); // (behind closed lips the teeth are in the dark: they drew a pale line along everyone's mouth)
    // where the lips meet they shade each other: that line stood lit from end to end, a bright thread across every closed mouth (the face
    // cell's v 0.464 above, 0.397 below at the middle, together at the corners: ict_tex.py). ?litlips
    if (!(typeof location !== 'undefined' && location.search.includes('litlips'))) {
      const f = uv().mul(2).sub(vec2(0, 1)), xa = f.x.sub(0.5).abs(), cU = float(0.464).sub(smoothstep(0.02, 0.08, xa).mul(0.0085)), cL = float(0.3965).add(smoothstep(0.03, 0.092, xa).mul(0.06));
      const meet = smoothstep(cU.add(0.009), cU.sub(0.001), f.y).mul(smoothstep(cL.sub(0.009), cL.add(0.001), f.y)).mul(smoothstep(0.1, 0.086, xa)).mul(step(uv().x, 0.5)).mul(step(0.5, uv().y));
      m.colorNode = (m.colorNode as any).mul(mix(vec3(1), vec3(0.3, 0.2, 0.2), meet));
    }
  }
  if (packed) { const c0 = m.colorNode as any, lum = dot(c0, vec3(0.2126, 0.7152, 0.0722)); m.colorNode = mix(c0, c0.mul(float(SCLERA_MAX).div(lum.max(SCLERA_MAX))), eyeP); }
  // packed heads' bottom edge: a screen-space dithered dissolve (hash threshold), so it works without MSAA (alpha-to-
  // coverage alone cut hard at the alpha test in software and non-MSAA paths). Only headMesh builds packed heads (hedge).
  const dith = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453));
  m.opacityNode = isCard.select(to.a, packed ? (EDGE_DITHER ? step(dith, smoothstep(0, 1, HV.z)) : smoothstep(0, 1, HV.z)) : float(1));
  // the smooth fade blends (the dither read as stubble over the darker neck under it): packed heads draw in the
  // transparent pass, still writing depth (one mesh: no sorting between its parts that matters at this fade)
  if (packed && !EDGE_DITHER) { m.transparent = true; m.depthWrite = true; }
  m.alphaTest = packed && !EDGE_DITHER ? 0.01 : 0.4;
  m.alphaToCoverage = !(packed && !EDGE_DITHER); // (with it the blended edge broke into specks)
  m.normalNode = isCard.select(normalView, normalMap(tn));
  // the neck (the 6.5 cm fade band above the seam) is matte: lit at 0.5 the nape under the hairline glowed (Teddy at 85 mm)
  // packed heads' seam band: the ICT roughness (glossier than our neck's 0.64) moves to our skin's along the same fade as the
  // colour. With matched albedo (?flatskin) the head's edge still read lighter than our neck under it: its specular
  // (board 146 follow-up). ?oldseamrough: the ICT roughness to the edge
  const OLD_SEAM_ROUGH = typeof location !== 'undefined' && location.search.includes('oldseamrough');
  m.roughnessNode = isCard.select(float(0.65), packed ? (OLD_SEAM_ROUGH || !onBody ? to.r : mix(bare ? mix(to.r, float(0.5), bareW) : to.r, float(0.64), smoothstep(0, 1, HV.y))) : mix(mix(mix(float(0.5), float(0.8), hairM), float(0.12), eyeW), float(0.7), HV.y.mul(0.85)));
  // warm transmission through ears and nose, like our own skin shader; none on the cards
  // scaled by the skin's own colour, so darker skin doesn't glow orange
  m.thicknessColorNode = isCard.select(vec3(0), skinC.mul(cavity).mul(vec3(1.1, 0.45, 0.3))); // (without the cavity the nostrils glowed from inside)
  m.thicknessScaleNode = isCard.select(float(0), float(typeof location !== 'undefined' && location.search.includes('trans0') ? 0 : 0.5).mul(float(1).sub(hairM)).mul(float(1).sub(eyeW)).mul(float(1).sub(eyeP)));
  m.thicknessPowerNode = float(3); m.thicknessDistortionNode = float(0.15);
  // (skin's F0 ~2.8%, as on the body: materials.ts characterMaterial. ?oldskinspec)
  if (!(typeof location !== 'undefined' && location.search.includes('oldskinspec'))) {
    // (dark skin takes less, or its grazing shine turns it ashen: materials.ts DEEP_SKIN)
    const sp = own('spec', 0.62);
    m.specularIntensityNode = isCard.select(float(1), packed ? mix(sp.mul(cavity), float(0.4).mul(float(1).sub(HV.w)), eyeP) : sp); // (the lids and lashes stand between an eyeball and most of what it would mirror: unshaded, the whites shone with the sunlit street)
  }
  // eye light (ICT corneas): a small catchlight from a soft source just above and left of the camera, as a film eye
  // light. Without an environment to reflect (the theatre at night) dark irises in narrowed lids read as empty sockets
  // (Mrs. Cho, board_cine_09); the catchlight is what makes an eye read as wet and alive. ?noeyelight to compare
  if (packed && !(typeof location !== 'undefined' && location.search.includes('noeyelight'))) {
    const R = reflect(positionViewDirection.negate(), normalView), L = vec3(-0.3, 0.42, 1).normalize();
    // the window or sky each wet eye mirrors, broad and soft like the photo heads' (a pinpoint alone read as glass), where the light really is
    const Lc = catchDir, tx = vec3(Lc.z, 0, Lc.x.negate()).normalize(), ty = Lc.cross(tx), off = R.sub(Lc.mul(dot(R, Lc))), wu = dot(off, tx).div(catchSize.x.mul(1.5)), wv = dot(off, ty).div(catchSize.y.mul(1.7));
    // the sky's strip above the houses: wide and soft, brightest at its top, cut off below by the roofs
    const sx = R.x.div(eyeSky.y), sy = R.y.sub(eyeSky.x).div(eyeSky.z), skyW: any = float(1).sub(smoothstep(0.5, 1, sx.mul(sx))).mul(float(1).sub(smoothstep(0.35, 1, sy.mul(sy)))).mul(step(0, R.z)).mul(eyeSky.w).mul(eyeSkyOn);
    m.eyeCatchNode = isCard.select(float(0), float(1).sub(smoothstep(0.55, 1.1, wu.mul(wu).mul(wu).mul(wu).add(wv.mul(wv).mul(wv).mul(wv)).sqrt())).mul(step(0, dot(R, Lc))).mul(1.6).add(NO_EYE_SKY ? float(0) : skyW).mul(eyeP));
    const glint = pow(max(dot(R, L), float(0)), float(120)).mul(0.9).add(pow(max(dot(R, L), float(0)), float(12)).mul(0.04));
    // and an eye fill: a floor of light on the eye (≈0.1 of its albedo), what a film eye light adds; nothing next to
    // daylight, but in a dim house the sclera no longer drops below the skin
    m.emissiveNode = isCard.select(vec3(0), vec3(1, 0.97, 0.92).mul(glint).add(tc.rgb.mul(0.1)).mul(eyeP).mul(eyeLight).mul(typeof location !== 'undefined' && location.search.includes('oldeyelight') ? 1 : 0)); // (a constant light of their own: in open shade, darker since the light step, the eyes glowed. The mirrored window above dims with the scene. ?oldeyelight)
  }
  // ?hnrmviz: the head's shading normal as colour (unlit): which way the neck faces, and front/back faces (red = back)
  if (typeof location !== 'undefined' && location.search.includes('hnrmviz')) { m.colorNode = vec3(0); m.roughnessNode = float(1); m.emissiveNode = mix(vec3(1, 0, 0), normalView.mul(0.5).add(0.5), float(frontFacing)); }
  HEAD_MATS.set(key, m);
  return m;
}

/** 0..1: how deep a skin tone is (linear rgb), over the range where shine and colour are treated differently (materials.ts DEEP_SKIN) */
function deepOf(lin: ArrayLike<number>) {
  const toS = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055), mel = 1 - (toS(lin[0]) * 0.3 + toS(lin[1]) * 0.59 + toS(lin[2]) * 0.11), u = Math.min(1, Math.max(0, (mel - DEEP_SKIN[0]) / (DEEP_SKIN[1] - DEEP_SKIN[0])));
  return u * u * (3 - 2 * u);
}

/** Linear-space tint that moves a head's measured skin colour onto a target (clamped ±25%; a lead's own baked head, made
 *  for that tone, takes a wider range so a render-side grade of the sheet tone reaches it as it reaches the body). */
export function tintFor(h: HeadAsset | HeadIndexEntry, targetHex: string, lo = 0.8, hi = 1.25): [number, number, number] {
  const src = ('meta' in h ? h.meta.skinRGB : h.skinRGB).map(toLin), dst = hexRGB(targetHex).map(toLin);
  // the darkest scans were photographed at half of what skin reflects: they may come up to a tone it does (30 Dec: such a face stayed black over a brown neck)
  if (hi < 2.4 && src[1] < 0.06) hi = 2.4;
  return [0, 1, 2].map((i) => Math.min(hi, Math.max(lo, (dst[i] + 0.005) / (src[i] + 0.005)))) as [number, number, number];
}

/**
 * Leads keep our strand-card hair: their head and hair share one draw (2 draws per character).
 * The head's vertices join the hair geometry tagged sub 5 (m1.y) with the fade in m0.x.
 */
/**
 * Our hair is grown on our own skull; the substituted head's scalp is narrower or wider. Move each
 * hair vertex radially (from the head centre) by the difference between the two scalps in its
 * direction: ours from the innermost hair (the roots lie on our scalp), theirs from the head's own
 * skin, both binned by direction (24 x 14 over the upper head) and smoothed.
 */
/** Our hair (GeoArrays) conformed to a substituted head drawn on its own (packed ICT heads with the sheet's hair:
 * the cast's own identities). headPos: the head mesh's bind-space positions. */
export function conformHairTo<T extends { position: Float32Array; vertexCount: number }>(hair: T, headPos: Float32Array, h: HeadAsset, fit: ReturnType<typeof fitHead>, lift: number, tight = 0): T {
  return runToEnd(conformHairToSteps(hair, headPos, h, fit, lift, tight));
}
/** conformHairTo sliced for the staged build (slice.ts) */
/**
 * Lift authored hair clear of the head it sits on: the conform moves its vertices by direction bins, but its coarse triangles
 * cut chords through the skull, and the inner cap (and scalp) showed through as smooth flat patches (Mayhew's temple). Each
 * haired scalp vertex casts out from the skull's centre; where the outermost hair triangle there is less than `gap` above the
 * scalp, that triangle's vertices (welded by position) move out by the shortfall. In place. ?oldhairlift
 */
export function* liftHairOffScalpSteps(hair: Float32Array, idx: ArrayLike<number>, headPos: Float32Array, h: HeadAsset, fit: ReturnType<typeof fitHead>, lift: number, gap = 0.0045): Generator<void, number> {
  if (!h.hair || (typeof location !== 'undefined' && location.search.includes('oldhairlift'))) return 0;
  let t0 = performance.now(), lifted = 0;
  const lm = h.meta.landmarks.Head, c0 = fit.map(lm[0], lm[1], lm[2]), c = [c0[0], c0[1] + lift - 0.02, c0[2]];
  const n = hair.length / 3, weld = new Map<string, number>(), id = new Int32Array(n);
  for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const k = `${Math.round(hair[v * 3] * 2e4)},${Math.round(hair[v * 3 + 1] * 2e4)},${Math.round(hair[v * 3 + 2] * 2e4)}`; let w = weld.get(k); if (w === undefined) { w = v; weld.set(k, w); } id[v] = w; }
  const total = new Float32Array(n);
  // triangles by direction (a cube map, 16x16 a face, every cell their corners' box touches on the faces they span)
  const RES = 16, cells = new Map<number, number[]>();
  const face = (x: number, y: number, z: number, out: number[]) => { const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); const f = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5, m = Math.max(ax, ay, az) || 1; out[0] = f; out[1] = (f < 2 ? y : x) / m; out[2] = (f < 4 && f > 1 ? z : f < 2 ? z : y) / m; };
  const q = (x: number) => Math.min(RES - 1, Math.max(0, Math.floor((x + 1) * 0.5 * RES))), o = [0, 0, 0];
  for (let pass = 0; pass < 3; pass++) {
    cells.clear();
    for (let i = 0; i < idx.length; i += 3) {
      if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      const f: number[] = [], u: number[] = [], w: number[] = [];
      for (let e = 0; e < 3; e++) { const v = idx[i + e]; face(hair[v * 3] - c[0], hair[v * 3 + 1] - c[1], hair[v * 3 + 2] - c[2], o); f.push(o[0]); u.push(o[1]); w.push(o[2]); }
      if (f[0] === f[1] && f[1] === f[2]) { for (let a = q(Math.min(...u)); a <= q(Math.max(...u)); a++) for (let b = q(Math.min(...w)); b <= q(Math.max(...w)); b++) { const k = (f[0] * RES + a) * RES + b; (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); } }
      else for (const ff of new Set(f)) { const k = -1 - ff; (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); } // (across a cube edge: tested for the whole face)
    }
    const need = new Float32Array(n); let any = 0;
    for (let v = 0; v < headPos.length / 3; v++) {
      if ((v & 63) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      if (h.kind[v] || h.hair[v] < 96) continue;
      const dx = headPos[v * 3] - c[0], dy = headPos[v * 3 + 1] - c[1], dz = headPos[v * 3 + 2] - c[2], r = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, X = dx / r, Y = dy / r, Z = dz / r;
      face(dx, dy, dz, o);
      let best = -1, bt = 0;
      for (const k of [(o[0] * RES + q(o[1])) * RES + q(o[2]), -1 - o[0]]) for (const i of cells.get(k) ?? []) {
        const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3;
        const e1x = hair[B] - hair[A], e1y = hair[B + 1] - hair[A + 1], e1z = hair[B + 2] - hair[A + 2], e2x = hair[C] - hair[A], e2y = hair[C + 1] - hair[A + 1], e2z = hair[C + 2] - hair[A + 2];
        const px = Y * e2z - Z * e2y, py = Z * e2x - X * e2z, pz = X * e2y - Y * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
        const tx = c[0] - hair[A], ty = c[1] - hair[A + 1], tz = c[2] - hair[A + 2], a = (tx * px + ty * py + tz * pz) / det; if (a < 0 || a > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, b = (X * qx + Y * qy + Z * qz) / det; if (b < 0 || a + b > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > bt) { bt = t; best = i; }
      }
      // (hair far inside, or none here: not a chord across the skull)
      const d = r + gap - bt; if (best < 0 || d <= 0 || d > 0.01) continue;
      any++; for (let e = 0; e < 3; e++) { const w = id[idx[best + e]]; need[w] = Math.max(need[w], d); }
    }
    if (!any) break;
    // eased out over the neighbours (0.3 of the distance), at most 6 mm in all: unbounded it stood out over the ears
    for (let it = 0; it < 4; it++) for (let i = 0; i < idx.length; i += 3) { if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } for (let e = 0; e < 3; e++) {
      const a = id[idx[i + e]], b = id[idx[i + (e + 1) % 3]]; if (!need[a] && !need[b]) continue;
      const l = 0.3 * Math.sqrt((hair[a * 3] - hair[b * 3]) ** 2 + (hair[a * 3 + 1] - hair[b * 3 + 1]) ** 2 + (hair[a * 3 + 2] - hair[b * 3 + 2]) ** 2);
      if (need[a] - l > need[b]) need[b] = need[a] - l; else if (need[b] - l > need[a]) need[a] = need[b] - l;
    } }
    for (let v = 0; v < n; v++) if (id[v] === v) { need[v] = Math.min(need[v], 0.006 - total[v]); total[v] += need[v]; }
    for (let v = 0; v < n; v++) { const d = need[id[v]]; if (!(d > 0)) continue; const dx = hair[v * 3] - c[0], dy = hair[v * 3 + 1] - c[1], dz = hair[v * 3 + 2] - c[2], k = d / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); hair[v * 3] += dx * k; hair[v * 3 + 1] += dy * k; hair[v * 3 + 2] += dz * k; lifted++; }
  }
  return lifted;
}
export function* conformHairToSteps<T extends { position: Float32Array; vertexCount: number }>(hair: T, headPos: Float32Array, h: HeadAsset, fit: ReturnType<typeof fitHead>, lift: number, tight = 0): Generator<void, T> {
  // (without the scalp coverage: only the leads' merged head + hair draw paints it)
  return { ...hair, position: (yield* conformHairSteps(hair.position, hair.vertexCount, headPos, h, fit, lift, tight, false)).pos };
}
function* conformHairSteps(pos: Float32Array, hn: number, P: Float32Array, h: HeadAsset, fit: ReturnType<typeof fitHead>, lift: number, tight = 0, wantCov = true): Generator<void, { pos: Float32Array; cov: Float32Array }> {
  let t0 = performance.now();
  const lm = h.meta.landmarks.Head, c0 = fit.map(lm[0], lm[1], lm[2]), c = [c0[0], c0[1] + lift - 0.02, c0[2]];
  const NA = 24, NE = 14, E0 = -0.75, E1 = Math.PI / 2;
  const bin = (x: number, y: number, z: number) => {
    const dx = x - c[0], dy = y - c[1], dz = z - c[2], r = Math.hypot(dx, dy, dz) || 1;
    const el = Math.asin(dy / r); if (el < E0) return { b: -1, r };
    const a = Math.floor(((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * NA) % NA, e = Math.min(NE - 1, Math.floor(((el - E0) / (E1 - E0)) * NE));
    return { b: e * NA + a, r };
  };
  const ours = new Float32Array(NA * NE).fill(Infinity), theirs = new Float32Array(NA * NE).fill(0);
  for (let v = 0; v < hn; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const { b, r } = bin(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); if (b >= 0) ours[b] = Math.min(ours[b], r); }
  // theirs: a high percentile, not the max (the ears sit in the side bins and would push the hair out)
  const lists: number[][] = Array.from({ length: NA * NE }, () => []);
  for (let v = 0; v < P.length / 3; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } if (h.kind[v]) continue; const { b, r } = bin(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (b >= 0) lists[b].push(r); }
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  lists.forEach((l, i) => { if (l.length) { l.sort((x, y) => x - y); theirs[i] = l[Math.min(l.length - 1, Math.floor(l.length * 0.7))]; } });
  // delta per bin (where both are known), filled and smoothed over neighbours
  let d = new Float32Array(NA * NE), known = new Uint8Array(NA * NE);
  for (let i = 0; i < NA * NE; i++) if (Number.isFinite(ours[i]) && theirs[i] > 0) { d[i] = theirs[i] - (ours[i] - 0.0015) - tight; known[i] = 1; }
  for (let it = 0; it < 12; it++) {
    const nd = new Float32Array(d), nk = new Uint8Array(known);
    for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) {
      const i = e * NA + a; let s = 0, w = 0;
      for (const [de, da] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const ee = e + de; if (ee < 0 || ee >= NE) continue; const j = ee * NA + ((a + da + NA) % NA); if (known[j]) { s += d[j] * (de || da ? 1 : 2); w += de || da ? 1 : 2; } }
      if (w) { nd[i] = s / w; nk[i] = 1; }
    }
    d = nd; known = nk;
  }
  { // test metrics (scene=rocketbox report.conform)
    const ks = [...Array(NA * NE).keys()].filter((i) => Number.isFinite(ours[i]) && theirs[i] > 0);
    const m = (f: (i: number) => number) => +(ks.reduce((t, i) => t + f(i), 0) / (ks.length || 1)).toFixed(4);
    ((globalThis as any).__conform ??= []).push({ bins: ks.length, ours: m((i) => ours[i]), theirs: m((i) => theirs[i]), d: m((i) => d[i]) });
  }
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  const leB = h.meta.landmarks.LEye, reB = h.meta.landmarks.REye;
  const browLine = (fit.map(leB[0], leB[1], leB[2])[1] + fit.map(reB[0], reB[1], reB[2])[1]) / 2 + lift + 0.022;
  const out = Float32Array.from(pos);
  for (let v = 0; v < hn; v++) {
    if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const dx = x - c[0], dy = y - c[1], dz = z - c[2], r = Math.hypot(dx, dy, dz) || 1;
    // bilinear over the bins (no steps between neighbouring bins); below the head's range: the edge row
    const fa = ((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * NA - 0.5, fe = Math.max(0, Math.min(NE - 1, ((Math.asin(dy / r) - E0) / (E1 - E0)) * NE - 0.5));
    const a0 = Math.floor(fa), e0 = Math.min(NE - 2, Math.floor(fe)), ta = fa - a0, te = Math.min(1, fe - e0);
    const at = (e: number, a: number) => { const i = e * NA + ((a % NA) + NA) % NA; return known[i] ? d[i] : 0; };
    const dd = (at(e0, a0) * (1 - ta) + at(e0, a0 + 1) * ta) * (1 - te) + (at(e0 + 1, a0) * (1 - ta) + at(e0 + 1, a0 + 1) * ta) * te;
    const k = (r + dd) / r;
    out[v * 3] = c[0] + (x - c[0]) * k; out[v * 3 + 1] = c[1] + (y - c[1]) * k; out[v * 3 + 2] = c[2] + (z - c[2]) * k;
    // over the face: never below this head's brow (its eyes sit higher than ours: Carmen's fringe hung over her eyes)
    if (out[v * 3 + 2] - c[2] > 0.035 && Math.abs(out[v * 3] - c[0]) < 0.075 && out[v * 3 + 1] < browLine) out[v * 3 + 1] = browLine + (out[v * 3 + 1] - browLine) * 0.15;
  }
  // scalp coverage on the head (painted hair base under the cards, so no skin shows between them):
  // bins that hold hair roots, blurred once (a soft hairline), outer scalp surface only
  let g = new Float32Array(NA * NE); for (let i = 0; i < NA * NE; i++) g[i] = Number.isFinite(ours[i]) ? 1 : 0;
  { const gb = new Float32Array(NA * NE); for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { let t = 0, w = 0; for (const [de, da] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const ee = e + de; if (ee < 0 || ee >= NE) continue; const wt = de || da ? 1 : 2; t += g[ee * NA + ((a + da + NA) % NA)] * wt; w += wt; } gb[e * NA + a] = t / w; } g = gb; }
  const le = h.meta.landmarks.LEye, re = h.meta.landmarks.REye, eyeY = (fit.map(le[0], le[1], le[2])[1] + fit.map(re[0], re[1], re[2])[1]) / 2 + lift;
  const cov = new Float32Array(P.length / 3);
  if (wantCov) for (let v = 0; v < cov.length; v++) {
    if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    if (h.kind[v]) continue;
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], dx = x - c[0], dy = y - c[1], dz = z - c[2], r = Math.hypot(dx, dy, dz) || 1;
    const el = Math.asin(dy / r); if (el < E0) continue;
    const fa = ((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * NA - 0.5, fe = Math.max(0, Math.min(NE - 1, ((el - E0) / (E1 - E0)) * NE - 0.5));
    const a0 = Math.floor(fa), e0 = Math.min(NE - 2, Math.floor(fe)), ta = fa - a0, te = Math.min(1, fe - e0);
    const at = (e: number, a: number) => g[e * NA + ((a % NA) + NA) % NA];
    const gv = (at(e0, a0) * (1 - ta) + at(e0, a0 + 1) * ta) * (1 - te) + (at(e0 + 1, a0) * (1 - ta) + at(e0 + 1, a0 + 1) * ta) * te;
    const b = bin(x, y, z).b, th = b >= 0 ? theirs[b] : 0;
    const outer = th > 0 ? Math.min(1, Math.max(0, (r - th * 0.9) / (th * 0.08))) : 0;
    // hairline from the head's own eye line: ~6.5 cm above the eyes at the front, 2 cm at the sides,
    // 5 cm below at the nape (blended by azimuth), soft over ~2 cm
    const az = Math.abs(Math.atan2(dx, dz)), fr = Math.min(1, Math.max(0, (1.6 - az) / 0.7)), bk = Math.min(1, Math.max(0, (az - 1.6) / 0.8));
    const line = eyeY + 0.02 + fr * 0.045 - bk * 0.07;
    const above = Math.min(1, Math.max(0, (y - line + 0.006) / 0.02));
    cov[v] = Math.min(1, Math.max(0, (gv - 0.35) / 0.4)) * outer * above;
  }
  return { pos: out, cov };
}

export function headWithHairMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, hair: GeoArrays, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, o: HeadMeshOpts) { return runToEnd(headWithHairMeshSteps(h, fit, hair, skeleton, bindMatrix, o)); }
/** headWithHairMesh sliced for the staged build (slice.ts) */
export function* headWithHairMeshSteps(h: HeadAsset, fit: ReturnType<typeof fitHead>, hair: GeoArrays, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, o: HeadMeshOpts): Generator<void, THREE.SkinnedMesh> {
  const tmp = yield* headMeshSteps(h, fit, skeleton, bindMatrix, { ...o, noCards: true });
  let t0 = performance.now();
  const hg = tmp.geometry;
  const P = hg.attributes.position.array as Float32Array, N = hg.attributes.normal.array as Float32Array, U = hg.attributes.uv.array as Float32Array;
  const F = hg.attributes.hfade.array as Float32Array, idx = hg.index!.array;
  const n = P.length / 3, hn = hair.vertexCount;
  const conf = yield* conformHairSteps(hair.position as Float32Array, hn, P, h, fit, o.lift, o.hairTight ?? 0, true);
  t0 = performance.now();
  hair = { ...hair, position: conf.pos };
  // the hair's own base colour and grey amount, for the painted scalp under it
  const avg = (a: ArrayLike<number>, k: number, c: number) => { let t = 0; for (let v = 0; v < hn; v++) t += a[v * k + c]; return t / Math.max(1, hn); };
  const hairCA = [0, 1, 2].map((c) => avg(hair.cA, 3, c)), hairGrey = avg(hair.m1, 4, 2);
  const cat = (a: ArrayLike<number>, k: number, extra: (v: number, c: number) => number, Ctor: any = Float32Array) => { const out = new Ctor((hn + n) * k); out.set(a as any); for (let v = 0; v < n; v++) for (let c = 0; c < k; c++) out[(hn + v) * k + c] = extra(v, c); return out; };
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(cat(hair.position, 3, (v, c) => P[v * 3 + c]), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(cat(hair.normal, 3, (v, c) => N[v * 3 + c]), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(cat(hair.uv, 2, (v, c) => U[v * 2 + c]), 2));
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(cat(hair.skinIndex, 4, (v, c) => h.sj[v * 4 + c], Uint16Array), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(cat(hair.skinWeight, 4, (v, c) => h.sw[v * 4 + c]), 4));
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  geo.setAttribute('cA', new THREE.BufferAttribute(cat(hair.cA, 3, (_v, c) => hairCA[c]), 3));
  geo.setAttribute('cB', new THREE.BufferAttribute(cat(hair.cB, 3, () => 0), 3));
  geo.setAttribute('m0', new THREE.BufferAttribute(cat(hair.m0, 4, (v, c) => (c === 0 ? F[v] : c === 2 ? conf.cov[v] : 1)), 4));
  geo.setAttribute('m1', new THREE.BufferAttribute(cat(hair.m1, 4, (_v, c) => (c === 0 ? 7 : c === 1 ? 5 : c === 2 ? hairGrey : 0)), 4));
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  const I = new Uint32Array(hair.index.length + idx.length); I.set(hair.index); for (let i = 0; i < idx.length; i++) I[hair.index.length + i] = idx[i] + hn;
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  // strand directions from the conformed card positions (the face part gets unused ones)
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  geo.setAttribute('tangent', new THREE.BufferAttribute(yield* strandTangentsSteps(geo.attributes.position.array, geo.attributes.uv.array, I, hn + n), 4));
  geo.computeBoundingSphere();
  tmp.geometry.dispose();
  const bt = o.bodyTone ? hexRGB(o.bodyTone).map(toLin) as [number, number, number] : null;
  const m = new THREE.SkinnedMesh(geo, hairMaterial({ color: h.color, normal: h.normal, tint: o.tint ?? [1, 1, 1], bodyLin: bt, pomade: (o.hairTight ?? 0) > 0, eyes: !(h.meta as { packed?: boolean }).packed }));
  m.bind(skeleton, bindMatrix);
  m.frustumCulled = false; m.castShadow = true;
  m.receiveShadow = !(typeof location !== 'undefined' && location.search.includes('hrecv0')); // (as headMesh: the leads' head + hair draw)
  return m;
}

