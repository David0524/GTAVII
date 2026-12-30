/** Roof pieces this area's corner buildings share: flat tar, a mitred slate mansard, its dormers, steep towers, a ribbed dome. World outlines are
 *  given the way faces run (the street on the outer side, normal (-tz, tx)). */
import type { BuildingSpec, FacadeTools } from '../facade';
import { Kit, type MatKey } from '../kit';
import { MEAN } from '../heroMerge';
import { earclip } from '../mass';
import { EXT_MATS } from '../materials';

export type P2 = [number, number]; export type V3 = [number, number, number]; export type Lod = 0 | 1 | 2;
export function roofOf(k: Kit, r: P2[], y: number, mat: 'roof' | 'farwall' = 'roof') { k.grime = 0.8; for (const t of earclip(r)) { const q = t.map((i) => [r[i][0], y, r[i][1]] as V3), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; k.worldPoly(mat, up ? q : [q[0], q[2], q[1]], [0, 1, 0]); } }
/** an open outline moved in by d, corners mitred */
export function inset(p: P2[], d: number): P2[] {
  const n = p.slice(0, -1).map((a, i) => { const b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L] as P2; }); // inward
  return p.map((q, i) => { const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], m = 1 + a[0] * b[0] + a[1] * b[1]; return [q[0] + ((a[0] + b[0]) * d) / m, q[1] + ((a[1] + b[1]) * d) / m]; });
}
/** one tall dark dormer on a sloped roof, its face near the wall plane */
export function dormer(k: Kit, t: FacadeTools, s: number, y: number, d: number, w: number, h: number, seed: number, frame: MatKey = 'paint') {
  k.grime = 0.8; k.box(frame, s - w / 2, s + w / 2, y, y + h, d - 1.7, d, ['back', 'bottom']); k.box(frame, s - w / 2 - 0.18, s + w / 2 + 0.18, y + h, y + h + 0.24, d - 1.8, d + 0.2, ['back'], 0.9, 0.4);
  const g = w / 2 - 0.2; k.rgb = t.glassRGB(seed < 0.15, seed, g, seed < 0.6 ? h * 0.45 : 99, h - 0.55); k.uvMap = (u, v) => [u - s, v - y - 0.25]; k.wall('glass', s - g, s + g, y + 0.25, y + h - 0.3, d + 0.012); k.rgb = null; k.uvMap = null;
}
/** the slate slope over a run of fronts, with rows of dormers and an iron rail along its top edge */
export function mansard(k: Kit, oy: number, lod: Lod, t: FacadeTools, p: P2[], y0: number, h: number, ins: number, o: { every: number; rows: number; w: number; tall: number; skip?: (edge: number, s: number) => boolean }) {
  const q = inset(p, ins);
  for (let i = 0; i + 1 < p.length; i++) {
    const { fr, L } = t.frameFor(p[i], p[i + 1], oy); k.f = fr; k.resetState(); k.grime = 0.9; const at = (c: P2): number => (c[0] - p[i][0]) * fr.tx + (c[1] - p[i][1]) * fr.tz;
    k.strip('slate', [[0, y0, 0], [L, y0, 0]], [[at(q[i]), y0 + h, -ins], [at(q[i + 1]), y0 + h, -ins]]);
    if (lod === 2) continue; k.grime = 0.75; k.box('paint', at(q[i]), at(q[i + 1]), y0 + h - 0.12, y0 + h + 0.12, -ins - 0.12, -ins + 0.12, ['back', 'left', 'right']);
    const n = Math.floor((L - 1) / o.every); for (let r = 0; r < o.rows; r++) for (let c = 0; c < n; c++) { const s = L / 2 + (c - (n - 1) / 2) * o.every; if (o.skip?.(i, s)) continue; const v = r / o.rows, f = Math.sin(i * 7.1 + c * 3.3 + r * 5.7) * 43758.5; dormer(k, t, s, y0 + 0.35 + h * v, -ins * v - 0.12, o.w, o.tall, f - Math.floor(f)); }
  }
  return q;
}
/** a steep slate tower over a stretch of front, four sided, capped */
export function tower(k: Kit, oy: number, lod: Lod, t: FacadeTools, a: P2, b: P2, s0: number, s1: number, y0: number, h: number, o: { deep?: number; draw?: number; dormer?: boolean } = {}) {
  const q = t.frameFor(a, b, oy), y1 = y0 + h, i = o.draw ?? 1.15, D = -(o.deep ?? 4.4); k.f = q.fr; k.resetState(); k.grime = 0.9;
  k.strip('slate', [[s0, y0, 0.12], [s1, y0, 0.12]], [[s0 + i, y1, -i], [s1 - i, y1, -i]]); k.strip('slate', [[s0, y0, D], [s0, y0, 0.12]], [[s0 + i, y1, D + i], [s0 + i, y1, -i]]);
  k.strip('slate', [[s1, y0, 0.12], [s1, y0, D]], [[s1 - i, y1, -i], [s1 - i, y1, D + i]]); k.strip('slate', [[s1, y0, D], [s0, y0, D]], [[s1 - i, y1, D + i], [s0 + i, y1, D + i]]);
  k.grime = 0.8; k.box('roof', s0 + i - 0.2, s1 - i + 0.2, y1 - 0.1, y1 + 0.45, D + i - 0.2, -i + 0.2, []);
  if (lod < 2 && o.dormer !== false) dormer(k, t, (s0 + s1) / 2, y0 + 0.5, 0.2, 1.7, 3.1, 0.4);
}
/** the same with walls that bow outward on their way up, like a bell: almost upright at the foot, drawn in toward a flat top with a flaring molded rim */
export function bell(k: Kit, oy: number, lod: Lod, t: FacadeTools, a: P2, b: P2, s0: number, s1: number, y0: number, h: number, deep: number, draw: number) {
  k.f = t.frameFor(a, b, oy).fr; k.resetState(); k.grime = 0.95; const D = -deep, n = lod === 2 ? 2 : 6, at = (u: number): [V3, V3, V3, V3] => { const i = draw * u ** 1.9, y = y0 + (h - 0.7) * u; return [[s0 + i, y, 0.12 - i], [s1 - i, y, 0.12 - i], [s1 - i, y, D + i], [s0 + i, y, D + i]]; };
  for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n); for (let e = 0; e < 4; e++) k.strip('slate', [p[e], p[(e + 1) % 4]], [q[e], q[(e + 1) % 4]]); }
  const y1 = y0 + h, i = draw; k.grime = 0.85; k.box('paint', s0 + i - 0.12, s1 - i + 0.12, y1 - 0.75, y1 - 0.4, D + i - 0.12, 0.24 - i, []); k.box('paint', s0 + i - 0.4, s1 - i + 0.4, y1 - 0.4, y1, D + i - 0.4, 0.52 - i, []);
}
/** a bracketed cornice stops square at the end of each front: a drum of its own metal fills the notch where two fronts meet at an angle */
export function corniceJoint(k: Kit, oy: number, p: P2, y: number, h: number, proj: number) {
  k.f = { ox: p[0], oy, oz: p[1], tx: 1, tz: 0, nx: 0, nz: 1 }; k.resetState(); k.grime = 0.8; k.cyl('paint', 0, 0, y, y + h * 0.62, 0.13, 0.13, 8, [true, false]); k.grime = 0.7; k.cyl('paint', 0, 0, y + h * 0.62, y + h * 0.78, proj * 0.8, proj * 0.8, 14, [true, false]); k.grime = 0.85; k.cyl('paint', 0, 0, y + h * 0.78, y + h, proj, proj, 14, [true, true]);
}
/** the same with a sharp corner, for a cornice that turns: the wedge between two fronts that meet in p[1], in the two steps of the kit's sheet-metal cornice */
export function corniceMitre(k: Kit, oy: number, p: [P2, P2, P2], y: number, h: number, proj: number, col: V3) {
  const nrm = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, n1 = nrm(p[0], p[1]), n2 = nrm(p[1], p[2]), m = 1 + n1[0] * n2[0] + n1[1] * n2[1];
  k.f = { ox: p[1][0], oy, oz: p[1][1], tx: 1, tz: 0, nx: 0, nz: 1 }; k.resetState(); k.col = col;
  const cw = n1[0] * n2[1] - n1[1] * n2[0] > 0; // which way the corner turns: the soffit and the top are wound to face down and up
  for (const [d, y0, y1, g] of [[0.07, y, y + h * 0.62, 0.7], [proj * 0.8, y + h * 0.62, y + h * 0.78, 0.7], [proj, y + h * 0.78, y + h, 0.9]] as const) {
    const o: P2 = [0, 0], a: P2 = [n1[0] * d, n1[1] * d], c: P2 = [((n1[0] + n2[0]) * d) / m, ((n1[1] + n2[1]) * d) / m], b: P2 = [n2[0] * d, n2[1] * d], at = (q: P2, v: number): V3 => [q[0], v, q[1]];
    k.poly('paint', (cw ? [o, a, c, b] : [b, c, a, o]).map((q) => at(q, y0)), [0, -1, 0], g * 0.6); k.poly('paint', (cw ? [b, c, a, o] : [o, a, c, b]).map((q) => at(q, y1)), [0, 1, 0], g);
    k.poly('paint', [at(a, y0), at(c, y0), at(c, y1), at(a, y1)], [n1[0], 0, n1[1]], g); k.poly('paint', [at(c, y0), at(b, y0), at(b, y1), at(c, y1)], [n2[0], 0, n2[1]], g);
  }
  k.resetState();
}
/** iron cresting: a rail and spikes along a line */
export function cresting(k: Kit, s0: number, s1: number, y: number, d: number, lod: Lod) {
  if (lod === 2) return; k.resetState(); k.grime = 0.7; k.bar('iron', [s0, y + 0.12, d], [s1, y + 0.12, d], 0.04); k.bar('iron', [s0, y + 0.5, d], [s1, y + 0.5, d], 0.03);
  const n = Math.max(1, Math.round((s1 - s0) / 0.4)); for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; k.bar('iron', [s, y, d], [s, y + 0.78, d], 0.025); }
}
/** a hand-built part's shadow: the big closed shapes of its own simple version (LOD2), so shape and shadow cannot drift apart. `least` in square metres a triangle */
export const shadowOf = (build: NonNullable<BuildingSpec['build']>, least = 1.2): NonNullable<BuildingSpec['proxy']> => (k, oy, t) => {
  const own = new Kit(); build(own, oy, 2, t); const A = own.finish();
  for (const m of Object.keys(A) as MatKey[]) { if (m === 'glass' || m === 'globe') continue; const { position: P, index: I } = A[m]!; const v = (i: number): V3 => [P[I[i] * 3], P[I[i] * 3 + 1], P[I[i] * 3 + 2]];
    for (let i = 0; i < I.length; i += 3) { const a = v(i), b = v(i + 1), c = v(i + 2), u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l / 2 >= least) k.worldPoly('shadow', [a, b, c], [n[0] / l, n[1] / l, n[2] / l]); } }
};
/** a block's shadow: an outline's walls, a hand's breadth behind the skin, and its roof */
export function blockShadow(k: Kit, t: FacadeTools, oy: number, r: P2[], y0: number, y1: number, open: number[] = []) {
  r.forEach((a, i) => { if (open.includes(i)) return; const q = t.frameFor(a, r[(i + 1) % r.length], oy); k.f = q.fr; k.wall('shadow', 0, q.L, y0, y1, -0.15); });
  for (const e of earclip(r)) k.worldPoly('shadow', e.map((i): V3 => [r[i][0], oy + y1 - 0.05, r[i][1]]), [0, 1, 0]);
}
/** the same part past 260 m, or seen from behind its block (BuildingSpec.ownFar): its simple version's larger shapes in the one far material, each in its own
 *  material's mean color. Panes become dark ones: a part with lit storeys draws its own (tower1250.ts) */
export const withFar = (build: NonNullable<BuildingSpec['build']>, least = 0.5): NonNullable<BuildingSpec['build']> => (k, oy, lod, t, part) => {
  if (part !== 'distant') { build(k, oy, lod, t, part); return; }
  const own = new Kit(); own.tint = k.tint; build(own, oy, 2, t); const A = own.finish();
  for (const m of Object.keys(A) as MatKey[]) { if (m === 'globe' || m === 'streak' || m === 'ghostad') continue; /* (a poster's vertex colors are its place on the sheet) */ const { position: P, normal: N, color: C, index: I } = A[m]!, d = EXT_MATS[m], a = MEAN[m] ?? (d.color as V3 | undefined) ?? [0.3, 0.3, 0.3], pane = m === 'glass';
    for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map((j): V3 => { const q = I[i + j] * 3; return [P[q], P[q + 1], P[q + 2]]; }), [p, q, r] = v, u: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w: V3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2 < least) continue; const c = I[i] * 3;
      k.rgb = pane ? [0.05, 0.055, 0.06] : [0, 1, 2].map((j) => Math.min(0.7, a[j] * (d.tint?.[j] ?? 1) * C[c + j] * 0.82)) as V3; k.uvMap = () => [0, -5]; k.worldPoly('farwall', v, [N[c], N[c + 1], N[c + 2]]); } }
  k.rgb = null; k.uvMap = null;
};
/** rooms lit after dark in a hotel or a house of flats, storey by storey (BuildingSpec.lit): about a third, never the same on two floors running */
export const litRooms = (seed: number, more = 1): number[] => [0.21, ...Array.from({ length: 16 }, (_, i) => { const v = Math.sin((seed + i) * 12.9898) * 43758.5453; return +((0.22 + 0.24 * (v - Math.floor(v))) * more).toFixed(2); })];
