/**
 * The Chrysler Building, 405 Lexington Avenue (1928-30, William Van Alen; landmark report LP-0992), as it stood in 1974: white and gray brick, a crown of
 * steel arches, its triangular windows dark at night (their lamps were first lit years later).
 * Outline and every height: the map's survey pieces (roof steps 15, 50, 70, 80, 90 m; shaft 185 and 200 m; brick arches 227 m; crown 282 m; tip 319 m).
 * The crown's arches: widths and heights measured on Carol M. Highsmith's photograph highsm.04444 (Library of Congress, public domain), its perspective
 * solved with the survey's 200, 227 and 282 m. The body: photograph ppmsca.50164 (about 1932, same library) and the landmark report: windows flush
 * with the wall, no reveals anywhere; horizontal black bands at the shaft's corners, three groups of upright strips in the middle of every side.
 * Guessed: the floor heights within each step, soot, the light courts' walls, what the ground floor's shops look like.
 *
 * Two weights: `distant` (it stands at any distance, about two thousand triangles, no street floor) and the near one, whose windows are real panes.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { begin, face, paint, pane } from '../fifth/fifth277';
import { noRelief } from '../fifth/windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const CX = 488.3, CZ = -1593.8;
const BRICK: V3 = [0.56, 0.55, 0.51], STEEL: V3 = [0.62, 0.64, 0.66], DULL: V3 = [0.34, 0.355, 0.37], GLASS: V3 = [0.035, 0.04, 0.048], BLACK: V3 = [0.06, 0.06, 0.062], GRAY: V3 = [0.3, 0.3, 0.29], MARBLE: V3 = [0.6, 0.59, 0.55], GRANITE: V3 = [0.03, 0.03, 0.032];
let K: Kit, T: FacadeTools, L: Lod, FAR = false, W: ReturnType<typeof farOnly> | null = null, OY = 0;
/** what the flat walls are drawn in: vertex color alone */
const M = (): MatKey => (FAR || L === 2 ? 'paint' : 'roofkit');
/** the crown's sheet steel */
const S: MatKey = 'bronze';

/** `n` windows side by side on each of `rows` floors, flush with the wall; `w`: the share of a bay that is glass; `h`: of a floor */
function windows(a: number, b: number, y0: number, y1: number, rows: number, n: number, w = 0.52, h = 0.55, d = 0.02, /** the wall's color in the far version, which draws wall and windows in one */ far: V3 = BRICK) {
  if (W) { paint(far, 1); W.windows(a, b, y0, y1, rows, n, false, d); return; } const bw = (b - a) / n, fh = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) { const u = y0 + fh * (r + 0.28), v = u + fh * h; for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * bw; pane(c - (bw * w) / 2, c + (bw * w) / 2, u, v, d, 0.17, L < 2); } }
}
/** a plain wall of the color `c`, the whole length */
const flat = (c: V3, a: number, b: number, y0: number, y1: number, d = 0, g = 1) => { paint(c, g); K.wall(M(), a, b, y0, y1, d); };
/** level bands, `n` of them, over a..b */
const bands = (c: V3, a: number, b: number, y0: number, y1: number, n: number, share: number, d = 0.03) => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) flat(c, a, b, y0 + h * (i + 0.5 - share / 2), y0 + h * (i + 0.5 + share / 2), d); };

/** the walls round a closed outline (given clockwise as seen from above, north up: then every wall looks out), each handed to `f` with its number */
function around(P: P2[], f: (len: number, i: number) => void) { for (let i = 0; i < P.length; i++) f(face(P[(i + 1) % P.length], P[i]), i); }
const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function top(P: P2[], y: number, c: V3 = [0.2, 0.19, 0.18]) { K.resetState(); for (let i = 1; i + 1 < P.length; i++) { const t: V3[] = [P[0], P[i + 1], P[i]].map(([x, z]) => [x, OY + y, z]); if (FAR) K.farRoof(t, c); else { K.col = c; K.worldPoly(M(), t, [0, 1, 0]); } } K.resetState(); }

/** the lower masses: two wings along E 42nd and E 43rd St, light courts between them on the avenue and at the back */
function body() {
  const LOT: P2[] = [[456.1, -1624.5], [519.93, -1624.6], [519.92, -1615.83], [513.15, -1591.65], [510.86, -1580.45], [508.1, -1561.44], [456.26, -1561.66]];
  around(LOT, (l) => { flat(MARBLE, 0, l, -1.5, 15.2); flat(GRANITE, 0, l, -1.5, 5.2, 0.03); if (l > 8) { const n = Math.max(2, Math.round(l / 5.4)); if (!FAR) for (let i = 0; i < n; i++) { const c = ((i + 0.5) * l) / n; pane(c - 1.9, c + 1.9, 0.6, 4.4, 0.05, 0.75); } windows(0.4, l - 0.4, 5.6, 15, 3, Math.round(l / 3.3), 0.62, 0.62); } if (!FAR) { flat([0.3, 0.3, 0.29], 0, l, 5.2, 5.5, 0.06); flat(MARBLE, 0, l, 14.9, 15.2, 0.12, 1.1); } }); top(LOT, 15.2);
  // [outline of a wing, from, to, floors, how it is dressed]: a basket weave of brick and marble; upright piers and aluminum; bands and zigzags; plain
  const N = (x0: number, x1: number, z0: number): P2[] => rect(x0, x1, z0, -1605.8), So = (x0: number, x1: number, z1: number): P2[] => rect(x0, x1, -1580.4, z1);
  const STEPS: [P2[], number, number, number, 'weave' | 'piers' | 'zigzag' | 'plain'][] = [
    [[[456.1, -1624.5], [519.93, -1624.6], [519.92, -1615.83], [517.1, -1605.8], [456.1, -1605.8]], 15.2, 50, 10, 'weave'], [[[456.2, -1580.4], [510.86, -1580.4], [508.1, -1561.44], [456.26, -1561.66]], 15.2, 50, 10, 'weave'],
    [N(461.8, 514.1, -1618.7), 50, 70, 6, 'piers'], [So(461.9, 509.2, -1567.8), 50, 70, 6, 'piers'], [N(464.6, 511.4, -1616), 70, 80, 3, 'zigzag'], [So(464.8, 509.5, -1570.4), 70, 80, 3, 'zigzag'],
    [rect(474, 502.65, -1613, -1573.5), 15.2, 91, 22, 'plain']];
  for (const [P, y0, y1, fl, how] of STEPS) { around(P, (l) => { if (l < 0.5) return; flat(BRICK, 0, l, y0, y1); const n = Math.max(1, Math.round(l / 3.05));
      if (how === 'weave') { if (!FAR) { const h = (y1 - y0) / fl; for (let i = 0; i <= n; i++) { const c = 0.4 + (i * (l - 0.8)) / n; flat(MARBLE, c - 0.13, c + 0.13, y0, y1, 0.012, 1.12); } for (let r = 1; r < fl; r++) flat(MARBLE, 0, l, y0 + r * h - 0.1, y0 + r * h + 0.1, 0.014, 1.1); } windows(0.4, l - 0.4, y0, y1 - 0.8, fl, n); }
      else if (how === 'piers') { if (FAR) windows(0.6, l - 0.6, y0 + 0.4, y1 - 1.6, fl, n); else { for (let i = 0; i < n; i++) { const c = 0.6 + ((i + 0.5) * (l - 1.2)) / n; flat(DULL, c - 0.72, c + 0.72, y0 + 0.4, y1 - 1.6, 0.012, 1.15); } windows(0.6, l - 0.6, y0 + 0.4, y1 - 1.6, fl, n, 0.47, 0.6, 0.024); } }
      else if (how === 'zigzag') { bands(GRAY, 0, l, y0 + 0.2, y1 - 0.4, 4, 0.16, 0.012); windows(0.6, l - 0.6, y0, y1 - 0.6, fl, n, 0.5, 0.5, 0.024); if (!FAR) { const m = Math.round(l / 1.3); paint(BLACK, 1); for (let i = 0; i < m; i++) { const a = (i * l) / m, b = ((i + 1) * l) / m, c = (a + b) / 2, y = y1 - 1.1; K.poly(M(), [[a, y, 0.03], [b, y, 0.03], [c, y + 0.75, 0.03]], [0, 0, 1]); } } }
      else { windows(1.2, l - 1.2, y0, 80, 19, n, 0.5, 0.5); windows(1.2, l - 1.2, 80, 88.4, 2, n, 0.5, 0.5); flat(GRAY, 0, l, 88.6, 90.4, 0.03); if (!FAR) for (let i = 0; i < 6; i++) { const c = ((i + 0.5) * l) / 6; paint(STEEL, 1); for (const q of [-0.9, 0.9]) K.cyl(S, c + q, 0.02, 88.95, 89.4, 0.22, 0.22, 8, [true, true]); } }
      if (!FAR) flat(BRICK, 0, l, y1 - 0.5, y1, 0.08, 1.08); }); top(P, y1); }
  if (!FAR) { paint(STEEL, 1); for (const [x, z] of [[462.6, -1617.9], [513.3, -1617.9], [462.7, -1568.6], [508.4, -1568.6]] as P2[]) { face([x - 1, z], [x + 1, z]); K.cyl(S, 1, 0, 70, 71.2, 0.7, 0.95, 8, [false, false]); K.cyl(S, 1, 0, 71.2, 72.7, 0.95, 0.12, 8, [false, true]); } } // the steel pineapples of the 24th floor
}
/** something of steel at a corner, pointing out over it: the winged radiator caps of the 31st floor, the eagles of the 61st */
function beast(x: number, z: number, y: number, len: number, eagle: boolean, dx: number, dz: number) {
  const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; face([x - uz, z + ux], [x + uz, z - ux]); /* (s across, d outward) */ const c = 1, out = K.f.nx * ux + K.f.nz * uz > 0 ? 1 : -1; paint(STEEL, 1);
  if (eagle) { K.box(S, c - 0.5, c + 0.5, y - 0.9, y + 0.5, -0.8, len * 0.62 * out, FAR ? ['back', 'bottom'] : ['back'], 1.1, 0.6); K.box(S, c - 0.3, c + 0.3, y - 0.2, y + 0.62, len * 0.55 * out, len * out, FAR ? ['back', 'bottom'] : ['back'], 1.15, 0.6); return; }
  K.cyl(S, c, 0.6 * out, y - 1.4, y + 0.6, 0.9, 1.15, FAR ? 5 : 9, [false, true]); for (const e of [-1, 1]) K.poly(S, [[c + e * 0.6, y - 0.7, 0.9 * out], [c + e * len, y + 1.3, 0.1 * out], [c + e * len * 0.9, y + 0.3, 0.1 * out], [c + e * 0.6, y - 1.5, 0.9 * out]].slice(0).sort(() => 0) as V3[], [0, 0.2, out]);
}
/** the shaft, floors 31 to 59 and the slimmer floors over it; its corners step back twice */
function shaft() {
  const x0 = 474.03, x1 = 502.64, z0 = -1611.23, z1 = -1576.16, LOW = 91, MID = 185, HI = 200;
  around(rect(x0, x1, z0, z1), (l) => { flat(BRICK, 0, l, LOW - 1, MID); const CORNER: V3 = [0.42, 0.41, 0.385], m = l / 2, half = 7.4, fl = 28;
    // corners: black bands with the windows between them
    for (const [a, b] of [[0, m - half], [m + half, l]]) { if (!FAR) bands(BLACK, a, b, LOW, MID, fl, 0.16, 0.012); if (FAR) windows(a, b, LOW, MID, fl, Math.max(1, Math.round((b - a) / 3)), 0, 0, 0.03, CORNER); else windows(a + 0.4, b - 0.4, LOW, MID, fl, Math.max(2, Math.round((b - a) / 2.4)), 0.56, 0.46, 0.03); }
    // the middle: three groups of upright strips, marble between them
    for (let g = 0; g < 3; g++) { const c = m + (g - 1) * 4.8; if (FAR) { windows(c - 1.75, c + 1.75, LOW, MID + 2, fl, 2, 0, 0, 0.03, GRAY); continue; } flat(GRAY, c - 1.75, c + 1.75, LOW, MID, 0.02, 0.9); flat(MARBLE, c - 0.14, c + 0.14, LOW, MID, 0.05, 1.12); windows(c - 1.7, c - 0.1, LOW, MID, fl, 1, 0.78, 0.6, 0.034); windows(c + 0.1, c + 1.7, LOW, MID, fl, 1, 0.78, 0.6, 0.034); for (const q of [c - 1.95, c + 1.95]) flat(BRICK, q - 0.2, q + 0.2, LOW, MID, 0.06, 1.1); } });
  top(rect(x0, x1, z0, z1), MID);
  // four bays run on to 200 m; the notched corners stop at 185
  for (const P of [rect(x0, x1, -1604, -1584), rect(478.6, 497.8, z0, z1)]) { around(P, (l, i) => { const face4 = P[0][0] === x0 ? i % 2 === 1 : i % 2 === 0; flat(BRICK, 0, l, MID, HI); if (!face4) { windows(0.6, l - 0.6, MID, HI - 3.4, 3, Math.max(1, Math.round(l / 2.6)), 0.6, 0.4); return; } for (let g = 0; g < 3; g++) { const c = l / 2 + (g - 1) * 4.8; flat(GLASS, c - 1.2, c + 1.2, MID, HI - 3.2, 0.02, 1.4); if (!FAR) { windows(c - 1.2, c + 1.2, MID, HI - 3.2, 3, 2, 0.8, 0.7, 0.03); flat(MARBLE, c - 0.1, c + 0.1, MID, HI - 3, 0.06, 1.1); } } }); top(P, HI); }
  for (const [x, z, dx, dz] of [[477.6, -1611.9, -1, -1.35], [498.7, -1612, 1, -1.35], [473.2, -1604.7, -1.35, -1], [503.4, -1604.5, 1.35, -1], [473.2, -1583.2, -1.35, 1], [503.4, -1583, 1.35, 1], [478, -1575.3, -1, 1.35], [499, -1575.4, 1, 1.35]]) beast(x, z, 200, 4.2, true, dx, dz);
  for (const [x, z, dx, dz] of [[473.6, -1612.6, -1, -1], [503.1, -1612.6, 1, -1], [473.6, -1573.9, -1, 1], [503.1, -1573.9, 1, 1]]) { face([x - 1.7, z], [x + 1.7, z]); beast(x, z, 91.5, 3.6, false, dx, dz); }
}

/** the crown's arches from the outermost in: half width, how far out the arch stands, where it springs, its top, how many triangles; the first is brick */
const ARCH: { a: number; D: number; y: number; t: number; n: number }[] = [{ a: 6.7, D: 13.4, y: 219.6, t: 227, n: 0 }, { a: 10.8, D: 12.1, y: 222.6, t: 233.3, n: 9 }, { a: 10.2, D: 11.3, y: 229.6, t: 240.3, n: 9 }, { a: 8.9, D: 9.9, y: 236.2, t: 247, n: 7 }, { a: 7.5, D: 8.5, y: 244, t: 254.2, n: 7 }, { a: 5.1, D: 6.1, y: 253, t: 261.9, n: 5 }, { a: 3.1, D: 3.9, y: 261, t: 271.7, n: 3 }, { a: 1.55, D: 2.05, y: 271, t: 282.4, n: 1 }];
/** the arch's line: round below, drawn up to a blunt point in the upper ones */
const line = (i: number, n: number, k = 1): P2[] => { const { a, y, t } = ARCH[i], p = i > 4 ? 1.35 : i > 2 ? 1.12 : 1; return Array.from({ length: n + 1 }, (_, j) => { const q = Math.PI * (1 - j / n), c = Math.cos(q); return [Math.sign(c) * Math.pow(Math.abs(c), 1 / p) * a * k, y + Math.pow(Math.sin(q), p) * (t - y) * (k + (1 - k) * 0.35)]; }); };
function crown() {
  const N = FAR ? 10 : L === 0 ? 28 : L ? 18 : 10, core = 11.15;
  // the brick block the arches grow out of, its corners in black bands like the shaft's
  around(rect(CX - core, CX + core, CZ - core, CZ + core), (l) => { flat(BRICK, 0, l, 199, 220); for (const [a, b] of [[0, 3.6], [l - 3.6, l]]) { if (!FAR) bands(BLACK, a, b, 200, 218.5, 6, 0.16, 0.012); windows(a + 0.4, b - 0.4, 200, 218.5, 6, 1, 0.55, 0.45, 0.03, [0.46, 0.45, 0.42]); } }); top(rect(CX - core, CX + core, CZ - core, CZ + core), 220, DULL);
  for (let q = 0; q < 4; q++) { const nx = [1, 0, -1, 0][q], nz = [0, 1, 0, -1][q], at = (D: number) => { const px = CX + nx * D, pz = CZ + nz * D; face([px + nz * 20, pz - nx * 20], [px - nz * 20, pz + nx * 20]); if (K.f.nx * nx + K.f.nz * nz < 0) face([px - nz * 20, pz + nx * 20], [px + nz * 20, pz - nx * 20]); };
    ARCH.forEach((A, i) => { at(A.D); const P = line(i, N), foot = i ? ARCH[i - 1].y - 2 : 199, brick = !i, m: MatKey = brick ? M() : S, col = brick ? BRICK : STEEL;
      // the face: from the line of the arch in front of it, which hides the rest, out to its own
      // (each arch leans back as it rises, to where the next one stands: that makes the crown's round outline)
      const next = ARCH[i + 1]?.D ?? 0.95, lean = (y: number) => (brick ? 0 : -(A.D - next) * Math.pow(Math.max(0, Math.min(1, (y - A.y) / (A.t - A.y))), 1.7)); paint(col, 1);
      if (brick) { flat(BRICK, 20 - A.a, 20 + A.a, foot, A.y); K.strip(m, P.map(([x]): V3 => [20 + x, A.y, 0]), P.map(([x, y]): V3 => [20 + x, y, 0])); for (let c = -1; c < 2; c++) windows(20 + c * 3.6 - 1.2, 20 + c * 3.6 + 1.2, 200.5, c ? 221 : 223.6, 6, c ? 1 : 2, c ? 0.6 : 0.8, c ? 0.5 : 0.66, 0.03); }
      else { K.wall(m, 20 - A.a, 20 + A.a, foot, A.y, 0); const R = FAR ? [0, 0.6, 1] : [0, 0.35, 0.65, 0.85, 1]; for (let j = 0; j < N; j++) for (let k = 0; k + 1 < R.length; k++) { const at2 = (q: P2, u: number): V3 => { const y = A.y + (q[1] - A.y) * u; return [20 + q[0], y, lean(y)]; }, a = P[j], b = P[j + 1], g = 0.92 + 0.08 * ((j * 7 + i * 3) % 3), u = R[k], v = R[k + 1], t = (A.D - next) / (A.t - A.y); K.poly(m, [at2(a, u), at2(b, u), at2(b, v), at2(a, v)], [0, 1.4 * t * (u + v) * 0.5, 1], g); } }
      // the vault behind it, back to where it meets the one from the next side, and the upright walls under its springing
      paint(col, brick ? 1.05 : 1); const back = (x: number, y: number) => Math.min(lean(y) - 0.05, Math.max(Math.abs(x), 0.2) - A.D), up = P.map(([x, y]): V3 => [20 + x, y, lean(y)]), deep = P.map(([x, y]): V3 => [20 + x, y, back(x, y)]); K.strip(m, up, deep, false); for (const e of [-1, 1]) { const x = 20 + e * A.a, z = back(A.a, A.y), R: V3[] = [[x, foot, 0], [x, foot, z], [x, A.y, z], [x, A.y, 0]]; K.poly(m, e < 0 ? R : R.reverse(), [e, 0, 0], brick ? 0.95 : 0.85); }
      if (brick) return;
      // the triangles, base on the arch before, point outward; a raised rim along the edge, seams like rays
      const under = ARCH[i - 1], cy = A.y - (i > 4 ? 1.5 : 3), ang = (k: number) => Math.PI * (0.5 + ((k + 0.5) / A.n - 0.5) * (i > 5 ? 0.62 : 0.86)), hit = (Q: P2[], q2: number): P2 => { const dx = Math.cos(q2), dy = Math.sin(q2); let best: P2 = Q[0], e = 9; for (let j = 0; j < Q.length - 1; j++) for (const u of [0, 0.25, 0.5, 0.75]) { const x = Q[j][0] + (Q[j + 1][0] - Q[j][0]) * u, y = Q[j][1] + (Q[j + 1][1] - Q[j][1]) * u - cy, r = Math.abs(Math.atan2(y, x) - Math.atan2(dy, dx)); if (r < e) { e = r; best = [x, y + cy]; } } return best; }, low = line(i - 1, 40), high = line(i, 40), bow = Math.min(0.55, (A.D - next) * 0.2), /* (a flat pane before a bowed sheet) */ Z = (y: number, d: number) => lean(y) + d + (d >= 0.1 ? bow : 0); void under;
      for (let k = 0; k < A.n; k++) { const t = ang(k), o = hit(high, t), lo = i === 1 ? hit(line(0, 40), t) : hit(low, t), w = (Math.hypot(o[0] - lo[0], o[1] - lo[1]) || 1), hw = Math.min(1.25, (i > 5 ? 0.5 : 0.34) * w + 0.25), tip: P2 = [lo[0] + (o[0] - lo[0]) * 0.86, lo[1] + (o[1] - lo[1]) * 0.86], ux = -(o[1] - lo[1]) / w, uy = (o[0] - lo[0]) / w, s: P2 = [lo[0] + (o[0] - lo[0]) * 0.12, lo[1] + (o[1] - lo[1]) * 0.12]; paint(GLASS, 1); K.poly(M(), [[20 + s[0] - ux * hw, s[1] - uy * hw, Z(s[1] - uy * hw, 0.12)], [20 + tip[0], tip[1], Z(tip[1], 0.1)], [20 + s[0] + ux * hw, s[1] + uy * hw, Z(s[1] + uy * hw, 0.12)]], [0, 0, 1]); if (!FAR && L < 2) { paint(STEEL, 1.15); for (const g of [-1, 1]) K.bar(S, [20 + s[0] + g * ux * hw, s[1] + g * uy * hw, Z(s[1] + g * uy * hw, 0.14)], [20 + tip[0], tip[1], Z(tip[1], 0.12)], 0.14); } }
      if (!FAR && L < 2) noRelief(K, () => { paint(STEEL, 1.1); for (let j = 0; j < N; j++) K.bar(S, [20 + P[j][0], P[j][1], Z(P[j][1], 0.02)], [20 + P[j + 1][0], P[j + 1][1], Z(P[j + 1][1], 0.02)], 0.3); for (let j = 1; j < N; j++) { const p = P[j], h = hit(low, Math.atan2(p[1] - cy, p[0])); K.bar(S, [20 + h[0], h[1], Z(h[1], 0.03)], [20 + p[0], p[1], Z(p[1], 0.03)], 0.07); } });
    }); }
  // the needle
  face([CX - 1, CZ], [CX + 1, CZ]); paint(STEEL, 1); const n = FAR ? 4 : 8; K.cyl(S, 1, 0, 276, 284, 1.7, 0.95, n, [false, false]); K.cyl(S, 1, 0, 284, 300, 0.95, 0.42, n, [false, false]); K.cyl(S, 1, 0, 300, 319, 0.42, 0.06, n, [false, true]);
}
function build(k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') {
  K = k; T = t; void T; FAR = !!part; L = part ? 2 : lod; OY = oy; begin(k, t, L, oy, 405); W = null;
  if (FAR) { const own = k.poly.bind(k), bar = S; W = farOnly(k, BRICK); const far = k.poly.bind(k); k.poly = (m, pts, nl, g, c) => (m === bar ? own(m, pts, nl, g, c) : far(m, pts, nl, g, c)); } // (the steel keeps its own material)
  body(); shaft(); crown(); k.resetState();
}
const corners: P2[] = [[456.1, -1624.5], [519.93, -1624.6], [508.1, -1561.44], [456.26, -1561.66]];
/** the map draws the tower as some fifty pieces; the front replaces them all */
const PIECES = [5866, 5861, 5858, 5859, 5860, 5867, 5864, 5883, 5884, 5879, 5863, 5862, 5872, 5881, 5880, 5878, 5882, 5876, 5877, 5875, 5874, 5885, 5886, 5887, 5888, 5889, 5890, 5891, 5892, 5893, 5894, 5895, 5896, 5897, 5898, 5899, 5900, 5901, 5902, 5868, 5869, 5870, 5871, 5873, 6097, 6098, 6099, 6100, 6101, 6102];
export const CHRYSLER: BuildingSpec = {
  id: 'chrysler', name: 'Chrysler Building', address: '405 Lexington Avenue', gameId: 5865, covers: PIECES, bbox: [456.0, 520.0, -1624.7, -1561.4], floors: [{ kind: 'single', h: 15.2 }], cornice: { h: 0, proj: 0 }, roofH: 15.2, reveal: 0.1, ownSigns: true, seat: corners, roof: corners,
  cut: { ring: [456.0, -1624.75, 519.95, -1624.75, 519.9, -1615.84, 513.12, -1591.65, 511.84, -1587.24, 510.83, -1580.45, 509.0, -1567.76, 508.08, -1561.4, 456.0, -1561.4], h: 330 },
  faces: [{ a: corners[3], b: corners[2], kind: 'street' }, { a: corners[0], b: corners[3], kind: 'street' }, { a: corners[1], b: corners[0], kind: 'street' }], build, distant: true,
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => { const { fr, L: l } = t.frameFor([x0, z1], [x1, z1], oy); k.f = fr; k.box('shadow', 0, l, y0, y1, z0 - z1, 0, ['bottom']); }; box(456.6, 509, -1624, -1562, -1, 15); box(456.6, 516, -1624, -1606, 15, 50); box(456.8, 508.4, -1580, -1562, 15, 50); box(462, 513.8, -1618.4, -1606, 50, 70); box(462, 509, -1580, -1568, 50, 70); box(465, 511, -1615.8, -1571, 70, 80); box(474.3, 502.4, -1611, -1576.4, 15, 185); box(478.8, 497.6, -1611, -1576.4, 185, 200); box(474.3, 502.4, -1603.8, -1584.2, 185, 200); let y = 200; for (const [r, h] of [[11, 233], [9.8, 247], [7.4, 254], [5, 262], [3, 272], [1.6, 284], [0.5, 316]]) { box(CX - r, CX + r, CZ - r, CZ + r, y - 0.5, h); y = h; } },
};
