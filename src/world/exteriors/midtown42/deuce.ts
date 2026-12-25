/**
 * 42nd Street from Seventh to Eighth, the movie houses. Each stands in for one that was there in 1974, under narrative's name for it. Sources, for
 * content only: the landmark reports on the block's theaters and press accounts of the Selwyn's collapse (six storeys, brick with terracotta trim), of the
 * Times Square and Apollo's shared limestone front with a central colonnade. Outlines are the game's own footprints; heights are in
 * docs/exteriors/north_massing.json.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd, storey, band, type Group } from '../herald/mercys';
import { BILLS, SHOP_SIGNS as SS } from './bills';
import { strokeWidth } from '../herald/strokes';
import { painted } from './rowSigns';
import { ink } from './lettering';
import { blade, bulbs, entrance, glow, marquee, say, shopSign, wash, INK, RED_LETTER, TUBE, type Lod, type P2, type V3 } from './theater';

const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
const G = 4.6, FOOT = -0.9; // the shop storey; walls run down past the lowest sidewalk
const LS: MatKey = 'limestone_smooth';
export const even = (from: number, to: number, n: number): number[] => Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n);
/** the stretches of s0..s1 clear of the windows */
const clear = (s0: number, s1: number, gs: Group[], pad = 0.15): P2[] => { const o: P2[] = []; let s = s0; for (const g of [...gs].sort((a, b) => a.c - b.c)) { o.push([s, g.c - g.w / 2 - pad]); s = g.c + g.w / 2 + pad; } o.push([s, s1]); return o.filter(([a, b]) => b - a > 0.1); };
type Draw = (k: Kit, lod: Lod, t: FacadeTools, len: number, i: number) => void;
export interface House { id: string; name: string; address: string; gameId: number; h: number; faces: [P2, P2][]; lots?: [number, number, number, number, number][]; tint: BuildingSpec['tint']; seed: number; draw: Draw; /** marquees for the shadow stand-in: s0, s1, out per face */ casts?: [number, number, number, number][]; /** a lot drawn whole, roof and back too, because the map's outline is another: west, east, north, south */ deep?: [number, number, number, number]; /** a sign painted on a bare side wall */ side?: { a: P2; b: P2; y0: number; y1: number; lines: string[] } }
export function house(H: House): BuildingSpec {
  const pts = H.faces.flat();
  return { id: H.id, name: H.name, address: H.address, gameId: H.gameId, bbox: bboxOf(pts), collapse: 'faces', floors: [{ kind: 'single', h: H.h }], cornice: { h: 0, proj: 0 }, roofH: H.h, reveal: 0.25, tint: H.tint, seat: pts, ownSigns: true,
    lots: (H.lots ?? []).map(([ax, az, bx, bz, from]) => ({ a: [ax, az] as P2, b: [bx, bz] as P2, from })), faces: H.faces.map(([a, b]) => ({ a, b, kind: 'street' as const })),
    build: (k, oy, lod, t) => H.faces.forEach(([a, b], i) => { begin(k, lod, t, H.seed + i * 101); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; H.draw(k, lod, t, L, i); k.resetState(); if (H.deep && !i) { const [w, e, n, z] = H.deep, y = oy + H.h - 0.45; k.rgb = [0.075, 0.072, 0.07]; k.worldPoly('roofkit', [[w, y, n], [w, y, z], [e, y, z], [e, y, n]], [0, 1, 0]); k.rgb = null; k.resetState(); } if (H.side && !i) { const q = H.side, f = t.frameFor(q.a, q.b, oy); k.f = f.fr; paint([0.42, 0.4, 0.36], 1); if (lod < 2) k.wall('roofkit', 0.3, f.L - 0.3, q.y0 - 0.6, q.y1 + 0.6, 0.02); k.f = { ...f.fr, ox: f.fr.ox + f.fr.nx * 0.02, oz: f.fr.oz + f.fr.nz * 0.02 }; painted(k, f.L, q.y0, q.y1, q.lines, lod, [[0.045, 0.045, 0.06], [0.36, 0.05, 0.035]]); // (the wall is pale in the photographs of 1973 and 1975)
        k.resetState(); } }),
    proxy: (k, oy, t) => { H.faces.forEach(([a, b]) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.grime = 1; k.wall('shadow', 0, L, FOOT, H.h, -0.05); }); if (H.deep) { const [w, e, n, z] = H.deep, P: P2[] = [[e, n], [w, n], [w, z], [e, z]]; P.forEach((p, i) => { if (i) { const q = t.frameFor(p, P[(i + 1) % 4], oy); k.f = q.fr; k.wall('shadow', 0, q.L, FOOT, H.h, -0.1); } }); k.worldPoly('shadow', [[w, oy + H.h - 0.6, n], [w, oy + H.h - 0.6, z], [e, oy + H.h - 0.6, z], [e, oy + H.h - 0.6, n]], [0, 1, 0]); } (H.casts ?? []).forEach(([i, s0, s1, out]) => { k.f = t.frameFor(H.faces[i][0], H.faces[i][1], oy).fr; k.box('shadow', s0, s1, 3.7, 5.9, 0, out, ['back']); }); } };
}
const shops = (k: Kit, t: FacadeTools, len: number, edges: number[], kinds: number[], salt: number, phase: number, h = G) => t.shopFloor(k, len, edges, h, 'brick_paint', kinds.map((kindId, i) => ({ unit: null, door: { s: (edges[i] + edges[i + 1]) / 2 + (i % 2 ? 0.6 : -0.6), w: 0.95, h: 2.25 }, kindId })), false, salt, phase, null);
/** a wall-side pilaster with a plain cap and foot */
const pilaster = (k: Kit, m: MatKey, c: number, w: number, y0: number, y1: number, d: number, lod: Lod) => { k.box(m, c - w / 2, c + w / 2, y0, y1, 0, d, ['back'], 0.95, 0.8); if (lod < 2) { k.box(m, c - w / 2 - 0.08, c + w / 2 + 0.08, y1 - 0.32, y1, 0, d + 0.09, ['back'], 1, 0.6); k.box(m, c - w / 2 - 0.06, c + w / 2 + 0.06, y0, y0 + 0.28, 0, d + 0.07, ['back', 'bottom'], 0.9, 0.7); } };
/** soot washed down a wall from a ledge */
export const runs = (k: Kit, gaps: P2[], y1: number, drop: number, power: number, lod: Lod) => { if (lod === 2) return; for (const [a, b] of gaps) { const d = drop * (0.7 + rnd() * 0.6), ph = rnd(); k.rgb = [power * (0.7 + rnd() * 0.5), b - a, ph]; k.uvMap = (s, y) => [(s - a) / (b - a), (y1 - y) / d]; k.wall('streak', a, b, y1 - d, y1, 0.006); } k.rgb = null; k.uvMap = null; };

// ---------------------------------------------------------------- the Velvet Moon, 229 W 42nd (the Selwyn): six storeys of brick with terracotta trim
const moon: Draw = (k, lod, t, len, i) => {
  const B = BILLS.moon, H = 26, TC: MatKey = 'terracotta_buff', main = i === 1, n = main ? 5 : 2, cs = even(0.5, len - 0.5, n);
  if (main) {
    const e0 = 4.15, e1 = 12.45; shops(k, t, len, [0.45, e0 - 0.28], [8], 0.31, 0); shops(k, t, len, [e1 + 0.28, len - 0.45], [12], 0.77, 0); shopSign(k, 0.6, e0 - 0.4, G, SS.papaya_pete, 'opal', [0.02, 0.09, 0.03], [0.3, 0.19, 0.02], lod); shopSign(k, e1 + 0.4, len - 0.6, G, SS.soul_shelf, 'neon', TUBE.pink, [0.05, 0.015, 0.05], lod);
    entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 0.35, clad: [0.085, 0.018, 0.022], metal: [0.36, 0.28, 0.14], seeds: [0, 13], titles: [B.lines[0], B.lines[1]], over: B.over }, lod, t);
    paint(null, 0.7); k.wall('brick', e0, e1, 3.75, G); k.wall('brick', 0, 0.18, FOOT, G); k.wall('brick', len - 0.18, len, FOOT, G);
  } else { shops(k, t, len, [0.45, len - 0.45], [14], 0.12, 1); shopSign(k, 0.75, len - 0.75, G, SS.silver_flipper, 'neon', TUBE.gold, [0.09, 0.012, 0.01], lod); paint(null, 0.7); k.wall('brick', 0, 0.18, FOOT, G); k.wall('brick', len - 0.18, len, FOOT, G); }
  paint(null, 0.85); band(TC, len, G, G + 0.45, 0.22);
  // second floor: a dance studio's wide windows; three storeys of offices; an arcade under the cornice
  const y2 = G + 0.45, y3 = 9.6, y6 = 20.6, yc = 24.6, g2 = cs.map((c): Group => ({ c, w: 2.3, n: 3, y0: y2 + 0.95, y1: y3 - 0.75 }));
  paint(null, 0.9); storey('brick', len, y2, y3, g2, 0.26, { lit: 0.4, sill: TC, mull: TC });
  if (main) { paint(null, 1); wash(k, clear(1.4, len - 1.4, g2), 6.6, 9.4, 0.02, 0.55, lod); }
  paint(null, 0.9); k.box(TC, 0, len, y3 - 0.22, y3 + 0.1, 0, 0.12, ['back'], 0.95, 0.5);
  const fh = (y6 - y3) / 3; for (let f = 0; f < 3; f++) { const y = y3 + f * fh, gs = cs.map((c): Group => ({ c, w: 2.0, n: 2, y0: y + 0.85, y1: y + fh - 0.62 })); paint(null, 0.92); storey('brick', len, y, y + fh, gs, 0.24, { lit: 0.1, sill: TC }); runs(k, clear(0.1, len - 0.1, gs), y + fh - 0.1, 2.6, 0.5, lod); }
  paint(null, 0.9); k.box(TC, -0.02, len + 0.02, y6 - 0.3, y6 + 0.05, 0, 0.16, ['back'], 0.95, 0.4);
  const g6 = cs.map((c): Group => ({ c, w: 1.7, n: 1, y0: y6 + 0.75, y1: yc - 0.55, arch: true })); paint(null, 0.88); storey('brick', len, y6, yc, g6, 0.26, { lit: 0.2, sill: TC }); runs(k, clear(0.1, len - 0.1, g6), yc, 3, 0.8, lod);
  if (lod < 2) for (let q = 0; q <= n; q++) { const c = q === 0 ? 0.32 : q === n ? len - 0.32 : (cs[q - 1] + cs[q]) / 2; paint(null, 0.92); pilaster(k, TC, c, 0.5, y6 + 0.05, yc, 0.1, lod); }
  paint(null, 0.95); band(TC, len, yc, H - 0.35, 0.75, { dent: 0.36 }); k.box('stone', -0.02, len + 0.02, H - 0.35, H, -0.4, 0.1, ['bottom', 'back']);
  if (main) {
    marquee(k, { curb: 7.7, s0: 3.9, s1: 12.7, out: 3.7, nose: 1.5, y: 3.65, board: 1.5, lines: B.lines, name: B.name, tube: TUBE.pink, enamel: [0.03, 0.022, 0.1], trim: [0.42, 0.4, 0.36] }, lod, t);
    blade(k, { s: 8.3, y0: 9.9, y1: 20.4, d0: 0.7, d1: 2.7, text: B.blade, tube: TUBE.pink, enamel: [0.03, 0.022, 0.1], trim: [0.42, 0.4, 0.36], top: 'moon' }, lod);
  }
};

// ---------------------------------------------------------------- nos. 215 to 223 (the Times Square and the Apollo): one limestone front, two houses
const twin: Draw = (k, lod, t, len) => {
  const H = 18.3, y1 = 5.1, y2 = 14.4, C0 = 9.2, C1 = 25.4, D = lod === 2 ? 0 : -1.15, W = BILLS.cormorant, E = BILLS.daphne;
  const w0 = 0.75, w1 = 7.9, e0 = 12.9, e1 = 21.7;
  entrance(k, { s0: w0, s1: w1, top: 3.75, pairs: 2, back: 1.9, clad: [0.03, 0.045, 0.05], metal: [0.45, 0.45, 0.44], seeds: [7, 20, 3], titles: [W.lines[0], W.lines[1], W.lines[2]], over: W.over, boxOffice: true }, lod, t);
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.11, 0.075, 0.04], metal: [0.32, 0.25, 0.13], seeds: [16, 5, 25], titles: [E.lines[0], E.lines[1], E.lines[2]], over: E.over, boxOffice: true }, lod, t);
  shops(k, t, len, [w1 + 0.28, e0 - 0.28], [7], 0.42, 0); shops(k, t, len, [e1 + 0.28, 26.6, len - 0.35], [16, 1], 0.63, 0); shopSign(k, w1 + 0.55, e0 - 0.55, G, SS.slice_heaven, 'opal', RED_LETTER, [0.05, 0.11, 0.05], lod); shopSign(k, e1 + 0.55, 26.3, G, SS.tilt_city, 'neon', TUBE.blue, [0.012, 0.015, 0.05], lod); shopSign(k, 26.9, len - 0.62, G, SS.wax_drawer, 'opal', INK, [0.28, 0.2, 0.02], lod);
  paint(null, 0.8); for (const [a, b] of [[0, w0], [len - 0.08, len]]) k.wall(LS, a, b, FOOT, G, 0, [0.7, 0.7, 0.9, 0.9]); for (const [a, b] of [[w0, w1], [e0, e1]]) k.wall(LS, a, b, 3.75, G);
  paint(null, 0.9); band(LS, len, G, y1, 0.3);
  // the ends: plain ashlar with one tall window under a panel
  const ends: [number, number][] = [[0, C0], [C1, len]]; for (const [a, b] of ends) { const g: Group = { c: (a + b) / 2, w: 1.9, n: 1, y0: 7.3, y1: 11.6 }; paint(null, 0.95); storey(LS, b, y1, y2, [g], 0.3, { lit: 0, blinds: 1, sill: LS }, 0, a); runs(k, clear(a + 0.1, b - 0.1, [g]), y2, 5, 0.55, lod);
    if (lod < 2) { paint(null, 0.95); k.box(LS, g.c - 1.35, g.c + 1.35, 11.95, 12.2, 0, 0.32, ['back'], 1, 0.4); k.box(LS, g.c - 1.2, g.c + 1.2, 12.6, 13.7, 0, 0.07, ['back'], 0.9, 0.7); } }
  // the open colonnade: columns before a shadowed wall
  const nb = 5, bw = (C1 - C0) / nb, bays = Array.from({ length: nb }, (_, q): Group => ({ c: C0 + (q + 0.5) * bw, w: 1.6, n: 1, y0: 6.5, y1: 11.4 })), f = k.f;
  if (lod < 2) { paint(null, 0.6); k.poly(LS, [[C0, y1, 0], [C0, y1, D], [C0, y2, D], [C0, y2, 0]], [1, 0, 0], [0.8, 0.45, 0.4, 0.7]); k.poly(LS, [[C1, y1, D], [C1, y1, 0], [C1, y2, 0], [C1, y2, D]], [-1, 0, 0], [0.45, 0.8, 0.7, 0.4]); k.poly(LS, [[C0, y1, D], [C0, y1, 0], [C1, y1, 0], [C1, y1, D]], [0, 1, 0], 0.55); k.poly(LS, [[C0, y2, 0], [C0, y2, D], [C1, y2, D], [C1, y2, 0]], [0, -1, 0], 0.4); }
  k.f = { ...f, ox: f.ox + f.nx * D, oz: f.oz + f.nz * D }; paint(null, 0.72); storey(LS, C1, y1, y2, bays, 0.22, { lit: 0.2, blinds: 0.8, sill: LS }, 0, C0); k.f = f;
  for (let q = 0; q <= nb; q++) { const c = C0 + q * bw, edge = q === 0 ? 0.45 : q === nb ? -0.45 : 0; paint(null, 0.95);
    if (lod === 2) k.box(LS, c + edge - 0.4, c + edge + 0.4, y1, y2, 0, 0.05, ['back', 'top', 'bottom']);
    else { k.box(LS, c + edge - 0.52, c + edge + 0.52, y1, y1 + 0.35, -1.0, 0.02, ['bottom'], 0.9, 0.8); k.box(LS, c + edge - 0.52, c + edge + 0.52, y2 - 0.22, y2, -1.0, 0.02, ['top'], 0.9, 0.6);
      k.lathe(LS, [c + edge, y1 + 0.35, -0.5], [0, 1, 0], [[0.5, 0], [0.5, 0.12], [0.42, 0.22], [0.42, 2.6], [0.36, y2 - y1 - 1.35], [0.34, y2 - y1 - 1.2], [0.42, y2 - y1 - 1.1], [0.5, y2 - y1 - 0.57]], lod ? 9 : 18, [false, false]); } }
  paint(null, 0.95); band(LS, len, y2, 16.3, 0.6, { dent: 0.3 }); paint(null, 0.95); k.box(LS, 0, len, 16.3, H, -0.35, 0.02, ['bottom', 'back'], 1, 0.8); if (lod < 2) { k.box(LS, -0.02, len + 0.02, H, H + 0.2, -0.4, 0.1, ['bottom', 'back']); for (const c of even(C0, C1, nb)) k.box(LS, c - 1.1, c + 1.1, 16.7, H - 0.3, 0, 0.07, ['back'], 0.92, 0.75); }
  runs(k, [[0.2, len - 0.2]], H, 1.8, 0.5, lod); paint(null, 1); wash(k, [[0.2, 1.1], [7.4, C0 - 0.1]], 6.3, 9.6, 0.02, 0.8, lod);
  marquee(k, { s0: 0.35, s1: 8.5, out: 3.5, nose: 8.15, y: 3.65, board: 1.35, lines: W.lines, name: W.name, tube: TUBE.green, enamel: [0.02, 0.06, 0.06], trim: [0.45, 0.45, 0.43] }, lod, t);
  marquee(k, { s0: 12.55, s1: 22.05, out: 3.8, nose: 1.6, y: 3.65, board: 1.45, lines: E.lines, name: E.name, tube: TUBE.gold, enamel: [0.13, 0.02, 0.015], trim: [0.42, 0.33, 0.16] }, lod, t);
  blade(k, { s: 4.5, y0: 6.9, y1: 17.6, d0: 0.7, d1: 2.2, text: W.blade, tube: TUBE.green, enamel: [0.02, 0.06, 0.06], trim: [0.45, 0.45, 0.43], top: 'step' }, lod);
  blade(k, { s: 23.6, y0: 6.9, y1: 15.4, d0: 0.75, d1: 2.4, text: E.blade, tube: TUBE.gold, enamel: [0.13, 0.02, 0.015], trim: [0.42, 0.33, 0.16], top: 'sun' }, lod);
};

// ---------------------------------------------------------------- no. 213 (the Lyric's side door): one narrow bay, a tall arch, a gable
const narrowHouse: Draw = (k, lod, t, len) => {
  const y1 = 5.1, y2 = 11.8, y3 = 17.2, H = 23.6, c = len / 2, B = BILLS.madrigal;
  entrance(k, { s0: 0.55, s1: len - 0.55, top: 3.75, pairs: 2, back: 1.7, clad: [0.16, 0.15, 0.13], metal: [0.2, 0.17, 0.12], seeds: [11, 2, 22], titles: B.lines, over: B.over }, lod, t);
  paint(null, 0.75); k.wall(LS, 0, 0.55, FOOT, G); k.wall(LS, len - 0.55, len, FOOT, G); k.wall(LS, 0.55, len - 0.55, 3.75, G); paint(null, 0.9); band(LS, len, G, y1, 0.25);
  const a: Group = { c, w: 3.4, n: 3, y0: y1 + 0.7, y1: y2 - 0.55, arch: true }; paint(null, 0.92); storey('brick_soot', len, y1, y2, [a], 0.35, { lit: 0.5, sill: LS, mull: LS }); paint(null, 0.9); k.box(LS, 0, len, y2 - 0.2, y2 + 0.15, 0, 0.16, ['back'], 0.95, 0.4);
  const g3 = [c - 1.5, c + 1.5].map((q): Group => ({ c: q, w: 1.25, n: 1, y0: y2 + 1.1, y1: y3 - 1.0 })); paint(null, 0.92); storey('brick_soot', len, y2, y3, g3, 0.24, { lit: 0.2, sill: LS }); runs(k, clear(0.1, len - 0.1, g3), y3, 3.4, 0.6, lod);
  paint(null, 0.92); band(LS, len, y3, y3 + 1.0, 0.5, { dent: 0.3 }); // the gable: a brick triangle with a stone edge, on a parapet
  const yb = y3 + 1.0; paint(null, 0.9); k.wall('brick_soot', 0, len, yb, H); paint(null, 0.95);
  for (const sd of [-1, 1]) { const p: V3[] = sd < 0 ? [[-0.1, H - 2.75, 0.14], [-0.1, H - 2.45, 0.14], [c, H + 0.15, 0.14], [c, H - 0.2, 0.14]] : [[c, H - 0.2, 0.14], [c, H + 0.15, 0.14], [len + 0.1, H - 2.45, 0.14], [len + 0.1, H - 2.75, 0.14]]; k.poly(LS, [...p].reverse(), [0, 0, 1]); if (lod < 2) { k.poly(LS, sd < 0 ? [[-0.1, H - 2.75, 0], [-0.1, H - 2.75, 0.14], [c, H - 0.2, 0.14], [c, H - 0.2, 0]].reverse() as V3[] : [[c, H - 0.2, 0], [c, H - 0.2, 0.14], [len + 0.1, H - 2.75, 0.14], [len + 0.1, H - 2.75, 0]].reverse() as V3[], [sd * -0.6, -0.8, 0], 0.4); k.poly(LS, sd < 0 ? [[-0.1, H - 2.45, 0.14], [c, H + 0.15, 0.14], [c, H + 0.15, -0.3], [-0.1, H - 2.45, -0.3]] : [[c, H + 0.15, 0.14], [len + 0.1, H - 2.45, 0.14], [len + 0.1, H - 2.45, -0.3], [c, H + 0.15, -0.3]], [sd * 0.6, 0.8, 0]); } }
  if (lod < 2) { const r = 0.62, y = H - 3.1, N = lod ? 10 : 18, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - (2 * j) / N); return [c + q * Math.cos(h), y + q * Math.sin(h), d] as V3; }); k.strip(LS, ring(r, 0.1), ring(r + 0.22, 0.1)); k.rgb = t.glassRGB(false, 0.4, r, 99, r * 2); k.uvMap = (s, v) => [s - c, v - y + r]; k.poly('glass', ring(r, 0.02).slice(0, N).reverse(), [0, 0, 1]); k.rgb = null; k.uvMap = null; }
  marquee(k, { s0: 0.2, s1: len - 0.2, out: 2.9, nose: len - 0.4, y: 3.65, board: 1.2, lines: B.lines, name: B.name, tube: TUBE.blue, enamel: [0.1, 0.1, 0.095], trim: [0.3, 0.28, 0.24] }, lod, t);
};

// ---------------------------------------------------------------- no. 207 (the Victory, 1900): painted brownstone, arcaded, its great stoop long gone
const victory: Draw = (k, lod, t, len) => {
  const B = BILLS.valor, M: MatKey = 'brownstone', H = 21.1, y1 = 5.1, y2 = 10.6, y3 = 15.8, e0 = 6.35, e1 = 14.75, cs = even(0.9, len - 0.9, 7);
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.13, 0.13, 0.12], metal: [0.4, 0.4, 0.39], seeds: [9, 18, 1], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  shops(k, t, len, [0.4, e0 - 0.28], [14], 0.2, 0); shops(k, t, len, [e1 + 0.28, len - 0.4], [11], 0.55, 0); shopSign(k, 0.65, e0 - 0.55, G, SS.grandee_cafeteria, 'neon', TUBE.green, [0.02, 0.05, 0.035], lod); shopSign(k, e1 + 0.55, len - 0.65, G, SS.wax_drawer, 'neon', TUBE.white, [0.11, 0.012, 0.012], lod);
  paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.9); band(M, len, G, y1, 0.28);
  const g2 = cs.map((c): Group => ({ c, w: 1.7, n: 1, y0: y1 + 0.8, y1: y2 - 0.65, arch: true })); paint(null, 0.95); storey(M, len, y1, y2, g2, 0.32, { lit: 0.2, blinds: 0.7, sill: M }); paint(null, 0.95); k.box(M, 0, len, y2 - 0.15, y2 + 0.2, 0, 0.22, ['back'], 1, 0.4);
  const g3 = cs.map((c): Group => ({ c, w: 1.25, n: 1, y0: y2 + 1.0, y1: y3 - 1.0 })); paint(null, 0.95); storey(M, len, y2, y3, g3, 0.28, { lit: 0.15, blinds: 0.7, sill: M }); runs(k, clear(0.1, len - 0.1, g3), y3, 4, 0.7, lod);
  if (lod < 2) for (let q = 0; q <= 7; q++) { const c = q === 0 ? 0.42 : q === 7 ? len - 0.42 : (cs[q - 1] + cs[q]) / 2; paint(null, 0.95); pilaster(k, M, c, 0.46, y1, y3, 0.14, lod); }
  paint(null, 0.95); band(M, len, y3, y3 + 1.5, 0.75, { dent: 0.4 }); paint(null, 0.92); k.wall(M, 0, len, y3 + 1.5, H); if (lod < 2) for (const c of even(0.9, len - 0.9, 7)) k.box(M, c - 0.95, c + 0.95, y3 + 1.95, H - 0.45, 0, 0.06, ['back'], 0.95, 0.7); k.box(M, -0.02, len + 0.02, H - 0.25, H, -0.4, 0.14, ['bottom', 'back']);
  paint(null, 1); wash(k, clear(3.2, len - 3.2, g2), 6.2, 9.6, 0.02, 0.35, lod);
  marquee(k, { s0: 6.0, s1: 15.1, out: 3.6, nose: 1.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.red, enamel: [0.1, 0.085, 0.02], trim: [0.44, 0.44, 0.42] }, lod, t);
};

// ---------------------------------------------------------------- the Gilded Lyre, 236 W 42nd: (the Empire, 1912): pale gray glazed blocks round one enormous arch, a row of six windows over the cornice
const lyre: Draw = (k, lod, t, len) => {
  const B = BILLS.lyre, M: MatKey = 'terracotta_buff', H = 21.5, y1 = 5.1, y2 = 17.6, c = len / 2, e0 = c - 5.2, e1 = c + 5.2, gilt: V3 = [0.42, 0.29, 0.1];
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.2, 0.17, 0.11], metal: [0.4, 0.3, 0.12], seeds: [24, 10, 17], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  shops(k, t, len, [0.35, e0 - 0.28], [3], 0.6, 0); shops(k, t, len, [e1 + 0.28, len - 0.35], [16], 0.25, 0); paint(null, 0.8); k.wall(M, 0, 0.08, FOOT, G); k.wall(M, len - 0.08, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.92); band(M, len, G, y1, 0.3); void gilt;
  const aw = Math.min(12.4, len * 0.54), arch: Group = { c, w: aw, n: aw > 10 ? 7 : 5, y0: y1 + 0.5, y1: y2 - 1.1, arch: true }; paint(null, 0.95); storey(M, len, y1, y2, [arch], 0.6, { lit: 0.35, blinds: 0.6, mull: M }); runs(k, clear(0.3, len - 0.3, [arch], 1), y2, 6, 0.6, lod);
  if (lod < 2) { const r = aw / 2, ys = arch.y1 - r, N = lod ? 14 : 26, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; });
    paint(null, 0.98); k.strip(M, ring(r, 0.2), ring(r + 0.55, 0.2)); k.strip(M, ring(r + 0.55, 0), ring(r + 0.55, 0.2), true); k.strip(M, ring(r, 0), ring(r, 0.2)); for (const sd of [-1, 1]) k.box(M, c + sd * (r + 0.275) - 0.275, c + sd * (r + 0.275) + 0.275, y1, ys, 0, 0.2, ['back', 'top', 'bottom']);
    // a carved drop on each of the thick piers beside the arch
    for (const x of [1.9, len - 1.9]) { paint(null, 0.8); k.box(M, x - 0.62, x + 0.62, y2 - 1.1, y2 - 0.7, 0, 0.3, ['back'], 1, 0.6); k.box(M, x - 0.4, x + 0.4, y2 - 3.6, y2 - 1.1, 0, 0.22, ['back'], 0.9, 0.7); k.box(M, x - 0.22, x + 0.22, y2 - 4.5, y2 - 3.6, 0, 0.16, ['back'], 0.9, 0.7); }
    for (const sd of [-1, 1]) for (const q of [0.55, 2.0]) { const x = sd < 0 ? q : len - q; paint(null, 0.95); pilaster(k, M, x, 0.6, y1, y2, 0.18, lod); } }
  paint(null, 0.98); band(M, len, y2, y2 + 1.7, 0.95, { dent: 0.4 }); paint(null, 0.95); storey(M, len, y2 + 1.7, H, even(2.4, len - 2.4, 6).map((q): Group => ({ c: q, w: 1.5, n: 1, y0: y2 + 2.0, y1: H - 0.55 })), 0.2, { lit: 0, blinds: 0.8, sill: M }); k.box(M, -0.02, len + 0.02, H - 0.25, H, -0.4, 0.14, ['bottom', 'back']);
  marquee(k, { s0: c - 7.2, s1: c + 7.2, out: 3.8, nose: 7.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.red, enamel: [0.14, 0.015, 0.015], trim: [0.42, 0.3, 0.12] }, lod, t);
};

// ---------------------------------------------------------------- the New Rotterdam, 214 W 42nd (the New Amsterdam, 1903): a slim tall front, its carved arch gone green and grey
const rotterdam: Draw = (k, lod, t, len) => {
  const B = BILLS.rotterdam, H = 38.2, y1 = 5.1, y2 = 11.6, yc = 35.6, c = len / 2, green: V3 = [0.09, 0.13, 0.1];
  entrance(k, { s0: 0.5, s1: len - 0.5, top: 3.75, pairs: 2, back: 1.9, clad: [0.06, 0.1, 0.08], metal: [0.34, 0.26, 0.12], seeds: [12, 4, 19], titles: B.lines, over: B.over }, lod, t);
  paint(null, 0.78); k.wall(LS, 0, 0.5, FOOT, G); k.wall(LS, len - 0.5, len, FOOT, G); k.wall(LS, 0.5, len - 0.5, 3.75, G); paint(null, 0.9); band(LS, len, G, y1, 0.25);
  const a: Group = { c, w: 4.0, n: 3, y0: y1 + 0.6, y1: y2 - 0.45, arch: true }; paint(null, 0.92); storey(LS, len, y1, y2, [a], 0.5, { lit: 0.6, mull: LS, sill: LS });
  if (lod < 2) { const r0 = 2.0, ys = a.y1 - r0, N = lod ? 12 : 22, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; }); paint(green, 1); k.strip('roofkit', ring(r0, 0.12), ring(r0 + 0.32, 0.12)); k.strip('roofkit', ring(r0 + 0.32, 0), ring(r0 + 0.32, 0.12), true);
    for (let j = 0; j < 9; j++) { const h = Math.PI * (0.06 + (0.88 * j) / 8), x = c + (r0 + 0.16) * Math.cos(h), y = ys + (r0 + 0.16) * Math.sin(h); paint(j % 3 ? green : [0.3, 0.26, 0.2], 0.9); k.lathe('roofkit', [x, y, 0.12], [0, 0, 1], [[0.15, 0], [0.08, 0.07], [0, 0.08]], lod ? 6 : 10, [false, false]); } } // leaves and flowers, modelled in glazed clay
  paint(null, 0.9); band(LS, len, y2, y2 + 0.5, 0.3);
  const n = 6, y0 = y2 + 0.5, fh = (yc - y0) / n; for (let f = 0; f < n; f++) { const y = y0 + f * fh, top = f === n - 1, gs = [c - 1.45, c + 1.45].map((q): Group => ({ c: q, w: 1.9, n: 2, y0: y + 0.9, y1: y + fh - 0.7, arch: top })); paint(null, 0.92); storey(LS, len, y, y + fh, gs, 0.26, { lit: 0.12, sill: LS }); runs(k, clear(0.1, len - 0.1, gs), y + fh, 2.6, 0.6, lod); if (lod < 2 && f % 2) { paint(null, 0.9); k.box(LS, 0, len, y + fh - 0.16, y + fh + 0.06, 0, 0.1, ['back'], 0.95, 0.5); } }
  paint(null, 0.95); band(LS, len, yc, H - 0.5, 0.8, { dent: 0.35 }); paint(green, 0.9); k.box('roofkit', -0.05, len + 0.05, H - 0.5, H, -0.5, 0.2, ['bottom', 'back']);
  marquee(k, { s0: 0.15, s1: len - 0.15, out: 3.6, nose: len - 0.3, y: 3.65, board: 1.3, lines: B.lines, name: B.name, tube: TUBE.gold, enamel: [0.02, 0.05, 0.03], trim: [0.4, 0.3, 0.12] }, lod, t);
  blade(k, { s: c, y0: 12.4, y1: 27.6, d0: 0.75, d1: 2.3, text: B.blade, tube: TUBE.gold, enamel: [0.02, 0.05, 0.03], trim: [0.4, 0.3, 0.12], top: 'step' }, lod);
};

// ---------------------------------------------------------------- the Palisade, 254 W 42nd (the Anco, 1904): its carved front taken off about 1940: a plain stucco box
const palisade: Draw = (k, lod, t, len) => {
  const B = BILLS.palisade, M: MatKey = 'brick_paint', H = 18, y1 = 5.1, e0 = 7.8, e1 = 16.7;
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.14, 0.02, 0.02], metal: [0.42, 0.42, 0.41], seeds: [15, 8, 23], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  shops(k, t, len, [0.4, 4.0, e0 - 0.28], [6, 12], 0.44, 0); shops(k, t, len, [e1 + 0.28, len - 0.4], [15], 0.9, 1); shopSign(k, 0.7, 3.72, G, SS.deuce_donut, 'opal', [0.25, 0.05, 0.1], [0.28, 0.16, 0.2], lod); shopSign(k, e1 + 0.6, len - 0.7, G, SS.empire_skeeball, 'neon', TUBE.red, [0.02, 0.03, 0.08], lod);
  paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.85); k.box(M, 0, len, G, y1, 0, 0.1, ['back'], 0.9, 0.6);
  // one smooth face of pale stucco, not a window in it (photographs of 1978)
  paint(null, 0.97); k.wall(M, 0, len, y1, H); k.box('stone', -0.02, len + 0.02, H - 0.25, H, -0.4, 0.12, ['bottom', 'back']); if (lod < 2) for (let i = 0; i < 6; i++) { const a = 0.2 + rnd() * (len - 6), y = y1 + 1 + rnd() * (H - y1 - 5); paint(null, 0.88 + rnd() * 0.08); k.wall(M, a, a + 2 + rnd() * 3.5, y, y + 1 + rnd() * 2.6, 0.006); }
  runs(k, [[0.3, len * 0.4], [len * 0.4, len - 0.3]], H - 0.25, 6, 0.8, lod); runs(k, [[0.3, len - 0.3]], H - 0.25, 2.6, 0.7, lod); paint(null, 1); wash(k, [[e0 + 0.4, e1 - 0.4]], 6.4, 9.6, 0.02, 0.35, lod);
  marquee(k, { curb: 10.4, s0: 7.0, s1: 17.3, out: 3.6, nose: 1.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.white, enamel: [0.13, 0.015, 0.015], trim: [0.44, 0.44, 0.42] }, lod, t);
};

// ---------------------------------------------------------------- the Ballyhoo, corner of 42nd and Seventh (the Rialto of 1935): streamlined, bands of glass and enamel round the curve
const CURVE: P2[] = [[-663.3, -1568.18], [-645.36, -1568.14], [-644.68, -1567], [-641.6, -1565.16], [-638.14, -1564.25], [-634.56, -1564.35], [-631.98, -1565.08], [-628.88, -1566.87], [-626.96, -1568.75], [-625.09, -1571.8], [-624.15, -1575.26], [-624.1, -1577.95], [-624.91, -1581.44], [-626.67, -1584.57], [-626.67, -1587.61]];
const ballyhoo: Draw = (k, lod, t, len, i) => {
  const B = BILLS.ballyhoo, H = 18.7, CREAM: V3 = [0.5, 0.46, 0.38], BLACK: V3 = [0.03, 0.03, 0.033], STEEL: V3 = [0.42, 0.42, 0.42], main = i === 0, e = 0.03, e0 = 5.4, e1 = 13.9;
  if (main) {
    entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: BLACK, metal: STEEL, seeds: [1, 14, 27], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
    shops(k, t, len, [0.4, e0 - 0.28], [12], 0.5, 0); shops(k, t, len, [e1 + 0.28, len - 0.35], [23], 0.7, 0); shopSign(k, 0.7, e0 - 0.6, G, SS.photo_booth_row, 'neon', TUBE.green, [0.04, 0.02, 0.05], lod); shopSign(k, e1 + 0.6, len - 0.65, G, SS.spindle_hole, 'opal', INK, [0.05, 0.09, 0.14], lod);
    paint(CREAM, 0.8); k.wall('paint', 0, 0.13, FOOT, G); k.wall('paint', len - 0.08, len, FOOT, G); k.wall('paint', e0, e1, 3.75, G);
  } else { // the curve: one long shop window, facet by facet
    paint(BLACK, 1); k.wall('paint', 0, len, FOOT, 0.55); const kindId = 6; k.rgb = t.shopRGB(true, 0.37, len / 2, kindId, 3.0); k.uvMap = (s, y) => [s - len / 2, y - 0.55]; k.wall('shopglass', 0, len, 0.55, 3.55); k.rgb = null; k.uvMap = null; paint(BLACK, 1); k.wall('paint', 0, len, 3.55, G);
    if (lod < 2) { paint(STEEL, 0.9); k.box('roofkit', -e, len + e, 0.5, 0.58, 0, 0.05, ['back', 'left', 'right']); k.box('roofkit', -e, len + e, 3.5, 3.58, 0, 0.05, ['back', 'left', 'right']); k.box('roofkit', -0.05, 0.05, 0.55, 3.55, 0, 0.05, ['back', 'top', 'bottom']); }
    paint(TUBE.red, 1); k.uvMap = () => [0, 2001]; k.wall('globe', 0, len, 3.78, 3.83, 0.03); k.uvMap = null; paint(TUBE.gold, 1); k.uvMap = () => [0, 2001]; k.wall('globe', 0, len, 4.34, 4.39, 0.03); k.uvMap = null;
    k.rgb = [0.8, len / 2, 0]; k.uvMap = (s, _y, d) => [s - len / 2, d]; t.pavePool(k, -0.3, len + 0.3, 0.02, 3.4); k.rgb = null; k.uvMap = null;
  }
  // three storeys of ribbon windows between enamel bands with steel lines
  const fh = (H - 1.6 - G) / 3; for (let f = 0; f < 3; f++) { const y = G + f * fh, w0 = y + 1.45, w1 = y + fh - 0.35, n = Math.max(1, Math.round(len / 1.7)); paint(CREAM, 0.95); k.wall('paint', 0, len, y, w0, 0, [0.75, 0.75, 1, 1]); k.wall('paint', 0, len, w1, y + fh);
    for (let q = 0; q < n; q++) { const a = (q * len) / n, b = ((q + 1) * len) / n, m = (a + b) / 2; k.rgb = t.glassRGB(rnd() < 0.14, rnd(), (b - a) / 2, rnd() < 0.4 ? 0.5 + rnd() : 99, w1 - w0); k.uvMap = (s, v) => [s - m, v - w0]; k.wall('glass', a, b, w0, w1); k.rgb = null; k.uvMap = null; if (lod < 2) { paint(BLACK, 1); k.box('paint', a - 0.04, a + 0.04, w0, w1, 0, 0.06, ['back', 'top', 'bottom']); } }
    if (lod < 2) { paint(STEEL, 0.95); for (const v of [w0 - 0.07, w1, y + 0.55, y + 0.75]) k.box('roofkit', -e, len + e, v, v + 0.07, 0, 0.08, ['back', 'left', 'right'], 1, 0.6); } }
  paint(CREAM, 0.95); k.wall('paint', 0, len, H - 1.6, H); paint(BLACK, 1); k.wall('paint', 0, len, H - 1.2, H - 0.45, 0.01); paint(STEEL, 1); k.box('roofkit', -e, len + e, H - 0.12, H, -0.35, 0.12, ['bottom', 'back', 'left', 'right']); runs(k, [[0, len]], H - 1.6, 3, 0.4, lod);
  if (main) {
    marquee(k, { curb: 9.9, s0: 5.2, s1: 14.0, out: 3.8, nose: 8.8, y: 3.65, board: 1.5, lines: B.lines, name: B.name, tube: TUBE.red, enamel: BLACK, trim: STEEL }, lod, t);
    blade(k, { s: 16.4, y0: 7.2, y1: 18.2, d0: 0.7, d1: 2.4, text: B.blade, tube: TUBE.red, enamel: BLACK, trim: STEEL, top: 'step' }, lod);
  }
};

// ================================================================ 226 to 252 W 42nd, the south side west of the white tower, after dated photographs of 1971 to 1978 and of the 1980s (research 2: docs/research/buildings/1013.md
// on claude/building-research-74-west). Six houses of their real widths where the map has four outlines; heights by eye against the photographs. Their names
// are narrative's; a board without a text yet is lit and blank.
// ---------------------------------------------------------------- no. 226 (the Harris, 1914): a narrow front of white stone, one arched window three floors high over the marquee, two floors of paired windows on it
const harris: Draw = (k, lod, t, len) => {
  const B = BILLS.pharaoh, M: MatKey = LS, H = 24, c = len / 2, y1 = 5.1, ya = 15.4, side = 1.95, e0 = 1.0, e1 = len - 1.0;
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 2, back: 1.9, clad: [0.2, 0.19, 0.17], metal: [0.42, 0.42, 0.41], seeds: [21, 6, 14], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  paint(null, 0.85); k.wall(M, 0, e0, FOOT, G); k.wall(M, e1, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); band(M, len, G, y1, 0.25);
  const arch: Group = { c, w: 3.3, n: 3, y0: y1 + 0.7, y1: ya - 0.6, arch: true }, sw = (y: number, h: number): Group[] => [side / 2 + 0.05, len - side / 2 - 0.05].map((q) => ({ c: q, w: 0.95, n: 1, y0: y + 0.8, y1: y + h - 0.45 })), fh = (ya - y1) / 3;
  // the side strips first, a window to a floor, then the middle with the arch
  for (const [a, b, i] of [[0, side, 0], [len - side, len, 1]] as [number, number, number][]) for (let f = 0; f < 3; f++) { paint(null, 0.95); storey(M, b, y1 + f * fh, y1 + (f + 1) * fh, [sw(y1 + f * fh, fh)[i]], 0.22, { lit: 0.1, blinds: 0.6, sill: M }, 0, a); }
  paint(null, 0.97); storey(M, len - side, y1, ya, [arch], 0.45, { lit: 0.2, blinds: 0.3, mull: 'iron' }, 0, side);
  if (lod < 2) { const r = 1.65, ys = arch.y1 - r, N = lod ? 10 : 18, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; }); paint(null, 1); k.strip(M, ring(r, 0.14), ring(r + 0.35, 0.14)); k.strip(M, ring(r + 0.35, 0), ring(r + 0.35, 0.14), true); k.strip(M, ring(r, 0), ring(r, 0.14)); for (const q of [side, len - side]) k.box(M, q - 0.13, q + 0.13, y1, H - 1.6, 0, 0.1, ['back', 'bottom'], 1, 0.9); }
  paint(null, 0.95); band(M, len, ya, ya + 0.4, 0.3); const f2 = (H - 1.6 - ya - 0.4) / 2; for (let f = 0; f < 2; f++) { const y = ya + 0.4 + f * f2; paint(null, 0.95); storey(M, len, y, y + f2, [sw(y, f2)[0], { c, w: 2.6, n: 2, y0: y + 0.85, y1: y + f2 - 0.4 }, sw(y, f2)[1]], 0.25, { lit: 0.1, blinds: 0.6, sill: M });
    if (lod < 2) { paint(null, 0.95); k.box(M, c - 1.6, c + 1.6, y + 0.12, y + 0.24, 0, 0.42, ['back'], 1, 0.6); k.box(M, c - 1.6, c + 1.6, y + 0.72, y + 0.82, 0.3, 0.42, ['back'], 1, 0.6); for (let q = 0; q < 9; q++) k.box(M, c - 1.52 + q * 0.38 - 0.05, c - 1.52 + q * 0.38 + 0.05, y + 0.24, y + 0.72, 0.32, 0.4, ['top', 'bottom'], 0.9, 0.7); } }
  band(M, len, H - 1.6, H - 0.7, 0.5, { dent: 0.35 }); paint([0.13, 0.2, 0.16], 0.9); k.box('roofkit', -0.02, len + 0.02, H - 0.7, H, -0.3, 0.42, ['back'], 1, 0.6); runs(k, [[side + 0.2, c - 1.8], [c + 1.8, len - side - 0.2]], ya, 4, 0.5, lod);
  marquee(k, { s0: 0.5, s1: len - 0.5, out: 3.6, nose: 4.2, y: 3.65, board: 1.5, lines: B.lines, name: B.name, tube: TUBE.red, enamel: [0.12, 0.02, 0.02], trim: [0.44, 0.44, 0.42] }, lod, t);
};

// ---------------------------------------------------------------- nos. 228 to 232, the penny arcade: a great blank wall of pale stucco over a row of twelve small windows and a dark floor of broad ones; one line of signs from end to end
const arcade: Draw = (k, lod, t, len) => {
  const M: MatKey = 'brick_paint', H = 21, ys = 6.3, yw = 8.9; shops(k, t, len, [0.35, 5.4, 10.5, 15.6, len - 0.35], [14, 12, 14, 14], 0.35, 1); paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G);
  // the sign line: a small text, the arcade's name in letters framed with bulbs, a small text
  const w = len / 3.4; shopSign(k, 0.2, w, ys - 0.35, ['SKILL GAMES', ''], 'opal', RED_LETTER, [0.1, 0.1, 0.1], lod); shopSign(k, len - w, len - 0.2, ys - 0.35, SS.hobarts_museum, 'opal', INK, [0.1, 0.1, 0.1], lod);
  paint([0.02, 0.02, 0.022], 1); k.box('paint', w + 0.05, len - w - 0.05, G, ys, 0.02, 0.45, ['back'], 1, 0.6); glow(k, [len / 2, (G + ys) / 2, 0.5], [(len - 2 * w) / 2, 0, 0], [0, (ys - G) / 2, 0], [0, 0, 1], TUBE.gold, 0.6); paint(TUBE.gold, 1); if (lod === 2) k.wall('globe', w + 1, len - w - 1, G + 0.55, ys - 0.55, 0.47); else say(k, 'globe', SS.playtorium[0], len / 2, G + 0.42, 0.48, ys - G - 0.8, 0.13, Math.min(1.25, (len - 2 * w - 1) / strokeWidth(SS.playtorium[0], ys - G - 0.8)));
  for (const y of [G + 0.12, ys - 0.12]) bulbs(k, w + 0.2, len - w - 0.2, y, 0.47, lod ? 0.4 : 0.3, 0.05, lod);
  paint([0.05, 0.05, 0.052], 1); k.wall('paint', 0, len, G, ys, 0); const broad = even(0.5, len - 0.5, 6).map((c): Group => ({ c, w: 2.7, n: 2, y0: ys + 0.25, y1: yw - 0.45 })); paint(null, 0.35); storey('brick_soot', len, ys, yw, broad, 0.2, { lit: 0.1, blinds: 0.5 });
  const small = even(0.7, len - 0.7, 12).map((c): Group => ({ c, w: 0.72, n: 1, y0: yw + 0.5, y1: yw + 1.95 })); paint(null, 1); storey(M, len, yw, yw + 2.5, small, 0.18, { lit: 0.05, blinds: 0.7, sill: M }); paint(null, 1); k.wall(M, 0, len, yw + 2.5, H); paint(null, 0.8); k.box('stone', -0.02, len + 0.02, H - 0.22, H, -0.35, 0.1, ['bottom', 'back']);
  // stucco patched in fields, the ghosts of old painted lettering, soot down from the coping
  if (lod < 2) { for (let i = 0; i < 9; i++) { const a = rnd() * (len - 4), b = a + 1.5 + rnd() * 4, y = yw + 3 + rnd() * (H - yw - 6), v = 0.86 + rnd() * 0.12; paint(null, v); k.wall(M, a, Math.min(len - 0.1, b), y, y + 1.2 + rnd() * 2.6, 0.006); } paint(null, 0.74); for (const [q, y] of [[4.2, 14.2], [10.6, 13.4]] as P2[]) { k.wall(M, q, q + 3.6, y + 2.6, y + 3.1, 0.009); k.wall(M, q + 1.5, q + 2.1, y - 1, y + 2.6, 0.009); } }
  runs(k, [[0.3, len / 3], [len / 3, (2 * len) / 3], [(2 * len) / 3, len - 0.3]], H - 0.22, 6, 0.8, lod); paint(null, 1); wash(k, [[0.4, len - 0.4]], ys + 0.1, ys + 3, 0.03, 0.4, lod);
};

// ---------------------------------------------------------------- no. 234 (the Liberty, 1904): a slot hardly wider than its marquee; a picture board under a small gable hides the old front, a stepped gable of pale brick behind
const slot: Draw = (k, lod, t, len) => {
  const B = BILLS.equality, M: MatKey = 'brick_paint', H = 19.4, c = len / 2, e0 = 0.55, e1 = len - 0.55; entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 2, back: 1.9, clad: [0.06, 0.06, 0.065], metal: [0.42, 0.42, 0.41], seeds: [9, 19, 3], titles: B.lines, over: B.over }, lod, t);
  paint(null, 0.6); k.wall(M, 0, e0, FOOT, G); k.wall(M, e1, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.8); k.wall(M, 0, len, G, H - 1.6); k.wall(M, 0.7, len - 0.7, H - 1.6, H - 0.8); k.wall(M, 1.5, len - 1.5, H - 0.8, H); runs(k, [[0.2, len - 0.2]], H - 1.6, 5, 0.8, lod);
  const b0 = 0.75, b1 = len - 0.75, yb = 7.4, yt = 13.4, d = 0.7; paint([0.1, 0.1, 0.1], 0.9); k.box('roofkit', b0 - 0.12, b1 + 0.12, yb - 0.15, yt + 1.2, 0, d, ['back'], 1, 0.7); paint([0.62, 0.59, 0.5], 1); k.wall('globe', b0, b1, yb, yt, d + 0.015); paint([0.05, 0.09, 0.07], 1); k.wall('paint', b0, b1, yt + 0.1, yt + 1.1, d + 0.015); if (lod < 2) { paint([0.75, 0.68, 0.5], 1); say(k, 'roofkit', B.name, c, yt + 0.36, d + 0.03, 0.5, 0.08, Math.min(1, (b1 - b0 - 0.3) / strokeWidth(B.name, 0.5))); } k.poly('paint', [[b0 - 0.12, yt + 1.2, d], [b1 + 0.12, yt + 1.2, d], [c, yt + 2.3, d]], [0, 0, 1]);
  glow(k, [c, (yb + yt) / 2, d + 0.03], [(b1 - b0) / 2, 0, 0], [0, (yt - yb) / 2, 0], [0, 0, 1], [0.62, 0.59, 0.5], 0.4); if (lod < 2) { paint([0.3, 0.05, 0.04], 1); k.poly('roofkit', [[b0 + 0.5, yb + 0.9, d + 0.025], [b1 - 1.2, yb + 0.9, d + 0.025], [b1 - 1.8, yt - 1.2, d + 0.025], [b0 + 1.3, yt - 1.6, d + 0.025]], [0, 0, 1]); paint([0.05, 0.07, 0.12], 1); k.poly('roofkit', [[c - 0.2, yb + 0.6, d + 0.03], [b1 - 0.4, yb + 0.6, d + 0.03], [b1 - 0.9, yt - 2.2, d + 0.03], [c + 0.3, yt - 2.6, d + 0.03]], [0, 0, 1]); paint([0.1, 0.02, 0.02], 1); ['ONE-LUNG', 'BOXER', 'OF NYACK'].forEach((l, i) => say(k, 'roofkit', l, c, yt - 0.85 - i * 0.62, d + 0.04, 0.46, 0.085, Math.min(1, (b1 - b0 - 0.4) / strokeWidth(l, 0.46)))); bulbs(k, b0, b1, yb - 0.07, d + 0.02, lod ? 0.4 : 0.28, 0.05, lod); }
  marquee(k, { s0: 0.2, s1: len - 0.2, out: 3.6, nose: len - 0.4, y: 3.65, board: 1.9, lines: B.lines, name: '', tube: TUBE.white, enamel: [0.03, 0.03, 0.035], trim: [0.44, 0.44, 0.42] }, lod, t);
};

// ---------------------------------------------------------------- nos. 244 to 248: a loft of six storeys, gray-brown brick, four windows together in the middle and one at each side, a light stone top; its second floor behind a gold metal grid
const loft6: Draw = (k, lod, t, len) => {
  const H = 26, y2 = 9.4, M: MatKey = 'brick_soot', c = 7.0, e0 = 3.4, e1 = 10.6; entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 2, back: 0.35, clad: [0.3, 0.21, 0.05], metal: [0.42, 0.42, 0.41], seeds: [12, 17, 5], titles: ['', '', ''], over: BILLS.glee.over }, lod, t);
  shops(k, t, len, [0.35, e0 - 0.25], [2], 0.7, 0); shops(k, t, len, [e1 + 0.25, 14.4, len - 0.35], [13, 5], 0.2, 1); paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); shopSign(k, e1 + 0.4, len - 0.5, G, SS.teletrack, 'opal', [0.05, 0.09, 0.2], [0.03, 0.035, 0.05], lod);
  // the grid: gold bars before a dark wall
  paint([0.16, 0.11, 0.03], 1); k.wall('paint', 0, len, G, y2, 0); paint([0.52, 0.37, 0.1], 0.95); const nx = lod ? 18 : 36, ny = lod ? 5 : 11; if (lod === 2) { paint([0.36, 0.26, 0.07], 1); k.wall('roofkit', 0.1, len - 0.1, G + 0.1, y2 - 0.1, 0.05); } else { for (let i = 0; i <= nx; i++) { const s = 0.1 + ((len - 0.2) * i) / nx; k.wall('roofkit', s - 0.05, s + 0.05, G + 0.05, y2 - 0.05, 0.28); } for (let j = 0; j <= ny; j++) { const y = G + 0.1 + ((y2 - G - 0.2) * j) / ny; k.wall('roofkit', 0.05, len - 0.05, y - 0.05, y + 0.05, 0.3); } }
  const fh = (H - 1.2 - y2) / 4, g = (y: number, h: number): Group[] => [{ c: 2.2, w: 1.4, n: 1, y0: y + 0.95, y1: y + h - 0.55 }, { c: len / 2, w: 7.4, n: 4, y0: y + 0.95, y1: y + h - 0.55 }, { c: len - 2.2, w: 1.4, n: 1, y0: y + 0.95, y1: y + h - 0.55 }];
  for (let f = 0; f < 4; f++) { const y = y2 + f * fh, top = f === 3, m = top ? LS : M; paint(null, 0.95); if (top) band(LS, len, y - 0.35, y, 0.35); storey(m, len, y, y + fh, g(y, fh), 0.25, { lit: 0.1, blinds: 0.5, sill: 'stone' }); if (!top) runs(k, clear(0.3, len - 0.3, g(y, fh)), y + fh, 2.2, 0.5, lod); if (lod < 2) for (const q of [4.0, len - 4.0]) { paint(null, 0.95); k.box(m, q - 0.35, q + 0.35, y, y + fh, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.9); } }
  paint(null, 0.95); k.wall(LS, 0, len, H - 1.2, H); k.box(LS, -0.02, len + 0.02, H - 0.3, H, -0.35, 0.2, ['bottom', 'back']);
  // two boards leaning out over the doors
  marquee(k, { s0: 3.0, s1: 11.0, out: 3.2, nose: 3.4, y: 3.65, board: 2.0, lines: [...SS.rococo, SS.glee[0]], front: BILLS.glee.lines, name: '', tube: TUBE.red, enamel: [0.35, 0.25, 0.03], trim: [0.44, 0.44, 0.42] }, lod, t); void c;
};

// ---------------------------------------------------------------- nos. 250 and 252: two low dark storeys, white sign boards, the bare walls of the taller houses standing over them
const low252: Draw = (k, lod, t, len) => {
  const H = 7.6, M: MatKey = 'brick_soot'; shops(k, t, len, [0.35, 4.9, len - 0.35], [11, 15], 0.6, 0); shopSign(k, 0.6, 4.6, G, SS.back_issue, 'opal', RED_LETTER, [0.05, 0.05, 0.05], lod); shopSign(k, 5.2, len - 0.6, G, SS.soul_shelf, 'opal', INK, [0.05, 0.05, 0.05], lod); paint(null, 0.6); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); paint([0.045, 0.043, 0.042], 1); k.wall('paint', 0, len, G, H); paint([0.5, 0.48, 0.42], 1); for (const [a, b] of [[1.1, 3.3], [5.6, 8.4]]) k.wall('roofkit', a, b, G + 0.7, H - 0.8, 0.05); paint(null, 0.6); k.box('stone', -0.02, len + 0.02, H - 0.2, H, -0.35, 0.08, ['bottom', 'back']);
};

// ---------------------------------------------------------------- the corner of Eighth: the old savings bank of 1901, enlarged down the avenue in 1926. Empty; its demolition was announced on 5 August 1974. Pale granite in deep-cut
// blocks, very tall arched windows behind bronze grilles, a door between columns under a small pediment, a heavy cornice with a balustrade (research 2, 1013.json: photographs of 1925, 1953 and later, confidence B; heights by eye)
const bank: Draw = (k, lod, _t, len, i) => {
  const M: MatKey = 'limestone', H = 15.5, yf = 12.3, yc = 14.2, street = i === 0, cs = street ? [3.7, len - 3.7] : [4.2, 12.2, 20.2], late = street ? [] : [33, 44], arch = (c: number, w: number): Group => ({ c, w, n: 3, y0: 2.6, y1: yf - 0.8, arch: true }), gs = [...cs.map((c) => arch(c, 3.5)), ...late.map((c) => arch(c, 4.6))], bronze: V3 = [0.11, 0.085, 0.045];
  paint(null, 0.8); k.wall(M, 0, len, FOOT, 1.35, 0); k.wall(M, -0.12, len + 0.12, FOOT, 1.15, 0.12); k.box(LS, -0.2, len + 0.2, 1.15, 1.35, 0, 0.2, ['back'], 1, 0.8); paint(null, 0.96); storey(M, len, 1.35, yf, gs, 0.7, { lit: 0, blinds: 0.05, mull: 'iron' });
  if (lod < 2) for (const g of gs) { const r0 = g.w / 2, ys = g.y1 - r0, N = lod ? 10 : 20, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [g.c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; });
    paint(null, 1); k.strip(LS, ring(r0, 0.16), ring(r0 + 0.5, 0.16)); k.strip(LS, ring(r0 + 0.5, 0), ring(r0 + 0.5, 0.16), true); k.strip(LS, ring(r0, 0), ring(r0, 0.16)); k.box(LS, g.c - 0.35, g.c + 0.35, g.y1 - 0.1, g.y1 + 0.85, 0, 0.32, ['back'], 1, 0.8);
    // the bronze grille before the glass
    paint(bronze, 0.95); const nx = lod ? 5 : 9; for (let q = 1; q < nx; q++) { const x = g.c - r0 + (g.w * q) / nx, dx = x - g.c; k.wall('roofkit', x - 0.025, x + 0.025, g.y0, ys + Math.sqrt(Math.max(0, r0 * r0 - dx * dx)), -0.5); } for (let y = g.y0 + 0.9; y < ys + 0.2; y += lod ? 1.8 : 0.9) k.wall('roofkit', g.c - r0, g.c + r0, y - 0.03, y + 0.03, -0.49); }
  if (street) { // the door, long shut
    const c = len / 2, w = 1.5; paint(null, 1); for (const sd of [-1, 1]) { if (lod < 2) k.lathe(LS, [c + sd * (w + 0.45), 1.35, 0.55], [0, 1, 0], [[0.42, 0], [0.36, 0.25], [0.34, 3.9], [0.44, 4.15]], lod ? 8 : 14, [false, false]); else k.wall(LS, c + sd * (w + 0.45) - 0.34, c + sd * (w + 0.45) + 0.34, 1.35, 5.5, 0.3); k.box(LS, c + sd * (w + 0.45) - 0.5, c + sd * (w + 0.45) + 0.5, FOOT, 1.35, 0, 1.05, ['back'], 1, 0.8); }
    k.box(LS, c - w - 1.0, c + w + 1.0, 5.5, 6.3, 0, 1.05, ['back'], 1, 0.6); k.poly(LS, [[c - w - 1.1, 6.3, 1.1], [c + w + 1.1, 6.3, 1.1], [c, 7.5, 1.1]], [0, 0, 1]); if (lod < 2) { k.poly(LS, [[c - w - 1.1, 6.3, 0], [c - w - 1.1, 6.3, 1.1], [c, 7.5, 1.1], [c, 7.5, 0]], [-0.4, 0.9, 0]); k.poly(LS, [[c, 7.5, 0], [c, 7.5, 1.1], [c + w + 1.1, 6.3, 1.1], [c + w + 1.1, 6.3, 0]], [0.4, 0.9, 0]); }
    paint(bronze, 0.9); k.wall('roofkit', c - w, c + w, 0.15, 5.5, 0.14); paint([0.05, 0.04, 0.025], 1); k.wall('roofkit', c - 0.03, c + 0.03, 0.15, 5.5, 0.15); if (lod < 2) { paint([0.17, 0.13, 0.07], 1); for (const sd of [-1, 1]) for (let q = 0; q < 4; q++) k.box('roofkit', c + sd * w / 2 - 0.52, c + sd * w / 2 + 0.52, 0.45 + q * 1.25, 1.4 + q * 1.25, 0.14, 0.18, ['back']);
      paint([0.72, 0.7, 0.62], 1); k.wall('roofkit', c + 0.25, c + 1.25, 1.55, 2.25, 0.2); paint([0.05, 0.05, 0.06], 1); ['THIS OFFICE IS CLOSED', 'THE MONEY LEFT FIRST'].forEach((l, q) => say(k, 'roofkit', l, c + 0.75, 1.98 - q * 0.25, 0.205, 0.11, 0.018, Math.min(1, 0.88 / strokeWidth(l, 0.11)))); }
    for (let q = 0; q < 3; q++) { paint(null, 0.85); k.box(LS, c - w - 0.05, c + w + 0.05, FOOT, 0.15 - q * 0.0 - 0.0, 0.1, 0.55 + q * 0.3, ['back', 'bottom'], 1, 0.8); } }
  // the frieze with the name cut in it, the cornice, the balustrade
  paint(null, 1); k.wall(LS, 0, len, yf, yc - 0.9, 0.04); k.box(LS, 0, len, yf - 0.02, yf + 0.16, 0, 0.16, ['back'], 1, 0.7); band(LS, len, yc - 0.9, yc, 1.0, { dent: 0.4 }); paint([0.17, 0.165, 0.155], 1); const nm = 'FRUGAL SAVINGS BANK'; say(k, 'roofkit', nm, street ? len / 2 : 12.2, yf + 0.3, 0.05, 0.62, 0.085, Math.min(1.1, (street ? len - 3 : 17) / strokeWidth(nm, 0.62)));
  paint(null, 0.95); if (lod === 2) k.wall(LS, 0, len, yc, H, -0.1); else { k.box(LS, 0, len, yc, yc + 0.25, -0.45, 0, ['back', 'bottom'], 1, 0.9); k.box(LS, 0, len, H - 0.2, H, -0.45, 0, ['back'], 1, 0.8); const n = Math.round(len / (lod ? 0.8 : 0.4)); for (let q = 0; q < n; q++) { const x = ((q + 0.5) * len) / n; k.box(LS, x - 0.09, x + 0.09, yc + 0.25, H - 0.2, -0.32, -0.14, ['top', 'bottom', 'back'], 0.95, 0.8); } }
  runs(k, clear(0.4, len - 0.4, gs, 0.7), yf, 6, 0.9, lod); if (lod < 2) { k.rgb = [0.6, len, rnd()]; k.uvMap = (s, y) => [s / len, (yf - y) / 4]; k.wall('streak', 0, len, 8.3, yf, 0.008); k.rgb = null; k.uvMap = null; }
  if (!street) { // the floor set back over the part of 1926
    const f0 = k.f, a = 26, b = len, y0 = H - 1.0, y1 = 19.2; k.f = { ...f0, ox: f0.ox - f0.nx * 3, oz: f0.oz - f0.nz * 3 }; paint(null, 0.95); storey(LS, b, y0, y1, even(a + 1, b - 1, 9).map((q): Group => ({ c: q, w: 1.7, n: 1, y0: y0 + 1.2, y1: y1 - 0.9, arch: true })), 0.3, { lit: 0, blinds: 0.3 }, 0, a); k.box(LS, a - 0.1, b, y1, y1 + 0.35, -0.4, 0.25, ['back'], 1, 0.7); k.f = f0;
    const p = (s: number, d: number) => k.w(s, 0, d), q0 = p(a, -3), q1 = p(b, -3), q2 = p(b, -19.4), q3 = p(a, -19.4), top = q0[1] + y1; k.rgb = [0.075, 0.072, 0.07]; k.worldPoly('roofkit', [[q0[0], top, q0[2]], [q1[0], top, q1[2]], [q2[0], top, q2[2]], [q3[0], top, q3[2]]], [0, 1, 0]); k.rgb = null; paint(null, 0.8); k.poly(LS, [[a, y0, -19.4], [a, y0, -3], [a, y1, -3], [a, y1, -19.4]], [-1, 0, 0]); }
};
/** no. 258, two low storeys between the bank and the wall beside the Palisade: an amusement arcade under a line of bulbs */
const low258: Draw = (k, lod, t, len) => {
  const H = 8.2, M: MatKey = 'brick_soot'; shops(k, t, len, [0.35, len / 2, len - 0.35], [14, 14], 0.45, 1); shopSign(k, 0.5, len - 0.5, G, ['LUCKY QUARTER', 'AMUSEMENTS  PINBALL'], 'neon', TUBE.red, [0.03, 0.03, 0.035], lod); bulbs(k, 0.4, len - 0.4, G + 0.1, 0.3, lod ? 0.45 : 0.3, 0.05, lod); paint(null, 0.7); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); paint(null, 0.9); storey(M, len, G, H, even(0.6, len - 0.6, 4).map((c): Group => ({ c, w: 1.5, n: 1, y0: G + 0.9, y1: H - 0.8 })), 0.2, { lit: 0.1, blinds: 0.7, sill: 'stone' }); k.box('stone', -0.02, len + 0.02, H - 0.22, H, -0.35, 0.12, ['bottom', 'back']);
};

// ================================================================ 233 to 259 W 42nd and the corner of Eighth, the north side west of the Velvet Moon, after photographs of 1971 to 1978 and of the 1980s (research 2: docs/research/buildings/1014.md
// on claude/building-research-74-west). Nine houses where the map has four invented lofts and open ground. Widths by house number (6.1 m a number), heights from their storeys. Signs without a text of their own yet
// carry narrative's older ones from this street.
// ---------------------------------------------------------------- beside the New Rotterdam (photographs in the landmark report LP-1026, pages 11 and 12)
/** no. 216: two storeys behind a blank screen of small square openings, about twenty across, in large square panels; a plain pale band; a pipe rail on the roof */
const screen216: Draw = (k, lod, t, len) => {
  const H = 12.7, y0 = G, y1 = 11.55, n = 21, m = Math.round((y1 - y0) / (len / n)), w = len / n, h = (y1 - y0) / m, PANEL: V3 = [0.33, 0.315, 0.27]; shopRow(k, t, len, 2, [8, 13], [[["MR. LUCKY'S", 'HOT DOGS  PAPAYA DRINK'], 'neon', TUBE.gold, WINE_F], [['RECORDS', '45S  LPS'], 'neon', TUBE.pink, DARK_F]], lod, 0.4, 'brick_paint');
  if (lod === 2) { paint(PANEL, 0.62); k.wall('roofkit', 0, len, y0, y1); }
  else { paint([0.03, 0.03, 0.03], 1); k.wall('roofkit', 0, len, y0, y1, -0.1); for (let i = 0; i <= n; i++) { const s = i * w, big = i % 7 === 0 ? 0.1 : 0.05; paint(PANEL, 0.85 + rnd() * 0.15); k.wall('roofkit', Math.max(0, s - big), Math.min(len, s + big), y0, y1, i % 7 ? 0 : 0.012); } for (let j = 0; j <= m; j++) { const y = y0 + j * h, big = j % 6 === 0 ? 0.1 : 0.05; paint(PANEL, 0.85 + rnd() * 0.15); k.wall('roofkit', 0, len, Math.max(y0, y - big), Math.min(y1, y + big), j % 6 ? 0.004 : 0.014); } }
  paint([0.42, 0.4, 0.35], 1); k.box('roofkit', 0, len, y1, H, -0.3, 0.05, ['back'], 1, 0.85); runs(k, [[0.2, len - 0.2]], y1, 3, 0.6, lod);
  if (lod < 2) { paint([0.12, 0.12, 0.12], 1); for (const y of [H + 0.55, H + 1.05]) k.bar('roofkit', [0, y, -0.2], [len, y, -0.2], 0.05); for (let i = 0; i <= 4; i++) k.bar('roofkit', [(i * len) / 4, H - 0.05, -0.2], [(i * len) / 4, H + 1.05, -0.2], 0.05); }
};
/** a storey of the bay between its two ends */
const storeyIn = (m: MatKey, a: number, b: number, y0: number, y1: number, g: Group[]) => { storey(m, b, y0, y1, g, 0.35, { lit: 0.35, blinds: 0.15, sill: 'stone' }, 0, a); };
/** no. 218: a carved front of pale stone, one wide bay between two broad jointed piers: a round-arched window two storeys high, a pair of arches with discs in
 *  their heads, square windows, a shield high on each pier, a heavy cornice and the foot of a gable */
const stone218: Draw = (k, lod, t, len) => {
  const M: MatKey = 'limestone_smooth', H = 21.4, P = 1.2, c = len / 2, a = P, b = len - P, D = -0.3, R2 = (b - a) / 2 - 0.42, arch = 9.9; shopRow(k, t, len, 1, [15], [[['LOCKS', 'KEYS MADE'], 'opal', INK, CREAM_F]], lod, 0.2, M);
  const at = k.f, bay = (fn: () => void) => { k.f = { ...at, ox: at.ox + at.nx * D, oz: at.oz + at.nz * D }; fn(); k.f = at; }; // the bay lies back between the piers
  paint(null, 0.95); for (const [p, q] of [[0, P], [len - P, len]] as P2[]) k.wall(M, p, q, G, H - 2.3); if (lod < 2) { k.poly(M, [[a, G, 0], [a, G, D], [a, H - 2.3, D], [a, H - 2.3, 0]], [1, 0, 0], 0.55); k.poly(M, [[b, G, D], [b, G, 0], [b, H - 2.3, 0], [b, H - 2.3, D]], [-1, 0, 0], 0.55); paint([0.2, 0.19, 0.165], 1); for (let y = G + 0.55; y < 15.2; y += 0.55) for (const [p, q] of [[0.12, P - 0.06], [len - P + 0.06, len - 0.12]] as P2[]) k.wall('roofkit', p, q, y, y + 0.025, 0.004); }
  bay(() => { paint(null, 0.92); storeyIn(M, a, b, G, 12.3, [{ c, w: R2 * 2, n: 3, y0: G + 0.75, y1: arch + R2, arch: true }]); storeyIn(M, a, b, 12.3, 15.4, [-1, 1].map((e): Group => ({ c: c + e * 0.82, w: 1.3, n: 1, y0: 12.85, y1: 14.3, arch: true }))); storeyIn(M, a, b, 15.4, 18, [-1, 1].map((e): Group => ({ c: c + e * 0.82, w: 1.3, n: 1, y0: 15.9, y1: 17.5 }))); paint(null, 0.9); k.wall(M, a, b, 18, H - 2.3); });
  if (lod < 2) { // the great window's round shafts and hood, the sill course, discs, shields
    paint([0.86, 0.83, 0.76], 0.95); for (const e of [-1, 1]) { const s = c + e * (R2 + 0.16); k.cyl(M, s, D + 0.14, G + 0.4, arch - 0.1, 0.11, 0.11, 8); k.box(M, s - 0.18, s + 0.18, arch - 0.12, arch + 0.14, D, D + 0.32, ['back'], 1, 0.8); }
    const N = 14; for (let i = 0; i < N; i++) { const p = (q: number, r: number): V3 => { const w = Math.PI * (1 - q / N); return [c + r * Math.cos(w), arch + r * Math.sin(w), D + 0.1]; }; k.poly(M, [p(i, R2 + 0.04), p(i, R2 + 0.34), p(i + 1, R2 + 0.34), p(i + 1, R2 + 0.04)].reverse(), [0, 0, 1], 0.85); }
    paint([0.84, 0.81, 0.74], 1); k.box(M, a, b, 12.15, 12.45, D, 0.12, ['back'], 1, 0.7); k.box(M, a, b, 15.3, 15.55, D, 0.05, ['back'], 1, 0.75); const disc = (s: number, y: number, r: number, d: number) => k.poly(M, Array.from({ length: 12 }, (_, i): V3 => [s + r * Math.cos((i / 6) * Math.PI), y + r * Math.sin((i / 6) * Math.PI), d]), [0, 0, 1]); for (const e of [-1, 1]) { paint([0.8, 0.77, 0.7], 0.8); disc(c + e * 0.82, 14.66, 0.24, D - 0.1); disc(c, 14.72, 0.15, D + 0.02);
      const s = e < 0 ? P / 2 : len - P / 2; paint([0.9, 0.87, 0.8], 1); k.box(M, s - 0.42, s + 0.42, 15.8, 17.6, 0, 0.07, ['back'], 1, 0.7); paint([0.62, 0.59, 0.52], 0.8); k.poly(M, [[s - 0.27, 17.35, 0.085], [s - 0.27, 16.6, 0.085], [s, 16.05, 0.085], [s + 0.27, 16.6, 0.085], [s + 0.27, 17.35, 0.085]], [0, 0, 1]); } }
  paint(null, 0.95); k.box(M, -0.02, len + 0.02, H - 2.3, H - 1.75, D, 0.1, ['back'], 1, 0.85); k.box(M, -0.05, len + 0.05, H - 1.75, H - 1.3, D, 0.62, ['back'], 1, 0.6); if (lod < 2) for (let i = 0; i < 12; i++) { const s = ((i + 0.5) * len) / 12; k.box(M, s - 0.11, s + 0.11, H - 2.05, H - 1.75, 0.1, 0.42, ['back', 'top'], 1, 0.7); }
  k.wall(M, 0, len, H - 1.3, H, 0); const g: V3[] = [[0, H - 1.3, 0.12], [len, H - 1.3, 0.12], [c, H + 0.55, 0.12]]; k.poly(M, g, [0, 0, 1]); k.poly(M, [g[2], g[1], [len, H - 1.3, -0.3], [c, H + 0.55, -0.3]], [0.4, 0.9, 0]); k.poly(M, [g[0], g[2], [c, H + 0.55, -0.3], [0, H - 1.3, -0.3]], [-0.4, 0.9, 0]); runs(k, [[0, P], [len - P, len]], H - 2.3, 4, 0.7, lod);
};
export type Sign = [readonly [string, string], 'neon' | 'opal', V3, V3]; const CREAM_F: V3 = [0.3, 0.27, 0.2], DARK_F: V3 = [0.03, 0.03, 0.035], WINE_F: V3 = [0.1, 0.012, 0.015], NAVY_F: V3 = [0.02, 0.03, 0.08];
export const shopRow = (k: Kit, t: FacadeTools, len: number, n: number, kinds: number[], signs: Sign[], lod: Lod, salt: number, m: MatKey, top = G) => { const e = Array.from({ length: n + 1 }, (_, i) => 0.35 + ((len - 0.7) * i) / n); shops(k, t, len, e, kinds, salt, 1); signs.forEach(([text, look, col, field], i) => shopSign(k, 0.45 + ((len - 0.9) * i) / signs.length + 0.08, 0.45 + ((len - 0.9) * (i + 1)) / signs.length - 0.08, top, text, look, col, field, lod)); paint(null, 0.75); k.wall(m, 0, 0.13, FOOT, G); k.wall(m, len - 0.13, len, FOOT, G); };
/** nos. 233 to 239: a wide plain loft of six storeys, six even bays of wide windows, flat bands between, the middle of the parapet a little higher */
const loft233: Draw = (k, lod, t, len) => {
  const M: MatKey = 'brick_soot', H = 22, n = 5, fh = (H - 1.1 - G) / n, cs = even(0.5, len - 0.5, 6); shopRow(k, t, len, 6, [16, 5, 7, 14, 21, 6], [[['PAWN', 'LOANS  WE BUY GOLD'], 'neon', TUBE.gold, DARK_F], [['HATS', '$2 AND UP'], 'opal', INK, CREAM_F], [['BAR', 'BEER  WINE'], 'neon', TUBE.red, WINE_F], [['CAMERAS', 'RADIOS  FILM'], 'opal', RED_LETTER, CREAM_F]], lod, 0.3, M);
  for (let f = 0; f < n; f++) { const y = G + f * fh, g = cs.map((c): Group => ({ c, w: 2.95, n: 3, y0: y + 0.95, y1: y + fh - 0.42 })); paint(null, 0.95); storey(M, len, y, y + fh, g, 0.22, { lit: 0.1, blinds: 0.5, sill: 'stone' }); if (lod < 2) { paint(null, 0.9); k.box('stone', 0, len, y + fh - 0.3, y + fh - 0.16, 0, 0.07, ['back'], 1, 0.8); } runs(k, clear(0.2, len - 0.2, g), y + fh - 0.3, 2, 0.45, lod); }
  paint(null, 0.95); k.wall(M, 0, len, H - 1.1, H); k.box(M, len * 0.33, len * 0.67, H - 0.05, H + 0.6, -0.35, 0, ['bottom'], 1, 0.9); k.box('stone', -0.02, len + 0.02, H - 0.2, H, -0.35, 0.12, ['bottom', 'back']);
};
/** no. 241: the hotel's low entrance under a flat canopy; its tower stands on 43rd Street */
const inn241: Draw = (k, lod, t, len) => {
  const M: MatKey = 'brick_paint', H = 8, e0 = 0.9, e1 = len - 0.9; entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 2, back: 0.35, clad: [0.1, 0.03, 0.03], metal: [0.42, 0.42, 0.41], seeds: [2, 7, 11], titles: ['', '', ''], over: 'HOTEL DICEY' }, lod, t); paint(null, 0.8); k.wall(M, 0, e0, FOOT, G); k.wall(M, e1, len, FOOT, G); k.wall(M, e0, e1, 3.75, G);
  storey(M, len, G, H, even(0.5, len - 0.5, 3).map((c): Group => ({ c, w: 1.15, n: 1, y0: G + 0.9, y1: H - 0.75 })), 0.2, { lit: 0.3, blinds: 0.6, sill: 'stone' }); k.box('stone', -0.02, len + 0.02, H - 0.2, H, -0.35, 0.12, ['bottom', 'back']);
  paint([0.3, 0.3, 0.29], 0.95); k.box('roofkit', 0.3, len - 0.3, 3.65, 3.95, 0, 3.0, ['back'], 1, 0.55); bulbs(k, 0.4, len - 0.4, 3.8, 3.02, lod ? 0.45 : 0.3, 0.05, lod); if (lod < 2) for (const q of [0.6, len - 0.6]) k.bar('iron', [q, 3.95, 2.6], [q, 6.2, 0.02], 0.04); blade(k, { s: len - 0.6, y0: 4.8, y1: 7.6, d0: 0.4, d1: 1.9, text: '', tube: TUBE.red, enamel: DARK_F, trim: [0.42, 0.42, 0.41] }, lod);
};
/** no. 243: one narrow bay of cream blocks in bands, a sign band over the shop, one arched window two floors high */
const shop243: Draw = (k, lod, t, len) => {
  const M: MatKey = 'terracotta_buff', H = 16, y1 = 6.9, c = len / 2; shops(k, t, len, [0.35, len - 0.35], [7], 0.4, 1); paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); paint(null, 1); k.wall(M, 0, len, G, y1); paint([0.3, 0.04, 0.04], 1); k.box('roofkit', 0, len, G, G + 0.12, 0, 0.22, ['back'], 1, 0.6);
  if (lod === 2) { paint([0.42, 0.03, 0.03], 1); k.wall('roofkit', 1.2, len - 1.2, G + 0.9, G + 1.5, 0.03); } else ink(k, "Muddle's", c, G + 0.62, 0.05, 1.15, len - 1.2, { face: 'script', ink: [0.42, 0.03, 0.03] }, lod); const g: Group = { c, w: 3.5, n: 3, y0: y1 + 0.6, y1: H - 1.9, arch: true }; g.y1 = H - 1.6; paint(null, 1); storey(M, len, y1, H, [{ ...g, arch: false, y1: H - 2.6 }], 0.35, { lit: 0.1, blinds: 0.3, mull: 'iron', sill: M });
  { const N = lod === 2 ? 4 : lod ? 8 : 16, r0 = 1.75, y0 = H - 2.6, h = 0.75, top = Array.from({ length: N + 1 }, (_, i) => { const x = -r0 + (2 * r0 * i) / N; return [c + x, y0 + h * Math.sqrt(Math.max(0, 1 - (x / r0) ** 2)), 0.02] as V3; }); paint([0.05, 0.055, 0.06], 1); k.poly('roofkit', [[c - r0, y0, 0.02], [c + r0, y0, 0.02], ...top.slice(1, -1).reverse()] as V3[], [0, 0, 1]); }
  if (lod < 2) { paint(null, 0.82); for (let y = y1 + 0.35; y < H - 0.6; y += 0.42) for (const [a, b] of [[0, c - 2.0], [c + 2.0, len]]) k.wall(M, a, b, y, y + 0.05, 0.006); paint(null, 1); for (let i = 0; i < 9; i++) { const a = -1.0 + (i * 2) / 8, x = c + a * 2.05; k.box(M, x - 0.16, x + 0.16, H - 2.55 + 0.78 * Math.sqrt(Math.max(0, 1 - a * a)), H - 2.05 + 0.78 * Math.sqrt(Math.max(0, 1 - a * a)), 0, 0.1, ['back'], 1, 0.9); } paint([0.3, 0.3, 0.29], 1); k.wall('roofkit', c - 1.75, c + 1.75, (y1 + H - 2) / 2 - 0.25, (y1 + H - 2) / 2 + 0.25, -0.2); }
  paint(null, 0.95); k.box(M, -0.02, len + 0.02, H - 0.35, H, -0.35, 0.14, ['bottom', 'back']); blade(k, { s: 0.45, y0: 7.4, y1: 18.5, d0: 0.5, d1: 1.7, text: "MUDDLE'S", tube: TUBE.red, enamel: CREAM_F, trim: [0.42, 0.42, 0.41] }, lod);
};
/** nos. 245 and 247: a pale loft of five storeys, a wide bay between two narrow ones, a raised carved piece on the parapet */
const loft245: Draw = (k, lod, t, len) => {
  const M: MatKey = LS, H = 21, n = 4, fh = (H - 1.5 - G) / n, c = len / 2; shopRow(k, t, len, 3, [11, 7, 16], [[['LUGGAGE', 'SALE'], 'opal', INK, CREAM_F], [['SHOES', 'FACTORY PRICES'], 'neon', TUBE.gold, DARK_F]], lod, 0.6, M);
  for (let f = 0; f < n; f++) { const y = G + f * fh, a = y + 0.75, b = y + fh - 0.4, g: Group[] = [{ c: 2.05, w: 1.9, n: 2, y0: a, y1: b }, { c, w: 4.7, n: 4, y0: a, y1: b }, { c: len - 2.05, w: 1.9, n: 2, y0: a, y1: b }]; paint(null, 0.96); storey(M, len, y, y + fh, g, 0.28, { lit: 0.12, blinds: 0.4, mull: 'iron', sill: M }); if (lod < 2) for (const q of [0.45, 3.45, len - 3.45, len - 0.45]) { paint(null, 1); k.box(M, q - 0.28, q + 0.28, y, y + fh, 0, 0.13, ['back', 'top', 'bottom'], 1, 0.95); } runs(k, clear(0.2, len - 0.2, g), y + fh, 2, 0.4, lod); }
  paint(null, 0.98); band(M, len, H - 1.5, H - 1.0, 0.35); k.wall(M, 0, len, H - 1.0, H); k.box(M, -0.02, len + 0.02, H - 0.2, H, -0.35, 0.1, ['bottom', 'back']); k.box(M, c - 1.9, c + 1.9, H - 0.05, H + 0.7, -0.35, 0.08, ['bottom'], 1, 0.9); k.poly(M, [[c - 1.9, H + 0.7, 0.08], [c + 1.9, H + 0.7, 0.08], [c, H + 1.5, 0.08]], [0, 0, 1]); k.poly(M, [[c + 1.9, H + 0.7, -0.3], [c - 1.9, H + 0.7, -0.3], [c, H + 1.5, -0.3]], [0, 0, -1]);
};
/** no. 249: one bay, two large arched windows one over the other, chevrons in a band between them, a broad marquee */
const house249: Draw = (k, lod, t, len) => {
  const M: MatKey = 'brick', H = 16, c = len / 2, e0 = 0.55, e1 = len - 0.55, y1 = 5.4, ym = 10.3; entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 2, back: 1.9, clad: [0.05, 0.05, 0.055], metal: [0.42, 0.33, 0.12], seeds: [16, 22, 13], titles: BILLS.boudoir.lines, over: BILLS.boudoir.over }, lod, t); paint(null, 0.8); k.wall(M, 0, e0, FOOT, G); k.wall(M, e1, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); k.wall(M, 0, len, G, y1);
  for (const [a, b] of [[y1, ym], [ym + 1.1, H - 0.9]]) { paint(null, 0.95); storey(M, len, a, b, [{ c, w: 3.7, n: 3, y0: a + 0.35, y1: b - 0.35, arch: true }], 0.3, { lit: 0.15, blinds: 0.4, mull: 'iron', sill: 'stone' }); } paint(null, 0.9); k.wall(M, 0, len, ym, ym + 1.1); if (lod < 2) { paint([0.42, 0.34, 0.2], 1); for (let i = 0; i < 4; i++) { const x = c + (i - 1.5) * 1.15; for (const sd of [-1, 1]) k.poly('roofkit', sd > 0 ? [[x, ym + 0.2, 0.02], [x + 0.16, ym + 0.2, 0.02], [x + 0.56, ym + 0.9, 0.02], [x + 0.4, ym + 0.9, 0.02]] : [[x - 0.16, ym + 0.2, 0.02], [x, ym + 0.2, 0.02], [x - 0.4, ym + 0.9, 0.02], [x - 0.56, ym + 0.9, 0.02]], [0, 0, 1]); } }
  paint([0.06, 0.065, 0.06], 0.95); k.wall('roofkit', 0, len, H - 0.9, H, 0); k.box('roofkit', -0.02, len + 0.02, H - 0.35, H, -0.35, 0.45, ['back'], 1, 0.5); marquee(k, { s0: 0.15, s1: len - 0.15, out: 3.6, nose: 4.0, y: 3.65, board: 1.6, lines: BILLS.boudoir.lines, name: BILLS.boudoir.name, tube: TUBE.white, enamel: [0.02, 0.02, 0.022], trim: [0.44, 0.44, 0.42] }, lod, t);
};
/** nos. 251 and 253: the tallest here, seven storeys of brown brick, broad factory windows between piers, pale caps on top */
const loft251: Draw = (k, lod, t, len) => {
  const M: MatKey = 'brick', H = 27, n = 6, fh = (H - 1.2 - G) / n; shopRow(k, t, len, 3, [15, 7, 6], [[SS.elsewhere, 'neon', TUBE.blue, NAVY_F], [SS.overexposed, 'opal', RED_LETTER, CREAM_F], [SS.plain_brown, 'opal', [0.16, 0.08, 0.03], CREAM_F]], lod, 0.1, M);
  { const x0 = len - 1.75, x1 = len - 0.15; paint([0.42, 0.13, 0.02], 1); k.box('roofkit', x0, x1, 5.0, 9.4, 0.12, 0.5, ['back'], 1, 0.8); paint([0.62, 0.55, 0.4], 1); k.wall('globe', x0 + 0.06, x1 - 0.06, 5.06, 6.7, 0.52); if (lod < 2) { paint([0.62, 0.55, 0.4], 1); ['PEP-UP', 'COLA'].forEach((l, i) => say(k, 'roofkit', l, (x0 + x1) / 2, 8.4 - i * 0.62, 0.53, 0.42, 0.08, Math.min(1, 1.35 / strokeWidth(l, 0.42)))); paint([0.3, 0.05, 0.02], 1); ['SINGED', 'STEAK'].forEach((l, i) => say(k, 'roofkit', l, (x0 + x1) / 2, 6.05 - i * 0.62, 0.54, 0.4, 0.075, Math.min(1, 1.3 / strokeWidth(l, 0.4)))); } } // the soda firm's upright sign beside the movie house
  for (let f = 0; f < n; f++) { const y = G + f * fh, a = y + 0.8, b = y + fh - 0.35, g = [3.35, len - 3.35].map((c): Group => ({ c, w: 4.7, n: 4, y0: a, y1: b })); paint(null, 0.95); storey(M, len, y, y + fh, g, 0.25, { lit: 0.08, blinds: 0.2, mull: 'iron', sill: 'stone' }); if (lod < 2) { paint([0.06, 0.06, 0.06], 1); for (const q of g) for (const v of [0.34, 0.67]) k.wall('roofkit', q.c - q.w / 2, q.c + q.w / 2, a + (b - a) * v - 0.025, a + (b - a) * v + 0.025, -0.2); for (const q of [0.45, len / 2, len - 0.45]) { paint(null, 1); k.box(M, q - 0.38, q + 0.38, y, y + fh, 0, 0.16, ['back', 'top', 'bottom'], 1, 0.95); } } runs(k, clear(0.2, len - 0.2, g), y + fh, 2, 0.4, lod); }
  paint(null, 0.95); k.wall(M, 0, len, H - 1.2, H); paint(null, 1); for (const q of [0.5, len / 2, len - 0.5]) k.box('stone', q - 0.48, q + 0.48, H - 1.1, H + 0.35, -0.2, 0.24, lod === 2 ? ['back', 'bottom'] : ['bottom'], 1, 0.9); k.box('stone', -0.02, len + 0.02, H - 0.22, H, -0.35, 0.1, ['bottom', 'back']);
};
/** nos. 255 and 257: an old brick house painted dark, small windows, a Chinese restaurant over the whole foot of it */
const house255: Draw = (k, lod, t, len) => {
  const M: MatKey = 'brick_paint', H = 18.5, n = 4, fh = (H - 0.9 - G) / n; shopRow(k, t, len, 2, [12, 13], [[SS.soochow, 'neon', TUBE.gold, WINE_F]], lod, 0.8, M); for (let f = 0; f < n; f++) { const y = G + f * fh, g = even(1.0, len - 1.0, 3).map((c): Group => ({ c, w: 1.15, n: 1, y0: y + 0.95, y1: y + fh - 0.5 })); paint(null, 0.95); storey(M, len, y, y + fh, g, 0.2, { lit: f ? 0.1 : 0.7, blinds: 0.6, sill: M }); }
  paint([0.03, 0.03, 0.032], 1); k.wall('roofkit', 0, len, H - 0.9, H, 0); k.box('roofkit', -0.02, len + 0.02, H - 0.45, H, -0.35, 0.5, ['back'], 1, 0.5); if (lod < 2) for (let i = 0; i < 9; i++) { const x = ((i + 0.5) * len) / 9; k.box('roofkit', x - 0.1, x + 0.1, H - 0.85, H - 0.45, 0, 0.34, ['back', 'top']); } blade(k, { s: len / 2, y0: 5.6, y1: 13.2, d0: 0.7, d1: 2.6, text: 'WEST SOOCHOW', tube: TUBE.red, enamel: DARK_F, trim: [0.42, 0.42, 0.41] }, lod);
};
/** no. 259: low and dark, a band of tall arched glass over the shop */
const low259: Draw = (k, lod, t, len) => { const M: MatKey = 'brick_soot', H = 9; shopRow(k, t, len, 1, [2], [[['CIGARS', 'NEWS  CANDY'], 'opal', INK, [0.3, 0.2, 0.03]]], lod, 0.5, M); paint([0.05, 0.05, 0.05], 1); k.wall('paint', 0, len, G, G + 0.02); paint(null, 0.45); storey(M, len, G, H, even(0.4, len - 0.4, 3).map((c): Group => ({ c, w: 1.35, n: 1, y0: G + 0.5, y1: H - 0.8, arch: true })), 0.2, { lit: 0.2, blinds: 0.2, mull: 'iron', sill: 'stone' }); k.box('stone', -0.02, len + 0.02, H - 0.2, H, -0.35, 0.1, ['bottom', 'back']); };
/** the corner of Eighth: a long low white row of two storeys, signs from end to end, a billboard on its flat roof */
const corner660: Draw = (k, lod, t, len, i) => {
  const M: MatKey = 'brick_paint', H = 8, st = i === 1, n = Math.round(len / 4.5), S42: Sign[] = [[SS.whelmed, 'opal', RED_LETTER, CREAM_F], [['PORT AUTHORITY BUS TERMINAL', 'ENTRANCE TO SUBWAY'], 'opal', INK, [0.42, 0.3, 0.02]], [SS.barbers, 'opal', [0.05, 0.08, 0.3], CREAM_F], [SS.nudnicks, 'opal', [0.42, 0.16, 0.02], CREAM_F]], S8: Sign[] = [[["MEN'S WEAR", 'SLACKS $6'], 'neon', TUBE.blue, DARK_F], [['CAMERAS', 'RADIOS  FILM'], 'opal', RED_LETTER, CREAM_F], [['SOUVENIRS', 'POSTCARDS  GIFTS'], 'neon', TUBE.pink, NAVY_F], [SS.nudnicks, 'opal', [0.42, 0.16, 0.02], CREAM_F]];
  shopRow(k, t, len, n, Array.from({ length: n }, (_, q) => [2, 6, 12, 1, 7, 15, 14][(q + i * 3) % 7]), st ? [...S42].reverse() : S8, lod, 0.2 + i * 0.3, M, G + 0.15); paint(null, 0.95); storey(M, len, G, H, even(0.6, len - 0.6, Math.round(len / 3.4)).map((c): Group => ({ c, w: 1.9, n: 2, y0: G + 0.95, y1: H - 0.8 })), 0.2, { lit: 0.15, blinds: 0.6, sill: 'stone' }); k.box('stone', -0.02, len + 0.02, H - 0.25, H, -0.4, 0.14, ['bottom', 'back']); runs(k, [[0.3, len - 0.3]], H - 0.25, 2.2, 0.6, lod);
  if (st) { const a = 6, b = 20, d = -4; paint(null, 0.6); for (let q = a + 0.6; q < b; q += 3.2) k.bar('iron', [q, H - 0.4, d - 1.6], [q, H + 6.6, d - 0.1], 0.09); paint([0.33, 0.31, 0.26], 1); k.box('roofkit', a, b, H + 1.2, H + 7, d - 0.12, d, ['back'], 1, 0.8); k.wall('globe', a + 0.15, b - 0.15, H + 1.35, H + 6.85, d + 0.02); glow(k, [(a + b) / 2, H + 4, d + 0.05], [(b - a) / 2, 0, 0], [0, 2.8, 0], [0, 0, 1], [0.33, 0.31, 0.26], 0.35); if (lod < 2) { ink(k, 'Pep-Up Cola', (a + b) / 2, H + 3.6, d + 0.05, 2.4, b - a - 1, { face: 'script', ink: [0.45, 0.05, 0.03] }, lod); ink(k, 'SIT DOWN LATER', (a + b) / 2, H + 1.9, d + 0.05, 0.95, b - a - 2, { face: 'gothic', ink: [0.05, 0.05, 0.09] }, lod); } else { paint([0.45, 0.05, 0.03], 1); k.wall('globe', a + 1.5, b - 1.5, H + 3.8, H + 5.6, d + 0.05); } paint([0.12, 0.12, 0.12], 0.7); k.poly('roofkit', [[b, H + 1.2, d - 0.14], [a, H + 1.2, d - 0.14], [a, H + 7, d - 0.14], [b, H + 7, d - 0.14]], [0, 0, -1]); }
};
type SouthHouse = Omit<House, 'draw'> & { draw: keyof typeof DRAW };
const DRAW = { loft233, inn241, shop243, loft245, house249, loft251, house255, low259, corner660, bank, low258, harris, arcade, slot, screen216, stone218, lyre: ((k, lod, t, len, i) => lyre(k, lod, t, len, i)) as Draw, loft6, low252 };
/** the houses from the white tower's side to the Palisade: x of the east and west side, height, depth of the lot, what stands lower beside it */
const X = [-715.4, -723.9, -744.9, -751, -774, -792, -802.05], ZN = -1533.62, ZS = -1474.2;
const south = (i: number, h: number, q: Pick<SouthHouse, 'id' | 'name' | 'address' | 'gameId' | 'seed' | 'draw' | 'tint' | 'casts'>, e: number | null, w: number | null, zs = ZS): SouthHouse => ({ ...q, h, faces: [[[X[i], ZN], [X[i + 1], ZN]]], deep: [X[i + 1], X[i], ZN, zs], lots: [...(e === null ? [] : [[X[i], zs, X[i], ZN, e] as [number, number, number, number, number]]), ...(w === null ? [] : [[X[i + 1], ZN, X[i + 1], zs, w] as [number, number, number, number, number]]), [X[i + 1], zs, X[i], zs, 0]] });
/** the north side, west to east wall lines; heights of the neighbors tell where a side wall shows */
const NX = { corner: [-867.5, -831.3], low: [-831.3, -825.2], h255: [-825.2, -813], l251: [-813, -800.8], h249: [-800.8, -794.7], l245: [-794.7, -782.5], s243: [-782.5, -776.4], inn: [-776.4, -770.3], l233: [-770.3, -745.95] } as const, FN = -1564.5, BN = -1594.4;
const north = (at: keyof typeof NX, h: number, q: Pick<SouthHouse, 'id' | 'name' | 'address' | 'gameId' | 'seed' | 'draw' | 'tint' | 'casts'>, w: number | null, e: number | null): SouthHouse => { const [x0, x1] = NX[at]; return { ...q, h, faces: [[[x0, FN], [x1, FN]]], deep: [x0, x1, BN, FN], lots: [...(e === null ? [] : [[x1, FN, x1, BN, e] as [number, number, number, number, number]]), ...(w === null ? [] : [[x0, BN, x0, FN, w] as [number, number, number, number, number]])] }; };
const NORTH: SouthHouse[] = [
  north('l233', 22, { id: 'loft233', name: '233 West 42nd Street', address: '233 West 42nd Street', gameId: 281, seed: 233, draw: 'loft233', tint: { brick_soot: [0.9, 0.9, 0.88] } }, 8, null),
  north('inn', 8, { id: 'inn241', name: 'Hotel entrance', address: '241 West 42nd Street', gameId: 280, seed: 241, draw: 'inn241', tint: { brick_paint: [1.6, 1.5, 1.5] }, casts: [[0, 0.3, 5.8, 3]] }, null, null),
  north('s243', 16, { id: 'shop243', name: '243 West 42nd Street', address: '243 West 42nd Street', gameId: 280, seed: 243, draw: 'shop243', tint: { terracotta_buff: [1.05, 1.0, 0.92] } }, null, 8),
  north('l245', 21, { id: 'loft245', name: '245 West 42nd Street', address: '245 West 42nd Street', gameId: 280, seed: 245, draw: 'loft245', tint: { limestone_smooth: [0.92, 0.9, 0.86] } }, 16, 16),
  north('h249', 16, { id: 'house249', name: '249 West 42nd Street', address: '249 West 42nd Street', gameId: 279, seed: 249, draw: 'house249', tint: { brick: [0.95, 1.0, 0.9] }, casts: [[0, 0.15, 5.95, 3.2]] }, null, null),
  north('l251', 27, { id: 'loft251', name: '251 West 42nd Street', address: '251 West 42nd Street', gameId: 279, seed: 251, draw: 'loft251', tint: { brick: [0.7, 0.72, 0.7] } }, 18.5, 16),
  north('h255', 18.5, { id: 'house255', name: 'West Soochow', address: '255 West 42nd Street', gameId: 278, seed: 255, draw: 'house255', tint: { brick_paint: [0.3, 0.28, 0.27] } }, 9, null),
  north('low', 9, { id: 'low259', name: '259 West 42nd Street', address: '259 West 42nd Street', gameId: 278, seed: 259, draw: 'low259', tint: {} }, 8, null),
  { ...north('corner', 8, { id: 'corner660', name: '660 Eighth Avenue', address: '660 Eighth Avenue', gameId: 920036, seed: 660, draw: 'corner660', tint: { brick_paint: [3.6, 3.0, 2.4] } }, null, null), faces: [[[-867.5, BN], [-867.5, FN]], [[-867.5, FN], [-831.3, FN]]] },
];
const SOUTH: SouthHouse[] = [
  { id: 'screen216', name: '216 West 42nd Street', address: '216 West 42nd Street', gameId: 84, h: 12.7, seed: 216, draw: 'screen216', tint: {}, faces: [[[-676.64, -1534.57], [-684.94, -1534.55]]], lots: [[-684.79, -1506.05, -676.49, -1506.07, 0]] },
  { id: 'stone218', name: '218 West 42nd Street', address: '218 West 42nd Street', gameId: 2876, h: 21.4, seed: 218, draw: 'stone218', tint: { limestone_smooth: [0.92, 0.9, 0.83] }, faces: [[[-684.94, -1534.55], [-690.71, -1534.54]]], lots: [[-690.66, -1506.53, -690.66, -1506.04, 0], [-690.66, -1506.04, -684.79, -1506.05, 0], [-684.79, -1506.05, -684.94, -1534.55, 12.7]] },
  { id: 'savings_bank', name: 'Frugal Savings Bank', address: '658 Eighth Avenue', gameId: 3962, h: 14.2 /* its cornice; an open balustrade stands on it */, seed: 1901, draw: 'bank', tint: { limestone: [0.8, 0.82, 0.84], limestone_smooth: [0.78, 0.8, 0.82] }, faces: [[[-846, -1533.1], [-865.4, -1533.1]], [[-865.4, -1533.1], [-865.4, -1477.3]]], deep: [-865.4, -846, -1533.1, -1477.3], lots: [[-846, -1477.3, -846, -1533.1, 8.2], [-865.4, -1477.3, -846, -1477.3, 0]] },
  { id: 'low258', name: 'Lucky Quarter', address: '258 West 42nd Street', gameId: 3963, h: 8.2, seed: 258, draw: 'low258', tint: {}, faces: [[[-835.1, -1533.1], [-846, -1533.1]]], deep: [-846, -835.1, -1533.1, -1474], lots: [[-835.1, -1474, -835.1, -1533.1, 0], [-846, -1474, -835.1, -1474, 0]] },
  south(0, 24, { id: 'house226', name: 'The Pharaoh', address: '226 West 42nd Street', gameId: 797, seed: 226, draw: 'harris', tint: { limestone_smooth: [0.95, 0.94, 0.92] }, casts: [[0, 0.5, 8, 2.8]] }, null, 21),
  south(1, 21, { id: 'arcade228', name: 'The Playtorium', address: '228 West 42nd Street', gameId: 796, seed: 228, draw: 'arcade', tint: { brick_paint: [5.4, 4.2, 3.1] } }, null, 17.8),
  south(2, 17.8 /* its roof; the stepped gable stands 1.6 m over it */, { id: 'house234', name: '234 West 42nd Street', address: '234 West 42nd Street', gameId: 796, seed: 234, draw: 'slot', tint: { brick_paint: [4.4, 3.4, 2.5] }, casts: [[0, 0.2, 5.9, 3.6]] }, null, null),
  south(3, 21.5, { id: 'lyre', name: 'The Gilded Lyre', address: '236 West 42nd Street', gameId: 795, seed: 236, draw: 'lyre', tint: { terracotta_buff: [0.66, 0.67, 0.7] }, casts: [[0, 4.3, 18.7, 3]] }, 17.8, null),
  south(4, 26, { id: 'loft244', name: '244 West 42nd Street', address: '244 West 42nd Street', gameId: 794, seed: 244, draw: 'loft6', tint: { brick_soot: [0.85, 0.82, 0.8], limestone_smooth: [0.72, 0.7, 0.65] }, casts: [[0, 3, 11, 2.2]] }, 21.5, 7.6),
  south(5, 7.6, { id: 'low250', name: '250 West 42nd Street', address: '250 West 42nd Street', gameId: 794, seed: 250, draw: 'low252', tint: {} }, null, 0, -1502.8),
];

const LIME: BuildingSpec['tint'] = { limestone_smooth: [0.78, 0.77, 0.74] };
export const HOUSES: House[] = [
  { id: 'moon', name: 'The Velvet Moon', address: '229 West 42nd Street', gameId: 3839, h: 26, seed: 229, draw: moon, tint: { brick: [0.86, 0.9, 0.92], terracotta_buff: [0.82, 0.77, 0.68], shopfront: [0.7, 0.5, 0.45] }, faces: [[[-745.87, -1564.42], [-739.51, -1564.41]], [[-739.33, -1565.79], [-722.72, -1565.75]]], casts: [[1, 3.9, 12.7, 2.6]],
    lots: [[-745.89, -1594.43, -745.87, -1564.42, 0], [-739.51, -1564.41, -739.51, -1565.79, 0], [-722.72, -1565.75, -722.74, -1594.38, 18.3]] },
  { id: 'twin215', name: 'The Cormorant and the Daphne', address: '215 West 42nd Street', gameId: 1356, h: 18.3, seed: 215, draw: twin, tint: LIME, faces: [[[-722.72, -1564.37], [-690.79, -1564.29]]], casts: [[0, 0.35, 8.5, 3.5], [0, 12.55, 22.05, 2.6]], lots: [[-722.72, -1565.75, -722.72, -1564.37, 0]] },
  { id: 'house213', name: 'The Madrigal', address: '213 West 42nd Street', gameId: 2293, h: 23.6, seed: 213, draw: narrowHouse, tint: { ...LIME, brick_soot: [1.1, 1.0, 0.95] }, faces: [[[-690.79, -1564.29], [-684.4, -1564.27]]], casts: [[0, 0.2, 6.2, 2.9]], lots: [[-690.8, -1585.61, -690.79, -1564.29, 18.3], [-684.4, -1564.27, -684.41, -1574.07, 21.1]] },
  { id: 'house207', name: 'The Little Valor', address: '207 West 42nd Street', gameId: 782, h: 21.1, seed: 207, draw: victory, tint: { brownstone: [1.35, 1.5, 1.6] }, faces: [[[-684.4, -1564.27], [-663.31, -1564.22]]], casts: [[0, 6, 15.1, 2.6]], lots: [[-663.31, -1564.22, -663.31, -1568.18, 0], [-663.31, -1568.18, -663.32, -1587.82, 18.7]] },
  ...[...SOUTH, ...NORTH].map((q): House => ({ ...q, draw: DRAW[q.draw] })),
  { id: 'rotterdam', name: 'The New Rotterdam', address: '214 West 42nd Street', gameId: 3239, h: 38.2, seed: 214, draw: rotterdam, tint: { limestone_smooth: [0.7, 0.71, 0.66] }, faces: [[[-670.2, -1534.97], [-676.64, -1534.57]]], casts: [[0, 0.15, 6.3, 3.6]], side: { a: [-670.12, -1505.5], b: [-670.12, -1533.6], y0: 17, y1: 34.5, lines: ['42ND STREET', '14 THEATERS', '100 FISTS', 'NO WAITING', 'NO SLEEPING'] }, lots: [[-676.64, -1534.57, -676.49, -1506.07, 12.7], [-670.17, -1528.05, -670.2, -1534.97, 0]] },
  { id: 'palisade', name: 'The Palisade', address: '254 West 42nd Street', gameId: 813, h: 18, seed: 254, draw: palisade, tint: { brick_paint: [3.6, 3.2, 3.4] }, faces: [[[-802.12, -1529.47], [-826.59, -1529.42]]], casts: [[0, 7, 17.3, 2.6]], lots: [[-826.59, -1529.42, -826.46, -1503.61, 0], [-802.12, -1503.61, -802.12, -1529.47, 7.6]] },
  { id: 'ballyhoo', name: 'The Ballyhoo', address: '1481 Broadway', gameId: 1971, h: 18.7, seed: 1481, draw: ballyhoo, tint: { shopfront: [0.5, 0.5, 0.6] }, faces: CURVE.slice(0, -1).map((a, i): [P2, P2] => [a, CURVE[i + 1]]), casts: [[0, 5.2, 14, 3.8]], lots: [[-626.67, -1587.61, -663.31, -1587.61, 0]] },
];
export const DEUCE: Record<string, BuildingSpec> = Object.fromEntries(HOUSES.map((q) => [q.id, house(q)]));
/** the map's outlines on this ground go whole */
const GONE: Record<string, number[]> = { loft233: [-776, -1594.8, -760.4, -1594.8, -760.4, -1564.2, -776, -1564.2], inn241: [-791.15, -1594.8, -775.6, -1594.8, -775.6, -1564.2, -791.15, -1564.2], house249: [-814, -1594.8, -790.85, -1594.8, -790.85, -1564.2, -814, -1564.2], house255: [-844.4, -1594.9, -813.6, -1594.9, -813.6, -1564.2, -844.4, -1564.2], savings_bank: [-866, -1533.4, -857.9, -1533.4, -857.9, -1477, -866, -1477], low258: [-858.1, -1533.4, -834.9, -1533.4, -834.9, -1473.8, -858.1, -1473.8], house226: [-726.2, -1533.75, -718.4, -1533.75, -718.4, -1474.2, -726.2, -1474.2], arcade228: [-756.6, -1533.75, -726.05, -1533.75, -726.05, -1474.1, -756.6, -1474.1], lyre: [-771.8, -1533.7, -756.45, -1533.7, -756.45, -1474.1, -771.8, -1474.1], loft244: [-802.2, -1533.7, -771.65, -1533.7, -771.65, -1474.1, -802.2, -1474.1] };
for (const [id, ring] of Object.entries(GONE)) DEUCE[id].cut = { ring, h: 60 };
export const DEUCE_GROUPS: Record<string, string[]> = Object.fromEntries(HOUSES.map((q) => [q.id, q.id === 'ballyhoo' ? ['ballyhoo', 'nerves'] : [q.id]]));
