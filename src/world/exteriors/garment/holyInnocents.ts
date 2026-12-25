/**
 * The Church of the Holy Innocents, 126-128 W 37th, Patrick C. Keely, 1869 to 1870. After a photograph of the whole front (Daytonian in Manhattan, March
 * 2018) scaled by building research 2 to the lot's width and the city's height, good to about half a metre: dark purple-brown rough stone; four
 * stepped piers, frames and bands of tan stone in alternating blocks; three pointed doors up seven steps, four small windows, a great pointed window
 * with a rose, three niches in the gable. Colors duller than today's cleaned stone, as in the city's tax photograph of the 1980s.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
export const CHURCH = 920027;
const A: P2 = [-473.38, -1140.1], B: P2 = [-494.66, -1140.06], BACK = -1109.15, H = 25.4, EAST_H = 21.9;
const ring = [-473.38, -1140.1, -473.32, -1128.11, -473.31, -1126.89, -473.22, -1109.17, -477.25, -1109.16, -490.87, -1109.13, -494.5, -1109.13, -494.53, -1115.72, -494.66, -1140.06, -489.1, -1140.07];
/** the front: the inner piers' middle lines, the nave's eaves and ridge, the aisles' roofs at the lot line and against the nave, m */
const n0 = 5.19, n1 = 16.09, C = 10.64, EAVE = 18.6, RIDGE = 25.2, OUT = 12.5, IN = 16;
const W: MatKey = 'brownstone', T: MatKey = 'stone';

/** the outline of a pointed arch over the springing: two arcs, each struck from the other foot */
const pointed = (c: number, half: number, spring: number, n: number): P2[] => { const R = half * 2.1, x0 = c - half + R, a1 = Math.acos((R - half) / R), l = Array.from({ length: n + 1 }, (_, i): P2 => { const a = (a1 * i) / n; return [x0 - R * Math.cos(a), spring + R * Math.sin(a)]; }); return [...l, ...l.slice(0, -1).reverse().map(([x, y]): P2 => [2 * c - x, y])]; };

function front(k: Kit, lod: 0 | 1 | 2, foot: number) {
  const n = lod === 2 ? 3 : lod === 1 ? 6 : 9, fan = (m: MatKey, p: P2[], d: number, g: number) => k.poly(m, p.map(([s, y]): V3 => [s, y, d]), [0, 0, 1], g);
  const dark = (c: V3, f: () => void) => { k.col = c; f(); k.col = null; }, GLASS: V3 = [0.012, 0.012, 0.014];
  // walls: the nave's gable, the two aisles under their raking tops
  fan(W, [[n0, foot], [n1, foot], [n1, 19], [C + 4.1, 19], [C, H], [C - 4.1, 19], [n0, 19]], 0, 0.85); fan(W, [[0, foot], [n0, foot], [n0, IN], [0, OUT]], -0.2, 0.8); fan(W, [[n1, foot], [21.28, foot], [21.28, OUT], [n1, IN]], -0.2, 0.8);
  const cope = (s0: number, y0: number, s1: number, y1: number, d: number, w = 0.42) => { const l = Math.hypot(s1 - s0, y1 - y0), u = [(s1 - s0) / l, (y1 - y0) / l], v = [-u[1] * Math.sign(s1 - s0), Math.abs(u[0])], q = (a: number, b: number, z: number): V3 => [s0 + u[0] * a + v[0] * b, y0 + u[1] * a + v[1] * b, z]; const F = [q(0, -w, d), q(l, -w, d), q(l, 0.12, d), q(0, 0.12, d)], U = [q(0, 0.12, d), q(l, 0.12, d), q(l, 0.12, -0.5), q(0, 0.12, -0.5)], flip = s1 < s0; k.poly(T, flip ? F.reverse() : F, [0, 0, 1], 0.9); k.poly(T, flip ? U.reverse() : U, [v[0], v[1], 0], 1); };
  cope(C - 4.3, 18.9, C, H, 0.2, 0.3); cope(C + 4.3, 18.9, C, H, 0.2, 0.3); cope(0, OUT, n0, IN, 0.05); cope(21.28, OUT, n1, IN, 0.05);
  k.grime = 0.9; k.box(T, C - 0.32, C + 0.32, H - 0.3, H + 0.8, -0.35, 0.25, ['bottom']); k.box(T, C - 0.12, C + 0.12, H + 0.8, H + 3.1, -0.16, 0.06, []); k.box(T, C - 0.75, C + 0.75, H + 2.0, H + 2.24, -0.16, 0.06, []);
  // bands of tan stone right across
  for (const [y, h] of [[1.35, 0.16], [8.2, 0.24], [12.2, 0.24]]) { k.grime = 0.95; k.box(T, 0, n0, y, y + h, -0.2, -0.04); k.box(T, n1, 21.28, y, y + h, -0.2, -0.04); k.box(T, n0, n1, y, y + h, 0, 0.16); } k.box(T, C - 4.2, C + 4.2, 18.9, 19.12, 0, 0.18);
  // piers in three steps, tan with dark blocks let into their edges, and little gabled caps
  const pier = (s: number, steps: [number, number, number][], cap: number) => { let y0 = foot; for (const [y1, w, d] of steps) {
      k.grime = 0.82; k.box(T, s - w, s + w, y0, y1, -0.25, d, ['back', 'bottom', 'top']); const w2 = w - 0.16; k.grime = 0.95; k.poly(T, [[s - w, y1, d], [s + w, y1, d], [s + w2, y1 + 0.45, d - 0.3], [s - w2, y1 + 0.45, d - 0.3]], [0, 0.6, 0.8], 0.95); for (const e of [-1, 1]) { const q: V3[] = [[s + e * w, y1, -0.25], [s + e * w, y1, d], [s + e * w2, y1 + 0.45, d - 0.3], [s + e * w2, y1 + 0.45, -0.25]]; k.poly(T, e > 0 ? [...q].reverse() : q, [e * 0.9, 0.4, 0], 0.9); }
      if (lod < 2 && y1 < 17) for (let y = Math.max(1.7, y0 + 0.5), i = 0; y < y1 - 0.5; y += 0.62, i++) for (const e of [-1, 1]) { const x = s + e * w, l = i % 2 ? 0.52 : 0.3; k.grime = 0.8; k.wall(W, Math.min(x, x - e * w * l * 1.6), Math.max(x, x - e * w * l * 1.6), y, y + 0.31, d + 0.012); }
      y0 = y1; }
    const [top, w, d] = steps[steps.length - 1]; k.grime = 0.9; k.box(T, s - w - 0.08, s + w + 0.08, top + 0.4, top + 0.62, -0.3, d + 0.02, []); k.lathe(T, [s, top + 0.62, d / 2 - 0.12], [0, 1, 0], [[w * 1.15, 0], [w * 0.35, cap * 0.7], [w * 0.4, cap * 0.75], [0.03, cap]], 4, [false, false]); };
  for (const s of [n0, n1]) pier(s, [[12, 0.72, 0.8], [16.4, 0.62, 0.55], [21.8, 0.46, 0.35]], 2.6); for (const s of [0.72, 20.56]) pier(s, [[8.1, 0.7, 0.6], [11.9, 0.52, 0.35], [13.9, 0.44, 0.25]], 1.7);
  /** leaded glass: small panes, each its own dark blue, green, wine or amber and each a hair out of true, so that they take the sky unevenly by day; in the evening
   *  the lamps inside show a little of the color. Clipped to the pointed arch, black lead between them */
  const PANES: V3[] = [[0.012, 0.018, 0.034], [0.01, 0.014, 0.027], [0.012, 0.021, 0.019], [0.032, 0.009, 0.011], [0.02, 0.02, 0.022], [0.034, 0.024, 0.011], [0.016, 0.012, 0.023]], toss = (a: number, b: number, c: number) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
  const leaded = (c: number, half: number, y0: number, spring: number, d: number, cell: number) => {
    const out: P2[] = [[c - half, y0], [c + half, y0], ...pointed(c, half, spring, 5).reverse()], cols = Math.max(2, Math.round((half * 2) / cell)), w = (half * 2) / cols, h = cell * 1.25, top = Math.max(...out.map((q) => q[1]));
    for (let j = 0; y0 + j * h < top; j++) for (let i = 0; i < cols; i++) {
      let p: P2[] = [[c - half + i * w + 0.012, y0 + j * h + 0.012], [c - half + (i + 1) * w - 0.012, y0 + j * h + 0.012], [c - half + (i + 1) * w - 0.012, y0 + (j + 1) * h - 0.012], [c - half + i * w + 0.012, y0 + (j + 1) * h - 0.012]];
      for (let e = 0; e < out.length && p.length; e++) { const a = out[e], b = out[(e + 1) % out.length], side = (q: P2) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue; p = p.flatMap((q, n2): P2[] => { const r = p[(n2 + 1) % p.length], u = side(q), v = side(r), cross = (): P2 => [q[0] + ((r[0] - q[0]) * u) / (u - v), q[1] + ((r[1] - q[1]) * u) / (u - v)]; return u >= 0 ? (v >= 0 ? [q] : [q, cross()]) : v >= 0 ? [cross()] : []; }); }
      if (p.length < 3) continue; const edge = i === 0 || i === cols - 1, q = toss(i, j, c), m = edge ? PANES[3 + (j % 2)] : PANES[Math.floor(q * PANES.length)], v = 0.75 + toss(j, i, c + 3) * 0.6; k.col = [m[0] * v, m[1] * v, m[2] * v];
      const nx = (toss(i, j, 5) - 0.5) * 0.16, ny = (toss(i, j, 9) - 0.5) * 0.2, l = Math.hypot(nx, ny, 1); k.poly('globe', p.map(([s, y]): V3 => [s, y, d]), [nx / l, ny / l, 1 / l], 1);
    } k.col = null; };
  /** a pointed opening: dark behind, a splayed tan frame standing out from the wall */
  const opening = (c: number, half: number, sill: number, spring: number, frame: number, out: number, d: number, seg = n, glass = sill, cell = half > 1.5 ? 0.36 : 0.24) => {
    const arc = pointed(c, half, spring, seg), over = pointed(c, half + frame, spring, seg); dark(GLASS, () => fan('paint', [[c - half, sill], [c + half, sill], ...[...arc].reverse()], d + 0.015, 1)); if (lod < 2 && glass < 99) leaded(c, half, glass, spring, d + 0.028, cell);
    for (let i = 0; i + 1 < arc.length; i++) { k.poly(T, [[arc[i][0], arc[i][1], d + out], [arc[i + 1][0], arc[i + 1][1], d + out], [over[i + 1][0], over[i + 1][1], d + out], [over[i][0], over[i][1], d + out]], [0, 0, 1], 0.92); const nx = c - (arc[i][0] + arc[i + 1][0]) / 2, l = Math.abs(nx) || 1; k.poly(T, [[arc[i + 1][0], arc[i + 1][1], d + out], [arc[i][0], arc[i][1], d + out], [arc[i][0], arc[i][1], d], [arc[i + 1][0], arc[i + 1][1], d]], [(nx / l) * 0.7, -0.7, 0], [0.7, 0.7, 0.35, 0.35]); if (lod < 2) { const ox = (over[i][0] + over[i + 1][0]) / 2 - c, ol = Math.abs(ox) || 1; k.poly(T, [[over[i][0], over[i][1], d + out], [over[i + 1][0], over[i + 1][1], d + out], [over[i + 1][0], over[i + 1][1], d], [over[i][0], over[i][1], d]], [(ox / ol) * 0.7, 0.7, 0], 0.95); } }
    for (const e of [-1, 1]) { const x0 = c + e * half, x1 = c + e * (half + frame); k.grime = 0.85; k.box(T, Math.min(x0, x1), Math.max(x0, x1), sill, spring, d, d + out, ['back', 'top']); if (lod === 0) for (let y = sill + 0.3, i = 0; y < spring - 0.3; y += 0.5, i++) if (i % 2) k.wall(W, Math.min(x1, x1 - e * frame * 0.5), Math.max(x1, x1 - e * frame * 0.5), y, y + 0.26, d + out + 0.01); }
    return arc[seg][1];
  };
  /** a wheel of tracery in a window */
  const rose = (c: number, y: number, R: number, d: number, petals: number) => { const N = lod === 1 ? 16 : 28, pt = (r: number, a: number, x = c, z = y): V3 => [x + Math.cos(a) * r, z + Math.sin(a) * r, d], ring2 = (x: number, z: number, r0: number, r1: number, m: number, g: number) => { for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, b = ((i + 1) / m) * Math.PI * 2; k.poly(W, [pt(r0, a, x, z), pt(r1, a, x, z), pt(r1, b, x, z), pt(r0, b, x, z)], [0, 0, 1], g); } };
    ring2(c, y, R - 0.1, R, N, 1); if (lod === 2) return; ring2(c, y, R * 0.2, R * 0.27, 8, 1); for (let i = 0; i < petals; i++) { const a = (i / petals) * Math.PI * 2 + Math.PI / petals, r = R * Math.sin(Math.PI / petals) * 0.66; ring2(c + Math.cos(a) * R * 0.66, y + Math.sin(a) * R * 0.66, r * 0.78, r, lod ? 7 : 10, 1); } };
  // three doorways up seven steps: oak doors, tracery over them, thin columns in the splay
  for (const [c, half, spring, out, d] of [[C, 1.5, 5.0, 0.75, 0], [2.95, 1.12, 4.7, 0.45, -0.2], [18.33, 1.12, 4.7, 0.45, -0.2]] as const) {
    const y = 1.3, top = opening(c, half, y, spring, c === C ? 0.95 : 0.6, out, d, n, c === C ? 99 : 4.3); if (c === C) opening(c, half - 0.32, y, spring - 0.1, 0.32, 0.4, d, n, 4.3);
    const w = c === C ? half - 0.32 : half; k.col = [0.062, 0.036, 0.02]; k.grime = 1; k.wall('paint', c - w, c + w, y, 4.06, d + 0.03); if (lod < 2) { k.col = [0.05, 0.03, 0.018]; k.wall('woodpaint', c - w, c + w, 3.72, 4.06, d + 0.034); const m = Math.round((w * 2) / 0.2), pw = (w * 2) / m; for (let i = 0; i < m; i++) { const v = 0.75 + toss(i, c, 2) * 0.6; k.col = [0.066 * v, 0.039 * v, 0.022 * v]; k.wall('woodpaint', c - w + i * pw + 0.006, c - w + (i + 1) * pw - 0.006, y + 0.55, 3.7, d + 0.033, [1, 1, 0.75, 0.75]); k.col = [0.115 * v, 0.088 * v, 0.062 * v]; k.wall('woodpaint', c - w + i * pw + 0.006, c - w + (i + 1) * pw - 0.006, y, y + 0.55, d + 0.033, [0.55, 0.55, 0.8, 0.8]); } } k.col = null; k.grime = 0.9; k.box(T, c - w, c + w, 4.05, 4.3, d, d + 0.14); if (lod < 2) { dark([0.03, 0.02, 0.014], () => { for (const e of [-0.5, 0, 0.5]) k.wall('paint', c + e * w * 1.0 - 0.02, c + e * w + 0.02, y, 3.7, d + 0.036); for (const e of [-0.75, -0.25, 0.25, 0.75]) k.wall('paint', c + e * w - 0.14, c + e * w + 0.14, 2.6, 3.4, d + 0.035); }); rose(c, (4.3 + top) / 2 - 0.1, Math.min(w * 0.62, (top - 4.3) * 0.4), d + 0.04, 6); for (const e of [-1, 1]) k.cyl(W, c + e * (half - 0.1), d + out - 0.12, y, spring, 0.09, 0.09, 7); }
    for (let i = 0; i < 7; i++) { const e = c === C ? 2.0 : 1.35, z = d + out + 0.15 + (6 - i) * (c === C ? 0.17 : 0.13); k.grime = 0.8; k.box(T, c - e, c + e, i ? (y * i) / 7 : foot, (y * (i + 1)) / 7, d, z, ['back', 'bottom']); }
  }
  for (const c of [C - 3.3, C + 3.3]) { opening(c, 0.36, 2.9, 5.1, 0.34, 0.18, 0, Math.max(2, n >> 1)); }
  // four small windows between the bands, one in each aisle with a wheel in it
  for (const e of [-3.3, -1.1, 1.1, 3.3]) opening(C + e, 0.36, 8.75, 10.6, 0.34, 0.2, 0, Math.max(2, n >> 1)); for (const c of [2.95, 18.33]) { opening(c, 0.95, 8.7, 9.7, 0.36, 0.22, -0.2); if (lod < 2) rose(c, 9.75, 0.82, -0.16, 6); }
  // the great window
  { const top = opening(C, 1.95, 12.5, 14.6, 0.62, 0.32, 0, n + 2); void top; rose(C, 14.75, 1.86, 0.055, 8); if (lod < 2) for (const e of [-1, 1]) k.bar(W, [C + e * 0.9, 16.4, 0.05], [C, 17.6, 0.05], 0.1); }
  // foils in the spandrels, and three niches with saints in the gable
  if (lod < 2) for (const [x, y, r] of [[C - 3.2, 7.05, 0.42], [C + 3.2, 7.05, 0.42], [C - 3.2, 17.6, 0.42], [C + 3.2, 17.6, 0.42], [3.4, 13.3, 0.36], [17.88, 13.3, 0.36]] as const) { const d = x < n0 || x > n1 ? -0.2 : 0; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; k.lathe(T, [x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, d], [0, 0, 1], [[r * 0.5, 0], [r * 0.42, 0.07]], 7, [false, true]); } dark(GLASS, () => k.wall('paint', x - 0.09, x + 0.09, y - 0.09, y + 0.09, d + 0.085)); }
  for (const [e, half, y0, y1] of [[0, 0.44, 19.7, 21.9], [-1.55, 0.32, 19.5, 20.6], [1.55, 0.32, 19.5, 20.6]] as const) { opening(C + e, half, y0, y1, 0.26, 0.24, 0, Math.max(2, n >> 1), 99); k.grime = 0.95; k.box(T, C + e - half - 0.2, C + e + half + 0.2, y0 - 0.25, y0, 0, 0.36); if (lod < 2) { const h = (y1 - y0) * 0.85 + 0.2; k.lathe(T, [C + e, y0, 0.16], [0, 1, 0], [[half * 0.5, 0], [half * 0.42, h * 0.5], [half * 0.52, h * 0.72], [half * 0.16, h * 0.8], [half * 0.24, h * 0.9], [0.02, h]], 7, [false, false]); } }
  // a hundred years of coal smoke: black under every band and coping, runs below the sills and down beside the piers
  if (lod < 2) {
    const run = (s0: number, s1: number, y1: number, len: number, d: number, g: number) => { k.rgb = [g, s1 - s0, toss(s0, y1, 1)]; k.uvMap = (s, y) => [(s - s0) / (s1 - s0), (y1 - y) / len]; k.wall('streak', s0, s1, y1 - len, y1, d); k.rgb = null; k.uvMap = null; };
    for (const [a, b, y, d] of [[n0 + 0.8, C - 2.0, 12.2, 0.006], [C + 2.0, n1 - 0.8, 12.2, 0.006], [n0 + 0.8, n1 - 0.8, 8.2, 0.006], [1.5, n0 - 0.8, 12.2, -0.194], [n1 + 0.8, 19.8, 12.2, -0.194], [1.5, n0 - 0.8, 8.2, -0.194], [n1 + 0.8, 19.8, 8.2, -0.194], [n0 + 0.7, C - 2.7, 18.9, 0.006], [C + 2.7, n1 - 0.7, 18.9, 0.006]] as const) { const m = Math.max(1, Math.round((b - a) / 1.1)), w = (b - a) / m; for (let i = 0; i < m; i++) run(a + i * w, a + (i + 1) * w, y, 1.8 + toss(i, y, a) * 2, d, 1); }
    for (const s of [n0 - 0.68, n1 - 0.68]) run(s, s + 1.36, 12, 4.5, 0.808, 0.85); for (const s of [0.06, 19.9]) run(s, s + 1.3, 8.1, 3.6, 0.608, 0.85);
  }
}

export function church(): BuildingSpec {
  const roofs = (oy: number): { m: MatKey; p: V3[]; n: V3 }[] => { const x = (s: number) => A[0] - s, z0 = A[1] + 0.3, z1 = BACK, y = (v: number) => oy + v, q = (s0: number, y0: number, s1: number, y1: number): V3[] => [[x(s0), y(y0), z0], [x(s1), y(y1), z0], [x(s1), y(y1), z1], [x(s0), y(y0), z1]]; return [{ m: 'slate', p: q(n0, EAVE, C, RIDGE), n: [0.63, 0.77, 0] }, { m: 'slate', p: q(C, RIDGE, n1, EAVE), n: [-0.63, 0.77, 0] }, { m: 'slate', p: q(0, OUT, n0, IN), n: [0.52, 0.85, 0] }, { m: 'slate', p: q(n1, IN, 21.28, OUT), n: [-0.52, 0.85, 0] }]; };
  const put = (k: Kit, m: MatKey, p: V3[], n: V3) => { const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], c = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; k.worldPoly(m, c > 0 ? p : [...p].reverse(), n); };
  const line = (k: Kit, t: FacadeTools, a: P2, b: P2, oy: number) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; return L; };
  return {
    id: 'row920027', name: 'Church of the Holy Innocents', address: '126 WEST 37 STREET', gameId: CHURCH, bbox: [-494.7, -473.2, -1140.2, -1109.1], collapse: 'faces', cut: { ring, h: H }, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0, blades: [], ownSigns: true,
    faces: [{ a: A, b: B, kind: 'street' }], tint: { brownstone: [0.36, 0.31, 0.34], stone: [0.5, 0.43, 0.36], slate: [0.8, 0.8, 0.82], brick: [0.8, 0.76, 0.76] },
    build: (k, oy, lod, t) => {
      line(k, t, A, B, oy); k.resetState(); front(k, lod, -0.9);
      // behind the front: slate roofs, the nave's clerestory, the west side over the alley, the back
      k.grime = 0.8; for (const r of roofs(oy)) put(k, r.m, r.p, r.n);
      const depth = BACK - A[1]; for (const [s, a, b] of [[n0, 0, 1], [n1, 1, 0]] as const) { const x = A[0] - s; line(k, t, a ? [x, BACK] : [x, A[1]], b ? [x, BACK] : [x, A[1]], oy); k.grime = 0.75; k.wall(W, 0, depth, IN - 0.4, EAVE + 0.05); }
k.grime = 0.8; k.wall('brick', 0, line(k, t, [A[0], BACK], A, oy), -0.5, EAST_H); // the taller neighbor's blank wall on the east, which the old block hid
      k.wall(W, 0, line(k, t, B, [B[0], BACK], oy), -0.9, OUT); line(k, t, [B[0], BACK], [A[0], BACK], oy); k.poly('brick', ([[0, -0.5], [21.28, -0.5], [21.28, OUT], [21.28 - n0, IN], [21.28 - n0, EAVE], [21.28 - C, RIDGE], [21.28 - n1, EAVE], [21.28 - n1, IN], [0, OUT]] as P2[]).map(([s, y]): V3 => [s, y, 0]), [0, 0, 1]);
      k.resetState();
    },
    proxy: (k, oy, t) => { line(k, t, A, B, oy); k.poly('shadow', ([[n0, -0.9], [n1, -0.9], [n1, 19], [C, H], [n0, 19]] as P2[]).map(([s, y]): V3 => [s, y, -0.1]), [0, 0, 1]); k.wall('shadow', 0, 21.28, -0.9, OUT, -0.3); for (const r of roofs(oy)) k.worldPoly('shadow', r.p, r.n); },
  };
}
