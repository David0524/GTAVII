/**
 * 303 West 42nd Street, the bank's tower behind the corner of Eighth: an L-shaped slab in broad red and white bands, one to a floor, its narrow end on 42nd
 * white with thin upright red stripes, a white band with dark letters on top (docs/research/buildings/IN_GAME_42_TIMES.md and 1033.json, west branch: seen in a
 * picture of 1975 and in the 1980s, none of 1974). Red and white by eye. The shops at its foot stay the kit's (lofts.ts).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd, storey, type Group } from '../herald/mercys';
import { even, runs } from './deuce';
import { ink } from './lettering';
import type { Lod, P2, V3 } from './theater';

const R: MatKey = 'roofkit', B: MatKey = 'brick_paint', RED: V3 = [0.27, 0.075, 0.05], WHITE: V3 = [0.47, 0.45, 0.4], INK: V3 = [0.05, 0.05, 0.06];
/** the slab over its shops; `street`: the narrow end on 42nd */
export function banded(own: BuildingSpec, ring: P2[], H: number, y0: number): BuildingSpec {
  const top = H - 4.4, n = Math.round((top - y0) / 3.6), fh = (top - y0) / n, area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), P = area > 0 ? [...ring].reverse() : ring, walls = P.map((p, i): [P2, P2] => [p, P[(i + 1) % P.length]]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.4), foot = (a: P2, b: P2) => ((a[1] > -1564.5 && b[1] > -1564.5) || (a[0] > -898 && b[0] > -898) ? y0 : -1.2) /* on 42nd and on Eighth its shops stand below */;
  const face = (k: Kit, len: number, end: boolean, low: number, lod: Lod) => {
    if (low < y0) { paint([RED[0] * 0.75, RED[1] * 0.9, RED[2]], 0.75); k.wall(R, 0, len, low, y0); }
    if (end) { paint(WHITE, 0.95); k.wall(R, 0, len, y0, H); paint(RED, 0.95); const m = 7; for (let i = 0; i < m; i++) { const s = ((i + 0.5) * len) / m; k.wall(R, s - 0.11, s + 0.11, y0, top, 0.02); } if (lod < 2) runs(k, [[0.2, len / 2], [len / 2, len - 0.2]], top, 9, 0.6, lod); }
    else for (let f = 0; f < n; f++) { const y = y0 + f * fh, mid = y + fh * 0.46; paint([RED[0] * (0.92 + rnd() * 0.12), RED[1], RED[2]], 0.92); k.wall(R, 0, len, y, mid); paint([4.6, 4.2, 4.5], 0.94); // red under the sills, white between the windows
      const g: Group[] = len > 3 ? even(0.5, len - 0.5, Math.max(1, Math.round(len / 2.9))).map((c) => ({ c, w: 1.75, n: 2, y0: mid + 0.08, y1: y + fh - 0.22 })) : []; storey(B, len, mid, y + fh, g, 0.16, { lit: 0.08, blinds: 0.55, sill: B }); if (lod < 2 && f % 3 === 1) runs(k, g.map((q): P2 => [q.c - 0.9, q.c + 0.9]), mid, 1.3, 0.5, lod); }
    if (!end) { paint(WHITE, 0.95); k.wall(R, 0, len, top, H); } paint(null, 1);
    const name = len < 9 ? 'FRUGAL' : 'FRUGAL SAVINGS', h = Math.min(2.5, len * 0.2); if (len > 6) ink(k, name, len / 2, top + (H - top - h) / 2, 0.05, h, len - 1, { face: 'gothic', ink: INK }, lod, R);
    paint([0.3, 0.29, 0.27], 0.9); k.box(R, -0.02, len + 0.02, H - 0.15, H + 0.02, -0.3, 0.08, ['bottom', 'back']); paint(null, 1);
  };
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), wx = Math.min(...xs), roofs = [[wx, -920.8, -1594.8, Math.max(...zs)], [-923.3, Math.max(...xs), Math.min(...zs), -1588.9]];
  const build = (k: Kit, oy: number, lod: Lod, t: FacadeTools) => { walls.forEach(([a, b], i) => { begin(k, lod, t, 303 + i * 17); const { fr, L } = t.frameFor(a, b, oy), low = foot(a, b); k.f = fr; face(k, L, low === y0 && a[1] > -1565, low, lod); k.resetState(); });
    k.rgb = [0.075, 0.072, 0.07]; roofs.forEach(([w, e, n0, s], i) => { const y = oy + H - 0.45 - i * 0.02; k.worldPoly(R, [[w, y, n0], [w, y, s], [e, y, s], [e, y, n0]], [0, 1, 0]); }); k.rgb = null; k.resetState(); };
  return { ...own, mass: undefined, tint: {}, floors: [{ kind: 'single', h: H }], roofH: H, keepFar: true, build, faces: walls.map(([a, b]) => ({ a, b, kind: 'street' as const })), cut: { ring: P.flat(), h: H + 6 },
    proxy: (k, oy, t) => { for (const [a, b] of walls) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0, L, -1.2, H, -0.1); } for (const [w, e, n0, s] of roofs) k.worldPoly('shadow', [[w, oy + H - 0.7, n0], [w, oy + H - 0.7, s], [e, oy + H - 0.7, s], [e, oy + H - 0.7, n0]], [0, 1, 0]); } };
}
