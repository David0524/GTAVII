/**
 * The Church of the Holy Innocents, 126-128 W 37th, Patrick C. Keely, 1869 to 1870 (building research 2, docs/research/buildings/812; city tax
 * photograph of 1983 to 1988): a dark brownstone Gothic front, three pointed portals under gablets, a row of small arches, a rose window in a steep
 * gable, pinnacles on the buttresses. Heights are read off that one photograph against its neighbors (the gable about seven floors high): a guess to
 * a metre or two. The map had a six-floor loft here; its whole block is cut and the nave stands in its place.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
export const CHURCH = 2231;
const A: P2 = [-473.38, -1140.1], B: P2 = [-494.66, -1140.06], BACK = -1109.15, H = 25.4, EAST_H = 21.9;
const ring = [-473.38, -1140.1, -473.32, -1128.11, -473.31, -1126.89, -473.22, -1109.17, -477.25, -1109.16, -490.87, -1109.13, -494.5, -1109.13, -494.53, -1115.72, -494.66, -1140.06, -489.1, -1140.07];
/** the front: nave between n0 and n1, its eaves and ridge, the aisles' roofs at the lot line and against the nave, m */
const n0 = 4.9, n1 = 16.38, C = (n0 + n1) / 2, EAVE = 14.2, RIDGE = 23.6, OUT = 8.6, IN = 11.6;
const W: MatKey = 'brownstone', T: MatKey = 'stone';

/** the outline of a pointed arch over the springing: two arcs, each struck from the other foot */
const pointed = (c: number, half: number, spring: number, n: number): P2[] => { const R = half * 2.1, x0 = c - half + R, a1 = Math.acos((R - half) / R), l = Array.from({ length: n + 1 }, (_, i): P2 => { const a = (a1 * i) / n; return [x0 - R * Math.cos(a), spring + R * Math.sin(a)]; }); return [...l, ...l.slice(0, -1).reverse().map(([x, y]): P2 => [2 * c - x, y])]; };

function front(k: Kit, lod: 0 | 1 | 2, foot: number) {
  const n = lod === 2 ? 3 : lod === 1 ? 6 : 9, fan = (m: MatKey, p: P2[], d: number, g: number) => k.poly(m, p.map(([s, y]): V3 => [s, y, d]), [0, 0, 1], g);
  const dark = (c: V3, f: () => void) => { k.col = c; f(); k.col = null; };
  // walls: the nave's gable and the two aisles
  fan(W, [[n0, foot], [n1, foot], [n1, EAVE], [C, RIDGE], [n0, EAVE]], 0, 0.85); fan(W, [[0, foot], [n0, foot], [n0, IN], [0, OUT]], -0.25, 0.8); fan(W, [[n1, foot], [21.28, foot], [21.28, OUT], [n1, IN]], -0.25, 0.8);
  for (const s of [n0, n1]) k.box(W, s - 0.02, s + 0.02, foot, EAVE, -0.3, 0, ['back', 'front', 'top', 'bottom']);
  // copings up the gable and the aisles, a cross on the ridge
  const cope = (s0: number, y0: number, s1: number, y1: number, d: number) => { const l = Math.hypot(s1 - s0, y1 - y0), u = [(s1 - s0) / l, (y1 - y0) / l], v = [-u[1] * Math.sign(s1 - s0), Math.abs(u[0])], q = (a: number, b: number, z: number): V3 => [s0 + u[0] * a + v[0] * b, y0 + u[1] * a + v[1] * b, z]; const F = [q(0, -0.3, d), q(l, -0.3, d), q(l, 0.12, d), q(0, 0.12, d)], U = [q(0, 0.12, d), q(l, 0.12, d), q(l, 0.12, -0.5), q(0, 0.12, -0.5)], flip = s1 < s0; k.poly(T, flip ? F.reverse() : F, [0, 0, 1], 0.9); k.poly(T, flip ? U.reverse() : U, [v[0], v[1], 0], 1); };
  cope(n0, EAVE, C, RIDGE, 0.22); cope(n1, EAVE, C, RIDGE, 0.22); cope(0, OUT, n0, IN, 0); cope(21.28, OUT, n1, IN, 0);
  k.grime = 0.9; k.box(T, C - 0.09, C + 0.09, RIDGE, RIDGE + 1.7, -0.2, -0.02, []); k.box(T, C - 0.5, C + 0.5, RIDGE + 1.0, RIDGE + 1.18, -0.2, -0.02, []);
  // buttresses with weathered set-offs, a pinnacle on each
  for (const [s, y1, w] of [[0.45, 9.6, 0.42], [n0, 16.2, 0.55], [n1, 16.2, 0.55], [20.83, 9.6, 0.42]] as const) {
    k.grime = 0.8; k.box(W, s - w, s + w, foot, y1 * 0.52, -0.25, 0.75); k.box(W, s - w * 0.85, s + w * 0.85, y1 * 0.52, y1, -0.25, 0.42); k.grime = 0.95; k.box(T, s - w - 0.05, s + w + 0.05, y1 * 0.52 - 0.12, y1 * 0.52 + 0.1, -0.2, 0.82); k.box(T, s - w, s + w, y1 - 0.1, y1 + 0.1, -0.25, 0.5, []);
    k.grime = 0.85; k.lathe(W, [s, y1 + 0.1, 0.1], [0, 1, 0], [[w * 0.8, 0], [w * 0.8, 1.1], [w * 0.95, 1.15], [0.03, 3.1]], lod === 2 ? 4 : 8, [false, false]);
  }
  // string courses
  k.grime = 0.95; for (const [y, a, b] of [[7.9, n0 + 0.5, n1 - 0.5], [10.2, n0 + 0.5, n1 - 0.5], [foot + 1.4, 0, 21.28]] as const) k.box(T, a, b, y, y + 0.18, -0.25, y < 5 ? 0.03 : 0.16);
  // three portals standing out from the wall under steep gablets; dark oak doors, colored glass over them
  for (const [c, half, spring, out] of [[C, 1.75, 3.6, 1.0], [2.6, 1.05, 3.0, 0.5], [18.68, 1.05, 3.0, 0.5]] as const) {
    const arc = pointed(c, half, spring, n), top = arc[n][1], w = half + 0.62, peak = top + half * 1.05, d1 = out, d0 = c === C ? 0 : -0.25, O: P2[] = arc.map(([x]): P2 => [x, spring + (top + 0.35 - spring) + (peak - top - 0.35) * (1 - Math.abs(x - c) / w)]);
    for (let i = 0; i + 1 < arc.length; i++) { k.poly(W, [[arc[i][0], arc[i][1], d1], [arc[i + 1][0], arc[i + 1][1], d1], [O[i + 1][0], O[i + 1][1], d1], [O[i][0], O[i][1], d1]], [0, 0, 1], 0.9); const nx = c - (arc[i][0] + arc[i + 1][0]) / 2, l = Math.abs(nx) || 1; k.poly(W, [[arc[i + 1][0], arc[i + 1][1], d1], [arc[i][0], arc[i][1], d1], [arc[i][0], arc[i][1], d0], [arc[i + 1][0], arc[i + 1][1], d0]], [nx / l * 0.7, -0.7, 0], [0.7, 0.7, 0.35, 0.35]); }
    for (const e of [-1, 1]) { const a = c + e * half, b = c + e * w, lo = Math.min(a, b), hi = Math.max(a, b), yb = top + 0.35; k.grime = 0.85; k.box(W, lo, hi, foot, yb, d0, d1, ['back', 'bottom']); if (lod < 2) { k.grime = 0.95; k.cyl(T, c + e * (half - 0.12), d1 - 0.2, foot, spring, 0.1, 0.1, 8); k.box(T, c + e * half - 0.2, c + e * half + 0.2, spring - 0.1, spring + 0.12, d0, d1 + 0.05); } }
    for (const e of [-1, 1]) { const p: V3[] = [[c + e * (w + 0.1), top + 0.3, d1 + 0.1], [c, peak + 0.2, d1 + 0.1], [c, peak + 0.2, d0], [c + e * (w + 0.1), top + 0.3, d0]]; k.poly(T, e > 0 ? p : [...p].reverse(), [e * 0.7, 0.7, 0], 1); const q: V3[] = [[c + e * (w + 0.1), top + 0.08, d1 + 0.1], [c, peak - 0.05, d1 + 0.1], [c, peak + 0.2, d1 + 0.1], [c + e * (w + 0.1), top + 0.3, d1 + 0.1]]; k.poly(T, e > 0 ? [...q].reverse() : q, [0, 0, 1], 0.95); }
    dark([0.075, 0.042, 0.026], () => { k.grime = 1; k.wall('paint', c - half, c + half, foot, spring - 0.3, d0 + 0.03); }); dark([0.03, 0.04, 0.055], () => fan('paint', [[c - half, spring - 0.3], [c + half, spring - 0.3], ...[...arc].reverse()], d0 + 0.025, 1));
    k.grime = 0.9; k.box(T, c - half, c + half, spring - 0.42, spring - 0.24, d0, d0 + 0.14); if (lod < 2) { dark([0.03, 0.02, 0.014], () => { for (let i = 1; i < (c === C ? 6 : 4); i++) { const x = c - half + (2 * half * i) / (c === C ? 6 : 4); k.wall('paint', x - 0.02, x + 0.02, foot, spring - 0.42, d0 + 0.036); } }); k.box(T, c - 0.06, c + 0.06, foot, top - 0.1, d0, d0 + 0.1); }
  }
  // the row of small arches between the string courses
  { const N = 9, w = (n1 - n0 - 1.6) / N; for (let i = 0; i < N; i++) { const c = n0 + 0.8 + (i + 0.5) * w, arc = pointed(c, w * 0.34, 9.1, Math.max(2, n >> 1)); dark([0.035, 0.034, 0.036], () => fan('paint', [[c - w * 0.34, 8.15], [c + w * 0.34, 8.15], ...[...arc].reverse()], 0.02, 1)); } if (lod < 2) for (let i = 0; i <= N; i++) { const s = n0 + 0.8 + i * w; k.grime = 0.95; k.cyl(T, s, 0.1, 8.08, 9.15, 0.08, 0.08, 6); } }
  // the rose window: dark glass, a molded ring, eight petals of tracery
  { const y = 14.4, R = 2.45, N = lod === 2 ? 12 : lod === 1 ? 20 : 32, pt = (r: number, a: number, d: number): V3 => [C + Math.cos(a) * r, y + Math.sin(a) * r, d], ringOf = (r0: number, r1: number, d: number, g: number) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2; k.poly(T, [pt(r0, a, d), pt(r1, a, d), pt(r1, b, d), pt(r0, b, d)], [0, 0, 1], g); const m = (a + b) / 2; k.poly(T, [pt(r1, a, d), pt(r1, a, 0), pt(r1, b, 0), pt(r1, b, d)], [Math.cos(m), Math.sin(m), 0], g * 0.8); } };
    dark([0.03, 0.036, 0.05], () => fan('paint', Array.from({ length: N }, (_, i): P2 => { const a = (i / N) * Math.PI * 2; return [C + Math.cos(a) * R, y + Math.sin(a) * R]; }), 0.03, 1)); ringOf(R - 0.05, R + 0.4, 0.24, 0.95);
    if (lod < 2) { ringOf(0.42, 0.6, 0.14, 0.95); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; k.grime = 0.9; k.bar(T, pt(0.5, a, 0.09), pt(R, a, 0.09), 0.13); const b = a + Math.PI / 8, r = 0.52, q = pt(1.72, b, 0.09); for (let j = 0; j < 8; j++) { const e = (j / 8) * Math.PI * 2, g = ((j + 1) / 8) * Math.PI * 2; k.bar(T, [q[0] + Math.cos(e) * r, q[1] + Math.sin(e) * r, 0.09], [q[0] + Math.cos(g) * r, q[1] + Math.sin(g) * r, 0.09], 0.08); } } } }
  // a small lancet high in the gable, one in each aisle
  for (const [c, half, y0, y1, d] of [[C, 0.4, 18.9, 20.2, 0.02], [2.6, 0.55, 7.0, 8.2, -0.23], [18.68, 0.55, 7.0, 8.2, -0.23]] as const) { const arc = pointed(c, half, y1, Math.max(2, n >> 1)); dark([0.03, 0.036, 0.05], () => fan('paint', [[c - half, y0], [c + half, y0], ...[...arc].reverse()], d, 1)); k.grime = 0.95; k.box(T, c - half - 0.12, c + half + 0.12, y0 - 0.15, y0, d - 0.02, d + 0.12); }
}

export function church(): BuildingSpec {
  const roofs = (oy: number): { m: MatKey; p: V3[]; n: V3 }[] => { const x = (s: number) => A[0] - s, z0 = A[1] + 0.3, z1 = BACK, y = (v: number) => oy + v, q = (s0: number, y0: number, s1: number, y1: number): V3[] => [[x(s0), y(y0), z0], [x(s1), y(y1), z0], [x(s1), y(y1), z1], [x(s0), y(y0), z1]]; return [{ m: 'slate', p: q(n0, EAVE, C, RIDGE), n: [0.63, 0.77, 0] }, { m: 'slate', p: q(C, RIDGE, n1, EAVE), n: [-0.63, 0.77, 0] }, { m: 'slate', p: q(0, OUT, n0, IN), n: [0.52, 0.85, 0] }, { m: 'slate', p: q(n1, IN, 21.28, OUT), n: [-0.52, 0.85, 0] }]; };
  const put = (k: Kit, m: MatKey, p: V3[], n: V3) => { const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], c = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; k.worldPoly(m, c > 0 ? p : [...p].reverse(), n); };
  const line = (k: Kit, t: FacadeTools, a: P2, b: P2, oy: number) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; return L; };
  return {
    id: 'row2231', name: 'Church of the Holy Innocents', address: '126 WEST 37 STREET', gameId: CHURCH, bbox: [-494.7, -473.2, -1140.2, -1109.1], collapse: 'faces', cut: { ring, h: H }, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: RIDGE, reveal: 0, blades: [], ownSigns: true,
    faces: [{ a: A, b: B, kind: 'street' }], tint: { brownstone: [0.62, 0.6, 0.62], stone: [0.42, 0.36, 0.33], slate: [0.8, 0.8, 0.82], brick: [0.8, 0.76, 0.76] },
    build: (k, oy, lod, t) => {
      line(k, t, A, B, oy); k.resetState(); front(k, lod, -0.9);
      // behind the front: slate roofs, the nave's clerestory, the west side over the alley, the back
      k.grime = 0.8; for (const r of roofs(oy)) put(k, r.m, r.p, r.n);
      const depth = BACK - A[1]; for (const [s, a, b] of [[n0, 0, 1], [n1, 1, 0]] as const) { const x = A[0] - s; line(k, t, a ? [x, BACK] : [x, A[1]], b ? [x, BACK] : [x, A[1]], oy); k.grime = 0.75; k.wall(W, 0, depth, IN - 0.4, EAVE + 0.05); }
k.grime = 0.8; k.wall('brick', 0, line(k, t, [A[0], BACK], A, oy), -0.5, EAST_H); // the taller neighbor's blank wall on the east, which the old block hid
      k.wall(W, 0, line(k, t, B, [B[0], BACK], oy), -0.9, OUT); line(k, t, [B[0], BACK], [A[0], BACK], oy); k.poly('brick', ([[0, -0.5], [21.28, -0.5], [21.28, OUT], [21.28 - n0, IN], [21.28 - n0, EAVE], [21.28 - C, RIDGE], [21.28 - n1, EAVE], [21.28 - n1, IN], [0, OUT]] as P2[]).map(([s, y]): V3 => [s, y, 0]), [0, 0, 1]);
      k.resetState();
    },
    proxy: (k, oy, t) => { line(k, t, A, B, oy); k.poly('shadow', ([[n0, -0.9], [n1, -0.9], [n1, EAVE], [C, RIDGE], [n0, EAVE]] as P2[]).map(([s, y]): V3 => [s, y, -0.1]), [0, 0, 1]); k.wall('shadow', 0, 21.28, -0.9, OUT, -0.3); for (const r of roofs(oy)) k.worldPoly('shadow', r.p, r.n); },
  };
}
