/**
 * Mercy's (Macy's in life), the whole block west of Herald Square between W 34th and W 35th, as it stood in 1974. One hero group per
 * street front, so each front changes detail by its own distance.
 *
 * Sources, for content only: National Register form 78001873 (1978: storeys, materials, entrances), Library of Congress photographs
 * cph 3c23584 (1907), fsa 8d08137 (1942), ppmsca 69659 (1953, from above); heights and setbacks from the USGS laser survey
 * (docs/exteriors/herald_massing.json).
 *   East, 1902: red marble show windows; two storeys of banded grey stone; red brick with windows in threes, on Broadway seven bay
 *   windows between giant pilasters; an arcade in pale stone with striped corner pavilions; a balustrade with urns. The 1910 storey
 *   stands back behind it.
 *   West, 1924 to 1931: plain grey stone base, red brick to the 13th floor, grey-painted brick on the steps above. 35th St is the back.
 */
import { farOnly } from '../farKit';
import { farFlat } from './farFlat';
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Frame, Kit, MatKey } from '../kit';
import { letters, lettersWidth } from '../props';
import { GLYPHS_SLAB } from '../glyphsSlab';
import { windowSet } from './windowSets';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
/** heights (m) over the seat, the mean ground of the whole footprint (the survey's zero) */
const Y = { shop: 6.3, second: 6.9, third: 11.5, cornice1: 16.0, brick: 16.9, b5: 21.9, b6: 26.7, b7: 31.5, cornice2: 36.0, arcade: 37.2, entab: 44.5, balustrade: 46.2, rail: 47.3, attic: 51.0 };
/** the polished stone is drawn with the smooth 'sash' set (varnish, half gloss); its life comes from the slabs, each cut from another part of the block */
const POLISH: MatKey = 'sash';
const FOOT = -1.4, SET_BACK = -1.55; // walls run down past the lowest sidewalk (the block falls 2 m from Broadway to Seventh)
const RING: P2[] = [[-572.99, -983.54], [-540.1, -983.46], [-506, -983.36], [-457.65, -983.24], [-420.74, -983.14], [-397.67, -984], [-391.92, -983.66], [-381.14, -955.9], [-372.27, -933.09], [-385.01, -929.07], [-384.77, -923.15], [-409.69, -923.22], [-483.65, -923.41], [-531.23, -923.54], [-588.88, -923.69], [-590.7, -926.18], [-590.73, -977.13]];
/** reflectance multipliers on the shared sets (materials.ts): red marble, soot-grey stone, cream stone of the arcade, bronze, landlord's grey paint */
export const MARBLE: V3 = [0.72, 0.36, 0.42], GREY: V3 = [0.8, 0.8, 0.81], CREAM: V3 = [0.86, 0.84, 0.8], BRONZE: V3 = [0.09, 0.066, 0.04], GILT: V3 = [0.42, 0.31, 0.13], WORN: V3 = [0.185, 0.135, 0.085], JOINT: V3 = [0.055, 0.04, 0.036], GREEN: V3 = [0.055, 0.075, 0.06], RED: V3 = [0.42, 0.025, 0.02];
const TINT: BuildingSpec['tint'] = { paint: [0.05, 0.066, 0.056] /* the newer parts' window metal */, limestone: GREY, limestone_smooth: CREAM, brick: [0.9, 0.86, 0.86], brick_paint: [3.55, 3.05, 3.75], stone: [1.05, 1.1, 1.2] };

let T: FacadeTools, K: Kit, L: Lod, seedN = 0;
export const rnd = () => { seedN = (Math.imul(seedN ^ (seedN >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((seedN ^ (seedN >>> 13)) >>> 0) / 4294967296; };
export const begin = (k: Kit, lod: Lod, t: FacadeTools, seed: number) => { K = k; L = lod; T = t; seedN = seed; k.resetState(); };
export const paint = (c: V3 | null, g = 1) => { K.col = c; K.grime = g; };

/** a window group: `n` sashes side by side in one opening, wood or stone mullions between them */
/** a porch's floor: terrazzo squares between brass strips, a dark border, a ribbed rubber mat before the doors, paler where the feet go (the coarse stone it was read as bark) */
function terrazzo(s: number, w: number, y: number, d: number) {
  const a = s - w / 2, b = s + w / 2, f = 0.02, um = K.uvMap; K.uvMap = null; const q = (x0: number, x1: number, d0: number, d1: number, h: number, c: V3) => { if (x1 - x0 < 0.02 || d1 - d0 < 0.004) return; paint(c, 1); K.poly('roofkit', [[x0, y + h, d0], [x0, y + h, d1], [x1, y + h, d1], [x1, y + h, d0]], [0, 1, 0]); };
  if (L === 2) { q(a, b, d, f, 0, [0.27, 0.255, 0.23]); K.uvMap = um; return; }
  q(a, b, d, f, 0, [0.1, 0.095, 0.09]); const e = 0.16, n = Math.max(1, Math.round((w - 2 * e) / 0.92)), st = (w - 2 * e) / n, m = Math.max(1, Math.round((f - d - 0.06) / 0.92)), sd = (f - d - 0.06) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = a + e + i * st, z = d + 0.02 + j * sd, worn = 1 + 0.16 * Math.exp(-(((x + st / 2 - s) / (w * 0.3)) ** 2)), v = (0.94 + (((i * 7 + j * 3) * 0.618) % 1) * 0.1) * worn; q(x + 0.006, x + st - 0.006, z + 0.006, z + sd - 0.006, 0.002, [0.29 * v, 0.275 * v, 0.245 * v]); }
  if (L === 0) for (let i = 0; i <= n; i++) q(a + e + i * st - 0.004, a + e + i * st + 0.004, d + 0.02, f - 0.04, 0.0025, [0.34, 0.26, 0.12]);
  const mw = Math.min(w * 0.34, 1.9), md = Math.min(1.0, (f - d) * 0.55), z0 = d + 0.12; q(s - mw / 2, s + mw / 2, z0, z0 + md, 0.012, [0.035, 0.035, 0.037]); if (L === 0) for (let i = 1; i < 14; i++) q(s - mw / 2 + 0.04, s + mw / 2 - 0.04, z0 + (md * i) / 14 - 0.012, z0 + (md * i) / 14 + 0.012, 0.017, [0.06, 0.06, 0.062]);
  K.uvMap = um;
}
export interface Group { c: number; w: number; n: number; y0: number; y1: number; arch?: boolean; /** this window's room is lit whatever the draw says, with this seed (windows of one hall share it) */ on?: number }
const hole = (g: Group): Hole => ({ s0: g.c - g.w / 2, s1: g.c + g.w / 2, y0: g.y0, y1: g.arch ? g.y1 - g.w / 2 : g.y1, arch: !!g.arch });
/** the reveal, the panes and the mullions of a group. One pane is one quad (the glass shader draws its sash); 11 to 14 triangles a window */
export function dress(g: Group, wall: MatKey, depth: number, o: { lit?: number; mull?: MatKey; sill?: MatKey | null; blinds?: number; /** inside a taller recess: no ledge at the foot, no soffit at the head */ noFoot?: boolean; noHead?: boolean; /** picks a pane's seed (its curtains, shades and lamp) */ seed?: (lit: boolean) => number; /** one big room behind the whole opening: its lights are on or off together, and its seed is shared */ whole?: boolean; /** a lit room's light on the window's own jambs (strength): at a flat angle it is all one sees of the window */ glow?: number; /** hangs something of its own behind a pane, before the shader's room: the pane, its depth, whether the room is lit, its seed */ hang?: (s0: number, s1: number, y0: number, y1: number, d: number, lit: boolean, seed: number, l: 0 | 1 | 2) => void } = {}) {
  const h = hole(g), mw = g.n > 1 ? 0.2 : 0, pw = (g.w - mw * (g.n - 1)) / g.n, r = g.w / 2, back = L === 2 ? -0.015 : depth;
  const wallCol = K.col, g0 = K.grime;
  if (L < 2) {
    K.poly(wall, [[h.s0, h.y0, 0], [h.s0, h.y0, -depth], [h.s0, h.y1, -depth], [h.s0, h.y1, 0]], [1, 0, 0], [g0 * 0.8, g0 * 0.4, g0 * 0.4, g0 * 0.8]);
    K.poly(wall, [[h.s1, h.y0, -depth], [h.s1, h.y0, 0], [h.s1, h.y1, 0], [h.s1, h.y1, -depth]], [-1, 0, 0], [g0 * 0.4, g0 * 0.8, g0 * 0.8, g0 * 0.4]);
    if (!o.noFoot) K.poly(wall, [[h.s0, h.y0, -depth], [h.s0, h.y0, 0], [h.s1, h.y0, 0], [h.s1, h.y0, -depth]], [0, 1, 0], g0 * 0.75);
    if (!g.arch) { if (!o.noHead) K.poly(wall, [[h.s0, h.y1, 0], [h.s0, h.y1, -depth], [h.s1, h.y1, -depth], [h.s1, h.y1, 0]], [0, -1, 0], g0 * 0.4); }
    else { const N = 10, f: V3[] = [], b: V3[] = []; for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N), p: P2 = [g.c + r * Math.cos(t), h.y1 + r * Math.sin(t)]; f.push([p[0], p[1], 0]); b.push([p[0], p[1], -depth]); } K.grime = g0 * 0.5; K.strip(wall, f, b, true); K.grime = g0; }
  }
  const tall = g.y1 - g.y0, drawn = o.whole ? rnd() < (o.lit ?? 0.3) : null, room0 = drawn === null ? 0 : o.seed ? o.seed(drawn) : rnd(), on = g.on !== undefined ? true : drawn, room = g.on ?? room0;
  for (let i = 0; i < g.n; i++) {
    const a = h.s0 + i * (pw + mw), b = a + pw, m = (a + b) / 2, lit = on ?? rnd() < (o.lit ?? 0.3), blind = rnd() < (o.blinds ?? 0.35) ? tall * (0.3 + rnd() * 0.6) : 99;
    const sd = on !== null ? room : o.seed ? o.seed(lit) : rnd(); K.rgb = T.glassRGB(lit, sd, pw / 2, blind, h.y1 - h.y0); K.uvMap = (s, y) => [s - m, y - g.y0]; K.wall('glass', a - 0.01, b + 0.01, h.y0, h.y1 + (g.arch ? 0.02 : 0), -back + 0.005); K.rgb = null; K.uvMap = null; if (o.hang) o.hang(a, b, h.y0, h.y1, -back + 0.016, lit, sd, L);
    if (o.glow && lit && L < 2) { K.rgb = [o.glow * (0.55 + rnd() * 0.6), 1, rnd() < 0.12 ? 1 : 0]; K.uvMap = () => [0, 0.6]; if (i === 0) K.poly('pavespill', [[h.s0 + 0.003, h.y0, 0], [h.s0 + 0.003, h.y0, -depth], [h.s0 + 0.003, h.y1, -depth], [h.s0 + 0.003, h.y1, 0]], [1, 0, 0]); if (i === g.n - 1) K.poly('pavespill', [[h.s1 - 0.003, h.y0, -depth], [h.s1 - 0.003, h.y0, 0], [h.s1 - 0.003, h.y1, 0], [h.s1 - 0.003, h.y1, -depth]], [-1, 0, 0]); K.rgb = null; K.uvMap = null; }
  }
  if (g.arch) { // the lunette: one pane under the arch, a transom bar at the springing
    const N = 10, arc: V3[] = [], base: V3[] = []; for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); arc.push([g.c + r * Math.cos(t), h.y1 + r * Math.sin(t), -back + 0.005]); base.push([g.c + r * Math.cos(t), h.y1, -back + 0.005]); }
    { const l = rnd() < 0.3, q = rnd(); K.rgb = T.glassRGB(on ?? l, on !== null ? room : q, r, 99, r); } K.uvMap = (s, y) => [s - g.c, y - h.y1]; K.strip('glass', base, arc); K.rgb = null; K.uvMap = null;
  }
  if (L < 2) {
    paint(null, 0.8);
    for (let i = 1; i < g.n; i++) { const a = h.s0 + i * (pw + mw) - mw, d1 = -depth + 0.11; if (g.arch) { const y1 = h.y1 + Math.sqrt(Math.max(0, r * r - (a + mw / 2 - g.c) ** 2)); K.box(o.mull ?? 'sash', a, a + mw, h.y0, y1, -depth, d1, ['back', 'top', 'bottom']); } else K.box(o.mull ?? 'sash', a, a + mw, h.y0, h.y1, -depth, d1, ['back', 'top', 'bottom']); }
    if (g.arch) K.box('sash', h.s0, h.s1, h.y1 - 0.12, h.y1 + 0.12, -depth, -depth + 0.16, ['back', 'left', 'right']);
    if (o.sill) { K.col = wallCol; K.grime = 0.95; K.box(o.sill, h.s0 - 0.12, h.s1 + 0.12, h.y0 - 0.16, h.y0, 0, 0.13, L ? ['back', 'left', 'right'] : ['back'], 0.95, 0.5);
      // soot washed down from the sill, on some a trace, on a few a long run
      if (rnd() < 0.72) { const w = h.s1 - h.s0 + 0.2, d = 0.35 + rnd() ** 2 * 2.1; K.rgb = [0.2 + rnd() * 0.55, w, rnd()]; K.uvMap = (s, y) => [(s - h.s0 + 0.1) / w, (h.y0 - 0.16 - y) / d]; K.wall('streak', h.s0 - 0.1, h.s1 + 0.1, h.y0 - 0.16 - d, h.y0 - 0.16, 0.006); K.rgb = null; K.uvMap = null; } }
  }
  K.col = wallCol; K.grime = g0;
}
/** a storey: the wall with its openings, then each opening dressed */
export function storey(m: MatKey, len: number, y0: number, y1: number, gs: Group[], depth: number, o: Parameters<typeof dress>[3] = {}, d = 0, from = 0) {
  T.wallWithHoles(K, m, from, len, y0, y1, L === 2 ? [] : gs.map(hole), d); for (const g of gs) dress(g, m, depth, o);
}
/** a moulded cornice: frieze, dentils (close up), corona with a sooty underside */
export function band(m: MatKey, len: number, y0: number, y1: number, proj: number, o: { dent?: number; a?: number; b?: number } = {}) {
  const h = y1 - y0, a = -(o.a ?? 0), b = len + (o.b ?? 0), g = K.grime;
  K.box(m, a, b, y0, y0 + h * 0.4, 0, proj * 0.25, ['back'], g * 0.95, g * 0.7);
  if (o.dent && L < 2) for (let s = a + 0.2; s < b - 0.2; s += L ? o.dent * 2 : o.dent) K.box(m, s, s + (L ? o.dent : o.dent * 0.5), y0 + h * 0.4, y0 + h * 0.62, proj * 0.25, proj * 0.6, L ? ['back', 'top', 'left', 'right'] : ['back', 'top'], g * 0.9, g * 0.6);
  K.box(m, a, b, y0 + h * 0.4, y0 + h * 0.62, 0, proj * 0.3, ['back', 'top'], g * 0.7, g * 0.6);
  K.box(m, a - 0.02, b + 0.02, y0 + h * 0.62, y1, 0, proj, ['back'], g, g * 0.35);
}
/** an iron balcony rail along a cornice, `d` out from the wall */
export function rail(len: number, y: number, d: number, h = 0.95) {
  paint(null, 0.8);
  if (L === 2) return;
  K.box('iron', 0, len, y + h - 0.05, y + h, d - 0.03, d + 0.03, ['left', 'right', 'back']); K.box('iron', 0, len, y + 0.1, y + 0.14, d - 0.02, d + 0.02, ['left', 'right', 'back', 'top']);
  const step = L ? 0.9 : 0.3; for (let s = step / 2; s < len; s += step) K.poly('iron', [[s - 0.018, y + 0.1, d], [s + 0.018, y + 0.1, d], [s + 0.018, y + h - 0.04, d], [s - 0.018, y + h - 0.04, d]], [0, 0, 1], 0.7);
}
/** the roof balustrade: pedestals with urns, a rail on turned balusters */
function balustrade(len: number, at: number[], y0: number, y1: number, d: number) {
  const m: MatKey = 'limestone_smooth', h = y1 - y0; K.grime = 0.9;
  K.box(m, 0, len, y0, y0 + 0.2, d - 0.4, d, ['bottom', 'left', 'right']); K.box(m, 0, len, y1 - 0.18, y1, d - 0.42, d + 0.03, ['left', 'right'], 1, 0.5);
  if (L === 2) { K.grime = 0.5; K.wall(m, 0, len, y0 + 0.2, y1 - 0.18, d - 0.2); K.grime = 0.9; }
  else { const st = L ? 0.6 : 0.3; for (let s = st / 2; s < len; s += st) { if (L) K.box(m, s - 0.13, s + 0.13, y0 + 0.2, y1 - 0.18, d - 0.28, d - 0.1, ['back', 'top', 'bottom', 'left', 'right'], 0.8, 0.6); else K.lathe(m, [s, y0 + 0.2, d - 0.2], [0, 1, 0], [[0.06, 0], [0.11, 0.2], [0.05, h * 0.42], [0.08, h - 0.38]], 6, [false, false]); } }
  for (const s of at) {
    K.box(m, s - 0.35, s + 0.35, y0, y1 + 0.1, d - 0.55, d + 0.08, ['bottom'], 1, 0.8);
    if (L < 2) K.lathe(m, [s, y1 + 0.1, d - 0.22], [0, 1, 0], [[0.16, 0], [0.07, 0.15], [0.09, 0.35], [0.24, 0.62], [0.2, 0.82], [0.06, 0.92], [0.07, 1.25], [0, 1.45]], L ? 6 : 12, [false, false]);
  }
}
/** a decorative arch ring, and striped blocks beside it on the corner pavilions */
export function archRing(g: Group, m: MatKey, w: number, proj: number) {
  if (L === 2) return; const r = g.w / 2, ys = g.y1 - r, N = L ? 8 : 14, a: V3[] = [], b: V3[] = [], c: V3[] = [];
  for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N), x = Math.cos(t), y = Math.sin(t); a.push([g.c + r * x, ys + r * y, proj]); b.push([g.c + (r + w) * x, ys + (r + w) * y, proj]); c.push([g.c + (r + w) * x, ys + (r + w) * y, 0]); }
  K.strip(m, a, b); K.strip(m, c, b, true);
  K.box(m, g.c - 0.2, g.c + 0.2, g.y1 - 0.05, g.y1 + w + 0.25, 0, proj + 0.12, ['back'], 1, 0.7);
}
/** the glow a lamp throws on the ceiling or face it sits on: soft, additive, gone at `r` */
export function glowDisc(k: Kit, c: V3, r: number, v: number, dir: V3 = [0, -1, 0]) {
  const um = k.uvMap, rgb = k.rgb, f = 0.45 / r, flat = dir[1] !== 0, side = dir[0] !== 0; k.rgb = [v, 0, 0]; k.uvMap = (s, y, d) => (flat ? [(s - c[0]) * f, (d - c[2]) * f] : side ? [(d - c[2]) * f, (y - c[1]) * f] : [(s - c[0]) * f, (y - c[1]) * f]);
  const q: V3[] = flat ? [[c[0] - r, c[1], c[2] - r], [c[0] + r, c[1], c[2] - r], [c[0] + r, c[1], c[2] + r], [c[0] - r, c[1], c[2] + r]] : side ? [[c[0], c[1] - r, c[2] + r], [c[0], c[1] - r, c[2] - r], [c[0], c[1] + r, c[2] - r], [c[0], c[1] + r, c[2] + r]] : [[c[0] - r, c[1] - r, c[2]], [c[0] + r, c[1] - r, c[2]], [c[0] + r, c[1] + r, c[2]], [c[0] - r, c[1] + r, c[2]]];
  k.poly('halo', side && dir[0] < 0 ? [...q].reverse() : q, dir); k.uvMap = um; k.rgb = rgb;
}
/** one painted sheet of a canopy's ceiling, seen from below: damp and rust lie IN its paint and fade out into it (cut-out blots read as paper shapes and ghost lamps) */
export function ceilingSheet(k: Kit, a: number, b: number, c: number, d: number, y: number, col: V3, dim: (d: number) => number, lamp: P2 | null, lod: Lod, r: () => number) {
  const n = lod === 2 ? 1 : lod ? 4 : 8, um = k.uvMap; k.uvMap = (s, _y, z) => [s, z];
  const marks = Array.from({ length: 1 + Math.floor(r() * 2.6) }, () => ({ x: a + r() * (b - a), z: c + r() * (d - c), rx: 0.12 + r() * 0.34, rz: 0.1 + r() * 0.3, v: 0.1 + r() * 0.2, rust: r() < 0.35 })), ring = 0.05 + r() * 0.3;
  const at = (s: number, z: number): V3 => { let dark = 0, rust = 0; for (const m of marks) { const g = Math.exp(-(((s - m.x) / m.rx) ** 2) - ((z - m.z) / m.rz) ** 2); dark += m.v * g; if (m.rust) rust += 0.7 * m.v * g; }
    if (lamp) { const q = Math.hypot(s - lamp[0], z - lamp[1]); rust += ring * Math.exp(-(((q - 0.16) / 0.13) ** 2)) * (0.65 + 0.35 * Math.sin(Math.atan2(z - lamp[1], s - lamp[0]) * 2 + ring * 20)); }
    const edge = Math.min(s - a, b - s, z - c, d - z), g = dim(z) * (1 - Math.min(0.6, dark)) * (1 - 0.16 * Math.exp(-edge / 0.07)); return [col[0] * g * (1 - 0.1 * rust), col[1] * g * (1 - 0.42 * rust), col[2] * g * (1 - 0.72 * rust)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = (q: number) => a + ((b - a) * q) / n, z = (q: number) => c + ((d - c) * q) / n, P: V3[] = [[s(i), y, z(j)], [s(i + 1), y, z(j)], [s(i + 1), y, z(j + 1)], [s(i), y, z(j + 1)]]; k.lit('roofkit', P, P.map((): V3 => [0, -1, 0]), P.map(([x, , w]) => at(x, w))); }
  k.uvMap = um;
}
/** a canopy's ceiling: painted sheets between ribs, a lamp in the middle of each; darker toward the wall */
function soffit(s0: number, s1: number, y: number, out: number, nx: number, nz: number, lamps: P2[]) {
  const e = 0.022, late = Math.floor(rnd() * nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = s0 + ((s1 - s0) * i) / nx, b = s0 + ((s1 - s0) * (i + 1)) / nx, v = (0.9 + rnd() * 0.16) * (i * nz + j === late ? 1.12 : 1) * 0.8; ceilingSheet(K, a + e, b - e, (out * j) / nz + e, (out * (j + 1)) / nz - e, y, [0.45 * v, 0.42 * v, 0.36 * v], (z) => 0.5 + 0.5 * Math.min(1, z / 1.7), lamps[i * nz + j] ?? null, L, rnd); }
  paint([0.2, 0.185, 0.155], 0.7); for (let i = 0; i <= nx; i++) { const x = Math.min(s1 - e, Math.max(s0 + e, s0 + ((s1 - s0) * i) / nx)); K.box('roofkit', x - e, x + e, y - 0.014, y + 0.002, 0, out, ['top', 'back']); } for (let j = 1; j < nz; j++) K.box('roofkit', s0, s1, y - 0.011, y + 0.002, (out * j) / nz - e, (out * j) / nz + e, ['top', 'left', 'right']);
}
/** a metal entrance canopy on rods, lights in its soffit, bronze letters on the edge */
export function canopy(s: number, w: number, y: number, out: number, text?: string) {
  const h = 0.6; paint(BRONZE, 1); K.box('roofkit', s - w / 2, s + w / 2, y, y + h, 0, out, ['back', 'bottom'], 1, 0.85);
  paint([0.45, 0.42, 0.36], 0.8); K.poly('roofkit', [[s - w / 2, y - 0.012, 0], [s + w / 2, y - 0.012, 0], [s + w / 2, y - 0.012, out], [s - w / 2, y - 0.012, out]], [0, -1, 0]); // (clear of the edge moulding's own underside)
  if (L < 2) {
    const nl = Math.max(2, Math.round(w / 1.4)), lamps: P2[] = Array.from({ length: nl * 2 }, (_, i): P2 => [s - w / 2 + ((Math.floor(i / 2) + 0.5) * w) / nl, out * (i % 2 ? 0.75 : 0.25)]); soffit(s - w / 2, s + w / 2, y - 0.016, out, nl, 2, lamps);
    paint(BRONZE, 0.9); K.box('roofkit', s - w / 2 - 0.06, s + w / 2 + 0.06, y + h - 0.08, y + h, 0, out + 0.06, ['back']); K.box('roofkit', s - w / 2 - 0.06, s + w / 2 + 0.06, y, y + 0.07, 0, out + 0.06, ['back']);
    for (const q of [-0.42, 0.42]) K.bar('roofkit', [s + q * w, y + h, out - 0.2], [s + q * w, y + 3.2, 0.05], 0.05);
    for (const [c, d] of lamps) { const seg = L ? 12 : 24, dead = rnd() < 0.07, v = 0.8 + rnd() * 0.3, z = 0.88 + rnd() * 0.18; paint([0.3 * v, 0.22 * v, 0.1 * v], 1); K.lathe('roofkit', [c, y - 0.018, d], [0, -1, 0], [[0.175, 0], [0.175, 0.018], [0.142, 0.03]], seg, [false, false]); // a brass ring, then the glass, each a little other than the next
      if (dead) paint([0.17, 0.155, 0.125], 1); else paint([v, 0.86 * v * z, 0.62 * v * z * z], 1); K.lathe(dead ? 'roofkit' : 'globe', [c, y - 0.044, d], [0, -1, 0], [[0.142, 0], [0.134, 0.026], [0.108, 0.053], [0.066, 0.074], [0, 0.083]], seg, [false, false]); if (!dead) glowDisc(K, [c, y - 0.021, d], Math.min(0.68, w / nl / 2 - 0.03), 1.5 * v); }
  }
  if (text) { paint(GILT, 1); const lh = Math.min(0.3, (0.3 * (w - 0.5)) / lettersWidth(text, 0.3, 0.12)); letters(K, 'roofkit', text, s, y + 0.3 - lh / 2, out + 0.005, lh, 0.03, L ? 2 : 0, 0.12); }
  K.rgb = [1.25, w / 2, 0.15]; K.uvMap = (q, _y, d) => [Math.abs(q - s), 0.7 + Math.abs(d - out * 0.5) * (d < out * 0.5 ? 0.55 : 0.45)]; T.pavePool(K, s - w / 2 - 1.9, s + w / 2 + 1.9, 0.02, out * 0.5); T.pavePool(K, s - w / 2 - 1.9, s + w / 2 + 1.9, out * 0.5, out * 0.5 + 6); /* (faded out before it ends) */ K.rgb = null; K.uvMap = null; paint(null, 1);
}
/** four glazed bronze doors under a transom, set back in a marble-lined porch */
export function doors(s: number, w: number, g: number, top: number, clad: V3, m: MatKey, d = -1.1, open = false) {
  if (open) { openDoors(s, w, g, top, clad, m, d); return; }
  const n = 4, pw = w / n; paint(clad, 0.8);
  K.poly(m, [[s - w / 2, g - 0.6, 0], [s - w / 2, g - 0.6, d], [s - w / 2, top, d], [s - w / 2, top, 0]], [1, 0, 0], 0.6); K.poly(m, [[s + w / 2, g - 0.6, d], [s + w / 2, g - 0.6, 0], [s + w / 2, top, 0], [s + w / 2, top, d]], [-1, 0, 0], 0.6);
  paint([0.4, 0.38, 0.34], 0.7); K.poly('roofkit', [[s - w / 2, top, 0], [s - w / 2, top, d], [s + w / 2, top, d], [s + w / 2, top, 0]], [0, -1, 0]);
  terrazzo(s, w, g + 0.015, d); paint(null, 0.55); K.wall('stone', s - w / 2, s + w / 2, FOOT, g + 0.015, 0.02);
  K.rgb = T.shopRGB(true, 0.37, w / 2, 13, top - g); K.uvMap = (q, y) => [q - s, y - g]; K.wall('shopglass', s - w / 2 - 0.02, s + w / 2 + 0.02, g - 0.02, top + 0.02, d); K.rgb = null; K.uvMap = null;
  if (L === 2) return; paint(WORN, 0.8);
  for (let i = 0; i <= n; i++) { const a = s - w / 2 + i * pw; K.box('roofkit', a - 0.05, a + 0.05, g, top, d, d + 0.09, ['back', 'top', 'bottom']); }
  for (const y of [g + 0.02, g + 2.25, top - 0.12]) K.box('roofkit', s - w / 2, s + w / 2, y, y + 0.12, d, d + 0.08, ['back', 'left', 'right']);
  for (let i = 0; i < n; i++) { const a = s - w / 2 + i * pw; K.box('roofkit', a + 0.12, a + pw - 0.12, g + 1.02, g + 1.07, d + 0.06, d + 0.12, ['back', 'left', 'right']); }
}
/** the same porch with a room behind it: a clear way in the middle, 1.60 x 2.25 m, fixed glass at both sides and over it; interiors draws the leaves */
function openDoors(s: number, w: number, g: number, top: number, clad: V3, m: MatKey, d: number) {
  const O = 0.8, H = g + 2.25; paint(clad, 0.8);
  K.poly(m, [[s - w / 2, g - 0.6, 0], [s - w / 2, g - 0.6, d], [s - w / 2, top, d], [s - w / 2, top, 0]], [1, 0, 0], 0.6); K.poly(m, [[s + w / 2, g - 0.6, d], [s + w / 2, g - 0.6, 0], [s + w / 2, top, 0], [s + w / 2, top, d]], [-1, 0, 0], 0.6);
  paint([0.4, 0.38, 0.34], 0.7); K.poly('roofkit', [[s - w / 2, top, 0], [s - w / 2, top, d], [s + w / 2, top, d], [s + w / 2, top, 0]], [0, -1, 0]);
  terrazzo(s, w, g + 0.015, d); paint(null, 0.55); K.wall('stone', s - w / 2, s + w / 2, FOOT, g + 0.015, 0.02);
  for (const [a, b, y0, y1] of [[s - w / 2 - 0.02, s - O, g - 0.02, top + 0.02], [s + O, s + w / 2 + 0.02, g - 0.02, top + 0.02], [s - O, s + O, H, top + 0.02]]) { const c = (a + b) / 2; K.rgb = T.shopRGB(true, 0.37, (b - a) / 2, 8, y1 - y0); K.uvMap = (q, y) => [q - c, y - y0]; K.wall(L === 2 ? 'shopglass' : 'clearglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; }
  paint(WORN, 0.8);
  for (const a of [s - w / 2, s - O - 0.05, s + O + 0.05, s + w / 2]) K.box('roofkit', a - 0.05, a + 0.05, g, top, d - 0.05, d + 0.09, ['top', 'bottom']);
  K.box('roofkit', s - w / 2, s + w / 2, H, H + 0.12, d - 0.05, d + 0.08, ['left', 'right']); K.box('roofkit', s - w / 2, s + w / 2, top - 0.12, top, d - 0.05, d + 0.08, ['left', 'right']);
}
/** the lunch counter's way in (interiors' room in the Broadway front, bay 4, center 27.127 m along): on once that room is in the game */
const LUNCH_OPEN = false;
/** the clear way at the lunch counter's door (openDoors below), for the test that looks for holes: face, middle, width, height, how far back the doors stand */
export const LUNCH_WAY: BuildingSpec['ways'] = LUNCH_OPEN ? [{ face: 0, s: 54.25 / 2, w: 1.6, h: 2.25, d: 1.6 }] : undefined;
/** Mercy's three windows dressed in full, by front length and bay, with the scene each shows: the evening window by the Broadway corner, the
 *  roof beach and the trip either side of the 34th Street entrance nearest the square */
const BEST: Record<string, number> = { '54:2': 3, '121:19': 0, '121:17': 2 };
/** what one store's street floor says and how high it stands */
export interface Front { top: number; band: number; name: string | null; glyphs?: typeof GLYPHS_SLAB; letter: V3; h: number; canopy: string; store?: 'krumpettes'; /** the windows that carry the name over them (else every fourth) */ names?: number[] }
const OURS: Front = { top: Y.shop, band: Y.second, name: "MERCY'S", glyphs: GLYPHS_SLAB, letter: GILT, h: 0.62, canopy: "MERCY'S · HERALD SQUARE" };
/** the west parts' pale stone: the name in dark bronze close to the corner of Seventh and W 34th, where the city's photograph of 1983 to 1988 has it on both sides */
const WESTERN: Front = { ...OURS, letter: [0.045, 0.034, 0.026], h: 0.74 };
/** the red marble ground storey: plate-glass show windows in bronze, blank marble over them (the mezzanine was closed up), entrances */
export function showWindows(fr: Frame, len: number, bays: P2[], entrances: Map<number, 'arch' | 'plain'>, clad: V3, m: MatKey = 'limestone_smooth', S: Front = OURS) {
  const ground = (s: number) => { const p = K.w(s, 0, 0.5), q = T.groundAt(p[0], p[2]); return q === null ? 0 : q + 0.15 - fr.oy; }; let s0 = 0;
  // the slab courses over the windows: they start clear of the highest window head on this street
  const C0 = S.top < 5 ? S.top : Math.min(S.top - 1.2, Math.max(...bays.map((q) => ground(mid(q)))) + 3.68), C1 = (C0 + S.top) / 2, tone = (): V3 => { if (m !== POLISH) return clad; const v = 0.84 + rnd() * 0.32, w = 0.94 + rnd() * 0.12; return [clad[0] * v, clad[1] * v * w, clad[2] * v * w]; };
  // street dirt: splashed grey-brown for the first half meter over the sidewalk
  const dirty: V3 = m === POLISH ? [clad[0] * 0.45 + 0.22, clad[1] * 0.45 + 0.25, clad[2] * 0.45 + 0.3] : [clad[0] * 0.55, clad[1] * 0.53, clad[2] * 0.5];
  const solid = (a: number, b: number) => { if (b - a < 0.02) return; const g = ground((a + b) / 2), h = g + 0.5; paint(dirty, 1); K.wall(m, a, b, FOOT, h, 0, [0.6, 0.6, 1, 1]); paint(tone(), 0.95); K.wall(m, a, b, h, m === POLISH ? C0 : S.top, 0, [0.85, 0.85, 1.05, 1.05]); };
  bays.forEach(([a0, b0], i) => {
    const e = entrances.get(i), g = ground((a0 + b0) / 2), pier = 0.45, a = a0 + pier, b = b0 - pier, mid = (a + b) / 2; solid(s0, a); s0 = b;
    if (e) {
      const w = Math.min(b - a, 4.6), top = g + (e === 'arch' ? 3.3 : 3.2); solid(a, mid - w / 2); solid(mid + w / 2, b); paint(tone(), 0.92); K.wall(m, mid - w / 2, mid + w / 2, top, m === POLISH ? C0 : S.top);
      { const lunch = S === OURS && e === 'plain' && Math.abs(len - 54.25) < 0.1 && i === 4; doors(mid, w, g, top, clad, m, lunch ? -1.6 : -1.1, lunch && LUNCH_OPEN); } canopy(mid, e === 'arch' ? 5.3 : 6.4, g + 3.45, e === 'arch' ? 3.6 : 3.2, S.canopy); return;
    }
    const y0 = g + 0.55, y1 = g + 3.5, d = -0.16;
    paint(tone(), 0.95); K.wall(m, a, b, y1, m === POLISH ? C0 : S.top); paint(dirty, 1); K.wall(m, a, b, FOOT, y0, 0, [0.55, 0.55, 1, 1]);
    if (L < 2) {
      paint(BRONZE, 0.7); K.poly('roofkit', [[a, y0, d], [a, y0, 0], [b, y0, 0], [b, y0, d]], [0, 1, 0]); K.poly('roofkit', [[a, y1, 0], [a, y1, d], [b, y1, d], [b, y1, 0]], [0, -1, 0]); K.poly('roofkit', [[a, y0, 0], [a, y0, d], [a, y1, d], [a, y1, 0]], [1, 0, 0]); K.poly('roofkit', [[b, y0, d], [b, y0, 0], [b, y1, 0], [b, y1, d]], [-1, 0, 0]);
      const best = S.name === OURS.name ? BEST[`${Math.floor(len)}:${i}`] : undefined; paint(null, 1); windowSet({ k: K, s0: a, s1: b, y0, y1, d0: d - 0.02, d1: best === undefined ? SET_BACK : -2.05, lod: L, pick: best ?? (i * 7 + Math.round(len)) % 15, store: S.store, fine: best !== undefined }); paint(null, 1);
    }
    K.rgb = T.shopRGB(true, rnd(), (b - a) / 2, 5, y1 - y0); if (L < 2) K.rgb[0] += 2; /* the set is always there: nodes.ts */ K.uvMap = (s, y) => [s - mid, y - y0]; { const x = L === 2 ? 0.04 : 0; K.wall(L === 2 ? 'shopglass' : 'clearglass', a - x, b + x, y0 - x, y1 + x, L === 2 ? 0.015 : d + 0.005); } K.rgb = null; K.uvMap = null;
    if (L < 2) {
      // bronze frames, brown with age, rubbed brighter along the sill
      const F = 0.09; paint(WORN, 0.75); K.box('roofkit', a - F, b + F, y1, y1 + F, 0, 0.06, ['back'], 0.85, 0.6); K.box('roofkit', a - F, a, y0, y1, 0, 0.06, ['back', 'top', 'bottom'], 0.85, 1.05); K.box('roofkit', b, b + F, y0, y1, 0, 0.06, ['back', 'top', 'bottom'], 0.85, 1.05);
      paint([WORN[0] * 1.35, WORN[1] * 1.3, WORN[2] * 1.2], 0.9); K.box('roofkit', a - F, b + F, y0 - F, y0, 0, 0.1, ['back'], 1, 0.45); paint(WORN, 0.75);
      if (b - a > 3.6) K.box('roofkit', mid - 0.025, mid + 0.025, y0, y1, d, d + 0.05, ['back', 'top', 'bottom']);
      if (S.name && (S.names ? S.names.includes(i) : i % 4 === 2)) { paint(S.letter, 0.95); letters(K, 'roofkit', S.name, mid, y1 + 1.0, 0.02, S.h, 0.05, L ? 2 : 0, 0.05, S.glyphs); }
    }
    K.rgb = [1, (b - a) / 2, i % 5 === 1 ? 0.8 : 0]; K.uvMap = (s, _y, q) => [s - mid, q]; T.pavePool(K, a - 1.6, b + 1.6, 0.02, 3.6); K.rgb = null; K.uvMap = null;
  });
  solid(s0, len);
  if (m === POLISH) { // two courses of slabs, joints staggered, every slab its own tone and a little paler toward the sky
    const J = 0.011, z = 0.005, cuts = (odd: boolean) => [0, ...bays.flatMap(([a0, b0]) => { const q = (b0 - a0) / 4; return odd ? [a0 + q, a0 + 3 * q] : [a0, a0 + 2 * q]; }), len].filter((x, i, a) => i === 0 || x - a[i - 1] > 0.05);
    if (C0 < S.top) for (const [ya, yb, odd] of [[C0, C1, false], [C1, S.top, true]] as const) { const c = cuts(odd); for (let i = 0; i + 1 < c.length; i++) { paint(tone(), 1); K.wall(m, c[i], c[i + 1], ya, yb, 0, [0.9, 0.9, 1.08, 1.08]); if (L < 2 && i) { paint(JOINT, 1); K.wall('roofkit', c[i] - J, c[i] + J, ya, yb, z); } } }
    if (L < 2) { paint(JOINT, 1); if (C0 < S.top) for (const y of [C0, C1]) K.wall('roofkit', 0, len, y - J, y + J, z); bays.forEach(([a0], i) => { if (!entrances.has(i) && a0 > 0.1) K.wall('roofkit', a0 - J, a0 + J, FOOT, C0, z); }); }
  }
  paint(clad, 0.95); band(m, len, S.top, S.band, 0.32, { dent: 0.5 }); paint(null, 1);
}
/** evenly spaced bays between two pavilions: [start, end] of each */
export const spread = (from: number, to: number, w: number): P2[] => { const n = Math.max(1, Math.round((to - from) / w)), q = (to - from) / n; return Array.from({ length: n }, (_, i) => [from + i * q, from + (i + 1) * q] as P2); };
export const mid = (b: P2) => (b[0] + b[1]) / 2;

/** a corner pavilion's single windows with a pediment and a small balcony, and its striped arch */
function pavilion(p: P2, y: 'stone' | 'brick' | 'arch'): Group[] {
  const c = mid(p);
  if (y === 'arch') return [{ c, w: 1.9, n: 1, y0: Y.arcade + 1.0, y1: Y.entab - 1.0, arch: true }];
  return [{ c, w: 1.35, n: 1, y0: 0, y1: 0 }];
}
/** the 1902 front: `pav` the pavilions at its ends, `bays` between them; Broadway carries bay windows and pilasters */
function front1902(k: Kit, oy: number, lod: Lod, t: FacadeTools, a: P2, b: P2, o: { pav: P2[]; bays: P2[]; entrances: [number, 'arch' | 'plain'][]; broadway?: boolean; seed: number }) {
  begin(k, lod, t, o.seed); const { fr, L: len } = t.frameFor(a, b, oy); k.f = fr;
  showWindows(fr, len, [...o.pav.filter((p) => p[0] < 1), ...o.bays, ...o.pav.filter((p) => p[0] >= 1)], new Map(o.entrances), MARBLE, POLISH);
  const tri = (y0: number, y1: number, w = 0.66): Group[] => o.bays.map((q) => ({ c: mid(q), w: (q[1] - q[0]) * w, n: 3, y0, y1 })), one = (y0: number, y1: number): Group[] => o.pav.map((p) => ({ ...pavilion(p, 'stone')[0], y0, y1 }));
  // two storeys of banded grey stone
  paint(null, 0.95); storey('limestone', len, Y.second, Y.third, [...tri(Y.second + 0.7, Y.third - 0.8), ...one(Y.second + 0.7, Y.third - 0.8)], 0.38, { sill: 'limestone_smooth', mull: 'limestone_smooth' });
  storey('limestone', len, Y.third, Y.cornice1, [...tri(Y.third + 0.7, Y.cornice1 - 0.6), ...one(Y.third + 0.7, Y.cornice1 - 0.6)], 0.38, { sill: 'limestone_smooth', mull: 'limestone_smooth' });
  paint([0.72, 0.72, 0.72], 0.95); band('limestone_smooth', len, Y.cornice1, Y.brick, 0.95, { dent: 0.55 }); rail(len, Y.brick, 0.85); paint(null, 0.95);
  // red brick: three storeys and a shorter fourth
  const levels: [number, number][] = [[Y.brick, Y.b5], [Y.b5, Y.b6], [Y.b6, Y.b7], [Y.b7, Y.cornice2]];
  if (!o.broadway) {
    // on 34th the three middle storeys share one tall recess: dark metal spandrels between the windows
    const D = 0.34; const tall = o.bays.map((q): Group => ({ c: mid(q), w: (q[1] - q[0]) * 0.6, n: 3, y0: Y.brick + 0.9, y1: Y.b7 - 0.75 }));
    const top = o.bays.map((q): Group => ({ c: mid(q), w: (q[1] - q[0]) * 0.6, n: 3, y0: Y.b7 + 0.7, y1: Y.cornice2 - 0.75 }));
    T.wallWithHoles(K, 'brick', 0, len, Y.brick, Y.b7, L === 2 ? [] : [...tall.map(hole)]);
    for (const g of tall) { const h = hole(g); levels.slice(0, 3).forEach(([y0, y1], i) => {
      const w0 = i ? y0 + 0.55 : g.y0, w1 = i === 2 ? g.y1 : y1 - 0.45; dress({ ...g, y0: w0, y1: w1 }, 'brick', D, { mull: 'sash', noFoot: i > 0, noHead: i < 2 });
      if (i && L < 2) { const u = y0 - 0.45, v = y0 + 0.55; K.poly('brick', [[h.s0, u, 0], [h.s0, u, -D], [h.s0, v, -D], [h.s0, v, 0]], [1, 0, 0], [0.7, 0.4, 0.4, 0.7]); K.poly('brick', [[h.s1, u, -D], [h.s1, u, 0], [h.s1, v, 0], [h.s1, v, -D]], [-1, 0, 0], [0.4, 0.7, 0.7, 0.4]); paint(GREEN, 0.8); K.box('paint', h.s0, h.s1, y0 - 0.45, y0 + 0.55, -D, -D + 0.12, ['back', 'left', 'right'], 0.95, 0.6); paint(null, 0.95); }
      else if (i) { paint(GREEN, 0.8); K.wall('paint', h.s0, h.s1, y0 - 0.45, y0 + 0.55, 0.012); paint(null, 0.95); } }); }
    for (const p of o.pav) for (const [y0, y1] of levels.slice(0, 3)) { const c = mid(p), w = 1.35; flush(c, w, y0 + 0.9, y1 - 0.9); }
    storey('brick', len, Y.b7, Y.cornice2, [...top, ...o.pav.map((p): Group => ({ c: mid(p), w: 1.3, n: 1, y0: Y.b7 + 0.9, y1: Y.cornice2 - 0.9 }))], D, { sill: 'limestone_smooth', mull: 'limestone_smooth' });
  } else {
    // Broadway: seven three-sided bay windows, three storeys tall, between giant pilasters
    const x0 = o.bays[0][0], x1 = o.bays[o.bays.length - 1][1], D = 0.9;
    for (const [y0, y1] of levels) { const gs = o.pav.map((p): Group => ({ c: mid(p), w: 1.35, n: 1, y0: y0 + 0.9, y1: y1 - 0.9 }));
      T.wallWithHoles(K, 'brick', 0, x0, y0, y1, L === 2 ? [] : gs.filter((g) => g.c < x0).map(hole)); T.wallWithHoles(K, 'brick', x1, len, y0, y1, L === 2 ? [] : gs.filter((g) => g.c > x1).map(hole)); for (const g of gs) dress(g, 'brick', 0.34, { sill: 'limestone_smooth' }); }
    // the recess behind them: back wall, cheeks, floor and lintel
    K.grime = 0.7; K.poly('brick', [[x0, Y.brick, 0], [x0, Y.brick, -D], [x0, Y.cornice2, -D], [x0, Y.cornice2, 0]], [1, 0, 0]); K.poly('brick', [[x1, Y.brick, -D], [x1, Y.brick, 0], [x1, Y.cornice2, 0], [x1, Y.cornice2, -D]], [-1, 0, 0]);
    K.poly('limestone_smooth', [[x0, Y.cornice2, 0], [x0, Y.cornice2, -D], [x1, Y.cornice2, -D], [x1, Y.cornice2, 0]], [0, -1, 0], 0.4); K.poly('limestone_smooth', [[x0, Y.brick, -D], [x0, Y.brick, 0], [x1, Y.brick, 0], [x1, Y.brick, -D]], [0, 1, 0], 0.6);
    const topG = o.bays.map((q): Group => ({ c: mid(q), w: (q[1] - q[0]) * 0.56, n: 3, y0: Y.b7 + 0.7, y1: Y.cornice2 - 0.6 })), base = K.f; K.f = { ...base, ox: base.ox - base.nx * D, oz: base.oz - base.nz * D }; K.grime = 0.8;
    T.wallWithHoles(K, 'brick', x0, x1, Y.brick, Y.b7, []); T.wallWithHoles(K, 'brick', x0, x1, Y.b7, Y.cornice2, L === 2 ? [] : topG.map(hole)); for (const g of topG) dress(g, 'brick', 0.25, { mull: 'sash' }); K.f = base;
    for (const q of o.bays) bayWindow(mid(q), (q[1] - q[0]) * 0.72, -D, 0.35, [[Y.brick, Y.b5], [Y.b5, Y.b6], [Y.b6, Y.b7]]);
    for (const s of [...o.bays.map((q) => q[0]), x1]) pilaster(s, 1.05, Y.brick, Y.cornice2, 0.16, D);
  }
  // cornice and the iron balcony the arcade stands on
  paint([0.8, 0.8, 0.8], 0.95); band('limestone_smooth', len, Y.cornice2, Y.arcade, 1.15, { dent: 0.45 }); rail(len, Y.arcade, 1.05); paint(null, 1);
  if (L < 2) for (const p of o.pav) for (const q of [p[0] + 0.5, p[1] - 0.5]) scroll(q, Y.cornice2 - 1.7, Y.cornice2 + 0.1);
  // the arcade: tall arches, paired sashes under a lunette, a pier with a slim pilaster between
  const arches = o.bays.map((q): Group => ({ c: mid(q), w: Math.min(3.5, (q[1] - q[0]) * 0.6), n: 2, y0: Y.arcade + 0.7, y1: Y.entab - 0.75, arch: true })), pa = o.pav.flatMap((p) => pavilion(p, 'arch'));
  storey('limestone_smooth', len, Y.arcade, Y.entab, [...arches, ...pa].sort((p, q) => p.c - q.c), 0.6, { lit: 0.35 }); for (const g of arches) archRing(g, 'limestone_smooth', 0.4, 0.09);
  for (const s of [...o.bays.map((q) => q[0]), ...(o.bays.length ? [o.bays[o.bays.length - 1][1]] : [])]) { K.grime = 0.95; K.box('limestone_smooth', s - 0.42, s + 0.42, Y.arcade, Y.entab, 0, 0.17, ['back', 'top', 'bottom']); if (L < 2) K.box('limestone_smooth', s - 0.55, s + 0.55, Y.entab - 2.35, Y.entab - 2.0, 0, 0.28, ['back'], 0.95, 0.5); }
  if (L < 2) for (const p of o.pav) { // striped voussoirs: brick courses let into the stone round the pavilion's arch
    const g = pavilion(p, 'arch')[0]; for (let y = Y.arcade + 0.5; y < Y.entab - 0.4; y += 0.95) { K.grime = 0.95; const ys = g.y1 - g.w / 2, dy = y + 0.24 - ys, r = dy > 0 ? Math.sqrt(Math.max(0, (g.w / 2) ** 2 - dy * dy)) : g.w / 2, gap = (y + 0.47 < g.y0 || r === 0 ? 0 : r) + 0.12; for (const sd of [-1, 1]) { const u = g.c + sd * gap, v = sd < 0 ? p[0] + 0.12 : p[1] - 0.12; if ((v - u) * sd > 0.1) K.box('brick', Math.min(u, v), Math.max(u, v), y, y + 0.47, 0, 0.03, ['back']); } }
  }
  paint(null, 1); band('limestone_smooth', len, Y.entab, Y.balustrade, 1.0, { dent: 0.45 });
  balustrade(len, [0.4, ...o.bays.map((q) => q[0]), ...(o.bays.length ? [o.bays[o.bays.length - 1][1]] : []), len - 0.4], Y.balustrade, Y.rail, 0.55);
  // soot under the great cornices, down the piers
  if (L < 2) for (const s of [0.6, ...o.bays.map((q) => q[0])]) for (const [y1, h, st] of [[Y.cornice1, 5, 0.6], [Y.cornice2, 9, 0.75]] as const) { if (o.broadway && y1 === Y.cornice2 && s > 1) continue; K.rgb = [st, 1.4, (s * 0.37) % 1]; K.uvMap = (q, y) => [(q - s + 0.7) / 1.4, (y1 - y) / h]; K.wall('streak', Math.max(0, s - 0.7), s + 0.7, y1 - h, y1, 0.006); K.rgb = null; K.uvMap = null; }
}
/** a lone window on a wall already drawn solid (pavilion shafts): glass and a stone frame standing proud of the brick */
function flush(c: number, w: number, y0: number, y1: number) {
  K.rgb = T.glassRGB(rnd() < 0.25, rnd(), w / 2, rnd() < 0.4 ? (y1 - y0) * 0.5 : 99, y1 - y0); K.uvMap = (s, y) => [s - c, y - y0]; K.wall('glass', c - w / 2, c + w / 2, y0, y1, 0.012); K.rgb = null; K.uvMap = null;
  if (L === 2) return; const f = 0.22, p = 0.26; paint([0.75, 0.75, 0.76], 0.9); K.box('limestone_smooth', c - w / 2 - f, c - w / 2, y0, y1, 0, p, ['back', 'top', 'bottom']); K.box('limestone_smooth', c + w / 2, c + w / 2 + f, y0, y1, 0, p, ['back', 'top', 'bottom']);
  K.box('limestone_smooth', c - w / 2 - f - 0.1, c + w / 2 + f + 0.1, y1, y1 + 0.35, 0, p + 0.16, ['back'], 1, 0.45); K.box('limestone_smooth', c - w / 2 - f - 0.1, c + w / 2 + f + 0.1, y0 - 0.22, y0, 0, p + 0.12, ['back'], 1, 0.45); paint(null, 0.95);
}
function scroll(s: number, y0: number, y1: number) { paint([0.8, 0.8, 0.8], 0.85); K.box('limestone_smooth', s - 0.28, s + 0.28, (y0 + y1) / 2, y1, 0, 0.85, ['back', 'top'], 0.95, 0.5); K.box('limestone_smooth', s - 0.24, s + 0.24, y0, (y0 + y1) / 2, 0, 0.42, ['back', 'top'], 0.85, 0.5); paint(null, 0.95); }
/** a fluted giant pilaster on a pedestal under a leafy capital */
function pilaster(s: number, w: number, y0: number, y1: number, proj: number, depth: number) {
  const m: MatKey = 'limestone_smooth', a = s - w / 2, b = s + w / 2; paint(CREAM, 0.97);
  if (L === 2) { K.box(m, a, b, y0, y1, -depth, proj, ['back', 'top', 'bottom']); return; }
  K.box(m, a - 0.1, b + 0.1, y0, y0 + 1.5, -depth, proj + 0.12, ['back', 'bottom'], 0.95, 0.75); K.box(m, a, b, y0 + 1.5, y1 - 1.5, -depth, proj, ['back', 'top', 'bottom'], 1, 0.9);
  const n = L ? 3 : 5, fw = w / (n * 2 + 1); for (let i = 0; i < n; i++) { K.grime = 0.55; K.wall(m, a + fw * (i * 2 + 1), a + fw * (i * 2 + 2), y0 + 1.8, y1 - 1.75, proj + 0.004); }
  // the capital flares in three steps, volutes at its corners
  [[0.06, 1.5, 1.05], [0.17, 1.05, 0.55], [0.3, 0.55, 0.2]].forEach(([e, u, v], i) => { K.grime = 0.95 - i * 0.05; K.box(m, a - e, b + e, y1 - u, y1 - v, -depth, proj + e, ['back'], 1, 0.5); });
  if (!L) for (const x of [a - 0.1, b + 0.1]) K.lathe(m, [x, y1 - 0.42, proj + 0.1], [0, 0, 1], [[0, 0], [0.2, 0.02], [0.2, 0.2], [0.08, 0.26], [0, 0.26]], 10, [false, false]);
  K.grime = 1; K.box(m, a - 0.32, b + 0.32, y1 - 0.2, y1, -depth, proj + 0.34, ['back', 'top'], 1, 0.5); paint(null, 0.95);
}
/** a three-sided metal bay window standing out of the recess: sashes on all three sides, a panelled spandrel at each floor */
function bayWindow(c: number, w: number, d0: number, d1: number, levels: [number, number][]) {
  const side = Math.min(1.0, w * 0.24), P: P2[] = [[c - w / 2, d0], [c - w / 2 + side, d1], [c + w / 2 - side, d1], [c + w / 2, d0]], f0 = K.f;
  for (let i = 0; i < 3; i++) {
    const [s0, e0] = P[i], [s1, e1] = P[i + 1], len = Math.hypot(s1 - s0, e1 - e0), o = f0, u: P2 = [(s1 - s0) / len, (e1 - e0) / len];
    const tx = o.tx * u[0] + o.nx * u[1], tz = o.tz * u[0] + o.nz * u[1]; K.f = { ox: o.ox + o.tx * s0 + o.nx * e0, oy: o.oy, oz: o.oz + o.tz * s0 + o.nz * e0, tx, tz, nx: -tz, nz: tx };
    const n = i === 1 ? 2 : 1, m = i === 1 ? 0.14 : 0.13;
    for (const [y0, y1] of levels) {
      const a = y0 + 1.25, b = y1 - 0.35, pw = (len - m * (n + 1)) / n; paint(GREEN, 0.95);
      if (L < 2) K.box('paint', 0, len, y0, a, -0.1, 0, ['back', 'top', 'bottom', 'left', 'right'], 0.95, 0.75); else K.wall('paint', 0, len, y0, y1, 0);
      if (L < 2) { K.wall('paint', 0, len, b, y1, 0); for (let j = 0; j <= n; j++) K.box('paint', j * (pw + m), j * (pw + m) + m, a, b, -0.12, 0, ['back', 'top', 'bottom']); K.box('paint', 0.1, len - 0.1, y0 + 0.35, y0 + 0.95, 0, 0.035, ['back'], 1, 0.7); K.box('paint', -0.03, len + 0.03, a - 0.1, a, 0, 0.09, ['back', 'left', 'right'], 1, 0.4); }
      for (let j = 0; j < n; j++) { const s = m + j * (pw + m), q = s + pw / 2; K.rgb = T.glassRGB(rnd() < 0.35, rnd(), pw / 2, rnd() < 0.3 ? (b - a) * 0.6 : 99, b - a); K.uvMap = (x, y) => [x - q, y - a]; K.wall('glass', s, s + pw, a, b, L === 2 ? 0.012 : -0.1); K.rgb = null; K.uvMap = null; }
    }
  }
  K.f = f0; const y0 = levels[0][0], y1 = levels[levels.length - 1][1]; paint(GREEN, 0.9); K.poly('paint', [[P[3][0], y1, P[3][1]], [P[0][0], y1, P[0][1]], [P[1][0], y1, P[1][1]], [P[2][0], y1, P[2][1]]], [0, 1, 0]);
  if (L < 2) K.poly('paint', [[P[0][0], y0, P[0][1]], [P[3][0], y0, P[3][1]], [P[2][0], y0, P[2][1]], [P[1][0], y0, P[1][1]]], [0, -1, 0], 0.4); paint(null, 0.95);
}
/** the 34th St main entrance: red marble columns, a dentilled entablature, the bronze clock between two pairs of robed figures */
function grandEntrance(s: number, g: number) {
  if (L === 2) return; const m = POLISH, ST: MatKey = 'limestone_smooth', top = 6.0;
  for (const sd of [-1, 1]) { const c = s + sd * 3.35; paint(MARBLE, 0.95); K.box(m, c - 0.62, c + 0.62, FOOT, g + 0.9, 0, 1.15, ['back', 'bottom'], 0.9, 0.7); K.lathe(m, [c, g + 0.9, 0.6], [0, 1, 0], [[0.52, 0], [0.46, 0.18], [0.44, 0.3], [0.4, top - g - 1.55], [0.42, top - g - 1.45]], L ? 12 : 20, [false, false]); paint(CREAM, 0.95); K.box(ST, c - 0.58, c + 0.58, top - 0.55, top, 0.02, 1.18, ['back'], 1, 0.5); }
  paint(MARBLE, 1); K.box(m, s - 4.1, s + 4.1, top, top + 1.0, 0, 1.25, ['back', 'bottom'], 1, 0.8); K.poly(m, [[s - 4.1, top, 0], [s + 4.1, top, 0], [s + 4.1, top, 1.25], [s - 4.1, top, 1.25]], [0, -1, 0], 0.4);
  for (let q = s - 3.95; q < s + 3.9; q += L ? 0.6 : 0.34) K.box(m, q, q + (L ? 0.3 : 0.17), top + 1.0, top + 1.18, 0.9, 1.36, ['back', 'top']); K.box(m, s - 4.3, s + 4.3, top + 1.18, top + 1.42, 0, 1.55, ['back'], 1, 0.4);
  paint(GILT, 1); letters(K, 'roofkit', "MERCY'S", s, top + 0.2, 1.26, 0.62, 0.05, L ? 2 : 0, 0.08, GLYPHS_SLAB);
  // the clock
  const cy = top + 3.0; paint(BRONZE, 1); K.box('roofkit', s - 0.95, s + 0.95, top + 1.42, top + 1.85, 0.35, 1.3, ['back', 'bottom']); K.lathe('roofkit', [s, cy, 0.55], [0, 0, 1], [[1.12, 0], [1.15, 0.3], [0.98, 0.42], [0.96, 0.36]], L ? 16 : 28, [false, false]);
  paint([0.95, 0.9, 0.75], 1); K.lathe('globe', [s, cy, 0.9], [0, 0, 1], [[0.97, 0], [0, 0.005]], L ? 16 : 28, [false, false]);
  paint([0.02, 0.02, 0.02], 1); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); K.bar('roofkit', [s + x * 0.74, cy + y * 0.74, 0.92], [s + x * 0.88, cy + y * 0.88, 0.92], i % 3 ? 0.03 : 0.06); }
  K.bar('roofkit', [s, cy, 0.94], [s - 0.42, cy + 0.24, 0.94], 0.06); K.bar('roofkit', [s, cy, 0.95], [s + 0.5, cy + 0.6, 0.95], 0.04);
  // the figures: robed, one arm raised to the clock
  for (const sd of [-1, 1]) for (const [dx, h] of [[1.75, 2.5], [2.75, 2.3]]) {
    const x = s + sd * dx, y = top + 1.42, z = 0.85, q = h / 2.5; paint([0.7, 0.68, 0.64], 0.9);
    K.lathe(ST, [x, y, z], [0, 1, 0], [[0.36 * q, 0], [0.3 * q, 0.5 * q], [0.22 * q, 1.25 * q], [0.27 * q, 1.6 * q], [0.25 * q, 1.85 * q], [0.08 * q, 2.02 * q]], L ? 8 : 14, [false, false]); K.lathe(ST, [x, y + 2.0 * q, z], [0, 1, 0], [[0.07 * q, 0], [0.14 * q, 0.12 * q], [0.15 * q, 0.26 * q], [0.08 * q, 0.42 * q], [0, 0.45 * q]], L ? 6 : 12, [false, false]);
    K.bar(ST, [x - sd * 0.22 * q, y + 1.8 * q, z], [x - sd * 0.62 * q, y + 2.1 * q, z + 0.1], 0.11 * q); K.bar(ST, [x + sd * 0.24 * q, y + 1.8 * q, z], [x + sd * 0.36 * q, y + 1.1 * q, z + 0.12], 0.1 * q);
  }
  paint(null, 1);
}

// ---------------------------------------------------------------- the fronts
const P34E: [P2, P2] = [[-506, -923.47], [-384.77, -923.15]], P34W: [P2, P2] = [[-588.88, -923.69], [-506, -923.47]], PB: [P2, P2] = [[-372.27, -933.09], [-391.92, -983.66]];
const PCH: [P2, P2] = [[-385.01, -929.07], [-372.27, -933.09]], PRET: [P2, P2] = [[-384.77, -923.15], [-385.01, -929.07]], PN: [P2, P2][] = [[[-391.92, -983.66], [-397.67, -984]], [[-397.67, -984], [-506, -983.36]]];
const P7: [P2, P2] = [[-590.73, -977.13], [-590.7, -926.18]], P7C: [P2, P2] = [[-590.7, -926.18], [-588.88, -923.69]], P35W: [P2, P2] = [[-506, -983.36], [-572.99, -983.54]], PNOTCH: [P2, P2][] = [[[-572.99, -983.54], [-572.97, -976.99]], [[-572.97, -976.99], [-590.73, -977.13]]];
const Llen = ([a, b]: [P2, P2]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function east34(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const len = Llen(P34E), e = 6.2, bays = spread(6, len - e, 5.75), m = Math.floor(bays.length / 2);
  front1902(k, oy, lod, t, ...P34E, { pav: [[0, 6], [len - e, len]], bays, entrances: [[m + 1, 'arch'], [4, 'plain'], [bays.length - 1, 'plain']], seed: 3401 });
  begin(k, lod, t, 3402); const { fr } = t.frameFor(...P34E, oy); k.f = fr; const s = mid(bays[m]), p = k.w(s, 0, 0.5), q = t.groundAt(p[0], p[2]); grandEntrance(s, q === null ? 0 : q + 0.15 - oy);
  if (lod < 2) for (let i = 2; i < bays.length; i += 4) { const x = bays[i][0]; paint([0.5, 0.48, 0.42], 0.9); k.bar('roofkit', [x, Y.arcade + 0.4, 0.3], [x, Y.arcade + 4.6, 4.2], 0.09); } paint(null, 1); // flagpoles
}
function broadway(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const len = Llen(PB), e = 6.6; front1902(k, oy, lod, t, ...PB, { pav: [[0, e], [len - e, len]], bays: spread(e, len - e, 5.86), entrances: [[4, 'plain'], [8, 'plain']], broadway: true, seed: 1901 });
}
/** the wall over the corner building: plain banded brick, two great arches at the top */
function chamfer(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  for (const [q, arches] of [[PCH, 2], [PRET, 0]] as const) {
    begin(k, lod, t, 77 + arches); const { fr, L: len } = t.frameFor(q[0], q[1], oy); k.f = fr; const lo = FOOT;
    paint(null, 0.95); k.wall('brick', 0, len, lo, Y.cornice2, 0, [0.85, 0.85, 0.95, 0.95]);
    if (lod < 2) for (let y = 21; y < Y.cornice2 - 0.3; y += 1.2) { k.grime = 0.55; k.wall('brick', 0, len, y, y + 0.09, 0.004); } // the brick is laid in bands
    paint([0.8, 0.8, 0.8], 0.95); band('limestone_smooth', len, Y.cornice2, Y.arcade, 1.15, { dent: 0.45 }); rail(len, Y.arcade, 1.05); paint(null, 1);
    const gs: Group[] = arches ? [len * 0.27, len * 0.73].map((c) => ({ c, w: 3.9, n: 3, y0: Y.arcade + 0.7, y1: Y.entab - 0.5, arch: true })) : [];
    storey('limestone_smooth', len, Y.arcade, Y.entab, gs, 0.6); for (const g of gs) archRing(g, 'limestone_smooth', 0.45, 0.1);
    paint(null, 1); band('limestone_smooth', len, Y.entab, Y.balustrade, 1.0, { dent: 0.45 }); balustrade(len, [0.4, len / 2, len - 0.4], Y.balustrade, Y.rail, 0.55);
  }
}
/** 35th St: the back. Brick from the sidewalk up, freight doors on steel guides, vents where windows were */
function back35(k: Kit, oy: number, lod: Lod, t: FacadeTools, q: [P2, P2], o: { top: number; floors: number[]; seed: number; crown: boolean }) {
  begin(k, lod, t, o.seed); const { fr, L: len } = t.frameFor(q[0], q[1], oy); k.f = fr; const bays = spread(Math.min(1, len * 0.1), len - Math.min(1, len * 0.1), 5.9);
  const ground = (s: number) => { const p = k.w(s, 0, 0.5), g = t.groundAt(p[0], p[2]); return g === null ? 0 : g + 0.15 - oy; };
  const freight = bays.map((b, i) => ({ b, i, kind: len < 8 ? 2 : (i * 7 + o.seed) % 4 })), hs: Hole[] = [];
  for (const { b, kind } of freight) if (kind < 2) { const g = ground(mid(b)), w = Math.min(4.3, b[1] - b[0] - 1.1); hs.push({ s0: mid(b) - w / 2, s1: mid(b) + w / 2, y0: g + (kind ? 1.1 : 0), y1: g + 4.4, arch: false }); }
  paint(null, 0.8); t.wallWithHoles(k, 'brick', 0, len, FOOT, Y.second, lod === 2 ? [] : hs);
  hs.forEach((h, i) => {
    paint(null, 0.6); if (lod < 2) { const D = 0.5; k.poly('brick', [[h.s0, h.y0, 0], [h.s0, h.y0, -D], [h.s0, h.y1, -D], [h.s0, h.y1, 0]], [1, 0, 0], 0.5); k.poly('brick', [[h.s1, h.y0, -D], [h.s1, h.y0, 0], [h.s1, h.y1, 0], [h.s1, h.y1, -D]], [-1, 0, 0], 0.5); k.poly('brick', [[h.s0, h.y1, 0], [h.s0, h.y1, -D], [h.s1, h.y1, -D], [h.s1, h.y1, 0]], [0, -1, 0], 0.35); k.poly('stone', [[h.s0, h.y0, -D], [h.s0, h.y0, 0.05], [h.s1, h.y0, 0.05], [h.s1, h.y0, -D]], [0, 1, 0], 0.55); }
    k.grime = 0.8; if (lod === 2) { const c = k.col; k.col = [0.16, 0.16, 0.155]; k.wall('roofkit', h.s0, h.s1, h.y0, h.y1, 0.012); k.col = c; } else k.wall('gate', h.s0, h.s1, h.y0, h.y1, -0.48);
    if (lod < 2) { paint(null, 0.8); k.box('iron', h.s0 - 0.12, h.s0, h.y0 - 0.2, h.y1, 0, 0.05, ['back']); k.box('iron', h.s1, h.s1 + 0.12, h.y0 - 0.2, h.y1, 0, 0.05, ['back']); k.box('iron', h.s0 - 0.12, h.s1 + 0.12, h.y1, h.y1 + 0.3, 0, 0.06, ['back']); if (i % 3 === 0) { paint([1, 0.8, 0.5], 1); k.lathe('globe', [mid([h.s0, h.s1]), h.y1 + 0.75, 0.35], [0, 1, 0], [[0, -0.12], [0.11, 0], [0, 0.12]], 8, [false, false]); paint(null, 0.8); k.bar('iron', [mid([h.s0, h.s1]), h.y1 + 0.9, 0.35], [mid([h.s0, h.s1]), h.y1 + 1.0, 0], 0.04); } }
  });
  const fl = [Y.second, ...o.floors];
  for (let i = 0; i + 1 < fl.length; i++) {
    const [y0, y1] = [fl[i], fl[i + 1]], gs: Group[] = [], vents: Group[] = [];
    for (const b of bays) { const g: Group = { c: mid(b), w: (b[1] - b[0]) * 0.56, n: 2, y0: y0 + 1.0, y1: y1 - 0.8 }; (rnd() < 0.28 ? vents : gs).push(g); }
    paint(null, 0.88); T.wallWithHoles(k, 'brick', 0, len, y0, y1, lod === 2 ? [] : gs.map(hole)); for (const g of gs) dress(g, 'brick', 0.22, { sill: 'stone', lit: 0.18, blinds: 0.6 });
    for (const g of vents) { paint([0.2, 0.2, 0.19], 0.8); k.wall('paint', g.c - g.w / 2, g.c + g.w / 2, g.y0, g.y1, 0.012); if (lod < 2) for (let y = g.y0 + 0.15; y < g.y1 - 0.1; y += lod ? 0.6 : 0.24) k.box('paint', g.c - g.w / 2, g.c + g.w / 2, y, y + (lod ? 0.3 : 0.12), 0.012, 0.07, ['back', 'left', 'right', 'top'], 1, 0.4); }
  }
  paint(null, 0.9); if (o.crown) { band('limestone_smooth', len, Y.entab, Y.balustrade, 0.8); k.box('limestone_smooth', 0, len, Y.balustrade, Y.rail, -0.35, 0.05, ['bottom']); } else { k.box('limestone_smooth', 0, len, o.top - 0.3, o.top, -0.4, 0.12, ['bottom']); }
}
const WEST = [16.9, 21.8, 26.7, 31.5, 36.4, 41.3, 46.2, 51.1, 55.9, 60.4];
/** The store's two newer parts, after photographs: L. Knight's color view up Seventh, 1977; the city's tax photograph of block 810 lot 1, 1983 to 1988; the National Register's photo 5,
 *  1977 (W 34th); the library's view of the whole new building, 1931 (docs/refs/exteriors.md). 1931, all of Seventh and the first four bays of W 34th: light gray stone from the sidewalk up,
 *  giant piers, two strips of windows a bay with dark green metal between the floors, ledges at the fourth and tenth floors. 1924, from there to the store of 1902: a pale stone base with three
 *  great bays over the entrances, dark red brick above */
const ASHLAR: V3 = [0.86, 0.87, 0.92], PIERS: V3 = [0.92, 0.93, 0.98], METALGREEN: V3 = [0.032, 0.048, 0.04], LSM: MatKey = 'limestone_smooth';
/** window strips running past several floors: one tall opening each, the floors' panes in it, dark metal between them */
function strips(from: number, to: number, y0: number, floors: number[], cs: number[], w: number, n: number, depth: number, mull: MatKey, stone: V3) {
  const top = floors[floors.length - 1], a = floors[0] + 0.5, b = top - 0.55; paint(stone, 0.96); T.wallWithHoles(K, LSM, from, to, y0, top, L === 2 ? [] : cs.map((c) => ({ s0: c - w / 2, s1: c + w / 2, y0: a, y1: b, arch: false })), 0);
  for (const c of cs) {
    if (L < 2) { const s0 = c - w / 2, s1 = c + w / 2; paint(stone, 0.7); K.poly(LSM, [[s0, a, -depth], [s0, a, 0], [s1, a, 0], [s1, a, -depth]], [0, 1, 0]); K.poly(LSM, [[s0, b, 0], [s0, b, -depth], [s1, b, -depth], [s1, b, 0]], [0, -1, 0], 0.35); }
    for (let f = 0; f + 1 < floors.length; f++) {
      const g0 = f ? floors[f] + 0.42 : a, g1 = f + 2 < floors.length ? floors[f + 1] - 0.62 : b, d = L === 2 ? 0.012 : -depth; paint(stone, 0.9); dress({ c, w, n, y0: g0, y1: g1 }, LSM, depth, { mull, sill: null, lit: 0.2, blinds: 0.25, noFoot: true, noHead: true });
      if (g1 < b) { const h1 = floors[f + 1] + 0.42; paint(METALGREEN, 0.9); K.wall('paint', c - w / 2, c + w / 2, g1 - 0.08, h1 + 0.24, d + 0.03); if (L < 2) { paint(stone, 0.7); for (const e of [-1, 1]) { const s = c + (e * w) / 2, q: V3[] = [[s, g1, 0], [s, g1, -depth], [s, h1, -depth], [s, h1, 0]]; K.poly(LSM, e < 0 ? q : [...q].reverse(), [-e, 0, 0], 0.6); } paint([0.055, 0.075, 0.062], 1); const pw = w / n; for (let i = 0; i < n; i++) K.wall('paint', c - w / 2 + i * pw + 0.16, c - w / 2 + (i + 1) * pw - 0.16, g1 + 0.25, h1 - 0.25, d + 0.036); } }
    }
  }
}
const singles = (from: number, to: number, ys: number[], w: number, m: MatKey, c: V3 | null, sill: MatKey | null = null, top = 0.9) => { for (let i = 0; i + 1 < ys.length; i++) { paint(c, 0.95); storey(m, to, ys[i], ys[i + 1], [{ c: (from + to) / 2, w, n: 1, y0: ys[i] + 1.1, y1: ys[i + 1] - top }], 0.24, { sill, lit: 0.2 }, 0, from); } };
/** forty years of soot and rain on pale stone: runs from under a ledge at `y`, each its own length and strength, thickest beside the piers; and blocks that were cut out and replaced */
export function runs(from: number, to: number, y: number, len: number, d: number, str = 0.6) {
  // no two alike: here a hand's breadth, there two meters, most of them short, one in eight long, and clean stretches between
  if (L === 2) return; for (let s = from + rnd() * 1.4; s < to - 0.15; s += 0.15 + (rnd() < 0.3 ? 1.5 + rnd() * 3.5 : rnd() * (L ? 1.3 : 0.9))) { const w = Math.min(to - s, 0.12 + rnd() ** 1.8 * 1.9), h = len * (rnd() < 0.13 ? 0.7 + rnd() * 0.5 : 0.08 + rnd() ** 1.6 * 0.5), a = s; for (let q = 0; q < 2; q++) { const l = q ? h * (0.35 + rnd() * 0.3) : h, e = d + q * 0.003; K.rgb = [Math.min(1.6, str * (1.3 + rnd() * 0.7)), w, rnd()]; K.uvMap = (x, v) => [(x - a) / w, (y - v) / l]; K.wall('streak', a, a + w, y - l, y, e); } } K.rgb = null; K.uvMap = null;
}
function patches(from: number, to: number, y0: number, y1: number, n: number, /** half the width of the windows down the middle, to stay clear of */ clear = 0, d = 0.004) { if (L === 2) return; for (let i = 0; i < n; i++) { const w = 0.7 + Math.floor(rnd() * 3) * 0.35, half = (to - from) / 2 - clear, side = clear ? Math.floor(rnd() * 2) : 0, room = (clear ? half : to - from) - w, s = from + (side ? half + 2 * clear : 0) + rnd() * Math.max(0, room), y = y0 + Math.floor((rnd() * (y1 - y0 - 0.5)) / 0.5) * 0.5, v = rnd() < 0.6 ? 0.82 + rnd() * 0.08 : 1.05 + rnd() * 0.05; if (room < 0) continue; paint([ASHLAR[0] * v, ASHLAR[1] * v * 0.99, ASHLAR[2] * v * 0.96], 1); K.wall(LSM, s, s + w, y + 0.012, y + 0.488, d); } }
/** a stretch of the 1931 front: `ends` the plain strips either side, `n` great bays between */
function front1931(from: number, to: number, ends: [number, number], n: number) {
  const A = from + ends[0], B = to - ends[1], b = (B - A) / n, bays = Array.from({ length: n }, (_, i) => A + (i + 0.5) * b), cs = bays.flatMap((c) => [c - b * 0.215, c + b * 0.215]), w = b * 0.355;
  const base = [Y.second, 10.2, 13.4], shaft = WEST.slice(0, 7), upper = [46.9, 51.1, 55.6];
  strips(A, B, Y.second, base, cs, w, 2, 0.45, LSM, ASHLAR); paint(ASHLAR, 0.92); storey(LSM, B, 13.4, Y.cornice1, cs.map((c) => ({ c, w, n: 2, y0: 14.0, y1: 15.7 })), 0.6, { sill: null, mull: LSM }, 0, A);
  strips(A, B, Y.brick, shaft, cs, w, 2, 0.4, 'paint', ASHLAR); paint(ASHLAR, 0.95); K.wall(LSM, A, B, 46.2, 46.9); strips(A, B, 46.9, upper, cs, w, 2, 0.4, 'paint', ASHLAR);
  paint(ASHLAR, 0.97); storey(LSM, B, 55.6, 60.4, bays.flatMap((c) => [-0.3, -0.12, 0.12, 0.3].map((q) => ({ c: c + q * b, w: 0.8, n: 1, y0: 57.4, y1: 59.1 }))), 0.25, { sill: null }, 0, A);
  for (const [a, z] of [[from, A], [B, to]]) if (z - a > 0.05) { singles(a, z, [Y.second, 10.2, 13.4, Y.cornice1], 1.1, LSM, ASHLAR); singles(a, z, [...WEST], 1.1, LSM, ASHLAR); }
  if (L < 2) {
    const post = (s: number, hw: number, y0: number, y1: number, p: number) => { paint(PIERS, 1); K.box(LSM, s - hw, s + hw, y0, y1, 0, p, ['back', 'bottom', 'top'], 1, 0.8); }; for (let i = 0; i <= n; i++) { const s = A + i * b; post(s, b * 0.075, Y.second, Y.cornice1, 0.28); post(s, b * 0.06, Y.brick, 56.2, 0.2); }
    for (const c of bays) { post(c, 0.16, Y.second, 13.4, 0.1); post(c, 0.17, Y.brick, 55.6, 0.12); K.lathe(LSM, [c, 13.85, 0.02], [0, 0, 1], [[0, 0.2], [0.2, 0.2], [0.42, 0.06], [0.46, 0]], L ? 10 : 18, [false, false]); } // the carved scroll over the bay's middle
    for (const s of [...bays.map((c) => c - b / 2), B]) { K.rgb = [0.5 + rnd() * 0.3, 1, rnd()]; K.uvMap = (x, y) => [x - s + 0.5, (55.4 - y) / 14]; K.wall('streak', s - b * 0.06, s + b * 0.06, 41.4, 55.4, 0.206); K.rgb = null; K.uvMap = null; }
    paint(PIERS, 1); for (let s = from + 0.4; s < to; s += L ? 1.6 : 0.8) K.box(LSM, s - 0.2, s + 0.2, 55.65, 56.2, 0, 0.3, ['back', 'bottom'], 1, 0.6); // the carved edge
    K.box(LSM, from, to, 46.35, 46.75, 0, 0.3, ['back'], 1, 0.4); K.box(LSM, from, to, 56.2, 56.45, 0, 0.36, ['back'], 1, 0.4);
    for (const s of Array.from({ length: n + 1 }, (_, i) => A + i * b)) { runs(s - b * 0.07, s + b * 0.07, Y.cornice1, 6, 0.288, 0.8); runs(s - b * 0.055, s + b * 0.055, 46.3, 12, 0.208, 0.8); }
    for (const [a, z] of [[from, A], [B, to]]) if (z - a > 0.05) { for (const y of WEST.slice(0, -1)) if (rnd() < 0.55) runs((a + z) / 2 - 0.7, (a + z) / 2 + 0.7, y + 1.08, 0.8 + rnd() * 3.4, 0.006, 0.5 + rnd() * 0.5); runs(a, z, Y.cornice1, 5, 0.006); runs(a, z, 46.3, 9, 0.006); runs(a, z, 59.8, 6, 0.006); patches(a, z, Y.brick, 59, L ? 5 : 12, 0.75); patches(a, z, 7, 15.5, 5, 0.75); } runs(A, B, 59.8, 1.8, 0.006, 0.8);
  }
}
/** a stretch of the 1924 front on W 34th: from the west a bay, a slit strip, the three great bays, the plain end */
const B24 = [38, 42, 72];
function front1924(from: number, to: number) {
  const [a, b, c] = B24, great = [0, 1, 2].map((i) => b + ((i + 0.5) * (c - b)) / 3), tall = (cs: number[], w: number, x0: number, x1: number) => { strips(x0, x1, Y.second, [Y.second, 10.0, 13.1], cs, w, 3, 0.5, LSM, CREAM); paint(CREAM, 0.95); storey(LSM, x1, 13.1, Y.cornice1, cs.map((s) => ({ c: s, w: w * 1.02, n: 4, y0: 13.75, y1: 15.6 })), 0.5, { sill: null, mull: LSM }, 0, x0); };
  tall([(from + a) / 2], 4.6, from, a); singles(a, b, [Y.second, 9.9, 13.0, Y.cornice1], 0.6, LSM, CREAM); tall(great, 6.4, b, c);
  paint(CREAM, 0.95); storey(LSM, to, Y.second, Y.cornice1, [], 0.2, {}, 0, c); if (L < 2) for (const [y0, y1] of [[7.6, 9.5], [11.2, 13.9]]) { const s = c + 7.4; paint([0.03, 0.03, 0.032], 1); K.wall('paint', s - 0.75, s + 0.75, y0, y1, 0.01); paint([0.2, 0.2, 0.2], 1); for (let q = -3; q < 6; q++) for (const e of [-1, 1]) { const u0 = Math.max(0, -q * 0.4), u1 = Math.min(1.5, y1 - y0 - q * 0.4); if (u1 - u0 > 0.1 && !L) K.bar('paint', [s - e * 0.75 + e * u0, y0 + q * 0.4 + u0, 0.02], [s - e * 0.75 + e * u1, y0 + q * 0.4 + u1, 0.02], 0.02); } } // two windows behind diamond grilles
  if (L < 2) { paint([0.93, 0.91, 0.87], 1); for (let i = 0; i <= 3; i++) K.box(LSM, b + i * 10 - 0.75, b + i * 10 + 0.75, Y.second, Y.cornice1, 0, 0.3, ['back', 'bottom', 'top'], 1, 0.8); for (const s of great) for (const q of [-1.1, 1.1]) K.lathe(LSM, [s + q, 13.35, 0], [0, 0, 1], [[0.24, 0], [0.24, 0.06], [0.1, 0.1], [0, 0.07]], L ? 8 : 14, [false, false]); }
  runs(from, a, Y.cornice1, 5, 0.006, 0.7); runs(a, b, Y.cornice1, 8, 0.006, 0.8); runs(c + 0.8, to, Y.cornice1, 8, 0.006, 0.8); for (let i = 0; i <= 3; i++) runs(b + i * 10 - 0.7, b + i * 10 + 0.7, Y.cornice1, 8, 0.306, 0.8); runs(from, to, 60, 9, 0.006, 0.5); patches(a, b, 7, 15.5, 4, 0.5); patches(c + 1, c + 6.4, 7, 15.5, 5); patches(c + 8.4, to, 7, 15.5, 2);
  for (let i = 0; i + 1 < WEST.length; i++) { const y0 = WEST[i], y1 = WEST[i + 1]; paint([0.48, 0.43, 0.46], 0.94); storey('brick', to, y0, y1, [...[(from + a) / 2].map((s) => ({ c: s, w: 4.2, n: 3, y0: y0 + 0.95, y1: y1 - 0.75 })), { c: (a + b) / 2, w: 0.8, n: 1, y0: y0 + 1.3, y1: y1 - 1.1 }, ...great.map((s) => ({ c: s, w: 6.0, n: 4, y0: y0 + 0.95, y1: y1 - 0.75 })), { c: c + 3.4, w: 3.2, n: 2, y0: y0 + 0.95, y1: y1 - 0.75 }, { c: c + 8, w: 0.9, n: 1, y0: y0 + 1.3, y1: y1 - 1.1 }], 0.3, { mull: 'paint', sill: LSM }, 0, from); }
  if (L < 2) { paint([0.47, 0.42, 0.45], 1); for (const s of [from + 0.5, a, b, b + 10, b + 20, c, to - 0.5]) K.box('brick', s - 0.45, s + 0.45, Y.brick, 60.4, 0, 0.16, ['back', 'bottom', 'top']); }
}
/** round every entrance a deep bronze surround, a carved head, a pair of lamps; along the wall a foot of dark stone (the National Register's photo 5) */
function portals(fr: Frame, bays: P2[], at: number[]) {
  if (L === 2) return; const ground = (s: number) => { const p = K.w(s, 0, 0.5), q = T.groundAt(p[0], p[2]); return q === null ? 0 : q + 0.15 - fr.oy; };
  bays.forEach(([a, b], i) => { const m = (a + b) / 2, g = ground(m); if (!at.includes(i)) return; const w = Math.min(b - a - 0.9, 4.6) / 2, h = g + 3.25;
    paint(BRONZE, 1); for (const e of [-1, 1]) { const s = m + e * (w + 0.16); K.box('roofkit', s - 0.17, s + 0.17, g - 0.4, h + 0.3, 0, 0.3, ['back', 'bottom'], 1, 0.8); paint([0.2, 0.15, 0.085], 1); K.box('roofkit', s - 0.07, s + 0.07, g + 0.3, h, 0.3, 0.34, ['back'], 1, 0.8); paint(BRONZE, 1); }
    K.box('roofkit', m - w - 0.33, m + w + 0.33, h, h + 0.3, 0, 0.34, ['back'], 1, 0.6);
    for (const e of [-1, 1]) { const s = m + e * (w + 0.95); paint(BRONZE, 1); K.box('roofkit', s - 0.05, s + 0.05, g + 2.2, g + 2.75, 0, 0.2, ['back']); paint([1, 0.84, 0.58], 1); K.box('globe', s - 0.13, s + 0.13, g + 2.25, g + 2.8, 0.2, 0.44, ['top', 'bottom']); paint(BRONZE, 1); K.box('roofkit', s - 0.17, s + 0.17, g + 2.8, g + 2.88, 0.16, 0.48, []); K.box('roofkit', s - 0.17, s + 0.17, g + 2.17, g + 2.25, 0.16, 0.48, []); }
    // the searchlights that stood on the canopies
    paint([0.05, 0.05, 0.052], 1); for (const e of [-0.55, 0.55]) { K.lathe('roofkit', [m + e * w, g + 4.75, 2.3], [0, 0.25, 1], [[0, -0.3], [0.3, -0.25], [0.36, 0.22], [0.31, 0.22], [0.29, 0.12], [0, 0.14]], L ? 10 : 18, [false, false]); K.bar('roofkit', [m + e * w, g + 4.05, 2.3], [m + e * w, g + 4.5, 2.3], 0.05); } });
  paint(null, 1);
}
function west(k: Kit, oy: number, lod: Lod, t: FacadeTools, q: [P2, P2], seed: number) {
  begin(k, lod, t, seed); const { fr, L: len } = t.frameFor(q[0], q[1], oy); k.f = fr; const on34 = len > 70, small = len < 6, cut = on34 ? 31 : len;
  if (small) { paint(ASHLAR, 0.93); k.wall(LSM, 0, len, Y.second, 60.4); paint([0.72, 0.715, 0.735], 0.93); k.wall(LSM, 0, len, FOOT, Y.second, 0, [0.6, 0.6, 1, 1]); for (const [y, h] of [[60, 9], [46.3, 10], [Y.cornice1, 7], [Y.shop, 3]]) runs(0.1, len - 0.1, y, h, 0.006, 0.7); patches(0.1, len - 0.1, Y.brick, 59, 8); }
  else {
    const ends: [number, number] = on34 ? [4.2, 4] : [4.6, 4.6], n = on34 ? 4 : 7, b = (cut - ends[0] - ends[1]) / n, own: P2[] = [[0.2, ends[0]], ...Array.from({ length: n }, (_, i): P2 => [ends[0] + i * b, ends[0] + (i + 1) * b]), [cut - ends[1], cut - 0.2]], // (show windows right up to the corner, as the photograph has them)
      at = on34 ? [1, 6, 7, 8, 9] : [1, 4, 7], older: P2[] = on34 ? [[32.2, 37.4], [43.5, 50.5], [53.5, 60.5], [63.5, 70.5]] : [];
    showWindows(fr, len, [...own, ...older], new Map(at.map((i) => [i, on34 && i > 6 ? 'arch' : 'plain'])), [0.72, 0.715, 0.735], LSM, { ...WESTERN, names: on34 ? [0, 3] : [8, 3] }); runs(0, len, Y.shop, 2.6, 0.006, 0.7); patches(0, len, 5.5, 6.2, L ? 5 : 11); portals(fr, [...own, ...older], at); front1931(0, cut, ends, n); if (on34) front1924(cut, len);
  }
  paint(ASHLAR, 0.95); k.col = ASHLAR; band(LSM, len, Y.cornice1, Y.brick, 0.45); paint(ASHLAR, 0.95); band(LSM, len, 59.9, 60.8, 0.4); k.box(LSM, 0, len, 60.8, 61.5, -0.35, 0.05, ['bottom']); paint(null, 1);
}
/** the steps above the 13th floor, grey paint over brick. [x0, x1, z0, z1, from, to] as the survey measured them */
export const STEPS: [number, number, number, number, number, number][] = [[-589, -561, -976, -924, 60.8, 68.6], [-587, -506, -975, -926.5, 60.8, 77.0], [-585, -506, -973, -928, 77.0, 88.8], [-553, -506, -966, -932, 88.8, 94.0], [-579, -548, -974, -957, 88.8, 97.6]];
function steps(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  STEPS.forEach(([x0, x1, z0, z1, y0, y1], j) => {
    const F: [P2, P2][] = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]], n = Math.max(1, Math.round((y1 - y0) / 4.1)), h = (y1 - y0) / n;
    F.forEach((q, fi) => {
      begin(k, lod, t, 900 + j * 7 + fi); const { fr, L: len } = t.frameFor(q[0], q[1], oy); k.f = fr; const bays = spread(1, len - 1, 5.85), blank = fi === 1 && j > 0; // (the two lift shafts on the Herald Square side)
      for (let i = 0; i < n; i++) { const a = y0 + i * h; paint(null, 0.9); storey('brick_paint', len, a, a + h, bays.filter((b) => !blank || !shaft(len, mid(b))).map((b) => ({ c: mid(b), w: (b[1] - b[0]) * 0.42, n: 2, y0: a + 0.95, y1: a + h - 0.75 })), 0.2, { sill: lod ? null : 'stone' }); }
      if (blank && j < 3) for (const c of [len * 0.3, len * 0.7]) { paint(null, 1); k.box('brick_paint', c - 4, c + 4, y0, y1, 0, 0.5, ['back', 'bottom', 'top']); if (lod < 2 && j === 2) { paint([0.5, 0.48, 0.42], 1); [..."MERCY'S"].filter((ch) => ch !== "'").forEach((ch, i) => letters(k, 'paint', ch, c, 87.4 - i * 3.1, 0.51, 2.3, 0.02, 2)); } }
      paint(null, 0.9); k.box('brick_paint', 0, len, y1 - 0.05, y1 + 0.95, -0.35, 0, ['bottom']); k.box('stone', -0.05, len + 0.05, y1 + 0.95, y1 + 1.12, -0.42, 0.1, ['bottom']);
      if (lod < 2) { paint(null, 0.95); for (const s of [0.4, ...bays.map((b) => b[1])]) k.box('brick_paint', Math.max(0, s - 0.4), Math.min(len, s + 0.4), y0, y1 + 0.95, 0, 0.16, ['back', 'bottom'], 1, 0.8); runs(0, len, y1 - 0.1, h * 1.6, 0.006, 0.8); }
    });
    paint(null, 0.8); k.worldPoly('roof', [[x0, oy + y1 - 0.02, z1], [x1, oy + y1 - 0.02, z1], [x1, oy + y1 - 0.02, z0], [x0, oy + y1 - 0.02, z0]], [0, 1, 0]);
  });
  tanks(k, oy, lod);
}
/** two wooden water tanks and their steel legs on the highest steps */
function tanks(k: Kit, oy: number, lod: Lod) {
  for (const [x, z, y] of [[-566, -965, 97.6], [-558, -938, 88.8], [-520, -949, 94]] as V3[]) {
    k.f = { ox: x, oy, oz: z, tx: 1, tz: 0, nx: 0, nz: 1 }; k.resetState(); k.col = [0.07, 0.065, 0.06]; for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) k.bar('iron', [a, y - 0.5, b], [a, y + 2.4, b], 0.16); k.box('roofkit', -1.8, 1.8, y + 2.3, y + 2.5, -1.8, 1.8, []);
    k.col = [0.15, 0.105, 0.07]; k.lathe('roofkit', [0, y + 2.5, 0], [0, 1, 0], [[1.95, 0], [1.85, 3.9]], lod ? 12 : 24, [false, false]); k.col = [0.1, 0.085, 0.07]; k.lathe('roofkit', [0, y + 6.35, 0], [0, 1, 0], [[2.1, 0], [0, 1.25]], lod ? 12 : 24, [false, false]); if (!lod) { k.col = [0.05, 0.05, 0.05]; for (const q of [0.4, 1.1, 1.9, 2.8, 3.6]) k.lathe('roofkit', [0, y + 2.5 + q, 0], [0, 1, 0], [[1.97 - q * 0.026, 0], [1.97 - q * 0.026, 0.05]], 24, [false, false]); }
  }
  k.resetState();
}
/** the steps past 260 m: plain pale walls with their windows drawn in the shader, the two lift shafts, the roofs */
function stepsFar(k: Kit, oy: number, t: FacadeTools) {
  const wall: V3 = [0.33, 0.3, 0.26], far = farOnly(k, wall);
  STEPS.forEach(([x0, x1, z0, z1, y0, y1], j) => {
    const F: [P2, P2][] = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]], rows = Math.max(1, Math.round((y1 - y0) / 4.1));
    F.forEach((q, fi) => { const { fr, L } = t.frameFor(q[0], q[1], oy); k.f = fr; k.resetState(); k.col = wall; k.grime = 0.9; far.windows(1, L - 1, y0, y1, rows, Math.max(1, Math.round((L - 2) / 2.9)), false); k.wall('stone', 0, 1, y0, y1, 0); k.wall('stone', L - 1, L, y0, y1, 0); if (fi === 1 && j > 0 && j < 3) for (const c of [L * 0.3, L * 0.7]) k.box('stone', c - 4, c + 4, y0, y1, 0, 0.5, ['back', 'bottom']); });
    farFlat(k, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], oy + y1);
  });
}
const shaft = (len: number, s: number) => Math.abs(s - len * 0.3) < 5 || Math.abs(s - len * 0.7) < 5;
/** the 1910 storey behind the balustrade, and the lit roof sign over Herald Square */
export const ATTIC: P2[] = [[-506, -926.8], [-388.2, -926.6], [-388.4, -932.1], [-376.6, -935.8], [-394.6, -980.2], [-506, -979.8]];
function attic(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  ATTIC.slice(0, -1).forEach((a, i) => {
    const b = ATTIC[i + 1]; begin(k, lod, t, 510 + i); const { fr, L: len } = t.frameFor(a, b, oy); k.f = fr; const bays = spread(0.5, len - 0.5, 5.8);
    paint(null, 0.85); storey('brick', len, Y.balustrade - 0.2, Y.attic, len < 8 ? [] : bays.map((q) => ({ c: mid(q), w: 2.6, n: 2, y0: 47.6, y1: 49.9 })), 0.2); paint(null, 0.9); k.box('stone', -0.05, len + 0.05, Y.attic - 0.15, Y.attic + 0.12, -0.35, 0.1, ['bottom']);
  });
  // letters 4.2 m tall on an iron frame, facing the square
  begin(k, lod, t, 1); const { fr, L: len } = t.frameFor([-379.5, -938.5], [-393, -973.3], oy); k.f = fr; const s = len / 2, y = Y.attic + 4.1, w = 25;
  { // the steel it stands on: posts, two chords, cross-braces in every panel, back stays to the roof
    const STEEL: V3 = [0.17, 0.13, 0.115], n = lod === 2 ? 4 : 8, base = Y.attic, h1 = y + 4.5, P = (i: number) => s - w / 2 + (i * w) / n, t = lod === 2 ? 0.26 : 0.17; paint(STEEL, 1);
    for (let i = 0; i <= n; i++) { k.bar('roofkit', [P(i), base, -0.45], [P(i), h1, -0.45], t); if (lod < 2) { k.bar('roofkit', [P(i), base, -3.6], [P(i), y + 3.4, -0.5], 0.13); k.bar('roofkit', [P(i), y + 0.9, -0.45], [P(i), base + 1.1, -2.6], 0.09); } }
    for (const q of [base + 0.15, y - 0.12, y + 2.1, h1]) k.bar('roofkit', [P(0), q, -0.45], [P(n), q, -0.45], q === y - 0.12 ? 0.24 : 0.13);
    if (lod < 2) for (let i = 0; i < n; i++) { k.bar('roofkit', [P(i), base + 0.15, -0.45], [P(i + 1), y - 0.12, -0.45], 0.1); k.bar('roofkit', [P(i + 1), base + 0.15, -0.45], [P(i), y - 0.12, -0.45], 0.1); k.bar('roofkit', [P(i), y, -0.5], [P(i + 1), h1, -0.5], 0.08); }
  }
  paint(RED, 1); letters(k, 'globe', "MERCY'S", s, y, -0.2, 4.2, 0.35, lod, 0.08, GLYPHS_SLAB); paint(null, 1);
}

/** the corner building the store never got (Broadway and 34th): a lunch counter at the street, one storey of windows, the big painted
 *  sign wrapped round both fronts above. [the two fronts] */
const HB: [P2, P2] = [[-368.21, -923.11], [-372.27, -933.09]], H34: [P2, P2] = [[-384.77, -923.15], [-368.21, -923.11]];
function cornerSign(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const y0 = 8.4, y1 = 21.6, WHITE: V3 = [0.62, 0.6, 0.54], D = 0.7;
  for (const q of [H34, HB]) {
    begin(k, lod, t, 5); const { fr, L: len } = t.frameFor(q[0], q[1], oy); k.f = fr; const main = q === H34, a = main ? 0.3 : -0.35, b = main ? len + 0.35 : len - 0.3, s = (a + b) / 2, w = b - a;
    paint(null, 0.85); k.wall('brick_soot', 0, len, y0 - 0.6, 22.1); k.box('limestone_smooth', 0, len, 22.1, 22.5, -0.3, 0.1, ['bottom'], 0.8, 0.5);
    paint(WHITE, 1); k.box('roofkit', a, b, y0, y1, 0.1, D, ['back'], 1, 0.9);
    paint([0.36, 0.34, 0.3], 0.9); for (const [u0, u1, v0, v1] of [[a, b, y1 - 0.25, y1], [a, b, y0, y0 + 0.25], [a, a + 0.25, y0, y1], [b - 0.25, b, y0, y1]]) k.box('roofkit', u0, u1, v0, v1, D, D + 0.12, ['back']);
    const h = Math.min(4.2, w * 0.132); paint(RED, 1); letters(k, 'roofkit', "MERCY'S", s, y0 + 6.4, D + 0.01, h, 0.05, 2, 0.05, GLYPHS_SLAB);
    paint([0.03, 0.03, 0.035], 1); const hs = w * 0.05; letters(k, 'roofkit', 'HAVE MERCY', s, y0 + 4.2, D + 0.01, hs * 1.25, 0.02, 2, 0.12); letters(k, 'roofkit', 'ON YOUR WALLET', s, y0 + 2.6, D + 0.01, hs * 1.25, 0.02, 2, 0.12);
    // the emblem: a red price ticket, one end pointed, a punched hole
    // (a board of its own, a hand's breadth proud on battens, so the lamps wash past it)
    const tw = w * 0.24, th = tw * 0.42, tx = s, ty = y0 + 1.35, z = D + 0.3, O: P2[] = [[-0.5, -0.5], [0.28, -0.5], [0.5, 0], [0.28, 0.5], [-0.5, 0.5]], at = (i: number, d: number): V3 => [tx + O[i % 5][0] * tw, ty + O[i % 5][1] * th, d];
    paint([RED[0] * 1.15, RED[1], RED[2]], 1); k.poly('globe', [0, 1, 2, 3, 4].map((i) => at(i, z)), [0, 0, 1], 0.62); if (lod < 2) { paint([0.2, 0.02, 0.018], 1); for (let i = 0; i < 5; i++) { const a = O[i], b = O[(i + 1) % 5], e = (b[0] - a[0]) * tw, f = (b[1] - a[1]) * th, l = Math.hypot(e, f); k.poly('roofkit', [at(i, D), at(i + 1, D), at(i + 1, z), at(i, z)], [f / l, -e / l, 0]); } }
    paint(WHITE, 1); k.lathe('roofkit', [tx + tw * 0.3, ty, z + 0.002], [0, 0, 1], [[th * 0.12, 0], [0, 0.001]], 10, [false, false]);
    // weather: soot washed down the boards
    if (lod < 2) for (let i = 0; i < 5; i++) { const c = a + ((i + 0.5) * w) / 5; k.rgb = [0.25 + (i % 3) * 0.12, w / 5, (i * 0.37) % 1]; k.uvMap = (x, y) => [(x - c + w / 10) / (w / 5), (y1 - 0.25 - y) / 5]; k.wall('streak', c - w / 10, c + w / 10, y1 - 5.25, y1 - 0.25, D + 0.075); k.rgb = null; k.uvMap = null; }
    // lamps on goosenecks along the foot, thrown up the boards
    if (lod < 2) for (let i = 0; i < Math.round(w / 2.4); i++) { const c = a + ((i + 0.5) * w) / Math.round(w / 2.4); { const hw = w / Math.round(w / 2.4) / 2; k.rgb = [0.3, hw, 0]; k.uvMap = (x, y) => [x - c, (y - y0) * 0.5]; k.wall('pavespill', c - hw * 1.9, c + hw * 1.9, y0 + 0.26, y1 - 0.3, D + 0.004); k.rgb = null; k.uvMap = null; } paint(null, 0.7); k.bar('iron', [c, y0 + 0.1, D], [c, y0 - 0.25, D + 1.1], 0.05); paint([1, 0.86, 0.6], 1); k.lathe('globe', [c, y0 - 0.15, D + 1.1], [0, 1, 0], [[0, -0.1], [0.12, 0], [0.05, 0.1], [0, 0.1]], 8, [false, false]); }
  }
  paint(null, 1);
}

/** a street line set back by d, corners mitred; the two ends keep their place along it */
export function inset(r: P2[], d: number): P2[] {
  const n = r.slice(0, -1).map((a, i): P2 => { const b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return r.map((p, i): P2 => { const u = n[Math.max(0, i - 1)], v = n[Math.min(n.length - 1, i)], q = d / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] - (u[0] + v[0]) * q, p[1] - (u[1] + v[1]) * q]; });
}
/** Shadow stand-ins. Per wall: the depth it stands at (behind the deepest glass), its foot and top, cornice slabs [y0, y1, projection], and how far its
 *  ends run past (+) or stop short (-): short of the neighbour's face at an outer corner, past it at an inner one */
interface Wall { q: [P2, P2]; d: number; from: number; to: number; slabs?: V3[]; e?: P2 }
function standIn(walls: Wall[]) {
  return (k: Kit, oy: number, t: FacadeTools) => { for (const w of walls) {
    const { fr, L: len } = t.frameFor(w.q[0], w.q[1], oy), [a, b] = w.e ?? [-0.25, -0.25]; k.f = fr; k.wall('shadow', -a, len + b, w.from, w.to, -w.d);
    for (const [y0, y1, p] of w.slabs ?? []) k.box('shadow', 0, len, y0, y1, -w.d, p, []);
  } };
}
const SLABS: V3[] = [[Y.cornice1, Y.brick, 0.95], [Y.cornice2, Y.arcade, 1.15], [Y.entab, Y.balustrade, 1.0]], RAILS: V3 = [Y.balustrade, Y.rail, 0.55];
const bbox = (qs: [P2, P2][]): BuildingSpec['bbox'] => { const p = qs.flat(); return [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))]; };
/** `h`: the height the closed-facade test walks up from the sidewalk; the steps, the attic and the corner sign start in the air and have their own (tests/heraldClosed.test.ts) */
const part = (id: string, qs: [P2, P2][], build: NonNullable<BuildingSpec['build']>, gameId = 1948, h = 46.1, /** its top: also how tall it stands past 260 m (far.ts) */ roofH = 47): BuildingSpec => ({
  id, name: `Mercy's: ${id}`, address: '151 West 34th Street', gameId, bbox: bbox(qs), collapse: 'faces', floors: [{ kind: 'single', h }], cornice: { h: 0, proj: 0 }, roofH, reveal: 0.3, tint: TINT,
  seat: RING, ownSigns: gameId === 1948, ownFoot: true, faces: qs.map(([a, b]) => ({ a, b, kind: 'street' as const })), build,
});
const stepFaces = STEPS.flatMap(([x0, x1, z0, z1]): [P2, P2][] => [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]);
const E35 = [Y.third, 16.4, 21.4, 26.4, 31.4, 36.4, 40.4, Y.entab];
export const MERCYS: Record<string, BuildingSpec> = Object.fromEntries([
  part('mercys_bway', [PB], broadway),
  part('mercys_corner', [PCH, PRET], chamfer),
  part('mercys_34e', [P34E], east34),
  part('mercys_34w', [P34W, P7C], (k, oy, lod, t) => { west(k, oy, lod, t, P34W, 341); west(k, oy, lod, t, P7C, 342); }, 1948, 46.1, 61.5),
  part('mercys_7th', [P7], (k, oy, lod, t) => west(k, oy, lod, t, P7, 701), 1948, 46.1, 61.5),
  part('mercys_35e', PN, (k, oy, lod, t) => PN.forEach((q, i) => back35(k, oy, lod, t, q, { top: Y.rail, floors: E35, seed: 351 + i, crown: true }))),
  part('mercys_35w', [P35W, ...PNOTCH], (k, oy, lod, t) => [P35W, ...PNOTCH].forEach((q, i) => back35(k, oy, lod, t, q, { top: 61.5, floors: [Y.third, ...WEST.slice(0, -1), 61.4], seed: 361 + i, crown: false })), 1948, 46.1, 61.5),
  { ...part('mercys_steps', stepFaces, (k, oy, lod, t, p) => (p === 'distant' ? stepsFar(k, oy, t) : steps(k, oy, lod === 1 ? 2 : lod, t)) /* 60 m up and more: the far version is enough at High */, 1948, 0.12), ownFar: true },
  part('mercys_attic', ATTIC.slice(0, -1).map((a, i): [P2, P2] => [a, ATTIC[i + 1]]), attic, 1948, 0.12, 59.5),
  { ...part('mercys_sign', [HB, H34], cornerSign, 2519, 0.12, 22.5), seat: undefined },
  { // its street storeys, from the grammar
    id: 'corner2519', name: 'The corner building', address: '1313 Broadway', gameId: 2519, bbox: bbox([HB, H34]), collapse: 'faces' as const, blades: [], phase: 0,
    floors: [{ kind: 'shop' as const, h: 4.3, mat: 'brick_paint' as MatKey, courseAbove: 0.2 }, { kind: 'paired' as const, h: 3.5, mat: 'brick_soot' as MatKey, w: 1.05, sill: 0.7, head: 2.8 }], cornice: { h: 0.35, proj: 0.25 }, crown: 'parapet' as const, roofH: 22.1, reveal: 0.22,
    faces: [{ a: H34[0], b: H34[1], kind: 'street' as const, bay: 3.9, margin: 0.4, shopBay: 3.9, doors: [{ s: 7.9, w: 1.1, kindId: 8 }] }, { a: HB[0], b: HB[1], kind: 'street' as const, bay: 3.3, margin: 0.4, shopBay: 3.3 }],
  },
].map((s) => [s.id, s as BuildingSpec]));
/** one group per front: each swaps detail by the camera's distance to its own wall */
const PROXY: Record<string, Wall[]> = {
  mercys_bway: [{ q: PB, d: 1.75, from: FOOT, to: Y.balustrade, slabs: [...SLABS, RAILS] }],
  mercys_corner: [{ q: PCH, d: 0.7, from: FOOT, to: Y.balustrade, slabs: [...SLABS.slice(1), RAILS], e: [0.8, -0.25] }, { q: PRET, d: 0.7, from: FOOT, to: Y.balustrade, slabs: [...SLABS.slice(1), RAILS], e: [-0.25, 0.8] }],
  mercys_34e: [{ q: P34E, d: 1.75, from: FOOT, to: Y.balustrade, slabs: [...SLABS, RAILS], e: [0, -0.25] }],
  mercys_34w: [{ q: P34W, d: 1.75, from: FOOT, to: 61.5, e: [-0.1, 0] }, { q: P7C, d: 0.5, from: FOOT, to: 61.5, e: [-0.1, -0.1] }],
  mercys_7th: [{ q: P7, d: 1.75, from: FOOT, to: 61.5, e: [-0.25, -0.1] }],
  mercys_35e: PN.map((q, i): Wall => ({ q, d: 0.6, from: FOOT, to: Y.rail, slabs: [[Y.entab, Y.balustrade, 0.8]], e: i ? [-0.1, 0] : [-0.25, -0.1] })),
  mercys_35w: [{ q: P35W, d: 0.6, from: FOOT, to: 61.5, e: [0, -0.25] }, { q: PNOTCH[0], d: 0.6, from: FOOT, to: 61.5, e: [-0.25, 0.7] }, { q: PNOTCH[1], d: 0.6, from: FOOT, to: 61.5, e: [0.7, -0.25] }],
  mercys_steps: STEPS.flatMap(([x0, x1, z0, z1, from, to]): Wall[] => ([[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]] as [P2, P2][]).map((q) => ({ q, d: 0.35, from: from - 0.3, to }))),
  mercys_attic: ATTIC.slice(0, -1).map((a, i): Wall => ({ q: [a, ATTIC[i + 1]], d: 0.35, from: Y.balustrade - 0.3, to: Y.attic, e: i === 1 ? [-0.25, 0.4] : i === 2 ? [0.4, -0.25] : [-0.2, -0.2] })),
  mercys_sign: [HB, H34].map((q): Wall => ({ q, d: 0.3, from: 7.6, to: 22.5, slabs: [[8.4, 21.6, 0.7]], e: [-0.1, -0.1] })),
};
for (const [id, w] of Object.entries(PROXY)) MERCYS[id].proxy = standIn(w);
export const MERCYS_GROUPS: Record<string, string[]> = { ...Object.fromEntries(['bway', 'corner', '34e', '34w', '7th', '35e', '35w', 'steps', 'attic'].map((n) => [`mercys_${n}`, [`mercys_${n}`]])), corner2519: ['corner2519', 'mercys_sign'] };
