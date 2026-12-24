/**
 * W 28th Street's flower market, set out on the sidewalk before the shops from four to half past nine in the morning: pails of cut flowers,
 * a stepped bench of potted ones, foliage plants in clay pots, the long cartons they came in. Heads and leaves are our own drawing
 * (tools/streets/flowerArt.py) on rounded, uneven bunches. Local frame as in workKit: x along the wall, +z to the street. Placed by shopWork.ts.
 */
import * as THREE from 'three/webgpu';
import { normalViewGeometry } from 'three/tsl';
import { loadTexture, type QualityName } from '../../render/Textures';
import type { Kit, MatKey } from '../exteriors/kit';

export const FLORA = 'flora' as MatKey;
type V3 = [number, number, number];
/** squares of the picture: carnations red, pink and white; mums; daisies; roses; stock; fern; one leaf spray */
const LEAF = 6, SPRAY = 7, TONE: V3[] = [[0.33, 0.03, 0.038], [0.49, 0.29, 0.32], [0.52, 0.39, 0.1], [0.43, 0.42, 0.36], [0.2, 0.06, 0.036], [0.25, 0.15, 0.3], [0.13, 0.21, 0.08]];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };
/** picture coordinates in square `t`, fx and fy 0..1 from its top left */
const square = (t: number, fx: number, fy: number): [number, number] => [((t % 4) + 0.012 + 0.976 * Math.min(1, Math.max(0, fx))) / 4, 1 - (Math.floor(t / 4) + 0.012 + 0.976 * Math.min(1, Math.max(0, fy))) / 2];

/** a bunch: a rounded, lumpy heap of heads r wide and h high on y, seen from above and the side */
function bunch(k: Kit, x: number, y: number, z: number, r: number, h: number, t: number, lod: number, q: number) {
  if (lod === 2) { k.col = TONE[t]; k.lathe('paint', [x, y - 0.02, z], [0, 1, 0], [[r * 0.8, 0], [r, h * 0.35], [r * 0.6, h * 0.85], [0, h]], 6, [false, false]); return; }
  // the picture wrapped over the heap from its top, turned at random; a little drawn together at the sides, where heads are seen edge on
  const rot = q * 1.7; k.col = [1, 1, 1];
  k.uvMap = (s, yy, d) => { const g = Math.hypot(s - x, d - z), th = Math.atan2(g / r, (yy - y - 0.02) / h), w = Math.atan2(d - z, s - x) + rot, e = (th * r * 0.6) / 0.5; return square(t, 0.5 + Math.cos(w) * e, 0.5 + Math.sin(w) * e); };
  k.skin(FLORA, (u, v) => { const w = u * Math.PI * 2, a = -0.5 + v * (Math.PI / 2 + 0.5), b = 1 + (v < 0.99 ? 0.07 * Math.sin(w * 3 + q) + 0.055 * Math.sin(w * 5 + q * 2.1 + v * 7) + 0.03 * Math.sin(w * 9 + q * 3.3 + v * 13) : 0), R = r * Math.cos(a) * b; return [x + Math.cos(w) * R, y + 0.02 + h * Math.sin(a) * (1 + 0.07 * Math.sin(w * 4 + q) * Math.cos(a)), z + Math.sin(w) * R]; }, lod === 0 ? 18 : 13, lod === 0 ? 7 : 5);
  k.uvMap = null; k.col = null;
}
/** a leaf spray rooted at p, `len` long, thrown toward angle w, bending over */
function spray(k: Kit, p: V3, len: number, w: number, out: number, bend: number, wide = 0.5) {
  const c = Math.cos(w), s = Math.sin(w), cut = 3, P = (v: number): V3 => { const a = out + bend * v; return [p[0] + c * len * v * Math.sin(a), p[1] + len * v * Math.cos(a), p[2] + s * len * v * Math.sin(a)]; };
  k.col = [1, 1, 1]; let v0 = 0; k.uvMap = null;
  for (let i = 0; i < cut; i++) { const a = i / cut, b = (i + 1) / cut, A = P(a), B = P(b), h = (len * wide) / 2, sl: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], n: V3 = [-c * sl[1], Math.hypot(sl[0], sl[2]), -s * sl[1]], L = Math.hypot(...n) || 1; let q = 0; v0 = a;
    const at: [number, number][] = [[0, v0], [1, v0], [1, b], [0, b]]; k.uvMap = () => { const [fx, fy] = at[q++ % 4]; return square(SPRAY, fx, 1 - fy); };
    // the light a leaf shows is mostly the sky's: its normal leans up
    k.poly(FLORA, [[A[0] - s * -h, A[1], A[2] - c * h], [A[0] + s * -h, A[1], A[2] + c * h], [B[0] + s * -h, B[1], B[2] + c * h], [B[0] - s * -h, B[1], B[2] - c * h]], [(n[0] / L) * 0.5, 0.86, (n[2] / L) * 0.5], 1); }
  k.uvMap = null; k.col = null;
}
const seg = (lod: number) => (lod === 0 ? 16 : lod === 1 ? 11 : 6);
function pail(k: Kit, x: number, y: number, z: number, lod: number) {
  k.col = [0.36, 0.365, 0.36]; k.grime = 0.85; k.lathe('paint', [x, y, z], [0, 1, 0], lod === 2 ? [[0.105, 0], [0.145, 0.3]] : [[0.105, 0], [0.12, 0.09], [0.126, 0.1], [0.12, 0.11], [0.143, 0.285], [0.152, 0.295], [0.146, 0.305]], seg(lod), [false, false]);
}
function pot(k: Kit, x: number, y: number, z: number, r: number, h: number, lod: number, q: number) {
  const v = 0.85 + rnd(q, 9) * 0.3; k.col = [0.36 * v, 0.165 * v, 0.095 * v]; k.grime = 0.95; k.lathe('paint', [x, y, z], [0, 1, 0], lod === 2 ? [[r * 0.68, 0], [r, h]] : [[r * 0.68, 0], [r * 0.93, h * 0.76], [r * 1.04, h * 0.77], [r * 1.06, h], [r * 0.9, h]], lod === 2 ? 5 : seg(lod) - 2, [false, false]);
}

/** six galvanized pails of cut flowers, the back three raised on a plank */
export function flowerpails(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  k.col = [0.2, 0.155, 0.1]; k.grime = 1; k.box('roofkit', -0.64, 0.64, 0.2, 0.235, -0.36, -0.02, ['bottom'], 1, 0.8); if (lod < 2) for (const x of [-0.5, 0.5]) k.box('roofkit', x - 0.12, x + 0.12, 0, 0.2, -0.33, -0.05, ['top', 'bottom'], 0.8, 0.6);
  for (let i = 0; i < 6; i++) { const back = i < 3, x = ((i % 3) - 1) * 0.42 + (rnd(seed, i) - 0.5) * 0.04, z = back ? -0.19 : 0.17 + (rnd(seed, i + 7) - 0.5) * 0.05, y = back ? 0.235 : 0, t = (seed * 2 + i * 3 + (back ? 1 : 0)) % 6, q = seed * 17 + i * 5.3;
    pail(k, x, y, z, lod);
    if (lod < 2) { k.col = [1, 1, 1]; k.uvMap = (s, yy, d) => square(LEAF, 0.5 + (Math.atan2(d - z, s - x) / 6.2832) * 0.9, (yy - y) * 1.4); k.skin(FLORA, (u, v) => [x + Math.cos(u * 6.2832) * (0.115 + 0.055 * v), y + 0.285 + 0.13 * v, z + Math.sin(u * 6.2832) * (0.115 + 0.055 * v)], seg(lod), 1); k.uvMap = null; } // stems and leaves above the rim
    bunch(k, x, y + 0.41, z, 0.19 + rnd(q, 3) * 0.025, 0.13 + rnd(q, 4) * 0.05, t, lod, q); }
  k.col = null; k.grime = 1;
}
/** a stepped bench, 1.7 m wide, of potted flowers in clay */
export function flowerbench(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const W: V3 = [0.13, 0.15, 0.1];
  for (const [y, z0, z1] of [[0.26, 0.08, 0.4], [0.54, -0.2, 0.1], [0.82, -0.42, -0.18]]) {
    k.col = W; k.grime = 0.95; k.box('roofkit', -0.85, 0.85, y - 0.025, y, z0, z1, [], 1, 0.7); if (lod < 2) for (const x of [-0.8, 0, 0.8]) k.box('roofkit', x - 0.02, x + 0.02, 0, y - 0.025, (z0 + z1) / 2 - 0.02, (z0 + z1) / 2 + 0.02, ['top', 'bottom'], 0.9, 0.6);
    const n = lod === 2 ? 3 : 7, row = Math.round(y * 10), t = (seed + row) % 6;
    for (let i = 0; i < n; i++) { const q = seed * 31 + row * 7 + i, x = -0.85 + (1.7 * (i + 0.5)) / n + (rnd(q, 1) - 0.5) * 0.03, z = (z0 + z1) / 2 + (rnd(q, 2) - 0.5) * 0.04, r = lod === 2 ? 0.2 : 0.112; if (lod < 2) pot(k, x, y, z, 0.068, 0.115, lod, q); bunch(k, x, y + 0.13, z, r + rnd(q, 5) * 0.015, 0.1 + rnd(q, 6) * 0.05, rnd(q, 7) < 0.12 ? LEAF : t, lod, q); }
  }
  k.col = null; k.grime = 1;
}
/** three foliage plants in big clay pots, chest high */
export function flowerplants(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  for (let i = 0; i < 3; i++) { const q = seed * 13 + i * 3.7, x = (i - 1) * 0.36, z = (rnd(q, 1) - 0.5) * 0.12, h = 0.24 + rnd(q, 2) * 0.05, tall = 0.62 + rnd(q, 3) * 0.32; pot(k, x, 0, z, 0.15, h, lod, q);
    if (lod === 2) { k.col = TONE[LEAF]; k.lathe('paint', [x, h, z], [0, 1, 0], [[0.06, 0], [0.24, tall * 0.55], [0, tall]], 6, [false, false]); continue; }
    k.col = [0.05, 0.035, 0.025]; k.lathe('paint', [x, h - 0.03, z], [0, 1, 0], [[0.135, 0], [0.0, 0.012]], seg(lod), [false, false]);
    const n = lod === 0 ? 24 : 17; for (let j = 0; j < n; j++) spray(k, [x, h - 0.02, z], tall * (0.75 + rnd(q, j + 20) * 0.35), j * 2.4 + q, 0.08 + (j / n) * 0.62, 0.35 + rnd(q, j + 40) * 0.5, 0.3); }
  k.col = null; k.grime = 1;
}
/** the long cartons flowers travel in, stacked, one open with green paper */
export function flowerboxes(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = 3 + (seed % 2);
  for (let i = 0; i < n; i++) { const y = i * 0.165, s = (rnd(seed, i) - 0.5) * 0.09, d = (rnd(seed, i + 5) - 0.5) * 0.05, v = 0.9 + rnd(seed, i + 9) * 0.2; k.col = [0.46 * v, 0.4 * v, 0.31 * v]; k.grime = 1; k.box('roofkit', -0.6 + s, 0.6 + s, y, y + 0.16, d - 0.2, d + 0.2, ['bottom'], 1, i ? 0.85 : 0.68);
    if (lod < 2) { k.col = [0.12, 0.25, 0.14]; k.wall('roofkit', s - 0.3, s + 0.3, y + 0.055, y + 0.1, d + 0.202); k.col = [0.5, 0.45, 0.33]; for (const x of [-0.36, 0.36]) k.box('roofkit', x + s - 0.006, x + s + 0.006, y, y + 0.164, d - 0.204, d + 0.204, ['bottom']); } }
  const t = n * 0.165; k.col = [0.4, 0.35, 0.27]; k.box('roofkit', -0.56, 0.6, t, t + 0.12, -0.19, 0.17, ['top', 'bottom'], 1, 0.85);
  if (lod < 2) { k.col = [1, 1, 1]; const c = seed % 6; k.uvMap = (s, _y, d) => square(c, 0.5 + s * 0.8, 0.5 + d * 1.6); k.poly(FLORA, [[-0.55, t + 0.09, 0.16], [0.59, t + 0.09, 0.16], [0.59, t + 0.1, -0.18], [-0.55, t + 0.1, -0.18]], [0, 1, 0], 1); k.uvMap = null; } else { k.col = TONE[seed % 6]; k.poly('roofkit', [[-0.55, t + 0.1, 0.16], [0.59, t + 0.1, 0.16], [0.59, t + 0.1, -0.18], [-0.55, t + 0.1, -0.18]], [0, 1, 0]); }
  k.col = null; k.grime = 1;
}

/** half length along the wall, depth to the street (m), and the walkers' circle */
export const FLOWERS: Record<string, { half: number; deep: number; r: number }> = { flowerpails: { half: 0.66, deep: 0.8, r: 0.55 }, flowerbench: { half: 0.87, deep: 0.9, r: 0.6 }, flowerplants: { half: 0.68, deep: 0.7, r: 0.5 }, flowerboxes: { half: 0.66, deep: 0.5, r: 0.5 } };
export const FLOWER_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { flowerpails, flowerbench, flowerplants, flowerboxes };
/** the market stands from 4:00 to 9:30 (minutes of the day) */
export const marketOpen = (minutes: number) => { const m = ((minutes % 1440) + 1440) % 1440; return m >= 240 && m < 570; };

/** one material for all of it: the drawn sheet, leaves cut out, seen from both sides */
export async function floraMaterial(renderer: THREE.Renderer, quality: QualityName): Promise<THREE.Material> {
  const map = await loadTexture(renderer, 'textures/streets/flora', { quality }); map.anisotropy = 4;
  const m = new THREE.MeshStandardNodeMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true }); m.name = 'flora';
  m.normalNode = normalViewGeometry; // a leaf lets light through: its back is lit like its face, not turned away from the sky
  return m;
}
