/**
 * Open umbrellas (sim PedView.umbrella). Not part of anyone's body: one small shape in the crowd's batch, stood upright at the hand of
 * whoever holds it, in the mid ring and the near one alike, so rain adds no objects, no material and one draw a colour.
 */
import type { BakedMesh } from './bakedPool';

/** batch tints (crowdMaterial.ts reads cl.w): cloths, their inside, handle, steel, more cloths, the edge of clear plastic. sRGB */
export const TINTS = ['#1d1d21', '#1f2a45', '#46321f', '#5a1c27', '#0e0e10', '#5a3a20', '#8a8c90', '#8c7a58', '#27473a', '#c3ced4',
  // what stands on tables (tableware.ts): china, coffee, bread, fries, meat, greens, beer, its head
  '#d8d4c6', '#33200f', '#b98a52', '#c9a047', '#5b3320', '#4f6b35', '#b9791f', '#e6dfcc'];
const INSIDE = 5, WOOD = 6, STEEL = 7; export const CLEAR = 10;
/** black is what most people carried; two in five another colour. (Clear plastic domes were in fashion; CLEAR draws only ribs and rim, a floating bar from 5 m: it waits for real glass) */
export const CLOTHS = [1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 8, 9];
/** each shape there is, once */
export const SHAPES = [...new Set(CLOTHS)];
/** a man's umbrella: 1.02 m across, the canopy's top 0.62 m above the hand */
const R = 0.51, TOP = 0.62, DROP = 0.2, RIBS = 8;

export function umbrellaMesh(cloth: number): BakedMesh & { tint: Uint8Array } {
  const pos: number[] = [], nrm: number[] = [], tint: number[] = [], idx: number[] = [];
  const v = (x: number, y: number, z: number, nx: number, ny: number, nz: number, t: number) => { const l = Math.hypot(nx, ny, nz) || 1; pos.push(x, y, z); nrm.push(nx / l, ny / l, nz / l); tint.push(t); return pos.length / 3 - 1; };
  const clear = cloth === CLEAR, wide = clear ? 0.43 : R, deep = clear ? 0.4 : DROP;
  /** a point of the canopy: r 0 crown to 1 rim, k in half ribs (odd: between two ribs, where the cloth sags and the rim is drawn up and in) */
  const at = (r: number, k: number): [number, number, number] => {
    const a = (k / RIBS) * Math.PI, mid = k & 1 && !clear ? 1 : 0, q = 1 - mid * (0.02 + 0.075 * r * r), y = clear ? deep * (1 - Math.sqrt(Math.max(0, 1 - (r * 0.97) ** 2))) / (1 - Math.sqrt(1 - 0.97 ** 2)) : deep * r ** 1.75;
    return [Math.sin(a) * wide * r * q, TOP - y - mid * (r < 1 ? 0.03 * r : -0.016), Math.cos(a) * wide * r * q];
  };
  /** a flat strip along points, `w` wide across `side`, facing `up` or away from it */
  const strip = (P: [number, number, number][], side: (k: number) => [number, number, number], up: (k: number) => [number, number, number], w: number, t: number, closed = false) => {
    const o = pos.length / 3; P.forEach((p, k) => { const s = side(k), n = up(k); for (const e of [-1, 1]) v(p[0] + s[0] * w * e, p[1] + s[1] * w * e, p[2] + s[2] * w * e, n[0], n[1], n[2], t); });
    for (let k = 0; k < P.length - (closed ? 0 : 1); k++) { const a = o + k * 2, b = o + ((k + 1) % P.length) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  // the cloth: a crown and three rings, outside and, 4 mm below, inside. Its normals are the shape's own, so every gore takes the light by itself
  if (!clear) for (const s of [1, -1]) {
    const RR = [0.36, 0.7, 1], d = s < 0 ? 0.004 : 0, t = s > 0 ? cloth : INSIDE, c = v(0, TOP - d, 0, 0, s, 0, t), first = c, rings = RR.map((r) => Array.from({ length: RIBS * 2 }, (_, k) => { const p = at(r, k); return v(p[0], p[1] - d, p[2], 0, 0, 0, t); }));
    const from = idx.length, tri = (a: number, b: number, e: number) => (s > 0 ? idx.push(a, b, e) : idx.push(a, e, b));
    for (let k = 0; k < RIBS * 2; k++) { const n = (k + 1) % (RIBS * 2); tri(c, rings[0][k], rings[0][n]); for (let q = 1; q < 3; q++) { tri(rings[q - 1][k], rings[q][k], rings[q][n]); tri(rings[q - 1][k], rings[q][n], rings[q - 1][n]); } }
    const N = new Float64Array(pos.length); for (let i = from; i < idx.length; i += 3) { const [a, b, e] = [idx[i], idx[i + 1], idx[i + 2]], u = [0, 1, 2].map((q) => pos[b * 3 + q] - pos[a * 3 + q]), w = [0, 1, 2].map((q) => pos[e * 3 + q] - pos[a * 3 + q]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const o of [a, b, e]) for (let q = 0; q < 3; q++) N[o * 3 + q] += g[q]; }
    for (let o = first; o < pos.length / 3; o++) { const l = Math.hypot(N[o * 3], N[o * 3 + 1], N[o * 3 + 2]) || 1; for (let q = 0; q < 3; q++) nrm[o * 3 + q] = N[o * 3 + q] / l; }
  }
  // the ribs: steel under the cloth, and all there is to see of clear plastic but its rim
  for (let k = 0; k < RIBS * 2; k += 2) { const a = (k / RIBS) * Math.PI, side = (): [number, number, number] => [Math.cos(a), 0, -Math.sin(a)], n: [number, number, number] = clear ? [Math.sin(a), 0.8, Math.cos(a)] : [-Math.sin(a) * 0.4, -1, -Math.cos(a) * 0.4];
    const P = (clear ? [0.02, 0.4, 0.75, 1] : [0.04, 0.5, 1]).map((r) => { const p = at(r, k); return [p[0], p[1] - (clear ? 0 : 0.009), p[2]] as [number, number, number]; }); strip(clear ? P : P.reverse(), side, () => n, clear ? 0.0032 : 0.0035, clear ? cloth : STEEL); }
  if (clear) strip(Array.from({ length: RIBS * 2 }, (_, k) => at(1, k)), () => [0, 1, 0], (k) => [Math.sin((k / RIBS) * Math.PI), 0, Math.cos((k / RIBS) * Math.PI)], 0.007, cloth, true);
  // shaft, handle below the fist, the tip
  const rod = (y0: number, y1: number, r: number, t: number) => { const o = pos.length / 3; for (const y of [y0, y1]) for (let k = 0; k < 4; k++) { const a = k / 2 * Math.PI, x = Math.sin(a), z = Math.cos(a); v(x * r, y, z * r, x, 0, z, t); } for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; idx.push(o + k, o + n, o + 4 + k, o + n, o + 4 + n, o + 4 + k); } };
  rod(0.04, TOP - 0.01, 0.006, STEEL); rod(-0.13, 0.05, 0.013, WOOD); rod(TOP - 0.01, TOP + 0.05, 0.005, STEEL);
  const n = pos.length / 3;
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), uv: new Float32Array(n * 2), ji: new Float32Array(n * 4), jw: Float32Array.from({ length: n * 4 }, (_, k) => (k & 3 ? 0 : 1)), cut: new Float32Array(n), idx: Uint16Array.from(idx), tint: Uint8Array.from(tint) };
}
