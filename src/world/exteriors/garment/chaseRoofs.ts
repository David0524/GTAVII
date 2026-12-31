/**
 * What lies and stands on the roofs of mission M8's chase: the Arden's rear wing, the low roof across the shaft and the three low corner houses over W 39th that one looks down on.
 * After building research 2's ROOFS_WEST.md (roofs of these blocks in 1930 and the 1980s): low walls, chimneys at the side walls with a thin antenna tied to one, vents, sloped skylights,
 * tar with slag and seams. No pigeon loft and no clotheslines on the roof (none was found here). Where each thing stands is mine. The player's way stays free by a meter and more.
 */
import type { BuildingSpec } from '../facade';
import { frame, type Kit, type MatKey } from '../kit';
import { chimney, roofbulkhead, roofvent } from '../props';

type V3 = [number, number, number];
const TAR: V3 = [0.055, 0.052, 0.05], rnd = (n: number) => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
/** kind; its middle in map coordinates; for a skylight its size along x and z */
export type RoofPiece = ['skylight' | 'chimney' | 'vent' | 'antenna' | 'house', number, number, number?, number?];
/** heights over each house's own street; `fields`: x0, x1, z0, z1 of the gravel, which stops short of every edge */
export interface ChaseRoof { y: number; fields: [number, number, number, number][]; things: RoofPiece[] }
export const WING_ROOF: ChaseRoof = { y: 19, fields: [[-932.3, -927.4, -1297.2, -1283.3], [-932.3, -910.6, -1283.3, -1268], [-932.3, -924.3, -1268, -1264.9]],
  things: [['skylight', -918.4, -1275.4, 3.4, 1.9], ['chimney', -911.3, -1269], ['antenna', -911.3, -1270], ['vent', -914.2, -1281.3], ['vent', -921.8, -1270.2], ['vent', -924.9, -1280.4], ['antenna', -924.6, -1265.2], ['vent', -925.6, -1266.4]] };
export const LOW_ROOF_LIFE: ChaseRoof = { y: 18, fields: [[-942.1, -935.7, -1297.2, -1264.9]],
  things: [['skylight', -940.4, -1292.2, 1.9, 2.8], ['vent', -941.9, -1288.2], ['vent', -941.8, -1278.4], ['chimney', -936.2, -1266], ['antenna', -936.9, -1265.6], ['vent', -938.4, -1267.4]] };
/** 601, 611 and 613 Eighth, by their map numbers */
export const CORNER_ROOFS: Record<number, ChaseRoof> = {
  1344: { y: 8.03, fields: [[-927.7, -897.3, -1345.6, -1316.9]], things: [['skylight', -905.5, -1326, 3.6, 2], ['skylight', -919.4, -1333, 2, 3.6], ['house', -912.5, -1339.5], ['chimney', -927, -1325], ['antenna', -926.4, -1326.2], ['chimney', -898.4, -1341], ['vent', -901.5, -1333.4], ['vent', -910.4, -1321.4], ['vent', -923.2, -1322.2], ['vent', -906.8, -1342.8]] },
  2631: { y: 6.73, fields: [[-926.6, -897.4, -1358.3, -1346.5]], things: [['skylight', -911, -1352.4, 3.4, 2], ['chimney', -926, -1350], ['vent', -903.6, -1349.4], ['vent', -918.8, -1355.4]] },
  2653: { y: 8.73, fields: [[-926.6, -897.5, -1376.1, -1359.1]], things: [['house', -914, -1368], ['skylight', -905, -1366, 2, 3.2], ['chimney', -926.2, -1372], ['antenna', -925.6, -1371], ['vent', -921, -1363], ['vent', -900.6, -1373]] },
};
/** slag over tar: pale enough to see a person against at night, uneven, with the dark laps of the sheets and fresh patches */
function field(k: Kit, [x0, x1, z0, z1]: [number, number, number, number], lod: 0 | 1 | 2) {
  const step = lod === 2 ? 5 : 1.5, n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((z1 - z0) / step)), X = (i: number) => x0 + ((x1 - x0) * i) / n, Z = (j: number) => z0 + ((z1 - z0) * j) / m;
  const g = (i: number, j: number) => { const x = X(i), z = Z(j), rim = i === 0 || j === 0 || i === n || j === m ? 0.72 : 1; return rim * (0.78 + 0.2 * Math.sin(x * 0.9 + z * 0.37) * Math.sin(z * 0.63 - x * 0.21) + 0.22 * rnd(Math.round(x * 7) + Math.round(z * 13) * 31)); };
  k.col = [2.9, 2.7, 2.35]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.poly('roof', [[X(i), 0, Z(j + 1)], [X(i + 1), 0, Z(j + 1)], [X(i + 1), 0, Z(j)], [X(i), 0, Z(j)]], [0, 1, 0], [g(i, j + 1), g(i + 1, j + 1), g(i + 1, j), g(i, j)]);
  if (lod === 2) return; k.grime = 1;
  for (let z = z0 + 0.95, q = 0; z < z1 - 0.3; z += 1.9, q++) for (let i = 0; i < n; i++) { const a = z + Math.sin(i * 1.7 + q) * 0.05, b = z + Math.sin((i + 1) * 1.7 + q) * 0.05, w = 0.012 + rnd(q + i * 3) * 0.022, c = 0.055 + rnd(q * 17 + i) ** 2 * 0.07; k.col = [c, c * 0.95, c * 0.9]; // (thin where the slag has washed over the lap)
      k.poly('roofkit', [[X(i), 0.012, a + w], [X(i + 1), 0.012, b + w], [X(i + 1), 0.012, b - w], [X(i), 0.012, a - w]], [0, 1, 0]); }
  k.col = TAR; const patches = Math.round(((x1 - x0) * (z1 - z0)) / 45); for (let i = 0; i < patches; i++) { const w = 0.5 + rnd(i + x0) * 0.9, d = 0.4 + rnd(i * 3 + z0) * 0.8, x = x0 + w + rnd(i * 5 + z0) * (x1 - x0 - 2 * w), z = z0 + d + rnd(i * 7 + x0) * (z1 - z0 - 2 * d); k.poly('roofkit', Array.from({ length: 9 }, (_, v): V3 => { const a = (-v / 9) * 6.2832, r = 0.8 + rnd(i * 11 + v) * 0.3; return [x + Math.cos(a) * w * r, 0.016, z + Math.sin(a) * d * r]; }), [0, 1, 0]); }
}
function skylight(k: Kit, w: number, l: number, lod: 0 | 1 | 2) { // along z a ridge of iron and glass on a tarred curb, the stairs' bulb under it
  const M: MatKey = lod === 2 ? 'paint' : 'roofkit', H = 0.38, R = H + w * 0.24, a = w / 2, b = l / 2; k.grime = 0.9; k.col = TAR; k.box(M, -a - 0.08, a + 0.08, 0, H, -b - 0.08, b + 0.08, ['bottom']);
  k.col = [0.34, 0.31, 0.2]; k.grime = 1; k.poly('globe', [[a, H, b], [a, H, -b], [0, R, -b], [0, R, b]], [0.43, 0.9, 0]); k.poly('globe', [[-a, H, -b], [-a, H, b], [0, R, b], [0, R, -b]], [-0.43, 0.9, 0]);
  k.col = [0.2, 0.21, 0.19]; k.poly(M, [[-a, H, b], [a, H, b], [0, R, b]], [0, 0, 1]); k.poly(M, [[a, H, -b], [-a, H, -b], [0, R, -b]], [0, 0, -1]); if (lod === 2) return;
  k.col = [0.1, 0.105, 0.095]; const n = Math.max(2, Math.round(l / 0.5)); for (let i = 0; i <= n; i++) { const z = -b + (l * i) / n; for (const s of [-a, a]) k.bar(M, [s, H + 0.01, z], [0, R + 0.01, z], 0.045); } k.bar(M, [0, R + 0.02, -b - 0.05], [0, R + 0.02, b + 0.05], 0.08);
}
function antenna(k: Kit, seed: number) { const y = 2.7 + rnd(seed) * 0.9, t = rnd(seed + 5) * 3, c = Math.cos(t), s = Math.sin(t); k.col = [0.32, 0.33, 0.33]; k.grime = 1; k.bar('roofkit', [0, 0, 0], [0, y, 0], 0.035); k.bar('roofkit', [-c * 0.75, y - 0.12, -s * 0.75], [c * 0.75, y - 0.12, s * 0.75], 0.025); for (let i = 0; i < 6; i++) { const u = -0.7 + i * 0.28, l = 0.72 - i * 0.07; k.bar('roofkit', [c * u + s * l, y - 0.12, s * u - c * l], [c * u - s * l, y - 0.12, s * u + c * l], 0.014); } k.bar('roofkit', [0, y * 0.62, 0], [0.9 * c, 0.02, 0.9 * s], 0.01); k.bar('roofkit', [0, y * 0.62, 0], [-0.7 * s, 0.02, 0.8 * c], 0.01); }
/** `of`: a part of the house that has the seat */
export function chaseRoof(id: string, of: BuildingSpec, R: ChaseRoof): BuildingSpec {
  const xs = R.fields.flatMap((f) => [f[0], f[1]]), zs = R.fields.flatMap((f) => [f[2], f[3]]);
  return { id, name: 'gravel, skylights and vents', address: '', gameId: of.gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: R.y, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((f) => [f.a, f.b]), proxy: () => { /* low things, no shadow of their own */ },
    build: (k, oy, lod) => {
      k.resetState(); k.f = frame(0, oy + R.y + 0.03, 0, 1, 0, 0, 1); for (const f of R.fields) field(k, f, lod);
      R.things.forEach(([t, x, z, w = 2, l = 3], i) => { k.f = frame(x, oy + R.y, z, 1, 0, 0, 1); if (t === 'skylight') skylight(k, w, l, lod); else if (t === 'house') { if (lod < 2) roofbulkhead(k, lod, 1); } else if (lod === 2) return; else if (t === 'chimney') chimney(k, lod, i + 1); else if (t === 'vent') roofvent(k, lod, i); else antenna(k, i + x); });
      k.resetState();
    } };
}
