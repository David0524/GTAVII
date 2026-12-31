/** The low buildings between and beside the Penn South towers, by the city's 1980s photographs (blocks 747 and 748; confidence C): No. 315 W 23rd, the bank pavilion at
 *  Ninth and W 24th, and the cinema on W 23rd. */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { BATCH3, begin, fit, paint, plain, rnd, soot, sub, win, type Lod, type P2, type V3, type Win } from './parts';
import { house, onBrick, up } from './w23south';

/** 315 W 23rd, 1926: a long block of buff brick with thirteen even rows of windows, a floor of dark arches over the shops, fire escapes in stacks */
const BUFF: V3 = onBrick([0.4, 0.31, 0.19]);
const FRONT: FaceSpec = { a: [-975.75, -46.25], b: [-927.45, -46.5], kind: 'street', bay: 3.02, margin: 0, shopBay: 4.35, hipA: true, hipB: true, fireEscape: { bays: [2, 7, 13], fromFloor: 2 } };
const NO315 = house({ id: 1177, name: '315 West 23rd Street', h: 50.5, cornice: { h: 1.9, proj: 0.45, frieze: 'brick_paint', corbel: 'brick_paint', cap: 'limestone_smooth' }, crown: 'parapet', heads: 'brick',
  tint: { brick_paint: BUFF, limestone_smooth: [0.72, 0.68, 0.6], stone: [1.2, 1.2, 1.15], shopfront: [0.7, 0.65, 0.6] },
  faces: [FRONT, { a: [-927.45, -46.5], b: [-927.51, -53.38], kind: 'street', bay: 3.1, margin: 0.34, shopBay: 3.2, hipA: true }, { a: [-975.91, -65.25], b: [-975.75, -46.25], kind: 'street', bay: 3.05, margin: 0.35, shopBay: 4.4, hipB: true }],
  floors: [{ kind: 'shop', h: 4.6, mat: 'limestone_smooth', courseAbove: 0.35 }, { kind: 'arched', h: 4.2, mat: 'limestone_smooth', w: 1.9, sill: 0.4, head: 3.5, courseAbove: 0.3 }, ...up(10, { kind: 'single', h: 3.58, mat: 'brick_paint', w: 1.35, sill: 0.8, head: 2.75, surround: false }), { kind: 'arched', h: 4.0, mat: 'brick_paint', w: 1.35, sill: 0.8, head: 2.9 }] });

/** a wall-by-wall builder on the map's own outline: edges run so that the outward side is (-tz, tx) */
export type Wall = (k: Kit, l: Lod, t: FacadeTools, L: number, i: number) => void;
export const outlined = (id: number, name: string, h: number, ring: P2[], tint: BuildingSpec['tint'], draw: Wall, after?: (k: Kit, oy: number, l: Lod, t: FacadeTools) => void): BuildingSpec => {
  const E = ring.map((a, i): [P2, P2] => [a, ring[(i + 1) % ring.length]]), xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]);
  return { id: `ch${id}`, name, address: name, gameId: id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: h - 0.1 }], cornice: { h: 0, proj: 0 }, roofH: h, reveal: 0.2, blades: [], ownSigns: true, tint,
    faces: E.map(([a, b]) => ({ a, b, kind: 'street' })),
    build: (k, oy, l, t) => { begin(k, l, t, id); E.forEach(([a, b], i) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.resetState(); draw(k, l, t, L, i); }); k.resetState(); after?.(k, oy, l, t); k.resetState(); },
    proxy: (k, oy, t) => { for (const [a, b] of E) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0, L, -0.6, h, -0.3); } } };
};
/** panes of dark glass between a and b, set back, with a frame bar at every joint */
const panes = (k: Kit, l: Lod, t: FacadeTools, a: number, b: number, y0: number, y1: number, d: number, each: number, bar: V3, rows: number[] = []) => {
  const n = Math.max(1, Math.round((b - a) / each)), w = (b - a) / n, D = l === 2 ? 0.01 : d;
  for (let i = 0; i < n; i++) { const s0 = a + i * w, c = s0 + w / 2; k.col = null; k.grime = 1; k.rgb = t.shopRGB(false, (0.17 * i) % 1, w / 2, 13, Math.min(3.2, y1 - y0)); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('shopglass', s0, s0 + w, y0, y1, D); k.rgb = null; k.uvMap = null; }
  paint(bar, 1); if (l < 2) { for (let i = 0; i <= n; i++) { const s = Math.min(b - 0.03, Math.max(a + 0.03, a + i * w)); k.box('paint', s - 0.03, s + 0.03, y0, y1, d, d + 0.08, ['back']); } for (const y of rows) k.wall('paint', a, b, y - 0.03, y + 0.03, d + 0.05); }
};
/** the cheeks, head and sill of an opening set back by d */
const cheeks = (k: Kit, l: Lod, m: 'brick_paint' | 'limestone_smooth', a: number, b: number, y0: number, y1: number, d: number) => { if (l === 2) return; paint(null, 0.55); k.poly(m, [[a, y0, 0], [a, y0, d], [a, y1, d], [a, y1, 0]], [1, 0, 0]); k.poly(m, [[b, y0, d], [b, y0, 0], [b, y1, 0], [b, y1, d]], [-1, 0, 0]); k.poly(m, [[a, y1, 0], [a, y1, d], [b, y1, d], [b, y1, 0]], [0, -1, 0], 0.35); k.poly('stone', [[a, y0, d], [a, y0, 0], [b, y0, 0], [b, y0, d]], [0, 1, 0], 0.6); };

/** 311 W 24th at Ninth, 1963: one low storey, walls of yellow tile between sheets of dark glass, under a flat roof with a dark edge that stands well out. The bank and its name are narrative's */
const YELLOW: V3 = onBrick([0.42, 0.33, 0.13]), EDGE: V3 = [0.045, 0.043, 0.04];
const PAV: P2[] = [[-1117.92, -163.92], [-1117.96, -174.27], [-1117.98, -182.05], [-1117.99, -182.15], [-1128.96, -182.15], [-1131.04, -181.8], [-1132.4, -181.58], [-1136.44, -180.91], [-1136.42, -172.62], [-1136.33, -146.64], [-1135.49, -146.64], [-1135.47, -141.86], [-1135.42, -124.29], [-1135.42, -123.75], [-1128.77, -122.32], [-1127.39, -122.32], [-1117.79, -122.32], [-1117.82, -133.14]];
const BANK9 = outlined(2576, '311 West 24th Street', 4.2, PAV, { brick_paint: YELLOW, stone: [0.8, 0.8, 0.8] }, (k, l, t, L, i) => {
  const m = 'brick_paint' as const, back = i < 2 || i > 15, y1 = 3.3;
  if (back || L < 3) { paint(null, 0.88); k.wall(m, 0, L, -1.2, 4.2, 0); }
  else { // tile, glass, tile, glass: about 7 m a turn on Ninth Avenue, one pane field a short side
    const n = Math.max(1, Math.round(L / 7)), w = L / n; paint(null, 0.9); k.wall(m, 0, L, y1, 4.2, 0);
    for (let q = 0; q < n; q++) { const s = q * w, a = s + w * 0.36, b = s + w * 0.94; paint(null, 0.92); k.wall(m, s, a, -1.2, y1, 0); k.wall(m, b, s + w, -1.2, y1, 0); k.wall(m, a, b, -1.2, 0.3, 0); panes(k, l, t, a, b, 0.3, y1, -0.22, 1.35, [0.2, 0.2, 0.19]); cheeks(k, l, m, a, b, 0.3, y1, -0.22);
      if (l < 2) { paint(null, 0.72); for (let y = 0.75; y < y1; y += 0.62) { k.wall(m, s + 0.02, a - 0.02, y, y + 0.02, 0.006); } } } }
  // the roof's edge: a deep dark band, its white underside lit at night
  const out = back ? 0.12 : 1.25; paint(EDGE, 1); k.box('paint', 0, L, 3.62, 4.32, 0, out, ['back', 'bottom'], 1, 0.7); if (!back) { if (l < 2 && (i === 8 || i === 11 || i === 15 || i === 3)) { paint([0.55, 0.53, 0.47], 1); fit(k, plain(), 'OLD GUILDER SAVINGS', Math.min(L / 2, 7), 3.79, out + 0.004, 0.36, L - 1, l, 0.3); } paint([0.42, 0.41, 0.38], 0.8); k.poly('paint', [[0, 3.62, 0], [L, 3.62, 0], [L, 3.62, out], [0, 3.62, out]], [0, -1, 0], 0.7); }
});

/** The map's outline of the cinema takes in its canopy, up to the curb: a block of 10.8 m would stand on the sidewalk. This front is drawn to the wall behind it (z -47) and stays off until
 *  the outline is corrected (asked for 12-25) */
export const CINEMA_IN = BATCH3;
const TILE: V3 = [0.98, 1.05, 1.18], FIN: V3 = [0.56, 0.55, 0.52], RED: V3 = [0.09, 0.02, 0.022], CX0 = -1012.6;
const CIN: P2[] = [[-1000.77, -47.03], [-1000.77, -66.2], [-1046.81, -66.42], [-1046.84, -47.94], [CX0, -47.77], [CX0, -47.03]];
const CINEMA = outlined(3171, 'West 23rd Street, cinema', 10.8, CIN, { limestone_smooth: TILE }, (k, l, t, L, i) => {
  const m = 'limestone_smooth' as const, H = 10.8;
  if (i === 1 || i === 2) { paint(null, 0.85); k.wall(m, 0, L, -1.2, H, 0); }
  else if (i === 3) { const w = L / 3; for (let q = 0; q < 3; q++) { const s = q * w, a = s + w * 0.62, b = s + w; paint(null, 0.95); k.wall(m, s, a, -1.2, H - 1.3, 0); k.wall(m, a, b, -1.2, 0.2, 0); panes(k, l, t, a, b, 0.2, H - 1.3, -0.3, 1.45, [0.1, 0.105, 0.1], [1.9, 3.6, 5.3, 7.0, 8.6]); cheeks(k, l, m, a, b, 0.2, H - 1.3, -0.3); paint(FIN, 0.95); k.box('paint', a - 0.3, a + 0.12, -1.2, H - 1.1, -0.3, 0.42, ['back'], 1, 0.75); if (l < 2) { paint(null, 0.8); for (let y = 0.8; y < H - 1.3; y += l ? 1.2 : 0.6) k.wall(m, s, a - 0.3, y, y + 0.02, 0.006); } }
    paint(null, 0.9); k.wall(m, 0, L, H - 1.3, H, 0); soot(0.2, L - 0.2, H - 0.1, 1.6, 0.35, 0, 2); }
  else if (i === 4) { paint(null, 0.8); k.wall(m, 0, L, -1.2, H, 0); }
  else { const g = 3.35; paint(null, 0.95); if (i === 5) k.wall(m, 0, L, g, H, 0); else { // the east wall: white ribbed sheet
      paint(FIN, 0.9); k.wall('paint', 0, L, g, H, 0); if (l < 2) { paint(FIN, 0.62); for (let s = 0.3; s < L; s += l ? 0.6 : 0.3) k.wall('paint', s, s + 0.05, g + 0.5, H - 0.1, 0.012); } }
    const e = i === 5 ? L : 9; paint(RED, 1); k.wall('paint', 0, e, g - 0.05, g + 0.45, 0.03); panes(k, l, t, 0.15, e - 0.15, 0.15, g, -0.25, 1.3, [0.3, 0.3, 0.28], [2.3]); cheeks(k, l, m, 0.15, e - 0.15, 0.15, g, -0.25); paint(null, 0.8); k.wall(m, 0, 0.15, -1.2, g, 0); k.wall(m, e - 0.15, i === 5 ? e : L, -1.2, g, 0); k.wall(m, 0.15, e - 0.15, -1.2, 0.15, 0); }
  paint([0.3, 0.29, 0.27], 1); k.box('paint', 0, L, H - 0.02, H + 0.12, -0.3, 0.04, ['bottom'], 1, 0.6);
}, (k, oy, l, t) => { // the canopy over the walk, the dark sign box and the white marquee with its rails for letters
  const { fr } = t.frameFor([-1022, -47.03], [-1000, -47.03], oy); k.f = fr; const D = 5.3, y = 3.35;
  paint(EDGE, 1); k.box('paint', 0, 21.4, y, y + 0.42, 0, D, ['back', 'bottom'], 1, 0.7); paint([0.5, 0.48, 0.42], 0.9); k.poly('paint', [[0, y, 0], [21.4, y, 0], [21.4, y, D], [0, y, D]], [0, -1, 0], 0.75);
  if (l < 2) for (let s = 1.2; s < 21; s += 1.9) for (const d of [1.2, 2.9, 4.6]) { paint([1.05, 0.9, 0.62], 1); k.poly('globe', [[s - 0.13, y - 0.012, d - 0.13], [s + 0.13, y - 0.012, d - 0.13], [s + 0.13, y - 0.012, d + 0.13], [s - 0.13, y - 0.012, d + 0.13]], [0, -1, 0]); }
  paint(EDGE, 1); k.box('paint', 0.6, 9.6, y + 0.42, y + 2.5, D - 1.7, D - 1.2, [], 1, 0.7);
  const f = k.f; for (const [p, q, L] of [[[9.6, D - 0.35], [18.6, D - 0.35], 9], [[18.6, D - 0.35], [18.6, D - 2.4], 2.05], [[9.6, D - 2.4], [9.6, D - 0.35], 2.05]] as [P2, P2, number][]) { k.f = sub(f, p, q).fr; paint([0.86, 0.84, 0.76], 1); k.wall('globe', 0, L, y + 0.5, y + 3.5, 0); paint(EDGE, 1); for (const v of [y + 0.42, y + 3.5]) k.box(plain(), 0, L, v, v + 0.1, -0.1, 0.06, ['back']); if (l < 2) for (let r = 1; r < 5; r++) k.wall('roofkit', 0, L, y + 0.5 + r * 0.6, y + 0.52 + r * 0.6, 0.008); if (l < 2 && L > 5) { paint([0.02, 0.02, 0.022], 1); ['LOVE IN A', 'WALK-UP', 'THE ELEVATOR', 'WALTZ'].forEach((w, r) => fit(k, 'roofkit', w.replace('-', '·'), L / 2, y + 2.98 - r * 0.6, 0.012, 0.42, L - 0.8, 2, 0.16)); } } k.f = f; paint([0.5, 0.48, 0.4], 1); if (l < 2) fit(k, plain(), 'THE GOOD SEAT', 5.1, y + 1.15, D - 1.196, 0.72, 8.2, l, 0.14);
});

/** The cooperative's steam boiler house (building research 749: its campus plan says what it is, no photograph shows it). Assumed, confidence C: the towers' brick, few openings, steel gates */
const STEAM: P2[] = [[-935.3, -205.2], [-935.4, -237.5], [-954.5, -237.5], [-965.1, -237.5], [-970.2, -237.5], [-970.7, -237.5], [-970.7, -233.9], [-970.7, -219.6], [-981.3, -219.6], [-981.2, -205.2]], NORTH: P2[] = [[-954.5, -237.5], [-954.6, -250.2], [-958, -250.2], [-970.3, -250.2], [-970.2, -237.5]];
const plant = (id: number, name: string, h: number, ring: P2[], skip: number[]) => outlined(id, name, h, ring, { brick: [0.59, 0.605, 0.635], stone: [1.3, 1.35, 1.4] }, (k, l, _t, L, i) => {
  paint(null, 0.92); k.wall('brick', 0, L, -1.2, h, 0); if (skip.includes(i)) return; /* the wall both parts share */ const n = Math.floor(L / 6.5), hi = h > 9;
  for (let q = 0; q < n; q++) { const c = ((q + 0.5) * L) / n; if (q % 3 === 1) { paint([0.1, 0.12, 0.11], 0.9); k.wall('paint', c - 1.7, c + 1.7, -0.6, 3.4, 0.02); if (l < 2) { paint([0.05, 0.06, 0.055], 1); for (let y = 0.2; y < 3.3; y += 0.4) k.wall('paint', c - 1.7, c + 1.7, y, y + 0.03, 0.03); } }
    if (hi || q % 3 !== 1) { const w: Win = { c, w: 2.6, y0: h - 3.6, y1: h - 1.9 }; if (rnd() < 0.75) { paint([0.14, 0.145, 0.14], 0.9); k.wall('paint', w.c - 1.3, w.c + 1.3, w.y0, w.y1, 0.02); if (l < 2) { paint([0.05, 0.05, 0.05], 1); for (let y = w.y0 + 0.1; y < w.y1; y += 0.17) k.wall('paint', w.c - 1.25, w.c + 1.25, y, y + 0.05, 0.028); } } else win(w, 'brick', 0.02, 0, 0.1); } }
  soot(0.2, L - 0.2, h - 0.1, 2.2, 0.5, 0, 2.6); paint([0.36, 0.335, 0.29], 1); k.box('paint', 0, L, h - 0.05, h + 0.16, -0.3, 0.05, ['bottom'], 1, 0.6);
});
const BOILERS = plant(2466, 'Penn South, boiler house', 12.9, STEAM, []), BOILERS_N = plant(2582, 'Penn South, boiler house, north part', 7.0, NORTH, [4]);
export const PENN_LOW: BuildingSpec[] = [NO315, BANK9, BOILERS, BOILERS_N, ...(CINEMA_IN ? [CINEMA] : [])];
export const PENN_LOW_GROUPS: Record<string, string[]> = { ch_23n_315: [NO315.id], ch_9e_24: [BANK9.id], ch_penn_steam: [BOILERS.id, BOILERS_N.id], ...(CINEMA_IN ? { ch_23n_cinema: [CINEMA.id] } : {}) };
