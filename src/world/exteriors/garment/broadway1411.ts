/**
 * 1411 Broadway, Irwin S. Chanin, 1969, on the lot of the old opera house. After a photograph in Progressive Architecture, December 1970, street
 * photographs and the city's plan of its plaza (docs/refs/exteriors.md): a tower and two 13-floor wings, all in concrete fins that run unbroken to
 * the roof line, a corner pier a metre wide at every corner, black metal between the windows, two black floors of machines on top, and a black
 * two-storey base set behind the fins. Under the tower the Broadway side is an open arcade on black columns.
 * The shops are narrative's; which stood there in 1974 is not known.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
export const GAME_ID = 4220;
/** the base's height, one bay of fins, a fin's width and depth, a corner pier's width, m */
const BASE = 8.6, BAY = 1.55, FIN = 0.36, DEEP = 0.5, PIER = 0.95, STO = 3.62, /** the show windows' floor over the shops */ SHOW = 3;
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
    if (high === BASE && !(f.a[0] > -526 && f.b[0] > -526)) { // the garment houses' show windows over the shops: fixed panes, gauze drawn behind most
      const m = Math.max(1, Math.round(L / 4.3)), v = L / m; k.wall('paint', 0, L, -SHOW, 0.02, 0); for (let i = 0; i < m; i++) { const s0 = i * v + 0.35, s1 = (i + 1) * v - 0.35, q = noise(i, 9, Math.round(f.a[1] + f.a[0])), half = (s1 - s0) / 2, H = 2.2; if (half < 0.4) continue;
        k.rgb = t.glassRGB(q > 0.5, [0.225, 0.55, 0.875][Math.floor(q * 2.999)], half, q < 0.12 ? 0.02 : 99, 0); k.uvMap = (s, w2) => [s - s0 - half, w2 + SHOW - 0.4]; k.wall('glass', s0, s1, 0.4 - SHOW, 0.4 - SHOW + H, 0.015); k.rgb = null; k.uvMap = null;
        if (lod < 2) { k.box('paint', s0 - 0.06, s1 + 0.06, 0.33 - SHOW, 0.4 - SHOW, 0, 0.07); if (half > 1) k.box('paint', s0 + half - 0.03, s0 + half + 0.03, 0.4 - SHOW, 0.4 - SHOW + H, 0.01, 0.05); } } }
    // windows: a sheet of gray glass in every bay
    for (let fl = 0; ; fl++) {
      const y = y0 + fl * STO, g0 = y + 1.0, g1 = y + STO - 0.62; if (g1 > y1 - crown) break; const id = Math.round((high + y) / STO), firm = noise(id, 3, 1), late = noise(id, 5, 2) < 0.16;
      for (let i = 0; i < n; i++) {
        const s0 = a + i * w + (i ? FIN / 2 : 0), s1 = a + (i + 1) * w - (i < n - 1 ? FIN / 2 : 0), q = noise(i + Math.round(f.a[0]), id, Math.round(f.a[1])), half = (s1 - s0) / 2, H = g1 - g0, down = firm > 0.74 ? (q > 0.9 ? 0.05 : 0.45 + firm * 0.4) : q < 0.06 ? 0.55 : 0.03 /* 1970: one floor in four with its blinds down from end to end, dark glass on the others */, white = [0.212, 0.535, 0.858][Math.floor(q * 2.999)] + fl % 5 * 0.011; // one fixed sheet a bay, no sash; venetian blinds, white in every room, a floor's at about one height (seeds whose blind the glass shader draws white)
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

/** two flagpoles toward the north end of the Broadway plaza, as in the photograph of 1970 (world x, z; to a few metres). Its pale paving in large fields is
 *  the streets chat's, the row of small trees along the outer edge vegetation's. There were no raised beds: today's planters came in 1998 */
export const POLES: P2[] = [[-518.6, -1356.5], [-518.9, -1364]];
function plaza(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  k.resetState(); for (const [x, z] of POLES) { const g = t.groundAt(x, z), low = g === null ? oy : g + 0.15; k.f = t.frameFor([x, z], [x + 1, z], low).fr; k.col = [0.5, 0.5, 0.48]; k.grime = 1; k.cyl('paint', 0, 0, -0.1, 0.35, 0.2, 0.16, lod === 2 ? 5 : 10); k.cyl('paint', 0, 0, 0.35, 13, 0.085, 0.045, lod === 2 ? 4 : 8); k.col = [0.5, 0.36, 0.1]; k.cyl('paint', 0, 0, 13, 13.18, 0.09, 0.09, lod === 2 ? 4 : 8); k.col = null; }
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
    if (open) { Object.assign(p, { ...bare, tint, seat, roofH: BASE, build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => arcade(k, open, oy, lod, t) }); more.push([p.id, { ...p, ...bare, id: 'bw1411_plaza', tint, seat, bbox: [-520, -517, -1365, -1355], faces: [], roofH: 13, build: plaza, proxy: () => { /* two poles */ } }]); continue; }
    // shops on the ground, show windows of the garment houses over them
    Object.assign(p, { tint, seat, piers: undefined, blades: [], roofH: BASE - SHOW, cornice: { h: 0, proj: 0 }, floors: [{ ...p.floors[0], h: BASE - SHOW, mat: 'paint', trim: 'paint', courseAbove: undefined }], ownSigns: true, plainShops: true, faces: faces.map((f) => ({ ...f, bay: 4.3, margin: 0.4, quiet: [0, Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1])] as [number, number] })) }); // (one owner's plain base: no striped awnings, neon or gates of the kit's)
  }
  return more;
}
