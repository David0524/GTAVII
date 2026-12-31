/**
 * Fifteen more fronts the row kit had drawn as old brick houses with fire escapes, after the city's tax photographs of 1983 to 1988, looked at directly (80snyc.bdon.org), and building
 * research 2's records: W 34th Nos. 124, 142, 211, 323-331 and 365, Seventh Avenue Nos. 429, 431 and 460, the corner of Ninth and W 34th, Pennsylvania Station's power house on
 * W 31st, the Printing Crafts Building at 461 Eighth, 414 Eighth, 458 Seventh, 321 W 33rd and 260 W 35th. One side of the date only (grade C) save the power house (B): that a covering of the 1960s was up by 1974 is a GUESS wherever it says so.
 */
import type { MatKey } from '../kit';
import { letters, lettersWidth } from '../props';
import { paint, storey, type Group } from './mercys';
import { foot, upright } from './ninth34';
import { at, bracketed, coping, lights, onBuff, onPaint, onStone, sq, streaks, type C, type Real } from './real34';

type V3 = [number, number, number];
const BU: MatKey = 'terracotta_buff', LS: MatKey = 'limestone_smooth', BR: MatKey = 'brick', BP: MatKey = 'brick_paint', DARK: V3 = [0.06, 0.057, 0.053];
const rect = (k: C['k'], m: MatKey, s0: number, s1: number, y0: number, y1: number, d: number) => { k.wall(m, s0, s1, y0, y1, d); };

/** 124 W 34th: a blank wall of pale square tiles in a thin frame, a strip of three small windows under it, a gray sign panel (the tiles' year: GUESS) */
const tiles124: Real = { far: () => ({ c: [0.43, 0.42, 0.385] }), draw: (c) => {
  const { k, L, H, lod, rnd } = c, P = onStone(0.45, 0.435, 0.385), y1 = 1.5, y2 = 3.75, e = 0.3; paint([0.3, 0.295, 0.28], 1); k.wall('paint', 0, L, 0, y1); paint(P, 0.92); storey(LS, L, y1, y2, sq([0.2, 0.5, 0.8].map((q) => q * L), 1.0, y1 + 0.55, y2 - 0.25), 0.16, { lit: 0.35, blinds: 0.4, mull: 'paint' });
  const n = lod === 2 ? 1 : lod ? 6 : 13, w = (L - 2 * e) / n, r = Math.max(1, Math.round((H - y2 - e) / w)), h = (H - y2 - e) / r; // each row of tiles a shade of its own
  if (lod === 2) { paint(P, 0.96); k.wall(LS, 0, L, y2, H); } else { for (const [a, b] of [[0, e], [L - e, L]]) { paint(onStone(0.52, 0.505, 0.455), 1); k.box(LS, a, b, y2, H, 0, 0.09, ['back'], 1, 0.7); } paint(onStone(0.52, 0.505, 0.455), 1); k.box(LS, e, L - e, H - e, H, 0, 0.09, ['back'], 1, 0.6);
    for (let i = 0; i < r; i++) for (let j = 0; j < n; j++) { const v = 0.93 + rnd() * 0.12; paint([P[0] * v, P[1] * v, P[2] * v], 0.97); k.wall(LS, e + j * w, e + (j + 1) * w, y2 + i * h, y2 + (i + 1) * h); } if (!lod) { paint([0.2, 0.195, 0.18], 1); for (let j = 1; j < n; j++) k.wall('paint', e + j * w - 0.012, e + j * w + 0.012, y2, H - e, 0.004); for (let i = 1; i < r; i++) k.wall('paint', e, L - e, y2 + i * h - 0.012, y2 + i * h + 0.012, 0.005); } }
  if (lod < 2) { paint([0.42, 0.41, 0.38], 1); k.box('paint', 0, L, y1 - 0.12, y1 + 0.06, 0, 0.14, ['back'], 1, 0.5); } streaks(c, H - e, 3.5, 0.012); coping(c, onStone(0.45, 0.435, 0.385));
} };
/** 142 W 34th: a glass shop front two storeys high in a bright metal frame, a blank wall of tan brick over it with big slanted letters (a trade, not the store's name; the front's year: GUESS) */
const blank142: Real = { out: 0.3, far: () => ({ c: [0.3, 0.235, 0.15] }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.315, 0.25, 0.16), M: V3 = [0.42, 0.42, 0.4], y1 = 3.4; paint(M, 1); k.wall('paint', 0, 0.3, 0, y1 + 0.4); k.wall('paint', L - 0.3, L, 0, y1 + 0.4); k.wall('paint', 0.3, L - 0.3, 0, 0.95); k.wall('paint', 0.3, L - 0.3, y1, y1 + 0.4);
  lights(c, 0.3, L - 0.3, 0.95, y1, 4, 0, M, 0.9); paint(W, 0.95); k.wall(BU, 0, L, y1 + 0.4, H); if (lod < 2) { paint(M, 1); k.box('paint', 0, L, y1 + 0.32, y1 + 0.48, 0, 0.28, ['back'], 1, 0.4); }
  if (lod < 2) { const t = 'NOTIONS', h = Math.min(1.55, (L - 1.5) / lettersWidth(t, 1, 0.1)); paint([0.6, 0.585, 0.53], 1); [...t].forEach((ch, i) => letters(k, 'roofkit', ch, L / 2 + (i - (t.length - 1) / 2) * ((L - 1.3) / t.length), y1 + 1.2 + i * 0.13, 0.16, h, 0.12, lod)); }
  streaks(c, H, 4, 0.012); coping(c, [0.36, 0.35, 0.33]);
} };
/** 429 Seventh (built 1972 by the city's data): a plain dark front, a red board as wide as the house on it */
const dark429: Real = { out: 0.4, noBlade: true, far: () => ({ c: [0.075, 0.066, 0.06] }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.17, 0.185, 0.21]; paint(W, 0.95); k.wall(BR, 0, L, 0, H); paint([0.36, 0.03, 0.022], 1); k.box('roofkit', 0.2, L - 0.2, 0.15, 2.0, 0, 0.32, ['back'], 1, 0.6); if (lod < 2) { const t = 'HAMBURGERS', h = Math.min(0.85, (L - 1) / lettersWidth(t, 1, 0.1)); paint([1, 0.82, 0.42], 1); letters(k, 'globe', t, L / 2, 1.08 - h / 2, 0.33, h, 0.04, lod, 0.1);
    paint([0.05, 0.047, 0.043], 1); for (const s of [0.33, 0.66]) k.wall('paint', s * L - 0.02, s * L + 0.02, 2.2, H - 0.2, 0.004); } streaks(c, H, 2, 0.012); coping(c, DARK);
} };
/** 431 Seventh: glass and white panels between two white posts: a wide window, flat panels in rows over it. A three-storey old house stood here in 1951; the new front's year: GUESS */
const panels431: Real = { out: 0.3, far: () => ({ c: [0.45, 0.45, 0.43], rows: 1, cols: 3, y0: 0.6, y1: 3 }), draw: (c) => {
  const { k, L, H, lod } = c, P: V3 = [0.54, 0.54, 0.515], y0 = 0.45, y1 = Math.min(3.1, H - 2.2), e = 0.35; paint(P, 0.95); k.wall('paint', 0, L, 0, y0); k.wall('paint', 0, e, y0, y1); k.wall('paint', L - e, L, y0, y1); k.wall('paint', 0, L, y1, H); lights(c, e, L - e, y0, y1, 5, 0, [0.2, 0.2, 0.195], 0.5);
  if (lod < 2) { paint([0.62, 0.62, 0.595], 1); for (const s of [0, L * 0.62, L - 0.34]) k.box('paint', s, s + 0.34, 0, H, 0, 0.22, ['back', 'top', 'bottom'], 1, 0.85); paint([0.17, 0.17, 0.165], 1); const r = Math.round((H - y1) / 0.75); for (let i = 0; i < r; i++) k.wall('paint', 0.34, L - 0.34, y1 + (i * (H - y1)) / r - 0.012, y1 + (i * (H - y1)) / r + 0.012, 0.005); for (const q of [0.22, 0.44, 0.81]) k.wall('paint', q * L - 0.012, q * L + 0.012, y1, H, 0.005); }
  streaks(c, H, 2, 0.012); coping(c, P);
} };
/** 211 W 34th: a narrow dark front, wide metal windows on both floors, a pale panel under the roof line, a yellow box sign */
const wines211: Real = { out: 0.3, far: () => ({ c: [0.085, 0.08, 0.075], rows: 2, cols: 3, y1: 6 }), draw: (c) => {
  const { k, L, H, lod } = c, top = H - 1.5, h = top / 2; paint(DARK, 1); k.wall('paint', 0, L, 0, 0.75); for (const f of [0, 1]) { const y = f * h; paint(DARK, 1); if (f) k.wall('paint', 0, L, y - 0.5, y + 0.5); k.wall('paint', 0, 0.5, y + (f ? 0.5 : 0.75), y + h - 0.5); k.wall('paint', L - 0.5, L, y + (f ? 0.5 : 0.75), y + h - 0.5); lights(c, 0.5, L - 0.5, y + (f ? 0.5 : 0.75), y + h - 0.5, 3, 0, [0.16, 0.155, 0.145], 0.35, y + h - 1.0); }
  paint(DARK, 1); k.wall('paint', 0, L, top - 0.5, top); paint([0.3, 0.275, 0.22], 0.95); k.wall('paint', 0, L, top, H); if (lod < 2) { for (const s of [0, L - 0.42]) { paint([0.1, 0.095, 0.09], 1); k.box('paint', s, s + 0.42, 0, H, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.8); }
    paint([0.5, 0.36, 0.05], 1); k.box('roofkit', 0.55, 3.4, h - 0.55, h + 0.45, 0, 0.26, ['back'], 1, 0.7); paint([0.04, 0.04, 0.04], 1); letters(k, 'roofkit', 'WINES', 1.975, h - 0.4, 0.265, Math.min(0.68, 2.5 / lettersWidth('WINES', 1, 0.1)), 0.02, 2, 0.1); }
  streaks(c, H, 1.6, 0.012); coping(c, [0.3, 0.28, 0.24]);
} };
/** 460 Seventh, corner of W 35th: two more storeys of show windows between plain white bands */
const show460: Real = { out: 0.25, far: () => ({ c: [0.5, 0.49, 0.46], rows: 2, cols: 4, y1: 4.4 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.56, 0.55, 0.52), h = (H - 0.5) / 2, e = Math.min(0.5, L * 0.08); for (const f of [0, 1]) { const y = f * h, a = y + 0.5, b = y + h - 0.12; paint(W, 0.96); k.wall(BP, 0, L, y, a); k.wall(BP, 0, e, a, b); k.wall(BP, L - e, L, a, b); k.wall(BP, 0, L, b, y + h); lights(c, e, L - e, a, b, Math.max(2, Math.round(L / 1.9)), 0, [0.35, 0.345, 0.32], 0.55); if (lod < 2) { paint(W, 1); k.box(BP, 0, L, a - 0.14, a, 0, 0.16, ['back'], 1, 0.6); k.box(BP, 0, L, b, b + 0.12, 0, 0.2, ['back'], 1, 0.4); } }
  paint(W, 0.96); k.wall(BP, 0, L, 2 * h, H); streaks(c, H, 1.3, 0.012); coping(c, onStone(0.46, 0.45, 0.42));
} };
/** 323-331 W 34th, a parking garage of open decks through to W 35th: white walls, three long openings on each deck, a blank strip at the west end with a small upright sign, one wide
 *  entrance. The W 35th side is not in the photograph: the same decks there are a GUESS */
const decks323: Real = { noShop: true, noBlade: true, out: 0.3, far: () => ({ c: [0.52, 0.515, 0.49], rows: 3, cols: 3, y0: 4, y1: 11.6 }), draw: (c) => {
  const { k, L, H, lod, i } = c, W = onPaint(0.6, 0.59, 0.56), g = 3.5, h = (H - g - 0.1) / 3, D = 1.9, big = L > 20, strip = big ? 4.4 : 0.6, xs = big ? [strip, strip + (L - strip) * 0.41, strip + (L - strip) * 0.73, L] : [strip, L], bays = xs.slice(1).map((x, q): [number, number] => [xs[q] + 0.35, x - 0.55]); foot(c, onStone(0.4, 0.38, 0.33), 0.04);
  const cut = (y0: number, y1: number, hs: { s0: number; s1: number; y0: number; y1: number }[], rail: boolean) => { paint(W, 0.96); c.t.wallWithHoles(k, BP, 0, L, y0, y1, lod === 2 ? [] : hs.map((o) => ({ ...o, arch: false })), 0);
    for (const o of hs) { paint([0.05, 0.049, 0.047], 1); if (lod === 2) { rect(k, 'paint', o.s0, o.s1, o.y0, o.y1, 0.012); continue; } k.wall('paint', o.s0, o.s1, o.y0, o.y1, -D, [0.6, 0.6, 1, 1]); paint(W, 0.45); k.poly(BP, [[o.s0, o.y0, 0], [o.s0, o.y0, -D], [o.s0, o.y1, -D], [o.s0, o.y1, 0]], [1, 0, 0]); k.poly(BP, [[o.s1, o.y0, -D], [o.s1, o.y0, 0], [o.s1, o.y1, 0], [o.s1, o.y1, -D]], [-1, 0, 0]);
      paint([0.17, 0.165, 0.155], 0.7); k.poly('paint', [[o.s0, o.y1, 0], [o.s0, o.y1, -D], [o.s1, o.y1, -D], [o.s1, o.y1, 0]], [0, -1, 0]); paint([0.22, 0.215, 0.2], 0.8); k.poly('paint', [[o.s0, o.y0, -D], [o.s0, o.y0, 0], [o.s1, o.y0, 0], [o.s1, o.y0, -D]], [0, 1, 0]); if (rail) { paint([0.2, 0.195, 0.18], 1); for (const y of [0.3, 0.62]) k.bar('iron', [o.s0, o.y0 + y, -0.3], [o.s1, o.y0 + y, -0.3], 0.03); } } };
  const [a, b] = big ? bays[1] : bays[0], door = big && i === 1; cut(0, g, [{ s0: a, s1: b, y0: 0.02, y1: 2.9 }, ...(door ? [{ s0: strip + 7, s1: strip + 8.1, y0: 0.02, y1: 2.2 }] : [])], false);
  for (let f = 0; f < 3; f++) { const y = g + f * h; cut(y, y + h, bays.map(([s0, s1]) => ({ s0, s1, y0: y + 0.95, y1: y + h - 0.32 })), true); } paint(W, 0.96); k.wall(BP, 0, L, g + 3 * h, H);
  if (lod < 2 && big) { paint([0.4, 0.05, 0.035], 1); k.box('roofkit', a, b, 2.95, 3.4, 0, 0.14, ['back'], 1, 0.7); paint([0.62, 0.6, 0.54], 1); letters(k, 'roofkit', 'PARKING', (a + b) / 2, 3.03, 0.145, 0.3, 0.02, 2, 0.14); upright(c, a - 0.45, g + 0.6, g + 2 * h, 'PARKING', DARK, [0.42, 0.05, 0.035], [0.62, 0.6, 0.54], 0.42); }
  streaks(c, H, 3, 0.012); coping(c, onStone(0.46, 0.45, 0.42));
} };
/** 365-367 W 34th: a dark old house front, four storeys, wide windows between slim piers, a cornice; its west side wall bare yellow brick over the car park */
const old365: Real = { out: 0.6, skin: [0.37, 0.27, 0.14], far: () => ({ c: [0.085, 0.07, 0.058], rows: 3, cols: 6, y1: 7.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.2, 0.215, 0.235], top = H - 0.95, n = 4, m = Math.max(2, Math.round(L / 2.1)), h = top / (n - 1); for (let f = 0; f < n - 1; f++) { const y = f * h; paint(W, 0.93); storey(BR, L, y, y + h, at(L, m, 0.35).map((s): Group => ({ c: s, w: (L - 0.7) / m - 0.55, n: 1, y0: y + 0.6, y1: y + h - 0.42 })), 0.2, { lit: 0.35, blinds: 0.45, sill: 'stone' }); if (lod < 2) { paint([0.095, 0.085, 0.075], 1); for (const s of at(L, m, 0.35)) k.box('paint', s - (L - 0.7) / m / 2 + 0.2, s + (L - 0.7) / m / 2 - 0.2, y + h - 0.42, y + h - 0.2, 0, 0.1, ['back'], 1, 0.5); } }
  paint(W, 0.95); k.wall(BR, 0, L, top, H); streaks(c, top, 2.2, 0.012); bracketed(c, 0.95, 0.5, [0.07, 0.06, 0.05], 0.75);
} };
/** 432-434 Ninth, corner of W 34th: two storeys of dark brown rough brick, broad windows in pairs upstairs, a plain ledge, a low parapet, a long white board at the roof's edge */
const corner432: Real = { out: 0.3, far: () => ({ c: [0.115, 0.085, 0.062], rows: 1, cols: 5, y0: 0.4, y1: 2 }), draw: (c) => {
  const { k, L, H, lod, i } = c, W: V3 = [0.25, 0.275, 0.3], n = Math.max(3, Math.round(L / 3.4)), y1 = H - 1.05; paint(W, 0.93); storey(BR, L, 0, y1, at(L, n, 0.5).map((s): Group => ({ c: s, w: (L - 1) / n - 0.85, n: 2, y0: 0.25, y1: y1 - 0.12 })), 0.22, { lit: 0.35, blinds: 0.3, mull: 'paint' }); paint(W, 0.97); k.wall(BR, 0, L, y1, H);
  if (lod < 2) { paint(onStone(0.3, 0.27, 0.215), 1); k.box(LS, 0, L, y1, y1 + 0.16, 0, 0.2, ['back'], 1, 0.4); if (i === 1) { paint([0.5, 0.49, 0.455], 1); k.box('roofkit', L * 0.3, L * 0.78, H + 0.1, H + 0.75, -0.1, 0.05, [], 1, 0.8); paint(DARK, 1); for (const q of [0.34, 0.54, 0.74]) k.bar('iron', [L * q, H + 0.5, -0.1], [L * q, H - 0.02, -0.7], 0.03); } }
  streaks(c, H, 1.1, 0.012); coping(c, onStone(0.28, 0.25, 0.2));
} };
/** 236-248 W 31st, Pennsylvania Station's power house (McKim, Mead and White): pink-gray granite black with soot: a plinth, giant Doric pilasters with grilled windows between, a cornice, an
 *  attic of small windows and a smaller cornice, two tall chimneys on the roof. Proven (B): the city's photograph and the state's survey of about 2021 show the same.
 *  INVENTED FOR THE STORY: the police door in its base. The power house never held a station; Midtown Central's desk (interiors, interior.station_house_desk) lies behind this wall, so the
 *  city has cut a plain door and three windows into the granite and set a frame of smooth pale stone round them. Middle of the door, sizes and threshold are interiors', to the centimeter */
const DESK = { s: 24.41, w: 1.6, h: 2.25, top: 2.9, y: -2.83, a: 18.41, b: 30.41, win: [[19.79, 20.99], [26.39, 27.59], [28.59, 29.79]] as [number, number][], sill: 0.95, out: 0.46, head: 3.62 };
/** what the two green lamps throw on the stone behind them, round the openings, and on the sidewalk before the door: additive, by the lamp's distance (the neon set's plain spot, as letterGlow.ts) */
function greenLight(c: C, lamps: number[][], o: number, holes: { s0: number; s1: number; y0: number; y1: number }[], Y: number) {
  const { k, lod } = c, D = DESK, off = 0.34, um = k.uvMap, st = lod ? 0.5 : 0.22, cut = (a: number, b: number, own: number[]) => { const v = [a, b, ...own.filter((x) => x > a && x < b)]; for (let x = a + st; x < b - 0.05; x += st) v.push(x); return [...new Set(v.map((x) => +x.toFixed(3)))].sort((x, y) => x - y); };
  const S = cut(D.a + 0.02, D.b - 0.02, holes.flatMap((h) => [h.s0, h.s1])), H = cut(Y - 0.1, Y + D.head - 0.02, holes.flatMap((h) => [h.y0, h.y1])), G: V3 = [0.02, 0.2, 0.065], edge = (s: number) => Math.min(1, Math.max(0, Math.min(s - D.a, D.b - s) / 0.8));
  k.uvMap = () => [436 / 1024, 1 - 638 / 1024]; const put = (P: V3[], n: V3, v: (p: V3) => number) => k.lit('neon', P, P.map(() => n), P.map((p) => { const q = v(p); return [G[0] * q, G[1] * q, G[2] * q]; }));
  const wall = ([s, y]: V3) => edge(s) * lamps.reduce((a, [ls, ly]) => { const d2 = (s - ls) ** 2 + (y - ly) ** 2; return a + Math.max(0, 0.22 * (off * off / (d2 + off * off)) - 0.0024); }, 0);
  for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < H.length; j++) { const s = (S[i] + S[i + 1]) / 2, y = (H[j] + H[j + 1]) / 2; if (holes.some((h) => s > h.s0 && s < h.s1 && y > h.y0 && y < h.y1) || Math.min(...lamps.map(([a, b]) => Math.hypot(a - s, b - y))) > 3) continue; put([[S[i], H[j], o + 0.012], [S[i + 1], H[j], o + 0.012], [S[i + 1], H[j + 1], o + 0.012], [S[i], H[j + 1], o + 0.012]], [0, 0, 1], wall); }
  const R = lod ? 0.9 : 0.45, high = (s: number, d: number) => { const w = k.w(s, 0, d), v = c.t.groundAt(w[0], w[2]); return v === null ? Y + 0.03 : v + 0.15 - k.f.oy + 0.025; }, floor = ([s, , d]: V3) => lamps.reduce((a, [ls]) => a + 0.032 * Math.max(0, 1 - ((s - ls) ** 2 + (d - o - off) ** 2) / 5.3) ** 2, 0) * Math.min(1, Math.max(0, (d - o) / 0.25));
  for (let s = D.s - 3.6; s < D.s + 3.55; s += R) for (let d = o; d < o + 2.65; d += R) put(([[s, d + R], [s + R, d + R], [s + R, d], [s, d]] as [number, number][]).map(([x, z]): V3 => [x, high(x, z), z]), [0, 1, 0], floor);
  k.uvMap = um;
}
/** the desk's own front: the pale insertion with four real openings, reveals down to the wall line, two green lamps, a painted board. Doors, sashes and glass are the room's (interiors draws them
 *  at the wall line), so nothing of mine stands in the holes; far off (level 2) dark panels close them */
function deskFront(c: C, Y: number) {
  const { k, lod, rnd } = c, D = DESK, P = onStone(0.31, 0.295, 0.255), o = D.out, holes = [{ s0: D.s - D.w / 2, s1: D.s + D.w / 2, y0: Y, y1: Y + D.top, arch: false }, ...D.win.map(([a, b]) => ({ s0: a, s1: b, y0: Y + D.sill, y1: Y + D.top, arch: false }))]; paint(P, 0.95);
  c.t.wallWithHoles(k, LS, D.a, D.b, Y - 1.2, Y + D.head, lod === 2 ? [] : holes, o); k.poly(LS, [[D.a, Y + D.head, o], [D.b, Y + D.head, o], [D.b, Y + D.head, 0], [D.a, Y + D.head, 0]], [0, 1, 0], 0.8); k.poly(LS, [[D.a, Y - 1.2, 0], [D.a, Y - 1.2, o], [D.a, Y + D.head, o], [D.a, Y + D.head, 0]], [-1, 0, 0], 0.7); k.poly(LS, [[D.b, Y - 1.2, o], [D.b, Y - 1.2, 0], [D.b, Y + D.head, 0], [D.b, Y + D.head, o]], [1, 0, 0], 0.7);
  for (const h of holes) { if (lod === 2) { paint([0.04, 0.04, 0.042], 1); k.wall('paint', h.s0, h.s1, h.y0, h.y1, o + 0.01); continue; } paint(P, 0.7); k.poly(LS, [[h.s0, h.y0, o], [h.s0, h.y0, 0], [h.s0, h.y1, 0], [h.s0, h.y1, o]], [1, 0, 0]); k.poly(LS, [[h.s1, h.y0, 0], [h.s1, h.y0, o], [h.s1, h.y1, o], [h.s1, h.y1, 0]], [-1, 0, 0]); k.poly(LS, [[h.s0, h.y1, 0], [h.s1, h.y1, 0], [h.s1, h.y1, o], [h.s0, h.y1, o]], [0, -1, 0], 0.45); k.poly(LS, [[h.s0, h.y0, o], [h.s1, h.y0, o], [h.s1, h.y0, 0], [h.s0, h.y0, 0]], [0, 1, 0], 0.8); }
  if (lod === 2) return;
  for (const [a, b] of D.win) { paint([0.05, 0.05, 0.052], 1); for (let q = 1; q < 6; q++) k.bar('iron', [a + ((b - a) * q) / 6, Y + D.sill, 0.2], [a + ((b - a) * q) / 6, Y + D.top, 0.2], 0.022); paint(onStone(0.42, 0.4, 0.35), 1); k.box(LS, a - 0.14, b + 0.14, Y + D.sill - 0.14, Y + D.sill, o - 0.02, o + 0.09, ['back'], 1, 0.6); }
  // the city's green lamps on brackets and its painted board; nothing on it but what it is
  for (const e of [-1, 1]) { const s = D.s + e * 1.42, y = Y + 2.35; paint([0.04, 0.05, 0.042], 1); k.bar('iron', [s, y + 0.1, o], [s, y + 0.1, o + 0.34], 0.04); k.lathe('iron', [s, y + 0.06, o + 0.34], [0, 1, 0], [[0.05, 0], [0.12, 0.05], [0.12, 0.08]], 8, [false, true]); paint([0.2, 1.3, 0.48], 1); k.lathe('globe', [s, y + 0.13, o + 0.34], [0, 1, 0], lod ? [[0.1, 0], [0.17, 0.12], [0.17, 0.2], [0.1, 0.33], [0, 0.36]] : [[0.09, 0], [0.135, 0.05], [0.165, 0.11], [0.175, 0.17], [0.165, 0.23], [0.135, 0.29], [0.085, 0.335], [0, 0.36]], lod ? 10 : 24, [false, false]); }
  greenLight(c, [-1, 1].map((e) => [D.s + e * 1.42, Y + 2.65]), o, holes, Y);
  paint([0.022, 0.05, 0.036], 1); k.box('roofkit', D.s - 2.5, D.s + 2.5, Y + 3.04, Y + 3.5, o, o + 0.06, ['back'], 1, 0.7); { const t = 'MIDTOWN CENTRAL STATION', h = Math.min(0.24, 4.6 / lettersWidth(t, 1, 0.14)); paint([0.56, 0.48, 0.28], 1); letters(k, 'roofkit', t, D.s, Y + 3.27 - h / 2, o + 0.063, h, 0.004, 2, 0.14); }
  for (let q = 0; q < 3; q++) { const s = D.a + 0.4 + q * 3.9, h = 0.6 + rnd() * 1.1; k.rgb = [0.3 + rnd() * 0.4, 2, rnd()]; k.uvMap = (z, y) => [(z - s) / 2, (Y + D.head - y) / h]; k.wall('streak', s, s + 2, Y + D.head - h, Y + D.head, o + 0.006); k.rgb = null; k.uvMap = null; }
}
const power240: Real = { faces: [{ a: [-755.95, -656.75], b: [-804.77, -656.72] }, { a: [-743.9, -651.88], b: [-755.93, -651.87] }, { a: [-755.93, -651.87], b: [-755.95, -656.75] }], noShop: true, noBlade: true, out: 1.1, skin: [0.115, 0.102, 0.088], far: (i) => ({ c: [0.12, 0.108, 0.094], rows: 3, cols: i ? 4 : 15, y0: 3, y1: 17 }), draw: (c) => {
  const { k, L, H, lod, i } = c, G = onStone(0.145, 0.128, 0.108), P = onStone(0.17, 0.15, 0.127), pl = 2.6, y1 = 16.6, y2 = 18.4, n = Math.max(2, Math.round(L / 3.75)) /* thirteen: the desk's door stands between two pilasters */, b = (L - 1.2) / n; const Y = DESK.y - k.f.oy, yt = Y + DESK.head - 0.03, runs: [number, number, number][] = i === 0 ? [[0, DESK.a + 0.02, 0], [DESK.a + 0.02, DESK.b - 0.02, yt], [DESK.b - 0.02, L, 0]] : [[0, L, 0]]; // behind the desk's openings the granite is open too
  paint(G, 0.85); for (const [a, z, lo] of runs) { if (lo < pl) k.wall(LS, a, z, lo || -1.6, pl); if (!lo) { paint(G, 0.75); k.box('stone', a, z, -1.6, 0.05, 0, 0.12, ['back', 'bottom'], 1, 0.6); paint(G, 0.85); } }
  const cs = at(L, n, 0.6), tall = (a: number, z: number): Group[] => cs.map((s) => ({ c: s, w: 1.75, n: 2, y0: a, y1: z })); paint(G, 0.92); for (const [a, z, lo] of runs) storey(LS, z, Math.max(pl, lo), 9.6, tall(4.0, 9.0).filter((g) => g.c > a && g.c < z), 0.5, { lit: 0.25, blinds: 0, mull: 'paint' }, 0, a); paint(G, 0.95); storey(LS, L, 9.6, y1, tall(10.2, 15.2), 0.5, { lit: 0.25, blinds: 0, mull: 'paint' });
  if (lod < 2) { for (const s of cs) for (const [a, z] of [[4.0, 9.0], [10.2, 15.2]]) { paint([0.045, 0.043, 0.04], 1); if (lod === 0) for (let q = 1; q < 7; q++) k.bar('iron', [s - 0.875 + q * 0.25, a, -0.12], [s - 0.875 + q * 0.25, z, -0.12], 0.018); for (let y = a + 1; y < z; y += 1.25) k.bar('iron', [s - 0.875, y, -0.12], [s + 0.875, y, -0.12], 0.024); } } // the grilles
  for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.55, Math.max(0.55, 0.6 + q * b)); const lo = i === 0 && s > DESK.a - 0.5 && s < DESK.b + 0.5 ? pl + 0.75 : pl; /* (over the desk's insertion) */ paint(P, 1); if (lod === 2) { k.wall(LS, s - 0.5, s + 0.5, pl, y1, 0.06); continue; } k.box(LS, s - 0.5, s + 0.5, lo + 0.45, y1 - 0.75, 0, 0.34, ['back', 'top', 'bottom'], 1, 0.8); k.box(LS, s - 0.55, s + 0.55, lo, lo + 0.45, 0, 0.44, ['back', 'bottom'], 1, 0.6); k.box(LS, s - 0.55, s + 0.55, y1 - 0.75, y1 - 0.55, 0, 0.42, ['back'], 1, 0.5); k.box(LS, s - 0.55, s + 0.55, y1 - 0.4, y1, 0, 0.46, ['back'], 1, 0.5); k.box(LS, s - 0.5, s + 0.5, y1 - 0.55, y1 - 0.4, 0, 0.36, ['back']); }
  paint(G, 0.95); k.wall(LS, 0, L, y1, y2); paint(P, 1); for (const [a, z] of i === 0 ? [[0, DESK.a + 0.05], [DESK.b - 0.05, L]] : [[0, L]]) k.box(LS, a, z, pl - 0.3, pl, 0, 0.3, ['back'], 1, 0.5); k.box(LS, 0, L, y1, y1 + 0.75, 0, 0.36, ['back'], 1, 0.5); if (lod < 2) { const m = Math.round(L / (lod ? 1.4 : 0.7)); for (let q = 0; q < m; q++) { const s = ((q + 0.5) * L) / m; k.box(LS, s - 0.15, s + 0.15, y1 + 0.85, y1 + 1.15, 0, 0.7, ['back', 'top'], 0.9, 0.4); } } k.box(LS, 0, L, y1 + 1.15, y2, 0, 1.05, ['back'], 1, 0.3);
  const at2 = H - 1.1, ah = at2 - y2; paint(G, 0.95); storey(LS, L, y2, at2, cs.flatMap((s) => sq([s - 0.75, s + 0.75], 0.85, y2 + ah * 0.3, y2 + ah * 0.72)), 0.3, { lit: 0.2, blinds: 0.2 }); paint(G, 1); k.wall(LS, 0, L, at2, H); paint(P, 1); k.box(LS, 0, L, at2, H, 0, 0.5, ['back'], 1, 0.4); streaks(c, y1, 6, 0.012); streaks(c, at2, 3, 0.012); coping(c, G); if (i === 0) deskFront(c, DESK.y - k.f.oy);
  if (i === 0) for (const s of [L * 0.36, L * 0.62]) { k.resetState(); k.col = onStone(0.2, 0.165, 0.13); k.lathe(LS, [s, H - 0.5, -15], [0, 1, 0], [[1.75, 0], [1.7, 1.2], [1.45, 1.25], [1.22, 24], [1.38, 24.1], [1.38, 24.8], [1.0, 24.85]], lod === 2 ? 8 : lod ? 14 : 24, [false, true]); k.col = null; }
} };
/** 461 Eighth, the Printing Crafts Building (1916): three storeys of large windows in pale stone over the shops, a ledge, fifteen even storeys of windows in threes in plain gray-tan brick, the
 *  corner bay on the side streets wider, a belt, three storeys of tall pale piers with dark glass between, a row of windows, a cornice. After the public library's photographs of 1916 (while it
 *  was built) and 1936; a wall of this height was hardly changed by 1974. The brick's color is a GUESS: both are black and white */
const crafts461: Real = { out: 1.0, noBlade: true, faces: [{ a: [-931.36, -832.67], b: [-895.11, -832.75] }, { a: [-895.11, -832.75], b: [-895.44, -892.7] }, { a: [-895.44, -892.7], b: [-931.69, -892.61] }], far: (i) => ({ c: [0.24, 0.215, 0.175], rows: 23, cols: i === 1 ? 12 : 8, y0: 0.8, y1: 95 }), draw: (c) => {
  const { k, L, H, lod, i } = c, W = onBuff(0.27, 0.24, 0.19), S = onStone(0.43, 0.405, 0.345), e = 0.6, wide = i === 1 ? 1 : 1.55, n = i === 1 ? 12 : 6, u = (L - 2 * e) / (i === 1 ? n : n + wide);
  const bays = Array.from({ length: i === 1 ? n : n + 1 }, (_, q) => (i === 2 ? (q ? { s: e + (wide + q - 1) * u, w: u, n: 3 } : { s: e, w: u * wide, n: 5 }) : { s: e + q * u, w: q === n ? u * wide : u, n: q === n ? 5 : 3 })), edges = [e, ...bays.map((b) => b.s + b.w)];
  const y1 = 13.6, top = H - 2.0, y4 = top - 4.6, y3 = y4 - 14.4, y2 = y3 - 1.3, h = (y2 - y1) / 15, set = (side: number, lo: number, hi: number, l = 1): Group[] => bays.map((b) => ({ c: b.s + b.w / 2, w: b.w - side * 2, n: Math.max(1, Math.round(b.n * l)), y0: lo, y1: hi }));
  for (let f = 0; f < 3; f++) { const y = (f * y1) / 3; paint(S, 0.92); storey(LS, L, y, y + y1 / 3, set(0.55, y + 0.75, y + y1 / 3 - 0.55, 1.34), 0.34, { lit: 0.25, blinds: 0.35, mull: 'paint' }); }
  for (let f = 0; f < 15; f++) { const y = y1 + f * h, v = 0.95 + ((f * 0.37) % 1) * 0.09; paint([W[0] * v, W[1] * v, W[2] * v], 0.95); storey(BU, L, y, y + h, set(0.92, y + 1.0, y + h - 0.72), 0.26, { lit: 0.2, blinds: 0.45, sill: lod ? null : 'stone', mull: 'paint' }); }
  paint(S, 0.95); k.wall(LS, 0, L, y2, y3); const ch = (y4 - y3) / 3; for (let f = 0; f < 3; f++) { const y = y3 + f * ch; paint(S, 0.9); storey(LS, L, y, y + ch, set(0.62, y + (f ? 0.02 : 0.5), y + ch - (f === 2 ? 0.7 : 0.02), 1.34), 0.55, { lit: 0.2, blinds: 0.35, mull: 'paint', sill: null }); if (lod < 2 && f) { paint([0.075, 0.07, 0.063], 1); for (const b of bays) k.box('paint', b.s + 0.62, b.s + b.w - 0.62, y - 0.45, y + 0.5, -0.52, -0.42, ['back', 'left', 'right'], 1, 0.8); } } // dark metal panels between the storeys, the piers unbroken
  paint(S, 0.95); storey(LS, L, y4, top, set(0.92, y4 + 1.15, top - 0.8), 0.3, { lit: 0.2, blinds: 0.35, mull: 'paint' }); paint(S, 1); k.wall(LS, 0, L, top, H);
  if (lod < 2) { paint(onStone(0.47, 0.445, 0.385), 1); for (const s0 of edges) { const s = Math.min(L - 0.45, Math.max(0.45, s0)); k.box(LS, s - 0.45, s + 0.45, y3 + 0.3, y4 - 0.3, 0, 0.3, ['back', 'top', 'bottom'], 1, 0.85); k.box(LS, s - 0.45, s + 0.45, 0, y1 - 0.5, 0, 0.18, ['back', 'top', 'bottom'], 1, 0.85); } }
  paint(S, 1); for (const [y, hh, p] of [[y1 - 0.5, 0.55, 0.5], [y2, 0.35, 0.25], [y3 - 0.35, 0.65, 0.6], [y4 - 0.3, 0.5, 0.42]] as const) k.box(LS, 0, L, y, y + hh, 0, p, ['back'], 1, 0.4); if (lod < 2) { const m = Math.round(L / (lod ? 1.8 : 0.9)); for (let q = 0; q < m; q++) { const s = ((q + 0.5) * L) / m; k.box(LS, s - 0.16, s + 0.16, top + 0.35, top + 1.0, 0, 0.72, ['back', 'top'], 0.9, 0.4); } } k.box(LS, 0, L, top + 1.0, top + 1.45, 0, 1.0, ['back'], 1, 0.3);
  streaks(c, y3, 9, 0.012); streaks(c, top, 6, 0.012); streaks(c, y1, 4, 0.012); coping(c, onStone(0.4, 0.375, 0.32));
} };
/** 321-323 W 33rd: five storeys of plain tan brick, flat on top, five windows a floor, no fire escape */
const plain321: Real = { noBlade: true, far: () => ({ c: [0.3, 0.215, 0.135], rows: 4, cols: 5, y0: 0.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.335, 0.24, 0.15), h = (H - 0.8) / 4, n = Math.max(3, Math.min(5, Math.round(L / 2.3))); for (let f = 0; f < 4; f++) { const y = f * h; paint(W, 0.95); storey(BU, L, y, y + h, sq(at(L, n, 0.6), 1.12, y + 0.85, y + h - 0.55), 0.18, { lit: 0.35, blinds: 0.5, sill: 'stone' }); if (lod < 2) { paint(onStone(0.38, 0.33, 0.25), 1); for (const s of at(L, n, 0.6)) k.box(LS, s - 0.7, s + 0.7, y + h - 0.55, y + h - 0.32, 0, 0.03, ['back'], 1, 0.8); } }
  paint(W, 0.97); k.wall(BU, 0, L, 4 * h, H); streaks(c, H, 2.4, 0.012); coping(c, onStone(0.36, 0.31, 0.24));
} };
/** 414 Eighth: a bar in one low storey of buff brick, a long green sign over its window, white stripes at its rounded end (the 1980s; the sign's shape is of about 1940. The bar's name is not used) */
const bar414: Real = { out: 0.35, noBlade: true, far: () => ({ c: [0.33, 0.27, 0.185] }), draw: (c) => {
  const { k, L, H, lod } = c, W = onBuff(0.37, 0.3, 0.205); paint(W, 0.95); k.wall(BU, 0, L, 0, H); paint([0.03, 0.075, 0.055], 1); k.box('roofkit', 0.35, L - 0.35, 0.12, 1.25, 0, 0.3, ['back'], 1, 0.6); if (lod < 2) { paint([0.5, 0.49, 0.45], 1); k.box('roofkit', 0.35, L - 0.35, 0.02, 0.12, 0, 0.34, ['back'], 1, 0.6); for (const y of [0.42, 0.66, 0.9]) k.wall('roofkit', 0.42, 0.85, y, y + 0.1, 0.305);
    const t = 'BAR & GRILL', h = Math.min(0.72, (L - 2.1) / lettersWidth(t, 1, 0.1)); paint([1.0, 0.36, 0.2], 1); letters(k, 'globe', t, L / 2 + 0.2, 0.68 - h / 2, 0.31, h, 0.05, lod, 0.1); } streaks(c, H, 0.7, 0.012); coping(c, onStone(0.4, 0.36, 0.28));
} };
/** 458 Seventh: one row of windows over the shop, a wide board above it that reaches past the roof */
const deli458: Real = { out: 0.4, far: () => ({ c: [0.3, 0.28, 0.24], rows: 1, cols: 4, y0: 0.4, y1: 1.7 }), draw: (c) => {
  const { k, L, H, lod } = c, W = onPaint(0.34, 0.32, 0.28), y1 = Math.min(1.85, H - 0.5), n = Math.max(2, Math.round(L / 1.9)); paint(W, 0.95); storey(BP, L, 0, H, sq(at(L, n, 0.3), 1.15, 0.5, y1), 0.16, { lit: 0.4, blinds: 0.4 });
  if (L > 3) { paint([0.42, 0.33, 0.06], 1); k.box('roofkit', 0.25, L - 0.25, y1 + 0.18, y1 + 1.7, 0.06, 0.32, [], 1, 0.7); if (lod < 2) { const t = 'DELICATESSEN', h = Math.min(0.85, (L - 1) / lettersWidth(t, 1, 0.08)); paint([0.4, 0.035, 0.025], 1); letters(k, 'roofkit', t, L / 2, y1 + 0.94 - h / 2, 0.325, h, 0.03, lod, 0.08); paint(DARK, 1); for (const s of [0.6, L - 0.6]) k.bar('iron', [s, y1 + 1.5, 0.06], [s, H, -0.9], 0.03); } }
  streaks(c, H, 0.8, 0.012); coping(c, onStone(0.34, 0.31, 0.26));
} };
/** 260 W 35th: a white stone base with two ledges, from the fourth floor on brick piers between wide metal windows, fourteen storeys; the brick's color in the photograph's shade: GUESS */
export const piers260: Real = { out: 0.4, noBlade: true, far: () => ({ c: [0.2, 0.15, 0.11], rows: 13, cols: 4, y0: 0.6 }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.42, 0.47, 0.52], S = onStone(0.5, 0.48, 0.42), n = 4, e = 0.55, b = (L - 2 * e) / n, y1 = 7.6, top = H - 1.6, h = (top - y1) / 11, set = (lo: number, hi: number): Group[] => at(L, n, e).map((s) => ({ c: s, w: b - 0.95, n: 3, y0: lo, y1: hi }));
  for (const f of [0, 1]) { const y = (f * y1) / 2; paint(S, 0.93); storey(LS, L, y, y + y1 / 2, set(y + 0.7, y + y1 / 2 - 0.6), 0.3, { lit: 0.3, blinds: 0.35, mull: 'paint' }); } for (let f = 0; f < 11; f++) { const y = y1 + f * h; paint(W, 0.95); storey(BR, L, y, y + h, set(y + 1.0, y + h - 0.45), 0.26, { lit: 0.25, blinds: 0.45, mull: 'paint', sill: lod ? null : 'stone' }); }
  paint(W, 0.97); k.wall(BR, 0, L, top, H); if (lod < 2) { paint([W[0] * 1.1, W[1] * 1.1, W[2] * 1.1], 1); for (let q = 0; q <= n; q++) { const s = Math.min(L - 0.4, Math.max(0.4, e + q * b)); k.box(BR, s - 0.4, s + 0.4, y1 + 0.3, H - 0.1, 0, 0.26, ['back', 'bottom', 'top'], 1, 0.85); } }
  paint(S, 1); for (const [y, p] of [[y1 / 2 - 0.25, 0.3], [y1 - 0.2, 0.45]] as const) k.box(LS, 0, L, y, y + 0.42, 0, p, ['back'], 1, 0.4); streaks(c, top, 7, 0.012); streaks(c, y1, 2.5, 0.012); coping(c, S);
} };
/** the real building with the story's police door in its base (oversight, December 31) */
const POWER_HOUSE: boolean = true;
export const MORE34: Record<number, Real> = { 3065: tiles124, 1572: blank142, 2401: dark429, 1521: panels431, 1518: wines211, 3196: show460, 1211: decks323, 1498: old365, 1794: corner432, 2723: crafts461, 4113: plain321, 2380: bar414, 806: deli458, 2059: piers260 };
if (POWER_HOUSE) MORE34[476] = power240;
/** the way in through the desk's door, for the test that looks for holes and for whoever walks there */
export const DESK_WAY = POWER_HOUSE ? [{ face: 0, s: DESK.s, w: DESK.w, h: DESK.top, d: 0 }] : undefined;
