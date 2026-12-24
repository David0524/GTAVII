/**
 * 42nd Street from Seventh to Eighth, the movie houses. Each stands in for one that was there in 1974, under narrative's name for it. Sources, for
 * content only: the landmark reports on the block's theaters and press accounts of the Selwyn's collapse (six storeys, brick with terracotta trim), of the
 * Times Square and Apollo's shared limestone front with a central colonnade. Outlines are the game's own footprints; heights are in
 * docs/exteriors/north_massing.json.
 */
import { buildHeroBuilding, type BuildingSpec, type FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd, storey, band, type Group } from '../herald/mercys';
import { BILLS, SHOP_SIGNS as SS } from './bills';
import { blade, collectLights, entrance, marquee, shopSign, wash, INK, RED_LETTER, TUBE, type Lod, type P2, type SignLight, type V3 } from './theater';

const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
const G = 4.6, FOOT = -0.9; // the shop storey; walls run down past the lowest sidewalk
const LS: MatKey = 'limestone_smooth';
const even = (from: number, to: number, n: number): number[] => Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n);
/** the stretches of s0..s1 clear of the windows */
const clear = (s0: number, s1: number, gs: Group[], pad = 0.15): P2[] => { const o: P2[] = []; let s = s0; for (const g of [...gs].sort((a, b) => a.c - b.c)) { o.push([s, g.c - g.w / 2 - pad]); s = g.c + g.w / 2 + pad; } o.push([s, s1]); return o.filter(([a, b]) => b - a > 0.1); };
type Draw = (k: Kit, lod: Lod, t: FacadeTools, len: number, i: number) => void;
interface House { id: string; name: string; address: string; gameId: number; h: number; faces: [P2, P2][]; lots?: [number, number, number, number, number][]; tint: BuildingSpec['tint']; seed: number; draw: Draw; /** marquees for the shadow stand-in: s0, s1, out per face */ casts?: [number, number, number, number][] }
function house(H: House): BuildingSpec {
  const pts = H.faces.flat();
  return { id: H.id, name: H.name, address: H.address, gameId: H.gameId, bbox: bboxOf(pts), collapse: 'faces', floors: [{ kind: 'single', h: H.h }], cornice: { h: 0, proj: 0 }, roofH: H.h, reveal: 0.25, tint: H.tint, seat: pts, ownSigns: true,
    lots: (H.lots ?? []).map(([ax, az, bx, bz, from]) => ({ a: [ax, az] as P2, b: [bx, bz] as P2, from })), faces: H.faces.map(([a, b]) => ({ a, b, kind: 'street' as const })),
    build: (k, oy, lod, t) => H.faces.forEach(([a, b], i) => { begin(k, lod, t, H.seed + i * 101); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; H.draw(k, lod, t, L, i); k.resetState(); }),
    proxy: (k, oy, t) => { H.faces.forEach(([a, b]) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.grime = 1; k.wall('shadow', 0, L, FOOT, H.h, -0.05); }); (H.casts ?? []).forEach(([i, s0, s1, out]) => { k.f = t.frameFor(H.faces[i][0], H.faces[i][1], oy).fr; k.box('shadow', s0, s1, 3.7, 5.9, 0, out, ['back']); }); } };
}
const shops = (k: Kit, t: FacadeTools, len: number, edges: number[], kinds: number[], salt: number, phase: number, h = G) => t.shopFloor(k, len, edges, h, 'brick_paint', kinds.map((kindId, i) => ({ unit: null, door: { s: (edges[i] + edges[i + 1]) / 2 + (i % 2 ? 0.6 : -0.6), w: 0.95, h: 2.25 }, kindId })), false, salt, phase, null);
/** a wall-side pilaster with a plain cap and foot */
const pilaster = (k: Kit, m: MatKey, c: number, w: number, y0: number, y1: number, d: number, lod: Lod) => { k.box(m, c - w / 2, c + w / 2, y0, y1, 0, d, ['back'], 0.95, 0.8); if (lod < 2) { k.box(m, c - w / 2 - 0.08, c + w / 2 + 0.08, y1 - 0.32, y1, 0, d + 0.09, ['back'], 1, 0.6); k.box(m, c - w / 2 - 0.06, c + w / 2 + 0.06, y0, y0 + 0.28, 0, d + 0.07, ['back', 'bottom'], 0.9, 0.7); } };
/** soot washed down a wall from a ledge */
const runs = (k: Kit, gaps: P2[], y1: number, drop: number, power: number, lod: Lod) => { if (lod === 2) return; for (const [a, b] of gaps) { const d = drop * (0.7 + rnd() * 0.6), ph = rnd(); k.rgb = [power * (0.7 + rnd() * 0.5), b - a, ph]; k.uvMap = (s, y) => [(s - a) / (b - a), (y1 - y) / d]; k.wall('streak', a, b, y1 - d, y1, 0.006); } k.rgb = null; k.uvMap = null; };

// ---------------------------------------------------------------- the Velvet Moon, 229 W 42nd (the Selwyn): six storeys of brick with terracotta trim
const moon: Draw = (k, lod, t, len, i) => {
  const B = BILLS.moon, H = 26, TC: MatKey = 'terracotta_buff', main = i === 1, n = main ? 5 : 2, cs = even(0.5, len - 0.5, n);
  if (main) {
    const e0 = 4.15, e1 = 12.45; shops(k, t, len, [0.45, e0 - 0.28], [8], 0.31, 0); shops(k, t, len, [e1 + 0.28, len - 0.45], [12], 0.77, 0); shopSign(k, 0.6, e0 - 0.4, G, SS.papaya_pete, 'opal', [0.02, 0.09, 0.03], [0.3, 0.19, 0.02], lod); shopSign(k, e1 + 0.4, len - 0.6, G, SS.soul_shelf, 'neon', TUBE.pink, [0.05, 0.015, 0.05], lod);
    entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 0.35, clad: [0.085, 0.018, 0.022], metal: [0.36, 0.28, 0.14], seeds: [0, 13], titles: [B.lines[0], B.lines[1]], over: B.over }, lod, t);
    paint(null, 0.7); k.wall('brick', e0, e1, 3.75, G); k.wall('brick', 0, 0.18, FOOT, G); k.wall('brick', len - 0.18, len, FOOT, G);
  } else { shops(k, t, len, [0.45, len - 0.45], [14], 0.12, 1); shopSign(k, 0.75, len - 0.75, G, SS.playtorium, 'neon', TUBE.gold, [0.09, 0.012, 0.01], lod); paint(null, 0.7); k.wall('brick', 0, 0.18, FOOT, G); k.wall('brick', len - 0.18, len, FOOT, G); }
  paint(null, 0.85); band(TC, len, G, G + 0.45, 0.22);
  // second floor: a dance studio's wide windows; three storeys of offices; an arcade under the cornice
  const y2 = G + 0.45, y3 = 9.6, y6 = 20.6, yc = 24.6, g2 = cs.map((c): Group => ({ c, w: 2.3, n: 3, y0: y2 + 0.95, y1: y3 - 0.75 }));
  paint(null, 0.9); storey('brick', len, y2, y3, g2, 0.26, { lit: 0.7, sill: TC, mull: TC });
  if (main) { paint(null, 1); wash(k, clear(1.4, len - 1.4, g2), 6.6, 9.4, 0.02, 0.55, lod); }
  paint(null, 0.9); k.box(TC, 0, len, y3 - 0.22, y3 + 0.1, 0, 0.12, ['back'], 0.95, 0.5);
  const fh = (y6 - y3) / 3; for (let f = 0; f < 3; f++) { const y = y3 + f * fh, gs = cs.map((c): Group => ({ c, w: 2.0, n: 2, y0: y + 0.85, y1: y + fh - 0.62 })); paint(null, 0.92); storey('brick', len, y, y + fh, gs, 0.24, { lit: 0.25, sill: TC }); runs(k, clear(0.1, len - 0.1, gs), y + fh - 0.1, 2.6, 0.5, lod); }
  paint(null, 0.9); k.box(TC, -0.02, len + 0.02, y6 - 0.3, y6 + 0.05, 0, 0.16, ['back'], 0.95, 0.4);
  const g6 = cs.map((c): Group => ({ c, w: 1.7, n: 1, y0: y6 + 0.75, y1: yc - 0.55, arch: true })); paint(null, 0.88); storey('brick', len, y6, yc, g6, 0.26, { lit: 0.2, sill: TC }); runs(k, clear(0.1, len - 0.1, g6), yc, 3, 0.8, lod);
  if (lod < 2) for (let q = 0; q <= n; q++) { const c = q === 0 ? 0.32 : q === n ? len - 0.32 : (cs[q - 1] + cs[q]) / 2; paint(null, 0.92); pilaster(k, TC, c, 0.5, y6 + 0.05, yc, 0.1, lod); }
  paint(null, 0.95); band(TC, len, yc, H - 0.35, 0.75, { dent: 0.36 }); k.box('stone', -0.02, len + 0.02, H - 0.35, H, -0.4, 0.1, ['bottom', 'back']);
  if (main) {
    marquee(k, { s0: 3.9, s1: 12.7, out: 3.7, nose: 1.5, y: 3.65, board: 1.5, lines: B.lines, name: B.name, tube: TUBE.pink, enamel: [0.03, 0.022, 0.1], trim: [0.42, 0.4, 0.36] }, lod, t);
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
  shops(k, t, len, [0.4, e0 - 0.28], [14], 0.2, 0); shops(k, t, len, [e1 + 0.28, len - 0.4], [11], 0.55, 0); shopSign(k, 0.65, e0 - 0.55, G, SS.grandee_cafeteria, 'neon', TUBE.green, [0.02, 0.05, 0.035], lod); shopSign(k, e1 + 0.55, len - 0.65, G, SS.silver_flipper, 'neon', TUBE.white, [0.11, 0.012, 0.012], lod);
  paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.9); band(M, len, G, y1, 0.28);
  const g2 = cs.map((c): Group => ({ c, w: 1.7, n: 1, y0: y1 + 0.8, y1: y2 - 0.65, arch: true })); paint(null, 0.95); storey(M, len, y1, y2, g2, 0.32, { lit: 0.2, blinds: 0.7, sill: M }); paint(null, 0.95); k.box(M, 0, len, y2 - 0.15, y2 + 0.2, 0, 0.22, ['back'], 1, 0.4);
  const g3 = cs.map((c): Group => ({ c, w: 1.25, n: 1, y0: y2 + 1.0, y1: y3 - 1.0 })); paint(null, 0.95); storey(M, len, y2, y3, g3, 0.28, { lit: 0.15, blinds: 0.7, sill: M }); runs(k, clear(0.1, len - 0.1, g3), y3, 4, 0.7, lod);
  if (lod < 2) for (let q = 0; q <= 7; q++) { const c = q === 0 ? 0.42 : q === 7 ? len - 0.42 : (cs[q - 1] + cs[q]) / 2; paint(null, 0.95); pilaster(k, M, c, 0.46, y1, y3, 0.14, lod); }
  paint(null, 0.95); band(M, len, y3, y3 + 1.5, 0.75, { dent: 0.4 }); paint(null, 0.92); k.wall(M, 0, len, y3 + 1.5, H); if (lod < 2) for (const c of even(0.9, len - 0.9, 7)) k.box(M, c - 0.95, c + 0.95, y3 + 1.95, H - 0.45, 0, 0.06, ['back'], 0.95, 0.7); k.box(M, -0.02, len + 0.02, H - 0.25, H, -0.4, 0.14, ['bottom', 'back']);
  paint(null, 1); wash(k, clear(3.2, len - 3.2, g2), 6.2, 9.6, 0.02, 0.35, lod);
  marquee(k, { s0: 6.0, s1: 15.1, out: 3.6, nose: 1.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.red, enamel: [0.1, 0.085, 0.02], trim: [0.44, 0.44, 0.42] }, lod, t);
};

// ---------------------------------------------------------------- the Pharaoh, 226 W 42nd: an Egyptian gateway beside a plain loft front with shops
const pharaoh: Draw = (k, lod, t, len) => {
  const P = 15.4, H = 22.2, S: MatKey = LS, B = BILLS.pharaoh, y1 = 5.1, yk = 19.4, c = P / 2, e0 = 3.3, e1 = 12.1;
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.05, 0.075, 0.09], metal: [0.38, 0.28, 0.1], seeds: [21, 6, 14], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  shops(k, t, len, [0.35, e0 - 0.28], [12], 0.15, 0); shops(k, t, len, [e1 + 0.28, P], [2], 0.8, 0); paint(null, 0.8); k.wall(S, 0, 0.08, FOOT, G); k.wall(S, e0, e1, 3.75, G);
  paint(null, 0.9); k.box(S, 0, P, G, y1, 0, lod === 2 ? 0.05 : 0.36, ['back'], 0.95, 0.5);
  // two leaning towers and the recess between them, four bundled-reed columns before dark glass
  const R0 = 3.6, R1 = P - 3.6, D = lod === 2 ? 0 : -0.9, lean = 0.7, F = lod === 2 ? 0.02 : 0.35;
  for (const [a, b, q] of [[0, R0, 0], [R1, P, 1]] as [number, number, number][]) { const a1 = a + (q ? lean * 0.5 : 0), b1 = b - (q ? 0 : lean * 0.5); paint(null, 0.95); k.poly(S, [[a, y1, F], [b, y1, F], [b1, yk, 0.02], [a1, yk, 0.02]], [0, 0.02, 1], [0.8, 0.8, 0.95, 0.95]); if (q) k.poly(S, [[a, y1, D], [a, y1, F], [a1, yk, 0.02], [a1, yk, D]], [-1, 0, 0], 0.7); else k.poly(S, [[b, y1, F], [b, y1, D], [b1, yk, D], [b1, yk, 0.02]], [1, 0, 0], 0.7);
    if (lod < 2) { k.poly(S, q ? [[P, y1, F], [P, y1, 0], [P, yk, 0], [P, yk, 0.02]] : [[0, y1, 0], [0, y1, F], [0, yk, 0.02], [0, yk, 0]], [q ? 1 : -1, 0, 0], 0.7);
      // painted bands and a seated figure cut in the stone, most of the color gone
      const m = (a + b) / 2; for (const [y, col] of [[7.4, [0.07, 0.12, 0.19]], [7.75, [0.24, 0.07, 0.04]], [17.6, [0.24, 0.07, 0.04]], [17.95, [0.09, 0.16, 0.12]]] as [number, V3][]) { const f = (y - y1) / (yk - y1), d = 0.35 - 0.33 * f + 0.012; paint(col, 1); k.wall('roofkit', m - 1.25, m + 1.25, y, y + 0.22, d); }
      const fig = (pts: P2[]) => { k.poly('roofkit', pts.map(([u, v]) => [m + (q ? -u : u), v, 0.35 - 0.33 * ((v - y1) / (yk - y1)) + 0.014] as V3)[q ? 'reverse' : 'slice'](), [0, 0, 1]); }; paint([0.17, 0.09, 0.05], 1); fig([[-0.75, 9], [0.7, 9], [0.7, 9.35], [-0.75, 9.35]]); fig([[-0.5, 9.35], [0.0, 9.35], [0.05, 11.2], [-0.45, 11.2]]); fig([[0.0, 10.6], [0.62, 10.6], [0.62, 11.0], [0.0, 11.2]]); fig([[0.4, 9.35], [0.62, 9.35], [0.62, 10.6], [0.4, 10.6]]); fig([[-0.55, 11.2], [0.1, 11.2], [0.28, 13.4], [-0.6, 13.4]]); fig([[0.1, 12.6], [0.75, 12.0], [0.8, 12.25], [0.2, 13.1]]); fig([[-0.4, 13.5], [0.12, 13.5], [0.2, 14.4], [-0.45, 14.4]]); paint([0.1, 0.13, 0.16], 1); fig([[-0.5, 14.4], [0.2, 14.4], [0.05, 15.4], [-0.35, 15.4]]); } }
  const ww = (R1 - R0) / 3, gs = even(R0, R1, 3).map((q): Group => ({ c: q, w: ww - 0.9, n: 2, y0: 6.6, y1: 16.6 })), f0 = k.f; k.f = { ...f0, ox: f0.ox + f0.nx * D, oz: f0.oz + f0.nz * D }; paint(null, 0.7); storey(S, R1 + 0.45, y1, yk, gs, 0.2, { lit: 0, blinds: 0.9 }, 0, R0 - 0.45); k.f = f0;
  if (lod < 2) { paint(null, 0.5); k.poly(S, [[R0, y1, D], [R0, y1, 0], [R1, y1, 0], [R1, y1, D]], [0, 1, 0]); k.poly(S, [[R0 - 0.4, yk, 0.02], [R0 - 0.4, yk, D], [R1 + 0.4, yk, D], [R1 + 0.4, yk, 0.02]], [0, -1, 0], 0.35); }
  for (const q of [R0 + 0.35, R0 + ww, R1 - ww, R1 - 0.35]) { paint(null, 0.95); if (lod === 2) k.box(S, q - 0.36, q + 0.36, y1, yk, 0, 0.05, ['back', 'top', 'bottom']); else { k.lathe(S, [q, y1, -0.42], [0, 1, 0], [[0.3, 0], [0.42, 0.5], [0.38, 9.6], [0.34, 9.9]], lod ? 8 : 14, [false, false]); paint([0.3, 0.2, 0.1], 0.9); k.lathe('roofkit', [q, y1 + 9.9, -0.42], [0, 1, 0], [[0.36, 0], [0.34, 0.25], [0.4, 1.0], [0.62, 2.0], [0.6, 2.2], [0.3, 2.2]], lod ? 8 : 14, [false, false]); paint(null, 0.9); k.box(S, q - 0.34, q + 0.34, y1 + 12.1, yk, -0.76, -0.08, ['top'], 0.9, 0.7); } }
  // the hollow cornice, a winged disc under it
  paint(null, 0.95); const N = lod === 2 ? 1 : lod ? 3 : 6, prof = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * Math.PI * 0.5; return [1 - Math.cos(a), Math.sin(a)] as P2; }); for (let i = 0; i < N; i++) { const y = (v: number) => yk + 0.3 + v * 1.7, d = (v: number) => 0.05 + v * 0.75; k.poly(S, [[0, y(prof[i][1]), d(prof[i][0])], [P, y(prof[i][1]), d(prof[i][0])], [P, y(prof[i + 1][1]), d(prof[i + 1][0])], [0, y(prof[i + 1][1]), d(prof[i + 1][0])]], [0, -0.5, 0.85], 0.9 - 0.4 * (i / N)); }
  k.box(S, 0, P, yk, yk + 0.3, 0, 0.2, ['back'], 0.9, 0.5); k.box(S, 0, P, yk + 2.0, H, -0.4, 0.82, ['back', 'bottom'], 1, 0.9); if (lod < 2) { k.poly(S, [[0, yk + 0.3, 0], [0, yk + 0.3, 0.05], [0, yk + 2.0, 0.8], [0, yk + 2.0, 0]], [-1, 0, 0], 0.7); k.poly(S, [[P, yk + 0.3, 0.05], [P, yk + 0.3, 0], [P, yk + 2.0, 0], [P, yk + 2.0, 0.8]], [1, 0, 0], 0.7);
    paint([0.33, 0.1, 0.03], 1); k.lathe('roofkit', [c, yk + 0.95, 0.3], [0, -0.35, 0.94], [[0.5, 0], [0.42, 0.14], [0, 0.2]], lod ? 10 : 18, [false, false]); for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) { paint(([[0.08, 0.13, 0.2], [0.26, 0.17, 0.05], [0.09, 0.15, 0.11]] as V3[])[j], 1); const y = yk + 1.3 - j * 0.24, w = 3.3 - j * 0.7, d = 0.36 - j * 0.03, p: V3[] = [[c + sd * 0.5, y - 0.22, d], [c + sd * w, y - 0.08, d], [c + sd * w, y + 0.06, d], [c + sd * 0.5, y, d]]; k.poly('roofkit', sd > 0 ? p : p.reverse(), [0, -0.3, 0.95]); } }
  runs(k, [[0.3, 3.2], [P - 3.2, P - 0.3]], yk, 5, 0.6, lod);
  // the loft beside it
  const y0 = G, fh = (H - 1.0 - y0) / 4, cs = even(P + 0.4, len - 0.4, 4); shops(k, t, len, [P, P + 5, P + 10, len - 0.35], [5, 14, 7], 0.35, 1); shopSign(k, P + 0.35, P + 4.7, G, SS.sharpshooters, 'neon', TUBE.red, [0.02, 0.02, 0.022], lod); shopSign(k, P + 5.3, P + 9.7, G, SS.steam_table, 'opal', RED_LETTER, [0.16, 0.13, 0.08], lod); shopSign(k, P + 10.3, len - 0.65, G, SS.ritmo_discos, 'neon', TUBE.gold, [0.02, 0.05, 0.09], lod); paint(null, 0.8); k.wall('brick_soot', len - 0.08, len, FOOT, G);
  for (let f = 0; f < 4; f++) { const y = y0 + f * fh, gl = cs.map((q): Group => ({ c: q, w: 2.7, n: 3, y0: y + 0.9, y1: y + fh - 0.6 })); paint(null, 0.92); storey('brick_soot', len, y, y + fh, gl, 0.22, { lit: 0.3, sill: 'stone' }, 0, P); runs(k, clear(P + 0.1, len - 0.1, gl), y + fh, 2.4, 0.5, lod); } paint(null, 0.9); k.box('stone', P, len, H - 1.0, H, -0.35, 0.3, ['back', 'bottom'], 1, 0.6); paint(null, 0.5); k.poly('stone', [[P, H - 1, 0], [len, H - 1, 0], [len, H - 1, 0.3], [P, H - 1, 0.3]], [0, -1, 0]);
  marquee(k, { s0: 2.1, s1: 13.3, out: 3.7, nose: 1.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.gold, enamel: [0.02, 0.055, 0.1], trim: [0.42, 0.3, 0.1] }, lod, t);
  blade(k, { s: c, y0: 7.4, y1: 18.6, d0: 0.8, d1: 2.3, text: B.blade, tube: TUBE.gold, enamel: [0.02, 0.055, 0.1], trim: [0.42, 0.3, 0.1], top: 'sun' }, lod);
};

// ---------------------------------------------------------------- the Gilded Lyre, 236 W 42nd: glazed terracotta round one enormous arch
const lyre: Draw = (k, lod, t, len) => {
  const B = BILLS.lyre, M: MatKey = 'terracotta_buff', H = 21.5, y1 = 5.1, y2 = 17.6, c = len / 2, e0 = 3.2, e1 = len - 3.2, gilt: V3 = [0.42, 0.29, 0.1];
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.2, 0.17, 0.11], metal: [0.4, 0.3, 0.12], seeds: [24, 10, 17], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  shops(k, t, len, [0.35, e0 - 0.28], [3], 0.6, 0); shops(k, t, len, [e1 + 0.28, len - 0.35], [16], 0.25, 0); paint(null, 0.8); k.wall(M, 0, 0.08, FOOT, G); k.wall(M, len - 0.08, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.92); band(M, len, G, y1, 0.3);
  const arch: Group = { c, w: 8.6, n: 5, y0: y1 + 0.5, y1: y2 - 1.1, arch: true }; paint(null, 0.95); storey(M, len, y1, y2, [arch], 0.6, { lit: 0.35, blinds: 0.6, mull: M }); runs(k, clear(0.3, len - 0.3, [arch], 1), y2, 6, 0.6, lod);
  if (lod < 2) { const r = 4.3, ys = arch.y1 - r, N = lod ? 14 : 26, ring = (q: number, d: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [c + q * Math.cos(h), ys + q * Math.sin(h), d] as V3; });
    paint(null, 0.98); k.strip(M, ring(r, 0.2), ring(r + 0.55, 0.2)); k.strip(M, ring(r + 0.55, 0), ring(r + 0.55, 0.2), true); k.strip(M, ring(r, 0), ring(r, 0.2)); for (const sd of [-1, 1]) k.box(M, c + sd * (r + 0.275) - 0.275, c + sd * (r + 0.275) + 0.275, y1, ys, 0, 0.2, ['back', 'top', 'bottom']);
    paint(gilt, 0.8); const n = lod ? 13 : 21; for (let j = 0; j < n; j++) { const h = Math.PI * (1 - (j + 0.5) / n); if (rnd() < 0.18) continue; const x = c + (r + 0.275) * Math.cos(h), y = ys + (r + 0.275) * Math.sin(h); k.lathe('roofkit', [x, y, 0.2], [0, 0, 1], [[0.16, 0], [0.1, 0.09], [0, 0.11]], lod ? 6 : 10, [false, false]); } // gilded bosses, some fallen
    for (const sd of [-1, 1]) for (const q of [0.55, 2.0]) { const x = sd < 0 ? q : len - q; paint(null, 0.95); pilaster(k, M, x, 0.6, y1, y2, 0.18, lod); } }
  paint(null, 0.98); band(M, len, y2, y2 + 1.7, 0.95, { dent: 0.4 }); paint(null, 0.95); k.wall(M, 0, len, y2 + 1.7, H); k.box(M, -0.02, len + 0.02, H - 0.25, H, -0.4, 0.14, ['bottom', 'back']);
  if (lod < 2) { // the lyre over the cornice
    paint(gilt, 0.95); const yb = y2 + 2.0, S = 1.5; for (const sd of [-1, 1]) { const p: P2[] = [[0.16, 0], [0.5, 0.35], [0.62, 0.8], [0.4, 1.25], [0.46, 1.6], [0.72, 1.75]]; for (let j = 0; j + 1 < p.length; j++) k.bar('roofkit', [c + sd * p[j][0] * S, yb + p[j][1] * S, 0.16], [c + sd * p[j + 1][0] * S, yb + p[j + 1][1] * S, 0.16], 0.16); } k.box('roofkit', c - 0.85, c + 0.85, yb + 1.95, yb + 2.1, 0.1, 0.24, ['back']); k.box('roofkit', c - 0.4, c + 0.4, yb - 0.16, yb + 0.12, 0.02, 0.26, ['back']); for (const q of [-0.3, -0.1, 0.1, 0.3]) k.bar('roofkit', [c + q, yb + 0.1, 0.16], [c + q, yb + 1.95, 0.16], 0.03); }
  marquee(k, { s0: 2.0, s1: len - 2.0, out: 3.7, nose: 1.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.red, enamel: [0.14, 0.015, 0.015], trim: [0.42, 0.3, 0.12] }, lod, t);
  blade(k, { s: len - 1.25, y0: 7.0, y1: 16.6, d0: 0.7, d1: 2.2, text: B.blade, tube: TUBE.red, enamel: [0.14, 0.015, 0.015], trim: [0.42, 0.3, 0.12], top: 'step' }, lod);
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
  const n = 6, y0 = y2 + 0.5, fh = (yc - y0) / n; for (let f = 0; f < n; f++) { const y = y0 + f * fh, top = f === n - 1, gs = [c - 1.45, c + 1.45].map((q): Group => ({ c: q, w: 1.9, n: 2, y0: y + 0.9, y1: y + fh - 0.7, arch: top })); paint(null, 0.92); storey(LS, len, y, y + fh, gs, 0.26, { lit: 0.3, sill: LS }); runs(k, clear(0.1, len - 0.1, gs), y + fh, 2.6, 0.6, lod); if (lod < 2 && f % 2) { paint(null, 0.9); k.box(LS, 0, len, y + fh - 0.16, y + fh + 0.06, 0, 0.1, ['back'], 0.95, 0.5); } }
  paint(null, 0.95); band(LS, len, yc, H - 0.5, 0.8, { dent: 0.35 }); paint(green, 0.9); k.box('roofkit', -0.05, len + 0.05, H - 0.5, H, -0.5, 0.2, ['bottom', 'back']);
  marquee(k, { s0: 0.15, s1: len - 0.15, out: 3.6, nose: len - 0.3, y: 3.65, board: 1.3, lines: B.lines, name: B.name, tube: TUBE.gold, enamel: [0.02, 0.05, 0.03], trim: [0.4, 0.3, 0.12] }, lod, t);
  blade(k, { s: c, y0: 12.4, y1: 27.6, d0: 0.75, d1: 2.3, text: B.blade, tube: TUBE.gold, enamel: [0.02, 0.05, 0.03], trim: [0.4, 0.3, 0.12], top: 'step' }, lod);
};

// ---------------------------------------------------------------- the Palisade, 254 W 42nd (the Anco, 1904): its carved front hacked flat and painted over
const palisade: Draw = (k, lod, t, len) => {
  const B = BILLS.palisade, M: MatKey = 'brick_paint', H = 18, y1 = 5.1, y2 = 10.4, y3 = 14.6, e0 = 7.8, e1 = 16.7, cs = even(0.8, len - 0.8, 6);
  entrance(k, { s0: e0, s1: e1, top: 3.75, pairs: 3, back: 1.9, clad: [0.14, 0.02, 0.02], metal: [0.42, 0.42, 0.41], seeds: [15, 8, 23], titles: B.lines, over: B.over, boxOffice: true }, lod, t);
  shops(k, t, len, [0.4, 4.0, e0 - 0.28], [6, 12], 0.44, 0); shops(k, t, len, [e1 + 0.28, len - 0.4], [15], 0.9, 1); shopSign(k, 0.7, 3.72, G, SS.deuce_donut, 'opal', [0.25, 0.05, 0.1], [0.28, 0.16, 0.2], lod); shopSign(k, e1 + 0.6, len - 0.7, G, SS.empire_skeeball, 'neon', TUBE.red, [0.02, 0.03, 0.08], lod);
  paint(null, 0.8); k.wall(M, 0, 0.13, FOOT, G); k.wall(M, len - 0.13, len, FOOT, G); k.wall(M, e0, e1, 3.75, G); paint(null, 0.85); k.box(M, 0, len, G, y1, 0, 0.1, ['back'], 0.9, 0.6);
  // the windows bricked up or painted shut, pale scars where the pilasters and pediments were
  const g2 = cs.filter((_, i) => i !== 2 && i !== 3).map((c): Group => ({ c, w: 1.6, n: 1, y0: y1 + 1.2, y1: y2 - 1.0 })), g3 = cs.map((c): Group => ({ c, w: 1.4, n: 1, y0: y2 + 0.9, y1: y3 - 0.9 })); paint(null, 0.95); storey(M, len, y1, y2, g2, 0.2, { lit: 0.1, blinds: 1, sill: M }); paint(null, 0.95); storey(M, len, y2, y3, g3, 0.2, { lit: 0.15, blinds: 1, sill: M }); paint(null, 0.95); k.wall(M, 0, len, y3, H); k.box('stone', -0.02, len + 0.02, H - 0.25, H, -0.4, 0.12, ['bottom', 'back']);
  if (lod < 2) { const scar = (a: number, b: number, y: number, z: number) => { const v = 1.0 + rnd() * 0.35; paint([3.4 * v, 3.1 * v, 3.6 * v], 0.8); k.wall('brick_paint', a, b, y, z, 0.008); }; for (let q = 0; q <= 6; q++) { const c = q === 0 ? 0.42 : q === 6 ? len - 0.42 : (cs[q - 1] + cs[q]) / 2; scar(c - 0.24, c + 0.24, y1 + 0.3 + rnd() * 0.8, y3 - rnd() * 0.5); } scar(0.1, len - 0.1, y3 + 0.2, y3 + 0.62); }
  runs(k, clear(0.2, len - 0.2, g3), y3, 5, 0.9, lod); runs(k, [[0.3, len - 0.3]], H - 0.25, 2.6, 0.7, lod); paint(null, 1); wash(k, [[e0 + 0.4, e1 - 0.4]], 6.4, 9.6, 0.02, 0.35, lod);
  marquee(k, { s0: 7.0, s1: 17.5 - 0.2, out: 3.6, nose: 1.5, y: 3.65, board: 1.45, lines: B.lines, name: B.name, tube: TUBE.white, enamel: [0.13, 0.015, 0.015], trim: [0.44, 0.44, 0.42] }, lod, t);
  blade(k, { s: 12.2, y0: 7.2, y1: 17, d0: 0.7, d1: 2.2, text: B.blade, tube: TUBE.red, enamel: [0.03, 0.03, 0.035], trim: [0.44, 0.44, 0.42] }, lod);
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
    paint(TUBE.red, 1); k.wall('globe', 0, len, 3.78, 3.83, 0.03); paint(TUBE.gold, 1); k.wall('globe', 0, len, 4.34, 4.39, 0.03);
    k.rgb = [0.8, len / 2, 0]; k.uvMap = (s, _y, d) => [s - len / 2, d]; t.pavePool(k, -0.3, len + 0.3, 0.02, 3.4); k.rgb = null; k.uvMap = null;
  }
  // three storeys of ribbon windows between enamel bands with steel lines
  const fh = (H - 1.6 - G) / 3; for (let f = 0; f < 3; f++) { const y = G + f * fh, w0 = y + 1.45, w1 = y + fh - 0.35, n = Math.max(1, Math.round(len / 1.7)); paint(CREAM, 0.95); k.wall('paint', 0, len, y, w0, 0, [0.75, 0.75, 1, 1]); k.wall('paint', 0, len, w1, y + fh);
    for (let q = 0; q < n; q++) { const a = (q * len) / n, b = ((q + 1) * len) / n, m = (a + b) / 2; k.rgb = t.glassRGB(rnd() < 0.35, rnd(), (b - a) / 2, rnd() < 0.4 ? 0.5 + rnd() : 99, w1 - w0); k.uvMap = (s, v) => [s - m, v - w0]; k.wall('glass', a, b, w0, w1); k.rgb = null; k.uvMap = null; if (lod < 2) { paint(BLACK, 1); k.box('paint', a - 0.04, a + 0.04, w0, w1, 0, 0.06, ['back', 'top', 'bottom']); } }
    if (lod < 2) { paint(STEEL, 0.95); for (const v of [w0 - 0.07, w1, y + 0.55, y + 0.75]) k.box('roofkit', -e, len + e, v, v + 0.07, 0, 0.08, ['back', 'left', 'right'], 1, 0.6); } }
  paint(CREAM, 0.95); k.wall('paint', 0, len, H - 1.6, H); paint(BLACK, 1); k.wall('paint', 0, len, H - 1.2, H - 0.45, 0.01); paint(STEEL, 1); k.box('roofkit', -e, len + e, H - 0.12, H, -0.35, 0.12, ['bottom', 'back', 'left', 'right']); runs(k, [[0, len]], H - 1.6, 3, 0.4, lod);
  if (main) {
    marquee(k, { s0: 5.2, s1: 14.0, out: 3.8, nose: 8.8, y: 3.65, board: 1.5, lines: B.lines, name: B.name, tube: TUBE.red, enamel: BLACK, trim: STEEL }, lod, t);
    blade(k, { s: 16.4, y0: 7.2, y1: 18.2, d0: 0.7, d1: 2.4, text: B.blade, tube: TUBE.red, enamel: BLACK, trim: STEEL, top: 'step' }, lod);
  }
};

const LIME: BuildingSpec['tint'] = { limestone_smooth: [0.78, 0.77, 0.74] };
export const HOUSES: House[] = [
  { id: 'moon', name: 'The Velvet Moon', address: '229 West 42nd Street', gameId: 3839, h: 26, seed: 229, draw: moon, tint: { brick: [0.86, 0.9, 0.92], terracotta_buff: [0.82, 0.77, 0.68], shopfront: [0.7, 0.5, 0.45] }, faces: [[[-745.87, -1564.42], [-739.51, -1564.41]], [[-739.33, -1565.79], [-722.72, -1565.75]]], casts: [[1, 3.9, 12.7, 2.6]],
    lots: [[-745.89, -1594.43, -745.87, -1564.42, 0], [-739.51, -1564.41, -739.51, -1565.79, 0], [-722.72, -1565.75, -722.74, -1594.38, 18.3]] },
  { id: 'twin215', name: 'The Cormorant and the Daphne', address: '215 West 42nd Street', gameId: 1356, h: 18.3, seed: 215, draw: twin, tint: LIME, faces: [[[-722.72, -1564.37], [-690.79, -1564.29]]], casts: [[0, 0.35, 8.5, 3.5], [0, 12.55, 22.05, 2.6]], lots: [[-722.72, -1565.75, -722.72, -1564.37, 0]] },
  { id: 'house213', name: 'The Madrigal', address: '213 West 42nd Street', gameId: 2293, h: 23.6, seed: 213, draw: narrowHouse, tint: { ...LIME, brick_soot: [1.1, 1.0, 0.95] }, faces: [[[-690.79, -1564.29], [-684.4, -1564.27]]], casts: [[0, 0.2, 6.2, 2.9]], lots: [[-690.8, -1585.61, -690.79, -1564.29, 18.3], [-684.4, -1564.27, -684.41, -1574.07, 21.1]] },
  { id: 'house207', name: 'The Little Valor', address: '207 West 42nd Street', gameId: 782, h: 21.1, seed: 207, draw: victory, tint: { brownstone: [1.35, 1.5, 1.6] }, faces: [[[-684.4, -1564.27], [-663.31, -1564.22]]], casts: [[0, 6, 15.1, 2.6]], lots: [[-663.31, -1564.22, -663.31, -1568.18, 0], [-663.31, -1568.18, -663.32, -1587.82, 18.7]] },
  { id: 'pharaoh', name: 'The Pharaoh', address: '226 West 42nd Street', gameId: 796, h: 22.2, seed: 226, draw: pharaoh, tint: { limestone_smooth: [0.72, 0.66, 0.55] }, faces: [[[-726.14, -1533.68], [-756.54, -1533.62]]], casts: [[0, 2.1, 13.3, 2.6]], lots: [[-726.14, -1474.3, -726.14, -1533.68, 4.7]] },
  { id: 'lyre', name: 'The Gilded Lyre', address: '236 West 42nd Street', gameId: 795, h: 21.5, seed: 236, draw: lyre, tint: { terracotta_buff: [0.95, 0.88, 0.76] }, faces: [[[-756.54, -1533.62], [-771.74, -1533.59]]], casts: [[0, 2, 13.2, 2.6]] },
  { id: 'rotterdam', name: 'The New Rotterdam', address: '214 West 42nd Street', gameId: 3239, h: 38.2, seed: 214, draw: rotterdam, tint: { limestone_smooth: [0.7, 0.71, 0.66] }, faces: [[[-670.2, -1534.97], [-676.64, -1534.57]]], casts: [[0, 0.15, 6.3, 3.6]], lots: [[-676.64, -1534.57, -676.49, -1506.07, 12.7], [-670.17, -1528.05, -670.2, -1534.97, 0]] },
  { id: 'palisade', name: 'The Palisade', address: '254 West 42nd Street', gameId: 813, h: 18, seed: 254, draw: palisade, tint: { brick_paint: [3.6, 3.2, 3.4] }, faces: [[[-802.12, -1529.47], [-826.59, -1529.42]]], casts: [[0, 7, 17.3, 2.6]], lots: [[-826.59, -1529.42, -826.46, -1503.61, 0]] },
  { id: 'ballyhoo', name: 'The Ballyhoo', address: '1481 Broadway', gameId: 1971, h: 18.7, seed: 1481, draw: ballyhoo, tint: { shopfront: [0.5, 0.5, 0.6] }, faces: CURVE.slice(0, -1).map((a, i): [P2, P2] => [a, CURVE[i + 1]]), casts: [[0, 5.2, 14, 3.8]], lots: [[-626.67, -1587.61, -663.31, -1587.61, 0]] },
];
export const DEUCE: Record<string, BuildingSpec> = Object.fromEntries(HOUSES.map((q) => [q.id, house(q)]));
export const DEUCE_GROUPS: Record<string, string[]> = Object.fromEntries(HOUSES.map((q) => [q.id, [q.id]]));
/** every marquee's underside and letter boards and every blade sign, for the light bake; `oy`: the house's ground height, as the loader seats it */
export const signLights = (oy: (house: BuildingSpec) => number): SignLight[] => Object.values(DEUCE).flatMap((h) => collectLights(() => buildHeroBuilding(h, oy(h), { night: true, lod: 2 })));
