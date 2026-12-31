/**
 * W 34th St south side from Sixth to Seventh, and Seventh Avenue to W 33rd, over the shops: each front after the city's tax photograph of its own lot
 * (1983 to 1988, NYC Municipal Archives, block 809; docs/refs/exteriors.md), read with building research 2's records. Shape, storeys, bays and wall come from
 * the picture; shop signs do not. What the pictures cannot settle for 1974 is marked GUESS at the front. Lots 59, 60, 64 and 68 (Nos. 124, 126, 134, 142)
 * wait: whether their metal and tile covers were up by then is not known.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { letters, lettersWidth } from '../props';
import { archRing, begin, paint, storey, type Group, runs } from './mercys';
import { brickTones, loftPane } from './loftwear';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
export interface C { k: Kit; L: number; H: number; lod: Lod; t: FacadeTools; i: number; rnd: () => number }
export interface Real {
  /** reflectance seen from far away; the far version's window rows and columns (none: a blank wall) */
  far: (i: number) => { c: V3; rows?: number; cols?: number; y0?: number; y1?: number };
  draw: (c: C) => void;
  /** how far the crown stands out, for the shadow */
  out?: number;
  /** street walls of the upper part where they differ from the shop floor's, with their own height over the shops */
  faces?: { a: P2; b: P2 }[];
  /** shop walls the row data leaves out */
  shops?: FaceSpec[];
  /** roofs of its own (the map's shell is cut away): outline and height over the shops */
  roofs?: { r: P2[]; h: number }[];
  tint?: BuildingSpec['tint'];
  /** a second house on the same lot of the map, with its own height over the shops */
  /** its other walls: this reflectance, no windows and no old ads (a modern house, not common brick) */ skin?: [number, number, number];
  also?: Real; h?: number; /** the shop floor's height, where one front stands over several of the map's buildings */ shopH?: number; lots?: BuildingSpec['lots'];
  /** the building is lower than the map has it: its own sides and back, from the ground, and the map's shell cut away */
  box?: { x0: number; x1: number; z0: number; z1: number; street: 'n' | 's' | 'w' }; cut?: BuildingSpec['cut'];
  /** no shops at street level: the front is drawn from the ground up */
  noShop?: boolean;
  /** the wall over the shops belongs to the house beside it, whose front runs across both */
  shopOnly?: boolean;
  /** no hanging sign of the kit's in front of it */
  noBlade?: boolean;
  /** street walls (by their number) that have no shops: the front is drawn down to the sidewalk there */
  shut?: number[];
  /** stretches of a street wall whose shop bays carry no board and no awning (an entrance stands there), by the wall's number */
  calm?: Record<number, [number, number]>;
}
const PLAIN = { h: 0.3, proj: 0.1, frieze: 'brick_paint', corbel: 'brick_paint', cap: 'paint' } as BuildingSpec['cornice'];
/** true reflectances on the shared sets */
const over = (b: V3) => (r: number, g: number, l: number): V3 => [r / b[0], g / b[1], l / b[2]];
export const onPaint = over([0.095, 0.105, 0.08]), onStone = over([0.53, 0.49, 0.42]), onBuff = over([0.58, 0.54, 0.457]);
export const METAL: V3 = [0.5, 0.49, 0.46];

/** the three walls of a plain block that no street sees */
export function sides({ x0, x1, z0, z1, street }: NonNullable<Real['box']>): NonNullable<BuildingSpec['lots']> {
  const w: Record<string, [P2, P2]> = { s: [[x0, z1], [x1, z1]], e: [[x1, z1], [x1, z0]], n: [[x1, z0], [x0, z0]], w: [[x0, z0], [x0, z1]] }; return Object.entries(w).filter(([q]) => q !== street).map(([, [a, b]]) => ({ a, b, from: 0 }));
}
/** shop fronts along W 34th, in walking order: black glass, aluminum, oxblood, cream enamel, brown, navy, bronze, green; the shared set's own paint is a green */
const SHOPS = ([[0.04, 0.04, 0.042], [0.3, 0.3, 0.285], [0.16, 0.045, 0.035], [0.4, 0.38, 0.33], [0.12, 0.08, 0.055], [0.05, 0.065, 0.11], [0.2, 0.15, 0.09], [0.055, 0.09, 0.066]] as V3[]).map((c) => over([0.075, 0.118, 0.088])(...c)); let walk = 0;
/** a row front as two parts: its shop floor as it was (interiors' rooms stand behind it), and everything over it from the photograph */
export function split(s0: BuildingSpec, d: Real, suffix = '_up'): BuildingSpec[] {
  if (d.skin) s0 = { ...s0, lots: s0.lots?.map((w) => ({ ...w, tone: d.skin, plain: true })) };
  const s = d.shopH && s0.floors[0].kind === 'shop' ? { ...s0, floors: [{ ...s0.floors[0], h: d.shopH }, ...s0.floors.slice(1)] } : s0;
  const ground = s.floors[0].kind === 'shop' && !d.noShop, lift0 = s.lift ?? 0, sh = ground ? s.floors[0].h + 0.3 : 0, H = d.h ?? s.roofH - sh, lots = d.box ? (d.skin ? sides(d.box).map((w) => ({ ...w, tone: d.skin, plain: true })) : sides(d.box)) : s.lots ?? [];
  const upFaces = d.faces ?? s.faces.filter((f) => f.kind === 'street').map((f) => ({ a: f.a, b: f.b }));
  const up: BuildingSpec = { ...s, id: ground ? s.id + suffix : s.id, lift: lift0 + sh, floors: [{ kind: 'single', h: H }], cornice: { h: 0, proj: 0 }, roofH: H, piers: undefined, roof: undefined, blades: [], tint: { ...s.tint, paint: [0.17, 0.155, 0.13] /* window posts: old dark paint, not the row kit's cornice colors */, stone: [1, 1.04, 1.1] /* sills and copings: gray stone, not each house's own tone */, ...d.tint },
    lots: d.lots ?? lots.filter((w) => !w.fill && !d.faces?.some((f) => Math.hypot(f.a[0] - w.a[0], f.a[1] - w.a[1]) + Math.hypot(f.b[0] - w.b[0], f.b[1] - w.b[1]) < 0.1) /* (a side the front itself turns round) */).map((w) => ({ ...w, from: Math.max(0, w.from - sh) })), faces: upFaces.map((f) => ({ a: f.a, b: f.b, kind: 'street' as const })), ownFar: true,
    build: (k, oy, lod, t, part) => {
      upFaces.forEach((f, i) => {
        begin(k, lod, t, (s.gameId ?? 1) * 7 + i * 13); const { fr, L } = t.frameFor(f.a, f.b, oy), h = H; k.f = fr; let q = ((s.gameId ?? 1) * 2654435761 + i) >>> 0;
        if (part === 'distant') { const w = d.far(i), far = farOnly(k, w.c); k.col = w.c; const y0 = w.y0 ?? 0, y1 = w.y1 ?? h; if (w.rows) { k.wall('stone', 0, L, 0, y0); far.windows(0, L, y0, y1, w.rows, w.cols ?? 3, false); k.wall('stone', 0, L, y1, h); } else k.wall('stone', 0, L, 0, h); if (d.out) k.box('stone', 0, L, h - 0.9, h, 0, d.out, ['back'], 1, 0.5); k.col = null; return; }
        d.draw({ k, L, H: h, lod, t, i, rnd: () => { q = (Math.imul(q ^ (q >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((q ^ (q >>> 13)) >>> 0) / 4294967296; } });
      });
      k.resetState(); for (const r of d.roofs ?? []) { k.grime = 0.8; if (part === 'distant') { farOnly(k, [0.09, 0.085, 0.08]); } k.worldPoly('roof', r.r.map(([x, z]) => [x, oy + r.h - 0.35, z] as V3), [0, 1, 0]); }
      k.resetState();
    },
    proxy: (k, oy, t) => { upFaces.forEach((f) => { const { fr, L } = t.frameFor(f.a, f.b, oy), h = H; k.f = fr; k.wall('shadow', 0, L, -0.4, h, -0.3); if (d.out) k.box('shadow', 0, L, h - 0.7, h - 0.1, -0.35, d.out - 0.06, ['back']); }); for (const r of d.roofs ?? []) k.worldPoly('shadow', r.r.map(([x, z]) => [x, oy + r.h - 0.4, z] as V3), [0, 1, 0]); } };
  if (!ground) return [d.cut ? { ...up, cut: d.cut } : up]; if (suffix !== '_up') return [up];
  const at0 = (walk++ * 3) % SHOPS.length;
  const base: BuildingSpec = { ...s, floors: [s.floors[0]], tint: { ...s.tint, shopfront: SHOPS[at0] }, ...(s.enamels ? { enamels: [...SHOPS.slice(at0), ...SHOPS.slice(0, at0)] } : {}), cornice: PLAIN, crown: 'corbel', ...(d.noBlade ? { blades: [] } : {}), roofH: sh, piers: undefined, roof: undefined, lots: lots.filter((w) => w.fill || w.from < sh - 0.7), faces: [...s.faces.map((f, q) => (d.calm?.[q] ? { ...f, quiet: d.calm[q] } : f)).filter((_, q) => !d.shut?.includes(q)).map((f) => ({ ...f, fireEscape: undefined })), ...(d.shops ?? [])] };
  if (d.cut) base.cut = d.cut; if (d.shopOnly) return [base];
  return [base, up, ...(d.also ? split(s, d.also, '_low') : [])];
}

// ---------------------------------------------------------------- what the fronts share
export const at = (L: number, n: number, m = 0.4) => Array.from({ length: n }, (_, i) => m + ((i + 0.5) * (L - 2 * m)) / n);
/** the wall's top: a coping, turned down behind */
export const coping = ({ k, L, H }: C, c: V3 = [0.5, 0.48, 0.45]) => { paint(c, 1); k.box('stone', 0, L, H - 0.02, H + 0.2, -0.4, 0.06, ['bottom'], 1, 0.7); };
/** a pressed-metal cornice on brackets, its underside in deep soot */
export function bracketed(c: C, h: number, proj: number, col: V3, step = 0.95) {
  const { k, L, H, lod } = c, y = H - h; paint(col, 1); k.wall('paint', 0, L, y, H, 0.02); k.box('paint', 0, L, y, y + 0.14, 0, 0.12, ['back'], 1, 0.6);
  if (lod < 2) { const n = Math.max(2, Math.round(L / step)); for (let i = 0; i <= n; i++) { const s = 0.12 + (i * (L - 0.24)) / n; k.box('paint', s - 0.09, s + 0.09, y + 0.16, H - 0.28, 0.02, proj * 0.8, ['back', 'top'], 0.9, 0.4); } }
  k.box('paint', 0, L, H - 0.28, H - 0.02, 0, proj, ['back'], 1, 0.3); k.box('paint', 0, L, H - 0.02, H + 0.12, -0.4, proj + 0.08, ['bottom'], 1, 0.6);
}
/** a segmental window head standing out of the wall */
export function segment({ k, lod }: C, m: MatKey, g: Group, th: number, proj: number) {
  if (lod === 2) return; const N = lod ? 4 : 7, r = 0.17, w = g.w / 2 + 0.12, a: V3[] = [], b: V3[] = [], u: V3[] = [];
  for (let i = 0; i <= N; i++) { const q = -1 + (2 * i) / N, y = g.y1 + 0.02 + r * (1 - q * q); a.push([g.c + q * w, y - (Math.abs(q) > 0.98 ? 0.16 : 0), proj]); b.push([g.c + q * w, y + th, proj]); u.push([g.c + q * w, y + th, 0]); }
  k.strip(m, a, b); k.strip(m, u, b, true); k.wall(m, g.c - w, g.c + w, g.y1, g.y1 + 0.06, 0.012);
}
/** glass from pier to pier, `n` lights with thin bars, in front of the wall's own line (nothing to cut) */
export function lights({ k, t, lod, rnd }: C, s0: number, s1: number, y0: number, y1: number, n: number, d: number, bar: V3, lit = 0.22, transom = 0) {
  const w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const a = s0 + i * w, m = a + w / 2; k.rgb = t.glassRGB(rnd() < lit, rnd(), w / 2, rnd() < 0.4 ? (y1 - y0) * (0.3 + rnd() * 0.6) : 99, y1 - y0); k.uvMap = (s, y) => [s - m, y - y0]; k.wall('glass', a, a + w, y0, y1, d); k.rgb = null; k.uvMap = null; }
  if (lod === 2) return; paint(bar, 0.9); for (let i = 0; i <= n; i++) k.box('paint', Math.max(s0, s0 + i * w - 0.045), Math.min(s1, s0 + i * w + 0.045), y0, y1, d, d + 0.06, ['back', 'top', 'bottom']); if (transom) k.box('paint', s0, s1, transom - 0.04, transom + 0.04, d, d + 0.06, ['back', 'left', 'right']);
}
/** plain square windows in a painted wall */
export const sq = (cs: number[], w: number, y0: number, y1: number): Group[] => cs.map((c) => ({ c, w, n: 1, y0, y1 }));
export const streaks = ({ k, L, lod, rnd }: C, top: number, len: number, d: number) => { if (lod === 2) return; for (let s = 0; s < L - 0.5; s += 2.2) { const b = Math.min(L, s + 2.2), a = s; k.rgb = [0.25 + rnd() * 0.4, b - a, rnd()]; k.uvMap = (q, y) => [(q - a) / (b - a), (top - y) / len]; k.wall('streak', a, b, top - len, top, d); k.rgb = null; k.uvMap = null; } };

// ---------------------------------------------------------------- the fronts
/** No. 128 (lot 61, and the ghost letters still there today): a shoe shop's windowless Art Deco front, pale square panels, tall thin capitals, three studs */
const shoe: Real = { far: () => ({ c: [0.46, 0.44, 0.39] }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.52, 0.5, 0.45), J: V3 = [0.12, 0.115, 0.1]; paint(W, 0.97); k.wall('limestone_smooth', 0, L, 0, H, 0, [0.85, 0.85, 1, 1]);
  const a = L * 0.17, b = L * 0.83, f0 = 1.45, f1 = H - 3.35, g = L / 9;
  if (lod < 2) {
    paint(J, 1); for (let i = 1; i < 9; i++) k.wall('paint', i * g - 0.012, i * g + 0.012, 0, H - 2.6, 0.005); for (let y = f0; y < H - 0.3; y += g) k.wall('paint', 0, L, y - 0.012, y + 0.012, 0.005);
    // the middle field: upright strips between two plain margins
    paint(W, 0.9); for (let i = 0; i < 12; i++) { const s = a + ((i + 0.5) * (b - a)) / 12; k.box('limestone_smooth', s - 0.1, s + 0.1, f0, f1, 0, 0.07, ['back'], 1, 0.8); }
    for (const [y, p] of [[f1, 0.1], [f1 + 0.13, 0.17], [f1 + 0.26, 0.24]] as const) { paint(W, 1); k.box('limestone_smooth', a - 0.15, b + 0.15, y, y + 0.1, 0, p, ['back'], 1, 0.45); }
    paint([0.3, 0.21, 0.08], 1); for (const q of [0.3, 0.5, 0.7]) k.lathe('roofkit', [L * q, H - 2.65, 0], [0, 0, 1], [[0.17, 0], [0.17, 0.05], [0.09, 0.11], [0, 0.12]], 12, [false, false]);
    streaks(c, H - 0.05, 5, 0.09);
  }
  paint([0.36, 0.25, 0.09], 1); { const name = 'FLEETSHOE', f = k.f, q = Math.min(1, (L - 1.1) / lettersWidth(name, 1.35, 0.14)); k.f = { ...f, ox: f.ox + (f.tx * L) / 2, oz: f.oz + (f.tz * L) / 2, tx: f.tx * q, tz: f.tz * q }; letters(k, 'roofkit', name, 0, H - 2.15, 0.02, 1.35, 0.09, lod ? 2 : 0, 0.14); k.f = f; } coping(c, W);
} };

/** Nos. 130-132 (lot 62, built 1960): bands of green glass between pale metal uprights, five bays, a blank fascia over them */
const glass130: Real = { far: () => ({ c: [0.34, 0.37, 0.34], rows: 4, cols: 5, y0: 1.2, y1: 15.2 }), draw: (c) => {
  const { k, L, H, lod } = c, n = 5, e = 0.62, b = (L - 2 * e) / n, y0 = 1.3, top = H - 2.3, h = (top - y0) / 4, GR: V3 = [0.075, 0.125, 0.105];
  paint(onStone(0.47, 0.46, 0.42), 0.95); k.wall('limestone_smooth', 0, L, 0, y0); k.box('limestone_smooth', 0, L, top, H, 0, 0.05, ['back', 'top'], 1, 0.8); k.box('limestone_smooth', 0, L, top, top + 0.12, 0, 0.06, ['back'], 1, 0.4);
  for (const s of [0, L - e]) k.box('limestone_smooth', s, s + e, y0, top, 0, 0.18, ['back', 'top'], 1, 0.7);
  for (let f = 0; f < 4; f++) { const y = y0 + f * h; paint(GR, 0.9); k.wall('sash', e, L - e, y, y + 1.05, 0, [0.75, 0.75, 1, 1]); for (let i = 0; i < n; i++) lights(c, e + i * b, e + (i + 1) * b, y + 1.05, y + h, 2, -0.02 + 0.02, METAL, 0.3, y + 1.55); if (lod < 2) { paint(METAL, 1); k.box('paint', e, L - e, y + 0.98, y + 1.07, 0, 0.08, ['back', 'left', 'right']); k.box('paint', e, L - e, y - 0.04, y + 0.05, 0, 0.08, ['back', 'left', 'right']); } }
  paint(METAL, 1); for (let i = 1; i < n; i++) k.box('paint', e + i * b - 0.11, e + i * b + 0.11, y0, top, 0, 0.22, ['back', 'top', 'bottom'], 1, 0.7); streaks(c, top, 2, 0.062); coping(c);
} };

/** No. 136 (lot 65): pink paint on old brick, three windows a floor under curved heads, heavy dark sills. The second floor behind the shop signs: GUESS */
const pink136: Real = { far: () => ({ c: [0.38, 0.31, 0.27], rows: 4, cols: 3 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.4, 0.33, 0.288) /* measured on the picture: g/r 0.83, b/r 0.73 */, cs = at(L, 3, 0.35), y2 = 2.95, h = (H - y2 - 0.75) / 3, M: MatKey = 'brick_paint';
  paint(W, 0.9); storey(M, L, 0, y2, [{ c: L / 2, w: L - 1.3, n: 3, y0: 1.0, y1: 2.6 }], 0.16, { lit: 0.4 });
  for (let f = 0; f < 3; f++) { const y = y2 + f * h, tall = f === 2 ? 1.5 : 2.0, gs = sq(cs, 1.12, y + 0.62, y + 0.62 + tall); paint(W, 0.96); storey(M, L, y, f === 2 ? H : y + h, gs, 0.18, { lit: 0.25, blinds: 0.6 });
    for (const g of gs) { paint(onPaint(0.34, 0.265, 0.23), 1); segment(c, M, g, 0.2, 0.09); if (lod < 2) { paint([0.09, 0.08, 0.075], 1); k.box('paint', g.c - 0.72, g.c + 0.72, g.y0 - 0.2, g.y0, 0, 0.2, ['back'], 1, 0.4); } } }
  streaks(c, H, 1.6, 0.012); coping(c, W);
} };

/** No. 138 (lot 66): a dark painted front of the 1880s, a row of narrow lights under one heavy head on every floor, a deep bracketed cornice */
const dark138: Real = { out: 0.75, far: () => ({ c: [0.1, 0.09, 0.08], rows: 4, cols: 5, y1: 11 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.095, 0.082, 0.07), T: V3 = [0.075, 0.065, 0.056], top = H - 1.25, h = (top - 0.2) / 4, M: MatKey = 'brick_paint';
  for (let f = 0; f < 4; f++) { const y = 0.2 + f * h, y1 = f === 3 ? top : y + h, a = f ? y + 0.55 : 1.05, g: Group[] = f % 3 === 0 ? [{ c: L / 2, w: L - 1.2, n: 5, y0: a, y1: y + h - 0.55 }] : at(L, 3, 0.45).map((s) => ({ c: s, w: 1.75, n: 2, y0: a, y1: y + h - 0.55 }));
    paint(W, 0.95); storey(M, L, f ? y : 0, y1, g, 0.2, { lit: 0.25, mull: 'paint' });
    if (lod < 2) { paint(T, 1); k.box('paint', 0.25, L - 0.25, y + h - 0.5, y + h - 0.22, 0, 0.2, ['back'], 1, 0.4); k.box('paint', 0.18, L - 0.18, y + h - 0.22, y + h - 0.1, 0, 0.32, ['back'], 1, 0.4); if (f) k.box('paint', 0.25, L - 0.25, a - 0.16, a, 0, 0.14, ['back'], 1, 0.5); for (const s of [0, L - 0.32]) k.box('paint', s, s + 0.32, y, y + h - 0.5, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.8); } }
  bracketed(c, 1.25, 0.75, T, 0.85);
} };

/** No. 140 (lot 67): plain gray paint, three arched top windows in pale surrounds under a dark cornice. The floors a painted board hid later: GUESS, plain windows */
const arches140: Real = { out: 0.6, far: () => ({ c: [0.14, 0.138, 0.13], rows: 4, cols: 3, y1: 11 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.14, 0.138, 0.13), P: V3 = [0.42, 0.38, 0.3], M: MatKey = 'brick_paint', cs = at(L, 3, 0.5), top = H - 1.05, y3 = top - 3.0, h = y3 / 3;
  for (let f = 0; f < 3; f++) { const y = f * h, gs = f ? sq(cs, 1.05, y + 0.75, y + h - 0.65) : [{ c: L / 2, w: L - 1.6, n: 3, y0: 1.05, y1: h - 0.45 }]; paint(W, 0.95); storey(M, L, y, y + h, gs, 0.18, { lit: 0.3, blinds: 0.5 });
    if (lod < 2 && f) for (const g of gs) { paint(P, 1); k.box('paint', g.c - 0.68, g.c + 0.68, g.y1, g.y1 + 0.22, 0, 0.09, ['back'], 1, 0.5); k.box('paint', g.c - 0.68, g.c + 0.68, g.y0 - 0.16, g.y0, 0, 0.13, ['back'], 1, 0.5); } }
  const gs = cs.map((s): Group => ({ c: s, w: 1.15, n: 1, y0: y3 + 0.55, y1: top - 0.45, arch: true })); paint(W, 0.95); storey(M, L, y3, top, gs, 0.2, { lit: 0.3 });
  for (const g of gs) { paint(P, 1); archRing(g, 'paint', 0.2, 0.09); if (lod < 2) { for (const s of [-1, 1]) { const q = g.c + s * 0.675; k.box('paint', q - 0.1, q + 0.1, g.y0, g.y1 - 0.575, 0, 0.09, ['back', 'top'], 1, 0.7); } k.box('paint', g.c - 0.85, g.c + 0.85, g.y0 - 0.16, g.y0, 0, 0.14, ['back'], 1, 0.5); } }
  bracketed(c, 1.05, 0.6, [0.05, 0.052, 0.058]);
} };

/** No. 144 (lot 69): gray paint, three windows a floor, a bare flat top. Nos. 146-150 (lot 70): a concrete-framed loft through to W 33rd, nine open bays and
 *  three floors over the shops there. Its W 34th St side has no picture: GUESS, the same frame. */
const FRAME = onPaint(0.4, 0.375, 0.325);
function frameLoft(c: C, n: number) {
  const { k, L, H, lod } = c, top = H - 1.15, h = top / 3, b = L / n, M: MatKey = 'brick_paint', B: V3 = [0.05, 0.05, 0.048];
  for (let f = 0; f < 3; f++) { const y = f * h, a = y + 1.15, e = y + h - 0.5; paint(FRAME, 0.9); 
    storey(M, L, y, y + h, Array.from({ length: n }, (_, i) => ({ c: (i + 0.5) * b, w: b - 0.62, n: 3, y0: a, y1: e })), 0.38, { lit: 0.2, blinds: 0.45, mull: 'paint' });
    if (lod < 2) for (let i = 0; i < n; i++) { const s0 = i * b + 0.31, s1 = (i + 1) * b - 0.31; paint(FRAME, 1); k.box(M, s0, s1, a - 0.2, a, 0, 0.16, ['back'], 1, 0.4); paint(B, 1); k.box('paint', s0, s1, e - 0.85, e - 0.77, -0.36, -0.3, ['back', 'left', 'right']); } }
  paint(FRAME, 1); k.wall(M, 0, L, top, H); if (lod < 2) { k.box(M, 0, L, top, top + 0.2, 0, 0.14, ['back'], 1, 0.4); for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.24, Math.max(0.24, i * b)); k.box(M, s - 0.24, s + 0.24, 0, H + 0.35, 0, 0.24, ['back', 'bottom'], 1, 0.8); } } streaks(c, H, 1.1, 0.012); coping(c, FRAME);
}
const loft144: Real = {
  faces: [{ a: [-514.73, -892.76], b: [-523.63, -892.75] }, { a: [-523.63, -892.75], b: [-537.61, -892.73] }, { a: [-552.27, -832.78], b: [-514.47, -832.82] }],
  shops: [{ a: [-514.73, -892.76], b: [-519.8, -892.75], kind: 'street', shopBay: 5, margin: 0.3, doors: [{ s: 2.5, w: 1 }] }],
  far: (i) => (i ? { c: [0.33, 0.31, 0.27], rows: 3, cols: i === 1 ? 6 : 18, y1: 13.4 } : { c: [0.33, 0.32, 0.3], rows: 4, cols: 3, y1: 13.6 }),
  draw: (c) => {
    if (c.i) { frameLoft(c, c.i === 1 ? 3 : 9); return; }
    const { k, L, H } = c, W = onPaint(0.36, 0.345, 0.31), cs = at(L, 3, 0.7), h = (H - 1.1) / 4, M: MatKey = 'brick_paint';
    for (let f = 0; f < 4; f++) { const y = f * h, gs = sq(cs, 1.05, y + (f ? 0.7 : 1.1), y + h - (f === 3 ? 1.1 : 0.55)); paint(W, 0.94); storey(M, L, y, f === 3 ? H : y + h, gs, 0.18, { lit: 0.25, blinds: 0.6, sill: 'stone' }); for (const g of gs) { paint(onPaint(0.3, 0.28, 0.25), 1); segment(c, M, g, 0.16, 0.04); } }
    streaks(c, H, 2.4, 0.012); coping(c, W); void k;
  } };

/** Nos. 152-154 (lots 72 and 73): three storeys of about 1930, smooth pale bands and long groups of windows, gray piers on the top floor */
const bands152: Real = { far: () => ({ c: [0.38, 0.36, 0.32], rows: 2, cols: 6, y1: 6.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onStone(0.43, 0.41, 0.36), M: MatKey = 'limestone_smooth', cs = at(L, 3, 0.25), y1 = H * 0.52; const gs = (a: number, b: number, w: number) => cs.map((s): Group => ({ c: s, w, n: 2, y0: a, y1: b }));
  paint(W, 0.95); storey(M, L, 0, y1, gs(1.15, y1 - 0.75, 3.05), 0.12, { lit: 0.4, blinds: 0.3, mull: 'paint' }); storey(M, L, y1, H, gs(y1 + 0.7, y1 + 2.15, 2.5), 0.12, { lit: 0.3, blinds: 0.4, mull: 'paint' });
  if (lod < 2) { paint(W, 1); k.box(M, 0, L, y1 - 0.62, y1 + 0.05, 0, 0.09, ['back'], 1, 0.5); k.box(M, 0, L, 1.0, 1.15, 0, 0.09, ['back'], 1, 0.5); paint(onStone(0.24, 0.23, 0.21), 1); for (const s of [L / 3, (2 * L) / 3]) k.wall(M, s - 0.42, s + 0.42, y1 + 0.05, H, 0.012); paint(onStone(0.27, 0.26, 0.23), 1); for (const s of cs) k.wall(M, s - 1.25, s + 1.25, y1 + 2.15, H, 0.008); }
  streaks(c, H, 1.8, 0.02); coping(c, W);
} };

/** Nos. 108-110 (lot 49, 1903): twelve storeys in dark sooty stone: two open show floors, then six framed windows a floor in tight rows between plain end piers */
const loft108: Real = { out: 0.8, far: () => ({ c: [0.18, 0.16, 0.135], rows: 11, cols: 6, y1: 39.4 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.2, 0.175, 0.145), F = onBuff(0.26, 0.23, 0.19), M: MatKey = 'terracotta_buff', top = H - 1.7, y2 = 7.8, h = (top - y2) / 9, e = 1.05, b = (L - 2 * e) / 6;
  for (const f of [0, 1]) { paint(W, 0.95); storey(M, L, f * 3.9, (f + 1) * 3.9, at(L, 3, 0.75).map((s) => ({ c: s, w: 3.4, n: 3, y0: f * 3.9 + (f ? 0.65 : 1.15), y1: f * 3.9 + 3.35 })), 0.3, { lit: 0.4, mull: 'paint' }); if (lod < 2) { paint(F, 1); k.box(M, 0, L, f * 3.9 + 3.6, f * 3.9 + 3.9, 0, f ? 0.4 : 0.14, ['back'], 1, 0.4); for (const s of [0, L - 0.7]) k.box(M, s, s + 0.7, f * 3.9, f * 3.9 + 3.6, 0, 0.18, ['back', 'top', 'bottom'], 1, 0.8); } }
  for (let f = 0; f < 9; f++) { const y = y2 + f * h, gs: Group[] = Array.from({ length: 6 }, (_, i) => ({ c: e + (i + 0.5) * b, w: 1.12, n: 1, y0: y + 0.72, y1: y + h - 0.62 })); paint(W, 0.95); storey(M, L, y, y + h, gs, 0.26, { lit: 0.25, blinds: 0.5 });
    if (lod < 2) { paint(F, 1); for (const g of gs) { k.box(M, g.c - 0.74, g.c + 0.74, g.y1, g.y1 + 0.26, 0, 0.12, ['back'], 1, 0.4); k.box(M, g.c - 0.74, g.c + 0.74, g.y0 - 0.2, g.y0, 0, 0.17, ['back'], 1, 0.4); if (lod === 0) for (const q of [-0.65, 0.65]) k.box(M, g.c + q - 0.09, g.c + q + 0.09, g.y0, g.y1, 0, 0.08, ['back', 'top', 'bottom'], 1, 0.7); } if (f === 6) k.box(M, 0, L, y - 0.1, y + 0.2, 0, 0.3, ['back'], 1, 0.4); } }
  bracketed(c, 1.7, 0.8, [0.15, 0.13, 0.105], 1.0); streaks(c, top, 5, 0.012);
} };

/** No. 112-122 (lot 53, 1954): close upright fins of pale metal over dark glass, a blank pale band over the shops */
export const fins112 = (ground: boolean): Real => ({ far: () => ({ c: [0.2, 0.2, 0.19], rows: 10, cols: 12, y0: ground ? 2.6 : 0 }), draw: (c) => {
  const { k, L, H, lod } = c, y0 = ground ? 2.7 : 0, top = H - 0.9, n = Math.max(1, Math.round((top - y0) / 3.66)), h = (top - y0) / n, m = Math.max(2, Math.round(L / 1.42)), b = L / m, G: V3 = [0.06, 0.066, 0.068], P = onStone(0.5, 0.48, 0.43), st = 4;
  if (ground) { paint(P, 1); k.box('limestone_smooth', 0, L, 0, y0, 0, 0.1, ['back', 'top'], 1, 0.9); k.box('limestone_smooth', 0, L, y0 - 0.02, y0 + 0.12, 0, 0.46, ['back'], 1, 0.4); if (lod < 2) { paint([0.2, 0.19, 0.17], 1); for (let s = 2.84; s < L; s += 2.84) k.wall('paint', s - 0.01, s + 0.01, 0, y0 - 0.02, 0.105); streaks(c, y0 - 0.03, 2, 0.11); } }
  for (let f = 0; f < n; f++) { const y = y0 + f * h, on = c.rnd() < 0.25; paint(G, 0.9); k.wall('sash', 0, L, y, y + 1.0, 0, [0.8, 0.8, 1, 1]); for (let i = 0; i < m; i += st) { const e = Math.min(m, i + st); lights({ ...c, lod: 2 }, i * b, e * b, y + 1.0, y + h, 1, 0, G, on ? 0.8 : 0.08); } if (lod < 2) { paint([0.13, 0.13, 0.13], 1); k.box('paint', 0, L, y + 0.95, y + 1.04, 0, 0.06, ['back', 'left', 'right']); } }
  paint(METAL, 1); if (lod === 2) for (let i = 0; i <= m; i += 2) k.wall('paint', Math.max(0, i * b - 0.16), Math.min(L, i * b + 0.16), y0, top, 0.03); else for (let i = 0; i <= m; i++) { const s = Math.min(L - 0.07, Math.max(0.07, i * b)); k.box('paint', s - 0.07, s + 0.07, y0, top, 0, 0.42, ['back', 'top', 'bottom'], 1, 0.85); }
  paint(P, 1); k.box('limestone_smooth', 0, L, top, H + 0.15, -0.35, 0.46, [], 1, 0.4);
} });

/** The Seventh Avenue corner: 439 Seventh (lot 79), a low white-painted house with a dark sign band; 433-435 (lot 80), six storeys of 1888, wide groups of windows
 *  between dark brick piers under a big cornice. The low house ran about 12 m along W 34th and 8 m along Seventh, two thirds as high as the
 *  loft, which comes out on W 34th beside it with one bay (June 1951, building research 2: 809.json). Its walls were blank in 1951 and had a few windows in the 1980s: few here */
const low439: Real = { far: (i) => ({ c: [0.5, 0.49, 0.45], rows: 1, cols: i ? 3 : 8, y0: 3.4, y1: 7 }), draw: (c) => {
    const { k, L, H, lod, i } = c, W = onPaint(0.52, 0.505, 0.46), M: MatKey = 'brick_paint', cs = i ? [L * 0.68] : [L * 0.22, L * 0.62];
    paint([0.05, 0.045, 0.042], 1); const e0 = i ? -0.12 : 0, e1 = i ? L : L + 0.12; k.box('roofkit', e0, e1, 0, 3.05, 0, 0.12, ['back'], 1, 0.7); { const t = i ? 'DRUGS' : 'CUT RATE DRUGS', h = Math.min(1.25, (1.25 * (L - (i ? 1.4 : 3.6))) / lettersWidth(t, 1.25, 0.14)); paint([0.62, 0.59, 0.5], 1); letters(k, 'roofkit', t, L / 2, 0.95, 0.125, h, 0.07, lod ? 2 : 0, 0.14); } paint(W, 0.95); k.wall(M, 0, L, 0, 3.4); storey(M, L, 3.4, H, cs.map((s) => ({ c: s, w: 1.9, n: 2, y0: 4.5, y1: 6.4 })), 0.18, { lit: 0.3, mull: 'paint', sill: M });
    if (lod < 2) { paint([0.36, 0.26, 0.1], 1); k.box('paint', i ? -0.17 : 0, i ? L : L + 0.17, 2.98, 3.08, 0, 0.17, ['back'], 1, 0.5); paint(W, 1); k.box(M, 0, L, H - 0.75, H - 0.55, 0, 0.12, ['back'], 1, 0.5); } streaks(c, H - 0.1, 2.6, 0.012); coping(c, onStone(0.44, 0.425, 0.39));
  } };
/** Nos. 425 and 427 Seventh (lot 3): 427 dark and old, wide three-part windows on two floors under a small cornice; 425 a blank white front with one strip of
 *  windows low down (whether the white front was up by 1974: GUESS) */
const dark427: Real = { out: 0.35, far: () => ({ c: [0.075, 0.068, 0.06], rows: 2, cols: 3, y1: 6.9 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.075, 0.066, 0.058), T: V3 = [0.06, 0.054, 0.048], top = H - 0.8, h = top / 2; for (let f = 0; f < 2; f++) { const y = f * h; paint(W, 0.95); storey('brick_paint', L, y, y + h, [{ c: L / 2, w: L - 1.1, n: 3, y0: y + (f ? 0.8 : 1.1), y1: y + h - 0.45 }], 0.2, { lit: 0.4, blinds: 0.4, mull: 'paint' }); if (lod < 2) { paint(T, 1); k.box('paint', 0.3, L - 0.3, y + h - 0.4, y + h - 0.22, 0, 0.16, ['back'], 1, 0.4); } }
  bracketed(c, 0.8, 0.35, T, 0.7); } };
const white425: Real = { far: () => ({ c: [0.52, 0.51, 0.48] }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.55, 0.545, 0.52], g = 0.35; paint(W, 0.96); k.wall('paint', 0, L, 0, 1.2); k.wall('paint', 0, L, 2.75, H, 0, [0.9, 0.9, 1, 1]); lights(c, g, L - g, 1.2, 2.75, 6, 0, [0.12, 0.12, 0.12], 0.7); paint(W, 1); for (const s of [0, L - g]) k.box('paint', s, s + g, 0, H, 0, 0.14, ['back', 'top', 'bottom'], 1, 0.8);
  if (lod < 2) { k.box('paint', g, L - g, 2.7, 2.85, 0, 0.1, ['back', 'left', 'right'], 1, 0.5); k.box('paint', g, L - g, 1.1, 1.22, 0, 0.1, ['back', 'left', 'right'], 1, 0.5); k.box('paint', g, L - g, H - 0.35, H, 0, 0.14, ['back', 'left', 'right'], 1, 0.5); paint([0.33, 0.33, 0.31], 1); for (let y = 3.5; y < H - 0.5; y += 0.62) k.wall('paint', g, L - g, y - 0.008, y + 0.008, 0.005); streaks({ ...c }, H - 0.36, 2.2, 0.01); }
  coping(c, W); } };

/** 421-423 Seventh (lot 1, 1926): fourteen storeys of tan brick: three with windows from pier to pier, then paired windows in shallow panels, a plain stone crown */
const tan421: Real = { out: 0.3, far: (i) => ({ c: [0.33, 0.27, 0.2], rows: 13, cols: i ? 16 : 6, y1: 50 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.35, 0.275, 0.2), S = onStone(0.4, 0.36, 0.29), M: MatKey = 'terracotta_buff', n = L < 15 ? 3 : 8, e = 0.35, b = (L - 2 * e) / n, y3 = 12.3, top = H - 1.7, h = (top - y3) / 10, R: V3 = [0.16, 0.07, 0.045];
  for (let f = 0; f < 3; f++) { const y = f * 4.1; paint(W, 0.95); storey(M, L, y, y + 4.1, Array.from({ length: n }, (_, q) => ({ c: e + (q + 0.5) * b, w: b - 0.75, n: 3, y0: y + (f ? 0.75 : 1.1), y1: y + 3.55 })), 0.28, { lit: 0.35, blinds: 0.35, mull: 'paint' }); if (lod < 2) { paint(R, 1); for (let q = 0; q < n; q++) k.box('paint', e + q * b + 0.38, e + (q + 1) * b - 0.38, y + 2.72, y + 2.8, -0.26, -0.18, ['back', 'left', 'right']); } }
  paint(S, 1); if (lod < 2) k.box('limestone_smooth', 0, L, y3 - 0.4, y3, 0, 0.3, ['back'], 1, 0.4);
  for (let f = 0; f < 10; f++) { const y = y3 + f * h, gs = Array.from({ length: n }, (_, q): Group => ({ c: e + (q + 0.5) * b, w: Math.min(2.5, b - 1.1), n: 2, y0: y + 0.8, y1: y + h - 0.7 })); paint(W, 0.95); storey(M, L, y, y + h, gs, 0.22, { lit: 0.25, blinds: 0.5, sill: lod === 0 ? 'stone' : null }); }
  if (lod < 2) for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.3, Math.max(0.3, e + q * b)); paint(W, 1); k.box(M, s - 0.3, s + 0.3, 0, y3 - 0.4, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.8); k.box(M, s - 0.3, s + 0.3, y3, top, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.8); }
  paint(S, 0.95); k.wall('limestone_smooth', 0, L, top, H); if (lod < 2) { k.box('limestone_smooth', 0, L, top, top + 0.25, 0, 0.2, ['back'], 1, 0.4); k.box('limestone_smooth', 0, L, H - 0.3, H, 0, 0.3, ['back'], 1, 0.4); streaks(c, top, 6, 0.012); } coping(c, S);
} };

/** 433-435 Seventh (920169), the loft beside it. A library
 *  photograph of June 1951 (oldnyc.org 1558473, read by building research 2): the corner box as low, sign walls with hardly a window; the loft three bays of
 *  grouped dark windows, the middle one widest, between four piers from the shops to the roof edge, five rows. Pale piers in 1951, brown in the 1980s: brown */
const loft433: Real = { out: 0.85, far: () => ({ c: [0.14, 0.1, 0.085], rows: 5, cols: 7, y1: 15 }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.42, 0.44, 0.52], M: MatKey = 'brick', T: V3 = [0.075, 0.055, 0.047], e = 0.3, S = L - 2 * e, arm = c.i === 0 /* the arm on W 34th: one bay, a pier at each end */, E = (arm ? [0, 1] : [0, 0.3, 0.7, 1]).map((q) => e + q * S), B = E.slice(1).map((_, q) => q), top = H - 1.5, h = top / 5;
  for (let f = 0; f < 5; f++) { const y = f * h; paint(W, 0.95); storey(M, L, y, y + h, B.map((q): Group => ({ c: (E[q] + E[q + 1]) / 2, w: E[q + 1] - E[q] - 0.62, n: arm ? 7 : q === 1 ? 4 : 3, y0: y + (f ? 0.6 : 1.1), y1: y + h - 0.42 })), 0.38, { lit: 0.28, blinds: 0, mull: 'paint', hang: loftPane(k) });
    if (lod < 2) { paint(T, 1); for (const q of B) k.box('paint', E[q] + 0.31, E[q + 1] - 0.31, y + h - 1.05, y + h - 0.95, -0.3, -0.22, ['back', 'left', 'right']); k.box('paint', 0, L, y + h - 0.36, y + h - 0.08, 0, 0.13, ['back'], 1, 0.45); } }
  if (lod < 2) for (const q of E) { const s = Math.min(L - 0.28, Math.max(0.28, q)); paint(W, 1); k.box(M, s - 0.28, s + 0.28, 0, top, 0, 0.24, ['back', 'top', 'bottom'], 1, 0.8); brickTones(k, lod, M, W, [[s - 0.28, s + 0.28, 0, top, 0.24]], 1.3); }
  for (let f = 0; f <= 5; f++) { const y = f * h; for (const q of B) { const a = E[q] + 0.31, b = E[q + 1] - 0.31, lo = f ? y - 0.05 : 0.05, hi = f === 5 ? H - 1.5 : y + (f ? 0.6 : 1.1); if (hi - lo > 0.3) brickTones(k, lod, M, W, [[a, b, lo, hi, 0]], 1.2); runs(a, b, y + (f ? 0.6 : 1.1) - 0.02, 0.9, 0.012, 0.8); runs(a, b, y + h - 0.36, 0.5, 0.014, 0.7); } }
  streaks(c, top, 4, 0.016); bracketed(c, 1.5, 0.85, T, 0.9);
} };

/** the low west wing of 112 W 34th beside No. 124 (1954 by the records): one smooth pale frame round the whole front, inside it large panes in three wide panels, dark green glass, pale
 *  blinds; no brick, no single windows (left edge of the city's photograph of block 809 lot 59, 1983 to 1988; read by building research 2). How the panes are cut is a GUESS */
const wing112: Real = { out: 0.2, far: () => ({ c: [0.44, 0.43, 0.39], rows: 3, cols: 3, y0: 0.8 }), draw: (c) => {
  const { k, L, H, lod } = c, P = onStone(0.5, 0.485, 0.44), e = 0.42, y0 = 0.55, y1 = H - 0.95, h = (y1 - y0) / 3, w = (L - 2 * e) / 3, D: V3 = [0.07, 0.078, 0.07];
  paint(P, 1); k.wall('limestone_smooth', 0, L, 0, y0); k.wall('limestone_smooth', 0, L, y1, H); for (const [a, b] of [[0, e], [L - e, L]]) k.wall('limestone_smooth', a, b, y0, y1);
  paint(P, 0.7); const S = -0.24; k.poly('limestone_smooth', [[e, y0, S], [e, y0, 0], [L - e, y0, 0], [L - e, y0, S]], [0, 1, 0]); k.poly('limestone_smooth', [[e, y1, 0], [e, y1, S], [L - e, y1, S], [L - e, y1, 0]], [0, -1, 0], 0.5); k.poly('limestone_smooth', [[e, y0, 0], [e, y0, S], [e, y1, S], [e, y1, 0]], [1, 0, 0], 0.7); k.poly('limestone_smooth', [[L - e, y0, S], [L - e, y0, 0], [L - e, y1, 0], [L - e, y1, S]], [-1, 0, 0], 0.7);
  if (lod < 2) { paint(P, 1); for (const [a, b, y, z] of [[0, L, 0, 0.16], [0, L, H - 0.16, H]]) k.box('limestone_smooth', a, b, y, z, 0, 0.1, ['back'], 1, 0.6); for (const s of [0, L - 0.16]) k.box('limestone_smooth', s, s + 0.16, 0.16, H - 0.16, 0, 0.1, ['back', 'top', 'bottom'], 1, 0.8); } // the frame's own thin edge
  for (let f = 0; f < 3; f++) { const y = y0 + f * h; paint([0.055, 0.085, 0.07], 1); k.wall('paint', e, L - e, y, y + 0.72, S); for (let q = 0; q < 3; q++) lights(c, e + q * w + 0.05, e + (q + 1) * w - 0.05, y + 0.72, y + h, 2, S, D, 0.3); if (lod < 2) { paint(D, 1); k.box('paint', e, L - e, y + 0.68, y + 0.76, S, S + 0.05, ['back', 'left', 'right'], 1, 0.7); if (f) k.box('paint', e, L - e, y - 0.04, y + 0.04, S, S + 0.05, ['back', 'left', 'right'], 1, 0.7); } }
  if (lod < 2) { paint(D, 1); for (let q = 0; q <= 3; q++) { const s = Math.min(L - e - 0.05, Math.max(e + 0.05, e + q * w)); k.box('paint', s - 0.05, s + 0.05, y0, y1, S, S + 0.09, ['back', 'top', 'bottom'], 1, 0.8); } }
  streaks(c, y1, 2, 0.012); coping(c, P);
} };
export const REAL34: Record<number, Real> = { 5341: wing112, 2148: loft108, 603: shoe, 547: glass130, 1323: pink136, 610: dark138, 2529: arches140, 1958: loft144, 1607: bands152, 920170: low439, 920169: loft433, 2000: dark427, 3066: white425, 3505: tan421 };
