/**
 * Authored card hair: the MakeHuman CC0 system hairs (tools/characters/build-mh-hair.ts → public/characters/rbh), bound
 * to our body like the MakeHuman garments (fitGarment's mh path), conformed to a baked head's scalp, and drawn with a
 * card-hair material: the strand texture's alpha through alpha-to-coverage (dithered edges, no sorting), its
 * luminance as strand detail under the sheet's hair colour (grey mixed by the grey fraction), lit as the grown hair is
 * (hair/material.ts GroomLighting).
 * Oversight (boards 99-101): our procedural cards read as cut paper and see-through straw; these are layered cards.
 */
import { fastTangentsSteps } from '../render/tangents';
import { packVertexBuffers } from '../render/meshes';
import { SLICE_MS, runToEnd, tag } from '../slice';
import * as THREE from 'three/webgpu';
import { mx_noise_float, texture, uv, float, vec3, uniform, mix, dot, smoothstep, pow, max, normalize, cross, normalView, normalViewGeometry, positionViewDirection, attribute, abs, sqrt, bitangentView } from 'three/tsl';
import { GroomMaterial } from '../hair/material';
/** ?oldmh: the authored hair's board-132 material (fixed light, flat colour, hard silhouette) */
const OLD_MH = typeof location !== 'undefined' && location.search.includes('oldmh');
import type { GarmentAsset, FitResult } from './rbGarment';

export { mhHairFor, MH_HAIR_IDS } from './hairMap';

const lin = (h: string) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];

/** each colour master's mean linear luminance over its opaque texels (alpha > 0.5), measured from public/characters/rbh */
const TEX_MEAN: Record<string, number> = { afro01: 0.0039, bob01: 0.0204, bob02: 0.3532, braid01: 0.0112, long01: 0.0251, ponytail01: 0.0635, short01: 0.0132, short02: 0.0536, short03: 0.0493, short04: 0.0193 };
/** what one person's authored hair is drawn with */
interface MhLook { map: THREE.Texture; c: THREE.Vector3; mean: number; lo: number; hi: number; coil: number; width: number }
/** by mesh (tests/hairSharedMaterial.test.ts reads it too) */
export const looks = new WeakMap<object, MhLook>();
let shared: GroomMaterial | null = null, blank: THREE.Texture | null = null;
const lookOf = (o: object): MhLook => looks.get(o) ?? { map: (blank ??= new THREE.DataTexture(new Uint8Array([90, 70, 50, 255]), 1, 1)), c: new THREE.Vector3(0.05, 0.04, 0.03), mean: 0.12, lo: 0.55, hi: 2, coil: 0.1, width: 0.19 };
function lookFor(g: GarmentAsset, colour: string, grey: number): MhLook {
  // the texture is brown hair: keep its luminance pattern (strands, clump shading) relative to its mean, take the colour
  // from the sheet; grey hair: the base mixed toward a warm grey by the grey fraction
  const base = lin(colour), gr = lin('#b4b0aa'), c = base.map((x, i) => x + (gr[i] - x) * grey) as [number, number, number];
  // (relative to that texture's own mean: the masters range from 0.004 (afro01) to 0.35 (bob02) in linear luminance, so the
  // fixed 0.12 made most hairs much darker than their sheet colour (a blonde read brown) and bob02 washed out)
  const mean = OLD_MH ? 0.12 : TEX_MEAN[g.meta.id] ?? 0.12;
  const coil = g.meta.id === 'afro01' ? 1 : 0.1;
  return { map: g.maps.c as THREE.Texture, c: new THREE.Vector3(...c), mean, lo: grey > 0.5 ? 0.6 : OLD_MH ? 0.3 : 0.55, hi: grey > 0.5 ? 1.5 : 2.0, coil, width: coil > 0.5 ? 0.42 : 0.19 };
}
/** ONE material for every authored hair. three keys a shader by its graph's node ids, so a material (or graph) for each hair and colour was built
 *  from nodes to source again for every near passer-by, 40-60 ms each (PERF, stalls-high-walk.md); map and numbers are read from the mesh
 *  being drawn instead */
function material(first: THREE.Texture): THREE.MeshPhysicalNodeMaterial {
  if (shared) return shared;
  const pm = (OLD_MH ? new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide }) : new GroomMaterial({ side: THREE.DoubleSide })) as GroomMaterial;
  const num = (f: (l: MhLook) => number) => uniform(0).onObjectUpdate(({ object }: any) => f(lookOf(object))) as any;
  const t = (texture(first, uv()) as any).onObjectUpdate(({ object }: any) => lookOf(object).map) as any;
  const uC = uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any) => lookOf(object).c) as any, uMean = num((l) => l.mean), uLo = num((l) => l.lo), uHi = num((l) => l.hi), coil = num((l) => l.coil);
  const lum = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)), rel = lum.div(uMean).clamp(uLo, uHi);
  // strand breakup: fine luminance noise along the strands (the texture alone read as a moulded shell at 1200 px) and
  // darker roots toward the scalp (v near the card root)
  const sn = mx_noise_float(vec3(uv().x.mul(900), uv().y.mul(40), 0)).mul(0.5).add(0.5);
  // root to tip (hdepth: 0 on the scalp, 1 at ~4 cm out; strandDepth below): roots darker and cooler, the outer layer and
  // the ends lighter (sun-faded): a solid colour from root to tip read as a moulded helmet (oversight on board 132)
  const dep = attribute('hdepth', 'float').clamp(0, 1);
  const rootTip = OLD_MH ? float(1) : mix(float(0.62), float(1.1), smoothstep(0.0, 0.85, dep));
  // per-strand tone: a few strands lighter or darker (a clump's own colour), along the strand (u: across the card)
  const strandTone = OLD_MH ? float(1) : mix(float(0.86), float(1.14), mx_noise_float(vec3(uv().x.mul(260), uv().y.mul(3), 7)).mul(0.5).add(0.5));
  pm.colorNode = uC.mul(pow(rel, float(OLD_MH ? 0.85 : 1.05))).mul(mix(float(0.78), float(1.12), sn)).mul(rootTip).mul(strandTone);
  // feathered ends: near the mesh's open edges (attribute tip: 0 on the boundary, 1 inside) the card alpha thins into
  // streaky strand noise, so the fringe and the ends read as fibres, not a torn card edge (oversight board 103/104)
  const tip = typeof location !== 'undefined' && location.search.includes('notip') ? float(1) : attribute('tip', 'float').clamp(0, 1);
  const fib = mx_noise_float(vec3(uv().x.mul(1400), uv().y.mul(60), 3)).mul(0.5).add(0.5);
  // and on the silhouette: where a card turns edge-on the alpha breaks into strands too (the outline read as a hard shell)
  const nv = abs(dot(normalView, positionViewDirection));
  const sil = OLD_MH ? float(1) : mix(smoothstep(0.3, 0.7, fib), float(1), smoothstep(0.12, 0.45, nv));
  const feath = OLD_MH ? float(1) : mix(smoothstep(0.25, 0.8, fib), float(1), attribute('hfeather', 'float').clamp(0, 1));
  pm.opacityNode = t.a.mul(mix(smoothstep(0.35, 0.75, fib), float(1), smoothstep(0.0, 1.0, tip))).mul(sil).mul(feath);
  pm.alphaTest = 0.12; // coverage carries the soft card edges (a hard 0.32 cut tore the hairline)
  pm.alphaToCoverage = true;
  // matte between the strand highlights (it read as moulded plastic at 0.62 with the full dielectric specular)
  pm.roughness = 0.88; pm.metalness = 0; pm.specularIntensity = 0.12; // the dielectric spec made a gloss band on black crowns
  // strand highlights, Kajiya-Kay with two shifted lobes (Marschner-lite: R white and sharp, TRT tinted and broad) from the
  // scene's key light (skinLighting.ts keyDirView). The strand direction is the card's bitangent (UV v runs along the
  // strands), in view space; a shift texture (noise across the strands) jitters each strand's highlight so it breaks into
  // strands instead of a painted band. (Before: a fixed light, object-space tangent against a view-space normal.)
  if (OLD_MH) {
    const tg = normalize(attribute('tangent', 'vec4').xyz), V = positionViewDirection, N = normalView;
    const kk = (shift: number, e: number) => { const T = normalize(tg.add(N.mul(shift))), H = normalize(V.add(vec3(0.3, 0.8, 0.4))); const th = dot(T, H); return pow(max(float(0), sqrt(max(float(0), float(1).sub(th.mul(th))))), float(e)); };
    pm.emissiveNode = vec3(1, 0.98, 0.95).mul(kk(-0.1, 80).mul(0.06)).add(uC.mul(kk(0.12, 12).mul(0.05))).mul(smoothstep(0.3, 0.8, t.a));
  } else {
    // the strands are lit by the lamps themselves, through the grown hair's light (hair/material.ts), and lie in shadow with the
    // head. (Before: a white highlight added as glow (emissive), scaled by the brightest light's raw intensity and blind to shadow:
    // hair turned white in patches in rain and under street lamps once those lights were raised.)
    const id = mx_noise_float(vec3(uv().x.mul(520), uv().y.mul(6), 11)).mul(0.5).add(0.5) as any;
    pm.strandNode = normalize((bitangentView as any).add((normalView as any).cross(bitangentView as any).mul(id.sub(0.5).mul(coil.add(0.3)))));
    pm.normalNode = normalViewGeometry; // (both sides lit as the outside: hair/material.ts)
    pm.coilNode = coil; pm.shineNode = uniform(0.2); pm.widthNode = num((l) => l.width); pm.shiftNode = id.sub(0.5).mul(0.16);
    pm.depthNode2 = mix(float(0.4), float(0.72), dep); pm.fibreNode = rel.mul(0.12).add(0.3).add(id.sub(0.5).mul(0.35)).clamp(0.05, 0.8);
  }
  void cross; void abs; void mix; void uniform;
  pm.name = 'hair:authored'; return (shared = pm);
}

/** The fitted hair as a skinned mesh on the character's skeleton; `positions` already lifted and conformed. */
export function mhHairMesh(g: GarmentAsset, fit: FitResult, positions: Float32Array, colour: string, grey: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4) { return runToEnd(mhHairMeshSteps(g, fit, positions, colour, grey, skeleton, bindMatrix)); }
/** mhHairMesh sliced for the staged build (slice.ts) */
export function* mhHairMeshSteps(g: GarmentAsset, fit: FitResult, positions: Float32Array, colour: string, grey: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, depth?: Float32Array, feather?: Float32Array): Generator<void, THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshPhysicalNodeMaterial>> {
  let t0 = performance.now();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(fit.nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from(g.uv, (x) => x / 65535)), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(g.sj), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(Array.from(g.sw, (x) => x / 255)), 4));
  geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
  geo.setAttribute('hdepth', new THREE.BufferAttribute(depth ?? new Float32Array(positions.length / 3).fill(0.6), 1));
  geo.setAttribute('hfeather', new THREE.BufferAttribute(feather ?? new Float32Array(positions.length / 3).fill(1), 1));
  // tip: 0 on the open boundary (welded by position), rising to 1 two edge-rings in (flood over the mesh)
  {
    const n = positions.length / 3, I = g.idx, key = new Map<string, number>(), wid = new Int32Array(n);
    for (let v = 0; v < n; v++) { if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const k = `${Math.round(positions[v * 3] * 1e4)},${Math.round(positions[v * 3 + 1] * 1e4)},${Math.round(positions[v * 3 + 2] * 1e4)}`; let w = key.get(k); if (w === undefined) { w = v; key.set(k, v); } wid[v] = w; }
    if (performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const ec = new Map<number, number>(), nb: number[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < I.length; i += 3) { if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } for (let e = 0; e < 3; e++) { const a = wid[I[i + e]], b = wid[I[i + (e + 1) % 3]]; const k = Math.min(a, b) * n + Math.max(a, b); ec.set(k, (ec.get(k) ?? 0) + 1); nb[a].push(b); nb[b].push(a); } }
    if (performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const dist = new Float32Array(n).fill(9);
    for (const [k, c] of ec) if (c === 1) { dist[Math.floor(k / n)] = 0; dist[k % n] = 0; }
    for (let it = 0; it < 2; it++) for (let v = 0; v < n; v++) if (wid[v] === v) for (const u of nb[v]) dist[v] = Math.min(dist[v], dist[u] + 1);
    const tip = new Float32Array(n); for (let v = 0; v < n; v++) tip[v] = Math.min(1, dist[wid[v]] / 2);
    geo.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
  }
  if (performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
  tag('hair mesh: normals');
  geo.computeVertexNormals();
  if (performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
  tag('hair mesh: tangents');
  yield* fastTangentsSteps(geo);
  geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, material(g.maps.c as THREE.Texture)); looks.set(m, lookFor(g, colour, grey));
  m.bind(skeleton, bindMatrix);
  m.name = 'hair';
  m.frustumCulled = false; m.castShadow = true;
  return m;
}

/**
 * Hair pressed under a hat: the authored hairs carry their full volume, and a hat placed from the skull (accessories.ts)
 * had them through its crown (Albertine's grey set hair through her black pillbox: oversight on board 132). The hat is
 * found in the built body mesh (cloth skinned wholly to the head joint: only hats are), its crown footprint measured
 * above its band, and hair inside the footprint brought down under the crown's base; a ring outside it eases from the
 * band up to the hair's own height, as hair flattened by a hat does. Returns how many vertices moved.
 */
export function pressUnderHat(pos: Float32Array, main: { position: Float32Array; m1: Float32Array; skinIndex: ArrayLike<number>; skinWeight: ArrayLike<number> }, headJ: number, kindCloth: number, drawn?: { array: ArrayLike<number> & { [i: number]: number }; needsUpdate: boolean }): number {
  const P = main.position, n = P.length / 3;
  let y0 = Infinity, y1 = -Infinity;
  const ids: number[] = [];
  for (let v = 0; v < n; v++) {
    if (Math.round(main.m1[v * 4]) !== kindCloth) continue;
    if (main.skinIndex[v * 4] !== headJ || main.skinWeight[v * 4] < 0.99) continue;
    ids.push(v); y0 = Math.min(y0, P[v * 3 + 1]); y1 = Math.max(y1, P[v * 3 + 1]);
  }
  if (ids.length < 12) return 0;
  // the crown: above the lowest 15% of the hat (a brim sits there and is wider)
  const yc = y0 + (y1 - y0) * 0.15;
  let cx = 0, cz = 0, c = 0;
  for (const v of ids) if (P[v * 3 + 1] > yc) { cx += P[v * 3]; cz += P[v * 3 + 2]; c++; }
  if (!c) return 0;
  cx /= c; cz /= c;
  let rx = 0, rz = 0;
  for (const v of ids) if (P[v * 3 + 1] > yc) { rx = Math.max(rx, Math.abs(P[v * 3] - cx)); rz = Math.max(rz, Math.abs(P[v * 3 + 2] - cz)); }
  if (rx < 0.02 || rz < 0.02) return 0;
  let moved = 0;
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    if (y < y0 - 0.005) continue;
    const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
    if (d > 1.3) continue;
    // inside: under the crown's base (hidden by its walls); the ring: from 4 mm over the base up to the hair's own height
    const cap = d < 0.97 ? yc - 0.002 : yc + 0.004 + (d - 0.97) / 0.33 * 0.04;
    if (y > cap) {
      const ny = d < 0.97 ? cap : y + (cap - y) * (1 - Math.min(1, (d - 0.97) / 0.33));
      // pulled in a touch as it is pressed (so the walls cover it, not a ring of hair standing out of the band)
      const k = d < 1.05 ? 0.96 : 1;
      pos[v * 3] = cx + (x - cx) * k; pos[v * 3 + 1] = Math.min(y, ny); pos[v * 3 + 2] = cz + (z - cz) * k;
      moved++;
    }
  }
  // seated: a hat placed for our fuller hair (a pillbox, a bellhop's cap: they sit on the hair) floated over an authored hair
  // that is flatter on top; it comes down onto the hair's top under its crown (at most 3 cm), in the drawn body mesh
  if (drawn) {
    let top = -Infinity;
    for (let v = 0; v < pos.length / 3; v++) { const d = Math.hypot((pos[v * 3] - cx) / rx, (pos[v * 3 + 2] - cz) / rz); if (d < 0.8) top = Math.max(top, pos[v * 3 + 1]); }
    const dy = Number.isFinite(top) ? Math.max(-0.03, Math.min(0, top + 0.004 - yc)) : 0;
    if (dy < -0.002) { for (const v of ids) drawn.array[v * 3 + 1] += dy; drawn.needsUpdate = true; }
  }
  return moved;
}

/**
 * Root-to-tip coordinate for authored hair (the hdepth attribute): each vertex's distance out from the scalp under it,
 * 0 at the scalp and 1 at 4 cm. The scalp is the head mesh's own radius per direction from its centre (24 x 48 bins,
 * empty bins filled from their neighbours).
 */
export function strandDepth(hair: Float32Array, head: Float32Array): Float32Array {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < head.length; i += 3) { x0 = Math.min(x0, head[i]); x1 = Math.max(x1, head[i]); y0 = Math.min(y0, head[i + 1]); y1 = Math.max(y1, head[i + 1]); z0 = Math.min(z0, head[i + 2]); z1 = Math.max(z1, head[i + 2]); }
  const c = [(x0 + x1) / 2, y0 + (y1 - y0) * 0.62, (z0 + z1) / 2];
  const NT = 24, NP = 48, R = new Float32Array(NT * NP).fill(Infinity);
  const bin = (x: number, y: number, z: number) => { const dx = x - c[0], dy = y - c[1], dz = z - c[2], r = Math.hypot(dx, dy, dz) || 1; const t = Math.min(NT - 1, Math.floor(Math.acos(Math.max(-1, Math.min(1, dy / r))) / Math.PI * NT)), p = Math.min(NP - 1, Math.floor((Math.atan2(dx, dz) / (2 * Math.PI) + 0.5) * NP)); return [t * NP + p, r] as const; };
  for (let i = 0; i < head.length; i += 3) { const [b, r] = bin(head[i], head[i + 1], head[i + 2]); R[b] = Math.min(R[b], r); }
  for (let it = 0; it < 4; it++) for (let t = 0; t < NT; t++) for (let p = 0; p < NP; p++) { const b = t * NP + p; if (Number.isFinite(R[b])) continue; let s = 0, n = 0; for (const [dt, dp] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const tt = t + dt; if (tt < 0 || tt >= NT) continue; const v = R[tt * NP + (p + dp + NP) % NP]; if (Number.isFinite(v)) { s += v; n++; } } if (n) R[b] = s / n; }
  const out = new Float32Array(hair.length / 3);
  for (let v = 0; v < out.length; v++) { const [b, r] = bin(hair[v * 3], hair[v * 3 + 1], hair[v * 3 + 2]); out[v] = Number.isFinite(R[b]) ? Math.min(1, Math.max(0, (r - R[b]) / 0.04)) : 0.6; }
  return out;
}

/**
 * A feathered front hairline for authored hair (the hfeather attribute, 0 at the hairline, 1 from 15 mm above it): per 1 cm
 * column across the face, the lowest hair vertex in front of the head's centre is the hairline there. The shader breaks the
 * alpha into strands below 1 (seed 12's cut read as a helmet with a hard hairline: oversight on board 135).
 */
export function frontFeather(pos: Float32Array, centre: number[]): Float32Array {
  const n = pos.length / 3, low = new Map<number, number>(), out = new Float32Array(n).fill(1);
  const col = (x: number) => Math.round((x - centre[0]) / 0.01);
  for (let v = 0; v < n; v++) { if (pos[v * 3 + 2] < centre[2] + 0.03 || pos[v * 3 + 1] < centre[1] - 0.04) continue; const c = col(pos[v * 3]); low.set(c, Math.min(low.get(c) ?? Infinity, pos[v * 3 + 1])); }
  for (let v = 0; v < n; v++) {
    if (pos[v * 3 + 2] < centre[2] + 0.02) continue;
    const y0 = low.get(col(pos[v * 3])); if (y0 === undefined) continue;
    const t = Math.min(1, Math.max(0, (pos[v * 3 + 1] - y0) / 0.015)); out[v] = t * t * (3 - 2 * t);
  }
  return out;
}

let warm: THREE.SkinnedMesh | null = null;
/** One authored-hair draw for the factory's warm-up: a triangle with a 1x1 map, the attributes, material and bone count of
 *  every near ped's hairMH, so it links their one program and its shadow's. The caller only takes it out of its group and never
 *  disposes it: the renderer frees a program with its last user, and the first haired ped comes after the warm peds are gone.
 *  On bare bones of its own, so it holds nothing of a ped. */
export function mhHairWarmMesh(map: THREE.Texture, bones: number) {
  if (warm) return warm;
  const g = { meta: { id: 'warmup' }, uv: new Uint16Array(6), sj: new Uint8Array(12), sw: Uint8Array.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), idx: Uint16Array.from([0, 1, 2]), maps: { c: map, n: null, r: null } } as unknown as GarmentAsset;
  const skeleton = new THREE.Skeleton(Array.from({ length: bones }, () => new THREE.Bone()));
  warm = mhHairMesh(g, { nrm: new Float32Array(9) } as unknown as FitResult, Float32Array.from([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]), '#3a2a1c', 0, skeleton, new THREE.Matrix4());
  packVertexBuffers(warm.geometry);
  warm.name = 'hairMH';
  return warm;
}
