/**
 * The Marbridge building (1909) over its shops, from the south-west corner in Library of Congress det 4a24486 (about 1912): twelve storeys. Two of
 * blocked stone with wide three-part windows; a leaf band; seven with paired sashes and a carved mullion, the wall channelled between them, the last
 * with cartouches on its piers; a carved frieze; two gathered under arches with shells in their heads; a scrolled frieze, brackets, a cresting.
 */
import type { BuildingSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { archRing, begin, paint, rnd, storey, type Group } from './mercys';

type P2 = [number, number]; type V3 = [number, number, number];
const ST: MatKey = 'limestone_smooth', RU: MatKey = 'limestone';
/** heights over the shops' cornice (5.2 m) */
const Y = { two: 0, band: 8.3, four: 9.1, frieze: 35.0, upper: 36.0, arch: 39.9, scroll: 45.1, brackets: 46.4, corona: 47.2, top: 48.6 }, F7 = (Y.frieze - Y.four) / 7;
const disc = (k: Kit, m: MatKey, s: number, y: number, d: number, rx: number, ry: number, n = 9) => k.poly(m, Array.from({ length: n }, (_, i): V3 => [s + rx * Math.cos((i * 2 * Math.PI) / n), y + ry * Math.sin((i * 2 * Math.PI) / n), d]), [0, 0, 1]);

export const marbridgeUpper = (ring: P2[]): BuildingSpec['build'] => (k, oy, lod, t, part) => {
  for (let i = 0; i + 1 < ring.length; i++) {
    begin(k, lod, t, 457 + i * 11); const { fr, L } = t.frameFor(ring[i], ring[i + 1], oy); k.f = fr; const corner = L < 6, n = corner ? 0 : Math.max(1, Math.round((L - 1.8) / 3.95)), st = (L - 1.8) / Math.max(1, n), cs = Array.from({ length: n }, (_, q) => 0.9 + (q + 0.5) * st);
    // (the cut corner has a single window on every storey: the city's photograph of the 1980s, block 836)
    const one = (y0: number, y1: number, arch = false): Group[] => [{ c: L / 2, w: 1.15, n: 1, y0, y1, arch }];
    if (part === 'distant') { const c: V3 = [0.42, 0.39, 0.33], far = farOnly(k, c); k.col = c; if (n) far.windows(0.6, L - 0.6, 0, Y.scroll, 11, n * 2, false); else k.wall('stone', 0, L, 0, Y.scroll, 0); k.wall('stone', 0, 0.6, 0, Y.scroll, 0); k.wall('stone', L - 0.6, L, 0, Y.scroll, 0); k.box('stone', 0, L, Y.scroll, Y.top, 0, 1, ['back'], 1, 0.5); k.col = null; continue; }
    const wide = (y0: number, y1: number): Group[] => corner ? one(y0, y1) : cs.map((c) => ({ c, w: 2.75, n: 3, y0, y1 })), pair = (y0: number, y1: number, arch = false): Group[] => (corner ? one(y0, y1, arch) : arch ? cs.flatMap((c) => [-0.74, 0.74].map((e): Group => ({ c: c + e, w: 1.18, n: 1, y0, y1, arch: true }))) : cs.map((c) => ({ c, w: 2.66, n: 2, y0, y1 })));
    // offices at half past nine: dark, but for the storey the cleaners are on, all round under its tubes, half of another, and someone late here and there
    const tubes = (on: boolean) => { let v = rnd(); if (on) for (let e = 0; e < 40 && !((v * 37.13) % 1 > 0.66 && (v * 37.13) % 1 < 0.84); e++) v = rnd(); return v; }, row = (q: number) => ({ lit: q === 5 ? 0.96 : q === 9 && i % 2 ? 0.7 : 0.045, blinds: 0.45, seed: tubes });
    // two storeys of blocked stone
    for (const q of [0, 1]) { paint(null, 0.95); storey(RU, L, Y.two + q * 4.15, Y.two + (q + 1) * 4.15, wide(q * 4.15 + 0.75, q * 4.15 + 3.35), 0.3, { ...row(q), mull: 'sash' }); }
    paint(null, 1); k.wall(ST, 0, L, Y.band, Y.four); k.box(ST, -0.1, L + 0.1, Y.band, Y.band + 0.42, 0, 0.16, ['back'], 0.95, 0.5); k.box(ST, -0.3, L + 0.3, Y.band + 0.42, Y.four, 0, 0.42, ['back'], 1, 0.4);
    // seven with paired sashes
    for (let q = 0; q < 7; q++) { const y0 = Y.four + q * F7, gs = pair(y0 + 0.8, y0 + 2.95); paint(null, 0.96); storey(q < 6 ? RU : ST, L, y0, y0 + F7, gs, 0.24, { ...row(2 + q), mull: ST, sill: y0 < 24 ? ST : null });
      if (lod < 2 && q === 6) for (let e = 0; e + 1 < cs.length; e++) { const c = (cs[e] + cs[e + 1]) / 2; paint(null, 1); disc(k, ST, c, y0 + 1.9, 0.09, 0.3, 0.62); paint(null, 0.65); disc(k, ST, c, y0 + 1.9, 0.1, 0.17, 0.4); } }
    // the carved frieze and its ledge
    paint(null, 0.9); k.wall(ST, 0, L, Y.frieze, Y.upper); if (lod < 2) { paint(null, 0.7); for (const c of cs) for (const e of [-0.9, 0, 0.9]) disc(k, ST, c + e, Y.frieze + 0.36, 0.02, 0.24, 0.16, 6); } paint(null, 1); k.box(ST, -0.35, L + 0.35, Y.upper - 0.34, Y.upper, 0, 0.45, ['back'], 1, 0.4); k.box(ST, -0.1, L + 0.1, Y.frieze, Y.frieze + 0.12, 0, 0.1, ['back'], 1, 0.6);
    // two storeys gathered under arches: the lower square, the upper with round heads, a shell between them in the arch
    paint(null, 0.97); storey(ST, L, Y.upper, Y.arch, pair(Y.upper + 0.55, Y.upper + 2.95), 0.3, { ...row(9), mull: ST }); storey(ST, L, Y.arch, Y.scroll, pair(Y.arch + 0.35, Y.arch + 2.75, true), 0.3, row(10));
    if (lod < 2) for (const c of cs) {
      paint(null, 0.72); k.wall(ST, c - 1.25, c + 1.25, Y.arch - 0.75, Y.arch + 0.12, 0.012); paint(null, 1); for (const e of [-0.66, 0.66]) disc(k, ST, c + e, Y.arch - 0.3, 0.04, 0.4, 0.26, 8); k.box(ST, c - 0.13, c + 0.13, Y.arch + 0.2, Y.arch + 2.2, 0, 0.07, ['back', 'top', 'bottom']);
      paint(null, 1); archRing({ c, w: 2.95, n: 1, y0: Y.arch, y1: Y.arch + 2.15 + 1.475, arch: true }, ST, 0.36, 0.1); paint(null, 0.78); disc(k, ST, c, Y.arch + 3.0, 0.03, 0.34, 0.5, 8);
    }
    if (lod < 2) for (let e = 0; e + 1 < cs.length; e++) { paint(null, 0.8); disc(k, ST, (cs[e] + cs[e + 1]) / 2, Y.arch + 3.6, 0.02, 0.24, 0.24, 10); }
    // scrolls, dentils, brackets, corona, cresting
    paint(null, 0.92); k.wall(ST, 0, L, Y.scroll, Y.brackets + 0.8); paint(null, 1); k.box(ST, -0.08, L + 0.08, Y.scroll, Y.scroll + 0.16, 0, 0.1, ['back'], 1, 0.6);
    if (lod < 2) { paint(null, 0.72); for (let s = 0.7; s < L - 0.5; s += 1.05) disc(k, ST, s, Y.scroll + 0.68, 0.014, 0.4, 0.26, 7); paint(null, 1); const m = Math.max(2, Math.round(L / 0.98)); for (let q = 0; q < m; q++) { const s = ((q + 0.5) * L) / m; k.box(ST, s - 0.16, s + 0.16, Y.brackets + 0.2, Y.brackets + 0.8, 0, 1.05, ['back', 'top'], 0.9, 0.45); } k.box(ST, -0.15, L + 0.15, Y.brackets, Y.brackets + 0.2, 0, 0.26, ['back'], 0.9, 0.5); }
    paint(null, 1); k.box(ST, -1.15, L + 1.15, Y.corona, Y.corona + 0.5, 0, 1.25, ['back'], 1, 0.3); k.box(ST, -1.3, L + 1.3, Y.corona + 0.5, Y.corona + 0.8, 0, 1.4, ['back'], 1, 0.5); k.box(ST, -1.1, L + 1.1, Y.corona + 0.8, Y.top, 0.3, 1.15, ['bottom'], 1, 0.8);
    if (lod < 2) for (const c of cs) k.box(ST, c - 0.2, c + 0.2, Y.top - 0.1, Y.top + 0.3, 0.75, 1.2, ['bottom']);
  }
  k.resetState();
};
export const marbridgeShadow = (ring: P2[]): BuildingSpec['proxy'] => (k, oy, t) => { for (let i = 0; i + 1 < ring.length; i++) { const { fr, L } = t.frameFor(ring[i], ring[i + 1], oy); k.f = fr; k.wall('shadow', 0, L, -0.4, Y.corona + 0.3, -0.35); k.box('shadow', 0, L, Y.corona + 0.05, Y.corona + 0.75, -0.4, 1.35, ['back']); } };
export const MARBRIDGE_H = Y.top;
