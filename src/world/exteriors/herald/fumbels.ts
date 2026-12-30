/** Fumbels, Sixth Avenue from 32nd to 33rd: a 1910 department store, ten storeys flat over the whole block, one pale stone from the sidewalk to the cornice. After the
 *  builders' photograph no. 38 of January 24, 1910 (the whole of it, every window), a color photograph of the W 32nd corner of about 1980 (both on newark-path-manhattan.blogspot.com)
 *  and the city's tax photograph of block 808 lot 40, 1983 to 1988: between fluted piers tall bays, their second-floor windows over a band of square bosses (pale panels blanked them by about 1980; in 1974 they were glass, a dark panel below: color photograph of
 *  Sixth Avenue, flickr.com/photos/asterisktom/5251997513, described by building research 2; the awnings, the lanterns and the hours under the sign are from it too); a dark metal cornice; a low storey; six rows of wide windows; a top floor with cartouches, a cresting on the cornice. Bronze canopies: ours */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { GLYPHS } from '../glyphs';
import { GLYPHS_SLAB } from '../glyphsSlab';
import { letters } from '../props';
import { begin, canopy, paint, storey, type Group } from './mercys';
import { upright } from './ninth34';
import { flag } from './portico';
import { split, streaks, type Real } from './real34';

type P2 = [number, number]; type V3 = [number, number, number];
const RING: P2[] = [[-468.2, -753.6], [-346.2, -753.7], [-346.5, -814.5], [-468.4, -814.4]], TOP = 51, SHOP = 5.8;
const FACES: [P2, P2][] = [[RING[0], RING[1]], [RING[1], RING[2]], [RING[2], RING[3]]], STONE: MatKey = 'limestone_smooth';
/** door centers along each face: two on the side streets, one in the middle of Sixth */
const DOORS: number[][] = [[42, 97], [30.4], [25, 80]];
const base = { name: 'Fumbels', address: '1275 Broadway', gameId: 402, bbox: [-468.4, -346.2, -814.5, -753.6] as BuildingSpec['bbox'], collapse: 'faces' as const, seat: RING, ownSigns: true, blades: [], reveal: 0.3, heads: 'lintel' as const,
  tint: { brick_paint: [4.7, 4.0, 4.7], limestone_smooth: [0.86, 0.845, 0.82], shopfront: [1.3, 0.6, 0.48], paint: [0.1, 0.085, 0.07] } as BuildingSpec['tint'] };
/** everything over the shops of front `i`, heights from there */
const upper = (i: number): Real => ({ out: 1.4, far: () => ({ c: [0.45, 0.42, 0.355], rows: 8, cols: i === 1 ? 18 : 36, y0: 6.8, y1: 42 }), draw: (c) => {
  const { k, L, H, lod } = c, W: V3 = [0.86, 0.845, 0.82], P: V3 = [0.92, 0.905, 0.88], DARK: V3 = [0.075, 0.055, 0.042], n = Math.round((L - 3.2) / 6.4), b = (L - 3.2) / n, cs = Array.from({ length: n }, (_, q) => 1.6 + (q + 0.5) * b), w = b - 1.55, row = (y0: number, y1: number): Group[] => cs.map((s) => ({ c: s, w, n: 4, y0, y1 }));
  // the great bays: tall windows over a dark panel with two rows of small squares
  paint(W, 0.95); storey(STONE, L, 0, 5.4, cs.map((s): Group => ({ c: s, w, n: 1, y0: 1.98, y1: 5.1 })), 0.3, { lit: 0.5, blinds: 0.75, mull: 'paint', sill: null }); for (const s of cs) { const a = s - w / 2, z = s + w / 2; paint([0.085, 0.068, 0.05], 0.95); k.wall('roofkit', a, z, 0.05, 1.98, 0.014);
    if (lod < 2) { // a broad middle pane, a narrower one each side with a bar at half height
      paint([0.05, 0.042, 0.034], 1); for (const e of [-1, 1]) { const x = s + e * w * 0.222; k.box('roofkit', x - 0.045, x + 0.045, 1.98, 5.1, -0.3, -0.2, ['back', 'top', 'bottom']); const o = s + (e * w) / 2; k.box('roofkit', Math.min(x, o), Math.max(x, o), 3.5, 3.58, -0.3, -0.22, ['back']); }
      paint([0.11, 0.088, 0.062], 1); k.box('roofkit', a - 0.04, z + 0.04, 1.88, 2.02, 0, 0.16, ['back']); const m = 7; for (let q = 0; q < m; q++) for (const y of [0.24, 1.06]) k.box('roofkit', a + ((q + 0.12) * w) / m, a + ((q + 0.88) * w) / m, y, y + 0.6, 0.014, 0.07, ['back'], 1, 0.6); } }
  if (lod < 2) for (let q = 0; q <= n; q++) { const s = 1.6 + q * b; paint(P, 1); k.box(STONE, s - 0.52, s + 0.52, 0, 4.5, 0, 0.26, ['back', 'top', 'bottom'], 1, 0.85); for (const [e, y0, y1] of [[0.05, 4.5, 4.65], [0, 4.65, 5.0], [0.1, 5.0, 5.2], [0.17, 5.2, 5.4]]) k.box(STONE, s - 0.55 - e, s + 0.55 + e, y0, y1, 0, 0.28 + e, ['back'], 1, 0.6); if (!lod) { paint([0.62, 0.6, 0.57], 1); for (let f = -1; f <= 1; f++) k.wall(STONE, s + f * 0.28 - 0.06, s + f * 0.28 + 0.06, 0.2, 4.4, 0.264); } }
  paint(P, 0.95); k.box(STONE, 0, L, 5.4, 6.0, 0, 0.3, ['back'], 1, 0.6); paint(W, 1); k.wall(STONE, 0, L, 6.0, 6.8); paint(DARK, 1); k.box('paint', 0, L, 6.0, 6.7, 0, 0.85, ['back'], 1, 0.3);
  // the low storey, the ledge, the six rows
  paint(W, 0.95); storey(STONE, L, 6.8, 11.0, cs.flatMap((s) => [-1, 0, 1].map((e): Group => ({ c: s + (e * w) / 3, w: w / 3 - 0.42, n: 1, y0: 7.9, y1: 10.3 }))), 0.32, { lit: 0.3, blinds: 0.55, mull: 'paint', sill: null }); paint(W, 1); k.wall(STONE, 0, L, 11.0, 11.5); paint(P, 1); k.box(STONE, 0, L, 11.05, 11.45, 0, 0.4, ['back'], 1, 0.4);
  const h = (37.6 - 11.5) / 6; for (let f = 0; f < 6; f++) { const y = 11.5 + f * h; paint(W, 0.95); storey(STONE, L, y, y + h, row(y + 0.95, y + h - 0.55), 0.32, { lit: 0.3, blinds: 0.25, mull: 'paint', sill: lod ? null : STONE }); }
  if (lod < 2) for (let q = 0; q <= n; q++) { const s = 1.6 + q * b; paint(P, 0.98); k.box(STONE, s - 0.5, s + 0.5, 11.5, 37.6, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.9); }
  paint(W, 1); k.wall(STONE, 0, L, 37.6, 38.0); paint(P, 1); k.box(STONE, 0, L, 37.6, 37.95, 0, 0.3, ['back'], 1, 0.4); paint(W, 0.95); storey(STONE, L, 38.0, 41.6, row(39.0, 40.9), 0.35, { lit: 0.3, blinds: 0.2, mull: 'paint', sill: null });
  if (lod < 2) for (let q = 0; q <= n; q++) { const s = 1.6 + q * b; paint(P, 1); k.lathe(STONE, [s, 39.9, 0], [0, 0, 1], [[0.72, 0], [0.72, 0.1], [0.5, 0.2], [0.34, 0.12], [0, 0.26]], lod ? 12 : 20, [false, false]); for (const e of [-0.42, 0.42]) k.box(STONE, s + e - 0.12, s + e + 0.12, 38.5, 39.4, 0, 0.12, ['back'], 1, 0.6); }
  // the cornice: a frieze, brackets, a deep corona, the row of shells on its edge
  paint(W, 1); k.wall(STONE, 0, L, 41.6, H); paint(P, 1); k.box(STONE, 0, L, 41.6, 42.0, 0, 0.35, ['back'], 1, 0.5); if (lod < 2) for (let s = 0.4; s < L; s += lod ? 1.6 : 0.8) k.box(STONE, s - 0.17, s + 0.17, 42.4, 43.4, 0, 1.0, ['back', 'top'], 0.9, 0.4); k.box(STONE, 0, L, 43.4, 44.1, 0, 1.4, ['back'], 1, 0.3); k.box(STONE, 0, L, 44.1, H + 0.02, -0.4, 0.95, ['bottom'], 1, 0.5);
  if (lod < 2) for (let s = 0.6; s < L; s += lod ? 2.4 : 1.2) k.lathe(STONE, [s, 44.15, 1.12], [0, 0, 1], [[0.3, 0], [0.24, 0.12], [0, 0.16]], lod ? 6 : 10, [false, false]);
  streaks(c, 37.5, 7, 0.13); streaks(c, 10.9, 3, 0.012); if (i < 2) { const s = i ? 8.5 : L - 14; upright(c, s, 7.5, 24, 'FUMBELS', [0.02, 0.035, 0.12], [0.025, 0.045, 0.16], [0.85, 0.24, 0.03], 1.5);
    // a field of its own under the name: the hours
    paint([0.02, 0.035, 0.12], 1); k.box('roofkit', s - 0.16, s + 0.16, 6.1, 7.4, 0.3, 1.9, [], 1, 0.75); for (const sd of [1, -1]) { const p = k.w(s + sd * 0.165, 0, sd > 0 ? 1.9 : 0.3), keep = k.f; k.f = { ox: p[0], oy: keep.oy, oz: p[2], tx: -sd * keep.nx, tz: -sd * keep.nz, nx: sd * keep.tx, nz: sd * keep.tz }; paint([0.75, 0.73, 0.66], 1); k.wall('roofkit', 0.1, 1.5, 6.18, 7.32, 0.006); paint([0.02, 0.035, 0.12], 1); letters(k, 'roofkit', 'OPEN', 0.8, 6.86, 0.012, 0.36, 0.02, 2); letters(k, 'roofkit', 'TILL SIX', 0.8, 6.4, 0.012, 0.225, 0.02, 2); k.f = keep; } }
  if (i === 1 && lod < 2) { for (const q of [2, 4, 5, 7]) flag(k, 1.6 + q * b, 11.7, 0.4, lod); k.resetState(); } // flags on slanted poles over the ledge (the same aerial; how many is a GUESS)
  if (i === 1) { // the name on the wall toward the square, a letter to a bay in the seven middle ones of nine, on the third row of windows: open tubes, orange-red after dark, thin dull red
    // outlines by day (a color aerial, a postcard of about 1969, lit in a photograph of Christmas 1974: building research 2, HERALD_SIGNS.md)
    const y = 11.5 + 2 * h + 0.2, H1 = 3.95, u = H1 / 1000; k.resetState(); [...'FUMBELS'].forEach((ch, q) => { const [adv, p, , loops] = GLYPHS[ch], s = cs[q + 1] - (adv * u) / 2; let o = 0;
      for (const m of loops) { const st = lod && m > 12 ? 2 : 1, P: V3[] = []; for (let e = 0; e < m; e += st) P.push([s + p[(o + e) * 2] * u, y + p[(o + e) * 2 + 1] * u, 0.42]); o += m;
        P.forEach((A, e) => { const B = P[(e + 1) % P.length]; k.col = [0.24, 0.045, 0.03]; k.bar('roofkit', A, B, 0.1); if (lod < 2) { k.col = [1.7, 0.36, 0.1]; k.uvMap = () => [0, 2500]; k.bar('globe', [A[0], A[1], 0.49], [B[0], B[1], 0.49], 0.075); k.uvMap = null; } }); }
      if (lod < 2) { k.col = [0.06, 0.05, 0.045]; for (const e of [0.7, H1 - 0.7]) k.bar('iron', [s - 0.1, y + e, 0.36], [s + adv * u + 0.1, y + e, 0.36], 0.05); for (const e of [s - 0.1, s + adv * u + 0.1]) for (const v of [0.7, H1 - 0.7]) k.bar('iron', [e, y + v, 0], [e, y + v, 0.36], 0.05); } }); k.resetState(); }
  if (i === 1) upright(c, 1.3, 0.2, 5.6, 'LIQUOR', [0.03, 0.035, 0.035], [0.035, 0.04, 0.04], [0.3, 0.62, 0.55], 0.55); // the tall sign: 1968 and about 1980
} });
const front = (i: number): BuildingSpec[] => {
  const [a, b] = FACES[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), xs = [a[0], b[0]], zs = [a[1], b[1]];
  const face: FaceSpec = { a, b, kind: 'street', bay: 5.0, margin: 1.6, shopBay: (L - 3.2) / Math.round((L - 3.2) / 6.4), quiet: [0, L], trade: 5, hipA: i > 0, hipB: i < 2, doors: DOORS[i].flatMap((s) => [{ s, w: 1.9, kindId: 13 }]) };
  const floors: FloorSpec[] = [{ kind: 'shop', h: SHOP, mat: STONE, courseAbove: 0.35, trim: STONE }, { kind: 'single', h: TOP - SHOP }], [shops, up] = split({ ...base, id: `fumbels_${i}`, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], floors, cornice: { h: 0, proj: 0 }, roofH: TOP, faces: [face], ...(i === 0 ? { lots: [{ a: RING[3], b: RING[0], from: 22 }] } : {}) }, upper(i));
  return [{ ...shops, tint: base.tint }, { ...up, tint: { ...base.tint, paint: [0.09, 0.075, 0.06] } }];
};
const lantern = (k: Kit, m: number, y: number) => { paint([0.07, 0.055, 0.035] as V3, 1); k.bar('roofkit', [m, y + 2.35, 0.15], [m, y + 2.55, 0.5], 0.05); k.lathe('roofkit', [m, y + 2.5, 0.5], [0, 1, 0], [[0, 0], [0.12, 0.05], [0.14, 0.12]], 8, [false, false]); k.lathe('roofkit', [m, y + 3.14, 0.5], [0, 1, 0], [[0.25, 0], [0.12, 0.17], [0.03, 0.24], [0.03, 0.42], [0, 0.44]], 8, [false, false]); paint([0.95, 0.8, 0.55] as V3, 1); k.lathe('globe', [m, y + 2.62, 0.5], [0, 1, 0], [[0.13, 0], [0.21, 0.52]], 6, [false, false]); };
const signs = (i: number): BuildingSpec => ({ ...base, id: `fumbels_sign${i}`, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 8, faces: [],
  build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 402 + i); const { fr, L } = t.frameFor(...FACES[i], oy); k.f = fr; k.resetState();
    for (const s of DOORS[i]) { const p = k.w(s, 0, 0.5), g = t.groundAt(p[0], p[2]); canopy(s, 7, Math.max(3.7, (g === null ? 0 : g + 0.15 - oy) + 3.5), 3.2, 'FUMBELS'); }
    // a canvas awning over each window between the canopies, pale gray-beige on Sixth and dark round the corner, a bronze lantern on the piers between
    const n = Math.round((L - 3.2) / 6.4), b = (L - 3.2) / n; if (lod < 2) for (let q = 0; q < n; q++) { const s = 1.6 + (q + 0.5) * b; if (DOORS[i].some((e) => Math.abs(e - s) < 3.5 + b / 2)) continue; const p0 = s - b / 2 + 0.42, p1 = s + b / 2 - 0.42, y1 = SHOP - 1.06, y0 = y1 - 0.78, o = 1.2;
      k.resetState(); k.rgb = i === 1 ? [0.42, 0.39, 0.33] : [0.05, 0.052, 0.045]; k.uvMap = (u) => [0.03 + ((u - p0) / (p1 - p0)) * 0.1, i === 1 ? 0.5 : 0]; /* (the shader bleaches canvas by this) */ k.strip('awning', [[p0, y1, 0.2], [p1, y1, 0.2]], [[p0, y0, o], [p1, y0, o]], true); k.strip('awning', [[p0, y0, o], [p1, y0, o]], [[p0, y0, 0.2], [p1, y0, 0.2]], true); k.wall('awning', p0, p1, y0 - 0.24, y0, o); k.resetState(0.7);
      for (const e of [p0 + 0.03, p1 - 0.03]) { k.poly('iron', [[e, y1, 0.2], [e, y0, o], [e, y0, 0.2]], [e < s ? -1 : 1, 0, 0]); k.bar('iron', [e, y0 - 0.35, 0.18], [e, y0, o - 0.04], 0.025); }
      if (q) { const m = s - b / 2, p = k.w(m, 0, 0.6), g = t.groundAt(p[0], p[2]); lantern(k, m, g === null ? 0 : g + 0.15 - oy); } }
    // the stone corners: a bronze plate with the name, a lantern over it (color view of about 1980)
    for (const [a, b, m] of [[0, 1.62, 0.8], [L - 1.62, L, L - 0.8]]) { paint([0.86, 0.845, 0.82] as V3, 0.9); k.box(STONE, a, b, -1.6, SHOP - 1.0, 0, 0.15, ['back', 'bottom'], 1, 0.62); if (lod === 2 || (i !== 1 && (i === 0) === (a === 0))) continue; const p = k.w(m, 0, 0.6), g = t.groundAt(p[0], p[2]), y = g === null ? 0 : g + 0.15 - oy;
      paint([0.12, 0.085, 0.045] as V3, 1); k.box('roofkit', m - 0.7, m + 0.7, y + 1.35, y + 1.95, 0.15, 0.2, ['back']); paint([0.42, 0.32, 0.15] as V3, 1); letters(k, 'roofkit', 'FUMBEL', m, y + 1.68, 0.2, 0.15, 0.015, 2, 0.12); letters(k, 'roofkit', 'BROTHERS', m, y + 1.45, 0.2, 0.13, 0.015, 2, 0.12);
      lantern(k, m, y);  }
    // blue serif capitals on a pale band that runs along the whole front, where the shops' painted frieze would be
    paint([0.6, 0.57, 0.5] as V3, 1); k.box('roofkit', 0, L, SHOP - 1.02, SHOP - 0.08, 0, 0.19, ['back'], 1, 0.75);
    for (const s of [[0.08, 0.21, 0.5, 0.65, 0.93], [0.15, 0.85], [0.07, 0.34, 0.5, 0.8, 0.93]][i].map((q) => q * L)) /* clear of the canopies */ { paint([0.03, 0.055, 0.2] as V3, 1); letters(k, 'paint', 'FUMBELS', s, SHOP - 0.86, 0.19, 0.6, 0.04, lod ? 2 : 0, 0.16, GLYPHS_SLAB); } paint(null, 1);
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { const { fr } = t.frameFor(...FACES[i], oy); k.f = fr; for (const s of DOORS[i]) k.box('shadow', s - 3.4, s + 3.4, 3.8, 4.2, 0, 3.1, []); } });
export const FUMBELS: Record<string, BuildingSpec> = Object.fromEntries([0, 1, 2].flatMap((i) => [...front(i), signs(i)]).map((s) => [s.id, s]));
export const FUMBELS_GROUPS: Record<string, string[]> = Object.fromEntries([0, 1, 2].map((i) => [`fumbels_${i}`, [`fumbels_${i}`, `fumbels_${i}_up`, `fumbels_sign${i}`]]));
