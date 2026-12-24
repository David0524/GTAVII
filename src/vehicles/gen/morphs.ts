import * as THREE from 'three/webgpu';
import { smooth } from './builder';

/** Damage zones, in morph-target order. */
export const ZONES = ['front', 'rear', 'left', 'right'] as const;
export type Zone = (typeof ZONES)[number];

function hash3(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
/** Smooth value noise in [-1, 1]. */
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}

export interface Extents { minZ: number; maxZ: number; halfW: number; height: number }

/** Displacement for a vertex at full damage in a zone (crumpled, not a clean push). */
export function zoneDisplacement(zone: Zone, p: THREE.Vector3, e: Extents, seed: number, out: THREE.Vector3) {
  out.set(0, 0, 0);
  const n1 = vnoise(p.x * 3.1 + seed, p.y * 3.3, p.z * 2.7), n2 = vnoise(p.x * 7 + 11, p.y * 6 + seed, p.z * 7);
  const crumple = 0.65 + 0.35 * n1 + 0.15 * n2;
  const len = e.maxZ - e.minZ;
  const reach = Math.min(1.25, len * 0.22);
  if (zone === 'front' || zone === 'rear') {
    const w = zone === 'front' ? smooth(e.minZ + reach, e.minZ, p.z) : smooth(e.maxZ - reach, e.maxZ, p.z);
    if (w <= 0) return out;
    const dir = zone === 'front' ? 1 : -1;
    const ww = Math.pow(w, 1.3);
    out.z = dir * 0.36 * ww * crumple;
    // panels buckle: the middle of the hood/deck rises, corners fold inward
    const centre = 1 - Math.min(1, Math.abs(p.x) / e.halfW);
    out.y = ww * (0.07 * centre * (0.6 + 0.4 * n2) + 0.03 * n1) * (p.y > 0.55 ? 1 : 0.3);
    out.x = -Math.sign(p.x) * 0.05 * ww * (0.5 + 0.5 * n1);
  } else {
    const side = zone === 'right' ? 1 : -1;
    if (p.x * side <= 0) return out;
    const w = smooth(e.halfW - 0.5, e.halfW, Math.abs(p.x));
    const along = smooth(e.minZ, e.minZ + 0.6, p.z) * smooth(e.maxZ, e.maxZ - 0.6, p.z);
    const ww = w * along;
    if (ww <= 0) return out;
    // dished door skins, strongest at mid height
    const hband = Math.exp(-(((p.y - 0.6) / 0.35) ** 2));
    out.x = -side * 0.2 * ww * (0.4 + 0.6 * hband) * crumple;
    out.y = -0.015 * ww * n2;
  }
  return out;
}

/**
 * three's node morphs bake the morph texture's width, min(vertices x 2, 4096), into the vertex shader as a constant,
 * so every morphed mesh under 2048 vertices compiled its own program in every pass (colour, shadow): ~70 links for one
 * new car. Pad such geometries to 2048 vertices (copies of vertex 0, never indexed) and every car part shares one
 * width, hence one vertex program per material. Costs <= ~0.4 MB per small part, once per cached asset.
 */
export const MORPH_MIN_VERTS = 2048;
export function padForSharedMorphs(g: THREE.BufferGeometry, min = MORPH_MIN_VERTS) {
  const n = (g.getAttribute('position') as THREE.BufferAttribute).count;
  if (n >= min || !g.index) return;
  for (const [name, a0] of Object.entries(g.attributes)) {
    const a = a0 as THREE.BufferAttribute;
    if ((a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) return;
    const Ctor = (a.array as Float32Array).constructor as new (n: number) => Float32Array;
    const arr = new Ctor(min * a.itemSize);
    arr.set(a.array as Float32Array);
    for (let i = n; i < min; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = (a.array as Float32Array)[c];
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
  }
}

/**
 * The four zone targets are plain vertex attributes (relative position and normal deltas), not three morph targets:
 * three keys node builds by the morph attributes' ids (and binds a morph texture per geometry), so every model x trim
 * asset built its own graphs for every material of every panel when a car of it was first drawn (perf's car-enter
 * node setups). Attributes key by name and size only, so every car shares the builds. damageNodes() (materials)
 * applies them, weighted by the mesh's userData.dmgW.
 */
export const DMG_P = ['dmgP0', 'dmgP1', 'dmgP2', 'dmgP3'] as const;
export const DMG_N = ['dmgN0', 'dmgN1', 'dmgN2', 'dmgN3'] as const;
/** The geometry carries the zone targets. */
export const hasDamageMorphs = (g: THREE.BufferGeometry | null | undefined) => !!g?.getAttribute(DMG_P[0]);
/** Drop the zone targets (and the GPU copy, rebuilt without them on next use). */
export function stripDamageMorphs(g: THREE.BufferGeometry) {
  for (const n of [...DMG_P, ...DMG_N]) g.deleteAttribute(n);
  g.dispose();
}
const proxies = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
/**
 * A stand-in for a morphed panel, for shader warm-up: the panel's own attributes, index and groups (shared, not
 * copied) with four zero zone targets. It draws with exactly the baked panel's programs without the bake's maths.
 * One per source geometry.
 */
export function morphProxy(src: THREE.BufferGeometry): THREE.BufferGeometry {
  let g = proxies.get(src);
  if (g) return g;
  g = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(src.attributes)) g.setAttribute(n, a);
  g.setIndex(src.index);
  for (const gr of src.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const N = (g.getAttribute('position') as THREE.BufferAttribute).count;
  const zero = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  for (const n of [...DMG_P, ...DMG_N]) if (!g.getAttribute(n)) g.setAttribute(n, zero);
  if (src.boundingSphere) g.boundingSphere = src.boundingSphere.clone();
  if (src.boundingBox) g.boundingBox = src.boundingBox.clone();
  proxies.set(src, g);
  return g;
}
/** Free the warm-up's stand-ins (their GPU copies and zero targets). */
export function disposeMorphProxies() { for (const g of proxies.values()) g.dispose(); proxies.clear(); }
/** Bake the four zone morph targets (relative positions + normals) into a geometry. */
export function addDamageMorphs(g: THREE.BufferGeometry, e: Extents, seed: number) {
  const it = damageMorphSteps(g, e, seed);
  while (!it.next().done) { /* all zones now */ }
}
/** addDamageMorphs one zone per step (a few ms each): the morphs are set on the geometry only after the last. */
export function* damageMorphSteps(g: THREE.BufferGeometry, e: Extents, seed: number): Generator<void, void> {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  const p = new THREE.Vector3(), d = new THREE.Vector3();
  const morphPos: THREE.BufferAttribute[] = [], morphNrm: THREE.BufferAttribute[] = [];
  for (const z of ZONES) {
    const dp = new Float32Array(pos.count * 3);
    const moved = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      zoneDisplacement(z, p, e, seed, d);
      dp[i * 3] = d.x; dp[i * 3 + 1] = d.y; dp[i * 3 + 2] = d.z;
      moved[i * 3] = p.x + d.x; moved[i * 3 + 1] = p.y + d.y; moved[i * 3 + 2] = p.z + d.z;
    }
    const tmp = new THREE.BufferGeometry();
    tmp.setAttribute('position', new THREE.BufferAttribute(moved, 3));
    tmp.setIndex(g.index);
    tmp.computeVertexNormals();
    const tn = tmp.getAttribute('normal') as THREE.BufferAttribute;
    const dn = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count * 3; i++) dn[i] = (tn.array as Float32Array)[i] - (nrm.array as Float32Array)[i];
    morphPos.push(new THREE.BufferAttribute(dp, 3));
    morphNrm.push(new THREE.BufferAttribute(dn, 3));
    if (z !== ZONES[ZONES.length - 1]) yield;
  }
  morphPos.forEach((a, i) => g.setAttribute(DMG_P[i], a));
  morphNrm.forEach((a, i) => g.setAttribute(DMG_N[i], a));
}
