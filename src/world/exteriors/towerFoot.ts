/**
 * What stands on the street under an office tower, where it is not a row of shops: a bank's hall behind columns, an arcade, polished granite with bronze doors,
 * the glass lobby of the 1960s set back behind its columns. `face.foot` picks one for a front, in place of the shop storey; the storey may be 5 to 12 m high.
 * Doors stand where `face.doors` says (else in the middle). Nothing can be entered through them: a front with a real room behind it keeps the shop storey.
 */
import { glassRGB, LOD, opening, wallWithHoles, type Hole } from './facade';
import { giantSash } from './crown';
import type { Kit, MatKey } from './kit';
type V3 = [number, number, number];
export type FootKind = 'columns' | 'arcade' | 'granite' | 'glass';
export interface FootSpec { kind: FootKind; /** its stone; granite and glass have their own colors */ mat?: MatKey; /** between the columns, piers or arches, m */ bay?: number; /** polished granite: red, black or gray */ stone?: V3 }
export const GRANITE = { black: [0.034, 0.035, 0.038] as V3, red: [0.17, 0.085, 0.07] as V3, gray: [0.24, 0.24, 0.235] as V3 };
const BRONZE: V3 = [0.115, 0.082, 0.05], STEEL: V3 = [0.42, 0.43, 0.43], TRAVERTINE: V3 = [0.5, 0.45, 0.37], fract = (v: number) => v - Math.floor(v);
export function towerFoot(k: Kit, L: number, h: number, F: FootSpec, doors: { s: number; w: number }[], seed: number) {
  const lod = LOD, kind = F.kind, M: MatKey = F.mat ?? 'limestone_smooth', R = (q: number) => fract(Math.sin(seed * 7.7 + q * 5.31) * 43758.5); k.resetState();
  const end = Math.min(kind === 'glass' ? 0.5 : 1.1, L * 0.12), pitch = F.bay ?? { columns: 4.6, arcade: 4.8, granite: 4.2, glass: 6 }[kind], n = Math.max(1, Math.round((L - 2 * end) / pitch)), bw = (L - 2 * end) / n, C = (i: number) => end + (i + 0.5) * bw;
  const entry = new Set((doors.length ? doors : [{ s: L / 2, w: 2 }]).map((d) => Math.min(n - 1, Math.max(0, Math.floor((d.s - end) / bw)))));
  /** a wall of glass at depth d in a metal grid, dark behind it */
  const pane = (a: number, b: number, y0: number, y1: number, d: number, q: number, metal: V3, cols: number, rows: number[]) => {
    k.rgb = glassRGB(true, R(q), (b - a) / 2, 99); k.uvMap = (s, y) => [s - (a + b) / 2, y - y0]; k.wall('glass', a, b, y0, y1, d); k.rgb = null; k.uvMap = null; if (lod === 2) return;
    k.col = metal; k.grime = 0.95; for (let i = 0; i <= cols; i++) { const s = a + ((b - a) * i) / cols; k.box('paint', Math.max(a, s - 0.04), Math.min(b, s + 0.04), y0, y1, d, d + 0.07, ['back', 'top', 'bottom']); } for (const y of rows) k.box('paint', a, b, y - 0.05, y + 0.05, d, d + 0.05, ['back', 'left', 'right']); k.col = null; };
  /** a pair of doors with their frame, in front of a pane or a wall at depth d */
  const door = (s: number, w: number, H: number, d: number, metal: V3, solid: boolean) => {
    k.grime = 1; k.col = metal; if (lod === 2) { k.wall('paint', s - w / 2, s + w / 2, 0, H, d + 0.06); k.col = null; return; }
    k.box('paint', s - w / 2 - 0.12, s - w / 2, 0, H + 0.14, d, d + 0.16); k.box('paint', s + w / 2, s + w / 2 + 0.12, 0, H + 0.14, d, d + 0.16); k.box('paint', s - w / 2, s + w / 2, H, H + 0.14, d, d + 0.16);
    for (const e of [-1, 1]) { const a = e < 0 ? s - w / 2 : s + 0.012, b = e < 0 ? s - 0.012 : s + w / 2, t = d + 0.09; k.col = metal;
      if (solid) { k.wall('paint', a, b, 0, H, t); k.grime = 0.72; for (let i = 0; i < 4; i++) k.box('paint', a + 0.12, b - 0.12, H * (0.06 + i * 0.235), H * (0.06 + i * 0.235 + 0.19), t, t + 0.025, ['back'], 1.15, 0.7); k.grime = 1; }
      else for (const [p, q, y0, y1] of [[a, a + 0.09, 0, H], [b - 0.09, b, 0, H], [a + 0.09, b - 0.09, 0, 0.22], [a + 0.09, b - 0.09, H - 0.12, H], [a + 0.09, b - 0.09, 0.98, 1.06]]) k.box('paint', p, q, y0, y1, t, t + 0.035, ['back'], 1, 0.8);
      k.col = [0.4, 0.32, 0.18]; k.box('paint', e < 0 ? b - 0.17 : a + 0.12, e < 0 ? b - 0.12 : a + 0.17, 0.85, 1.35, t + 0.03, t + 0.09, ['back']); }
    k.col = null; };
  /** a room between two ends, `D` deep, open to the street: floor, ceiling, end walls */
  const hollow = (a: number, b: number, H: number, D: number, m: MatKey, floor: V3 | null, ceil: number, c: V3 | null) => { k.col = floor; k.grime = 0.8; k.poly(floor ? 'paint' : m, [[a, 0.02, 0], [b, 0.02, 0], [b, 0.02, -D], [a, 0.02, -D]], [0, 1, 0]); k.col = c; k.grime = ceil; k.poly(m, [[a, H, -D], [b, H, -D], [b, H, 0], [a, H, 0]], [0, -1, 0]); k.grime = 0.62; k.poly(m, [[a, -0.5, 0], [a, -0.5, -D], [a, H, -D], [a, H, 0]], [1, 0, 0]); k.poly(m, [[b, -0.5, -D], [b, -0.5, 0], [b, H, 0], [b, H, -D]], [-1, 0, 0]); k.grime = 0.7; k.wall(m, a, b, -0.5, 0.02, 0); k.col = null; };
  if (kind === 'columns') { // engaged round columns two thirds out of a deep hall front, tall bronze windows between them, a plain frieze over a molding
    const T = h - 1.5, D = 0.95, r = Math.min(0.62, bw * 0.13); k.grime = 0.95; k.wall(M, 0, end, -0.5, T); k.wall(M, L - end, L, -0.5, T); hollow(end, L - end, T, D, M, null, 0.45, null);
    for (let i = 0; i < n; i++) { const c = C(i), w = bw - 2 * r - 0.75, a = c - w / 2, b = c + w / 2, e = entry.has(i), y0 = e ? 0.02 : 1.1, top = T - 0.75; k.grime = 0.66; k.wall(M, c - bw / 2, a, 0, T, -D); k.wall(M, b, c + bw / 2, 0, T, -D); k.wall(M, a, b, top, T, -D, [0.7, 0.7, 0.45, 0.45]); if (!e) { k.wall(M, a, b, 0, y0, -D); k.box(M, a - 0.1, b + 0.1, y0 - 0.16, y0, -D, -D + 0.12, ['back'], 0.9, 0.5); }
      pane(a, b, y0, top, -D, i, BRONZE, 4, e ? [2.95, top - 1.2] : [y0 + 0.9, (y0 + top) / 2 + 0.6, top - 0.05]); if (e) { if (lod < 2) { k.grime = 0.9; k.box(M, a - 0.05, b + 0.05, 3.05, 3.5, -D, -D + 0.42, ['back'], 1, 0.5); } door(c, Math.min(1.9, w - 0.5), 2.6, -D + 0.02, BRONZE, true); } }
    for (let i = 0; i <= n; i++) { const s = end + i * bw, half = i === 0 || i === n; if (half) { k.grime = 0.95; const a = i ? L - end - 0.12 : end - 2 * r + 0.12, z = a + 2 * r; k.box(M, Math.max(0, a), Math.min(L, z), -0.5, T, 0, 0.18, ['back', 'top'], 1, 0.75); continue; }
      const d = -0.18, seg = lod === 2 ? 6 : lod ? 12 : 18; k.grime = 0.9; k.box(M, s - r - 0.14, s + r + 0.14, -0.5, 0.55, d - r - 0.1, d + r + 0.14, ['bottom'], 1, 0.7); k.grime = 0.95;
      k.lathe(M, [s, 0.55, d], [0, 1, 0], lod === 2 ? [[r, 0], [r * 0.86, T - 1.05]] : [[r * 1.16, 0], [r * 1.18, 0.12], [r * 1.02, 0.22], [r, 0.34], [r * 0.985, T * 0.35], [r * 0.86, T - 1.4], [r * 0.98, T - 1.32], [r * 1.12, T - 1.1]], seg, [false, false]); k.grime = 0.85; k.box(M, s - r - 0.12, s + r + 0.12, T - 0.55, T, d - r - 0.1, d + r + 0.12, ['top'], 0.9, 0.6);
      if (!lod) for (let v = 0; v < 18; v++) { const g = (v / 18) * Math.PI * 2, q = r * 0.955; if (Math.sin(g) < -0.6) continue; k.grime = 0.5; k.bar(M, [s + Math.cos(g) * q, 1.05, d + Math.sin(g) * q], [s + Math.cos(g) * q * 0.87, T - 1.0, d + Math.sin(g) * q * 0.87], 0.035); } } // (flutes' shadows)
    k.grime = 0.97; k.wall(M, 0, L, T, h); k.box(M, 0, L, T, T + 0.4, 0, 0.12, ['back'], 1, 0.5); k.grime = 0.92; k.box(M, -0.02, L + 0.02, h - 0.38, h, 0, 0.42, ['back'], 1, 0.4); if (lod < 2) for (let s = 0.15; s < L - 0.25; s += lod ? 0.7 : 0.35) { k.grime = 0.8; k.box(M, s, s + (lod ? 0.35 : 0.18), h - 0.56, h - 0.38, 0, 0.26, ['back', 'top'], 1, 0.6); }
    return;
  }
  if (kind === 'arcade') { // round arches from the pavement to the belt, dark glass deep in them
    const H = h - 0.7, w = Math.min(bw - 1.25, (H - 1.4) * 1.1), holes: Hole[] = Array.from({ length: n }, (_, i) => ({ s0: C(i) - w / 2, s1: C(i) + w / 2, y0: entry.has(i) ? 0.03 : 0.75, y1: H - 0.35 - w / 2, arch: true }));
    k.grime = 0.95; k.wall(M, 0, L, -0.5, 0); wallWithHoles(k, M, 0, L, 0, h, lod === 2 ? [] : holes);
    holes.forEach((o, i) => { k.grime = 0.85; opening(k, o, lod === 2 ? 0.02 : 0.8, M, { lit: true, seed: R(i), blind: 0, ac: false, streak: 0 }, 0); giantSash(k, o.s0, o.s1, o.y0, o.y1, lod === 2 ? 0.03 : -0.75, lod); if (entry.has(i)) door(C(i), Math.min(1.9, w - 0.4), 2.45, lod === 2 ? 0.03 : -0.72, BRONZE, false);
      if (lod < 2) { const N = lod ? 10 : 16, s = C(i), r = w / 2, arc = (q: number, d: number): V3[] => Array.from({ length: N + 1 }, (_, v) => [s - q * Math.cos((v / N) * Math.PI), o.y1 + q * Math.sin((v / N) * Math.PI), d]); k.grime = 0.92; k.strip(M, arc(r, 0.08), arc(r + 0.36, 0.08)); k.grime = 0.6; k.strip(M, arc(r + 0.36, 0.08), arc(r + 0.36, 0)); k.grime = 0.85; k.box(M, s - 0.2, s + 0.2, H - 0.4, H + 0.12, 0, 0.2, ['back'], 1, 0.6); } });
    if (lod < 2) for (let i = 0; i <= n; i++) { const a = i ? holes[i - 1].s1 : 0, b = i < n ? holes[i].s0 : L, y = holes[0].y1; if (b - a < 0.1) continue; k.grime = 0.9; k.box(M, a, b, y - 0.24, y, 0, 0.12, ['back'], 1, 0.5); k.box(M, a, b, -0.5, 0.6, 0, 0.12, ['back', 'bottom'], 1, 0.6); }
    k.grime = 0.92; k.box(M, -0.02, L + 0.02, h - 0.4, h, 0, 0.32, ['back'], 1, 0.4); return;
  }
  if (kind === 'granite') { // polished slabs with fine joints, bronze show windows flush in them, one deep bronze doorway
    const G = F.stone ?? GRANITE.black, top = h - 1.0, holes: Hole[] = Array.from({ length: n }, (_, i) => { const e = entry.has(i), w = e ? Math.min(3, bw - 0.9) : bw - 1.3; return { s0: C(i) - w / 2, s1: C(i) + w / 2, y0: e ? 0.02 : 0.85, y1: e ? Math.min(3.6, top) : top, arch: false }; });
    k.col = G; k.grime = 1; k.wall('paint', 0, L, -0.5, 0); let p = 0; const seat = (a: number, b: number, y0: number, y1: number) => { k.col = G; k.grime = 1; k.wall('paint', a, b, y0, y1); };
    holes.forEach((o, i) => { const e = entry.has(i), D = lod === 2 ? 0 : e ? 1.5 : 0.22; seat(p, o.s0, 0, h); p = o.s1; seat(o.s0, o.s1, 0, o.y0); seat(o.s0, o.s1, o.y1, h);
      if (D) { k.col = G; k.grime = 0.7; k.poly('paint', [[o.s0, o.y0, 0], [o.s0, o.y0, -D], [o.s0, o.y1, -D], [o.s0, o.y1, 0]], [1, 0, 0]); k.poly('paint', [[o.s1, o.y0, -D], [o.s1, o.y0, 0], [o.s1, o.y1, 0], [o.s1, o.y1, -D]], [-1, 0, 0]); k.poly('paint', [[o.s0, o.y1, -D], [o.s1, o.y1, -D], [o.s1, o.y1, 0], [o.s0, o.y1, 0]], [0, -1, 0]); k.poly('paint', [[o.s0, o.y0, 0], [o.s1, o.y0, 0], [o.s1, o.y0, -D], [o.s0, o.y0, -D]], [0, 1, 0]); k.col = null; }
      pane(o.s0, o.s1, o.y0, o.y1, -D, i, BRONZE, e ? 2 : 3, e ? [2.55] : [o.y1 - 0.9]); if (e) door(C(i), Math.min(1.9, o.s1 - o.s0 - 0.5), 2.45, D ? -D + 0.02 : 0.02, BRONZE, true);
      if (lod < 2) { k.col = BRONZE; k.grime = 1; const t = 0.09; for (const [a, b, y0, y1] of [[o.s0 - t, o.s0, o.y0, o.y1 + t], [o.s1, o.s1 + t, o.y0, o.y1 + t], [o.s0, o.s1, o.y1, o.y1 + t]]) k.box('paint', a, b, y0, y1, 0, 0.05); k.col = null; } });
    seat(p, L, 0, h); if (lod < 2) { k.col = [G[0] * 0.45, G[1] * 0.45, G[2] * 0.45]; const yb = holes[0].y0 > 0.5 ? holes[0].y0 : 0.85; for (const y of [yb, (yb + top) / 2, top + 0.12]) { let a = 0; for (const o of [...holes, null]) { const b = o && y < o.y1 + 0.1 ? o.s0 - 0.1 : o ? null : L; if (b === null) continue; k.wall('paint', a, b, y - 0.008, y + 0.008, 0.004); a = o ? o.s1 + 0.1 : L; } } }
    k.col = BRONZE; k.grime = 1; k.box('paint', -0.01, L + 0.01, h - 0.16, h, 0, 0.09, ['back'], 1, 0.6); k.col = null; return;
  }
  // 'glass': the lobby stands 3 m back behind square columns, a lit ceiling, travertine on the end walls and the elevator core
  const T = h - 0.75, D = 3; k.col = STEEL; k.grime = 0.9; k.wall('paint', 0, L, T, h); k.box('paint', -0.01, L + 0.01, T, T + 0.1, 0, 0.05, ['back'], 1, 0.5); k.box('paint', -0.01, L + 0.01, h - 0.1, h, 0, 0.05, ['back'], 1, 0.5); k.col = null;
  k.col = TRAVERTINE; k.grime = 1; k.wall('paint', 0, end, -0.5, T); k.wall('paint', L - end, L, -0.5, T); k.col = null; hollow(end, L - end, T, D, 'paint', [0.3, 0.29, 0.27], 0.9, TRAVERTINE);
  for (let i = 0; i < n; i++) { const a = C(i) - bw / 2, b = C(i) + bw / 2; pane(a, b, 0.02, T, -D, i, STEEL, Math.max(2, Math.round(bw / 1.5)), entry.has(i) ? [2.5] : [T - 0.05]); if (entry.has(i)) for (const e of n < 3 ? [0] : [-1.15, 1.15]) door(C(i) + e, 1.8, 2.4, -D + 0.03, STEEL, false); }
  for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.4, Math.max(0.4, end + i * bw)); k.col = STEEL; k.grime = 0.95; k.box('paint', s - 0.36, s + 0.36, -0.5, T, -0.72, 0, ['bottom', 'top'], 1, 0.8); if (lod < 2) { k.col = [0.15, 0.15, 0.15]; k.box('paint', s - 0.375, s + 0.375, 0, 0.14, -0.735, 0.012, ['bottom']); } }
  if (lod < 2) for (let i = 0; i < n; i++) for (const q of [0.25, 0.75]) { k.col = [1.35, 1.25, 1.0]; k.grime = 1; const s = C(i) + (q - 0.5) * bw; k.poly('paint', [[s - 0.45, T - 0.012, -2.1], [s + 0.45, T - 0.012, -2.1], [s + 0.45, T - 0.012, -1.2], [s - 0.45, T - 0.012, -1.2]], [0, -1, 0]); }
  k.col = null; k.grime = 1;
}
