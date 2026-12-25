/** The parking lot at 1241-1251 Broadway, southwest corner of W 31st, opposite the Hotel Corwin: open ground with a booth and an upright PARK sign in the city's tax photograph of the 1980s
 *  (building research 1, docs/research/buildings/832). Nothing shows the corner in 1974 itself; oversight chose the lot on Dec 25 as the nearest thing there is evidence for: confidence C.
 *  Stands only on a map without the three invented houses 3978 to 3980 (map.ts). The cars are the vehicles chat's and sim's: LOT_CARS. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { drawSign, type WallSign } from './signs';

type P2 = [number, number]; type V3 = [number, number, number];
const X0 = -285, Z0 = -656.8 /* W 31st */, Z1 = -627.2, east = (z: number) => -257.4 + ((z - Z0) * 11.3) / 29.6, GATE: P2 = [-277.5, -271];
/** where cars stand: the middle of each, nose to W 31st; two rows packed against the back, one behind the Broadway chain */
export const LOT_CARS: { x: number; z: number; yaw: number }[] = [-630.4, -636.6].flatMap((z) => Array.from({ length: 13 }, (_, i) => ({ x: +(-283.4 + i * 2.65).toFixed(2), z, yaw: 0 })).filter((c) => c.x < east(z - 3) - 1.6))
  .concat([-642.8, -649].flatMap((z) => Array.from({ length: 13 }, (_, i) => ({ x: +(-283.4 + i * 2.65).toFixed(2), z, yaw: 0 })).filter((c) => c.x > GATE[1] + 2.4 && c.x < east(z - 3) - 1.6 && !(z < -646 && c.x < -265))));
const noise = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
function lot(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const y = (x: number, z: number) => (t.groundAt(x, z) ?? oy - 0.15) + 0.15, flat = (m: 'paint' | 'roofkit' | 'roof', c: V3, p: P2[], h: number) => { k.rgb = c; k.worldPoly(m, p.map(([x, z]): V3 => [x, y(x, z) + h, z]), [0, 1, 0]); k.rgb = null; };
  k.resetState();
  // cinders and patched asphalt, laid in strips that never matched
  const nz = lod === 2 ? 3 : 9, nx = lod === 2 ? 2 : 8;
  for (let j = 0; j < nz; j++) { const a = Z1 + ((Z0 - Z1) * j) / nz, b = Z1 + ((Z0 - Z1) * (j + 1)) / nz; for (let i = 0; i < nx; i++) { const at = (z: number, q: number) => X0 + (east(z) - X0) * (q / nx), v = 0.085 + 0.045 * noise(i, j); k.grime = 1; flat('roofkit', [v, v * 0.97, v * 0.92], [[at(a, i), a], [at(a, i + 1), a], [at(b, i + 1), b], [at(b, i), b]], 0.025); } }
  flat('roofkit', [0.1, 0.097, 0.092], [[X0, -619.6], [-274.6, -621.9], [east(Z1), Z1], [X0, Z1]], 0.025);
  if (lod < 2) for (const c of LOT_CARS) flat('roofkit', [0.022, 0.02, 0.019], Array.from({ length: 7 }, (_, i): P2 => { const a = (-i / 7) * Math.PI * 2, r = 0.28 + 0.22 * noise(i, c.x); return [c.x + Math.cos(a) * r, c.z - 1.2 + Math.sin(a) * r * 1.5]; }), 0.034); // oil under every engine
  // iron posts and a slack chain along both streets, open at the gate
  const chain = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.6)), { fr } = t.frameFor(a, b, 0); k.f = fr; const at = (s: number) => y(a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L);
    for (let i = 0; i <= n; i++) { const s = (L * i) / n; k.grime = 0.85; k.col = i % 3 ? [0.33, 0.25, 0.05] : [0.26, 0.2, 0.06]; k.cyl('paint', s, 0, at(s) - 0.3, at(s) + 0.86, 0.045, 0.045, lod === 2 ? 4 : 7); if (i === n || lod === 2) continue; k.col = [0.13, 0.085, 0.06]; const s1 = (L * (i + 1)) / n; for (let q = 0; q < 4; q++) { const p = (u: number): V3 => [s + (s1 - s) * u, at(s) + (at(s1) - at(s)) * u + 0.8 - 0.26 * 4 * u * (1 - u), 0]; k.bar('paint', p(q / 4), p((q + 1) / 4), 0.022); } } };
  chain([X0 + 0.4, Z0 + 0.25], [GATE[0], Z0 + 0.25]); chain([GATE[1], Z0 + 0.25], [-257.6, Z0 + 0.25]); chain([-257.2, Z0 + 0.6], [-246.4, -628.2]);
  // the attendant's booth: boards once cream, windows toward the gate and the street, a tar-paper roof, a stovepipe
  const booth = (a: P2, b: P2, face: number) => { const { fr, L } = t.frameFor(a, b, 0), g = y(-268.4, -653.6); k.f = { ...fr, oy: g }; k.grime = 0.85; k.col = [0.33, 0.29, 0.2]; k.wall('paint', 0, L, -0.3, 2.3, 0); if (lod === 2) return;
    k.col = [0.15, 0.05, 0.035]; k.wall('paint', 0, L, -0.3, 0.9, 0.006); if (face === 1) { k.col = [0.13, 0.045, 0.032]; k.box('paint', 0.3, 1.05, 0, 2.02, 0, 0.03, ['back']); } else { k.col = [0.05, 0.06, 0.068]; k.wall('paint', 0.2, L - 0.2, 1.05, 1.9, 0.012); k.col = [0.4, 0.37, 0.28]; for (const s of [0.2, L / 2, L - 0.2]) k.box('paint', s - 0.03, s + 0.03, 1.0, 1.95, 0, 0.03, ['back']); k.box('paint', 0.14, L - 0.14, 0.98, 1.05, 0, 0.05, ['back']); } };
  const bx0 = -269.5, bx1 = -267.3, bz0 = -654.5, bz1 = -652.6, C: P2[] = [[bx1, bz0], [bx0, bz0], [bx0, bz1], [bx1, bz1]]; C.forEach((c, i) => booth(c, C[(i + 1) % 4], i));
  { const g = y(-268.4, -653.6); k.f = { ox: 0, oy: g, oz: 0, tx: 1, tz: 0, nx: 0, nz: 1 }; k.grime = 0.8; k.col = [0.05, 0.05, 0.048]; k.box('paint', bx0 - 0.25, bx1 + 0.25, 2.3, 2.42, bz0 - 0.25, bz1 + 0.25, []); if (lod < 2) { k.col = [0.1, 0.06, 0.045]; k.cyl('paint', bx1 - 0.4, bz1 - 0.4, 2.4, 3.3, 0.06, 0.06, 7); }
    // the signs' pipes
    k.col = [0.16, 0.16, 0.155]; for (const [x, z, h] of [[-258.9, -655.4, 9.6], [-258.9, -653.6, 9.6], [-279.4, -656, 3.4], [-282.4, -656, 3.4]]) k.cyl('paint', x, z, y(x, z) - g - 0.3, h, 0.07, 0.07, lod === 2 ? 4 : 8); }
  k.resetState();
  const g = y(-258.9, -654.5), both = (a: P2, b: P2, q: Omit<WallSign, 'a' | 'b'>) => { drawSign(k, g, lod, t, { ...q, a, b }); drawSign(k, g, lod, t, { ...q, a: b, b: a }); };
  ['P', 'A', 'R', 'K'].forEach((c, i) => both([-258.9, -655.4], [-258.9, -653.6], { s: 0.9, y: 8.2 - i * 1.45, w: 1.5, h: 1.45, lines: [c], style: 'board', ground: [0.46, 0.33, 0.05], ink: [0.04, 0.04, 0.045], out: 0.09 }));
  both([-282.5, -656], [-279.3, -656], { s: 1.6, y: 1.35, w: 3, h: 1.95, lines: ['PARK', '1 HR .95', 'ALL DAY 2.75', 'LEAVE KEYS IN CAR'], style: 'board', ground: [0.5, 0.48, 0.41], ink: [0.26, 0.04, 0.03], out: 0.06 });
  k.resetState();
}
export const LOT1241: BuildingSpec = {
  id: 'tl_lot1241', name: 'parking lot, 1241 Broadway', address: '1241 Broadway', gameId: 990002 /* no building of the map: tests/heroCut.test.ts holds its ground to be empty */, bbox: [X0, -245.8, Z0, -619], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 9.6, reveal: 0, blades: [], ownSigns: true, ownFar: true,
  faces: [{ a: [-262, -640], b: [-276, -640], kind: 'street' }] /* open ground: it cuts nothing, it makes the map tile name the lot */, seat: [[X0, Z0], [-257, Z0], [-246, Z1]], build: (k, oy, lod, t, part) => { if (part !== 'flood') lot(k, oy, part ? 2 : lod, t); }, proxy: () => { /* a booth and a chain */ },
};
/** boards that hung on the houses that are gone, and Drizzleman's painted wall: now 68 m of bare brick behind the lot */
export const LOT_SIGNS: WallSign[] = [
  { a: [-245.84, -626.69], b: [-274.33, -621.19], s: 15, y: 15, w: 17, h: 11, lines: ['DRIZZLEMAN', 'UMBRELLAS · CANES', 'PRAY FOR US'], style: 'ghost', ground: [0.3, 0.29, 0.25], ink: [0.05, 0.05, 0.07] },
  { a: [-234.03, -597.29], b: [-241.35, -615.68], s: 9.5, y: 7.6, w: 13, h: 0.95, lines: ['NEVERFADE SILK FLOWERS'], style: 'board', ground: [0.5, 0.47, 0.38], ink: [0.04, 0.12, 0.06] }, // 1227, Broadway at W 30th
];
