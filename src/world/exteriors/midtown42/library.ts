/**
 * The Public Library (building 5110, Fifth Avenue between 40th and 42nd Streets), 1911: white marble gone gray and black by 1974. A porch of three
 * deep arches between paired columns, long wings of arched windows, the lions in front. Behind, toward Bryant Park, the bookstacks' thin slits of
 * window under the reading room's great arches. The whole stands 1.35 m up on its terrace
 * (docs/exteriors/ENGINE_REQUEST_NORTH.md asks for the walkable ground). The walls are ours; roofs and light courts stay the map's (its heights: 22, 24, 35 m).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { begin, paint, rnd, storey, band, type Group } from '../herald/mercys';
import { ashlar, body, type Clear } from './carve';
import { column, runs } from './terminal';
import { walls } from './shadows';
import type { Lod, P2, V3 } from './theater';

const M: MatKey = 'limestone_smooth', FOOT = -3, R: MatKey = 'roofkit';
/** sockle, foot of the columns, foot of the entablature, top of the cornice, parapet (= the map's roof) */
const Y = { base: 5.0, sill: 5.9, ent: 15.9, cornice: 19.8, top: 22 };
const BRONZE: V3 = [0.07, 0.065, 0.045], CARVED: V3 = [0.4, 0.385, 0.35], MARBLE: V3 = [0.47, 0.46, 0.43];
type Side = { a: P2; b: P2; kind: 'wing' | 'porch' | 'cheek' | 'street' | 'park' | 'step' };
const SIDES: Side[] = [
  { a: [-68.6, -1410.9], b: [-68.8, -1452.3], kind: 'wing' }, { a: [-68.8, -1452.3], b: [-62.5, -1452.3], kind: 'cheek' }, { a: [-62.5, -1452.3], b: [-62.5, -1480.1], kind: 'porch' },
  { a: [-62.5, -1480.1], b: [-69, -1480.2], kind: 'cheek' }, { a: [-69, -1480.2], b: [-69.1, -1524.2], kind: 'wing' }, { a: [-69.1, -1524.2], b: [-148.5, -1524.1], kind: 'street' },
  { a: [-148.5, -1524.1], b: [-148.6, -1513.7], kind: 'step' }, { a: [-148.6, -1513.7], b: [-148.3, -1416.5], kind: 'park' }, { a: [-148.3, -1416.5], b: [-148.4, -1410.9], kind: 'step' }, { a: [-148.4, -1410.9], b: [-68.6, -1410.9], kind: 'street' }];

/** a marble lion lying on its high plinth, looking along the frame's normal; about 4 m long, its plinth 5 m. A box from far off */
function lion(k: Kit, s: number, d: number, lod: Lod) {
  const y = 2.5, z = 1.32, HL = 2.75, HW = 1.35; paint(null, 0.95); k.box(M, s - HW, s + HW, -0.6, y, d - HL, d + HL, ['bottom'], 1, 0.7); if (lod === 2) { paint(MARBLE, 1); k.box(R, s - 0.75, s + 0.75, y, y + 2.4, d - 2.2, d + 1.9, ['bottom']); return; }
  k.box(M, s - HW - 0.16, s + HW + 0.16, y - 0.22, y, d - HL - 0.16, d + HL + 0.16, [], 1, 0.6); k.box(M, s - HW - 0.14, s + HW + 0.14, -0.6, 0.45, d - HL - 0.14, d + HL + 0.14, ['bottom'], 0.9, 0.6);
  const L = (p: number[][], g = 1, m = lod ? 10 : 16, sub = lod ? 2 : 4) => { paint(MARBLE, g); body(k, R, p.map(([a, b, c, e, o]) => [s + o * z, y + b * z, d + a * z, c * z, e * z]), m, sub, y); }; // [d, y, half width, half height, s]
  L([[-1.95, 0.52, 0.38, 0.4, 0], [-1.5, 0.62, 0.6, 0.6, 0], [-0.8, 0.62, 0.5, 0.52, 0], [-0.1, 0.72, 0.47, 0.58, 0], [0.4, 0.95, 0.52, 0.76, 0], [0.75, 1.02, 0.44, 0.72, 0]], 0.92); // haunch, flank, chest
  L([[0, 1.25, 0.46, 0.56, 0], [0.4, 1.42, 0.66, 0.78, 0], [0.8, 1.54, 0.66, 0.75, 0], [1.08, 1.6, 0.52, 0.58, 0]], 0.62); // the mane: a dark core under two rings of locks combed back and down
  for (const [r0, r1, m, off] of [[0.44, 0.62, lod ? 9 : 12, 0], [0.62, 0.66, lod ? 9 : 13, 0.5]]) for (let e = 0; e < m; e++) { const h = ((e + off) / m) * 2 * Math.PI, c = Math.sin(h), q = Math.cos(h), up = q > -0.6 ? 0 : -0.12, b = off ? 0.45 : 0.98, w = 0.5 + rnd() * 0.12; L([[b + 0.1, 1.62 + q * r0, 0.12, 0.12, c * r0], [b - 0.15, 1.56 + q * r1 * 1.08, 0.22, 0.2, c * r1], [b - w, 1.42 + q * r1 * 1.04 + up, 0.2, 0.17, c * r1 * 0.98], [b - w - 0.3, 1.2 + q * r1 * 0.88 + up, 0.09, 0.09, c * r1 * 0.88]], 0.82 + rnd() * 0.18, lod ? 6 : 8, lod ? 2 : 3); }
  L([[0.86, 1.2, 0.42, 0.34, 0], [0.98, 0.7, 0.36, 0.28, 0], [1.0, 0.2, 0.22, 0.2, 0]], 0.8); // the beard of the mane on the chest
  L([[1.0, 1.72, 0.42, 0.44, 0], [1.28, 1.76, 0.41, 0.4, 0], [1.46, 1.68, 0.31, 0.3, 0]]); L([[1.4, 1.56, 0.27, 0.21, 0], [1.66, 1.5, 0.24, 0.18, 0]]); L([[1.3, 1.33, 0.24, 0.12, 0], [1.6, 1.3, 0.18, 0.09, 0]], 0.8); // skull and brow, broad muzzle, jaw
  for (const q of [-1, 1]) { L([[0.45, 0.42, 0.24, 0.42, q * 0.46], [0.9, 0.24, 0.18, 0.22, q * 0.45], [1.6, 0.17, 0.16, 0.16, q * 0.44], [1.85, 0.16, 0.21, 0.16, q * 0.44], [2.02, 0.12, 0.18, 0.11, q * 0.44]]); L([[-1.7, 0.5, 0.2, 0.42, q * 0.48], [-1.3, 0.5, 0.26, 0.48, q * 0.56], [-0.8, 0.32, 0.22, 0.3, q * 0.62]], 0.95); L([[-0.95, 0.13, 0.13, 0.12, q * 0.72], [-0.3, 0.12, 0.13, 0.11, q * 0.72], [-0.05, 0.11, 0.16, 0.1, q * 0.72]]); // forelegs and paws, thighs, hind feet
    L([[1.0, 2.1, 0.13, 0.14, q * 0.4], [1.06, 2.22, 0.09, 0.09, q * 0.43]], 0.9, 6, 1); paint([0.1, 0.095, 0.085], 1); const e = 1.5; k.box(R, s + z * (q * 0.17 - 0.055), s + z * (q * 0.17 + 0.055), y + 1.76 * z, y + 1.81 * z, d + (e - 0.1) * z, d + (e + 0.11) * z, ['back']); }
  paint([0.1, 0.095, 0.085], 1); k.box(R, s - 0.1 * z, s + 0.1 * z, y + 1.6 * z, y + 1.67 * z, d + 1.6 * z, d + 1.83 * z, ['back']); k.box(R, s - 0.19 * z, s + 0.19 * z, y + 1.385 * z, y + 1.415 * z, d + 1.5 * z, d + 1.76 * z, ['back']); L([[-1.75, 0.2, 0.08, 0.09, 0.2], [-1.6, 0.14, 0.09, 0.09, 0.7], [-1.0, 0.12, 0.08, 0.08, 0.98], [-0.6, 0.12, 0.11, 0.1, 0.95]], 0.95, 6);
}
/** the terrace along Fifth Avenue: a retaining wall with a balustrade, a broad flight of steps in the middle, lions beside it, urns, two flagpoles.
 *  Frame: s from the south end, d = 0 at the wall's face (x = TX) */
/** The terrace is drawn only once engine's collision has it (docs/exteriors/library_terrace.json, made by tools/exteriors/north_terrace.ts): people
 *  walking through stone are worse than a flat front. Whoever adds the collision sets this true; nothing else changes. */
export const TERRACE_SOLID: boolean = false;
const RISE = 1.35, LIFT = TERRACE_SOLID ? RISE : 0, TX = -52, RUN = 0.4, RISERS = 9, STEP_HALF = 17;
function terrace(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  begin(k, lod, t, 1911); const { fr, L } = t.frameFor([TX, -1410.9], [TX, -1524.2], oy); k.f = fr; const c = 55.3, a = c - STEP_HALF, b = c + STEP_HALF, H = RISE, deep = -17.2; // (the porch's middle)
  paint(null, 0.62); k.poly('stone', [[0, H, 0], [L, H, 0], [L, H, deep], [0, H, deep]], [0, 1, 0]); if (lod < 2) { paint(null, 0.4); for (let d = -1.6; d > deep; d -= 1.6) k.poly('stone', [[0, H + 0.004, d + 0.012], [L, H + 0.004, d + 0.012], [L, H + 0.004, d - 0.012], [0, H + 0.004, d - 0.012]], [0, 1, 0]); for (let s = 1.6; s < L; s += 1.6) k.poly('stone', [[s - 0.012, H + 0.004, 0], [s + 0.012, H + 0.004, 0], [s + 0.012, H + 0.004, deep], [s - 0.012, H + 0.004, deep]], [0, 1, 0]); }
  for (const [p, q] of [[0, a], [b, L]] as P2[]) { paint(null, 0.8); k.wall(M, p, q, -0.8, H, 0); ashlar(k, M, p, q, -0.1, H - 0.1, [], 0, lod, 0.5, 1.4); paint(null, 0.95); k.box(M, p, q, H - 0.02, H + 0.2, -0.42, 0.12, ['bottom'], 1, 0.7); k.box(M, p, q, H + 0.86, H + 1.06, -0.4, 0.08, [], 1, 0.6); // coping, rail, posts and balusters between
    const n = Math.round((q - p) / 3.6); for (let i = 0; i <= n; i++) { const s = p + 0.3 + (i * (q - p - 0.6)) / n; paint(null, 0.95); k.box(M, s - 0.3, s + 0.3, H + 0.2, H + 0.9, -0.42, 0.1, ['bottom', 'top'], 1, 0.8); if (i === n || lod === 2) continue; const m = lod ? 8 : 10, w = (q - p - 0.6) / n; for (let j = 1; j < m; j++) { const x = s + (j * w) / m; if (lod) { k.box(M, x - 0.08, x + 0.08, H + 0.2, H + 0.87, -0.24, -0.08, ['bottom', 'top', 'back'], 1, 0.6); } else k.lathe(M, [x, H + 0.2, -0.16], [0, 1, 0], [[0.1, 0], [0.07, 0.1], [0.115, 0.26], [0.06, 0.5], [0.095, 0.66]], 6, [false, false]); } } }
  for (const [s, sg] of [[0, -1], [L, 1]]) { paint(null, 0.75); k.poly(M, sg < 0 ? [[s, -0.8, deep], [s, -0.8, 0], [s, H, 0], [s, H, deep]] : [[s, -0.8, 0], [s, -0.8, deep], [s, H, deep], [s, H, 0]], [sg, 0, 0]); }
  // the steps, worn pale in the middle
  const h = H / RISERS; if (lod === 2) { const D = RISERS * RUN, l = Math.hypot(D, H); paint(null, 0.75); k.poly(M, [[a, 0, D], [b, 0, D], [b, H, 0], [a, H, 0]], [0, D / l, H / l]); } else for (let i = 0; i < RISERS; i++) { const y1 = H - i * h, d = i * RUN; paint(null, 0.55); k.wall(M, a, b, y1 - h, y1, d); for (const [p, q, g] of [[a, c - 9, 0.8], [c - 9, c + 9, 0.98], [c + 9, b, 0.8]]) { paint(null, g); k.poly(M, [[p, y1 - h, d + RUN], [q, y1 - h, d + RUN], [q, y1 - h, d], [p, y1 - h, d]], [0, 1, 0]); } }
  paint(null, 0.6); k.wall(M, a, b, -0.8, 0, RISERS * RUN);
  for (const e of [-1, 1]) { lion(k, c + e * (STEP_HALF + 1.4), 0.9, lod);
    const p = c + e * 30, d = -3.2; paint(null, 0.95); k.box(M, p - 1.1, p + 1.1, H, H + 0.9, d - 1.1, d + 1.1, ['bottom'], 1, 0.7); paint([0.16, 0.15, 0.09], 1); k.lathe(R, [p, H + 0.9, d], [0, 1, 0], [[0.95, 0], [0.9, 0.25], [0.55, 0.5], [0.62, 1.1], [0.4, 1.7], [0.42, 2.3], [0.16, 2.6]], lod ? 8 : 14, [false, false]); paint([0.42, 0.42, 0.4], 1); k.lathe(R, [p, H + 3.4, d], [0, 1, 0], [[0.13, 0], [0.06, 18.5]], 6, [false, false]); paint([0.5, 0.38, 0.14], 1); k.lathe(R, [p, H + 21.9, d], [0, 1, 0], [[0.02, 0], [0.2, 0.2], [0.02, 0.4]], 8, [false, false]); // flagpoles on cast bronze feet
    for (const [s, q] of [[c + e * 23.5, -1.3], [e < 0 ? 1.6 : L - 1.6, -1.3]]) { paint(null, 0.95); k.box(M, s - 0.6, s + 0.6, H, H + 1.3, q - 0.6, q + 0.6, ['bottom'], 1, 0.7); paint(MARBLE, 0.92); k.lathe(R, [s, H + 1.3, q], [0, 1, 0], [[0.42, 0], [0.24, 0.16], [0.3, 0.35], [0.75, 0.85], [0.68, 1.2], [0.9, 1.42], [0.8, 1.45]], lod ? 8 : 16, [false, true]); } // urns
    // a fountain against the wall beside the porch: a niche, a seated figure, a basin with a lip
    const s = c + e * 17.4, w = -16.9; paint(null, 0.95); k.box(M, s - 2.1, s + 2.1, H, H + 4.9, w - 0.3, w + 1.0, ['back', 'bottom'], 1, 0.75); k.box(M, s - 2.3, s + 2.3, H + 4.7, H + 5.1, w - 0.3, w + 1.25, ['back'], 1, 0.6); if (lod === 2) continue;
    const N = lod ? 8 : 14, y1 = H + 2.9; paint([0.13, 0.125, 0.115], 1); k.wall(R, s - 1.25, s + 1.25, H + 1.0, y1, w + 1.005); k.poly(R, Array.from({ length: N + 1 }, (_, j) => [s + 1.25 * Math.cos((j / N) * Math.PI), y1 + 1.25 * Math.sin((j / N) * Math.PI), w + 1.005] as V3), [0, 0, 1]);
    paint(MARBLE, 0.95); k.lathe(R, [s, H, w + 1.5], [0, 1, 0], [[0.7, 0], [0.5, 0.25], [1.35, 0.75], [1.6, 0.95], [1.6, 1.05]], lod ? 10 : 18, [false, false]); paint([0.05, 0.065, 0.07], 1); k.poly(R, Array.from({ length: 12 }, (_, j) => [s + 1.45 * Math.cos((j / 12) * 2 * Math.PI), H + 0.98, w + 1.5 - 1.45 * Math.sin((j / 12) * 2 * Math.PI)] as V3), [0, 1, 0]);
    const F = (p: number[][], g = 1) => { paint(MARBLE, g); body(k, R, p.map((v) => [s + e * v[0], H + 1.1 + v[1], w + 1.0 + v[2], v[3], v[4] ?? v[3]]), lod ? 7 : 12, lod ? 1 : 3); }; F([[0.1, 0.4, 0.15, 0.5, 0.4], [0.05, 1.1, 0.12, 0.38, 0.28], [0, 1.6, 0.15, 0.45, 0.28], [0, 1.85, 0.15, 0.2]]); F([[0, 2.0, 0.2, 0.18], [0, 2.3, 0.22, 0.2]]); F([[0.2, 0.45, 0.3, 0.32], [-0.35, 0.6, 0.7, 0.26], [-0.4, 0, 0.75, 0.2]]); F([[0.45, 1.6, 0.15, 0.18], [0.75, 1.1, 0.3, 0.14], [0.55, 0.75, 0.55, 0.11]]); F([[-0.45, 1.6, 0.15, 0.18], [-0.8, 2.0, 0.2, 0.13], [-0.6, 2.5, 0.2, 0.1]]); F([[0.4, 0.1, 0.35, 0.6, 0.35], [-0.5, 0.05, 0.6, 0.4, 0.3]], 0.75); }
  k.resetState();
}
/** a bay's window: tall, arched, in a carved ring with a keystone */
const ring = (k: Kit, g: Group, w: number, d: number, lod: Lod) => {
  const r = g.w / 2, ys = g.y1 - r, N = lod ? 10 : 20, at = (q: number, e: number) => Array.from({ length: N + 1 }, (_, j) => { const h = Math.PI * (1 - j / N); return [g.c + q * Math.cos(h), ys + q * Math.sin(h), e] as V3; });
  k.strip(M, at(r, d), at(r + w, d)); k.strip(M, at(r + w, 0), at(r + w, d), true); k.strip(M, at(r, 0), at(r, d)); k.box(M, g.c - w * 0.7, g.c + w * 0.7, g.y1 - 0.1, g.y1 + w * 1.5, 0, d * 2.2, ['back'], 1, 0.7);
};
/** entablature, cornice and parapet; the same line round the whole building */
function crown(k: Kit, len: number, proj: number, lod: Lod) {
  if (lod < 2) for (let s = 0.4; s < len - 1.5; s += 1.2 + rnd() * 2.6) { const w = 0.6 + rnd() * 1.6; if (rnd() < 0.7) runs(k, s, Math.min(len - 0.1, s + w), Y.top - 0.32, 1.6 + rnd() * 0.3, 0.9, 0.02); if (rnd() < 0.6) runs(k, s, Math.min(len - 0.1, s + w), 17.9, 2 + rnd() * 3.5, 0.9, 0.022); }
  paint(null, 0.95); k.wall(M, 0, len, Y.ent, 17.9); band(M, len, 17.9, Y.cornice, proj, { dent: 0.6 }); paint(null, 0.9); k.wall(M, 0, len, Y.cornice, Y.top); k.box(M, -0.04, len + 0.04, Y.top - 0.3, Y.top + 0.05, -0.3, 0.16, ['bottom'], 1, 0.5);
  if (lod < 2) { k.box(M, 0, len, Y.ent, Y.ent + 0.5, 0, 0.18, ['back'], 1, 0.5); const n = Math.max(1, Math.round(len / 3)); paint(null, 0.5); for (let j = 0; j < n; j++) k.wall(M, ((j + 0.14) * len) / n, ((j + 0.86) * len) / n, Y.cornice + 0.55, Y.top - 0.5, 0.012); } // the balustrade's dark gaps, flat
}
function build(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  if (TERRACE_SOLID) terrace(k, oy, lod, t);
  SIDES.forEach((S, i) => {
    begin(k, lod, t, 1911 + i * 7); const { fr, L: len } = t.frameFor(S.a, S.b, oy + LIFT); k.f = fr; const c = len / 2;
    if (S.kind === 'wing') { // five arched bays between half columns; the outer end is a plain pavilion with one window and a gable
      const south = i === 0, P = 9.5, p0 = south ? 0 : len - P, a = south ? P : 0, b = south ? len : len - P, n = 5, w = (b - a) / n, cs = Array.from({ length: n }, (_, j) => a + (j + 0.5) * w), all = [...cs, p0 + P / 2];
      paint(null, 0.72); storey(M, len, FOOT, Y.base, all.map((q): Group => ({ c: q, w: 1.5, n: 1, y0: 1.5, y1: 3.9 })), 0.4, { lit: 0.3, sill: M }); if (lod < 2) for (const y of [0.5, 1.2, 4.3]) { paint(null, 0.4); k.wall(M, 0, len, y, y + 0.035, 0.008); } paint(null, 0.85); k.box(M, 0, len, Y.base - 0.35, Y.base, 0, 0.75, ['back'], 1, 0.4);
      const g = all.map((q): Group => ({ c: q, w: 3.0, n: 3, y0: Y.sill, y1: 13.6, arch: true })); paint(null, 0.92); storey(M, len, Y.base, Y.ent, g, 0.7, { lit: 0.55, blinds: 0, sill: M }); ashlar(k, M, 0, len, Y.base, Y.ent, g.map((q): Clear => ({ s0: q.c - 1.95, s1: q.c + 1.95, y0: q.y0 - 0.2, y1: q.y1 + 0.5, arch: true })), 0, lod, 1, 2); if (lod < 2) for (const q of g) { paint(null, 1); ring(k, q, 0.42, 0.14, lod); }
      for (let j = 0; j <= n; j++) { const q = Math.min(b - 0.75, Math.max(a + 0.75, a + j * w)); column(k, q, 0.1, Y.base, Y.ent, 0.6, lod); if (lod < 2) runs(k, q + 0.75, q + 1.35, Y.ent, 7, 0.8, 0.012); }
      if (lod < 2) for (const e of [p0 + 0.9, p0 + P - 0.9]) { paint(null, 0.95); k.box(M, e - 0.6, e + 0.6, Y.base, Y.ent, 0, 0.3, ['back', 'bottom'], 1, 0.75); }
      crown(k, len, 1.1, lod); paint(null, 0.95); const q = p0 + P / 2; k.box(M, p0 + 0.02, p0 + P - 0.02, Y.cornice, Y.cornice + 0.3, 0, 0.9, ['back', 'bottom']); k.poly(M, [[p0 + 0.02, Y.cornice + 0.3, 0.8], [p0 + P - 0.02, Y.cornice + 0.3, 0.8], [q, Y.cornice + 2.5, 0.8]], [0, 0, 1]);
      for (const [x0, y0, x1, y1] of [[p0 + 0.02, Y.cornice + 0.3, q, Y.cornice + 2.5], [q, Y.cornice + 2.5, p0 + P - 0.02, Y.cornice + 0.3]]) { const l = Math.hypot(x1 - x0, y1 - y0); k.poly(M, [[x0, y0, 0.8], [x1, y1, 0.8], [x1, y1, 0], [x0, y0, 0]], [-(y1 - y0) / l, (x1 - x0) / l, 0]); }
    } else if (S.kind === 'porch') { // three arches as deep as a room, bronze doors far back; paired columns; an attic with the name over it
      const w = 5.0, step = 8.7, cs = [c - step, c, c + step], g = cs.map((q): Group => ({ c: q, w, n: 1, y0: 0.45, y1: 12.6, arch: true })), D = 3.4; paint(null, 0.92); storey(M, len, FOOT, Y.ent, g, D, { lit: 0.9, blinds: 0, sill: M });
      for (const q of g) { const m = q.c, z = -D + 0.03; paint(null, 0.55); k.wall(M, m - w / 2, m + w / 2, 5.6, 6.6, z); paint(BRONZE, 1); k.wall(R, m - 1.6, m + 1.6, 0.45, 5.6, z); paint(null, 0.6); for (const e of [-1, 1]) k.wall(M, Math.min(m + e * 1.6, m + (e * w) / 2), Math.max(m + e * 1.6, m + (e * w) / 2), 0.45, 5.6, z); if (lod === 2) continue;
        paint([0.12, 0.11, 0.08], 1); for (const e of [-0.8, 0.8]) for (const y of [0.8, 2.3, 3.8]) k.box(R, m + e - 0.6, m + e + 0.6, y, y + 1.2, z, z + 0.06, ['back']); paint(BRONZE, 1); for (const e of [-1.25, 0, 1.25]) k.box(R, m + e - 0.06, m + e + 0.06, 6.6, 12.4 - Math.abs(e) * 0.4, z, z + 0.08, ['back']); for (const y of [8.6, 10.3]) k.box(R, m - w / 2, m + w / 2, y, y + 0.1, z, z + 0.08, ['back', 'left', 'right']);
        paint(null, 1); ring(k, q, 0.6, 0.22, lod); paint([1, 0.8, 0.5], 0.9); k.lathe('globe', [m, 7.2, -1.7], [0, -1, 0], [[0.05, -0.5], [0.34, 0], [0.3, 0.5], [0.05, 0.75]], lod ? 6 : 10, [false, true]); paint(BRONZE, 1); k.bar(R, [m, 7.7, -1.7], [m, 12.5, -1.7], 0.04); }
      // two pairs of columns between the arches, a single one at each end beside a solid pier (after photographs, docs/refs/exteriors.md)
      for (const q of [-0.5, 0.5]) { const e = c + q * step; paint(null, 0.9); k.box(M, e - 1.7, e + 1.7, FOOT, 2.6, 0, 1.75, ['back', 'bottom'], 1, 0.7); for (const o of [-0.85, 0.85]) column(k, e + o, 0.9, 2.6, Y.ent, 0.58, lod); }
      for (const e of [-1, 1]) { const x = c + e * (1.5 * step - 1.55), out = e < 0 ? 0 : len, a = Math.min(x + e * 0.75, out), b = Math.max(x + e * 0.75, out); paint(null, 0.9); k.box(M, Math.min(x - 0.8, x + 0.8), Math.max(x - 0.8, x + 0.8), FOOT, 2.6, 0, 1.75, ['back', 'bottom'], 1, 0.7); column(k, x, 0.9, 2.6, Y.ent, 0.58, lod); if (b - a > 0.3) { paint(null, 0.93); k.box(M, a, b, FOOT, Y.ent, 0, 1.75, ['back', 'bottom'], 1, 0.75); } }
      for (const q of g) { const z = -D + 0.05, y = 5.6; paint(null, 1); k.box(M, q.c - 2.1, q.c + 2.1, y, y + 0.35, z, z + 0.5, ['back'], 1, 0.5); if (lod < 2) { k.poly(M, [[q.c - 2.1, y + 0.35, z + 0.4], [q.c + 2.1, y + 0.35, z + 0.4], [q.c, y + 1.35, z + 0.4]], [0, 0, 1]); for (const e of [-1, 1]) { const A: V3[] = [[q.c + e * 2.1, y + 0.35, z + 0.4], [q.c, y + 1.35, z + 0.4], [q.c, y + 1.35, z], [q.c + e * 2.1, y + 0.35, z]]; k.poly(M, e > 0 ? A.reverse() : A, [e * 0.43, 0.9, 0]); } } } // a small gable over each door
      paint(null, 0.95); k.box(M, 0, len, Y.ent, 17.9, 0, 1.75, ['back'], 1, 0.6); const f = k.f; k.f = { ...f, ox: f.ox + f.nx * 1.75, oz: f.oz + f.nz * 1.75 }; band(M, len, 17.9, Y.cornice, 1.1, { dent: 0.6 }); k.f = f; k.box(M, 0, len, 17.9, Y.cornice, 0, 1.75, ['back', 'front', 'bottom']); // (the cornice's ends)
      k.box(M, 0.3, len - 0.3, Y.cornice, 24.4, -1.2, 0.3, ['bottom'], 1, 0.8); if (lod < 2) { k.box(M, 0.1, len - 0.1, 24.1, 24.6, -1.4, 0.55, ['bottom'], 1, 0.4); paint([0.12, 0.11, 0.1], 1); letters(k, R, 'THE PUBLIC LIBRARY', c, 16.55, 1.77, 0.8, 0.01, 2, 0.35); for (let j = 0; j < 7; j++) runs(k, 1.5 + j * 3.6, 3 + j * 3.6, 24, 3.6, 0.9, 0.312);
        const at = [-1.5 * step + 1.55, -0.5 * step - 0.85, -0.5 * step + 0.85, 0.5 * step - 0.85, 0.5 * step + 0.85, 1.5 * step - 1.55]; // six figures, each over a column, robed, no two alike
        at.forEach((o, n) => { const e = c + o, y = Y.cornice, z = 1.05, t = rnd() - 0.5, B = (p: number[][], v = 1) => { paint(CARVED, v); body(k, R, p.map((u) => [e + u[0], y + u[1], z + u[2], u[3], u[4] ?? u[3]]), lod ? 7 : 12, lod ? 1 : 3); };
          B([[0, 0.15, 0, 0.5, 0.42], [t * 0.1, 1.1, 0.02, 0.42, 0.34], [t * 0.2, 2.0, 0, 0.36, 0.28], [t * 0.15, 2.7, 0, 0.46, 0.28], [t * 0.1, 2.95, 0, 0.2]]); B([[t * 0.1, 3.1, 0.03, 0.15], [t * 0.1, 3.4, 0.05, 0.2, 0.22]]); B([[0.42, 2.7, 0, 0.14], [0.55, 2.1, 0.12 + t * 0.2, 0.12], [n % 2 ? 0.2 : 0.5, n % 3 ? 2.0 : 2.6, 0.34, 0.09]]); B([[-0.42, 2.7, 0, 0.14], [-0.56, 2.05, 0.1, 0.12], [-0.3, n % 2 ? 1.6 : 2.3, 0.34, 0.09]]);
          if (lod < 2) for (let f = 0; f < 4; f++) B([[-0.3 + f * 0.2, 2.0, 0.26, 0.06], [-0.34 + f * 0.24 + t * 0.1, 1.0, 0.34, 0.08], [-0.38 + f * 0.26, 0.1, 0.4, 0.09]], f % 2 ? 0.8 : 1.05); if (n === 2) B([[0.45, 2.0, 0.35, 0.3, 0.06], [0.45, 2.4, 0.38, 0.3, 0.06]]); }); // folds; one holds a tablet
        for (const o of [-step, 0, step]) { paint(null, 0.8); k.wall(M, c + o - 2.5, c + o + 2.5, 20.6, 23.4, 0.312); paint(null, 1); for (const [x0, x1, y0, y1] of [[-2.7, 2.7, 20.4, 20.6], [-2.7, 2.7, 23.4, 23.6], [-2.7, -2.5, 20.4, 23.6], [2.5, 2.7, 20.4, 23.6]]) k.box(M, c + o + x0, c + o + x1, y0, y1, 0.3, 0.42, ['back']); } }
      { const x0 = 3.4, x1 = len - 3.4, y = 24.4, h = 4.3, z = -2.6, zb = -11, T = (s: number, v: number, d: number): V3 => [s, v, d]; paint(null, 0.92); k.poly(M, [T(x0, y - 1.5, z), T(x1, y - 1.5, z), T(x1, y, z), T(c, y + h, z), T(x0, y, z)], [0, 0, 1]); const l = Math.hypot(c - x0, h); // the gable behind the attic, its roof running back
        for (const e of [-1, 1]) { const s = e < 0 ? x0 : x1, A = (a: V3[]) => (e > 0 ? a : [...a].reverse()), N: V3 = [(e * h) / l, (c - x0) / l, 0]; paint([0.13, 0.17, 0.145], 0.9); k.poly(R, A([T(s, y, z + 0.5), T(c, y + h, z + 0.5), T(c, y + h, zb), T(s, y, zb)]).slice().reverse(), N); paint(null, 1); k.poly(M, A([T(s, y - 0.55, z + 0.5), T(c, y + h - 0.55, z + 0.5), T(c, y + h, z + 0.5), T(s, y, z + 0.5)]).slice().reverse(), [0, 0, 1]); if (lod < 2) { paint(null, 0.45); k.poly(M, A([T(s, y - 0.55, z), T(c, y + h - 0.55, z), T(c, y + h - 0.55, z + 0.5), T(s, y - 0.55, z + 0.5)]).slice().reverse(), [-N[0], -N[1], 0]); } paint(null, 0.8); k.poly(M, e < 0 ? [T(s, y - 1.5, zb), T(s, y - 1.5, z), T(s, y, z), T(s, y, zb)] : [T(s, y - 1.5, z), T(s, y - 1.5, zb), T(s, y, zb), T(s, y, z)], [e, 0, 0]); } }
    } else if (S.kind === 'cheek') { paint(null, 0.88); k.wall(M, 0, len, FOOT, Y.ent); crown(k, len, 0.5, lod); if (lod < 2) runs(k, 0.6, len - 0.6, Y.ent, 9, 0.7, 0.01);
    } else if (S.kind === 'street') { // 40th and 42nd Streets: flat pilasters, the same arches
      const n = 13, w = len / n, cs = Array.from({ length: n }, (_, j) => (j + 0.5) * w); paint(null, 0.72); storey(M, len, FOOT, Y.base, cs.map((q): Group => ({ c: q, w: 1.5, n: 1, y0: 1.5, y1: 3.9 })), 0.35, { lit: 0.3, sill: M }); paint(null, 0.85); k.box(M, 0, len, Y.base - 0.35, Y.base, 0, 0.35, ['back'], 1, 0.4);
      paint(null, 0.9); storey(M, len, Y.base, Y.ent, cs.map((q): Group => ({ c: q, w: 2.6, n: 2, y0: Y.sill, y1: 13.4, arch: true })), 0.55, { lit: 0.45, sill: M }); if (lod < 2) for (let j = 0; j <= n; j++) { const q = Math.min(len - 0.6, Math.max(0.6, j * w)); paint(null, 0.95); k.box(M, q - 0.5, q + 0.5, Y.base, Y.ent, 0, 0.24, ['back', 'bottom'], 1, 0.75); if (rnd() < 0.6) runs(k, q - 0.45, q + 0.45, Y.ent, 8, 0.7, 0.25); }
      crown(k, len, 1.0, lod);
    } else if (S.kind === 'step') { paint(null, 0.85); k.wall(M, 0, len, FOOT, Y.ent); crown(k, len, 0.6, lod);
    } else { // toward the park: the stacks' slits, seven floors high, then the reading room
      const n = 27, w = len / n, H = 35, cs = Array.from({ length: n }, (_, j) => (j + 0.5) * w); paint(null, 0.72); k.wall(M, 0, len, FOOT, 2.4); k.box(M, 0, len, 2.1, 2.4, 0, 0.35, ['back'], 1, 0.5);
      paint(null, 0.88); storey(M, len, 2.4, 20.6, cs.map((q): Group => ({ c: q, w: 0.95, n: 1, y0: 3.4, y1: 19.4 })), 0.55, { lit: 0.35, blinds: 0, sill: M }); if (lod < 2) for (const q of cs) { paint(BRONZE, 1); for (let y = 5.6; y < 19; y += 2.28) k.box(R, q - 0.47, q + 0.47, y, y + 0.32, -0.55, -0.42, ['back', 'left', 'right']); }
      paint(null, 0.95); k.box(M, 0, len, 20.6, 21.2, 0, 0.4, ['back'], 1, 0.4); const m = 9, v = len / m, g = Array.from({ length: m }, (_, j): Group => ({ c: (j + 0.5) * v, w: 4.4, n: 4, y0: 22.6, y1: 30.4, arch: true })); paint(null, 0.93); k.wall(M, 0, len, 20.6, 21.2); storey(M, len, 21.2, 32.2, g, 0.6, { lit: 0.85, blinds: 0, sill: M });
      if (lod < 2) for (let j = 0; j <= m; j++) { const q = Math.min(len - 1, Math.max(1, j * v)); if (j < m) { paint(null, 1); ring(k, g[j], 0.5, 0.16, lod); } paint(null, 0.95); k.box(M, q - 0.9, q + 0.9, 21.2, 32.2, 0, 0.3, ['back', 'bottom'], 1, 0.8); runs(k, q - 0.8, q + 0.8, 32.2, 9, 0.8, 0.31); }
      paint(null, 0.95); band(M, len, 32.2, 33.8, 1.0, { dent: 0.7 }); k.wall(M, 0, len, 32.2, 33.8); k.wall(M, 0, len, 33.8, H); k.box(M, -0.04, len + 0.04, H - 0.25, H + 0.05, -0.3, 0.14, ['bottom'], 1, 0.5);
    }
    k.resetState();
  });
}
const shadow: NonNullable<BuildingSpec['proxy']> = (k, oy, t) => {
  const S = 'shadow' as const, up = oy + LIFT; for (const s of SIDES) walls(k, up, t, [s], FOOT, s.kind === 'park' ? 35 : Y.top, 1);
  { const { fr, L } = t.frameFor(SIDES[2].a, SIDES[2].b, up); k.f = fr; k.box(S, 0, L, Y.ent, Y.cornice, -0.5, 2.6, ['back']); k.box(S, 0.3, L - 0.3, Y.cornice, 24.5, -1.3, 0.4, ['bottom']); for (const q of [-1.5, -0.5, 0.5, 1.5]) { const e = Math.min(L - 1.75, Math.max(1.75, L / 2 + q * 8.7)); k.box(S, e - 1.7, e + 1.7, FOOT, 2.6, 0, 1.75, ['back', 'bottom']); for (const o of [-0.85, 0.85]) k.box(S, e + o - 0.5, e + o + 0.5, 2.6, Y.ent, 0.4, 1.4, ['top', 'bottom']); } }
  if (TERRACE_SOLID) { const { fr, L } = t.frameFor([TX, -1410.9], [TX, -1524.2], oy); k.f = fr; const c = 55.3; for (const [p, q] of [[0, c - STEP_HALF], [c + STEP_HALF, L]]) k.box(S, p, q, -0.5, RISE + 1, -0.35, 0, ['bottom']); k.wall(S, c - STEP_HALF, c + STEP_HALF, -0.5, RISE, 0); for (const e of [-1, 1]) { const s = c + e * (STEP_HALF + 1.4); k.box(S, s - 1.35, s + 1.35, -0.5, 2.5, -1.85, 3.65, ['bottom']); k.box(S, s - 0.7, s + 0.7, 2.5, 3.6, -1.6, 3.2, ['bottom']); k.box(S, s - 0.85, s + 0.85, 3.3, 5.5, 1.2, 2.9, ['bottom']); } }
};
/** what a body can't pass or can stand on, in world x, z and heights over the building's base (its own drawn numbers) */
export function terraceSolids(): { name: string; x: [number, number]; z: [number, number]; y: [number, number]; walk?: boolean }[] {
  const Z = (s: number) => -1410.9 - s, c = 55.3, a = c - STEP_HALF, b = c + STEP_HALF, L = 113.3, o: ReturnType<typeof terraceSolids> = [], put = (name: string, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, walk = false) => { o.push({ name, x: [TX + d0, TX + d1], z: [Z(s1), Z(s0)], y: [y0, y1], ...(walk ? { walk } : {}) }); };
  put('terrace', 0, L, -17.2, 0, -0.8, RISE, true); for (let i = 1; i < RISERS; i++) put(`step ${i}`, a, b, (i - 1) * RUN, i * RUN, -0.8, RISE - (i * RISE) / RISERS, true);
  put('balustrade south', 0, a, -0.42, 0.1, -0.8, RISE + 1.06); put('balustrade north', b, L, -0.42, 0.1, -0.8, RISE + 1.06);
  for (const e of [-1, 1]) { const n = e < 0 ? 'south' : 'north', l = c + e * (STEP_HALF + 1.4), p = c + e * 30; put(`lion plinth ${n}`, l - 1.51, l + 1.51, -2.01, 3.81, -0.8, 2.5); put(`lion ${n}`, l - 0.95, l + 0.95, -1.9, 3.3, 2.5, 5.4); put(`flagpole foot ${n}`, p - 1.1, p + 1.1, -4.3, -2.1, RISE, RISE + 0.9); put(`flagpole ${n}`, p - 0.6, p + 0.6, -3.8, -2.6, RISE + 0.9, RISE + 3.4);
    for (const [m, s] of [['inner', c + e * 23.5], ['end', e < 0 ? 1.6 : L - 1.6]] as [string, number][]) put(`urn ${m} ${n}`, s - 0.75, s + 0.75, -2.05, -0.55, RISE, RISE + 2.75); const f = c + e * 17.4; put(`fountain ${n}`, f - 2.1, f + 2.1, -17.2, -15.9, RISE, RISE + 5.1); put(`basin ${n}`, f - 1.6, f + 1.6, -15.9, -13.8, RISE, RISE + 1.05); }
  return o;
}
export const LIBRARY: BuildingSpec = { id: 'public_library', name: 'The Public Library', address: 'Fifth Avenue at 42nd Street', gameId: 5110, bbox: [-149.3, -47, -1525, -1410], collapse: 'faces', floors: [{ kind: 'single', h: Y.top }], cornice: { h: 0, proj: 0 }, roofH: Y.top, reveal: 0.4,
  tint: { limestone_smooth: [0.72, 0.73, 0.72] }, seat: [[-62.5, -1466]], ownSigns: true, faces: SIDES.map(({ a, b }) => ({ a, b, kind: 'street' as const })), build, proxy: shadow };
export const LIBRARY_GROUPS: Record<string, string[]> = { public_library: ['public_library'] };
