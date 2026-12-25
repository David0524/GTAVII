/**
 * New York Life Building, 51 Madison Avenue (Cass Gilbert, 1928): the whole block E 26th to E 27th. Masses and heights from the city's footprints as the game's map
 * has them; walls after the Park Service's photographs of November 1976 (docs/research 856): pale stone streaked under every ledge, round arches along the street
 * with dark glass in them, then pairs of pointed windows three storeys tall with carved panels between the floors, plain piers and window strips above, carved ledges
 * and pinnacles at each setback, a steep metal roof with a lantern. Only the Madison Avenue corner is photographed close by; the other sides are drawn alike.
 */
import { glassRGB, LOD, opening, wallWithHoles, type Hole } from './facade';
import { giantSash } from './crown';
import type { Kit, MatKey } from './kit';
import type { Mass } from './mass';
type P2 = [number, number]; type Lod = 0 | 1 | 2;
const LIME: MatKey = 'limestone_smooth', DARK: [number, number, number] = [0.05, 0.05, 0.05], BAY = 5.35;
const fract = (v: number) => v - Math.floor(v);
const R = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
export const NYL_MASSES: Mass[] = [
  { h: 22, kind: 'gothicFoot', ring: R(149.7, 275.4, -341.8, -282.35) },
  { h: 60, kind: 'gothic', ring: [[154.35, -287.6], [176.83, -287.6], [176.84, -293.45], [187.86, -293.44], [187.85, -287.63], [235.91, -287.6], [235.91, -293.4], [247.28, -293.39], [247.28, -287.67], [268.18, -287.66], [268.2, -334.5], [247.45, -334.52], [247.45, -328.7], [235.95, -328.71], [235.95, -334.64], [187.77, -334.68], [187.76, -328.66], [176.88, -328.67], [176.87, -334.49], [154.38, -334.5]] },
  { h: 115, kind: 'gothic', ring: R(176.85, 247.34, -321.8, -300.3) },
  { h: 148, kind: 'gothic', ring: R(195.43, 228.26, -328.75, -293.56) },
  { h: 187.5, kind: 'gothicCrown', ring: [[207.04, -299.23], [216.79, -299.36], [223.39, -306.18], [223.66, -315.99], [217.01, -323.17], [206.87, -323.28], [199.74, -316.19], [199.96, -306.36]] },
];
/** a pinnacle: a square shaft and its spire, at (s, d) on the wall's frame */
function pinnacle(k: Kit, s: number, d: number, y: number, h: number, w: number) {
  const a = w / 2; k.grime = 0.9; k.box(LIME, s - a, s + a, y, y + h * 0.5, d - a, d + a, ['top', 'bottom'], 1, 0.9); const t: [number, number, number] = [s, y + h, d], q = [[s - a, d + a], [s + a, d + a], [s + a, d - a], [s - a, d - a]];
  for (let i = 0; i < 4; i++) { const p = q[i], r = q[(i + 1) % 4], nx = (p[0] + r[0]) / 2 - s, nd = (p[1] + r[1]) / 2 - d, l = Math.hypot(nx, nd); k.poly(LIME, [[p[0], y + h * 0.5, p[1]], [r[0], y + h * 0.5, r[1]], t], [(nx / l) * 0.95, 0.3, (nd / l) * 0.95]); }
}
/** one tall recessed window through several floors, a pointed head on it: `ys` the floor lines inside it, where a carved panel sits */
function lancet(k: Kit, s: number, w: number, y0: number, y1: number, ys: number[], d: number, rnd: (q: number) => number, lod: Lod, carved: boolean, pointed: boolean) {
  const a = s - w / 2, b = s + w / 2, r = pointed ? w * 0.75 : 0, yh = y1 - r;
  k.col = DARK; k.grime = 1; k.wall('paint', a, b, y0, y1, d); k.col = null;
  let y = y0; [...ys, y1].forEach((t, i) => { const top = Math.min(t, y1), p1 = i < ys.length ? top - 0.5 : top - (pointed ? r * 0.55 : 0.1); if (p1 - y > 0.5) { const q = rnd(i), wh = p1 - y; k.rgb = glassRGB(q < 0.14, fract(q * 91.7), w / 2, fract(q * 13.1) < 0.35 ? wh * (0.55 + fract(q * 5.3) * 0.4) : 99, wh); k.uvMap = (x, v) => [x - s, v - y]; k.wall('glass', a + 0.05, b - 0.05, y, p1, d + 0.012); k.rgb = null; k.uvMap = null; }
    if (i < ys.length) { k.grime = 0.8; k.wall(LIME, a, b, top - 0.5, top + 0.45, d + 0.05, [0.7, 0.7, 0.95, 0.95]); if (carved && lod < 2) for (const e of [0.25, 0.75]) k.box(LIME, a + w * e - w * 0.16, a + w * e + w * 0.16, top - 0.32, top + 0.27, d + 0.05, d + 0.12, ['back'], 0.95, 0.5); } y = top + 0.45; });
  if (lod === 2) return;
  k.grime = 0.68; k.poly(LIME, [[a, y0, 0], [a, y0, d], [a, yh, d], [a, yh, 0]], [1, 0, 0]); k.poly(LIME, [[b, y0, d], [b, y0, 0], [b, yh, 0], [b, yh, d]], [-1, 0, 0]);
  k.grime = 0.9; k.poly(LIME, [[a, y0, 0], [b, y0, 0], [b, y0, d], [a, y0, d]], [0, 1, 0]);
  if (!pointed) { k.grime = 0.45; k.poly(LIME, [[a, y1, 0], [a, y1, d], [b, y1, d], [b, y1, 0]], [0, -1, 0]); return; }
  // the point: two slopes, the wall's corners over them
  const m = (a + b) / 2, A: P2[] = [[a, yh], [a + w * 0.12, yh + r * 0.55], [m, y1]], B: P2[] = [[m, y1], [b - w * 0.12, yh + r * 0.55], [b, yh]];
  k.grime = 0.93; k.poly(LIME, [[a, yh, 0], [A[1][0], A[1][1], 0], [a, y1, 0]], [0, 0, 1]); k.poly(LIME, [[A[1][0], A[1][1], 0], [m, y1, 0], [a, y1, 0]], [0, 0, 1]); k.poly(LIME, [[b, yh, 0], [b, y1, 0], [B[1][0], B[1][1], 0]], [0, 0, 1]); k.poly(LIME, [[B[1][0], B[1][1], 0], [b, y1, 0], [m, y1, 0]], [0, 0, 1]);
  k.grime = 0.5; for (const P of [A, B]) for (let i = 0; i < 2; i++) { const [p, q] = [P[i], P[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); k.poly(LIME, [[p[0], p[1], 0], [p[0], p[1], d], [q[0], q[1], d], [q[0], q[1], 0]], [dy / l, -dx / l, 0]); }
}
export function gothicWall(k: Kit, L: number, from: number, top: number, kind: 'gothicFoot' | 'gothic', n: number, west: boolean) {
  const lod = LOD, h = (q: number) => fract(Math.sin(n * 11.3 + q * 5.731 + 2.17) * 43758.5), y0 = from < 1 ? -3 : from - 0.3; k.resetState();
  const soot = (a: number, b: number, y: number, len: number, str: number) => { if (b - a < 0.2 || lod === 2) return; k.rgb = [str, b - a, fract(a * 0.37 + y * 0.11)]; k.uvMap = (s, v) => [(s - a) / (b - a), (y - v) / len]; k.wall('streak', a, b, y - len, y, 0.006); k.rgb = null; k.uvMap = null; };
  const nb = L < 5 ? 0 : Math.max(1, Math.round((L - 1.6) / BAY)), m = nb ? 0.8 : 0, bw = nb ? (L - 2 * m) / nb : L, C = (c: number) => m + (c + 0.5) * bw;
  // the ledge on top, carved drops under it at every pier, pinnacles over them
  const ledge = (y: number, spikes: boolean) => { k.grime = 0.92; k.box(LIME, -0.05, L + 0.05, y - 0.55, y - 0.05, 0, 0.42, ['back'], 1, 0.45); k.wall(LIME, 0, L, y - 0.05, y + 0.7, 0.1); k.grime = 0.8; k.poly(LIME, [[0, y + 0.7, 0.1], [L, y + 0.7, 0.1], [L, y + 0.7, -0.3], [0, y + 0.7, -0.3]], [0, 1, 0]);
    if (lod < 2) for (let c = 0; c <= nb; c++) { const s = Math.min(L - 0.45, Math.max(0.45, m + c * bw)); k.grime = 0.7; k.box(LIME, s - 0.3, s + 0.3, y - 1.7, y - 0.55, 0, 0.24, ['back', 'top'], 0.85, 0.5); if (spikes && (c % 2 === 0 || c === nb)) pinnacle(k, s, 0.05, y + 0.5, 3.2, 0.5); }
    soot(0, L, y - 0.55, 5.5, 0.75); };
  if (kind === 'gothicFoot' && from < 1) {
    const G = 10.3, mid = west ? nb >> 1 : -1, wa = 3.05, holes: Hole[] = Array.from({ length: nb }, (_, c) => { const w = c === mid ? 4.1 : wa, s = C(c); return { s0: s - w / 2, s1: s + w / 2, y0: c === mid ? 0.05 : 0.9, y1: (c === mid ? 9.5 : 8.9) - w / 2, arch: true }; });
    k.grime = 0.95; k.wall(LIME, 0, L, y0, 0); wallWithHoles(k, LIME, 0, L, 0, G, lod === 2 ? [] : holes);
    holes.forEach((o, c) => { k.grime = 0.85; opening(k, o, lod === 2 ? 0.02 : 0.75, LIME, { lit: true, seed: h(c), blind: 0, ac: false, streak: 0 }, 0); giantSash(k, o.s0, o.s1, o.y0, o.y1, lod === 2 ? 0.03 : -0.7, lod);
      if (lod < 2) { const N = 10, s = (o.s0 + o.s1) / 2, r = (o.s1 - o.s0) / 2, arc = (q: number, d: number): [number, number, number][] => [[s - q, o.y0, d], ...Array.from({ length: N + 1 }, (_, v) => [s - q * Math.cos((v / N) * Math.PI), o.y1 + q * Math.sin((v / N) * Math.PI), d] as [number, number, number]), [s + q, o.y0, d]]; k.grime = 0.9; k.strip(LIME, arc(r, 0.07), arc(r + 0.34, 0.07)); k.grime = 0.6; k.strip(LIME, arc(r + 0.34, 0.07), arc(r + 0.34, 0)); } });
    k.grime = 0.85; let p = 0; for (const o of [...holes.filter((_, c) => c === mid), null]) { const e = o ? o.s0 - 0.35 : L; if (e - p > 0.2) k.box(LIME, p, e, -0.6, 0.75, 0, 0.16, ['back', 'bottom'], 1, 0.6); p = o ? o.s1 + 0.35 : L; }
    k.grime = 0.9; k.box(LIME, -0.05, L + 0.05, G, G + 0.45, 0, 0.4, ['back'], 1, 0.5); for (let c = 0; c <= nb; c++) { const a = c ? holes[c - 1].s1 + 0.4 : 0, b = c < nb ? holes[c].s0 - 0.4 : L; soot(a, b, G, 4.5, 0.95); }
    // three storeys of pointed pairs
    const lo = 11.1, hi = 20.3, ww = 1.25, gap = 0.34, ed: number[] = []; for (let c = 0; c < nb; c++) ed.push(C(c) - gap / 2 - ww, C(c) - gap / 2, C(c) + gap / 2, C(c) + gap / 2 + ww);
    k.grime = 0.97; k.wall(LIME, 0, L, G, lo); k.wall(LIME, 0, L, hi, top); for (let i = 0; i <= ed.length; i += 2) k.wall(LIME, i ? ed[i - 1] : 0, i < ed.length ? ed[i] : L, lo, hi);
    for (let i = 0; i < ed.length; i += 2) lancet(k, (ed[i] + ed[i + 1]) / 2, ww, lo, hi, [14.2, 17.3], lod === 2 ? 0.01 : -0.42, (q) => h(200 + i * 7 + q), lod, true, true);
    if (mid >= 0 && lod < 2) { const s = C(mid); k.grime = 0.85; k.box(LIME, s - 2.9, s + 2.9, 10.6, 11.0, 0, 1.3, ['back'], 1, 0.4); k.box(LIME, s - 2.9, s + 2.9, 11.0, 12.0, 1.12, 1.3, [], 0.95, 0.7); for (const e of [-1, 1]) k.box(LIME, s + e * 2.8 - 0.1, s + e * 2.8 + 0.1, 11.0, 12.0, 0, 1.2, [], 0.95, 0.7); for (const e of [-2.2, 2.2]) k.box(LIME, s + e - 0.3, s + e + 0.3, 9.7, 10.6, 0, 0.8, ['back', 'top'], 0.8, 0.5); }
    ledge(top, true); return;
  }
  // the shaft: solid piers, a pair of window strips a bay, carved panels only on the last floor under the ledge
  const st = 3.72, lo = Math.max(from, y0) + 1.1, hi = top - 2.2, ww = 1.2, gap = 0.4; k.grime = 0.97;
  if (!nb || hi - lo < 3) { k.wall(LIME, 0, L, y0, top); ledge(top, L > 3); return; }
  const ed: number[] = []; for (let c = 0; c < nb; c++) ed.push(C(c) - gap / 2 - ww, C(c) - gap / 2, C(c) + gap / 2, C(c) + gap / 2 + ww);
  k.wall(LIME, 0, L, y0, lo); k.wall(LIME, 0, L, hi, top); for (let i = 0; i <= ed.length; i += 2) k.wall(LIME, i ? ed[i - 1] : 0, i < ed.length ? ed[i] : L, lo, hi);
  const ys: number[] = []; for (let y = Math.ceil((lo + 2.4) / st) * st; y < hi - 2; y += st) ys.push(y);
  const far = lod < 2 && from > 100 ? 2 : lod; // (a hundred meters up the strips lie flush)
  for (let i = 0; i < ed.length; i += 2) lancet(k, (ed[i] + ed[i + 1]) / 2, ww, lo, hi, ys, far === 2 ? 0.01 : -0.32, (q) => h(200 + i * 7 + q), far, false, top < 70);
  if (lod < 2) for (let c = 0; c <= nb; c++) { const s = Math.min(L - 0.4, Math.max(0.4, m + c * bw)); k.grime = 0.95; k.box(LIME, s - 0.4, s + 0.4, lo, hi + 0.8, 0, 0.3, ['back', 'bottom'], 1, 0.9); }
  ledge(top, true);
}
/** the crown over the main shaft: an open-looking octagon with tall pointed windows, the steep roof, the lantern; and the four corner turrets (`oy`: the street) */
export function gothicCrown(k: Kit, ring: P2[], y0: number, top: number, lod: Lod) {
  const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length, r = 12.4, y1 = y0 + 9, y2 = top - 7.5, F = k.f;
  k.resetState(); k.f = { ox: cx, oy: F.oy, oz: cz, tx: 1, tz: 0, nx: 0, nz: 1 }; const at = (q: number, i: number): P2 => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * q, Math.sin(a) * q]; };
  k.grime = 0.95; k.cyl(LIME, 0, 0, y0 - 0.5, y1, r, r, 8, [false, true]); if (lod < 2) for (let i = 0; i < 8; i++) { const p = at(r, i); pinnacle(k, p[0], p[1], y1 - 0.5, 5.5, 0.9); }
  for (let i = 0; i < 8; i++) { const p = at(r + 0.03, i), q = at(r + 0.03, i + 1), w = Math.hypot(q[0] - p[0], q[1] - p[1]), G = k.f; k.f = { ox: cx + q[0], oy: F.oy, oz: cz + q[1], tx: (p[0] - q[0]) / w, tz: (p[1] - q[1]) / w, nx: (p[0] + q[0]) / 2 / r / 0.924, nz: (p[1] + q[1]) / 2 / r / 0.924 };
    for (const c of [0.28, 0.5, 0.72]) { k.col = DARK; k.grime = 1; k.wall('paint', w * c - 0.6, w * c + 0.6, y0 + 1.4, y1 - 1.6, 0.03); k.col = null; } k.f = G; }
  k.col = [0.3, 0.32, 0.27]; k.grime = 0.95; k.cyl('paint', 0, 0, y1, y2, r - 1.0, 1.9, 8, [false, false]); if (lod < 2) for (const [q, y] of [[0.25, 0.2], [0.55, 0.45]]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = (r - 1) + (1.9 - (r - 1)) * y, Y = y1 + (y2 - y1) * y; void q; k.box('paint', Math.cos(a) * rr * 0.93 - 0.45, Math.cos(a) * rr * 0.93 + 0.45, Y, Y + 1.7, Math.sin(a) * rr * 0.93 - 0.45, Math.sin(a) * rr * 0.93 + 0.45, ['bottom'], 1, 0.6); }
  k.col = [0.36, 0.34, 0.26]; k.cyl('paint', 0, 0, y2, y2 + 3.4, 1.7, 1.5, 8, [false, true]); k.cyl('paint', 0, 0, y2 + 3.4, top, 1.7, 0.06, 8, [false, false]); k.col = null;
  for (const [x, z] of [[199.26, -297.8], [224.47, -297.9], [199.42, -324.7], [224.55, -324.7]]) { k.f = { ox: x, oy: F.oy, oz: z, tx: 1, tz: 0, nx: 0, nz: 1 }; k.grime = 0.95; k.cyl(LIME, 0, 0, y0 - 0.5, y0 + 5, 1.7, 1.7, 8, [false, true]); k.cyl(LIME, 0, 0, y0 + 5, y0 + 9.5, 1.5, 0.08, 8, [false, false]); }
  k.f = F; k.resetState();
}
