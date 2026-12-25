/**
 * 1411 Broadway, Irwin S. Chanin, 1969, on the lot of the old opera house. After a photograph in Progressive Architecture, December 1970, street
 * photographs and the city's plan of its plaza (docs/refs/exteriors.md): a tower and two 13-floor wings, all in concrete fins that run unbroken to
 * the roof line, a corner pier a metre wide at every corner, black metal between the windows, two black floors of machines on top, and a black
 * two-storey base set behind the fins. Under the tower the Broadway side is an open arcade on black columns.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
export const GAME_ID = 4220;
/** the base's height, one bay of fins, a fin's width and depth, a corner pier's width, m */
const BASE = 8.6, BAY = 1.55, FIN = 0.36, DEEP = 0.5, PIER = 0.95, STO = 3.62;
const ring: P2[] = [[-529.5, -1375.57], [-578.77, -1375.89], [-578.86, -1362.4], [-583.7, -1362.4], [-583.68, -1329.19], [-579.13, -1329.19], [-579.23, -1316.03], [-529.96, -1315.68], [-529.86, -1329.24], [-525.15, -1329.25], [-525.14, -1362.37], [-529.59, -1362.38]];
const tower: P2[] = [[-525.14, -1362.37], [-583.7, -1362.4], [-583.68, -1329.19], [-525.15, -1329.25]];
const within = (r: P2[], x: number, z: number): boolean => { let h = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) h = !h; return h; };
const noise = (a: number, b: number, c: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };

/** fins, glass and black metal over `faces`, from y0 to y1 over the part's foot; `high`: how far that foot stands over the street */
function fins(k: Kit, faces: FaceSpec[], oy: number, y0: number, y1: number, high: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const crown = high + y1 > 100 ? 2 * STO : 0.9; // (the wings end in a plain black parapet)
  faces.forEach((f) => {
    const { fr, L } = t.frameFor(f.a, f.b, oy), r = high > 20 ? tower : ring; k.f = fr; k.resetState();
    const out = (s: number): boolean => { const p = k.w(s, 0, -0.4); return !within(r, p[0], p[2]); }, c0 = out(-0.5), c1 = out(L + 0.5); // an outer corner, or the notch between wing and tower
    const a = c0 ? PIER : 0, b = L - (c1 ? PIER : 0), n = Math.max(1, Math.round((b - a) / BAY)), w = (b - a) / n;
    k.grime = 0.75; k.wall('paint', 0, L, y0, y1, 0);
    // windows: a sheet of gray glass in every bay
    for (let fl = 0; ; fl++) {
      const y = y0 + fl * STO, g0 = y + 1.0, g1 = y + STO - 0.62; if (g1 > y1 - crown) break; const id = Math.round((high + y) / STO), firm = noise(id, 3, 1), late = noise(id, 5, 2) < 0.16;
      for (let i = 0; i < n; i++) {
        const s0 = a + i * w + (i ? FIN / 2 : 0), s1 = a + (i + 1) * w - (i < n - 1 ? FIN / 2 : 0), q = noise(i + Math.round(f.a[0]), id, Math.round(f.a[1])), half = (s1 - s0) / 2, H = g1 - g0, down = Math.min(1, 0.22 + firm * 0.6 + (q < 0.12 ? 0.35 : q > 0.9 ? -0.2 : (q - 0.5) * 0.05)), white = [0.212, 0.535, 0.858][Math.floor(q * 2.999)] + fl % 5 * 0.011; // one fixed sheet a bay, no sash; venetian blinds, white in every room, a floor's at about one height (seeds whose blind the glass shader draws white)
        k.rgb = t.glassRGB(late ? q < 0.9 : q > 0.93, white, half, H * (1 - Math.max(0.02, down)), 0); k.uvMap = (s, v) => [s - s0 - half, v - g0]; k.wall('glass', s0, s1, g0, g1, 0.015);
      }
      k.rgb = null; k.uvMap = null;
    }
    // the fins, pale concrete, streaked darker toward the street; the corner piers meet round the corner
    const M = 'limestone_smooth' as const, skip = ['back'];
    for (let i = c0 ? 1 : 0; i < n + (c1 ? 0 : 1); i++) { const s = a + i * w, p = Math.max(0, s - FIN / 2), q = Math.min(L, s + FIN / 2); k.box(M, p, q, y0, y1, 0, DEEP, skip, 0.95, 0.8); }
    if (c0) k.box(M, -DEEP, PIER, y0, y1, 0, DEEP, [...skip, 'left'], 0.95, 0.8); if (c1) k.box(M, L - PIER, L + DEEP, y0, y1, 0, DEEP, [...skip, 'right'], 0.95, 0.8);
    if (lod === 0 && high < 20) { k.col = [0.3, 0.29, 0.27]; for (let y = y0 + 3 * STO; y < y1 - 2; y += 3 * STO) for (let i = c0 ? 1 : 0; i < n + (c1 ? 0 : 1); i++) { const s = a + i * w; k.wall('paint', Math.max(0, s - FIN / 2), Math.min(L, s + FIN / 2), y, y + 0.025, DEEP + 0.004); } k.col = null; } // cast in lengths of three floors
  });
  k.resetState();
}

/** the Broadway side under the tower: black columns, the lobby's glass 4.5 m back, a lit ceiling over it */
const BACK = 4.5, CEIL = 7.7;
function arcade(k: Kit, f: FaceSpec, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.resetState();
  const lie = (s: number, d: number): number => { const p = k.w(s, 0, d), g = t.groundAt(p[0], p[2]); return g === null ? 0.02 : g + 0.165 - oy; };
  // paving carried in from the plaza
  const N = lod === 2 ? 2 : 8; k.grime = 0.7; for (let i = 0; i < N; i++) { const a = (L * i) / N, b = (L * (i + 1)) / N, ya = lie(a, 0), yb = lie(b, 0); k.poly('stone', [[a, ya, 0.05], [b, yb, 0.05], [b, yb, -BACK], [a, ya, -BACK]], [0, 1, 0], [0.85, 0.85, 0.55, 0.55]); }
  // ceiling, and its two rows of tubes behind white glass
  k.grime = 0.6; k.col = [0.42, 0.42, 0.4]; k.poly('roofkit', [[0, CEIL, 0], [0, CEIL, -BACK], [L, CEIL, -BACK], [L, CEIL, 0]], [0, -1, 0], [0.75, 0.5, 0.5, 0.75]);
  k.col = [0.95, 0.97, 0.9]; for (const d of [-1.3, -3.1]) k.poly('roofkit', [[0.6, CEIL - 0.02, d], [0.6, CEIL - 0.02, d - 0.35], [L - 0.6, CEIL - 0.02, d - 0.35], [L - 0.6, CEIL - 0.02, d]], [0, -1, 0], 1); k.col = null;
  k.grime = 0.8; k.wall('paint', 0, L, CEIL, BASE + 0.02, 0); // the edge over the columns
  for (const [s, x] of [[0.002, 1], [L - 0.002, -1]] as const) { const P: V3[] = [[s, -0.9, 0], [s, -0.9, -BACK], [s, CEIL, -BACK], [s, CEIL, 0]]; k.poly('paint', x > 0 ? P : [...P].reverse(), [x, 0, 0], 0.7); }
  // the lobby behind tall clear glass between black mullions: pale stone, a dark elevator wall, a row of tubes; two pairs of doors
  const n = 12, w = L / n, D = -BACK, R = D - 5.2, top = 6.6; k.grime = 0.8; k.wall('paint', 0, L, top, CEIL, D);
  k.grime = 0.75; k.wall('limestone_smooth', 0, L, -0.9, top + 0.3, R, [0.5, 0.5, 0.62, 0.62]); k.col = [0.3, 0.29, 0.27]; k.poly('roofkit', [[0, lie(0, 0), D], [L, lie(L, 0), D], [L, lie(L, 0), R], [0, lie(0, 0), R]], [0, 1, 0], 0.8);
  k.col = [0.5, 0.49, 0.46]; k.poly('roofkit', [[0, top, D], [0, top, R], [L, top, R], [L, top, D]], [0, -1, 0], 0.7); k.col = [1, 1, 0.94]; for (const d of [D - 1.4, D - 3.6]) k.poly('roofkit', [[1, top - 0.02, d], [1, top - 0.02, d - 0.3], [L - 1, top - 0.02, d - 0.3], [L - 1, top - 0.02, d]], [0, -1, 0], 1);
  for (const [s, x] of [[0.01, 1], [L - 0.01, -1]] as const) { const P: V3[] = [[s, -0.9, D], [s, -0.9, R], [s, top, R], [s, top, D]]; k.col = null; k.poly('limestone_smooth', x > 0 ? P : [...P].reverse(), [x, 0, 0], 0.55); }
  if (lod < 2) for (let i = 0; i < 6; i++) { const s = L / 2 - 8.5 + i * 3.4, y = lie(s, 0); k.col = [0.06, 0.06, 0.058]; k.box('roofkit', s - 0.85, s + 0.85, y, y + 2.75, R, R + 0.06, ['back', 'bottom']); k.col = [0.4, 0.37, 0.31]; for (const e of [-0.55, 0.01]) k.wall('roofkit', s + e, s + e + 0.54, y + 0.02, y + 2.3, R + 0.07); }
  k.col = null; k.grime = 0.8;
  for (let i = 0; i < n; i++) {
    const a = i * w + 0.06, b = (i + 1) * w - 0.06, y = Math.max(lie(a, 0), lie(b, 0)), door = i === 4 || i === 7;
    k.box('paint', a - 0.06, b + 0.06, -0.9, y + 0.12, D - 0.02, D + 0.06, ['back', 'bottom', 'left', 'right']); k.rgb = t.shopRGB(true, 0.31, (b - a) / 2, 13, top - y - 0.12); k.uvMap = (s, v) => [s - (a + b) / 2, v - y - 0.12]; k.wall('clearglass', a, b, y + 0.12, top, D + 0.02); k.rgb = null; k.uvMap = null; // (past 32 m the glass draws the room itself: an office lobby)
    if (lod < 2) { k.box('paint', a - 0.12, a, y, top + 0.2, D, D + 0.14); k.box('paint', a, b, y + 2.45, y + 2.6, D + 0.02, D + 0.1); }
    if (door && lod < 2) for (const x of [a, (a + b) / 2, b]) { k.col = [0.45, 0.44, 0.42]; k.box('paint', x - 0.04, x + 0.04, y, y + 2.45, D + 0.02, D + 0.1); k.box('paint', x - 0.03, x + 0.03, y + 0.95, y + 1.25, D + 0.1, D + 0.15); k.col = null; }
  }
  for (let i = 0; i <= 6; i++) { const s = Math.min(L - 0.4, Math.max(0.4, (L * i) / 6)); k.grime = 0.85; k.box('paint', s - 0.4, s + 0.4, -0.9, CEIL, -0.85, -0.02, ['top', 'bottom'], 0.9, 0.7); }
  k.resetState();
}

/** the planting beds in the Broadway plaza, as the map has them (world x, z): concrete seat walls round them, and the steps the photographs show
 *  along the largest. The trees and shrubs in them are vegetation's */
export const SEAT = 0.42, BEDS = [[[-510.82,-1316.54],[-515.29,-1316.47],[-515.32,-1318.56],[-510.85,-1318.62]],[[-523.99,-1316.64],[-526.15,-1316.64],[-526.14,-1320.46],[-523.99,-1320.46]],[[-519.62,-1316.66],[-521.74,-1316.65],[-521.74,-1318.82],[-519.64,-1318.83]],[[-507.78,-1324.78],[-507.02,-1322.03],[-509.48,-1321.35],[-510.24,-1324.08],[-510.98,-1326.73],[-508.52,-1327.42]],[[-524.09,-1327.93],[-524.13,-1323.46],[-526.22,-1323.48],[-526.17,-1327.96]],[[-516.57,-1326.71],[-516.12,-1326.49],[-515.76,-1326.15],[-515.52,-1325.71],[-515.43,-1325.22],[-515.51,-1324.72],[-515.76,-1324.25],[-516.15,-1323.89],[-516.64,-1323.67],[-517.17,-1323.64],[-517.69,-1323.79],[-518.12,-1324.1],[-518.42,-1324.54],[-518.56,-1325.05],[-518.53,-1325.58],[-518.33,-1326.04],[-518,-1326.42],[-517.56,-1326.66],[-517.07,-1326.77]],[[-509.69,-1331.21],[-512.16,-1330.52],[-512.9,-1333.15],[-510.43,-1333.84]],[[-520.5,-1335.78],[-520.54,-1332.93],[-523.08,-1332.96],[-523.05,-1335.81]],[[-513.28,-1335.24],[-515.75,-1334.54],[-516.49,-1337.17],[-514.01,-1337.86]],[[-516.95,-1358],[-519.14,-1357.35],[-521.71,-1356.59],[-522.38,-1358.78],[-519.8,-1359.56],[-517.61,-1360.21]],[[-519.03,-1364.47],[-523.23,-1363.17],[-523.72,-1364.72],[-519.52,-1366.04]],[[-520.79,-1369.05],[-523.62,-1368.22],[-524.53,-1371.29],[-521.69,-1372.12]]] as P2[][];
function plaza(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  k.resetState(); const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const face = (m: 'stone' | 'roofkit', p: V3[], n: V3) => { const [u, v] = [sub(p[1], p[0]), sub(p[2], p[0])], c = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; k.worldPoly(m, c > 0 ? p : [...p].reverse(), n); };
  const side = (p: P2, q: P2, n: V3, low: number, y0: number, y1: number) => { const turn = -(q[1] - p[1]) * n[0] + (q[0] - p[0]) * n[2] < 0, { fr, L } = t.frameFor(turn ? q : p, turn ? p : q, low); k.f = fr; k.wall('stone', 0, L, y0, y1); };
  BEDS.forEach((bed, id) => {
    const cx = bed.reduce((n, p) => n + p[0], 0) / bed.length, cz = bed.reduce((n, p) => n + p[1], 0) / bed.length, at = (p: P2, d: number): P2 => { const l = Math.hypot(p[0] - cx, p[1] - cz) || 1, f = d / l; return [p[0] + (cx - p[0]) * f, p[1] + (cz - p[1]) * f]; }; // d m in toward the middle
    const g = t.groundAt(cx, cz), low = g === null ? oy : g + 0.15, V = (p: P2, y: number): V3 => [p[0], y, p[1]];
    const curb = (d0: number, d1: number, h: number, inner: boolean) => bed.forEach((p, i) => {
      const q = bed[(i + 1) % bed.length], [a, b, c, d] = [at(p, d0), at(q, d0), at(q, d1), at(p, d1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let n: V3 = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]; if (n[0] * ((p[0] + q[0]) / 2 - cx) + n[2] * ((p[1] + q[1]) / 2 - cz) < 0) n = [-n[0], 0, -n[2]];
      k.grime = 0.75; side(a, b, n, low, -0.4, h); k.grime = 0.95; face('stone', [V(a, low + h), V(b, low + h), V(c, low + h), V(d, low + h)], [0, 1, 0]); k.grime = 0.6; if (inner && lod < 2) side(d, c, [-n[0], 0, -n[2]], low, 0, h);
    });
    if (id === 3 || id === 9) curb(-0.42, 0, SEAT / 2, false); curb(0, 0.42, SEAT, true);
    k.rgb = [0.055, 0.04, 0.028]; bed.forEach((p, i) => face('roofkit', [V([cx, cz], low + SEAT - 0.07), V(at(p, 0.4), low + SEAT - 0.09), V(at(bed[(i + 1) % bed.length], 0.4), low + SEAT - 0.09)], [0, 1, 0])); k.rgb = null;
  });
  k.resetState();
}

const bare = { floors: [{ kind: 'single' as const, h: 0.1 }], cornice: { h: 0, proj: 0 }, blades: [], lots: [], piers: undefined, cut: undefined, collapse: 'faces' as const, reveal: 0 };
/** turns the plain setback parts of the building (sides already split) into the real one; new parts to add, by the part they stand with */
export function rebuild(parts: BuildingSpec[]): [string, BuildingSpec][] {
  const more: [string, BuildingSpec][] = [];
  for (const p of parts) {
    if (!p.faces.length || p.floors.length < 3) continue;
    const seat = p.seat ?? p.faces.flatMap((f): P2[] => [f.a, f.b]), top = p.roofH, faces = p.faces, tint = { ...p.tint, paint: [0.05, 0.05, 0.048] as V3, shopfront: [0.62, 0.4, 0.44] as V3, limestone_smooth: [0.98, 0.96, 0.92] as V3 }, high = p.lift ?? 0;
    const upper = (y0: number, foot: number): Partial<BuildingSpec> => ({ ...bare, tint, seat, faces: faces.map((f) => ({ kind: f.kind, a: f.a, b: f.b, minLod: f.minLod, bay: BAY, margin: 0.5 })), roofH: top - y0, build: (k, oy, lod, t) => fins(k, faces, oy, 0, top - y0, foot, lod, t), proxy: (k, oy, t) => { for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, 0, top - y0, DEEP * 0.6); } } });
    if (high) { Object.assign(p, upper(0, high)); continue; }
    more.push([p.id, { ...p, ...upper(BASE, BASE), id: `${p.id}_fins`, lift: BASE } as BuildingSpec]);
    const open = faces.find((f) => f.a[0] > -526 && f.b[0] > -526);
    if (open) { Object.assign(p, { ...bare, tint, seat, roofH: BASE, build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => arcade(k, open, oy, lod, t) }); more.push([p.id, { ...p, ...bare, id: 'bw1411_plaza', tint, seat, bbox: [-527, -506, -1373, -1316], faces: [], roofH: 1, build: plaza, proxy: () => { /* knee-high */ } }]); continue; }
    // shops on the ground, show windows of the garment houses over them
    Object.assign(p, { tint, seat, piers: undefined, blades: [], roofH: BASE, cornice: { h: 0, proj: 0 }, lit: [0.2, 0.6], floors: [{ ...p.floors[0], h: BASE - 3, mat: 'paint', trim: 'paint', courseAbove: undefined }, { kind: 'single', h: 3, mat: 'paint', trim: 'paint', surround: false, sill: 0.35, head: 2.6, w: 3.5 }], faces: faces.map((f) => ({ ...f, bay: 4.3, margin: 0.4 })) });
  }
  return more;
}
