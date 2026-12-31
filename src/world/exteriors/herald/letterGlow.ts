/**
 * The light of tube letters on the wall behind them: brightest close to each stroke, gone a letter's height away, in the tubes' own color. Reckoned from the letters' outlines
 * (every bit of tube lights the wall by the inverse square of its distance, standing `off` in front of it) and laid on as additive vertex colors: the neon set, all taken from
 * the one flat spot inside a tube, so it goes on and off with the street's lights. No light source, one thin sheet.
 */
import type { GLYPHS } from '../glyphs';
import type { Kit } from '../kit';

type V3 = [number, number, number];
const SPOT: [number, number] = [436 / 1024, 1 - 638 / 1024]; // alpha 0.89 over 7 × 7 pixels of signs/neon.png
export interface GlowText { text: string; s: number; y: number; h: number; track: number; G: typeof GLYPHS }
/** lights the sheet between s0..s1, y0..y1 at depth `d`; `reach`: this far from the nearest stroke there is nothing left */
export function letterGlow(k: Kit, w: GlowText, box: [number, number, number, number], d: number, off: number, color: V3, cell: number, reach: number) {
  const q = w.h / 1000, adv = (ch: string) => (ch === ' ' ? 330 : w.G[ch]?.[0] ?? 0) * q + w.track * w.h, T: [number, number, number][] = [];
  let x = w.s - ([...w.text].reduce((n, ch) => n + adv(ch), 0) - w.track * w.h) / 2;
  for (const ch of w.text) { const g = w.G[ch]; if (g) { let o = 0; for (const n of g[3]) { for (let i = 0; i < n; i++) { const a = (o + i) * 2, b = (o + ((i + 1) % n)) * 2, ax = g[1][a], ay = g[1][a + 1], bx = g[1][b], by = g[1][b + 1], l = Math.hypot(bx - ax, by - ay) * q, m = Math.max(1, Math.ceil(l / 0.25)); for (let e = 0; e < m; e++) { const f = (e + 0.5) / m; T.push([x + (ax + (bx - ax) * f) * q, w.y + (ay + (by - ay) * f) * q, l / m]); } } o += n; } } x += adv(ch); }
  const [s0, s1, y0, y1] = box, nx = Math.ceil((s1 - s0) / cell), ny = Math.ceil((y1 - y0) / cell), V: number[][] = [], edge = (v: number) => Math.min(1, Math.max(0, v));
  for (let j = 0; j <= ny; j++) { V.push([]); for (let i = 0; i <= nx; i++) { const s = s0 + ((s1 - s0) * i) / nx, y = y0 + ((y1 - y0) * j) / ny; let v = 0, n2 = 1e9; for (const [tx, ty, l] of T) { const r2 = (s - tx) ** 2 + (y - ty) ** 2; if (r2 < n2) n2 = r2; v += l / (r2 + off * off) ** 1.5; } const f = edge(1 - Math.sqrt(n2) / reach); V[j].push(Math.min(1, v * off * off * 0.5) * f * f * (3 - 2 * f) * edge(Math.min(i, nx - i) / 2) * edge(Math.min(j, ny - j) / 2)); } }
  const um = k.uvMap; k.uvMap = null; const b = k.buf('neon'), v0 = b.vc;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = V[j][i]; b.p.push(...k.w(s0 + ((s1 - s0) * i) / nx, y0 + ((y1 - y0) * j) / ny, d)); b.n.push(...k.wd(0, 0, 1)); b.uv.push(...SPOT); b.c.push(color[0] * v, color[1] * v, color[2] * v); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = v0 + j * (nx + 1) + i; if (Math.max(V[j][i], V[j][i + 1], V[j + 1][i], V[j + 1][i + 1]) < 0.002) continue; // (each cell cut along its evener diagonal: all cut one way, the light ran out into a corner at every letter's upper right)
    if (Math.abs(V[j][i] - V[j + 1][i + 1]) <= Math.abs(V[j][i + 1] - V[j + 1][i])) b.idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); else b.idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  k.uvMap = um;
}

/** Channel letters: metal sides from `d0` to `d1` and a metal lip of width `lip` round each face, along the letters' own outlines (outer ones and holes alike) */
export function letterRim(k: Kit, w: GlowText, d0: number, d1: number, lip: number, side: V3, edge: V3) {
  const q = w.h / 1000, adv = (ch: string) => (ch === ' ' ? 330 : w.G[ch]?.[0] ?? 0) * q + w.track * w.h; let x = w.s - ([...w.text].reduce((n, ch) => n + adv(ch), 0) - w.track * w.h) / 2;
  for (const ch of w.text) { const g = w.G[ch]; if (g) { let o = 0, turn = 0; for (const n of g[3]) { const P: [number, number][] = []; for (let i = 0; i < n; i++) P.push([x + g[1][(o + i) * 2] * q, w.y + g[1][(o + i) * 2 + 1] * q]); o += n;
    if (!turn) { let a = 0; P.forEach((p, i) => { const r = P[(i + 1) % n]; a += p[0] * r[1] - r[0] * p[1]; }); turn = a > 0 ? 1 : -1; } // the first outline is the letter's own: the ink lies to its left when it runs counterclockwise, and the holes run the other way
    const N = P.map((p, i): [number, number] => { const r = P[(i + n - 1) % n], s = P[(i + 1) % n], u = (a: number, b: number): [number, number] => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, e = u(p[0] - r[0], p[1] - r[1]), f = u(s[0] - p[0], s[1] - p[1]), m = u(-(e[1] + f[1]) * turn, (e[0] + f[0]) * turn), c = Math.max(0.45, m[0] * -f[1] * turn + m[1] * f[0] * turn); return [m[0] / c, m[1] / c]; });
    P.forEach((p, i) => { const j = (i + 1) % n, r = P[j], A: V3 = [p[0], p[1], d1], B: V3 = [r[0], r[1], d1], A1: V3 = [p[0] + N[i][0] * lip, p[1] + N[i][1] * lip, d1], B1: V3 = [r[0] + N[j][0] * lip, r[1] + N[j][1] * lip, d1], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, out: V3 = [((r[1] - p[1]) / l) * turn, (-(r[0] - p[0]) / l) * turn, 0], o3 = (z: V3): V3 => [z[0] + out[0] * 0.004, z[1] + out[1] * 0.004, z[2]], back = (z: V3): V3 => [z[0], z[1], d0];
      k.col = edge; k.poly('roofkit', turn > 0 ? [A, B, B1, A1] : [B, A, A1, B1], [0, 0, 1]); k.col = side; const a = o3(A), b = o3(B); k.poly('roofkit', turn > 0 ? [back(a), back(b), b, a] : [back(b), back(a), a, b], out); }); } } x += adv(ch); }
  k.col = null;
}
