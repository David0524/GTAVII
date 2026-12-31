/**
 * The Empire State Building as it stood in the summer of 1974.
 *
 * Sources, for content only: the Landmarks Preservation Commission's report LP-2000 (1981): stories, setbacks, the bays of every face, the
 * base, canopies, mast; heights and outlines of every step from the USGS laser survey (tools/exteriors/lidar_heights.py), which agree with
 * the published 320 m (86th floor) and 381 m (mast). The antenna is the one of 1950, 448.7 m to its tip (it was shortened in 1985).
 * The floodlights were off from November 1973 to July 1974 (fuel shortage): by night the tower is its own windows, the two observatories
 * and the red aircraft lamps.
 *
 * Color and contrast: Carol M. Highsmith's photographs of the tower in sun, Library of Congress 2011630650 and 2011635091 (no known restrictions): pale stone,
 * strips six to eight times darker, a dark metal mast with bright wings.
 *
 * Every step is a rectangle with a height. A wall stands where the ground outside it is lower; its window strips start on the roof below and
 * run up to the step's own top. Three weights: the street's (real openings at the foot), the far one (one pane and one spandrel a floor, no
 * two faces in one plane, so nothing flickers) and `distant`, some 3,000 triangles, which stays in the picture at any distance.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import { frame, type Kit, type MatKey } from '../kit';
import { letters } from '../props';
import { farOnly } from '../farKit'; import { BRONZE, band, ceilingLight, granite, graniteSide, lattice, reeded } from './doorway'; const POLISH: MatKey = 'polish'; import { CLEAR, mirrors } from './fifth277'; import { STEEL as NICKEL, drum as turning, hall } from './lobby'; import { noRelief } from './windows';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
type Side = 'E' | 'W' | 'N' | 'S';
/** one step: outline, roof height, and how many windows each strip of each side holds, from the wall's left end as you look at it */
interface Step { x0: number; x1: number; z0: number; z1: number; h: number; bays?: Partial<Record<Side, string>>; /** big metal caps on these strips */ crown?: boolean; /** the strips stop two stories short of the top */ small?: boolean }

const CX = -101.45, CZ = -860.3;
/** the lot on three streets (the map's own outline) */
export const BASE = { x0: -165.4, x1: -37.0, z0: -892.05, z1: -833.75, h: 22.4 };
/** the freight building behind, on W 33rd St */
export const ANNEX = { x0: -185.9, x1: -165.4, z0: -859.0, z1: -836.8, h: 20 };
const REC0 = -110.55, REC1 = -92.4; // the middle of the long faces, set back above the 30th floor
const STEPS: Step[] = [
  { x0: -66, x1: -54.2, z0: -881, z1: -839.7, h: 77, bays: { E: '122222221', N: '22', S: '22' } },
  { x0: -149.2, x1: -137.1, z0: -881, z1: -839.7, h: 77, bays: { W: '122222221', N: '22', S: '22' } },
  { x0: -87.5, x1: -66, z0: -885.5, z1: -835, h: 92, bays: { E: '11112211111', N: '11211', S: '11211' } },
  { x0: -137.1, x1: -115.6, z0: -885.5, z1: -835, h: 92, bays: { W: '11112211111', N: '11211', S: '11211' } },
  { x0: -115.6, x1: -87.5, z0: -881.6, z1: -839.1, h: 112, bays: { N: '22222', S: '22222' } },
  { x0: -135.6, x1: -67.65, z0: -874.7, z1: -846.3, h: 112, bays: { E: '22222', W: '22222' } },
  { x0: REC1, x1: -73.8, z0: -881, z1: -839.7, h: 264, bays: { E: '2222222', N: '232', S: '232' } },
  { x0: -129.6, x1: REC0, z0: -881, z1: -839.7, h: 264, bays: { W: '2222222', N: '232', S: '232' } },
  { x0: REC1, x1: -75.8, z0: -879, z1: -841.7, h: 297, bays: { E: '122221', N: '232', S: '232' } },
  { x0: -127.5, x1: REC0, z0: -879, z1: -841.7, h: 297, bays: { W: '122221', N: '232', S: '232' } },
  { x0: REC0, x1: REC1, z0: -874.7, z1: -845.9, h: 313, bays: { N: '222', S: '222' }, crown: true },
  { x0: REC1, x1: -78.8, z0: -874.7, z1: -845.9, h: 313, bays: { E: '12221', N: '22', S: '22' } , small: true },
  { x0: -124, x1: REC0, z0: -874.7, z1: -845.9, h: 313, bays: { W: '12221', N: '22', S: '22' } , small: true },
  { x0: -122.9, x1: -79.8, z0: -873.6, z1: -847, h: 320 },
];
/** the floors: [from, to, stories] (the 6th floor stands on the base) */
const LEVELS: [number, number, number][] = [[22.4, 77, 16], [77, 92, 4], [92, 112, 5], [112, 264, 42], [264, 297, 9], [297, 313, 4]];
const FLOORS: { y: number; h: number }[] = LEVELS.flatMap(([a, b, n]) => Array.from({ length: n }, (_, i) => ({ y: a + ((b - a) * i) / n, h: (b - a) / n })));

/** the tower's own slabs (tools/exteriors/church_textures.py); Low and the far version keep the kit's limestone */
const STONE = (): MatKey => (L === 2 || FAR ? 'limestone_smooth' : 'esbstone');
/** linear reflectance: aluminium spandrels gone dull, the chrome-nickel strips beside the windows, polished black granite, the metal of the mast */
const SPANDREL: V3 = [0.105, 0.107, 0.11], /** the same as metal, near by */ ALUMINUM: V3 = [0.33, 0.335, 0.34], STEEL: V3 = [0.46, 0.455, 0.44], GRANITE: V3 = [0.03, 0.03, 0.032], ALU: V3 = [0.4, 0.4, 0.39], METAL: V3 = [0.95, 0.945, 0.92], /** window and spandrel together, from far off */ MEAN: V3 = [0.085, 0.087, 0.092], MAST: V3 = [0.34, 0.345, 0.35], /** its cladding near by: aluminum, pale in the photograph of 1981 */ SKIN: V3 = [0.62, 0.625, 0.63], ANTENNA: V3 = [0.13, 0.12, 0.115];
/** the aluminum spandrels: 'paint' chips to rust at close range, which aluminum does not */
const SHEET = (): MatKey => (FAR ? 'paint' : 'nickel');
/** cast spandrels between a and b, one a window: `row` numbers the floor, which tells the shader one panel from the next */
function spandrel(a: number, b: number, y0: number, y1: number, d: number, n: number, row: number, col = 0) { if (FAR) { paint(SPANDREL, 0.95); K.wall('paint', a, b, y0, y1, d); return; } paint(ALUMINUM, 1); K.uvMap = (s, y) => [1000 + col + ((s - a) / (b - a)) * n, row + (y - y0) / (y1 - y0) * 0.999]; K.wall('nickel', a, b, y0, y1, d); K.uvMap = null; }
/** strip widths by the number of windows side by side */
const WIDTH = [0, 1.5, 3.04, 4.66], MULL = 0.27;

let K: Kit, T: FacadeTools, L: Lod, FAR = false, n0 = 1, W: ReturnType<typeof farOnly> | null = null;
const rnd = () => { n0 = (Math.imul(n0 ^ (n0 >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((n0 ^ (n0 >>> 13)) >>> 0) / 4294967296; };
const paint = (c: V3 | null, g = 1) => { K.col = c; K.grime = g; };
const inside = (r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
/** the roof (or street) under a point */
const under = (x: number, z: number) => [BASE, ...STEPS].reduce((h, r) => (inside(r, x, z) ? Math.max(h, r.h) : h), 0);
/** the wall's ends, left to right for someone looking at it */
const ends = (r: { x0: number; x1: number; z0: number; z1: number }, s: Side): [P2, P2] => s === 'E' ? [[r.x1, r.z1], [r.x1, r.z0]] : s === 'W' ? [[r.x0, r.z0], [r.x0, r.z1]] : s === 'N' ? [[r.x1, r.z0], [r.x0, r.z0]] : [[r.x0, r.z1], [r.x1, r.z1]];

/** a room's seed: the glass shader reads its blind's color, its lamp and how bright it is from it (nodes.ts 'window'). Offices of 1974: cream and white
 *  blinds, few of them green or brown; tubes in most lit rooms, a desk lamp in some, no television; `full`: every tube on, for the cleaners */
const fr1 = (v: number) => v - Math.floor(v);
function room(lit: boolean, full: boolean) {
  const tubes = rnd() < 0.7, odd = rnd() < 0.05, sky = rnd() < 0.36; let q = rnd();
  for (let i = 0; i < 90; i++, q = rnd()) { const b = fr1(q * 3.1), kind = fr1(q * 37.13), bright = fr1(q * 91.7), ck = fr1(q * 7.3) * 0.75 + 0.25;
    // (over a third lean the way that shows them the sky: a tower's windows have little else before them)
    // (an office tower: shades and slats in white, cream or gray, pale nets, or nothing; the red and green drapes of the flats next door made a patchwork of it)
    if ((!odd && !(b < 0.39 || (b > 0.66 && b < 0.84))) || (fr1(q * 131.7) >= 0.55 && ck > 0.44 && ck < 0.79) || ck > 0.98 || fr1(q * 83.1) < 0.055 || (i < 30 && mirrors(q) !== sky)) continue; if (lit && (kind > 0.86 || (kind > 0.64) !== (tubes || full) || (full && bright < 0.7))) continue; break; }
  return q;
}
/** the floors the cleaners are on tonight, a side of the tower at a time (storey numbers in FLOORS) */
const CLEAN: Record<Side, number[]> = { E: [9, 38, 61], W: [22, 47], N: [14, 30, 55], S: [7, 41, 42, 66] }; let SIDE: Side = 'E';
function pane(a: number, b: number, y0: number, y1: number, d: number, lit: boolean, seed: number, full = false) {
  const m = (a + b) / 2, h = y1 - y0, q = rnd(), blind = full || q > 0.68 ? 99 : q < 0.1 ? 0.12 : h * (0.25 + rnd() * 0.65); // two in three have a blind down somewhere, one in ten all the way
  void seed; K.rgb = T.glassRGB(lit, room(lit, full), (b - a) / 2, blind, h); K.uvMap = (s, y) => [s - m, y - y0]; K.wall('redglass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null;
}
function streak(a: number, b: number, y: number, len: number, str: number) { K.rgb = [str, b - a, rnd()]; K.uvMap = (s, v) => [(s - a) / (b - a), (y - v) / len]; K.wall('streak', a, b, y - len, y, 0.012); K.rgb = null; K.uvMap = null; }

/** a strip of windows from `from` to `top`: panes, aluminium spandrels, steel on both sides, a pointed cap */
function strip(c: number, n: number, from: number, top: number, crown: boolean): P2 {
  const w = WIDTH[n], fine = L < 2 && from < 100, e = FAR ? 0 : 0.11, a = c - w / 2 + (fine ? 0 : e), b = c + w / 2 - (fine ? 0 : e), d = fine ? 0.05 : 0, fl = FLOORS.filter((f) => f.y > from - 0.6 && f.y + f.h < top + 0.6);
  if (!fl.length) return [from, from];
  if (W) { // from afar: one quad a level, the shader draws its floors
    const end = fl[fl.length - 1].y + fl[fl.length - 1].h; K.col = SPANDREL; K.grime = 1;
    for (const [l0, l1, n1] of LEVELS) { const y0 = Math.max(from, l0), y1 = Math.min(end, l1); if (y1 - y0 <= 1) continue; const h = (l1 - l0) / n1, rows = (v: number, w: number) => { if (w - v > h * 0.4) W!.windows(a, b, v, w, Math.max(1, Math.round((w - v) / h))); }; let y = y0;
      for (const c of CLEAN[SIDE]) { const f = FLOORS[c]; if (f.y < y - 0.1 || f.y + f.h > y1 + 0.1 || rnd() < 0.2) continue; rows(y, f.y); const u = f.y + f.h * 0.24, v = f.y + f.h * 0.76, g = 0.3 + rnd() * 0.2; K.col = SPANDREL; K.wall(SHEET(), a, b, f.y, u); K.wall('paint', a, b, v, f.y + f.h); K.col = [g * 0.92, g, g * 0.97]; K.wall('globe', a, b, u, v); K.col = SPANDREL; y = f.y + f.h; }
      rows(y, y1); }
    return [from, end];
  }
  const capH = crown ? 3.4 : 1.05, last = fl[fl.length - 1], yEnd = last.y + last.h - (crown ? 0 : 0.5); let y = from, run = 0;
  for (const f of fl) {
    const clean = CLEAN[SIDE].includes(FLOORS.indexOf(f)) && rnd() < 0.8;
    const s0 = Math.max(from, f.y) + 0.75, s1 = f.y + f.h - 0.7; if (run <= 0) run = rnd() < 0.045 ? 1 + Math.floor(rnd() * 3) : 0; const suite = run-- > 0;
    if (fine) { rnd(); spandrel(a, b, y, s0, d, n, FLOORS.indexOf(f), Math.round(c * 3)); } y = s1;
    if (!fine) pane(a, b, s0, s1, d, clean || suite || rnd() < 0.09 * n, 0, clean);
    else for (let i = 0; i < n; i++) pane(a + (w * i) / n, a + (w * (i + 1)) / n, s0, s1, d, clean || suite || rnd() < 0.09, 0, clean);
  }
  if (fine) spandrel(a, b, y, yEnd, d, n, 99, Math.round(c * 3));
  paint(METAL, 1);
  if (!fine) { // steel edges in the wall's own plane, a plain cap; high up, or far off, that is all the eye gets
    const y1 = yEnd + capH * 0.6; K.wall('nickel', a - e, b + e, yEnd, y1, 0); K.wall('nickel', a - e, a, from, yEnd, 0); K.wall('nickel', b, b + e, from, yEnd, 0);
    if (L < 2 && n > 1) for (let i = 1; i < n; i++) { const x = c - w / 2 + (w * i) / n; K.wall('nickel', x - MULL / 2, x + MULL / 2, from, yEnd, 0.1); }
    return [from, y1];
  }
  // close by: steel up both sides and between the panes, standing 12 cm proud of the stone
  for (const x of [a, b]) K.box('nickel', x - 0.09, x + 0.09, from, yEnd, 0, 0.13, ['back', 'top', 'bottom']);
  for (let i = 1; i < n; i++) { const x = a + (w * i) / n; K.box('nickel', x - MULL / 2, x + MULL / 2, from, yEnd, d, 0.13, ['back', 'top', 'bottom']); }
  // a small collar on the post once a floor; at the top the post opens like a tulip (Park Service photograph of 1978)
  for (let i = 1; i < n; i++) { const x = a + (w * i) / n; paint(METAL, 0.8); for (const f of fl) if (f.y > from + 1) K.box('nickel', x - MULL * 0.62, x + MULL * 0.62, f.y - 0.05, f.y + 0.05, 0.13, 0.17, ['back', 'left', 'right']);
    const y0 = yEnd - 0.5, H = capH + 0.95; for (const [q, g] of [[-1, 0.85], [1, 1], [0, 1.05]] as P2[]) { paint(METAL, g); const P: V3[] = q ? [[x + q * 0.05, y0, 0.16], [x + q * 0.2, y0 + H * 0.45, 0.2], [x + q * 0.52, y0 + H * 0.82, 0.22], [x + q * 0.3, y0 + H * 0.8, 0.2], [x + q * 0.05, y0 + H * 0.4, 0.18]] : [[x - 0.09, y0, 0.19], [x + 0.09, y0, 0.19], [x + 0.17, y0 + H * 0.72, 0.24], [x, y0 + H, 0.24], [x - 0.17, y0 + H * 0.72, 0.24]]; K.uvMap = () => [0, 0]; K.poly('nickel', q > 0 ? P : q < 0 ? P.reverse() : P, [q * 0.3, 0, 0.95]); K.uvMap = null; } }
  // the cap: fans of metal, the middle one tallest
  const m = n * 2 + 1; for (let i = 0; i < m; i++) { const u = Math.abs(i - (m - 1) / 2) / ((m - 1) / 2), x0 = a - 0.09 + ((w + 0.18) * i) / m; paint(METAL, i % 2 ? 0.75 : 1); K.box('nickel', x0, x0 + (w + 0.18) / m, yEnd, yEnd + capH * (1 - 0.45 * u), 0, 0.13 + (i % 2 ? 0 : 0.05), ['back', 'bottom']); }
  return [from, yEnd];
}

/** one side of a step: the stone between and above the strips, never behind them */
function side(st: Step, s: Side, oy: number) {
  SIDE = s;
  const [a, b] = ends(st, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr;
  const N = Math.max(1, Math.round(len / 0.6)), at = (q: number) => under(fr.ox + fr.tx * q + fr.nx * 0.45, fr.oz + fr.tz * q + fr.nz * 0.45);
  const cuts: { s: number; h: number }[] = [];
  for (let i = 0; i < N; i++) { const c = ((i + 0.5) * len) / N, h = at(c), last = cuts[cuts.length - 1]; if (!last) { cuts.push({ s: 0, h }); continue; } if (Math.abs(h - last.h) <= 0.3) continue;
    let p = ((i - 0.5) * len) / N, q = c; for (let j = 0; j < 9; j++) { const m = (p + q) / 2; if (Math.abs(at(m) - last.h) <= 0.3) p = m; else q = m; } cuts.push({ s: q, h }); } // the neighbor's corner to the centimetre, or sky shows beside it
  if (cuts.every((q) => q.h >= st.h - 0.8)) return;
  const top = st.h + 1.1, bays = st.bays?.[s] ?? '', bw = (len - 1.2) / Math.max(1, bays.length), strips: { a: number; b: number; y: P2 }[] = [];
  [...bays].forEach((ch, i) => {
    const c = 0.6 + (i + 0.5) * bw, n = +ch, w = WIDTH[n] / 2 + 0.2, from = Math.max(at(c - w), at(c), at(c + w)); if (from >= st.h - 3 || c - w < 0.1 || c + w > len - 0.1) return;
    const y = strip(c, n, from, st.small ? st.h - 8 : st.h, !!st.crown); strips.push({ a: c - WIDTH[n] / 2, b: c + WIDTH[n] / 2, y });
    if (st.small && !W) for (const q of [-0.8, 0.8]) pane(c + q - 0.45, c + q + 0.45, st.h - 4.6, st.h - 2.9, 0.12, rnd() < 0.2, rnd()); // (stone over the strips, a row of small windows in it)
  });
  // high up and far off the spandrels are one sheet of metal a hand behind the panes, showing between them (a quad a wall, not one a floor)
  if (!FAR && strips.length) cuts.forEach((q, i) => { if (q.h < st.h - 0.8 && (L === 2 || q.h >= 100)) { const p0 = q.s + 0.02, p1 = (cuts[i + 1]?.s ?? len) - 0.02, lo = q.h - 0.3, hi = st.h + 0.5; paint(ALUMINUM, 1); for (const [l0, l1, m] of LEVELS) { const y0 = l0 === LEVELS[0][0] ? lo : Math.max(lo, l0), y1 = l1 >= st.h - 0.6 ? hi : Math.min(hi, l1); if (y1 - y0 < 0.1 || l0 >= st.h - 0.6) continue; K.uvMap = (s, y) => [1000 + s / 1.5, 0.45 + Math.round(l0) + (y - l0) / ((l1 - l0) / m)]; K.wall('nickel', p0, p1, y0, y1, L === 2 ? -0.16 : -0.12); K.uvMap = null; } } });
  // stone, column by column
  const xs = [...new Set([0, len, ...cuts.map((q) => q.s), ...strips.flatMap((q) => [q.a, q.b])])].sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i++) {
    const m = (xs[i] + xs[i + 1]) / 2, h = at(m); if (h >= st.h - 0.8 || xs[i + 1] - xs[i] < 0.01) continue;
    const q = strips.find((v) => m > v.a && m < v.b), parts: P2[] = q ? [[h - 0.3, q.y[0]], [q.y[1], top]] : [[h - 0.3, top]], tone = 0.93 + rnd() * 0.07;
    for (const [y0, y1] of parts) {
      if (y1 - y0 < 0.05) continue; const cutsY = FAR || y1 - y0 < 30 ? 1 : Math.ceil((y1 - y0) / 28);
      for (let j = 0; j < cutsY; j++) { const c0 = y0 + ((y1 - y0) * j) / cutsY, c1 = y0 + ((y1 - y0) * (j + 1)) / cutsY, g0 = tone * (j ? 1 : 0.86), g1 = tone * (j === cutsY - 1 ? 0.9 : 1); K.col = null; K.wall(STONE(), xs[i], xs[i + 1], c0, c1, 0, [g0, g0, g1, g1]); }
      if (L < 2 && !q && y1 - y0 > 8 && h < 100 && xs[i + 1] - xs[i] > 0.95) { // a bundle of four slim round reeds up the middle of every pier
        const w = xs[i + 1] - xs[i], t = Math.min(0.17, w * 0.13), N3: V3[] = [[-0.8, 0, 0.6], [-0.33, 0, 0.94], [0.33, 0, 0.94], [0.8, 0, 0.6]], X = [-0.5, -0.24, 0.24, 0.5], D = [0.002, 0.062, 0.062, 0.002]; for (let e = 0; e < 4; e++) { const c = m + (e - 1.5) * t * 1.12, g = (k: number) => tone * (k === 0 || k === 3 ? (L ? 0.8 : 0.66) : 1.02); for (let k = 0; k < 3; k++) { const P: V3[] = [[c + X[k] * t, y0 + 0.3, D[k]], [c + X[k + 1] * t, y0 + 0.3, D[k + 1]], [c + X[k + 1] * t, top - 1.5, D[k + 1]], [c + X[k] * t, top - 1.5, D[k]]]; K.lit(STONE(), P, [N3[k], N3[k + 1], N3[k + 1], N3[k]], [k, k + 1, k + 1, k].map((v): V3 => [g(v), g(v), g(v)]), P.map((v) => [v[0], v[1]])); } } }
      if (L < 2 && !q && y1 - y0 > 12 && xs[i + 1] - xs[i] > 0.8 && rnd() < 0.7) streak(xs[i] + 0.1, xs[i + 1] - 0.1, top - 0.35, 5 + rnd() * 9, 0.25 + rnd() * 0.35); // rain carries the parapet's dirt down the piers
    }
  }
  // the parapet: a plain edge and its inner side
  paint(null, 0.9); for (let i = 0; i < cuts.length; i++) { const q0 = cuts[i].s, q1 = cuts[i + 1]?.s ?? len; if (cuts[i].h < st.h - 0.8) { K.poly(STONE(), [[q0, top, 0], [q1, top, 0], [q1, top, -0.6], [q0, top, -0.6]], [0, 1, 0]); if (!FAR) K.poly(STONE(), [[q1, st.h, -0.6], [q0, st.h, -0.6], [q0, top, -0.6], [q1, top, -0.6]], [0, 0, -1], 0.7); } }
}
/** (from far off a roof lies level with its parapet, `edge` over the real one) */
const roof = (r: { x0: number; x1: number; z0: number; z1: number; h: number }, oy: number, edge = 0) => { K.resetState(0.85); const y = oy + r.h + (FAR ? edge : 0); if (FAR) { for (const t of [[0, 1, 2], [0, 2, 3]]) K.farRoof(t.map((i) => [[r.x0, y, r.z1], [r.x1, y, r.z1], [r.x1, y, r.z0], [r.x0, y, r.z0]][i] as V3), [0.07, 0.07, 0.068]); return; } K.worldPoly('roof', [[r.x0, y, r.z1], [r.x1, y, r.z1], [r.x1, y, r.z0], [r.x0, y, r.z0]], [0, 1, 0]); };

/** a rectangular drum of metal and glass round the mast's foot */
function drum(hx: number, hz: number, y0: number, y1: number, oy: number, win: [number, number] | null, ribs: number) {
  for (const s of ['E', 'W', 'N', 'S'] as const) {
    const [a, b] = ends({ x0: CX - hx, x1: CX + hx, z0: CZ - hz, z1: CZ + hz }, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr;
    if (win) { paint(MAST, 0.9); K.wall('paint', 0, len, y0, win[0]); K.wall('paint', 0, len, win[1], y1); const n = FAR ? 1 : L === 2 ? 5 : 11, w = len / n; for (let i = 0; i < n; i++) { if (FAR) { paint([0.34, 0.27, 0.17]); K.wall('globe', 0, len, win[0], win[0] + 1.7); paint(MEAN); K.wall('paint', 0, len, win[0] + 1.7, win[1]); } else pane(i * w, (i + 1) * w, win[0], win[1], 0, true, rnd()); if (L < 2) { paint(STEEL); K.box('paint', i * w - 0.08, i * w + 0.08, win[0], win[1], 0, 0.1, ['back', 'top', 'bottom']); } } }
    else if (FAR) { paint(MAST, 1.1); K.wall('paint', 0, len, y0, y1); } else { paint(SKIN, 1); K.uvMap = () => [0, 0]; K.wall('nickel', 0, len, y0, y1); K.uvMap = null; }
    if (L < 2) for (let i = 0; i < ribs; i++) { const y = y0 + ((i + 0.7) * (y1 - y0)) / ribs; paint(METAL, 1.1); K.box('nickel', 0, len, y - 0.12, y + 0.12, 0, 0.18, ['back', 'left', 'right']); }
  }
  roof({ x0: CX - hx, x1: CX + hx, z0: CZ - hz, z1: CZ + hz, h: y1 }, oy);
}
/** the mooring mast of 1931 and the antenna of 1950 */
function mast(oy: number) {
  drum(17.7, 10.5, 320, 328, oy, [321.2, 326.4], 0); drum(11.4, 8.4, 328, 331.2, oy, null, 2); drum(9.2, 7.6, 331.2, 334, oy, null, 2);
  K.resetState(); K.f = frame(CX, oy, CZ, 1, 0, 0, 1);
  // the shaft: glass on the four sides, metal at the corners where the wings stand
  const N = FAR ? 8 : 16, R = 5.2, ring = (i: number, r: number, y: number): V3 => [Math.cos((i / N) * Math.PI * 2) * r, y, Math.sin((i / N) * Math.PI * 2) * r];
  const metal = (c: V3 = MAST, g = 1): MatKey => { if (FAR) { paint(c, g); return 'paint'; } paint(c === MAST ? SKIN : c, g); K.uvMap = () => [0, 0]; return 'nickel'; };
  const facet = (m: MatKey, i: number, r0: number, r1: number, y0: number, y1: number) => K.strip(m, [ring(i, r0, y0), ring(i + 1, r0, y0)], [ring(i, r1, y1), ring(i + 1, r1, y1)], true);
  for (let i = 0; i < N; i++) {
    const q = ((i + 0.5) / N) * 8, glass = Math.round(q) % 2 === 0;
    if (!glass) { facet(metal(), i, R, R, 334, 371.4); K.uvMap = null; }
    else for (let j = 0, m = FAR ? 1 : 6; j < m; j++) { const y0 = 334 + (37.4 * j) / m, y1 = 334 + (37.4 * (j + 1)) / m; if (FAR) { paint([0.12, 0.125, 0.13]); facet('paint', i, R, R, y0, y1); } else { K.rgb = T.glassRGB(j % 3 === 1, rnd(), 1, 99, 0); K.uvMap = () => [0, 1.2]; facet('redglass', i, R, R, y0, y1 - 0.7); K.rgb = null; K.uvMap = null; facet(metal(MAST, 0.6), i, R, R, y1 - 0.7, y1); K.uvMap = null; } }
    // the 102nd floor: a ring of windows, then the platform's drum and the cone
    facet(metal(), i, R, 5.75, 371.4, 372.4); K.uvMap = null; if (FAR) { paint([0.34, 0.27, 0.17]); facet('globe', i, 5.75, 5.75, 372.4, 374.6); } else { K.rgb = T.glassRGB(true, 0.31, 1, 99, 0); K.uvMap = () => [0, 0.6]; facet('redglass', i, 5.75, 5.75, 372.4, 374.6); K.rgb = null; K.uvMap = null; }
    facet(metal(), i, 5.75, 5.95, 374.6, 375.1); facet('paint', i, 5.95, 4.3, 375.1, 375.11); K.uvMap = null; // then the collar under the antenna: dark, and wider at its top than at its foot
    paint([0.09, 0.09, 0.09], 1); facet('paint', i, 4.3, 4.4, 375.11, 377.4); facet('paint', i, 4.4, 5.35, 377.4, 380.4); paint(MAST, 0.8); facet('paint', i, 5.35, 5.35, 380.4, 381); facet('paint', i, 5.35, 0.6, 381, 381.4);
  }
  // the wings: three plates one behind the other at each corner, the inmost reaching halfway up
  for (let c = 0; c < 4; c++) {
    const a = Math.PI / 4 + (c * Math.PI) / 2; K.f = frame(CX, oy, CZ, Math.sin(a), -Math.cos(a), Math.cos(a), Math.sin(a));
    for (const [w, d, y] of FAR ? [[1.6, 7.2, 351]] : [[2.3, 6.2, 357], [1.7, 7.4, 351.5], [1.1, 8.7, 345]] as V3[]) { paint(FAR ? [0.5, 0.5, 0.5] : METAL, 1); K.box(FAR ? 'paint' : 'nickel', -w / 2, w / 2, 333, y, 3.4, d, ['back', 'bottom'], 1, 0.8); }
  }
  // the antenna: a lattice in four steps, crossed dipoles, a pole; red lamps after dark
  K.f = frame(CX, oy, CZ, 1, 0, 0, 1);
  const sq = (m: MatKey, r: number, y0: number, y1: number) => K.box(m, -r, r, y0, y1, -r, r, ['bottom']);
  for (const [r, y0, y1] of [[1.15, 381.4, 396], [0.9, 396, 412], [0.62, 412, 430], [0.24, 430, 448.7]] as V3[]) { paint(ANTENNA, 1); sq('paint', r, y0, y1); }
  if (!FAR) for (let y = 384; y < 429; y += L === 2 ? 5 : 2.6) { const w = y < 412 ? 2.3 : 1.7; paint(ANTENNA, 1.3); K.box('paint', -w, w, y, y + 0.35, -0.12, 0.12, []); K.box('paint', -0.12, 0.12, y, y + 0.35, -w, w, []); }
  paint([1.25, 0.08, 0.05]); const e = FAR ? 1.7 : L === 2 ? 1.1 : 0.5; for (const [y, r] of [[448.7, 0], [430.5, 0.75], [412.5, 1.05], [396.5, 1.3]]) if (r) for (const g of [-1, 1]) K.box('globe', g * r - e / 2, g * r + e / 2, y, y + e, g * r - e / 2, g * r + e / 2, []); else K.box('globe', -e / 2, e / 2, y, y + e, -e / 2, e / 2, []);
  K.resetState();
}

// ---------------------------------------------------------------- the five-storey base
const SHOP = 4.72, BAND = 5.72, W0 = 6.45, W1 = 16.75, A0 = 18.1, A1 = 20.35, TOP = BASE.h + 1.0, OUT = 0.92;
/** the shops' names (narrative, content/signs_fifth.json), lettered on the black band; the kind picks the goods in the window (interiors' shop kinds) */
const TRADES: [string, number][] = [['BAGGAGE CLAIMED', 5], ['FINAL DAYS', 14], ['SNOW GLOBE KING', 12], ['THIRD REFILL', 6], ['TINY LIBERTY', 12], ['HANDLES & SONS', 5], ['STOGIEWORTH', 4], ['NEARLY PARIS', 23], ['TWO HAND GLOVES', 3], ['WISH YOU WERE', 9], ['SHUTTERMONGER', 14], ['VOLTAGERIA', 14]];
type Bay = { k: 'end' | 'half' | 'bay' | 'door'; a: number; b: number };
function layout(s: Side, len: number): Bay[] {
  const seq: [Bay['k'], number][] = s === 'E' ? [['end', 1.6], ['half', 2.4], ['bay', 5.9], ['bay', 5.9], ['bay', 5.9], ['half', 2.4], ['door', 10], ['half', 2.4], ['bay', 5.9], ['bay', 5.9], ['bay', 5.9], ['half', 2.4], ['end', 1.6]]
    : [['end', 1.7], ...Array.from({ length: 6 }, () => ['bay', 5.7] as [Bay['k'], number]), ['door', 8.6], ...Array.from({ length: 7 }, () => ['bay', 5.7] as [Bay['k'], number]), ['door', 8.6], ...Array.from({ length: 6 }, () => ['bay', 5.7] as [Bay['k'], number]), ['end', 1.7]];
  const f = len / seq.reduce((n, q) => n + q[1], 0); let x = 0; return seq.map(([k, w]) => { const a = x; x += w * f; return { k, a, b: x }; });
}
/** the shop fronts' footprints, [wall start, wall end, how far out], for people to walk round (./standOut) */
export const SHOP_FOOT = (['E', 'N', 'S'] as const).flatMap((s): [P2, P2, number][] => {
  const [a, b] = ends(BASE, s), len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (q: number): P2 => [a[0] + ((b[0] - a[0]) * q) / len, a[1] + ((b[1] - a[1]) * q) / len], out: [P2, P2, number][] = []; let from: number | null = null, to = 0;
  for (const q of layout(s, len)) { if (q.k === 'door') { if (from !== null) out.push([at(from), at(to), OUT + 0.12]); from = null; } else { from ??= q.a; to = q.b; } } if (from !== null) out.push([at(from), at(to), OUT + 0.12]); return out;
});
/** a tall opening of three stories: stone jambs, panes, spandrels, steel edges */
function tall(h: Hole, depth: number, n: number, floors: number) {
  const D = L === 2 ? 0 : -depth, w = h.s1 - h.s0, g = K.grime;
  if (L < 2) { K.col = null; K.poly(STONE(), [[h.s0, h.y0, 0], [h.s0, h.y0, D - 0.02], [h.s0, h.y1, D - 0.02], [h.s0, h.y1, 0]], [1, 0, 0], [0.75, 0.45, 0.45, 0.75]); K.poly(STONE(), [[h.s1, h.y0, D - 0.02], [h.s1, h.y0, 0], [h.s1, h.y1, 0], [h.s1, h.y1, D - 0.02]], [-1, 0, 0], [0.45, 0.75, 0.75, 0.45]);
    K.poly(STONE(), [[h.s0, h.y0, D - 0.02], [h.s0, h.y0, 0], [h.s1, h.y0, 0], [h.s1, h.y0, D - 0.02]], [0, 1, 0], 0.7); K.poly(STONE(), [[h.s0, h.y1, 0], [h.s0, h.y1, D - 0.02], [h.s1, h.y1, D - 0.02], [h.s1, h.y1, 0]], [0, -1, 0], 0.4); }
  const fh = (h.y1 - h.y0) / floors;
  for (let f = 0; f < floors; f++) { const y0 = h.y0 + f * fh, y1 = y0 + fh, p0 = floors === 1 ? y0 : y0 + fh * 0.3; if (p0 > y0) spandrel(h.s0, h.s1, y0, p0, D, n, f, Math.round(h.s0 * 3));
    const m = L === 2 ? 1 : n; for (let i = 0; i < m; i++) pane(h.s0 + (w * i) / m, h.s0 + (w * (i + 1)) / m, p0, y1, D, rnd() < 0.14, rnd()); }
  if (L < 2) { paint(METAL, 1); for (const x of [h.s0 + 0.06, h.s1 - 0.06]) K.box('nickel', x - 0.06, x + 0.06, h.y0, h.y1, D, D + 0.12, ['back', 'top', 'bottom']); for (let i = 1; i < n; i++) { const x = h.s0 + (w * i) / n; K.box('nickel', x - 0.07, x + 0.07, h.y0, h.y1, D, D + 0.14, ['back', 'top', 'bottom']); } }
  K.col = null; K.grime = g;
}
/** a stone pier with two raised flutes and a stepped top in place of a capital */
function pier(c: number, w: number) {
  if (L === 2 || w < 0.7) return; paint(null, 0.95);
  for (const q of w > 1.1 ? [-1, 1] : [0]) K.box(STONE(), c + q * w * 0.24 - 0.13, c + q * w * 0.24 + 0.13, BAND, W1 - 0.4, 0, 0.13, ['back', 'bottom'], 1, 0.75);
  [[0.46, 0.0, 0.7], [0.36, 0.7, 1.15], [0.22, 1.15, 1.6]].forEach(([r, a, b], i) => K.box(STONE(), c - w * r, c + w * r, W1 - 0.4 + a, W1 - 0.4 + b, 0, 0.24 - i * 0.06, ['back'], 1, 0.6));
}
/** the pavement at s0..s1 of the wall being built, over the building's foot (Fifth and 34th climb more than a meter along the block); 0 without terrain */
const paveAt = (s0: number, s1: number) => { let y = -9; for (const s of [s0, (s0 + s1) / 2, s1]) { const p = K.w(s, 0, 1.4), g = T.groundAt(p[0], p[2]); if (g === null) return 0; y = Math.max(y, g + 0.15 - p[1]); } return Math.max(-0.9, Math.min(1.5, y)); };
/** polished black granite near by (kit material 'polish'), plain black on Low */
const black = (g: number, f: (m: MatKey) => void) => { paint(GRANITE, g); if (L < 2) K.uvMap = (s, y, d) => [1000 + s + d, y]; f(L < 2 ? 'polish' : 'roofkit'); K.uvMap = null; };
/** one shop front of glass standing 0.9 m out from the wall: granite foot, panes, a door set back, goods behind, the black band above */
function shop(a: number, b: number, i: number, first: boolean, last: boolean, lettered: boolean) {
  const F = paveAt(a, b), f0 = K.f, SH = SHOP - F, BD = BAND - F; K.f = { ...f0, oy: f0.oy + F }; // the shop stands on its own stretch of pavement; the band above runs level
  const mid = (a + b) / 2, hw = (b - a) / 2, [name, kind] = TRADES[(i * 5 + 3) % TRADES.length], open = i % 4 !== 1, seed = rnd(), y0 = 0.5, y1 = SH - 0.92, sale = i % 5 === 2;
  const glass = (s0: number, s1: number, lo: number, hi: number, d: number) => { K.rgb = T.shopRGB(open, seed, hw, kind, y1 - y0); K.uvMap = (s, y) => [s - mid, y - y0]; K.wall('shopglass', s0, s1, lo, hi, d); K.rgb = null; K.uvMap = null; };
  const door = L < 2 && b - a > 4, ds = i % 2 ? a + 1.35 : b - 1.35, d0 = ds - 0.85, d1 = ds + 0.85, IN = 0.07, DH = Math.min(2.75, y1 - 0.12);
  if (!door) { black(1, (m) => K.box(m, a, b, -1.2, y0, 0, OUT, ['back', 'bottom', 'left', 'right'])); glass(a, b, y0, y1, OUT - 0.01); }
  else {
    for (const [p, q] of [[a, d0], [d1, b]]) if (q - p > 0.05) { black(1, (m) => K.box(m, p, q, -1.2, y0, 0, OUT, ['back', 'bottom', 'left', 'right'])); glass(p, q, y0, y1, OUT - 0.01); }
    glass(d0, d1, DH, y1, OUT - 0.01);
    // the doorway: granite floor, glass sides, a glazed door in a metal frame
    paint([0.2, 0.19, 0.18], 0.7); K.poly('roofkit', [[d0, 0.03, OUT], [d1, 0.03, OUT], [d1, 0.03, IN], [d0, 0.03, IN]], [0, 1, 0]); K.wall('roofkit', d0, d1, -1.2, 0.03, OUT); paint([0.5, 0.48, 0.44], 0.6); K.poly('roofkit', [[d0, DH, IN], [d1, DH, IN], [d1, DH, OUT], [d0, DH, OUT]], [0, -1, 0]);
    for (const [x, q] of [[d0, 1], [d1, -1]]) { black(1, (m) => K.poly(m, q > 0 ? [[x, 0, OUT], [x, 0, IN], [x, y0, IN], [x, y0, OUT]] : [[x, 0, IN], [x, 0, OUT], [x, y0, OUT], [x, y0, IN]], [q, 0, 0])); K.rgb = T.shopRGB(open, seed, hw, kind, y1 - y0); K.uvMap = (_s, y, d) => [d, y - y0]; K.poly('shopglass', q > 0 ? [[x, y0, OUT], [x, y0, IN], [x, DH, IN], [x, DH, OUT]] : [[x, y0, IN], [x, y0, OUT], [x, DH, OUT], [x, DH, IN]], [q, 0, 0]); K.rgb = null; K.uvMap = null; }
    paint(ALU, 0.9); K.box('roofkit', d0, d1, 0.03, 0.3, IN, IN + 0.05, ['back']); K.box('roofkit', d0, d1, 2.2, 2.32, IN, IN + 0.06, ['back']); for (const x of [d0 + 0.06, ds - 0.5, ds + 0.5, d1 - 0.06]) K.box('roofkit', x - 0.045, x + 0.045, 0.03, DH, IN, IN + 0.06, ['back']); glass(d0, d1, 0.3, DH, IN + 0.01); paint(STEEL, 1.2); K.box('roofkit', ds + 0.32, ds + 0.36, 0.95, 1.35, IN + 0.05, IN + 0.12, ['back']);
  }
  // moulded aluminium posts at the shop's ends and between its panes, finials on the band
  if (L < 2) { paint(METAL, 1); const post = (x: number, w: number, y: number, p: number) => K.box('nickel', x - w / 2, x + w / 2, 0, y, OUT - 0.03, OUT + p, ['back', 'bottom'], 1, 0.6);
    post(a, 0.2, BD + 0.35, 0.12); if (last) post(b, 0.2, BD + 0.35, 0.12); if (!door) post(mid, 0.07, y1, 0.04); else if (i % 2) post((d1 + b) / 2, 0.07, y1, 0.04); else post((a + d0) / 2, 0.07, y1, 0.04); K.box('nickel', a, b, y1 - 0.03, y1 + 0.04, OUT - 0.02, OUT + 0.04, ['back', 'left', 'right']); }
  for (const [x, on] of [[a, first], [b, last]] as [number, boolean][]) if (on) { const q = x === a ? -1 : 1; K.rgb = T.shopRGB(open, seed, hw, kind, y1 - y0); K.uvMap = (_s, y, d) => [d, y - y0]; K.poly('shopglass', q < 0 ? [[x, y0, 0], [x, y0, OUT], [x, y1, OUT], [x, y1, 0]] : [[x, y0, OUT], [x, y0, 0], [x, y1, 0], [x, y1, OUT]], [q, 0, 0]); K.rgb = null; K.uvMap = null; black(1, (m) => K.poly(m, q < 0 ? [[x, -1.2, 0], [x, -1.2, OUT], [x, y0, OUT], [x, y0, 0]] : [[x, -1.2, OUT], [x, -1.2, 0], [x, y0, 0], [x, y0, OUT]], [q, 0, 0])); }
  // over the glass the ceiling was dropped long ago: the transom is painted out, each shop its own way
  paint(([[0.42, 0.39, 0.31], [0.13, 0.19, 0.16], [0.36, 0.35, 0.33], [0.24, 0.1, 0.07], [0.3, 0.33, 0.35], [0.45, 0.4, 0.25]] as V3[])[(i * 5 + 1) % 6], 0.85); K.wall('roofkit', a, b, y1, SH, OUT - 0.012, [0.75, 0.75, 0.55, 0.55]); if (first) K.poly('roofkit', [[a, y1, 0], [a, y1, OUT], [a, SH, OUT], [a, SH, 0]], [-1, 0, 0], 0.6); if (last) K.poly('roofkit', [[b, y1, OUT], [b, y1, 0], [b, SH, 0], [b, SH, OUT]], [1, 0, 0], 0.6);
  // the band: black granite between aluminium mouldings
  black(1.1, (m) => K.box(m, a, b, SH, BD, 0, OUT + 0.02, ['back', ...(first ? [] : ['left']), ...(last ? [] : ['right'])], 1, 0.8));
  if (L < 2) { paint(METAL, 1); for (const y of [SH + 0.02, BD - 0.26, BD - 0.12]) K.box('nickel', a, b, y, y + 0.07, OUT, OUT + 0.07, ['back', 'left', 'right']); }
  if (L < 2 && (lettered || i % 2 === 0)) { paint(sale ? [0.75, 0.06, 0.04] : [0.62, 0.6, 0.54], 1); const size = 0.42, room = b - a - 0.6, want = name.length * 0.95 * size; letters(K, 'roofkit', name, mid, SH + 0.24, OUT + 0.03, Math.min(size, (size * room) / want), 0.03, 2, 0.16); }
  if (open) { K.rgb = [0.75 + seed * 0.4, hw - 0.1, 0]; K.uvMap = (s, _y, d) => [s - mid, d - OUT]; T.pavePool(K, a - 1.8, b + 1.8, OUT + 0.02, 4.1); K.rgb = null; K.uvMap = null; }
  K.f = f0;
}
/** the front of a stylized eagle, how far out of the wall at (u, v): u -1 to 1 across, v 0 to 1 from the claws to the crown; `q`: the way its head turns. LP-2000 names two over the
 *  main door and does not describe them: the cut is ours */
function eagleAt(u: number, v: number, q: number) {
  const s = Math.abs(u), dome = (x: number, y: number, rx: number, ry: number, h: number, k = 0.5) => { const r = (x / rx) ** 2 + (y / ry) ** 2; return r < 1 ? h * (1 - r) ** k : 0; }, fr = (x: number) => x - Math.floor(x); let h = 0;
  // the wings, folded and squared: long quills in four layers under three rows of small feathers
  const out = v < 0.7 ? 0.6 + 0.36 * (v / 0.7) ** 0.7 : 0.96 - (v - 0.7) * 0.35, lid = 0.9 - Math.max(0, s - 0.45) ** 2 * 0.55, foot = 0.02 + Math.max(0, 0.62 - s) * 0.12 + Math.max(0, s - 0.55) * 0.55;
  if (s > 0.2 && s < out && v < lid && v > foot) { const t = (s - 0.2) / (out - 0.2); if (v < 0.6) { const f = fr(t * 4), n = Math.floor(t * 4); h = 0.5 - n * 0.05 - 0.05 * f ** 2 - 0.085 * Math.max(0, 1 - Math.min(f, 1 - f) / 0.24); } else { const row = Math.floor((v - 0.6) / 0.1), f = fr(t * 6 + row * 0.5) - 0.5, y = fr((v - 0.6) / 0.1); h = 0.52 + row * 0.02 - t * t * 0.16 - 0.075 * Math.max(0, 1 - Math.max(0, y - f * f * 1.2) / 0.34); } }
  // breast and legs, cut into scallops
  const B = dome(u, v - 0.46, 0.36, 0.42, 0.74); if (B > 0) { const row = Math.floor(v * 12), f = fr(u * 5.5 + (row % 2) * 0.5) - 0.5, y = fr(v * 12); h = Math.max(h, B - (v < 0.76 ? 0.05 * Math.max(0, 1 - Math.max(0, y - f * f * 1.8) / 0.4) : 0)); }
  for (const e of [-0.17, 0.17]) { h = Math.max(h, dome(u - e, v - 0.17, 0.13, 0.17, 0.62), v < 0.09 && Math.abs(u - e) < 0.15 ? 0.7 - (fr((u - e) * 10 + 0.5) < 0.16 ? 0.09 : 0) - (0.09 - v) * 0.3 : 0); }
  // neck and head in profile, a heavy brow, a hooked beak
  h = Math.max(h, dome(u, v - 0.8, 0.2, 0.17, 0.72), dome(u - q * 0.02, v - 0.9, 0.17, 0.095, 0.8)); const x = u * q; if (x > 0.08 && x < 0.34) { const up = 0.925 - Math.max(0, x - 0.2) ** 2 * 3.2, lo = x < 0.24 ? 0.872 : 0.872 - (x - 0.24) * 0.5; if (v < up && v > lo) h = Math.max(h, 0.7 - (x - 0.08) * 0.6); } if ((x - 0.075) ** 2 / 0.0011 + (v - 0.915) ** 2 / 0.00018 < 1) h -= 0.09;
  return h;
}
function eagle(c: number, y: number, q: number) {
  if (L === 2) { paint(null, 1); K.box(STONE(), c - 0.75, c + 0.75, y, y + 2.6, 0.1, 0.6, ['back', 'bottom'], 1, 0.7); K.box(STONE(), c - 0.2, c + 0.2, y + 2.6, y + 3.1, 0.2, 0.75, ['back', 'bottom'], 1, 0.7); return; }
  const W = 1.12, H = 3.1, nx = L ? 34 : 64, ny = L ? 46 : 88, at = (i: number, j: number) => { const u = (i / nx) * 2 - 1, v = j / ny; return i <= 0 || i >= nx || j >= ny || j < 0 ? 0 : eagleAt(u, v, q); }, G = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => at(i, j) * 0.95)), dx = (2 * W) / nx, dy = H / ny, g = (i: number, j: number) => G[Math.max(0, Math.min(ny, j))][Math.max(0, Math.min(nx, i))];
  const P = (i: number, j: number): V3 => [c - W + i * dx, y + j * dy, g(i, j) + 0.002], N = (i: number, j: number): V3 => { const a = -(g(i + 1, j) - g(i - 1, j)) / (2 * dx), b = -(g(i, j + 1) - g(i, j - 1)) / (2 * dy), l = Math.hypot(a, b, 1); return [a / l, b / l, 1 / l]; };
  /* soot sits in the cuts and under the wings; rain keeps the breast and the crown pale */ const C = (i: number, j: number): V3 => { const m = (g(i - 2, j) + g(i + 2, j) + g(i, j - 2) + g(i, j + 2)) / 4, k = Math.max(0.42, Math.min(1.06, 0.9 + (g(i, j) - m) * 2.2 + N(i, j)[1] * 0.14)); return [k, k * 0.99, k * 0.97]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const I = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as P2[]; if (I.every(([a, b]) => g(a, b) < 0.01)) continue; const p = I.map(([a, b]) => P(a, b)); K.lit(STONE(), p, I.map(([a, b]) => N(a, b)), I.map(([a, b]) => C(a, b)), p.map((v) => [v[0], v[1]])); }
}
/** an entrance bay: stone surround standing proud, a tall window in three, doors, and on the side streets a metal canopy */
function entrance(a: number, b: number, main: boolean) {
  const c = (a + b) / 2, hw = main ? 3.1 : 2.75, P = main ? 0.45 : 0.25, y1 = main ? 16.2 : 16.0, lo = main ? 5.9 : 6.6, F = paveAt(c - 1.5, c + 1.5);
  const hole = { s0: c - hw, s1: c + hw, y0: lo, y1, arch: false }, rise = (main ? 2.95 : 3.6) - Math.min(0, F);
  // the wall behind and the surround
  paint(null, 0.95); const door = { s0: c - hw, s1: c + hw, y0: -1.2, y1: rise + F, arch: false }, at = { s0: c - 1.75, s1: c + 1.75, y0: A0, y1: A1, arch: false };
  if (L === 2) { for (const [p, q, u, v] of [[a, c - hw, -1.2, TOP], [c + hw, b, -1.2, TOP], [c - hw, c + hw, rise + F, lo], [c - hw, c + hw, y1, A0], [c - hw, at.s0, A0, A1], [at.s1, c + hw, A0, A1], [c - hw, c + hw, A1, TOP]] as [number, number, number, number][]) K.wall(STONE(), p, q, u, v); }
  else { T.wallWithHoles(K, STONE(), a, b, -1.2, 5.6, [door]); T.wallWithHoles(K, STONE(), a, b, 5.6, 17.3, [hole]); noRelief(K, () => T.wallWithHoles(K, STONE(), a, b, 17.3, TOP, [at])); }
  if (main && L < 2) { granite(K, c - hw, c + hw, rise + F, 5.25, 0.03, 3); granite(K, c - hw, c + hw, 5.58, lo, 0.03, 3); for (const q of [-1, 1]) graniteSide(K, c + q * hw, -q, 0, 5.95, rise + F - 0.1); for (let i = 0, n = L ? 31 : 62; i < n; i++) { const w = (2 * hw) / n, x = c - hw + i * w; granite(K, x + w * 0.2, x + w * 0.8, 5.22, 5.6, 0.075); granite(K, x, x + w, 5.2, 5.64, 0.01); } // (black granite under the tall window, a row of short flutes in it)
    paint(null, 0.55); K.poly(STONE(), [[c - hw, lo, 0], [c - hw, lo, -0.4], [c - hw, y1, -0.4], [c - hw, y1, 0]], [1, 0, 0]); K.poly(STONE(), [[c + hw, lo, -0.4], [c + hw, lo, 0], [c + hw, y1, 0], [c + hw, y1, -0.4]], [-1, 0, 0]); K.poly(STONE(), [[c - hw, y1, 0], [c - hw, y1, -0.4], [c + hw, y1, -0.4], [c + hw, y1, 0]], [0, -1, 0]); granite(K, c - hw, c + hw, lo - 0.02, lo + 0.02, 0.03); K.poly('roofkit', [[c - hw, lo + 0.01, -0.4], [c - hw, lo + 0.01, 0.03], [c + hw, lo + 0.01, 0.03], [c + hw, lo + 0.01, -0.4]], [0, 1, 0], 0.1); lattice(K, c - hw, c + hw, lo, y1, -0.4, (p, q, u, v, d) => pane(p, q, u, v, d, rnd() < 0.1, rnd())); K.resetState(0.95); }
  else tall(hole, 0.5, 3, 3);
  tall(at, 0.35, 2, 1);
  if (L < 2) {
    for (const q of [-1, 1]) { const x = c + q * (hw + (main ? 0.96 : 0.6)), w = main ? 1.86 : 0.9; if (main) { granite(K, q < 0 ? a - 0.05 : c + hw, q < 0 ? c - hw : b + 0.05, -1.2, 5.95, 0.14); reeded(K, x, w, 5.95, 17.6, 0.5, L === 0); K.resetState(0.98); eagle(x, 17.6, -q); continue; } paint(null, 0.98); K.box(STONE(), x - w / 2, x + w / 2, -1.2, main ? 17.6 : 17.2, 0, P, ['back', 'bottom'], 1, 0.8); for (const r of [-0.27, 0, 0.27]) K.box(STONE(), x + r * w - 0.09, x + r * w + 0.09, 1.2, main ? 17.0 : 16.6, P, P + 0.09, ['back'], 1, 0.75); }
  }
  if (main && L < 2) { paint([0.33, 0.25, 0.12], 1); letters(K, 'roofkit', 'EMPIRE STATE', c, 21.15, 0, 0.92, 0.07, L, 0.22); }
  const dy = rise, f0 = K.f; K.f = { ...f0, oy: f0.oy + F }; // from here down everything stands on the pavement in front of the door
  // the doors, set back: two in the middle, a revolving door each side, light behind them
  const D = L === 2 ? 0 : main ? -1.15 : -1.5, room = (s0: number, s1: number, u: number, v: number, d: number) => { K.rgb = T.shopRGB(true, main ? 0.42 : 0.17, hw, 13, dy); if (main && L < 2) K.rgb[0] += CLEAR; K.uvMap = (s, y) => [s - c, y]; K.wall(main && L < 2 ? 'clearglass' : 'shopglass', s0, s1, u, v, d); K.rgb = null; K.uvMap = null; };
  room(c - hw, c + hw, 0.04, dy, D); if (main && L < 2) { hall(K, c, D - 0.03, true); K.resetState(0.93); }
  if (L === 2) { paint(GRANITE); K.wall('roofkit', c - hw, c + hw, -1.2, 0.04, 0); }
  else {
    const MARB: V3 = [0.24, 0.24, 0.24]; if (main) { graniteSide(K, c - hw, 1, D, dy); graniteSide(K, c + hw, -1, D, dy); band(K, c - hw - 0.22, c + hw + 0.22, 2.72, 3.4, 0.1); paint([0.66, 0.66, 0.64], 1); const arc = (x: number, y: number, a: number, b: number, t0: number, t1: number): P2[] => Array.from({ length: 17 }, (_, i): P2 => { const t = ((t0 + ((t1 - t0) * i) / 16) * Math.PI) / 180; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; }), cast = (x: number, P: P2[]) => { // cast numerals: one unbroken stroke, its front flat, its edges returned to the band
        const S = P.map(([u, v]): P2 => [c + x + u * 0.2, 2.905 + v * 0.31]), h = 0.026, N = S.map((_, i): P2 => { const A = S[Math.max(0, i - 1)], M = S[i], Z = S[Math.min(S.length - 1, i + 1)], n = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, p = i ? n(A, M) : n(M, Z), q = i < S.length - 1 ? n(M, Z) : p, k = 1 / Math.max(0.55, Math.sqrt((1 + p[0] * q[0] + p[1] * q[1]) / 2)), l = Math.hypot(p[0] + q[0], p[1] + q[1]) || 1; return [((p[0] + q[0]) / l) * k, ((p[1] + q[1]) / l) * k]; }), O = (i: number, s: number, z: number): V3 => [S[i][0] + N[i][0] * h * s, S[i][1] + N[i][1] * h * s, z];
        for (let i = 0; i + 1 < S.length; i++) { K.poly('roofkit', [O(i, -1, 0.215), O(i + 1, -1, 0.215), O(i + 1, 1, 0.215), O(i, 1, 0.215)], [0, 0, 1]); K.poly('roofkit', [O(i, 1, 0.215), O(i + 1, 1, 0.215), O(i + 1, 1, 0.12), O(i, 1, 0.12)], [N[i][0], N[i][1], 0], 0.6); K.poly('roofkit', [O(i + 1, -1, 0.215), O(i, -1, 0.215), O(i, -1, 0.12), O(i + 1, -1, 0.12)], [-N[i][0], -N[i][1], 0], 0.45); } };
     cast(-0.36, [...arc(0.45, 0.75, 0.42, 0.25, 155, -80), ...arc(0.45, 0.27, 0.47, 0.27, 80, -150)]); cast(-0.1, [[0.93, 1], [0.2, 1], [0.13, 0.55], ...arc(0.47, 0.33, 0.46, 0.33, 118, -145)]); cast(0.16, arc(0.5, 0.5, 0.45, 0.5, 90, -270)); // (the house number, cut from bar)
      } else { paint(MARB, 0.8);
    K.poly('roofkit', [[c - hw, -0.1, 0], [c - hw, -0.1, D], [c - hw, dy, D], [c - hw, dy, 0]], [1, 0, 0]); K.poly('roofkit', [[c + hw, -0.1, D], [c + hw, -0.1, 0], [c + hw, dy, 0], [c + hw, dy, D]], [-1, 0, 0]); } paint([0.55, 0.52, 0.45], 0.8); K.poly('roofkit', [[c - hw, dy, 0], [c - hw, dy, D], [c + hw, dy, D], [c + hw, dy, 0]], [0, -1, 0]);
    paint([0.24, 0.23, 0.22], 0.7); K.poly('roofkit', [[c - hw, 0.03, 0.3], [c + hw, 0.03, 0.3], [c + hw, 0.03, D], [c - hw, 0.03, D]], [0, 1, 0]); K.box('roofkit', c - hw, c + hw, -1.2, 0.03, 0, 0.3, ['back', 'bottom', 'top']);
    // two doors in the middle, a revolving door each side of them; metal panels over the heads, round medals on them, glass above
    const r = main ? 0.98 : 0.84, xc = main ? 2.02 : 1.82, M = main ? BRONZE : NICKEL, B: MatKey = main ? POLISH : 'roofkit', wing = c - 0.94, F0 = L === 0; for (const q of [-1, 1]) turning(K, T, c + q * xc, D, r, B, M, F0, 0.3 + ((c * 7 + q * 3 + 100) % 10) / 14);
    paint(M, 1); for (const [p, q] of [[-hw, -xc - r - 0.02], [-xc + r + 0.02, -0.98], [0.98, xc - r - 0.02], [xc + r + 0.02, hw]]) if (q > p) K.box(B, c + p, c + q, 0.03, 2.62, D, D + 0.1, ['back']);
    K.box(B, c - hw, c + hw, 2.62, main ? 2.95 : 2.72, D, D + 0.14, ['back']); if (!main) { paint(M, 0.75); K.wall('roofkit', c - hw, c + hw, 2.72, 3.42, D + 0.05); paint(M, 1.5); for (let i = 0; i < 5; i++) for (let x = -hw + 0.02; x < hw - 0.1; x += F0 ? 0.28 : 0.56) { const w = F0 ? 0.28 : 0.56, y = 2.78 + i * 0.125; for (const [u, v] of [[0, 0.05], [w / 2, -0.05]]) K.poly('roofkit', [[c + x + u, y - v + 0.05, D + 0.056], [c + Math.min(hw, x + u + w / 2), y + v + 0.05, D + 0.056], [c + Math.min(hw, x + u + w / 2), y + v + 0.08, D + 0.056], [c + x + u, y - v + 0.08, D + 0.056]], [0, 0, 1]); }
    paint(M, 1); K.box(B, c - hw, c + hw, 3.42, 3.52, D, D + 0.14, ['back']); for (const x of [-hw + 0.04, -hw / 3, hw / 3, hw - 0.04]) K.box(B, c + x - 0.04, c + x + 0.04, 3.52, dy, D, D + 0.08, ['back']); }
    for (const q of [0, 1]) { const a = wing + q * 0.94, b = a + 0.94; paint(M, 1); for (const [p, w] of [[a + 0.01, 0.1], [b - 0.11, 0.1]]) K.box(B, p, p + w, 0.05, 2.6, D + 0.01, D + 0.07, ['back']); K.box(B, a + 0.11, b - 0.11, 0.05, 0.4, D + 0.01, D + 0.07, ['back']); K.box(B, a + 0.11, b - 0.11, 2.44, 2.6, D + 0.01, D + 0.07, ['back']); paint(M, 0.55); K.box(B, a + 0.11, b - 0.11, 0.05, 0.3, D + 0.07, D + 0.078, ['back']);
      const h = q ? a + 0.17 : b - 0.17; paint([0.5, 0.36, 0.16], 1.1); K.bar(B, [h, 0.95, D + 0.14], [h, 1.55, D + 0.14], 0.04); for (const y of [1.0, 1.5]) K.bar(B, [h, y, D + 0.06], [h, y, D + 0.14], 0.03); }
    paint([0.42, 0.33, 0.18], 0.95); K.box('roofkit', wing, wing + 1.88, 0.03, 0.045, D - 0.02, D + 0.22, ['back', 'bottom']); paint([0.3, 0.28, 0.25], 0.9); K.poly('roofkit', [[wing + 0.25, 0.034, D + 1.3], [wing + 1.63, 0.034, D + 1.3], [wing + 1.5, 0.034, D + 0.25], [wing + 0.38, 0.034, D + 0.25]], [0, 1, 0]);
    if (main) ceilingLight(K, c, dy, D / 2 - 0.05, 1.5, 0.2); else { paint([1, 0.82, 0.55]); K.box('globe', c - 0.7, c + 0.7, dy - 0.05, dy, D * 0.7, D * 0.3, ['top']); } // the lamp in the recess
  }
  if (!main) { // the canopy: a tray of three metal bands with round corners, lit underneath
    const w = hw + 0.6, out = 2.7, y0 = 4.25, y2 = 5.35, r = 0.7, n = L === 2 ? 1 : 4, edge: P2[] = [[-w, 0], ...Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI / 2; return [-w + r - r * Math.cos(t), out - r + r * Math.sin(t)] as P2; }), ...Array.from({ length: n + 1 }, (_, i) => { const t = (1 - i / n) * Math.PI / 2; return [w - r + r * Math.cos(t), out - r + r * Math.sin(t)] as P2; }), [w, 0]];
    for (let j = 0; j < (L === 2 ? 1 : 3); j++) { const p = L === 2 ? 0 : 0.05, a0 = y0 + (L === 2 ? 0 : j * 0.37), a1 = L === 2 ? y2 : a0 + 0.3, e = (v: P2, y: number): V3 => [c + v[0] * (1 + p / w), y, v[1] + (v[1] ? p : 0)]; paint(ALU, 1); K.strip('roofkit', edge.map((v) => e(v, a0)), edge.map((v) => e(v, a1))); paint(GRANITE, 1); if (L < 2 && j < 2) K.strip('roofkit', edge.map((v) => [c + v[0], a1, v[1]] as V3), edge.map((v) => [c + v[0], a1 + 0.07, v[1]] as V3)); }
    paint(ALU, 0.7); K.poly('roofkit', edge.map((v) => [c + v[0], y2, v[1]] as V3), [0, 1, 0]); paint([0.6, 0.57, 0.5], 0.9); K.poly('roofkit', [...edge].reverse().map((v) => [c + v[0], y0, v[1]] as V3), [0, -1, 0]); if (L < 2) { paint([1, 0.84, 0.6]); for (const q of [-1, 0, 1]) K.box('globe', c + q * 1.9 - 0.28, c + q * 1.9 + 0.28, y0 - 0.05, y0, 1.1, 1.65, ['top']); }
    K.rgb = [0.9, w - 0.4, 0]; K.uvMap = (s, _y, d) => [s - c, d - 0.6]; T.pavePool(K, c - w - 1, c + w + 1, 0.62, 4.4); K.rgb = null; K.uvMap = null;
  }
  K.f = f0;
}
/** a parapet's top and its inner side */
function inner(len: number, y0: number, y1: number, m: MatKey) { K.poly(m, [[0, y1, 0], [len, y1, 0], [len, y1, -0.6], [0, y1, -0.6]], [0, 1, 0]); K.poly(m, [[len, y0, -0.6], [0, y0, -0.6], [0, y1, -0.6], [len, y1, -0.6]], [0, 0, -1], 0.7); }
/** the base's far version, from the Hudson side of a kilometre: stone, one dark quad a bay, the shop line */
function baseFar(s: Side, oy: number) {
  const [a, b] = ends(BASE, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; K.col = null; K.grime = 0.92;
  if (s === 'W') { K.wall(STONE(), 0, len, 0, TOP); return; }
  paint([0.05, 0.05, 0.055]); K.wall('paint', 0, len, -1.2, BAND); paint(null, 0.92); K.wall(STONE(), 0, len, BAND, W0); K.wall(STONE(), 0, len, W1, TOP); let x = 0;
  for (const q of layout(s, len)) { if (q.k === 'end') continue; const m = (q.a + q.b) / 2, w = (q.b - q.a) * 0.34; paint(null, 0.92); K.wall(STONE(), x, m - w, W0, W1); K.col = SPANDREL; K.grime = 1; W!.windows(m - w, m + w, W0, W1, 3); x = m + w; } paint(null, 0.92); K.wall(STONE(), x, len, W0, W1);
}
function base(s: Side, oy: number) {
  const [a, b] = ends(BASE, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; K.resetState(0.93);
  if (s === 'W') { K.wall(STONE(), 0, len, -1.2, TOP, 0, [0.7, 0.7, 0.85, 0.85]); inner(len, BASE.h, TOP, STONE()); return; } // the lot line
  const bays = layout(s, len); let n = s === 'E' ? 0 : s === 'N' ? 7 : 19, prev: Bay | null = null;
  bays.forEach((q, i) => {
    const next = bays[i + 1] ?? null, w = q.b - q.a, c = (q.a + q.b) / 2; paint(null, 0.93);
    if (q.k === 'door') { entrance(q.a, q.b, s === 'E'); prev = q; return; }
    const hs: Hole[] = [], as: Hole[] = [];
    if (q.k !== 'end') { const m = q.k === 'half' ? [c] : [c - 1.22, c + 1.22]; for (const x of m) { hs.push({ s0: x - 0.96, s1: x + 0.96, y0: W0, y1: W1, arch: false }); as.push({ s0: x - 0.86, s1: x + 0.86, y0: A0, y1: A1, arch: false }); } }
    K.wall(STONE(), q.a, q.b, -1.2, BAND);
    if (L === 2) for (const [set, y0, y1] of [[hs, BAND, 17.4], [as, 17.4, TOP]] as [Hole[], number, number][]) { let x = q.a; const y = set[0] ?? { y0: y1, y1 }; K.wall(STONE(), q.a, q.b, y0, y.y0); K.wall(STONE(), q.a, q.b, y.y1, y1); for (const h of set) { K.wall(STONE(), x, h.s0, h.y0, h.y1); x = h.s1; } if (set.length) K.wall(STONE(), x, q.b, set[0].y0, set[0].y1); }
    else { T.wallWithHoles(K, STONE(), q.a, q.b, BAND, 17.4, hs); noRelief(K, () => T.wallWithHoles(K, STONE(), q.a, q.b, 17.4, TOP, as)); }
    for (const h of hs) tall(h, 0.42, 1, 3); for (const h of as) tall(h, 0.32, 1, 1);
    if (L < 2) {
      if (q.k === 'bay') { paint(null, 0.95); K.box(STONE(), c - 0.2, c + 0.2, BAND, W1 + 0.5, 0, 0.1, ['back', 'bottom'], 1, 0.75); K.box(STONE(), c - 0.24, c + 0.24, A0 - 0.35, A1 + 0.35, 0, 0.12, ['back'], 1, 0.7); }
      for (const h of as) { streak(h.s0 - 0.1, h.s1 + 0.1, A0 - 0.02, 1.2, 0.4 + rnd() * 0.3); }
      if (q.k === 'end') pier(c, w); else if (prev?.k !== 'door') pier(q.a, 1.35); if (next?.k === 'end' || !next) void 0;
      if (rnd() < 0.8) streak(q.a - 0.5, q.a + 0.6, TOP - 0.3, 2.5 + rnd() * 3, 0.35 + rnd() * 0.35);
      if (q.k !== 'end') { paint(null, 0.95); K.box(STONE(), q.a - 0.42, q.a + 0.42, A0 - 0.2, A1 + 0.5, 0, 0.14, ['back'], 1, 0.7); } // the attic's squat stone panels
    }
    paint(null, 0.95); K.box(STONE(), q.a, q.b, TOP - 0.55, TOP, 0, 0.1, ['back', 'left', 'right'], 1, 0.6); if (L < 2) K.box(STONE(), q.a, q.b, 17.42, 17.62, 0, 0.12, ['back', 'left', 'right'], 1, 0.6);
    prev = q;
  });
  K.resetState(0.9); inner(len, BASE.h, TOP, STONE());
  // the shops between the doors, one to three bays each
  let run: P2 | null = null; const runs: P2[] = []; for (const q of bays) { if (q.k === 'door') { if (run) runs.push(run); run = null; } else run = run ? [run[0], q.b] : [q.a, q.b]; } if (run) runs.push(run);
  runs.forEach(([r0, r1], j) => { const a0 = r0 + (j ? 0.35 : 0.5), b0 = r1 - (j === runs.length - 1 ? 0.5 : 0.35), m = Math.max(2, Math.round((b0 - a0) / (s === 'E' ? 7.6 : 7.2))), w: number[] = Array.from({ length: m }, (_, i) => 1 + (((i * 7 + j * 3 + n) % 5) - 2) * 0.09), sum = w.reduce((p, q) => p + q, 0); let x = a0; w.forEach((v, i) => { const e = x + ((b0 - a0) * v) / sum; shop(x, e, n++, i === 0, i === m - 1, s === 'E' || L === 0); x = e; }); });
}
/** the plain building behind on W 33rd St: brick, four rows of windows, two freight doors */
function annex(oy: number) {
  for (const s of ['S', 'W', 'N'] as const) {
    const [a, b] = ends(ANNEX, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; K.resetState(0.9); const top = ANNEX.h + 0.9;
    if (!FAR) inner(len, ANNEX.h, top, 'brick_soot'); if (s !== 'S' || FAR) { K.wall(FAR ? STONE() : 'brick_soot', 0, len, -1.2, top, 0); continue; }
    const cols = 5, bw = len / cols, rows = [5.4, 9.1, 12.8, 16.5]; let y = 4.6; const doors: Hole[] = [1, 3].map((i) => ({ s0: (i + 0.5) * bw - 1.7, s1: (i + 0.5) * bw + 1.7, y0: 0.05, y1: 3.5, arch: false }));
    if (L === 2) K.wall('brick_soot', 0, len, -1.2, 4.6); else { K.wall('brick_soot', 0, len, -1.2, 0.05); T.wallWithHoles(K, 'brick_soot', 0, len, 0.05, 4.6, doors); }
    for (const d of doors) { const D = L === 2 ? 0.01 : -0.3; K.resetState(0.8); if (L === 2) K.col = [0.16, 0.16, 0.17]; K.wall(L === 2 ? 'paint' : 'gate', d.s0, d.s1, d.y0, d.y1, D); if (L < 2) { K.poly('brick_soot', [[d.s0, 0.05, 0], [d.s0, 0.05, D], [d.s0, 3.5, D], [d.s0, 3.5, 0]], [1, 0, 0], 0.5); K.poly('brick_soot', [[d.s1, 0.05, D], [d.s1, 0.05, 0], [d.s1, 3.5, 0], [d.s1, 3.5, D]], [-1, 0, 0], 0.5); K.poly('brick_soot', [[d.s0, 3.5, 0], [d.s0, 3.5, D], [d.s1, 3.5, D], [d.s1, 3.5, 0]], [0, -1, 0], 0.4); K.poly('stone', [[d.s0, 0.05, 0], [d.s1, 0.05, 0], [d.s1, 0.05, D], [d.s0, 0.05, D]], [0, 1, 0], 0.5); } }
    for (const r of rows) { const hs = Array.from({ length: cols }, (_, i) => ({ s0: (i + 0.5) * bw - 1.1, s1: (i + 0.5) * bw + 1.1, y0: r, y1: r + 2.1, arch: false })); K.resetState(0.92); if (L === 2) K.wall('brick_soot', 0, len, y, r + 3.7 > 20 ? top : r + 3.0); else T.wallWithHoles(K, 'brick_soot', 0, len, y, r + 3.7 > 20 ? top : r + 3.0, hs); y = r + 3.0;
      for (const h of hs) { const D = L === 2 ? 0.015 : -0.2; pane(h.s0, h.s1, h.y0, h.y1, D, rnd() < 0.1, rnd()); if (L < 2) { K.resetState(0.9); K.poly('brick_soot', [[h.s0, h.y0, 0], [h.s0, h.y0, D - 0.02], [h.s0, h.y1, D - 0.02], [h.s0, h.y1, 0]], [1, 0, 0], 0.55); K.poly('brick_soot', [[h.s1, h.y0, D - 0.02], [h.s1, h.y0, 0], [h.s1, h.y1, 0], [h.s1, h.y1, D - 0.02]], [-1, 0, 0], 0.55); K.poly('brick_soot', [[h.s0, h.y1, 0], [h.s0, h.y1, D - 0.02], [h.s1, h.y1, D - 0.02], [h.s1, h.y1, 0]], [0, -1, 0], 0.4); K.box('stone', h.s0 - 0.1, h.s1 + 0.1, h.y0 - 0.14, h.y0, D, 0.1, ['back'], 0.9, 0.5); } } }
    K.resetState(0.85); K.box('stone', 0, len, top - 0.2, top, -0.3, 0.06, ['back', 'left', 'right']);
  }
  roof(ANNEX, oy, 0.9);
}

function build(k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') {
  const distant = part === 'distant';
  K = k; T = t; L = distant ? 2 : lod; FAR = distant; n0 = 1931; k.resetState();
  k.tint = { limestone_smooth: [0.95, 0.94, 0.92], esbstone: [0.96, 0.95, 0.94], brick_soot: [1.1, 1.1, 1.1] }; // soot of twelve years since the washing of 1962
  if (part === 'flood') { flood(oy); return; }
  W = distant ? farOnly(k, [0.475, 0.44, 0.365]) : null;
  for (const s of ['E', 'N', 'S', 'W'] as const) (distant ? baseFar : base)(s, oy);
  roof(BASE, oy, 1.0); annex(oy);
  for (const st of STEPS) { for (const s of ['E', 'N', 'W', 'S'] as const) { k.resetState(); side(st, s, oy); } if (!distant || st.h > 100 || st.h < 93) roof(st, oy, 1.1); }
  mast(oy);
}
/** The floodlights, white, from the 72nd floor up (since 1964; off from November 1973 to early July 1974): the stone between the window strips and the metal of
 *  the mast again, lit, half a metre in front of themselves. Lamps stand on every setback and shine up, so each step is brightest at its foot. */
function flood(oy: number) {
  const W: V3 = [1.0, 0.95, 0.82], P = 0.5, glow = (v: number): V3 => [W[0] * v, W[1] * v, W[2] * v];
  const quad = (s0: number, s1: number, y0: number, y1: number, v0: number, v1: number, d: number) => { K.col = glow(1); K.grime = 1; K.wall('globe', s0, s1, y0, y1, d, [v0, v0, v1, v1]); };
  for (const st of STEPS) { if (st.h <= 264) continue; for (const s of ['E', 'N', 'W', 'S'] as const) {
    const [a, b] = ends(st, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; const at = (q: number) => under(fr.ox + fr.tx * q + fr.nx * 0.45, fr.oz + fr.tz * q + fr.nz * 0.45);
    const bays = st.bays?.[s] ?? '', bw = (len - 1.2) / Math.max(1, bays.length), xs = [0, ...[...bays].flatMap((ch, i) => { const c = 0.6 + (i + 0.5) * bw, w = WIDTH[+ch] / 2; return [c - w, c + w]; }), len];
    for (let i = 0; i + 1 < xs.length; i++) { const m = (xs[i] + xs[i + 1]) / 2, from = Math.max(264, at(m)); if (from >= st.h - 0.8) continue; const top = st.h + 1.1;
      if (i % 2) quad(xs[i], xs[i + 1], st.h - 0.3, top, 0.46, 0.44, P); else { const mid = from + (top - from) * 0.4; quad(xs[i], xs[i + 1], from, mid, 0.95, 0.66, P); quad(xs[i], xs[i + 1], mid, top, 0.66, 0.44, P); } } } }
  // the mast: its foot, the shaft's corners and wings, the cone
  for (const [hx, hz, y0, y1] of [[17.7, 10.5, 326.4, 328], [11.4, 8.4, 328, 331.2], [9.2, 7.6, 331.2, 334]]) for (const s of ['E', 'W', 'N', 'S'] as const) { const [a, b] = ends({ x0: CX - hx, x1: CX + hx, z0: CZ - hz, z1: CZ + hz }, s), { fr, L: len } = T.frameFor(a, b, oy); K.f = fr; quad(0, len, y0, y1, y0 > 330 ? 0.4 : 0.07, y0 > 330 ? 0.25 : 0.05, 0.4); } // (the deck and the first metal steps stay a dark band)
  K.f = frame(CX, oy, CZ, 1, 0, 0, 1); K.col = glow(1); const N = 16, ring = (r: number, y: number): V3[] => Array.from({ length: N + 1 }, (_, i) => [Math.cos((i / N) * Math.PI * 2) * r, y, Math.sin((i / N) * Math.PI * 2) * r]);
  for (const [r0, r1, y0, y1, v] of [[5.95, 5.8, 374.6, 375.6, 0.5], [4.7, 4.75, 375.6, 377.5, 0.14], [4.75, 5.65, 377.5, 380.6, 0.1]]) { K.grime = v; K.strip('globe', ring(r0, y0), ring(r1, y1), true); }
  for (let i = 0; i < N; i++) { const metal = Math.round(((i + 0.5) / N) * 8) % 2, p = ring(5.6, 334), q = ring(5.6, 371.4); K.grime = metal ? 0.13 : 0.9; // (the four glass walls glow from inside, the metal between them only takes some of it)
    K.strip('globe', p.slice(i, i + 2), q.slice(i, i + 2), true); }
  for (let c = 0; c < 4; c++) { const a = Math.PI / 4 + (c * Math.PI) / 2; K.f = frame(CX, oy, CZ, Math.sin(a), -Math.cos(a), Math.cos(a), Math.sin(a)); for (const [w, d, y] of [[2.3, 6.2, 357], [1.7, 7.4, 351.5], [1.1, 8.7, 345]] as V3[]) K.box('globe', -w / 2 - 0.3, w / 2 + 0.3, 334, y + 0.3, 3.6, d + 0.35, ['back', 'bottom'], 0.4, 0.7); }
}
/** shadows: the steps as plain boxes */
function proxy(k: Kit, oy: number) {
  const box = (r: { x0: number; x1: number; z0: number; z1: number }, y0: number, y1: number) => { k.f = frame(r.x0, oy, r.z1, 1, 0, 0, 1); k.box('shadow', 0, r.x1 - r.x0, y0, y1, r.z0 - r.z1, 0, ['bottom']); };
  k.resetState(); box({ x0: BASE.x0 + 0.05, x1: BASE.x1 - 0.5, z0: BASE.z0 + 0.5, z1: BASE.z1 - 0.5 }, -1, BASE.h + 0.9); box(ANNEX, -1, ANNEX.h); for (const s of STEPS) box({ x0: s.x0 + 0.1, x1: s.x1 - 0.1, z0: s.z0 + 0.1, z1: s.z1 - 0.1 }, BASE.h, s.h + 1); box({ x0: CX - 5, x1: CX + 5, z0: CZ - 5, z1: CZ + 5 }, 320, 380); box({ x0: CX - 0.9, x1: CX + 0.9, z0: CZ - 0.9, z1: CZ + 0.9 }, 380, 430);
}

const corners = (r: { x0: number; x1: number; z0: number; z1: number }): P2[] => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];
export const EMPIRE: BuildingSpec = {
  id: 'empire', name: 'Empire State Building', address: '350 Fifth Avenue', gameId: 4155, bbox: [ANNEX.x0 - 0.15, BASE.x1 + 0.15, BASE.z0 - 0.15, BASE.z1 + 0.15],
  floors: [{ kind: 'single', h: BASE.h }], cornice: { h: 0, proj: 0 }, roofH: 381, reveal: 0.3, ownSigns: true, seat: corners(BASE), roof: corners(BASE),
  faces: (['E', 'N', 'S'] as const).map((s) => { const [a, b] = ends(BASE, s); return { a, b, kind: 'street' as const }; }),
  build, proxy, distant: true, flood: true,
};
