/** Fronts for buildings the map does not have yet: outlines and new ids from building research 2 (docs/research/buildings/masses/751.json and 797.json on
 *  claude/building-research-74-west). OFF until the engine's build script has put those ids into the city data: a front without its building has no collision,
 *  no roof and no far view. */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { begin, fit, paint, plain, rnd, soot, wallWith, win, type Lod, type P2, type V3, type Win } from './parts';
import { house, onBrick, up } from './w23south';

/** set to true with the engine's masses batch for Chelsea */
export const MASSES_IN = true;

/** 335 Eighth Avenue at W 26th, 1960: a box of buff brick without one upper window, its brick laid in a checkerboard of lighter and darker squares of about 2.7 m, shops
 *  under a flat band. 14 m to the top of the wall (read by eye). Its shops in 1974 are not known */
const RING: P2[] = [[-960.2, -327.1], [-957.1, -302.2], [-953.4, -302.2], [-953.4, -287], [-936.3, -285.1], [-892.9, -285.1], [-893, -327.1]];
const TOP = 14, BAND = 4.4, LIGHT: V3 = onBrick([0.36, 0.3, 0.2]), DEEP: V3 = onBrick([0.305, 0.245, 0.158]);
const BOX_FACES: FaceSpec[] = RING.map((a, i): FaceSpec => ({ a, b: RING[(i + 1) % RING.length], kind: 'street' }));
const BOX: BuildingSpec = {
  id: 'ch920037', name: '335 Eighth Avenue', address: '335 Eighth Avenue', gameId: 920037, bbox: [-960.2, -892.9, -327.1, -285.1], collapse: 'faces', floors: [{ kind: 'single', h: TOP - 0.1 }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.2, blades: [], tint: { shopfront: [0.9, 0.9, 0.85] }, faces: BOX_FACES,
  build: (k, oy, l, t) => {
    begin(k, l, t, 335); let odd = 0;
    BOX_FACES.forEach((f, i) => {
      const { fr, L } = t.frameFor(f.a, f.b, oy), shops = i === 4 || i === 5; k.f = fr; k.resetState(); const y0 = shops ? BAND : -1.2, n = Math.max(1, Math.round(L / 2.7)), w = L / n, rows = Math.max(1, Math.round((TOP - BAND) / 2.7)), h = (TOP - BAND) / rows;
      for (let r = 0; r < rows; r++) for (let s = 0; s < n; s++) { paint((r + s + odd) % 2 ? LIGHT : DEEP, 0.95); k.wall('brick_paint', s * w, (s + 1) * w, BAND + r * h, BAND + (r + 1) * h, 0); } odd += n;
      if (!shops) { paint(LIGHT, 0.85); k.wall('brick_paint', 0, L, y0, BAND, 0); } else { const m = Math.max(2, Math.round((L - 1) / 4.2)), e = Array.from({ length: m + 1 }, (_, q) => 0.5 + (q * (L - 1)) / m); k.resetState(); t.shopFloor(k, L, e, BAND - 0.5, 'brick_paint', null, false, 0.3 * i, i); k.resetState(); paint(LIGHT, 0.8); for (const [a, b] of [[0, 0.3], [L - 0.3, L]]) k.box('brick_paint', a, b, -1.2, BAND - 0.4, 0, 0.12, ['back'], 1, 0.7); paint([0.36, 0.35, 0.32], 1); k.box('paint', -0.05, L + 0.05, BAND - 0.5, BAND, 0, 0.45, ['back'], 1, 0.45); soot(0.2, L - 0.2, TOP - 0.1, 1.6, 0.45, 0, 3); }
      paint([0.3, 0.29, 0.27], 1); k.box('paint', 0, L, TOP - 0.02, TOP + 0.16, -0.3, 0.05, ['bottom'], 1, 0.6);
    }); k.resetState();
  },
  proxy: (k, oy, t) => { for (const f of BOX_FACES) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, -0.6, TOP, -0.4); } },
};

/** 201-209 Seventh Avenue at W 22nd, 1910: four tenements alike, white painted brick, arched window heads, black fire escapes, a deep dark cornice */
const ROW: [number, number, number][] = [[920061, 62.7, 68.2], [920063, 68.2, 73.8], [920062, 73.8, 79.4], [920064, 79.4, 85.2]];
const floors: FloorSpec[] = [{ kind: 'shop', h: 3.9, mat: 'brick_paint', courseAbove: 0.2 }, ...up(3, { kind: 'arched', h: 3.2, mat: 'brick_paint', w: 0.95, sill: 0.75, head: 2.7 })];
const seventh = ([id, z0, z1]: [number, number, number], i: number): BuildingSpec => house({ id, name: `${201 + 2 * (3 - i)} Seventh Avenue`, h: i === 3 ? 15.8 : 14.9, floors: i === 3 ? [{ ...floors[0], h: 4.8 }, ...floors.slice(1)] : floors, cornice: { h: 1.4, proj: 0.75, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', heads: 'brick',
  tint: { brick_paint: onBrick([[0.47, 0.455, 0.41], [0.43, 0.41, 0.36], [0.46, 0.45, 0.415], [0.4, 0.385, 0.34]][i] as V3), paint: [0.055, 0.05, 0.047], shopfront: [[0.8, 0.7, 0.6], [1.4, 0.5, 0.4], [0.6, 0.8, 0.9], [0.9, 0.9, 0.7]][i] as V3 },
  faces: [{ a: [-586.9, z0], b: [-586.9, z1], kind: 'street', bay: (z1 - z0 - 0.7) / 3, margin: 0.35, shopBay: 2.4, fireEscape: { bays: [1], fromFloor: 1 }, ...(i === 0 ? { hipA: true } : {}) }, ...(i === 0 ? [{ a: [-571.9, 62.7], b: [-586.9, 62.7], kind: 'street', bay: 2.4, margin: 0.4, shopBay: 3.5, hipB: true } as FaceSpec] : [])] });

/** a front drawn wall by wall from one 1980s photograph (all four of confidence C): what shows above the shop floor is likely older than 1974, the shops are not known */
export type Draw = (k: Kit, l: Lod, t: FacadeTools, L: number, face: number) => void;
export const drawn = (id: number, name: string, h: number, faces: [P2, P2][], tint: BuildingSpec['tint'], draw: Draw, lots?: BuildingSpec['lots'], /** the plain wall's top, under a stepped one */ wall = h - 0.1): BuildingSpec => {
  const xs = faces.flat().map((q) => q[0]), zs = faces.flat().map((q) => q[1]);
  return { id: `ch${id}`, name, address: name, gameId: id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: wall }], cornice: { h: 0, proj: 0 }, roofH: h, reveal: 0.22, blades: [], ownSigns: true, tint, faces: faces.map(([a, b]) => ({ a, b, kind: 'street' })), lots,
    build: (k, oy, l, t) => { begin(k, l, t, id); faces.forEach(([a, b], n) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.resetState(); draw(k, l, t, L, n); }); k.resetState(); },
    proxy: (k, oy, t) => { for (const [a, b] of faces) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0, L, -0.6, h, -0.35); } } };
};
export const row = (_k: Kit, y0: number, y1: number, L: number, m: 'brick' | 'brick_paint', w: Win[], depth = 0.2) => { paint(null, 0.93); wallWith(m, 0, L, y0, y1, w); for (const q of w) { win(q, m, 0, depth, 0.25); } };
export const sills = (k: Kit, l: Lod, w: Win[], g: number) => { if (l === 2) return; paint(null, g); for (const q of w) k.box('stone', q.c - q.w / 2 - 0.1, q.c + q.w / 2 + 0.1, q.y0 - 0.14, q.y0, 0, 0.09, ['back'], 1, 0.6); };
export const shops = (k: Kit, t: FacadeTools, L: number, e: number[], h: number, m: 'brick' | 'brick_paint', n: number) => { k.resetState(); t.shopFloor(k, L, e, h, m, null, false, 0.37 * n, n); k.resetState(); };
export const coping = (k: Kit, L: number, y: number, c: V3) => { paint(c, 1); k.box('paint', 0, L, y - 0.02, y + 0.14, -0.3, 0.05, ['bottom'], 1, 0.6); };

/** 280-284 Eighth Avenue at W 24th, 1963: one storey of white glazed brick, a shop to the north, a supermarket at the corner, its window pasted over with price sheets, a
 *  yellow sign with large red letters (color photograph of 1977, https://www.flickr.com/photos/117199927@N03/54831263696; a bank by the 1980s). Its name is narrative's */
const WHITE: V3 = onBrick([0.52, 0.51, 0.47]), DARKM: V3 = [0.05, 0.048, 0.045];
const MARKET = drawn(920054, '280-284 Eighth Avenue', 4.6, [[[-862.1, -147.8], [-862, -125.3]], [[-862, -125.3], [-825.3, -125.3]]], { brick_paint: WHITE, shopfront: [1.1, 1.05, 1] }, (k, l, t, L, n) => {
  const m = 'brick_paint' as const, glass = (a: number, b: number, y0: number, y1: number, each: number) => {
    const c = Math.max(1, Math.round((b - a) / each)), w = (b - a) / c; for (let i = 0; i < c; i++) { const s0 = a + i * w, mid = s0 + w / 2; k.col = null; k.grime = 1; k.rgb = t.shopRGB(false, 0.13 * i, w / 2, 13, y1 - y0); k.uvMap = (s, y) => [s - mid, y - y0]; k.wall('shopglass', s0, s0 + w, y0, y1, l === 2 ? 0.01 : -0.3); k.rgb = null; k.uvMap = null; if (l < 2) { paint(DARKM, 1); k.box('paint', s0 - 0.035, s0 + 0.035, y0, y1, -0.3, -0.22, ['back']); } }
    if (l < 2) { paint(null, 0.55); k.poly(m, [[a, y0, 0], [a, y0, -0.3], [a, y1, -0.3], [a, y1, 0]], [1, 0, 0]); k.poly(m, [[b, y0, -0.3], [b, y0, 0], [b, y1, 0], [b, y1, -0.3]], [-1, 0, 0]); k.poly(m, [[a, y1, 0], [a, y1, -0.3], [b, y1, -0.3], [b, y1, 0]], [0, -1, 0], 0.35); k.poly('stone', [[a, y0, -0.3], [a, y0, 0], [b, y0, 0], [b, y0, -0.3]], [0, 1, 0], 0.6); }
  };
  if (n === 0) { const q = 9.6, a = 10.0, b = L - 0.75, y0 = 0.35, y1 = 3.05; shops(k, t, q, [0.3, 4.95, q - 0.3], 3.3, m, 1); paint(null, 0.95); k.wall(m, 0, L, 3.3, 4.6, 0); k.wall(m, q - 0.35, L, y1, 3.3, 0); k.wall(m, q - 0.35, a, -1.2, y1, 0); k.wall(m, b, L, -1.2, y1, 0); k.wall(m, a, b, -1.2, y0, 0); glass(a, b, y0, y1, 1.9);
    paint([0.62, 0.45, 0.04], 1); k.box('paint', a - 0.2, b + 0.2, 3.22, 4.38, 0, 0.2, ['back'], 1, 0.75); paint([0.42, 0.025, 0.02], 1); fit(k, plain(), 'FOOD UNFAIR', (a + b) / 2, 3.58, 0.204, 0.66, b - a - 1.2, l, 0.12); if (l < 2) fit(k, plain(), 'DOUBLE STAMPS TUESDAY · ALL CARTS PULL LEFT', (a + b) / 2, 3.32, 0.204, 0.15, b - a - 1.2, l, 0.12);
    if (l < 2) { const C: V3[] = [[0.62, 0.6, 0.54], [0.62, 0.58, 0.3], [0.6, 0.6, 0.56]], P = plain(); for (let s = a + 0.12, i = 0; s < b - 0.7; i++) { const w = 0.55 + rnd() * 0.55, h = 0.7 + rnd() * 0.5, y = 0.75 + rnd() * 0.9; if (s > a + 7.4 && s < a + 8.9) { s += 1.6; continue; } paint(C[i % 3], 0.95); k.wall(P, s, s + w, y, y + h, -0.285); paint(i % 2 ? [0.42, 0.03, 0.025] : [0.04, 0.04, 0.05], 1); for (let q = 0; q < 3; q++) k.wall(P, s + 0.07, s + w - 0.07 - rnd() * 0.15, y + h - 0.2 - q * 0.2, y + h - 0.08 - q * 0.2 - (q ? 0.05 : 0), -0.28); s += w + 0.05 + rnd() * 0.12; } } }
  else { const a = 2.4, b = 14.8, y0 = 1.95, y1 = 3.25; paint(null, 0.95); k.wall(m, 0, a, -2.2, 4.6, 0); k.wall(m, b, L, -2.2, 4.6, 0); k.wall(m, a, b, -2.2, y0, 0); k.wall(m, a, b, y1, 4.6, 0); glass(a, b, y0, y1, 1.55); if (l < 2) { paint(DARKM, 0.9); k.wall('paint', L - 5.4, L - 4.3, -0.4, 2.1, 0.015); } }
  soot(0.2, L - 0.2, 4.55, 1.1, 0.35, 0, 2.4); coping(k, L, 4.6, [0.3, 0.29, 0.27]);
}, [{ a: [-831.7, -147.9], b: [-862.1, -147.8], from: 4.6 }]);

/** 306 Eighth Avenue: two storeys, pale ribbed sheet metal over the shop, one wide window of three parts, a stepped top */
const PANEL: V3 = [0.4, 0.42, 0.37];
const H306 = drawn(920055, '306 Eighth Avenue', 8.5, [[[-862.3, -233.6], [-862.3, -226.3]]], { brick_paint: onBrick([0.4, 0.42, 0.37]), shopfront: [0.9, 1.0, 0.9] }, (k, l, t, L) => {
  const H = 7.9; shops(k, t, L, [0.3, L / 2, L - 0.3], 4.2, 'brick_paint', 2); const a = L / 2 - 2.1, b = L / 2 + 2.1, y0 = 5.05, y1 = 6.35, P = 'paint' as const;
  paint(PANEL, 0.9); k.wall(P, 0, L, 4.2, y0, 0); k.wall(P, 0, a, y0, y1, 0); k.wall(P, b, L, y0, y1, 0); k.wall(P, 0, L, y1, H, 0);
  for (const [p, q] of [[a, a + 0.85], [a + 0.85, b - 0.85], [b - 0.85, b]]) win({ c: (p + q) / 2, w: q - p - 0.06, y0, y1 }, P, 0, 0.14, 0.3); paint([0.5, 0.49, 0.44], 0.9); for (const x of [a, a + 0.85, b - 0.85, b]) k.box(P, x - 0.05, x + 0.05, y0, y1, -0.14, 0.03, ['back']); for (const y of [y0 - 0.1, y1]) k.box(P, a - 0.08, b + 0.08, y, y + 0.1, -0.14, 0.05, ['back']);
  if (l < 2) { paint(PANEL, 0.62); for (let y = 4.5; y < H - 0.1; y += l ? 0.42 : 0.21) { if (y > y0 - 0.12 && y < y1 + 0.12) { k.wall(P, 0, a - 0.08, y, y + 0.025, 0.006); k.wall(P, b + 0.08, L, y, y + 0.025, 0.006); } else k.wall(P, 0, L, y, y + 0.025, 0.006); } }
  const st = [0.9, 1.7]; paint(PANEL, 0.85); k.box(P, 0, L, H, H + 0.14, -0.25, 0.04, ['bottom']); st.forEach((q, i) => k.box(P, q, L - q, H + 0.14 + i * 0.22, H + 0.36 + i * 0.22, -0.25, 0.04, ['bottom'])); soot(0.2, L - 0.2, H, 1.2, 0.5, 0.01, 1.2); soot(a, b, y0 - 0.1, 0.7, 0.5, 0.01, 1.1);
}, [{ a: [-831.7, -233.6], b: [-862.3, -233.6], from: 0 }], 7.8);

/** 320 Eighth Avenue at W 26th: a narrow corner house of three storeys, dark painted brick over a ground floor faced with tan brick, nearly blind on W 26th */
const TANB: V3 = onBrick([0.36, 0.26, 0.14]), NIGHTB: V3 = onBrick([0.075, 0.075, 0.08]);
const H320 = drawn(920056, '320 Eighth Avenue', 9.8, [[[-843.9, -264.3], [-862.8, -264.3]], [[-862.8, -264.3], [-862.8, -258.5]]], { brick_paint: TANB, stone: [0.8, 0.8, 0.8], shopfront: [0.7, 0.6, 0.5] }, (k, l, t, L, n) => {
  const m = 'brick_paint' as const, G = 3.9, up2 = (c: number[], w: number) => [[G, 6.75], [6.75, 9.2]].forEach(([y0, y1]) => { const ws = c.map((q): Win => ({ c: q, w, y0: y0 + 0.65, y1: y0 + 2.05 })); k.tint = { ...k.tint, brick_paint: NIGHTB }; row(k, y0, y1, L, m, ws); sills(k, l, ws, 1.6); });
  if (n === 0) { paint(null, 0.92); k.wall(m, 0, L, -1.2, G, 0); if (l < 2) { for (const [a, b] of [[1.2, 3.6], [6.2, 9.4], [12, 14.6]]) { paint(null, 0.7); k.box(m, a, b, 1.35, 1.45, 0, 0.09, ['back']); } paint([0.3, 0.29, 0.26], 0.9); k.box('paint', 12.9, 13.7, 2.4, 2.95, 0, 0.4, ['back'], 0.9, 0.5); paint(DARKM, 0.9); k.wall('paint', 4.2, 5.2, -0.5, 2.15, 0.015); } soot(0.2, L - 0.2, G, 1.4, 0.4, 0, 2); up2([1.3, 3.1, 5.0, 7.0, 8.4, 11.5, 14.6], 0.85); }
  else { shops(k, t, L, [0.3, L - 0.3], G - 0.1, m, 3); paint(null, 0.8); k.wall(m, 0, L, G - 0.1, G, 0); up2([1.15, 2.9, 4.65], 0.95); }
  k.tint = { ...k.tint, brick_paint: NIGHTB }; paint(null, 0.8); k.wall(m, 0, L, 9.2, 9.7, 0); if (n) { paint([0.42, 0.36, 0.24], 0.9); k.box('paint', 0, L, 9.15, 9.6, 0, 0.3, ['back'], 1, 0.5); k.box('paint', -0.1, L, 9.6, 9.8, 0, 0.5, ['back'], 1, 0.5); } else coping(k, L, 9.7, [0.32, 0.29, 0.22]);
}, [{ a: [-862.8, -258.5], b: [-843.9, -258.5], from: 0 }]);

/** 112-118 W 25th: a low workshop of rough dark brown brick, four wide steel windows and a narrow one on each floor */
const W25 = drawn(920060, '112-118 West 25th Street', 13.1, [[[-386.8, -185.4], [-413.1, -185.4]]], { brick: [0.52, 0.55, 0.6], stone: [0.8, 0.78, 0.74], shopfront: [0.5, 0.5, 0.5] }, (k, l, _t, L) => {
  const c = [3.0, 8.2, 13.4, 18.9], floors: [number, number, number, number][] = [[-1.2, 4.6, 1.3, 3.5], [4.6, 8.6, 5.5, 7.8], [8.6, 12.7, 9.5, 11.8]];
  floors.forEach(([y0, y1, a, b], n) => { const w = [...c.map((q): Win => ({ c: q, w: 3.7, y0: a, y1: b })), { c: 24.0, w: 1.3, y0: n ? a : 0, y1: n ? b : 2.7 }]; paint(null, 0.92); wallWith('brick', 0, L, y0, y1, w);
    for (const [i, q] of w.entries()) { if (!n && i === 4) { paint(DARKM, 0.9); k.wall('paint', q.c - 0.65, q.c + 0.65, 0, 2.7, l === 2 ? 0.012 : -0.25); if (l < 2) { paint(null, 0.6); k.poly('brick', [[q.c - 0.65, 0, 0], [q.c - 0.65, 0, -0.25], [q.c - 0.65, 2.7, -0.25], [q.c - 0.65, 2.7, 0]], [1, 0, 0]); k.poly('brick', [[q.c + 0.65, 0, -0.25], [q.c + 0.65, 0, 0], [q.c + 0.65, 2.7, 0], [q.c + 0.65, 2.7, -0.25]], [-1, 0, 0]); k.poly('brick', [[q.c - 0.65, 2.7, 0], [q.c - 0.65, 2.7, -0.25], [q.c + 0.65, 2.7, -0.25], [q.c + 0.65, 2.7, 0]], [0, -1, 0], 0.4); } continue; }
      win(q, 'brick', 0, 0.24, 0.12); if (l < 2) { paint([0.06, 0.065, 0.06], 1); const e = -0.2, a0 = q.c - q.w / 2, cols = q.w > 2 ? 4 : 2; for (let j = 1; j < cols; j++) k.wall('paint', a0 + (j * q.w) / cols - 0.025, a0 + (j * q.w) / cols + 0.025, q.y0, q.y1, e); for (const f of [0.33, 0.67]) k.wall('paint', a0, a0 + q.w, q.y0 + (q.y1 - q.y0) * f - 0.02, q.y0 + (q.y1 - q.y0) * f + 0.02, e); } }
    sills(k, l, n ? w : w.slice(0, 4), 0.85); });
  paint(null, 0.8); k.wall('brick', 0, L, 12.7, 13.1, 0); soot(0.3, L - 0.3, 12.9, 1.8, 0.5, 0, 2.2); coping(k, L, 13.1, [0.2, 0.18, 0.15]);
}, [{ a: [-413.1, -185.4], b: [-413, -141.8], from: 0 }, { a: [-389.7, -126.7], b: [-386.8, -185.4], from: 0 }]);

export const PENDING: BuildingSpec[] = [BOX, ...ROW.map(seventh), MARKET, H306, H320, W25];
export const PENDING_GROUPS: Record<string, string[]> = { ch_8w_26: [BOX.id], ch_8e_23: [MARKET.id], ch_8e_26: [H306.id, H320.id], ch_25s_112: [W25.id], ch_7e_22: ROW.map(([id]) => `ch${id}`) };
