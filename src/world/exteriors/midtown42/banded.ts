/**
 * 303 West 42nd Street, the bank's tower of 1928 behind the corner of Eighth: L-shaped, pale brick, narrow street fronts with upright piers, long plain side
 * walls with one row of windows, a square tower on the roof (picture of June 4, 1933). On the side walls a mural: broad red and white bands, one of each to
 * a floor, the inner wall white with thin upright red stripes, the bank's name at the roof's edge. It stands in spring 1975; in summer 1974 it is likely, not
 * proven (docs/research/buildings/FRONTS_AFTER_1974.md, west branch). Red and white by eye. The shops at its foot stay the kit's (lofts.ts).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd, storey, type Group } from '../herald/mercys';
import { runs } from './deuce';
import { ink } from './lettering';
import type { Lod, P2, V3 } from './theater';

const R: MatKey = 'roofkit', B: MatKey = 'brick_paint', RED: V3 = [0.27, 0.075, 0.05], WHITE: V3 = [0.47, 0.45, 0.4], INK: V3 = [0.05, 0.05, 0.06];
/** the slab over its shops; `street`: the narrow end on 42nd */
export function banded(own: BuildingSpec, ring: P2[], H: number, y0: number): BuildingSpec {
  const top = H - 4.4, n = Math.round((top - y0) / 3.6), fh = (top - y0) / n, area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), P = area > 0 ? [...ring].reverse() : ring, walls = P.map((p, i): [P2, P2] => [p, P[(i + 1) % P.length]]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.4), foot = (a: P2, b: P2) => ((a[1] > -1564.5 && b[1] > -1564.5) || (a[0] > -898 && b[0] > -898) ? y0 : -1.2) /* on 42nd and on Eighth its shops stand below */;
  type Look = 'front' | 'bands' | 'stripes' | 'plain'; const PALE: V3 = [3.7, 3.1, 2.9];
  const face = (k: Kit, len: number, look: Look, low: number, lod: Lod) => {
    if (low < y0) { paint(PALE, 0.7); k.wall(B, 0, len, low, y0); }
    if (look === 'front') { const m = Math.max(3, Math.round(len / 1.9)), w = len / m, cs = Array.from({ length: m }, (_, i) => (i + 0.5) * w); for (let f = 0; f < n; f++) { const y = y0 + f * fh; paint(PALE, 0.92 + rnd() * 0.05); storey(B, len, y, y + fh, cs.map((c): Group => ({ c, w: w - 0.75, n: 1, y0: y + 0.95, y1: y + fh - 0.4 })), 0.2, { lit: 0.12, blinds: 0.6, sill: 'stone' }); if (lod < 2 && f % 3 === 1) runs(k, cs.map((c): P2 => [c - 0.5, c + 0.5]), y + 0.9, 1.6, 0.6, lod); }
      paint(PALE, 0.95); for (let i = 0; i <= m; i++) { const s = Math.min(len - 0.26, Math.max(0.26, i * w)); k.box(B, s - 0.26, s + 0.26, y0, top + 0.6, 0, 0.18, ['back', 'bottom'], 1, 0.9); } k.wall(B, 0, len, top, H); paint(null, 0.9); k.box('stone', -0.02, len + 0.02, top + 0.6, top + 0.9, 0, 0.3, ['back'], 1, 0.6); }
    else { const at = len > 6 ? [len * 0.62] : [], g = (y: number): Group[] => at.map((c) => ({ c, w: 1.15, n: 1, y0: y + 1.0, y1: y + fh - 0.6 }));
      for (let f = 0; f < n; f++) { const y = y0 + f * fh, G0 = g(y), mid = y + fh * 0.5; paint(PALE, 0.88); storey(B, len, y, y + fh, G0, 0.16, { lit: 0.08, blinds: 0.6, sill: 'stone' }); if (look === 'plain') { if (lod < 2 && f % 4 === 3) runs(k, [[0.3, len / 2], [len / 2, len - 0.3]], y + fh, 6, 0.4, lod); continue; }
        const cuts = G0.length ? [[0, G0[0].c - 0.68], [G0[0].c + 0.68, len]] : [[0, len]], coat = (a: number, b: number, v0: number, v1: number, c: V3) => { paint([c[0] * (0.95 + rnd() * 0.08), c[1], c[2]], 0.94); k.wall(R, a, b, v0, v1, 0.02); };
        if (look === 'bands') { for (const [a, b] of cuts) { coat(a, b, y, mid, RED); coat(a, b, mid, y + fh, WHITE); } if (G0.length) { const [a, b] = [G0[0].c - 0.68, G0[0].c + 0.68]; coat(a, b, y, y + 0.86, RED); coat(a, b, y + fh - 0.5, y + fh, WHITE); } }
        else { for (const [a, b] of cuts) coat(a, b, y, y + fh, WHITE); if (G0.length) { coat(G0[0].c - 0.68, G0[0].c + 0.68, y, y + 0.86, WHITE); coat(G0[0].c - 0.68, G0[0].c + 0.68, y + fh - 0.5, y + fh, WHITE); } } }
      if (look === 'stripes') { paint(RED, 0.95); const m = Math.round(len / 1.15); for (let i = 0; i < m; i++) { const s = ((i + 0.5) * len) / m; if (!at.length || Math.abs(s - at[0]) > 0.85) k.wall(R, s - 0.1, s + 0.1, y0, top, 0.03); } }
      if (look === 'plain') { paint(PALE, 0.95); k.wall(B, 0, len, top, H); } else { paint(WHITE, 0.95); k.wall(R, 0, len, top, H, 0.02); k.wall(R, 0, len, top, H, 0); if (len > 9) ink(k, 'FRUGAL SAVINGS', len / 2, top + 0.9, 0.05, 2.5, len - 1.5, { face: 'gothic', ink: INK }, lod, R); if (lod < 2) runs(k, [[0.3, len / 2], [len / 2, len - 0.3]], top, 8, 0.45, lod); } }
    paint([0.3, 0.29, 0.27], 0.9); k.box(R, -0.02, len + 0.02, H - 0.15, H + 0.02, -0.3, 0.08, ['bottom', 'back']); paint(null, 1);
  };
  /** which wall is which: streets by their place, the inner corner's two walls, the rest */
  const look = (a: P2, b: P2): Look => { const len = Math.hypot(a[0] - b[0], a[1] - b[1]); if (foot(a, b) === y0) return 'front'; if (len < 12) return 'plain'; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; return mz > -1589.5 && Math.abs(a[1] - b[1]) < 1 ? 'stripes' : mz > -1590 || mx < -926 || mz < -1602 ? 'bands' : 'plain'; };
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), wx = Math.min(...xs), roofs = [[wx, -920.8, -1594.8, Math.max(...zs)], [-923.3, Math.max(...xs), Math.min(...zs), -1588.9]];
  const build = (k: Kit, oy: number, lod: Lod, t: FacadeTools) => { walls.forEach(([a, b], i) => { begin(k, lod, t, 303 + i * 17); const { fr, L } = t.frameFor(a, b, oy), low = foot(a, b); k.f = fr; face(k, L, look(a, b), low, lod); k.resetState(); });
    k.rgb = [0.075, 0.072, 0.07]; roofs.forEach(([w, e, n0, s], i) => { const y = oy + H - 0.45 - i * 0.02; k.worldPoly(R, [[w, y, n0], [w, y, s], [e, y, s], [e, y, n0]], [0, 1, 0]); }); k.rgb = null; k.resetState();
    { const q: P2[] = [[-920.4, -1594.4], [-920.4, -1601.6], [-913.2, -1601.6], [-913.2, -1594.4]]; q.forEach((p, i) => { const { fr, L } = t.frameFor(p, q[(i + 1) % 4], oy); begin(k, lod, t, 909 + i); k.f = fr; paint(PALE, 0.9); storey(B, L, H - 0.6, H + 5, [{ c: L / 2, w: 1.1, n: 1, y0: H + 1.4, y1: H + 3.2 }], 0.16, { lit: 0, blinds: 0.3, sill: 'stone' }); k.box('stone', -0.1, L + 0.1, H + 4.75, H + 5, -0.3, 0.12, ['bottom', 'back']); k.resetState(); }); k.rgb = [0.075, 0.072, 0.07]; k.worldPoly(R, [q[1], q[0], q[3], q[2]].map(([x, z]): V3 => [x, oy + H + 4.7, z]), [0, 1, 0]); k.rgb = null; k.resetState(); } // the square tower on the roof
  };
  return { ...own, mass: undefined, tint: {}, floors: [{ kind: 'single', h: H }], roofH: H, keepFar: true, build, faces: walls.map(([a, b]) => ({ a, b, kind: 'street' as const })), cut: { ring: P.flat(), h: H + 6 },
    proxy: (k, oy, t) => { for (const [a, b] of walls) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0, L, -1.2, H, -0.1); } for (const [w, e, n0, s] of roofs) k.worldPoly('shadow', [[w, oy + H - 0.7, n0], [w, oy + H - 0.7, s], [e, oy + H - 0.7, s], [e, oy + H - 0.7, n0]], [0, 1, 0]); } };
}
