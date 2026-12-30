/**
 * Modelled garments (Rocketbox clothed bodies, MIT; tools/characters/build-rb-garments.ts) fitted
 * onto our parametric bodies. The asset is the clothed body minus hands and bare skin, skinned to
 * our joint indices, with the Biped's rest joints as landmarks. Fitting, per body:
 *   1. skeleton map: each joint carries its vertices from the Biped bone (head → child) onto ours
 *      (translation, minimal rotation, length scale), blended by the skin weights (LBS-style);
 *   2. girth: torso slices (front, back, sides separately) and limb slices are scaled so the
 *      garment keeps its own ease over THIS body (a barrel chest, a thick waist, long thin limbs);
 *   3. restyle edits for 1974 (trouser flare from the knee, a suppressed jacket waist);
 *   4. collision: anything still inside the body plus a minimum ease is pushed out along the body
 *      normal, and the push is smoothed over the garment so it never creases.
 * The fitted mesh is a third skinned draw with its own textured material (colour, normal, roughness).
 */
import { own, ownTexture, type Look } from '../render/perObject';
import { kitShape, loadKitShape } from './kitShape';
import { beltHidden, beltParts, sizeBuckle, type BeltLook } from './belt';
import { releaseAfterUpload } from '../render/releaseTexture';
import { SLICE_MS, runToEnd } from '../slice';
import { fastTangentsSteps } from '../render/tangents';
import * as THREE from 'three/webgpu';
import { readContainer, formatReady } from '../format';
import { vec4, varying, faceDirection, attribute, texture, positionGeometry, normalGeometry, normalView, normalMap, positionView, dFdx, dFdy, cross, dot, sign, length, fwidth, cos, atan, fract, floor, step, mix, max, mx_noise_float, smoothstep, sin, pow, abs, vec3, float, normalize, uv as uvNode, min } from 'three/tsl';
import { fabricMaps } from '../render/materials';
import { JOINTS } from '../rig';
import { loadTexture, type QualityName } from '../../render/Textures';

import { fitGarment, fitGarmentSteps, type GarmentAsset as GA, type FitBody, type GarmentStyle, type FitResult } from './garmentFit';
export { fitGarment, fitGarmentSteps, type FitBody, type GarmentStyle, type FitResult };
export type GarmentAsset = GA<THREE.Texture>;

const cache = new Map<string, Promise<GarmentAsset>>();
/** garments already loaded, by id: Character builds are synchronous, so leads' kits are preloaded (factory) */
const READY = new Map<string, GarmentAsset>();
export const readyGarment = (id: string) => READY.get(id);
export const readyGarmentData = (id: string) => (kitShape(id) as GarmentAsset | undefined) ?? READY.get(id);
export const loadGarmentData = (base: string, id: string) => loadKitShape(base, id) as Promise<GarmentAsset>;

/** o.renderer + o.ktx2 (the maps rbg/index.json lists as encoded): the engine's shared KTX2 tiers (src/render/Textures.ts),
 *  picked by quality preset (Medium 1K, High 2K). Without them (headless tools, tests): the full-size WebP masters. */
export function loadGarment(base: string, id: string, o: { quality?: QualityName; renderer?: THREE.Renderer; ktx2?: string[] } = {}): Promise<GarmentAsset> {
  const q = o.quality ?? 'high', key = base + id + ':' + q;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const [buf] = await Promise.all([fetch(`${base}${id}.bin`).then((r) => r.arrayBuffer()), formatReady()]);
      const c = readContainer(buf), b = c.blobs;
      const tl = new THREE.TextureLoader();
      const tex = (s: string, srgb: boolean) => o.renderer && o.ktx2?.includes(s)
        // KTX2 (pre-flipped by the encoder; colour space from its sidecar json); the UV atlas doesn't tile: clamp
        ? loadTexture(o.renderer, `${base}${id}_${s}`, { quality: q }).then((t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.name = `${/rbh\/$/.test(base) ? 'hair' : 'garment'}:${id}_${s}`; return releaseAfterUpload(t, o.renderer); })
        : tl.loadAsync(`${base}${id}_${s}.webp`).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = true; t.anisotropy = 8; t.name = `${/rbh\/$/.test(base) ? 'hair' : 'garment'}:${id}_${s}`; return t; });
      const has = (k: string) => !c.meta.maps || c.meta.maps.includes(k);
      const [cm, nm, rm] = await Promise.all([tex('c', true), has('n') ? tex('n', false) : null, has('r') ? tex('r', false) : null]);
      const mh = c.meta.kind === 'mh';
      return { meta: c.meta, pos: (b.get('pos') as Float32Array) ?? new Float32Array(0), nrm: (b.get('nrm') as Int8Array) ?? new Int8Array(0), uv: b.get('uv') as Uint16Array, sj: (b.get('sj') as Uint8Array) ?? new Uint8Array(0), sw: (b.get('sw') as Uint8Array) ?? new Uint8Array(0), idx: b.get('idx') as Uint16Array,
        ...(mh ? { hung: b.get('hung') as Uint8Array | undefined, ref: b.get('ref') as Uint16Array, w: b.get('w') as Float32Array, off: b.get('off') as Float32Array, hide: b.get('hide') as Uint16Array, piece: b.get('piece') as Uint8Array | undefined, role: b.get('role') as Uint8Array | undefined, fab: b.get('fab') as Uint8Array | undefined, slot: b.get('slot') as Uint8Array | undefined, vcol: b.get('vcol') as Uint8Array | undefined, idx_l2: b.get('idx_l2') as Uint16Array | undefined, idx_l3: b.get('idx_l3') as Uint16Array | undefined } : {}), maps: { c: cm, n: nm, r: rm } };
    })();
    p.then((g) => READY.set(id, g)).catch(() => undefined);
    cache.set(key, p);
  }
  return p;
}

/* ---- kits on demand (9.4 textures: every kit's maps were loaded and uploaded at init, ~95 MB compressed on High) ----
 * The factory sets the loader; a build asks for its kit (requestKit) and draws our pieces until it is loaded, spawnAsync and
 * ensureCastHeads await it (ensureKits). Builds hold the kits they draw (acquireKit/releaseKit); kits no build holds stay
 * loaded up to the pool size (tier-sized), least recently released evicted first: maps, materials and cache entry. */
let kitLoader: ((id: string) => Promise<GarmentAsset>) | null = null, kitPool = 4;
const kitLoads = new Map<string, Promise<GarmentAsset | null>>(), kitRefs = new Map<string, number>(), kitIdle: string[] = [];
/** capHits: sync-spawned characters shown on our pieces because their kit took longer than the hide cap (Character) */
export const kitStats = { loads: 0, evictions: 0, capHits: 0 };
export function setKitLoader(fn: (id: string) => Promise<GarmentAsset>, pool: number) { kitLoader = fn; kitPool = pool; }
/** loads these kits' maps (once each); failures warn and resolve */
export function ensureKits(ids: readonly (string | null | undefined)[]): Promise<void> {
  return Promise.all(ids.map((id) => {
    if (!id || READY.has(id) || !kitLoader) return null;
    let p = kitLoads.get(id);
    if (!p) {
      kitStats.loads++;
      p = kitLoader(id).then((g) => { READY.set(id, g); if (!kitRefs.get(id)) idle(id); return g; }, (e) => { console.warn('characters: kit', id, e); return null; });
      kitLoads.set(id, p);
    }
    return p;
  })).then(() => undefined);
}
/** the kit if loaded; else starts its load (the next build gets it) */
export function requestKit(id: string): GarmentAsset | undefined {
  const g = READY.get(id);
  if (!g) void ensureKits([id]);
  return g;
}
export function acquireKit(id: string) { kitRefs.set(id, (kitRefs.get(id) ?? 0) + 1); const i = kitIdle.indexOf(id); if (i >= 0) kitIdle.splice(i, 1); }
export function releaseKit(id: string) { const n = (kitRefs.get(id) ?? 0) - 1; if (n > 0) { kitRefs.set(id, n); return; } kitRefs.delete(id); idle(id); }
function idle(id: string) {
  if (!kitLoader || !READY.has(id)) return;
  if (!kitIdle.includes(id)) kitIdle.push(id);
  while (kitIdle.length > kitPool) evictKit(kitIdle.shift()!);
}
function evictKit(id: string) {
  const g = READY.get(id); if (!g) return;
  READY.delete(id); kitLoads.delete(id); kitStats.evictions++;
  for (const k of [...cache.keys()]) if (k.slice(0, k.lastIndexOf(':')).endsWith('/' + id)) cache.delete(k);
  for (const [k, m] of MAT) if (k.startsWith(id + '|')) { m.dispose(); MAT.delete(k); } // (the shared cloth stays: it holds no kit's pictures)
  for (const t of [g.maps.c, g.maps.n, g.maps.r]) t?.dispose();
}
export const kitsLoaded = () => [...READY.keys()].filter((id) => kitLoads.has(id));

/** a pattern's repeat in metres, by id (1..12; wardrobe/kits.ts gives the wearer's own as a fraction of it) */
export const PATTERN_REPEAT = [0.011, 0.011, 0.085, 0.022, 0.014, 0.045, 0.06, 0.012, 0.03, 0.01, 0.006, 0.005];
/** the same patterns as ties were woven and printed: figures of 1 to 2 cm, stripes of a finger's width */
const TIE_REPEAT = [1, 0.6, 0.35, 0.7, 1, 0.3, 0.3, 2.2, 1, 1, 1, 1];
const OLD_CLOTH = typeof location !== 'undefined' && location.search.includes('oldcloth');
/** the slots whose cloth is measured: top, bottom, outer, tie */
const MEASURED = [1, 2, 3, 5];
const CLOTHS = new WeakMap<GarmentAsset, Look>();
function clothOf(g: GarmentAsset, pos: Float32Array): Look {
  let l = CLOTHS.get(g); if (!l) { const u = MEASURED.map(() => ({ value: new THREE.Vector3(1.5, 1.5, 0.4) })); measureCloth(g, pos, u); CLOTHS.set(g, (l = Object.fromEntries(MEASURED.map((k, i) => [`cloth${k}`, u[i].value])))); }
  return l;
}
/** a draped kit's cloth per slot (1 top, 2 bottom, 3 outer), once: metres of cloth per atlas unit across and along, and its median luminance (linear) */
function measureCloth(g: GarmentAsset, pos: Float32Array, u: { value: THREE.Vector3 }[]) {
  const { idx, uv, slot, vcol } = g; if (!slot) return;
  for (const [at, k] of MEASURED.entries()) {
    let aa = 0, ab = 0, bb = 0, ac = 0, bc = 0; const lum: number[] = [];
    for (let i = 0; i < idx.length; i += 3) { if (slot[idx[i]] !== k) continue; for (let c = 0; c < 3; c++) {
      const a = idx[i + c], b = idx[i + ((c + 1) % 3)], du = ((uv[a * 2] - uv[b * 2]) / 65535) ** 2, dv = ((uv[a * 2 + 1] - uv[b * 2 + 1]) / 65535) ** 2, d = (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
      aa += du * du; ab += du * dv; bb += dv * dv; ac += du * d; bc += dv * d; // d = x du + y dv, least squares
    } }
    const det = aa * bb - ab * ab; if (det <= 0) continue;
    if (vcol) for (let v = 0; v < slot.length; v++) if (slot[v] === k) lum.push(0.2126 * lin1(vcol[v * 3]) + 0.7152 * lin1(vcol[v * 3 + 1]) + 0.0722 * lin1(vcol[v * 3 + 2]));
    lum.sort((a, b) => a - b);
    const x = (ac * bb - bc * ab) / det, y = (bc * aa - ac * ab) / det; if (x > 0 && y > 0) u[at].value.set(Math.sqrt(x), Math.sqrt(y), Math.max(0.004, lum[Math.floor(lum.length * 0.6)] ?? 0.4));
  }
}
const lin1 = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

let MAT = new Map<string, THREE.Material>();
/** a kit of our own pieces (fabrics and slots per vertex): all of them share one cloth, their pictures and measures come from the mesh
 *  (userData.maps, userData.look). One for each set of pictures a kit ships, and for draped and fitted kits */
const sharesCloth = (g: GarmentAsset) => g.meta.kind === 'mh' && !!g.fab && !!g.slot;
/** the others: cached per kit AND its maps: the warm-up draws a kit on 1x1 placeholder maps (same graph, same program); keyed by id
 *  alone, that placeholder material was then handed to every real build of the kit */
const matKey = (g: GarmentAsset) => sharesCloth(g) ? `cloth|${g.hung ? 1 : 0}${g.maps.n ? 1 : 0}${g.maps.r ? 1 : 0}` : `${g.meta.id}|${g.maps.c?.uuid ?? '-'}|${g.maps.n?.uuid ?? '-'}|${g.maps.r?.uuid ?? '-'}`;
export function garmentMaterial(g: GarmentAsset) {
  const key = matKey(g);
  let m = MAT.get(key);
  if (!m) {
    const mh = g.meta.kind === 'mh';
    const one = sharesCloth(g), tx = (k: 'c' | 'n' | 'r') => (one ? ownTexture(k, g.maps[k]!, uvNode()) : texture(g.maps[k]!, uvNode()));
    const mm = new THREE.MeshPhysicalNodeMaterial({ ...(one ? {} : { map: g.maps.c, normalMap: g.maps.n, roughnessMap: g.maps.r }), roughness: g.maps.r ? 1 : 0.85, metalness: 0, side: mh ? THREE.DoubleSide : THREE.FrontSide });
    if (!mh) mm.normalScale.set(1, -1); // 3ds Max (DirectX-style) green channel
    if (typeof location !== 'undefined' && location.search.includes('neckdbg')) (mm as any).outputNode = vec4(0, 1, 1, 1); // (the stitch gate: garments cyan)
    if (mh && g.fab) {
      // detail layers over the garment's own maps:
      //  - fabric micro-relief (CC0 Poly Haven scans, triplanar in rest pose, 0.27 m tiles) by fabric:
      //    wool herringbone, gabardine twill, jersey, poplin, corduroy; polyester stays smooth
      //  - generated folds where cloth bunches over joints (creaseField)
      //  - roughness and sheen by fabric (polyester and satin ties shine, wool and jersey stay matte)
      const p = positionGeometry;
      // fabric, fold strength and slot in one varying: WebGPU's default device takes 16 fragment inputs, front_facing among them, and
      // this material used 17 in the game (its pipeline failed and the clothing was not drawn). tools/characters/varyings.ts
      const pk = varying(vec3(attribute('gfab', 'float'), attribute('gcrease', 'vec2').x, g.slot ? attribute('gslot', 'float') : float(0)), 'vGarment'), fab = pk.x, cr = pk.y;
      const tq = p.div(0.27), tw0 = pow(abs(normalGeometry), vec3(4)), tw = tw0.div(tw0.x.add(tw0.y).add(tw0.z).add(1e-5));
      const tri = (t: THREE.Texture) => texture(t, tq.yz).mul(tw.x).add(texture(t, tq.xz).mul(tw.y)).add(texture(t, tq.xy).mul(tw.z));
      const fa = tri(fabricMaps.a), fb = tri(fabricMaps.b);
      const sel = (i: number) => smoothstep(0.5, 0, abs(fab.sub(i)));
      const weave: any = fa.x.mul(sel(0)).add(fa.y.mul(sel(1))).add(fa.z.mul(sel(2))).add(fb.x.mul(sel(3))).add(fb.y.mul(sel(4))).add(fb.x.mul(0.15).mul(sel(5)));
      // folds: ridges across the bone; the ring coordinate is rebuilt per pixel from the rest position and the
      // site axis (smooth derivative), and the ridge is differentiated analytically (strength and the
      // breakup mask held constant), so the bump has no per-triangle steps
      const gx = attribute('gaxis', 'vec4'), ringC = dot(p, gx.xyz).add(gx.w);
      // outerwear folds broader (heavier cloth): 110 rad/m vs 170
      const freq = g.slot ? pk.z.equal(3).select(float(110), float(170)) : float(170);
      const phase = ringC.mul(freq).add(mx_noise_float(p.mul(40)).mul(3.5));
      const ring = sin(phase).mul(0.5).add(0.5), mask = smoothstep(-0.2, 0.4, mx_noise_float(p.mul(18)));
      // where neighbouring vertices belong to different fold sites (or none) the interpolated axis/offset is
      // meaningless and ringC swings by decimetres across a pixel: no folds there (true cloth: ~1-2 mm per pixel)
      const foldOk = smoothstep(0.012, 0.004, fwidth(ringC));
      const foldK = (typeof location !== 'undefined' && location.search.includes('nofolds') ? float(0) : cr).mul(mask).mul(foldOk).mul(8).mul(3).mul(ring.mul(ring)).mul(cos(phase).mul(0.5).mul(freq)); // d(8·s·m·ring³)/d(ringC)
      // the weave only where a pixel is finer than the weave (else the screen-space bump aliases into sparkle)
      const px = length(fwidth(p)), weaveFade = smoothstep(0.004, 0.0015, px), wv = weave.mul(0.22).mul(weaveFade);
      const base = g.maps.n && !(typeof location !== 'undefined' && location.search.includes('kitnon')) ? normalMap(tx('n')) : normalView;
      const dpx = dFdx(positionView), dpy = dFdy(positionView);
      const hx = dFdx(wv).add(foldK.mul(dFdx(ringC))).mul(0.0009), hy = dFdy(wv).add(foldK.mul(dFdy(ringC))).mul(0.0009);
      const r1 = cross(dpy, base), r2 = cross(base, dpx), det = dot(dpx, r1);
      const grad = sign(det).mul(r1.mul(hx).add(r2.mul(hy)));
      // thin cloth lit from both sides alike: a back face (the inside, seen at a strap's or a hem's edge) took the flipped
      // normal, facing the body, and read as a grey inner face along the edge (Odessa's strap, board 113). The outer
      // normal on both faces, as thin-shell cloth in games is shaded (?clothback0)
      // (not on hung kits: their collars and hems have an inside of their own to see, which the outer normal lit grey-blue from behind)
      mm.normalNode = mh && !g.hung && !(typeof location !== 'undefined' && location.search.includes('clothback0')) ? normalize(abs(det).mul(base).sub(grad)).mul(faceDirection) : normalize(abs(det).mul(base).sub(grad));
      const folds = cr.mul(pow(ring, float(3))).mul(mask).mul(foldOk);
      const rf = float(1).sub(sel(5).mul(0.45)).sub(sel(3).mul(0.12)).sub(sel(1).mul(0.08));
      mm.roughnessNode = (g.maps.r ? tx('r').g : float(0.85)).mul(rf).clamp(0.25, 1);
      mm.sheenNode = vec3(sel(5).mul(0.3).add(sel(0).mul(0.08)));
      mm.sheenRoughnessNode = float(0.45);
      // woven cloth throws back about a third of what a smooth surface does (its fibres scatter it): at a plastic's full share the draped
      // trousers had white streaks down the leg in sunlight. Polyester keeps most of it; belts and buttons (slot 4) all. ?oldclothspec
      if (!(typeof location !== 'undefined' && location.search.includes('oldclothspec'))) mm.specularIntensityNode = mix(mix(float(0.32), float(0.8), sel(5)), float(1), smoothstep(0.5, 0, abs(pk.z.sub(4))));
      // colour from the outfit: fabric colour × (texel luminance / its slot's mean), in display space, so
      // folds, seams and weave survive any recolour; gcol.a = 0 keeps the texture (patterned ties)
      // colour from the outfit (per-vertex, shaded by the kit's own low-frequency luminance; see garmentMesh);
      // gcol.a = 0 keeps the texture (patterned ties, or ownColour kits)
      if (g.slot) {
        const gc = attribute('gcol', 'vec4'), g2 = attribute('gpat', 'vec3');
        // woven/printed patterns over the recolour (gcol.w: id + a fraction for the repeat, wardrobe/kits.ts: 1 solid, 2 houndstooth, 3 plaid,
        // 4 windowpane check, 5 pinstripe, 6 floral print, 7 geometric print, 8 shirt stripe, 9 stripes round, 10 denim, 11 tweed, 12 rib).
        // A draped kit is laid out in the atlas as it was cut, so the pattern runs with the cloth, in metres of cloth (uniforms: metres per
        // atlas unit and the cloth's mean luminance, per slot): stripes hang down the leg and turn with the sleeve. Other kits: rest-pose
        // metres, front/back faces use x, side faces z
        const pid = floor(gc.w.add(0.01)), pf = gc.w.sub(pid);
        // (a tie is cut on the bias: its stripes run aslant)
        const isTie: any = pk.z.greaterThan(4.5).and(pk.z.lessThan(5.5));
        const flat = g.hung ? (() => { const c = MEASURED.map((k) => own(`cloth${k}`, new THREE.Vector3(1.5, 1.5, 0.4))); return (pk.z.lessThan(1.5) as any).select(c[0], (pk.z.lessThan(2.5) as any).select(c[1], (pk.z.lessThan(4) as any).select(c[2], c[3]))) as any; })() : null;
        const sideW = smoothstep(0.55, 0.8, abs(normalGeometry.x));
        const pu: any = flat ? (uvNode().x.mul(flat.x) as any).add(isTie.select(uvNode().y.mul(flat.y), float(0))) : mix(p.x, p.z, sideW), pv = flat ? uvNode().y.mul(flat.y) : p.y;
        const pick = (v: number[]): any => { let e: any = float(v[v.length - 1]); for (let i = v.length - 2; i >= 0; i--) e = pid.lessThan(i + 1.5).select(typeof v[i] === 'number' ? float(v[i]) : v[i], e); return e; };
        const sc = pick(PATTERN_REPEAT).mul(pf.clamp(0, 0.4).div(0.4).add(0.6)).mul(isTie.select(pick(TIE_REPEAT), float(1)));
        const U = pu.div(sc), V = pv.div(sc), fu = fract(U), fv = fract(V), eu = fwidth(U).max(1e-4), ev = fwidth(V).max(1e-4);
        // a stripe's share of the pixel (a box filter): thin lines pale with distance and never break into dots
        const line = (f: any, e: any, at: number, h: number) => { const d = abs(f.sub(at)); return min(d.add(e.mul(0.5)), float(h)).sub(max(d.sub(e.mul(0.5)), float(-h))).div(e).clamp(0, 1); };
        const chk = abs(floor(U).add(floor(V)).mod(2));
        // houndstooth: a 2x2 check whose squares grow diagonal teeth into their neighbours
        const tooth = step(fu.add(fv), float(1)).mul(step(float(0.5), fu.sub(fv).abs().oneMinus()));
        const hound = max(chk, tooth.mul(chk.oneMinus()).mul(step(float(0.5), fract(U.add(V).mul(0.5)))));
        // plaid: two crossing bands at two widths (tartan-like)
        const bandU = line(fu, eu, 0.5, 0.2).mul(0.55).add(line(fu, eu, 0.12, 0.045).mul(0.6)), bandV = line(fv, ev, 0.5, 0.2).mul(0.55).add(line(fv, ev, 0.12, 0.045).mul(0.6));
        const plaid = max(bandU, bandV).mul(0.75).add(bandU.mul(bandV).mul(0.25)).clamp(0, 1);
        const pane = max(line(fu, eu, 0.5, 0.05), line(fv, ev, 0.5, 0.05)).mul(0.85);
        const pin = line(fu, eu, 0.5, 0.04).mul(0.8), shirtStripe = line(fu, eu, 0.5, 0.16), hoop = line(fv, ev, 0.5, 0.22);
        // tweed: a slubbed two-colour yarn; rib: fine lengthwise ridges in shade
        const tweed = weave.mul(0.7).add((mx_noise_float as any)((vec3 as any)(U, V, 0).mul(1.7)).mul(0.35)).clamp(0, 1).mul(0.6), rib = line(fu, eu, 0.5, 0.25).mul(0.35);
        // prints: floral (blossoms of five round petals and a pale eye, each with its own place, turn and size, small ones scattered between), geometric (diamond lattice)
        const row = floor(V), su = U.add(row.mul(0.5)), cu = fract(su).sub(0.5), cv = fv.sub(0.5);
        const rnd = (x: any, y: any, k: number) => fract(sin(x.mul(127.1).add(y.mul(311.7)).add(k)).mul(43758.5453));
        const bloom = (a: any, b: any, k: number, r0: number) => { // one per cell of this lattice, wholly inside it
          const ci = floor(a), cj = floor(b), h1 = rnd(ci, cj, k), h2 = rnd(ci, cj, k + 7), h3 = rnd(ci, cj, k + 13), R = h3.mul(0.4).add(0.75).mul(r0);
          const x = fract(a).sub(0.5).sub(h1.sub(0.5).mul(0.9 - 2 * r0)), y = fract(b).sub(0.5).sub(h2.sub(0.5).mul(0.9 - 2 * r0)), r = x.mul(x).add(y.mul(y)).sqrt(), t = atan(y, x).add(h3.mul(6.28));
          const edge = abs(cos(t.mul(2.5))).pow(0.55).mul(0.42).add(0.58).mul(R), e = max(eu, ev).mul(1.2).add(0.012);
          return smoothstep(edge.add(e), edge.sub(e), r).mul(float(1).sub(smoothstep(R.mul(0.3).add(e), R.mul(0.3).sub(e), r).mul(0.75)));
        };
        const flower = max(bloom(U.mul(0.62), V.mul(0.62), 1, 0.36), bloom(U.mul(1.35).add(0.4), V.mul(1.35).add(0.7), 31, 0.2).mul(0.7));
        const dia = abs(cu).add(abs(cv)), geo = smoothstep(0.32, 0.29, dia).sub(smoothstep(0.2, 0.17, dia)).max(smoothstep(0.08, 0.06, dia));
        const pm = pick([0, hound, plaid, pane, pin, flower, geo, shirtStripe, hoop, 0, tweed, rib] as never);
        // fine patterns fade to their average where a pixel spans a repeat (no moiré at distance)
        const aa = smoothstep(0.35, 1.0, max(eu, ev));
        // (a solid fades to nothing: with 0.5 for every id < 4.5, solid cloth took half the pattern's second colour wherever
        // the side switch (x <-> z by normal.x) made U/V jump across a pixel: dark stripes along every sleeve and trouser
        // seam, board 120 items 6-7)
        const pmA = mix(pm, pick([0, 0.5, 0.35, 0.16, 0.064, 0.3, 0.3, 0.32, 0.44, 0, 0.3, 0.17]), aa);
        let cloth = mix(gc.xyz, g2, pmA) as any;
        if (flat && !OLD_CLOTH) {
          // seams, plackets, pocket edges and the shade in the folds, from the kit's own colour map (the recolour threw them away: clay at 2 m)
          const t = tx('c').rgb, onKit = max(smoothstep(3.4, 3.2, pk.z), isTie.select(float(1), float(0))).mul(smoothstep(0.45, 0.43, pf));
          cloth = cloth.mul(mix(float(1), dot(t, vec3(0.2126, 0.7152, 0.0722)).div(flat.z).clamp(0.38, 1.15), onKit));
          // yarn: the weave's hollows darker than its threads, and an uneven dye
          const onCloth = smoothstep(3.5, 3.3, pk.z);
          cloth = cloth.mul(weave.sub(0.5).mul(weaveFade).mul(0.42).add((mx_noise_float as any)((vec3 as any)(pu, pv, pk.z).mul(23)).mul(0.035)).mul(onCloth).add(1));
          // worn pale: denim down the thigh and at the knee, any cloth a little where the elbow and knee bend
          const denim = pid.equal(10).select(float(1), float(0)), thigh = smoothstep(0.35, 0.95, abs(normalGeometry.z)).mul(mx_noise_float(p.mul(vec3(14, 5, 14))).mul(0.35).add(0.75));
          cloth = mix(cloth, cloth.mul(1.5).add(0.03), denim.mul(thigh).mul(0.55).add(cr.clamp(0, 1).mul(0.08)));
        }
        mm.colorNode = gc.w.greaterThan(0.5).select(cloth, tx('c').rgb);
        // polyester/satin sheen takes the cloth's own colour: an untinted 0.3 outweighed a dark tie's albedo (~0.03 linear)
        // ten to one and the guard's charcoal tie read as pale silver-blue (board 120). ?sheenwhite keeps the old
        if (!(typeof location !== 'undefined' && location.search.includes('sheenwhite'))) mm.sheenNode = vec3(sel(5).mul(0.3)).mul(gc.w.greaterThan(0.5).select(gc.xyz.mul(2.5).add(0.04).min(vec3(1)), vec3(1))).add(vec3(sel(0).mul(0.08)));
      }
      if ((globalThis as { __creaseDebug?: boolean }).__creaseDebug) mm.colorNode = vec3(folds, fract(ringC.mul(10)).mul(foldOk), cr);
    }
    MAT.set(key, (m = mm));
  }
  return m;
}
export function resetGarmentMaterials() { MAT = new Map(); }

/** colour: the outfit's colour per tint slot (kits are then coloured from the outfit; null keeps the texture's colour) */
export function garmentMesh(g: GarmentAsset, fit: FitResult, lift: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, colour?: (slot: number) => [number, number, number] | null, pattern?: (slot: number) => { id: number; c2: [number, number, number] } | null) { return runToEnd(garmentMeshSteps(g, fit, lift, skeleton, bindMatrix, colour, pattern)); }
/** garmentMesh sliced for the staged build (slice.ts) */
export function* garmentMeshSteps(g: GarmentAsset, fit: FitResult, lift: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, colour?: (slot: number) => [number, number, number] | null, pattern?: (slot: number) => { id: number; c2: [number, number, number] } | null, /** belt and buckle (build/belt.ts); null: as modelled */ belt?: BeltLook | null): Generator<void, THREE.SkinnedMesh> {
  let t0 = performance.now();
  const n = fit.pos.length / 3;
  const pos = Float32Array.from(fit.pos), bp = belt ? beltParts(g) : null, cloth = bp && belt!.cloth && g.slot ? g.slot.indexOf(belt!.cloth) : -1;
  if (bp && belt!.buckle) sizeBuckle(bp, pos, belt!.size);
  for (let v = 0; v < n; v++) pos[v * 3 + 1] += lift;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(fit.nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from(g.uv, (x) => x / 65535)), 2));
  // skirt bones (fit.skin): this fit's own weights, with indices past the body joints on the skirt bones
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(fit.skin ? fit.skin.sj : Uint16Array.from(fit.follow?.sj ?? g.sj), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(fit.skin ? fit.skin.sw : fit.follow ? fit.follow.sw : new Float32Array(Array.from(g.sw, (x) => x / 255)), 4));
  // a kit's tie (slot 5) only when the outfit wears one (colour(5) null and no own colours = no tie)
  const noTie = !!(colour && g.slot && !colour(5)); // (nor braces, slot 6)
  const off = new Set<number>(colour && g.slot ? [5, 6].filter((s) => !colour(s)) : []);
  let I = fit.idx ?? g.idx;
  const gone = bp ? beltHidden(g, belt!) : null;
  if (gone && (gone(1) || gone(2))) { const out: number[] = []; for (let i = 0; i < I.length; i += 3) if (!gone(bp![I[i]])) out.push(I[i], I[i + 1], I[i + 2]); I = n < 65536 ? Uint16Array.from(out) : Uint32Array.from(out); }
  geo.setIndex(new THREE.BufferAttribute(off.size && (noTie || g.slot!.includes(6)) ? (() => { const out: number[] = []; for (let i = 0; i < I.length; i += 3) if (!off.has(g.slot![I[i]]) && !off.has(g.slot![I[i + 1]]) && !off.has(g.slot![I[i + 2]])) out.push(I[i], I[i + 1], I[i + 2]); return n < 65536 ? Uint16Array.from(out) : Uint32Array.from(out); })() : n < 65536 && fit.idx ? Uint16Array.from(I) : I, 1));
  // the lapel reads in close-up: its facing a touch lighter, and its free outer edge darker (the shadow a
  // real lapel's thickness casts on the front). Outer edge = lapel-island boundary not shared with the front.
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  const lapelShade = new Float32Array(n).fill(1);
  if (g.role) {
    const key = (v: number) => `${Math.round(fit.pos[v * 3] * 2e3)},${Math.round(fit.pos[v * 3 + 1] * 2e3)},${Math.round(fit.pos[v * 3 + 2] * 2e3)}`;
    const nonLapel = new Set<string>(); for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } if (g.role[v] !== 1) nonLapel.add(key(v)); }
    const e = new Map<string, number>();
    // edges keyed by position, not index: a UV seam inside the lapel splits its vertices, and an index-keyed edge there
    // counted once read as the free edge (the dark smudges inside Delphine's camel lapel)
    const byPos = new Map<string, number[]>();
    for (let i = 0; i < g.idx.length; i += 3) { if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (!t.every((v) => g.role![v] === 1)) continue; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], ka = key(a), kb = key(b); const kk = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; e.set(kk, (e.get(kk) ?? 0) + 1); (byPos.get(ka) ?? byPos.set(ka, []).get(ka)!).push(a); (byPos.get(kb) ?? byPos.set(kb, []).get(kb)!).push(b); } }
    for (let v = 0; v < n; v++) if (g.role[v] === 1) lapelShade[v] = 1.14;
    for (const [kk, c] of e) if (c === 1) for (const kp of kk.split('|')) if (!nonLapel.has(kp)) for (const v of byPos.get(kp) ?? []) lapelShade[v] = 0.45;
  }
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  if (g.slot && g.slot.length === n) {
    const gc = new Float32Array(n * 4), gp = new Float32Array(n * 3), cache = new Map<number, [number, number, number] | null>(), pcache = new Map<number, { id: number; c2: [number, number, number] } | null>();
    for (let v = 0; v < n; v++) {
      if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      if (bp?.[v]) { const c = bp[v] === 1 ? belt!.band : belt!.buckle ?? belt!.band; gc[v * 4] = c[0]; gc[v * 4 + 1] = c[1]; gc[v * 4 + 2] = c[2]; gc[v * 4 + 3] = 1.45 /* (plain, and not shaded by the belt's own texels) */; continue; }
      const k = g.slot[v]; if (!cache.has(k)) cache.set(k, colour ? colour(k) : null);
      const c = cache.get(k);
      if (c) {
        // low-frequency shading from the kit's own colours (folds, seams, pockets; 256 px box-sampled offline)
        const L = g.vcol && !(typeof location !== 'undefined' && location.search.includes('novcol')) ? (0.2126 * g.vcol[v * 3] + 0.7152 * g.vcol[v * 3 + 1] + 0.0722 * g.vcol[v * 3 + 2]) / 255 : 0, m = g.meta.slotLum?.[k] ?? 0.5;
        // (not on the tie, slot 5: its UV box is mostly the atlas background, so its mean said nothing about the tie's own
        // texels and the ratio lifted the guard's charcoal tie up to 1.8x, pale against a darker shirt: board 120)
        const r0 = g.vcol && k !== 5 ? L / Math.max(0.02, m) : 1, r = r0 < 0.45 ? 1 : Math.min(1.3, Math.max(0.7, r0)) ** 2.2;
        const rr = (g.hung && !OLD_CLOTH && k >= 1 && k <= 3 ? 1 : r) * lapelShade[v];
        gc[v * 4] = c[0] * rr; gc[v * 4 + 1] = c[1] * rr; gc[v * 4 + 2] = c[2] * rr; gc[v * 4 + 3] = 1;
        if (!pcache.has(k)) pcache.set(k, pattern ? pattern(k) : null);
        const pt = pcache.get(k);
        if (pt) { gc[v * 4 + 3] = pt.id; gp[v * 3] = pt.c2[0] * rr; gp[v * 3 + 1] = pt.c2[1] * rr; gp[v * 3 + 2] = pt.c2[2] * rr; }
      }
    }
    geo.setAttribute('gcol', new THREE.BufferAttribute(gc, 4));
    geo.setAttribute('gpat', new THREE.BufferAttribute(gp, 3));
    // (a cloth band shines as its cloth does, not as leather)
    geo.setAttribute('gslot', new THREE.BufferAttribute(cloth < 0 ? Float32Array.from(g.slot) : Float32Array.from(g.slot, (k, v) => (bp![v] === 1 ? belt!.cloth : k)), 1));
  }
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  if (g.fab && g.fab.length === n) {
    geo.setAttribute('gfab', new THREE.BufferAttribute(cloth < 0 ? Float32Array.from(g.fab) : Float32Array.from(g.fab, (k, v) => (bp![v] === 1 ? g.fab![cloth] : k)), 1));
    const cr = fit.crease ? Float32Array.from(fit.crease) : new Float32Array(n * 2);
    // cloth on the skirt bones has no knee or trouser-break folds (those are leg-joint creases)
    if (fit.skin) for (let v = 0; v < n; v++) { let sk = 0; for (let c = 0; c < 4; c++) if (fit.skin.sj[v * 4 + c] >= JOINTS.length) sk += fit.skin.sw[v * 4 + c]; cr[v * 2] *= 1 - sk; }
    geo.setAttribute('gcrease', new THREE.BufferAttribute(cr, 2));
    const ga = fit.creaseAxis ? Float32Array.from(fit.creaseAxis) : new Float32Array(n * 4);
    for (let v = 0; v < n; v++) ga[v * 4 + 3] -= lift * ga[v * 4 + 1]; // positions here are lifted by the shoe sole
    geo.setAttribute('gaxis', new THREE.BufferAttribute(ga, 4));
  }
  if (performance.now() - t0 > 1) { yield; t0 = performance.now(); }
  if (g.maps.n) yield* fastTangentsSteps(geo);
  geo.computeBoundingSphere();
  const mat = garmentMaterial(g);
  const m = new THREE.SkinnedMesh(geo, mat); m.userData.maps = g.maps; if (g.hung) m.userData.look = clothOf(g, fit.pos);
  m.name = `garment.${g.meta.id}`;
  m.bind(skeleton, bindMatrix);
  m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
  return m;
}
