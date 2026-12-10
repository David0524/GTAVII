/**
 * Authored card hair: the MakeHuman CC0 system hairs (tools/characters/build-mh-hair.ts → public/characters/rbh), bound
 * to our body like the MakeHuman garments (fitGarment's mh path), conformed to a baked head's scalp, and drawn with a
 * card-hair material: the strand texture's alpha through alpha-to-coverage (dithered edges, no sorting), its
 * luminance as strand detail under the sheet's hair colour (grey mixed by the grey fraction), two specular lobes along
 * the strands (a sharp white primary, a broad tinted secondary: Marschner-lite R and TRT on the card tangent).
 * Oversight (boards 99-101): our procedural cards read as cut paper and see-through straw; these are layered cards.
 */
import { fastTangentsSteps } from '../render/tangents';
import { SLICE_MS, runToEnd, tag } from '../slice';
import * as THREE from 'three/webgpu';
import { mx_noise_float, texture, uv, float, vec3, uniform, mix, dot, smoothstep, pow, max, normalize, cross, normalView, positionViewDirection, attribute, abs, sqrt } from 'three/tsl';
import type { GarmentAsset, FitResult } from './rbGarment';
import type { HairStyle } from '../body/appearance';

/** Which authored hair draws a style (null: keep our procedural hair). */
export function mhHairFor(style: HairStyle, female: boolean): string | null {
  switch (style) {
    case 'bob': case 'pageboy': case 'flip': return 'bob02';
    case 'longStraight': case 'centerPart': return 'long01';
    case 'ponytail': return 'ponytail01';
    case 'braid': return 'braid01';
    case 'afro': case 'afroShort': case 'curlyMid': return 'afro01';
    case 'setCurls': case 'pressedCurl': case 'updo': return 'short01'; // swept back, ears and brow showing: an adult read (short02's fringe bowl read as a teen: Mi-sook, oversight board 107)
    case 'shag': case 'feathered': return female ? 'bob01' : 'short01'; // a longer, side-swept cut: short03 read as a girl's bowl (Mi-sook)
    case 'pixie': case 'earLength': return female ? 'short03' : 'short01';
    case 'short': case 'sidePart': case 'slick': case 'combOver': case 'pompadour': return female ? 'short03' : 'short04';
    default: return null;
  }
}
export const MH_HAIR_IDS = ['afro01', 'bob01', 'bob02', 'braid01', 'long01', 'ponytail01', 'short01', 'short02', 'short03', 'short04'];

const lin = (h: string) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];

const mats = new Map<string, THREE.MeshPhysicalNodeMaterial>();
function material(g: GarmentAsset, colour: string, grey: number): THREE.MeshPhysicalNodeMaterial {
  const key = `${g.meta.id}:${colour}:${grey.toFixed(2)}`;
  let m = mats.get(key);
  if (m) return m;
  const pm = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide });
  const t = texture(g.maps.c, uv());
  // the texture is brown hair: keep its luminance pattern (strands, clump shading) relative to its mean, take the colour
  // from the sheet; grey hair: the base mixed toward a warm grey by the grey fraction
  const base = lin(colour), gr = lin('#b4b0aa'), c = base.map((x, i) => x + (gr[i] - x) * grey) as [number, number, number];
  const lum = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)), rel = lum.div(0.12).clamp(grey > 0.5 ? 0.6 : 0.3, grey > 0.5 ? 1.5 : 2.0);
  // strand breakup: fine luminance noise along the strands (the texture alone read as a moulded shell at 1200 px) and
  // darker roots toward the scalp (v near the card root)
  const sn = mx_noise_float(vec3(uv().x.mul(900), uv().y.mul(40), 0)).mul(0.5).add(0.5);
  pm.colorNode = vec3(...c).mul(pow(rel, float(0.85))).mul(mix(float(0.78), float(1.12), sn));
  // feathered ends: near the mesh's open edges (attribute tip: 0 on the boundary, 1 inside) the card alpha thins into
  // streaky strand noise, so the fringe and the ends read as fibres, not a torn card edge (oversight board 103/104)
  const tip = typeof location !== 'undefined' && location.search.includes('notip') ? float(1) : attribute('tip', 'float').clamp(0, 1);
  const fib = mx_noise_float(vec3(uv().x.mul(1400), uv().y.mul(60), 3)).mul(0.5).add(0.5);
  pm.opacityNode = t.a.mul(mix(smoothstep(0.35, 0.75, fib), float(1), smoothstep(0.0, 1.0, tip)));
  pm.alphaTest = 0.12; // coverage carries the soft card edges (a hard 0.32 cut tore the hairline)
  pm.alphaToCoverage = true;
  // matte between the strand highlights (it read as moulded plastic at 0.62 with the full dielectric specular)
  pm.roughness = 0.88; pm.metalness = 0; pm.specularIntensity = 0.12; // the dielectric spec made a gloss band on black crowns
  // strand highlights: a sharp primary (white) and a broad secondary (tinted) along the card's strand direction (the
  // tangent from the UV v axis); Kajiya-Kay with shifted lobes, as an emissive-free specular added to the colour
  const tg = normalize(attribute('tangent', 'vec4').xyz), V = positionViewDirection, N = normalView;
  const kk = (shift: number, e: number) => { const T = normalize(tg.add(N.mul(shift))), H = normalize(V.add(vec3(0.3, 0.8, 0.4))); const th = dot(T, H); return pow(max(float(0), sqrt(max(float(0), float(1).sub(th.mul(th))))), float(e)); };
  const spec = vec3(1, 0.98, 0.95).mul(kk(-0.1, 80).mul(0.06)).add(vec3(...c).mul(kk(0.12, 12).mul(0.05)));
  pm.emissiveNode = spec.mul(smoothstep(0.3, 0.8, t.a));
  void cross; void abs; void mix; void uniform;
  mats.set(key, pm);
  return pm;
}

/** The fitted hair as a skinned mesh on the character's skeleton; `positions` already lifted and conformed. */
export function mhHairMesh(g: GarmentAsset, fit: FitResult, positions: Float32Array, colour: string, grey: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4) { return runToEnd(mhHairMeshSteps(g, fit, positions, colour, grey, skeleton, bindMatrix)); }
/** mhHairMesh sliced for the staged build (slice.ts) */
export function* mhHairMeshSteps(g: GarmentAsset, fit: FitResult, positions: Float32Array, colour: string, grey: number, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4): Generator<void, THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshPhysicalNodeMaterial>> {
  let t0 = performance.now();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(fit.nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from(g.uv, (x) => x / 65535)), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(g.sj), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(Array.from(g.sw, (x) => x / 255)), 4));
  geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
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
  const m = new THREE.SkinnedMesh(geo, material(g, colour, grey) as THREE.MeshPhysicalNodeMaterial);
  m.bind(skeleton, bindMatrix);
  m.name = 'hair';
  m.frustumCulled = false; m.castShadow = true;
  return m;
}
