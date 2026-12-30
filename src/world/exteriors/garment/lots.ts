/**
 * The two big open parking lots on W 37th's south side between Eighth and Ninth: Nos. 310 to 318 and 346 to 352. Both were parking in September 1966 (survey by John
 * Veltri, Canadian Centre for Architecture) and in the city's tax photographs of the 1980s, so they were in 1974 (building research 2, docs/research/buildings/W37_1966.md):
 * full of cars; the first with a small dark hut, price boards at the curb and an upright PARK sign, the second with a small pale hut and a gas company's sign.
 * Prices, the pump, the bulbs on their wire and what lies about are mine. Cars: lotCars.ts.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type V3 = [number, number, number];
interface Lot { /** the map's house that stood here until engine took it away (a front only stands beside a house the map has) */ old: number; /** the neighbor it stands with */ gameId: number; /** east and west end, the street line, the back wall */ x: [number, number]; z: number; back: number; /** the hut: meters from the east end and from the street, its paint */ hut: { s: number; d: number; col: V3; trim: V3 }; /** the gate: from, to (m from the east end) */ gate: [number, number]; pole: number; gas?: boolean; rates: [string, string][] }
export const LOTS: Lot[] = [
  { old: 453, gameId: 1298, x: [-951.35, -979.75], z: -1140.5, back: -1110.6, hut: { s: 17.2, d: 1.1, col: [0.06, 0.048, 0.036], trim: [0.3, 0.26, 0.19] }, gate: [10.2, 16.8], pole: 9.6, rates: [['1 HOUR', '.95'], ['2 HOURS', '1.50'], ['ALL DAY', '2.75']] },
  { old: 351, gameId: 920128, x: [-1079.4, -1109.4], z: -1140.5, back: -1110.6, hut: { s: 9.4, d: 1.4, col: [0.44, 0.42, 0.34], trim: [0.07, 0.13, 0.1] }, gate: [12.6, 19.2], pole: 20.2, gas: true, rates: [['1 HOUR', '.85'], ['ALL DAY', '2.25'], ['MONTH', 'ASK MANNY']] },
];
/** where cars stand: three rows packed to the back wall, and a short row in front that has to be moved first. Facing (-sin yaw, -cos yaw): the street */
export const LOT_ROWS: { x: number; z: number; yaw: number }[] = LOTS.flatMap((l) => {
  const W = Math.abs(l.x[1] - l.x[0]), n = Math.floor((W - 1.4) / 2.32), at = (s: number, d: number) => ({ x: +(l.x[0] - s).toFixed(2), z: +(l.z + d).toFixed(2), yaw: 0 }), out: { x: number; z: number; yaw: number }[] = [];
  for (const d of [26.6, 21.1, 15.6]) for (let i = 0; i < n; i++) if ((i * 7 + Math.round(d) * 3 + l.old) % 11) out.push(at(1.9 + i * 2.32, d));
  for (let i = 0; i < n; i++) { const s = 1.9 + i * 2.32; if ((s < l.gate[0] - 1.6 && Math.abs(s - l.hut.s) > 2.6) || s > Math.max(l.gate[1], l.hut.s + 2) + 1.6) out.push(at(s, 9.2)); }
  return out;
});
/** hut and poles, for the sim's walkers */
export const LOT_CIRCLES = LOTS.flatMap((l) => [{ x: l.x[0] - l.hut.s - 1, z: l.z + l.hut.d + 1.1, r: 1.4 }, { x: l.x[0] - l.pole, z: l.z + 0.35, r: 0.25 }]);

export function openLot(l: Lot): BuildingSpec {
  const [xe, xw] = l.x, W = xe - xw, X = (s: number) => xe - s, Z = (d: number) => l.z + d;
  return { address: '', collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [], blades: [], id: `garment_lot${l.old}`, name: 'parking lot, W 37th', gameId: l.gameId, bbox: [xw, xe, l.z, l.back], roofH: 6, seat: [[xe, l.z], [xw, l.z]], proxy: () => { /* a hut and a fence */ },
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      const y = (s: number, d: number) => (t.groundAt(X(s), Z(d)) ?? oy - 0.15) + 0.15, P = (s: number, d: number, h: number): V3 => [X(s), y(s, d) + h, Z(d)];
      // frames: facing the street (s runs west), and across it, seen from the east or from the west
      const front = (s: number, d: number) => { k.f = t.frameFor([X(s), Z(d)], [X(s) - 1, Z(d)], y(s, d)).fr; }, side = (s: number, d: number, east: boolean) => { const g = y(s, d); k.f = (east ? t.frameFor([X(s), Z(d)], [X(s), Z(d) - 1], g) : t.frameFor([X(s), Z(d)], [X(s), Z(d) + 1], g)).fr; };
      const flat = (pts: [number, number][], h: number, c: V3) => { k.rgb = c; k.worldPoly('roofkit', pts.map(([s, d]) => P(s, d, h)).reverse(), [0, 1, 0]); }, D = l.back - l.z, seed = l.old;
      k.resetState();
      // the ground: old asphalt in patches, oil under every car, wheel ruts at the gate
      const nx = lod === 2 ? 2 : 6, nz = lod === 2 ? 2 : 6; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = (W * i) / nx, b = (W * (i + 1)) / nx, c = (D * j) / nz, d = (D * (j + 1)) / nz; k.grime = 0.72 + ((i * 7 + j * 5 + seed) % 5) * 0.06; k.worldPoly('roof', [P(a, d, 0.025), P(b, d, 0.025), P(b, c, 0.025), P(a, c, 0.025)], [0, 1, 0]); }
      if (lod < 2) {
        const blot = (s: number, d: number, r: number, c: V3, h: number) => flat(Array.from({ length: 8 }, (_, i): [number, number] => { const a = (i / 8) * Math.PI * 2, q = r * (0.65 + 0.35 * Math.abs(Math.sin(i * 2.7 + s * 3 + d))); return [s + Math.cos(a) * q, d + Math.sin(a) * q * 1.3]; }), h, c);
        for (const c of LOT_ROWS) if (c.x < xe && c.x > xw) blot(xe - c.x + 0.1, c.z - l.z - 1.4, 0.34, [0.018, 0.017, 0.016], 0.032);
        const g = (l.gate[0] + l.gate[1]) / 2; for (let i = 0; i < 7; i++) blot(g - 2 + ((i * 1.73) % 4.4), 1.4 + ((i * 2.9) % 5.2), 0.3 + (i % 3) * 0.2, [0.03, 0.028, 0.026], 0.031);
        for (const o of [-0.8, 0.75]) flat([[g + o, 0], [g + o + 0.22, 0], [g + o + 0.5, 7.4], [g + o + 0.28, 7.4]], 0.03, [0.026, 0.026, 0.028]);
        flat([[g + 1.6, 3], [g + 4.4, 3.2], [g + 4.1, 6.3], [g + 1.4, 6]], 0.029, [0.05, 0.05, 0.053]); // a trench filled last winter
      } k.rgb = null;
      // timbers along the back wall for the last row's wheels, bitten and tarred
      if (lod < 2) for (let i = 0; i < 6; i++) { front(0.8 + i * (W / 6), D - 0.5); k.col = [0.055, 0.045, 0.036]; k.grime = 0.8; k.box('roofkit', 0, W / 6 - 0.7, 0, 0.2, 0, 0.22, []); }
      // a chain between pipes along the sidewalk, open at the gate
      const rail = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 2.4)); for (let i = 0; i <= n; i++) { front(a + ((b - a) * i) / n, 0.15); k.col = i % 2 ? [0.36, 0.28, 0.05] : [0.32, 0.31, 0.28]; k.grime = 0.8; k.cyl('paint', 0, 0, -0.15, 0.92, 0.055, 0.055, lod ? 5 : 8); if (i === n || lod === 2) continue; k.col = [0.1, 0.09, 0.08]; const w = (b - a) / n; for (let q = 0; q < 4; q++) { const h = (u: number) => 0.84 - 0.7 * u * (1 - u); k.bar('paint', [w * q / 4, h(q / 4), 0], [w * (q + 1) / 4, h((q + 1) / 4), 0], 0.028); } } };
      rail(0.3, l.gate[0]); rail(l.gate[1], W - 0.3);
      // the hut: boards, a window to the street and one to the gate, a tarred roof, a stovepipe
      const H = l.hut, w = 2, dp = 2.2, gateEast = H.s > l.gate[0]; front(H.s, H.d); k.grime = 0.85; k.col = H.col; k.box('paint', 0, w, -0.2, 2.35, -dp, 0, ['bottom']); k.col = [0.045, 0.045, 0.043]; k.box('paint', -0.2, w + 0.2, 2.35, 2.48, -dp - 0.2, 0.42, []);
      const sash = (a: number, b: number) => { k.col = [0.07, 0.085, 0.09]; k.wall('paint', a, b, 1.02, 1.95, 0.012); if (lod === 2) return; k.col = H.trim; for (const [p, q, u, v] of [[a - 0.07, b + 0.07, 0.95, 1.02], [a - 0.07, b + 0.07, 1.95, 2.02], [a - 0.07, a, 0.95, 2.02], [b, b + 0.07, 0.95, 2.02], [(a + b) / 2 - 0.025, (a + b) / 2 + 0.025, 1.02, 1.95]]) k.box('paint', p, q, u, v, 0, 0.035); };
      sash(0.2, 1.05); if (lod < 2) { k.col = [0.1, 0.1, 0.095]; k.cyl('paint', 1.6, -1.7, 2.4, 3.35, 0.06, 0.06, 6); k.col = [0.16, 0.155, 0.14]; for (let i = 1; i < 9; i++) k.wall('paint', i * w / 9 - 0.006, i * w / 9 + 0.006, 0, i < 5 ? 0.92 : 2.3, 0.006); }
      // the rates, on the hut's street side and big on a board at the gate
      const rates = (s: number, foot: number, u: number, d: number) => { k.col = [0.5, 0.48, 0.41]; k.box('roofkit', s, s + 1.7 * u, foot, foot + 2.05 * u, d - 0.04, d, []); if (lod === 2) return; const m = s + 0.85 * u, e = d + 0.006; k.col = [0.27, 0.04, 0.03]; k.wall('roofkit', s + 0.05 * u, s + 1.65 * u, foot + 1.6 * u, foot + 2 * u, d + 0.003); k.col = [0.56, 0.54, 0.47]; line(k, 'PARK', m, foot + 1.68 * u, e, 0.26 * u, 1.4 * u);
        k.col = [0.035, 0.035, 0.04]; l.rates.forEach(([a, b], i) => { const long = b.length > 4; line(k, a, s + 0.46 * u, foot + (1.27 - i * 0.36) * u, e, 0.17 * u, 0.74 * u); line(k, b, s + 1.24 * u, foot + (1.26 - i * 0.36) * u, e, (long ? 0.13 : 0.22) * u, 0.74 * u); }); k.col = [0.27, 0.04, 0.03]; line(k, 'LEAVE KEYS', m, foot + 0.24 * u, e, 0.14 * u, 1.4 * u); line(k, 'NOT RESPONSIBLE', m, foot + 0.07 * u, e, 0.1 * u, 1.4 * u); };
      rates(1.16, 0.75, 0.46, 0.05);
      { const s = gateEast ? l.gate[0] - 3.4 : l.gate[1] + 0.9; front(s, 0.5); k.col = [0.13, 0.12, 0.11]; k.grime = 0.8; for (const q of [0.25, 1.95]) k.box('paint', q - 0.045, q + 0.045, -0.2, 3.2, -0.09, 0, []); rates(0, 0.85, 1.3, 0.05); }
      // toward the gate: the door, the keys on their board, the chair he tips back against the wall
      { const s = gateEast ? H.s : H.s + w; side(s, H.d + (gateEast ? dp : 0), gateEast); const at = (v: number) => (gateEast ? v : dp - v); k.col = [H.col[0] * 0.7, H.col[1] * 0.7, H.col[2] * 0.7]; const [d0, d1] = [at(0.25), at(1.02)].sort((a, b) => a - b); k.wall('paint', d0, d1, 0, 2, 0.012); if (lod < 2) { const [b0, b1] = [at(1.2), at(1.95)].sort((a, b) => a - b); k.col = [0.24, 0.16, 0.09]; k.box('paint', b0, b1, 1, 1.85, 0, 0.03); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if ((i * 5 + j * 3 + seed) % 4) { k.col = (i + j) % 5 ? [0.5, 0.48, 0.4] : [0.32, 0.05, 0.04]; k.wall('roofkit', b0 + 0.06 + j * 0.095, b0 + 0.1 + j * 0.095, 1.06 + i * 0.125, 1.13 + i * 0.125, 0.036); }
          k.col = [0.05, 0.12, 0.13]; const c = (b0 + b1) / 2, e = 0.62; k.box('paint', c - 0.21, c + 0.21, 0.43, 0.47, e - 0.2, e + 0.2, []); k.box('paint', c - 0.21, c + 0.21, 0.6, 0.88, e - 0.25, e - 0.21, []); k.col = [0.22, 0.22, 0.21]; for (const a of [-0.19, 0.19]) { k.bar('paint', [c + a, 0, e + 0.22], [c + a, 0.88, e - 0.26], 0.024); k.bar('paint', [c + a, 0, e - 0.26], [c + a, 0.45, e + 0.16], 0.024); } } }
      // the upright sign on its pole at the curb, read from both ends of the street
      { const Q = l.gas ? ['G', 'A', 'S'] : ['P', 'A', 'R', 'K'], h = Q.length * 0.72 + 0.35, foot = 2.75; front(l.pole, 0.35); k.col = [0.13, 0.13, 0.125]; k.grime = 0.8; k.cyl('paint', 0, 0, -0.2, foot + h + 0.15, 0.07, 0.06, lod === 2 ? 4 : 8);
        for (const east of [true, false]) { side(l.pole + (east ? -0.09 : 0.09), 0.35, east); k.col = l.gas ? [0.5, 0.48, 0.41] : [0.27, 0.035, 0.028]; k.box('roofkit', -0.5, 0.5, foot, foot + h, -0.09, 0, [], 0.95, 0.8); if (lod < 2) { k.col = l.gas ? [0.27, 0.035, 0.028] : [0.56, 0.54, 0.47]; Q.forEach((c, i) => line(k, c, 0, foot + h - 0.72 * (i + 1) - 0.08, 0.008, 0.6, 0.8)); }
          if (l.gas) { const r = 0.95, cy = foot + h + 1.05, disc = (q: number, d: number, c: V3) => { k.col = c; const n = lod === 2 ? 10 : 24; k.poly('roofkit', Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * q, cy + Math.sin(a) * q * 0.82, d]; }), [0, 0, 1]); }; disc(r, 0, [0.03, 0.05, 0.11]); disc(r - 0.07, 0.006, [0.55, 0.53, 0.46]); if (lod < 2) { k.col = [0.03, 0.05, 0.11]; line(k, 'MORIBUND', 0, cy - 0.13, 0.014, 0.3, 1.55); } } } }
      if (l.gas) { // one pump, and what the last winter taught him to write on it
        front(l.gate[1] + 4.2, 1.3); k.col = [0.27, 0.035, 0.028]; k.grime = 0.85; k.box('paint', 0, 0.62, 0.12, 1.62, -0.42, 0, []); k.col = [0.25, 0.25, 0.24]; k.box('roofkit', -0.25, 0.87, 0, 0.12, -0.65, 0.23, []); if (lod < 2) { k.col = [0.52, 0.51, 0.45]; k.wall('paint', 0.08, 0.54, 1.05, 1.5, 0.008); k.col = [0.03, 0.03, 0.032]; k.wall('paint', 0.14, 0.48, 1.26, 1.42, 0.012); k.col = [0.56, 0.54, 0.47]; line(k, '55.9', 0.31, 1.29, 0.016, 0.1, 0.3); k.col = [0.03, 0.03, 0.032]; line(k, 'REGULAR', 0.31, 1.11, 0.016, 0.08, 0.4); k.col = [0.5, 0.46, 0.32]; k.wall('roofkit', 0.1, 0.52, 0.5, 0.82, 0.012); k.col = [0.03, 0.03, 0.035]; line(k, 'ASK FIRST', 0.31, 0.61, 0.017, 0.09, 0.37); k.col = [0.03, 0.03, 0.03]; for (const [a, b] of [[[0.62, 1.2, -0.2], [0.74, 0.75, -0.18]], [[0.74, 0.75, -0.18], [0.7, 0.3, -0.1]], [[0.7, 0.3, -0.1], [0.66, 0.95, -0.05]]] as [V3, V3][]) k.bar('paint', a, b, 0.035); } }
      if (lod < 2) { // what stands about: tires, an oil drum with a broom in it, bulbs on a wire from the hut to a post at the back
        front(H.s + (gateEast ? w + 0.75 : -0.75), H.d + 1.3); k.col = [0.022, 0.022, 0.022]; for (let i = 0; i < 4; i++) k.cyl('paint', (i % 2) * 0.06, (i % 3) * 0.05, i * 0.19, i * 0.19 + 0.18, 0.33, 0.33, 10); front(H.s + (gateEast ? w + 1.6 : -1.6), H.d + 0.7); k.col = [0.05, 0.1, 0.13]; k.cyl('paint', 0, 0, 0, 0.86, 0.29, 0.29, 10); k.col = [0.24, 0.17, 0.09]; k.bar('paint', [0.05, 0.3, 0], [0.3, 1.55, -0.12], 0.03);
        const g = (l.gate[0] + l.gate[1]) / 2, n = 6, p = (u: number): V3 => { const s = H.s + 1 + (g - H.s - 1) * u, d = H.d + 1 + (D - H.d - 2.2) * u; return [s, d, 4.4 - 1.6 * u * (1 - u)]; }, bulb = (q: V3) => { front(q[0], q[1]); k.col = [1, 0.8, 0.5]; k.lathe('globe', [0, q[2] - 0.06, 0], [0, -1, 0], [[0.03, 0], [0.065, 0.07], [0.02, 0.14]], 6, [false, true]); };
        for (const u of [0, 1]) { const q = p(u); front(q[0], q[1]); k.col = [0.11, 0.1, 0.09]; k.cyl('paint', 0, 0, u ? 0 : 2.4, 4.5, 0.045, 0.045, 6); } for (let i = 0; i < n; i++) { const a = p(i / n), b = p((i + 1) / n); front(a[0], a[1]); k.col = [0.03, 0.03, 0.03]; k.bar('paint', [0, a[2], 0], [b[0] - a[0], b[2] + y(b[0], b[1]) - y(a[0], a[1]), -(b[1] - a[1])], 0.02); bulb(b); }
      }
      k.resetState();
    } };
}
