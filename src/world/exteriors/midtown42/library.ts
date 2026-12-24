/**
 * The Public Library (building 5110, Fifth Avenue between 40th and 42nd Streets), 1911: white marble gone gray and black by 1974. A porch of three
 * deep arches between paired columns, long wings of arched windows, the lions in front. Behind, toward Bryant Park, the bookstacks' thin slits of
 * window under the reading room's great arches. The walls are ours; roofs and light courts stay the map's (its heights: 22, 24, 35 m).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { begin, paint, rnd, storey, band, type Group } from '../herald/mercys';
import { column, runs } from './terminal';
import type { Lod, P2, V3 } from './theater';

const M: MatKey = 'limestone_smooth', FOOT = -1.6, R: MatKey = 'roofkit';
/** sockle, foot of the columns, foot of the entablature, top of the cornice, parapet (= the map's roof) */
const Y = { base: 5.0, sill: 5.9, ent: 15.9, cornice: 19.8, top: 22 };
const BRONZE: V3 = [0.07, 0.065, 0.045], CARVED: V3 = [0.4, 0.385, 0.35];
type Side = { a: P2; b: P2; kind: 'wing' | 'porch' | 'cheek' | 'street' | 'park' | 'step' };
const SIDES: Side[] = [
  { a: [-68.6, -1410.9], b: [-68.8, -1452.3], kind: 'wing' }, { a: [-68.8, -1452.3], b: [-62.5, -1452.3], kind: 'cheek' }, { a: [-62.5, -1452.3], b: [-62.5, -1480.1], kind: 'porch' },
  { a: [-62.5, -1480.1], b: [-69, -1480.2], kind: 'cheek' }, { a: [-69, -1480.2], b: [-69.1, -1524.2], kind: 'wing' }, { a: [-69.1, -1524.2], b: [-148.5, -1524.1], kind: 'street' },
  { a: [-148.5, -1524.1], b: [-148.6, -1513.7], kind: 'step' }, { a: [-148.6, -1513.7], b: [-148.3, -1416.5], kind: 'park' }, { a: [-148.3, -1416.5], b: [-148.4, -1410.9], kind: 'step' }, { a: [-148.4, -1410.9], b: [-68.6, -1410.9], kind: 'street' }];

/** a rounded body through elliptical rings along the frame's normal [d, y, half width, half height, s], evened out with a spline and shaded smooth;
 *  nothing goes below `floor` */
function loft(k: Kit, p: number[][], n: number, sub: number, floor: number) {
  const R0: number[][] = []; for (let i = 0; i + 1 < p.length; i++) for (let q = 0; q < sub; q++) { const t = q / sub, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; R0.push(b.map((_, x) => { const v = 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - e[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + e[x]) * t ** 3); return x === 2 || x === 3 ? Math.max(0.01, v) : v; })); }
  R0.push(p[p.length - 1]); const B = k.buf(R), v0 = B.vc, g = k.grime, col = k.col ?? [1, 1, 1];
  R0.forEach(([d, y, rx, ry, s], i) => { const P = R0[Math.max(0, i - 1)], Q = R0[Math.min(R0.length - 1, i + 1)], dd = Math.max(1e-3, Q[0] - P[0]); for (let j = 0; j <= n; j++) { const h = (j / n) * Math.PI * 2, c = Math.cos(h), q = Math.sin(h), yy = Math.max(floor, y + ry * q);
    let N: V3 = [c * ry, q * rx, -(((Q[2] - P[2]) * c * c * ry + (Q[3] - P[3]) * q * q * rx + (Q[1] - P[1]) * q * rx + (Q[4] - P[4]) * c * ry) / dd)]; const l = Math.hypot(...N) || 1; N = [N[0] / l, N[1] / l, N[2] / l]; const soot = g * (0.62 + 0.38 * Math.max(0, N[1])); // the undersides stay dirty, the rain cleans the backs
    B.p.push(...k.w(s + rx * c, yy, d)); B.n.push(...k.wd(...N)); B.uv.push(h, d); B.c.push(col[0] * soot, col[1] * soot, col[2] * soot); } });
  for (let i = 0; i + 1 < R0.length; i++) for (let j = 0; j < n; j++) { const a = v0 + i * (n + 1) + j, b = a + n + 1; B.idx.push(a, a + 1, b + 1, a, b + 1, b); }
}
/** a marble lion lying on its plinth, looking along the frame's normal; about 3.6 m long. A box from far off */
function lion(k: Kit, s: number, d: number, lod: Lod) {
  paint(null, 0.95); k.box(M, s - 1.25, s + 1.25, -0.6, 1.6, d - 2.6, d + 2.6, ['bottom'], 0.95, 0.7); if (lod === 2) { paint(CARVED, 1); k.box(R, s - 0.7, s + 0.7, 1.6, 3.7, d - 2, d + 1.7, ['bottom']); return; }
  k.box(M, s - 1.4, s + 1.4, 1.42, 1.62, d - 2.75, d + 2.75, [], 1, 0.6); k.box(M, s - 1.38, s + 1.38, -0.6, 0.25, d - 2.73, d + 2.73, ['bottom'], 0.9, 0.6);
  const y = 1.62, z = 1.14, L = (p: number[][], q = lod ? 10 : 16, sub = lod ? 2 : 3) => loft(k, p.map(([a, b, c, e, o]) => [d + a * z, y + b * z, c * z, e * z, s + o * z]), q, sub, y);
  paint(CARVED, 0.95); L([[-1.8, 0.45, 0.08, 0.12, 0], [-1.68, 0.5, 0.42, 0.42, 0], [-1.25, 0.58, 0.64, 0.6, 0], [-0.6, 0.62, 0.52, 0.56, 0], [0, 0.75, 0.48, 0.66, 0], [0.5, 0.95, 0.52, 0.86, 0], [0.85, 1.0, 0.46, 0.84, 0], [1.05, 1.0, 0.2, 0.5, 0], [1.08, 1.0, 0.01, 0.02, 0]]); // haunch, flank, chest
  paint(CARVED, 0.82); L([[0.05, 1.3, 0.12, 0.2, 0], [0.28, 1.42, 0.6, 0.7, 0], [0.62, 1.48, 0.76, 0.88, 0], [0.95, 1.55, 0.72, 0.82, 0], [1.16, 1.62, 0.52, 0.58, 0], [1.22, 1.64, 0.3, 0.32, 0], [1.24, 1.64, 0.01, 0.02, 0]]); // the mane
  paint(CARVED, 1); L([[1.05, 1.74, 0.38, 0.4, 0], [1.3, 1.72, 0.35, 0.36, 0], [1.42, 1.62, 0.27, 0.26, 0], [1.54, 1.56, 0.24, 0.22, 0], [1.62, 1.54, 0.2, 0.17, 0], [1.65, 1.53, 0.01, 0.02, 0]]); // face and muzzle
  for (const q of [-1, 1]) { paint(CARVED, 0.95); L([[0.35, 0.3, 0.05, 0.1, q * 0.44], [0.55, 0.3, 0.2, 0.3, q * 0.44], [1.1, 0.2, 0.15, 0.2, q * 0.42], [1.75, 0.16, 0.14, 0.16, q * 0.42], [1.95, 0.15, 0.18, 0.15, q * 0.42], [2.1, 0.1, 0.05, 0.08, q * 0.42]]); L([[-1.45, 0.4, 0.08, 0.15, q * 0.55], [-1.15, 0.45, 0.24, 0.45, q * 0.56], [-0.7, 0.3, 0.2, 0.3, q * 0.6], [-0.35, 0.12, 0.13, 0.13, q * 0.62], [-0.1, 0.1, 0.04, 0.06, q * 0.62]]); // forelegs, thighs
    L([[0.86, 2.08, 0.04, 0.06, q * 0.42], [0.95, 2.22, 0.13, 0.13, q * 0.42], [1.04, 2.18, 0.03, 0.05, q * 0.42]], 6, 1); if (!lod) { paint([0.09, 0.085, 0.08], 1); k.box(R, s + z * (q * 0.16 - 0.05), s + z * (q * 0.16 + 0.05), y + 1.8 * z, y + 1.85 * z, d + 1.25 * z, d + 1.37 * z, ['back']); if (q > 0) { k.box(R, s - 0.09, s + 0.09, y + 1.62 * z, y + 1.69 * z, d + 1.5 * z, d + 1.655 * z, ['back']); k.box(R, s - 0.17, s + 0.17, y + 1.43 * z, y + 1.45 * z, d + 1.45 * z, d + 1.63 * z, ['back']); } } }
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
  SIDES.forEach((S, i) => {
    begin(k, lod, t, 1911 + i * 7); const { fr, L: len } = t.frameFor(S.a, S.b, oy); k.f = fr; const c = len / 2;
    if (S.kind === 'wing') { // five arched bays between half columns; the outer end is a plain pavilion with one window and a gable
      const south = i === 0, P = 9.5, p0 = south ? 0 : len - P, a = south ? P : 0, b = south ? len : len - P, n = 5, w = (b - a) / n, cs = Array.from({ length: n }, (_, j) => a + (j + 0.5) * w), all = [...cs, p0 + P / 2];
      paint(null, 0.72); storey(M, len, FOOT, Y.base, all.map((q): Group => ({ c: q, w: 1.5, n: 1, y0: 1.5, y1: 3.9 })), 0.4, { lit: 0.3, sill: M }); if (lod < 2) for (const y of [0.5, 1.2, 4.3]) { paint(null, 0.4); k.wall(M, 0, len, y, y + 0.035, 0.008); } paint(null, 0.85); k.box(M, 0, len, Y.base - 0.35, Y.base, 0, 0.75, ['back'], 1, 0.4);
      const g = all.map((q): Group => ({ c: q, w: 3.0, n: 3, y0: Y.sill, y1: 13.6, arch: true })); paint(null, 0.92); storey(M, len, Y.base, Y.ent, g, 0.7, { lit: 0.55, blinds: 0, sill: M }); if (lod < 2) for (const q of g) { paint(null, 1); ring(k, q, 0.42, 0.14, lod); }
      for (let j = 0; j <= n; j++) { const q = Math.min(b - 0.75, Math.max(a + 0.75, a + j * w)); column(k, q, 0.1, Y.base, Y.ent, 0.6, lod); if (lod < 2) runs(k, q + 0.75, q + 1.35, Y.ent, 7, 0.8, 0.012); }
      if (lod < 2) for (const e of [p0 + 0.9, p0 + P - 0.9]) { paint(null, 0.95); k.box(M, e - 0.6, e + 0.6, Y.base, Y.ent, 0, 0.3, ['back', 'bottom'], 1, 0.75); }
      crown(k, len, 1.1, lod); paint(null, 0.95); const q = p0 + P / 2; k.box(M, p0 + 0.02, p0 + P - 0.02, Y.cornice, Y.cornice + 0.3, 0, 0.9, ['back', 'bottom']); k.poly(M, [[p0 + 0.02, Y.cornice + 0.3, 0.8], [p0 + P - 0.02, Y.cornice + 0.3, 0.8], [q, Y.cornice + 2.5, 0.8]], [0, 0, 1]);
      for (const [x0, y0, x1, y1] of [[p0 + 0.02, Y.cornice + 0.3, q, Y.cornice + 2.5], [q, Y.cornice + 2.5, p0 + P - 0.02, Y.cornice + 0.3]]) { const l = Math.hypot(x1 - x0, y1 - y0); k.poly(M, [[x0, y0, 0.8], [x1, y1, 0.8], [x1, y1, 0], [x0, y0, 0]], [-(y1 - y0) / l, (x1 - x0) / l, 0]); }
    } else if (S.kind === 'porch') { // three arches as deep as a room, bronze doors far back; paired columns; an attic with the name over it
      const w = 5.0, step = 8.7, cs = [c - step, c, c + step], g = cs.map((q): Group => ({ c: q, w, n: 1, y0: 0.45, y1: 12.6, arch: true })), D = 3.4; paint(null, 0.92); storey(M, len, FOOT, Y.ent, g, D, { lit: 0.9, blinds: 0, sill: M });
      for (const q of g) { const m = q.c, z = -D + 0.03; paint(null, 0.55); k.wall(M, m - w / 2, m + w / 2, 5.6, 6.6, z); paint(BRONZE, 1); k.wall(R, m - 1.6, m + 1.6, 0.45, 5.6, z); paint(null, 0.6); for (const e of [-1, 1]) k.wall(M, Math.min(m + e * 1.6, m + (e * w) / 2), Math.max(m + e * 1.6, m + (e * w) / 2), 0.45, 5.6, z); if (lod === 2) continue;
        paint([0.12, 0.11, 0.08], 1); for (const e of [-0.8, 0.8]) for (const y of [0.8, 2.3, 3.8]) k.box(R, m + e - 0.6, m + e + 0.6, y, y + 1.2, z, z + 0.06, ['back']); paint(BRONZE, 1); for (const e of [-1.25, 0, 1.25]) k.box(R, m + e - 0.06, m + e + 0.06, 6.6, 12.4 - Math.abs(e) * 0.4, z, z + 0.08, ['back']); for (const y of [8.6, 10.3]) k.box(R, m - w / 2, m + w / 2, y, y + 0.1, z, z + 0.08, ['back', 'left', 'right']);
        paint(null, 1); ring(k, q, 0.6, 0.22, lod); paint([1, 0.8, 0.5], 0.9); k.lathe('globe', [m, 7.2, -1.7], [0, -1, 0], [[0.05, -0.5], [0.34, 0], [0.3, 0.5], [0.05, 0.75]], lod ? 6 : 10, [false, true]); paint(BRONZE, 1); k.bar(R, [m, 7.7, -1.7], [m, 12.5, -1.7], 0.04); }
      for (const q of [c - 1.5 * step, c - 0.5 * step, c + 0.5 * step, c + 1.5 * step]) { const e = Math.min(len - 1.75, Math.max(1.75, q)); paint(null, 0.9); k.box(M, e - 1.7, e + 1.7, FOOT, 2.6, 0, 1.75, ['back', 'bottom'], 1, 0.7); for (const o of [-0.85, 0.85]) column(k, e + o, 0.9, 2.6, Y.ent, 0.58, lod); }
      paint(null, 0.95); k.box(M, 0, len, Y.ent, 17.9, 0, 1.75, ['back'], 1, 0.6); const f = k.f; k.f = { ...f, ox: f.ox + f.nx * 1.75, oz: f.oz + f.nz * 1.75 }; band(M, len, 17.9, Y.cornice, 1.1, { dent: 0.6 }); k.f = f; k.box(M, 0, len, 17.9, Y.cornice, 0, 1.75, ['back', 'front', 'bottom']); // (the cornice's ends)
      k.box(M, 0.3, len - 0.3, Y.cornice, 24.4, -1.2, 0.3, ['bottom'], 1, 0.8); if (lod < 2) { k.box(M, 0.1, len - 0.1, 24.1, 24.6, -1.4, 0.55, ['bottom'], 1, 0.4); paint([0.12, 0.11, 0.1], 1); letters(k, R, 'THE PUBLIC LIBRARY', c, 16.55, 1.77, 0.8, 0.01, 2, 0.35); for (let j = 0; j < 7; j++) runs(k, 1.5 + j * 3.6, 3 + j * 3.6, 24, 3.6, 0.9, 0.312);
        for (const q of [c - 1.5 * step, c - 0.5 * step, c + 0.5 * step, c + 1.5 * step]) for (const o of [-0.85, 0.85]) { const e = Math.min(len - 1.75, Math.max(1.75, q)) + o; paint(CARVED, 0.9); k.lathe(R, [e, Y.cornice, 1.05], [0, 1, 0], [[0.42, 0], [0.45, 0.5], [0.33, 1.6], [0.44, 2.3], [0.36, 2.75], [0.12, 2.9], [0.21, 3.1], [0.18, 3.4], [0.03, 3.5]], lod ? 7 : 12, [false, true]); } }
      for (const e of [-1, 1]) lion(k, c + e * 11.6, 6.6, lod);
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
export const LIBRARY: BuildingSpec = { id: 'public_library', name: 'The Public Library', address: 'Fifth Avenue at 42nd Street', gameId: 5110, bbox: [-149.3, -55, -1525, -1410], collapse: 'faces', floors: [{ kind: 'single', h: Y.top }], cornice: { h: 0, proj: 0 }, roofH: Y.top, reveal: 0.4,
  tint: { limestone_smooth: [0.72, 0.73, 0.72] }, seat: [[-62.5, -1466]], ownSigns: true, faces: SIDES.map(({ a, b }) => ({ a, b, kind: 'street' as const })), build };
export const LIBRARY_GROUPS: Record<string, string[]> = { public_library: ['public_library'] };
