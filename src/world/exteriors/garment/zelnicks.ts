/**
 * Zelnick's delicatessen (narrative's biz.zelnicks), 209 W 38th St, in the east end of the loft at 209 to 219. A kosher restaurant and delicatessen really kept
 * this shop from 1917 to 1996; its backlit sign of 1962 (a square clock over the name) and the lit marquee over the sidewalk are known from photographs
 * (docs/refs/exteriors.md). Name, words and lettering here are the game's own. A guess: how the windows and the door were divided in 1974.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import { shopEdges } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type V3 = [number, number, number];
export const ZELNICKS = 1459;
/** along the front from its west end, m: the shop's two ends, the edges of its door bay, the door */
export const DELI = { s0: 21.73, s1: 35.92, door: 30.6, doorW: 1.6, bay: [29.2, 32.0] as const };
const CREAM: V3 = [0.86, 0.8, 0.62], RED: V3 = [0.42, 0.03, 0.028], WHITE: V3 = [0.8, 0.8, 0.76], STEEL: V3 = [0.4, 0.4, 0.39];

/** the shop's own bays and door, before anything is hung on the front */
export function fitDeli(spec: BuildingSpec): void {
  const f = spec.faces[0], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), old = shopEdges(f, L).filter((s) => s < DELI.s0 + 0.1);
  f.shopEdges = [...old, 25.5, ...DELI.bay, DELI.s1].map((v) => +v.toFixed(2));
  f.doors = [...(f.doors ?? []).filter((d) => d.s < DELI.s0), { s: DELI.door, w: DELI.doorW, kindId: 7 }]; f.quiet = [DELI.s0, DELI.s1]; const D: NonNullable<FaceSpec['dress']> = []; for (let i = old.length - 1; i < f.shopEdges.length - 1; i++) D[i] = { awning: 'none', kind: 7, shop: 'zelnicks', open: true /* interiors 2's room */ }; f.dress = D; f.named = [...(f.named ?? []), ...Array.from({ length: f.shopEdges.length - old.length }, (_, i) => old.length - 1 + i)]; spec.blades = [];
}
export function zelnicks(of: BuildingSpec): BuildingSpec {
  const f: FaceSpec = of.faces[0];
  return { id: 'gz_zelnicks', name: "Zelnick's", address: '209 WEST 38 STREET', gameId: of.gameId, bbox: of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((q) => [q.a, q.b]),
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      const street = t.frameFor(f.a, f.b, oy).fr, s0 = DELI.s0 - 0.1, s1 = DELI.s1 + 0.1, y0 = 3.42, y1 = 4.2, D = 1.5, mid = (s0 + s1) / 2; k.f = street; k.resetState();
      // the marquee: a flat box over the sidewalk, lit faces on three sides in steel frames, a white soffit with round lamps, hung on rods
      k.col = STEEL; k.grime = 0.8; k.poly('paint', [[s0, y1, D], [s1, y1, D], [s1, y1, 0], [s0, y1, 0]], [0, 1, 0], 0.6); for (const [a, b] of [[y0, y0 + 0.07], [y1 - 0.07, y1]]) k.box('paint', s0, s1, a, b, D - 0.02, D + 0.05, ['back']);
      k.col = [0.5, 0.49, 0.45]; k.poly('paint', [[s0, y0, 0], [s1, y0, 0], [s1, y0, D], [s0, y0, D]], [0, -1, 0], 0.75);
      k.col = CREAM; k.grime = 0.92; k.wall('globe', s0, s1, y0 + 0.07, y1 - 0.07, D);
      for (const [s, x] of [[s0, -1], [s1, 1]] as const) { const p: V3[] = [[s, y0, 0], [s, y0, D], [s, y1, D], [s, y1, 0]]; k.poly('globe', x < 0 ? p : [...p].reverse(), [x, 0, 0], 0.88); }
      if (lod < 2) {
        k.col = [1, 0.9, 0.7]; const n = 9; for (let i = 0; i < n; i++) { const s = s0 + ((i + 0.5) * (s1 - s0)) / n; k.poly('globe', Array.from({ length: 8 }, (_, j): V3 => [s + Math.cos((j / 8) * Math.PI * 2) * 0.11, y0 - 0.01, D * 0.55 + Math.sin((j / 8) * Math.PI * 2) * 0.11]), [0, -1, 0], 1); }
        k.col = STEEL; k.grime = 0.6; for (const s of [s0 + 0.5, s0 + 4.8, s1 - 4.8, s1 - 0.5]) k.bar('paint', [s, y1, D - 0.2], [s, y1 + 1.5, 0], 0.035);
        k.col = RED; k.grime = 1; line(k, "PASTRAMI · CORNED BEEF · NO MAYONNAISE", mid, y0 + 0.2, D + 0.012, 0.4, s1 - s0 - 0.7);
        // the name in standing letters on the roof of the marquee, on two rails
        k.col = STEEL; k.grime = 0.8; for (const y of [y1 + 0.14, y1 + 0.6]) k.box('paint', s0 + 0.4, s1 - 0.4, y, y + 0.03, D - 0.16, D - 0.13, []); for (let i = 0; i < 7; i++) { const s = s0 + 0.4 + (i * (s1 - s0 - 0.84)) / 6; k.box('paint', s, s + 0.04, y1, y1 + 0.63, D - 0.17, D - 0.14, []); }
        k.col = [0.5, 0.05, 0.045]; k.grime = 1; line(k, "ZELNICK'S", s0 + 3.1, y1 + 0.08, D - 0.1, 0.78, 5); k.col = [0.62, 0.6, 0.54]; line(k, 'DELICATESSEN', s0 + 9.6, y1 + 0.12, D - 0.1, 0.6, 7);
        // the card in the window beside the door
        const c = (DELI.bay[1] + DELI.s1) / 2 - 0.46 /* between the bars of interiors' window */, g = t.baySeat(k, DELI.bay[1], DELI.s1, of.floors[0].h); k.col = [0.66, 0.63, 0.54]; k.wall('roofkit', c - 0.36, c + 0.36, g + 1.3, g + 1.82, -0.075); k.col = [0.05, 0.05, 0.055]; ['PLEASE', 'DO NOT ASK FOR', 'MAYONNAISE'].forEach((q, i) => line(k, q, c, g + 1.67 - i * 0.15, -0.067, 0.1, 0.62));
        for (const [s, x] of [[s0, -1], [s1, 1]] as const) { const p = k.w(s, 0, 0), q = k.w(s, 0, D), side = x > 0 ? t.frameFor([q[0], q[2]], [p[0], p[2]], street.oy) : t.frameFor([p[0], p[2]], [q[0], q[2]], street.oy); k.f = side.fr; k.col = RED; line(k, 'DELI', D / 2, y0 + 0.2, 0.012, 0.4, 1.2); k.f = street; }
      }
      // the sign of 1962 over it, square to the wall: a gray cabinet, the name on a lit panel, the square clock on top
      const S = 31.2, d0 = 0.35, d1 = 2.35, b0 = 5.75, b1 = 8.95, T = 0.17, w = d1 - d0; k.col = [0.33, 0.35, 0.37]; k.grime = 0.85; k.box('paint', S - T, S + T, b0, b1, d0, d1, []); k.box('paint', S - T, S + T, b1, b1 + 1.12, d0 + w / 2 - 0.56, d0 + w / 2 + 0.56, []);
      if (lod < 2) for (const y of [b0 + 0.4, b1 - 0.4]) { k.col = [0.1, 0.1, 0.1]; k.bar('iron', [S, y, 0], [S, y, d0 + 0.02], 0.08); }
      for (const x of [1, -1]) {
        const P = k.w(S + x * T, 0, d0), Q = k.w(S + x * T, 0, d1), fr = (x > 0 ? t.frameFor([Q[0], Q[2]], [P[0], P[2]], street.oy) : t.frameFor([P[0], P[2]], [Q[0], Q[2]], street.oy)).fr; k.f = fr; k.grime = 0.95;
        k.col = WHITE; k.wall('globe', 0.1, w - 0.1, b0 + 1.55, b1 - 0.14, 0.01); k.wall('globe', 0.1, w - 0.1, b0 + 0.12, b0 + 0.62, 0.01); k.col = [0.3, 0.03, 0.028]; k.wall('globe', w / 2 - 0.4, w / 2 + 0.4, b0 + 0.7, b0 + 1.47, 0.01);
        if (lod < 2) {
          k.grime = 1; k.col = RED; line(k, "ZELNICK'S", w / 2, b0 + 2.1, 0.022, 0.46, w - 0.36); line(k, 'RESTAURANT', w / 2, b0 + 0.24, 0.022, 0.26, w - 0.4); k.col = WHITE; line(k, 'Z', w / 2, b0 + 0.82, 0.022, 0.54, 0.6); }
        // the clock keeps the game's time
        const cy = b1 + 0.56, r = 0.47; k.rgb = [0, 1, 0]; k.uvMap = () => [0, 0]; k.wall('clockhand', w / 2 - 0.5, w / 2 + 0.5, cy - 0.5, cy + 0.5, 0.012); k.uvMap = null; k.rgb = null;
        if (lod < 2) {
          k.col = [0.03, 0.03, 0.032]; k.grime = 1; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.sin(a), e = Math.cos(a), m = r / Math.max(Math.abs(c), Math.abs(e)), v = i % 3 ? 0.014 : 0.024, q = m - 0.1; k.poly('paint', [[w / 2 + c * q - e * v, cy + e * q + c * v, 0.02], [w / 2 + c * q + e * v, cy + e * q - c * v, 0.02], [w / 2 + c * m + e * v, cy + e * m - c * v, 0.02], [w / 2 + c * m - e * v, cy + e * m + c * v, 0.02]], [0, 0, 1]); }
          k.col = null; for (const [hour, tip, v, d] of [[1, 0.25, 0.03, 0.026], [0, 0.4, 0.02, 0.032]]) { const p: [number, number][] = [[-v, -0.06], [v, -0.06], [v * 0.6, tip], [-v * 0.6, tip]]; let i = 0; k.rgb = [hour, 0, 0]; k.uvMap = () => p[i++]; k.poly('clockhand', p.map((): V3 => [w / 2, cy, d]), [0, 0, 1]); k.rgb = null; k.uvMap = null; }
        }
      }
      k.f = street; k.resetState();
    },
    proxy: (k, oy, t) => { k.f = t.frameFor(f.a, f.b, oy).fr; k.poly('shadow', [[DELI.s0, 4.2, 1.5], [DELI.s1, 4.2, 1.5], [DELI.s1, 4.2, 0], [DELI.s0, 4.2, 0]], [0, 1, 0]); k.box('shadow', 31.05, 31.35, 5.75, 10, 0.35, 2.35, []); } };
}
