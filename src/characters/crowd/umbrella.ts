/**
 * Open umbrellas (sim PedView.umbrella). Not part of anyone's body: one small shape in the crowd's batch, stood upright at the hand of
 * whoever holds it, in the mid ring and the near one alike, so rain adds no objects, no material and one draw a colour.
 */
import type { BakedMesh } from './bakedPool';

/** batch tints (crowdMaterial.ts reads cl.w): cloths, their inside, handle, steel. sRGB */
export const TINTS = ['#17171a', '#1b2438', '#3a2a20', '#4a1a22', '#0e0e10', '#5a3a20', '#8a8c90'];
const INSIDE = 5, WOOD = 6, STEEL = 7;
/** black is what most people carried */
export const CLOTHS = [1, 1, 1, 2, 3, 4];
/** a man's umbrella: 1.02 m across, the canopy's top 0.62 m above the hand */
const R = 0.51, TOP = 0.62, DROP = 0.2, RIBS = 8;

export function umbrellaMesh(cloth: number): BakedMesh & { tint: Uint8Array } {
  const pos: number[] = [], nrm: number[] = [], tint: number[] = [], idx: number[] = [];
  const v = (x: number, y: number, z: number, nx: number, ny: number, nz: number, t: number) => { const l = Math.hypot(nx, ny, nz) || 1; pos.push(x, y, z); nrm.push(nx / l, ny / l, nz / l); tint.push(t); return pos.length / 3 - 1; };
  // canopy: a crown, a ring half way and the rim; between the ribs the cloth is drawn in a little. Outside, then inside 4 mm below
  for (const s of [1, -1]) {
    const c = v(0, TOP - (s < 0 ? 0.004 : 0), 0, 0, s, 0, s > 0 ? cloth : INSIDE), rings: number[][] = [];
    for (const [r, y, ny] of [[0.55, 0.055, 1.6], [1, DROP, 0.7]]) {
      const ring: number[] = []; for (let k = 0; k < RIBS * 2; k++) { const a = k / RIBS * Math.PI, q = k & 1 ? 0.95 : 1, x = Math.sin(a), z = Math.cos(a); ring.push(v(x * R * r * q, TOP - y + (k & 1 ? 0.012 * r : 0) - (s < 0 ? 0.004 : 0), z * R * r * q, x * s, ny * s, z * s, s > 0 ? cloth : INSIDE)); } rings.push(ring);
    }
    const tri = (a: number, b: number, d: number) => (s > 0 ? idx.push(a, b, d) : idx.push(a, d, b));
    for (let k = 0; k < RIBS * 2; k++) { const n = (k + 1) % (RIBS * 2); tri(c, rings[0][k], rings[0][n]); tri(rings[0][k], rings[1][k], rings[1][n]); tri(rings[0][k], rings[1][n], rings[0][n]); }
  }
  // shaft, handle below the fist, the tip
  const rod = (y0: number, y1: number, r: number, t: number) => { const o = pos.length / 3; for (const y of [y0, y1]) for (let k = 0; k < 4; k++) { const a = k / 2 * Math.PI, x = Math.sin(a), z = Math.cos(a); v(x * r, y, z * r, x, 0, z, t); } for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; idx.push(o + k, o + n, o + 4 + k, o + n, o + 4 + n, o + 4 + k); } };
  rod(0.04, TOP - 0.01, 0.006, STEEL); rod(-0.13, 0.05, 0.013, WOOD); rod(TOP - 0.01, TOP + 0.05, 0.005, STEEL);
  const n = pos.length / 3;
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), uv: new Float32Array(n * 2), ji: new Float32Array(n * 4), jw: Float32Array.from({ length: n * 4 }, (_, k) => (k & 3 ? 0 : 1)), cut: new Float32Array(n), idx: Uint16Array.from(idx), tint: Uint8Array.from(tint) };
}
