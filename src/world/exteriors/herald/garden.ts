/**
 * Madison Square Garden (1968) over Penn Station: a precast concrete drum 129 m across, ribbed, under a plain ring; stair blocks round it; the
 * lower tiers on Eighth. Two Penn Plaza (1968): 29 storeys of concrete piers and dark glass over the Garden's lobby.
 * The drum's size and place: the laser survey (rim 46 m over the sidewalk); the blocks: the game's own footprints (gardenBlocks.ts).
 */
import { farOnly } from '../farKit';
import { farFlat, farTri } from './farFlat';
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { earclip } from '../mass';
import { letters } from '../props';
import { GARDEN_BLOCKS, GARDEN_EXTENT } from './gardenBlocks';
import { begin, paint, rnd } from './mercys';
import { strokes, strokeWidth } from './strokes';
import { Stagecraft } from '../stage';

type P2 = [number, number]; type V3 = [number, number, number];
export const DRUM = { x: -788.8, z: -744.4, r: 64.4, rim: 46, roof: 40.5 };
/** (color: the hue of the city's photographs of 1983 to 1988, a little lighter and cleaner, for in 1974 the concrete was six years old: a judgment, no color picture of the
 *  1970s was found.) The drum from a photograph of it (docs/refs/exteriors.md): thirty bays of brown exposed-aggregate concrete, each three units wide with fine pale
 *  ribs, standing proud of paler recessed strips; a dark gap under the pale ring. The tall bays round it hold the escalators: dark glass in a fine grid
 *  (color photograph, Empire State Development, Penn Station FEIS 2008, ch. 8, p. 26; the bays toward Seventh have not been seen and are drawn alike) */
const CONC: MatKey = 'roofkit', TAN: V3 = [0.38, 0.345, 0.295], BROWN: V3 = [0.262, 0.192, 0.128], RIB: V3 = [0.42, 0.335, 0.245], CAPST: V3 = [0.52, 0.5, 0.46], SHADE: V3 = [0.31, 0.275, 0.225], JOINT: V3 = [0.11, 0.095, 0.078], FOOT = -4.2;
/** one cast unit: nearly the same as its neighbors, as poured from one mold */
const cast = (c: V3, g = 1): V3 => { const v = (0.95 + rnd() * 0.1) * g, w = (rnd() - 0.5) * 0.04; return [c[0] * v * (1 + w), c[1] * v, c[2] * v * (1 - w)]; };
/** panels side by side and one over another, their joints, and the ribs on them */
function panels(k: Kit, L: number, y0: number, y1: number, tiers: number[], wide: number, lod: 0 | 1 | 2) {
  const n = Math.max(1, Math.round(L / wide)), ys = [y0, ...tiers.filter((y) => y > y0 + 0.8 && y < y1 - 0.8), y1];
  for (let r = 0; r + 1 < ys.length; r++) for (let q = 0; q < (lod === 2 ? 1 : n); q++) { const m = lod === 2 ? 1 : n; paint(cast(TAN), 1); k.wall(CONC, (q * L) / m, ((q + 1) * L) / m, ys[r], ys[r + 1], 0, r ? [0.82, 0.82, 1, 1] : [0.52, 0.52, 0.94, 0.94]); }
  if (lod === 2) return;
  for (const y of ys.slice(1, -1)) for (let q = 0; q < n; q++) if (rnd() < 0.3) { const a = (q * L) / n + 0.1, w = L / n - 0.2, h = 1.2 + rnd() * 3.4; k.rgb = [0.2 + rnd() * 0.35, w, rnd()]; k.uvMap = (s, v) => [(s - a) / w, (y - v) / h]; k.wall('streak', a, a + w, Math.max(y0, y - h), y, 0.01); k.rgb = null; k.uvMap = null; } // rust and soot out of the joints
  paint(JOINT, 1); for (const y of ys.slice(1, -1)) k.wall(CONC, 0, L, y - 0.05, y + 0.05, 0.014); for (let q = 0; q < n; q++) k.wall(CONC, (q * L) / n - 0.035, (q * L) / n + 0.035, y0, y1, 0.006);
}
const TALL = 20, NIGHT: V3 = [0.03, 0.031, 0.033], BAR: V3 = [0.075, 0.068, 0.058];
/** a wall of the escalator bays: a glass strip a storey, thin bars every meter and a half up and across, a few storeys lit after dark */
/** an escalator landing behind the dark glass, lit all day: a tan back wall, a trough of light, the escalator going up across it, people on it and at the rail.
 *  That the towers held the escalators is from the photograph's own caption; what one saw through the glass: GUESS */
function landing(k: Kit, L: number, y0: number, y1: number, f: number) {
  const B = -2.4, F = -0.03, st = new Stagecraft(k, { s0: 0, s1: L, y0, y1, d0: F, d1: B }), H = y1 - y0; st.fill = 0.34; for (let s = 1.5; s < L; s += 3) st.spots.push({ p: [s, y1 - 0.05, -1.1], to: [s, y0, -1.6], e: 3.2 });
  const at = (s0: number, s1: number, h0: number, h1: number, c: V3, d: number) => st.face([[s0, h0, d], [s1, h0, d], [s1, h1, d], [s0, h1, d]], [0, 0, 1], c), up = f % 2 ? 1 : -1;
  for (let q = 0, n = Math.ceil(L / 2.4); q < n; q++) for (const e of [0, 1]) at((q * L) / n, ((q + 1) * L) / n, y0 + (e * H) / 2, y0 + ((e + 1) * H) / 2, e ? [0.5, 0.44, 0.34] : [0.42, 0.2, 0.08], B);
  st.face([[0, y0 + 0.01, F], [L, y0 + 0.01, F], [L, y0 + 0.01, B], [0, y0 + 0.01, B]], [0, 1, 0], [0.3, 0.27, 0.23]); st.fill = 0.8; st.face([[0, y1 - 0.02, B], [L, y1 - 0.02, B], [L, y1 - 0.02, F], [0, y1 - 0.02, F]], [0, -1, 0], [0.4, 0.37, 0.32]); st.face([[0, y1 - 0.04, -1.5], [L, y1 - 0.04, -1.5], [L, y1 - 0.04, -1.15], [0, y1 - 0.04, -1.15]], [0, -1, 0], [1.3, 1.2, 1.0]); st.fill = 0.34;
  st.face([[0, y0, F], [0, y0, B], [0, y1, B], [0, y1, F]], [1, 0, 0.001], [0.4, 0.34, 0.26]); st.face([[L, y0, B], [L, y0, F], [L, y1, F], [L, y1, B]], [-1, 0, 0.001], [0.4, 0.34, 0.26]);
  // the escalator: a steel balustrade climbing across the back, its rubber rail
  const x = (u: number) => (up > 0 ? 0.3 + u * (L - 0.6) : L - 0.3 - u * (L - 0.6)), y = (u: number) => y0 + 0.1 + u * (H - 0.6), slope = (a: number, b: number, c: V3, d: number) => { const q: V3[] = [[x(0), y(0) + a, d], [x(1), y(1) + a, d], [x(1), y(1) + b, d], [x(0), y(0) + b, d]]; st.face(up > 0 ? q : q.reverse(), [0, 0, 1], c); };
  slope(-0.1, 0.85, [0.44, 0.42, 0.38], -1.7); slope(0.85, 0.93, [0.04, 0.04, 0.04], -1.69);
  const COAT: V3[] = [[0.3, 0.07, 0.05], [0.09, 0.13, 0.26], [0.5, 0.42, 0.27], [0.13, 0.2, 0.12], [0.45, 0.24, 0.07], [0.52, 0.5, 0.46]], SKIN: V3[] = [[0.42, 0.27, 0.19], [0.16, 0.09, 0.06], [0.3, 0.18, 0.12]];
  const figure = (s: number, foot: number, d: number) => { const h = 1.62 + rnd() * 0.2, c = COAT[Math.floor(rnd() * 6)], w = 0.2 + rnd() * 0.04; at(s - 0.13, s + 0.13, foot, foot + h * 0.48, [c[1] * 0.5, c[2] * 0.5, c[0] * 0.4], d); at(s - w, s + w, foot + h * 0.46, foot + h * 0.84, c, d + 0.01); const o = foot + h * 0.92, R = 0.105; st.face(Array.from({ length: 8 }, (_, i): V3 => [s + R * Math.cos((i * Math.PI) / 4), o + R * 1.25 * Math.sin((i * Math.PI) / 4), d + 0.01]), [0, 0, 1], SKIN[Math.floor(rnd() * 3)]); };
  for (let u = 0.12 + rnd() * 0.1; u < 0.72; u += 0.14 + rnd() * 0.2) figure(x(u), y(u) + 0.05, -1.75); // (behind the balustrade: legs hidden)
  for (let s = 0.8 + rnd(); s < L - 0.6; s += 1.3 + rnd() * 2.4) figure(s, y0, -0.6 - rnd() * 0.5);
}
function glassGrid(k: Kit, t: FacadeTools, L: number, y0: number, y1: number, lod: 0 | 1 | 2, lit: boolean[]) {
  const n = Math.max(1, Math.round((y1 - y0) / 4.2)), h = (y1 - y0) / n, m = Math.max(1, Math.round(L / 1.5)), b = L / m, wide = Math.max(1, Math.round(m / 4)), w = L / wide;
  for (let f = 0; f < n; f++) { const y = y0 + f * h; paint(NIGHT, 1); k.wall('sash', 0, L, y, y + 0.7, 0); if (lod < 2 && L > 4 && lit[f % lit.length]) { landing(k, L, y + 0.7, y + h, f); k.rgb = t.shopRGB(true, rnd(), L / 2, 13, h - 0.7); k.rgb[0] += 2; k.uvMap = (s, v) => [s - L / 2, v - y - 0.7]; k.wall('clearglass', 0, L, y + 0.7, y + h, 0); k.rgb = null; k.uvMap = null; continue; } for (let i = 0; i < wide; i++) { const c = (i + 0.5) * w; k.rgb = t.glassRGB(lit[f % lit.length], ((f * 0.371 + 0.21) % 1) * 0.55, w / 2, 99, h); k.uvMap = (s, v) => [s - c, v - y - 0.7]; k.wall('glass', i * w, (i + 1) * w, y + 0.7, y + h, 0); k.rgb = null; k.uvMap = null; } }
  if (lod === 2) return; paint(BAR, 1); const q = Math.round((y1 - y0) / 1.4); for (let i = 1; i < q; i++) { const y = y0 + (i * (y1 - y0)) / q; k.wall(CONC, 0, L, y - 0.035, y + 0.035, 0.03); }
  for (let i = 0; i <= m; i++) { const s = Math.min(L - 0.04, Math.max(0.04, i * b)); if (lod) k.wall(CONC, s - 0.04, s + 0.04, y0, y1, 0.04); else k.box(CONC, s - 0.04, s + 0.04, y0, y1, 0, 0.1, ['back', 'top', 'bottom'], 1, 0.8); }
}
/** rain-washed soot down a wall from a ledge */
const wash = (k: Kit, L: number, y0: number, y1: number, str: number) => { k.rgb = [str, L, rnd()]; k.uvMap = (s, y) => [s / L, (y1 - y) / (y1 - y0)]; k.wall('streak', 0, L, y0, y1, 0.012); k.rgb = null; k.uvMap = null; };

const inRing = (r: P2[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const inDrum = (x: number, z: number) => Math.hypot(x - DRUM.x, z - DRUM.z) < DRUM.r;
/** the highest neighbouring roof at a point (0: open ground) */
export const over = (x: number, z: number, but?: P2[]) => Math.max(inDrum(x, z) ? DRUM.rim : 0, ...GARDEN_BLOCKS.map(([h, r]) => (h > 2 && r !== but && inRing(r, x, z) ? h : 0)));

/** past 260 m: thirty brown bays and their pale recesses, the street floor, the ring, the roof, the blocks as plain walls */
function gardenFar(k: Kit, oy: number, t: FacadeTools) {
  farOnly(k, TAN); const N = 30, at = (i: number, r = DRUM.r): P2 => { const a = (-i / N) * Math.PI * 2; return [DRUM.x + Math.cos(a) * r, DRUM.z + Math.sin(a) * r]; }, flat = (c: V3, a: number, b: number, y0: number, y1: number, d: number) => { k.col = c; k.grime = 0.95; k.wall(CONC, a, b, y0, y1, d); };
  for (let i = 0; i < N; i++) {
    const { fr, L } = t.frameFor(at(i), at(i + 1), oy); k.f = fr; k.resetState(); const q = k.w(L / 2, 0, 0.6), low = over(q[0], q[2]), a = at(i), b = at(i + 1);
    farTri(k, [[DRUM.x, oy + DRUM.roof - 3, DRUM.z], [a[0], oy + DRUM.rim, a[1]], [b[0], oy + DRUM.rim, b[1]]]); flat(CAPST, -0.05, L + 0.05, 44.5, DRUM.rim, 0.7); if (low >= 41) continue;
    if (!low) { flat(SHADE, 0, L, FOOT, 5.2, 0); flat(TAN, 0, L, 5.2, 6.4, 0.05); } const y0 = low ? low - 0.3 : 6.4;
    flat(BROWN, 0, L, y0, 41.2, 0); flat(JOINT, 0, L, 41.2, 44.5, 0);
  }
  for (const [h, r] of GARDEN_BLOCKS) {
    r.forEach((a, i) => { const { fr, L } = t.frameFor(a, r[(i + 1) % r.length], oy); if (L < 0.05) return; k.f = fr; k.resetState(); const q = k.w(L / 2, 0, 0.35), low = over(q[0], q[2], r); if (low < h - 0.1) flat(h > TALL ? [0.07, 0.07, 0.068] : TAN, 0, L, low > 0 ? low - 0.3 : FOOT, h + 0.5, 0); });
    farFlat(k, r, oy + h);
  }
  k.resetState();
}
/** the lobby ring behind the street floor's glass, one wedge a bay half: terrazzo, a back wall in the arena's orange and brown with its gates to
 *  the escalators, posters between them, light troughs in the ceiling. Baked light (stage.ts), seen through clear glass */
function concourse(k: Kit, L: number, i: number, per: number, N: number, ends: [boolean, boolean]) {
  const B = -6.6, F = -0.71, y0 = 0.02, y1 = 5.215, T2 = Math.tan(Math.PI / N), a = (d: number) => -d * T2 - 0.02, b = (d: number) => L + d * T2 + 0.02, st = new Stagecraft(k, { s0: -9, s1: L + 9, y0, y1, d0: F, d1: B }), c = L / 2, bay = Math.floor(i / per), left = i % per === 0;
  st.fill = 0.42; st.spots.push({ p: [c, y1 + 1.2, -2.6], to: [c, 0, -2.6], e: 6 }, { p: [c, y1 - 0.3, -3.4], to: [c, 2.4, B], e: 6 });
  const quad = (d0: number, d1: number, y: number, up: number, col: V3) => { const q: V3[] = [[a(d0), y, d0], [b(d0), y, d0], [b(d1), y, d1], [a(d1), y, d1]]; st.face(up > 0 ? q : [...q].reverse(), [0, up, 0], col); };
  const Z = [F, -2.2, -3.7, -5.2, B]; for (let q = 0; q < 4; q++) quad(Z[q], Z[q + 1], y0, 1, q % 2 ? [0.42, 0.38, 0.32] : [0.36, 0.32, 0.27]);
  st.fill = 0.9; quad(F, B, y1, -1, [0.4, 0.37, 0.32]); for (const z of [-2.0, -4.4]) quad(z, z - 0.35, y1 - 0.02, -1, [1.35, 1.25, 1.05]); st.fill = 0.42;
  const wall = (s0: number, s1: number, h0: number, h1: number, col: V3, d = B) => st.face([[s0, h0, d], [s1, h0, d], [s1, h1, d], [s0, h1, d]], [0, 0, 1], col), A = a(B), E = b(B), W = E - A, tone: V3 = bay % 3 === 1 ? [0.24, 0.15, 0.09] : [0.62, 0.24, 0.05];
  for (let q = 0; q < 3; q++) { const h0 = y0 + (q * (y1 - y0)) / 3, h1 = y0 + ((q + 1) * (y1 - y0)) / 3; for (const e of [0, 1, 2, 3]) wall(A + (W * e) / 4, A + (W * (e + 1)) / 4, h0, h1, q === 2 ? [0.6, 0.54, 0.43] : tone); }
  if (bay % 3 === 1) { // a gate to the escalators: a dark opening, its lit number board over it
    if (left) { wall(A + 0.9, E, y0, 2.7, [0.035, 0.03, 0.028], B + 0.02); wall(A + 0.7, A + 0.9, y0, 2.9, [0.5, 0.48, 0.44], B + 0.03); wall(A + 1.2, E, 2.85, 3.35, [1.2, 1.05, 0.7], B + 0.03); }
    else { wall(A, E - 0.9, y0, 2.7, [0.035, 0.03, 0.028], B + 0.02); wall(E - 0.9, E - 0.7, y0, 2.9, [0.5, 0.48, 0.44], B + 0.03); wall(A, E - 1.2, 2.85, 3.35, [1.2, 1.05, 0.7], B + 0.03); }
    // an escalator going up and away: steps, steel balustrades, the rubber rails lit along their edge
    const m = left ? A + 0.9 + (W - 0.9) * 0.5 : A + (W - 0.9) * 0.5, slab = (p0: number, p1: number, q0: number, q1: number, h0: number, h1: number, col: V3) => st.face([[p0, h0, B + 0.03], [p1, h0, B + 0.03], [q1, h1, B + 0.03], [q0, h1, B + 0.03]], [0, 0, 1], col);
    for (let q = 0; q < 8; q++) { const u = q / 8, v = (q + 0.62) / 8, w = (x: number) => 0.62 - 0.24 * x; slab(m - w(u), m + w(u), m - w(v), m + w(v), 0.05 + u * 2.5, 0.05 + v * 2.5, [0.2, 0.19, 0.18]); }
    for (const e of [-1, 1]) { slab(...([m + e * 0.64, m + e * 1.0].sort((x, y) => x - y) as [number, number]), ...([m + e * 0.39, m + e * 0.62].sort((x, y) => x - y) as [number, number]), 0.05, 2.62, [0.46, 0.43, 0.38]); slab(...([m + e * 1.0, m + e * 1.07].sort((x, y) => x - y) as [number, number]), ...([m + e * 0.62, m + e * 0.67].sort((x, y) => x - y) as [number, number]), 0.05, 2.66, [0.75, 0.62, 0.4]); }
  } else { // framed bills on the wall, a bench or an ash can under them
    const P: V3[] = [[0.6, 0.52, 0.36], [0.1, 0.2, 0.34], [0.55, 0.1, 0.06], [0.16, 0.3, 0.2]], n = Math.floor(rnd() * 4); for (const e of [0, 1]) { const m = A + W * (0.27 + e * 0.46), col = P[(n + e) % 4]; wall(m - 0.5, m + 0.5, 1.15, 2.75, [0.1, 0.09, 0.08], B + 0.02); wall(m - 0.44, m + 0.44, 1.21, 2.69, col, B + 0.03); wall(m - 0.34, m + 0.34, 2.2, 2.45, [0.66, 0.62, 0.5], B + 0.035); wall(m - 0.3, m + 0.3, 1.4, 1.95, [col[0] * 0.4, col[1] * 0.4, col[2] * 0.4], B + 0.035); }
    if (rnd() < 0.5) st.block(c - 1, c + 1, 0.38, 0.5, B + 0.3, B + 0.75, [0.3, 0.17, 0.08]); else { st.block(c - 0.15, c + 0.15, y0, 0.75, B + 0.3, B + 0.6, [0.5, 0.48, 0.44]); }
  }
  // where the ring stops at a stair block: an end wall, or the street showed through the last panes
  for (const e of [0, 1]) if (ends[e]) for (let q = 0; q < 3; q++) { const h0 = y0 + (q * (y1 - y0)) / 3, h1 = y0 + ((q + 1) * (y1 - y0)) / 3, x = e ? b : a, w: V3[] = [[x(B), h0, B], [x(F), h0, F], [x(F), h1, F], [x(B), h1, B]]; st.face(e ? w : [...w].reverse(), [e ? -1 : 1, 0, 0.001], q === 2 ? [0.6, 0.54, 0.43] : [0.24, 0.15, 0.09]); }
  // the doors' and windows' bronze frames in the glass line
  paint([0.1, 0.08, 0.055], 1); k.box(CONC, 0, L, 2.45, 2.57, -0.74, -0.62, ['back', 'left', 'right']); for (const e of [0.25, 0.5, 0.75]) k.box(CONC, L * e - 0.035, L * e + 0.035, 0.55, 5.2, -0.74, -0.62, ['back', 'top', 'bottom']);
}
function garden(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, part?: 'distant' | 'flood') {
  if (part === 'distant') { gardenFar(k, oy, t); return; }
  begin(k, lod, t, 4187); const per = lod === 2 ? 1 : 2, N = 30 * per, at = (i: number, r = DRUM.r): P2 => { const a = (-i / N) * Math.PI * 2; return [DRUM.x + Math.cos(a) * r, DRUM.z + Math.sin(a) * r]; };
  const GAP = 0.75, DEEP = -0.7, Y0 = 6.4, Y1 = 41.2, UNDER = 44.5, ROW = (Y1 - Y0) / 9; // the recess is 1.5 m wide: slim, a little paler than the panels (photographs above)
  const lowAt = (i: number) => { const { fr, L } = t.frameFor(at((i + N) % N), at(((i + N) % N) + 1), oy), f = k.f; k.f = fr; const v = Math.min(...[0.3, 0.7].map((q) => { const p = k.w(L * q, 0, 0.6); return over(p[0], p[2]); })) > 0; k.f = f; return v; };
  for (let i = 0; i < N; i++) {
    const { fr, L } = t.frameFor(at(i), at(i + 1), oy); k.f = fr; const low = Math.min(...[0.3, 0.7].map((q) => { const p = k.w(L * q, 0, 0.6); return over(p[0], p[2]); })), foot = low > 0 ? low - 0.3 : FOOT;
    if (!low) { // the street floor: dark glass between piers, set back under the first ring
      const c = L / 2; paint(SHADE, 0.55); k.wall(CONC, 0, L, FOOT, 0.6, lod === 2 ? 0 : -0.7); if (lod === 2) { k.resetState(); const tone: V3 = Math.floor(i / per) % 3 === 1 ? [0.2, 0.15, 0.1] : [0.5, 0.2, 0.05]; for (const [h0, h1, col] of [[0.6, 3.4, tone], [3.4, 5.26, [0.42, 0.38, 0.31]]] as [number, number, V3][]) k.lit('globe', [[-0.03, h0, 0], [L + 0.03, h0, 0], [L + 0.03, h1, 0], [-0.03, h1, 0]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [col, col, col, col]); }
      else { k.rgb = t.shopRGB(true, rnd(), c, 13, 4.6); k.rgb[0] += 2; k.uvMap = (s, y) => [s - c, y - 0.6]; k.wall('clearglass', -0.03, L + 0.03, 0.6, 5.26, -0.7); k.rgb = null; k.uvMap = null; }
      if (lod < 2) concourse(k, L, i, per, N, [lowAt(i - 1), lowAt(i + 1)]);
      if (lod < 2) { paint(SHADE, 0.45); k.poly(CONC, [[-0.03, 5.195, -0.74], [L + 0.03, 5.195, -0.74], [L + 0.03, 5.195, 0.05], [-0.03, 5.195, 0.05]], [0, -1, 0]); if (i % per === 0) { paint(TAN, 0.7); k.box(CONC, -0.45, 0.45, FOOT, 5.3, -0.75, 0.1, ['back', 'top', 'bottom'], 0.9, 0.5); } }
      paint(SHADE, 0.9); k.box(CONC, -0.025, L + 0.025, 5.2, 6.4, 0, 0.35, ['back', 'left', 'right'], 1, 0.6);
    }
    if (!low) { // after dusk the lobby lights the plaza: one unbroken pool right round, each piece widening as it goes out
      const T2 = Math.tan(Math.PI / N), ds = lod === 2 ? [0.3, 20] : [0.3, 4, 10, 21], y = (s: number, d: number) => { const p = k.w(s, 0, d), g = t.groundAt(p[0], p[2]); return g === null ? 0.012 : Math.max(-2, Math.min(2, g + 0.17 - p[1])); };
      k.rgb = [0.85, 99, 0.7]; k.uvMap = (_s, _y, d) => [50, d * 0.155];
      for (let j = 0; j + 1 < ds.length; j++) { const d0 = ds[j], d1 = ds[j + 1], q = k.w(L / 2, 0, (d0 + d1) / 2); if (over(q[0], q[2])) break; const A: [number, number][] = [[-d0 * T2, d0], [-d1 * T2, d1], [L + d1 * T2, d1], [L + d0 * T2, d0]]; k.poly('pavespill', A.map(([s, d]): V3 => [s, y(s, d), d]), [0, 1, 0]); }
      k.rgb = null; k.uvMap = null;
    }
    const y0 = low ? foot : Y0, M = L * per, b0 = (i % per) * L, first = b0 === 0, last = i % per === per - 1, s0 = first ? GAP : 0, s1 = last ? L - GAP : L; if (y0 < Y1) {
      // the bay: units in rows, a thin dark joint at each, soot from the top
      const ys = [y0, ...Array.from({ length: 8 }, (_, q) => Y0 + (q + 1) * ROW).filter((y) => y > y0 + 0.5), Y1];
      if (lod === 2) { paint(BROWN, 1.12); k.wall(CONC, s0, s1, y0, Y1, 0); } else for (let q = 0; q + 1 < ys.length; q++) { // each unit cast by itself: a tenth lighter or darker, some a little redder
        const third = (M - 2 * GAP) / 3, cuts = [s0, ...[1, 2].map((e) => GAP + e * third - b0).filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1], hi = q > ys.length - 4 ? 1 - 0.05 * (q - ys.length + 4) : 1;
        for (let e = 0; e + 1 < cuts.length; e++) { const u = Math.floor((b0 + (cuts[e] + cuts[e + 1]) / 2 - GAP) / third), g = Math.sin((Math.floor(i / per) * 3 + u) * 78.233 + q * 37.719) * 43758.5453, v = g - Math.floor(g); paint([BROWN[0] * (0.88 + v * 0.24), BROWN[1] * (0.89 + v * 0.22), BROWN[2] * (0.91 + v * 0.18)], hi); k.wall(CONC, cuts[e], cuts[e + 1], ys[q], ys[q + 1], 0, q ? [1, 1, 1, 1] : [0.8, 0.8, 1, 1]); }
      }
      if (lod < 2) {
        paint(JOINT, 0.8); for (const y of ys.slice(1, -1)) k.wall(CONC, s0, s1, y - 0.035, y + 0.035, 0.008);
        const unit = (M - 2 * GAP) / 9; for (let q = 0; q <= 9; q++) { const s = GAP + q * unit - b0; if (s < -0.02 || s > L + 0.02 || (s > L - 0.02 && !last)) continue; const wide = q % 3 === 0, w = wide ? 0.17 : 0.05, e = q === 0 ? w : q === 9 ? -w : 0; paint(RIB, wide ? 1 : 0.9); k.box(CONC, s - w + e, s + w + e, y0, Y1, 0, wide ? 0.14 : 0.09, ['back', 'top', 'bottom'], 1, 0.75); }
        wash(k, L, Y1 - 7 - rnd() * 12, Y1, 0.5 + rnd() * 0.35);
      }
      paint(RIB, 0.7); if (first) k.poly(CONC, [[GAP, y0, DEEP], [GAP, y0, 0], [GAP, Y1, 0], [GAP, Y1, DEEP]], [-1, 0, 0]); if (last) k.poly(CONC, [[L - GAP, y0, DEEP], [L - GAP, y0, 0], [L - GAP, Y1, 0], [L - GAP, Y1, DEEP]].reverse() as V3[], [1, 0, 0]);
      k.poly(CONC, [[s0, Y1, DEEP], [s0, Y1, 0], [s1, Y1, 0], [s1, Y1, DEEP]], [0, 1, 0]);
      // the recessed strips either side, paler, jointed every two meters
      for (const [a, b] of [...(first ? [[-0.1, GAP]] : []), ...(last ? [[L - GAP, L + 0.1]] : [])]) { paint([0.31, 0.25, 0.175], 0.92); k.wall(CONC, a, b, y0, Y1, DEEP, [0.75, 0.75, 0.9, 0.9]); if (lod < 2) { paint(JOINT, 1); for (let y = Y0 + 2; y < Y1; y += 2) if (y > y0) k.wall(CONC, a, b, y - 0.02, y + 0.02, DEEP + 0.008); k.rgb = [0.55, b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), (Y1 - y) / 16]; k.wall('streak', a, b, Math.max(y0, Y1 - 16), Y1, DEEP + 0.012); k.rgb = null; k.uvMap = null; } }
    }
    // the dark gap under the ring
    paint(SHADE, 0.45); k.wall(CONC, -0.1, L + 0.1, Math.max(Y1, y0), UNDER, DEEP);
    if (lod < 2) { const u = (M / 3); for (let q = 0; q < 3; q++) { const s = (q + 0.5) * u - b0; if (s < 0 || s >= L) continue; paint(CAPST, 0.95); k.box(CONC, s - 0.28, s + 0.28, Y1, UNDER, DEEP, 0.35, ['back', 'top'], 1, 0.7); } } // the ring stands on short pale posts
    // the ring at the top, and the roof hung below it on cables
    paint(CAPST, 0.98); k.box(CONC, -0.045, L + 0.045, UNDER, DRUM.rim, DEEP, 0.75, ['back', 'left', 'right'], 1, 0.55);
    const p = at(i, DRUM.r - 0.6), q = at(i + 1, DRUM.r - 0.6), g = t.frameFor(q, p, oy); k.f = g.fr; paint(SHADE, 0.8); k.wall(CONC, 0, g.L, DRUM.roof, DRUM.rim, 0);
    k.grime = 0.32; k.worldPoly(CONC, [[DRUM.x, oy + DRUM.roof - 3, DRUM.z], [p[0], oy + DRUM.roof, p[1]], [q[0], oy + DRUM.roof, q[1]]], [0, 1, 0]);
  }
  // the blocks round it: walls where no higher neighbour hides them, a coping, a roof
  for (const [h, r] of GARDEN_BLOCKS) {
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], { fr, L } = t.frameFor(a, b, oy); if (L < 0.05) return; k.f = fr; const p = k.w(L / 2, 0, 0.35), low = over(p[0], p[2], r); if (low >= h - 0.1) return;
      if (h > TALL) { const y0 = low > 0 ? low - 0.3 : 5.2; if (!low) { paint(NIGHT, 0.9); k.wall('sash', 0, L, FOOT, y0, 0); if (lod < 2) { paint(BAR, 1); for (let s = 0; s <= L; s += L / Math.max(1, Math.round(L / 2.4))) k.wall(CONC, Math.max(0, s - 0.06), Math.min(L, s + 0.06), FOOT, 4.7, 0.02); } paint(CAPST, 0.95); k.box(CONC, -0.02, L + 0.02, 4.7, 5.2, 0, 1.1, ['back'], 1, 0.4); } glassGrid(k, t, L, y0, h - 0.9, lod, [false, true, false, false, true, false, true, false, false]); paint([0.16, 0.14, 0.115], 1); k.box(CONC, 0, L, h - 0.9, h + 0.15, -0.3, 0.16, ['back', 'left', 'right'], 1, 0.6); return; }
      if (h < 2) { paint(TAN, 0.85); k.wall('stone', 0, L, FOOT, h, 0, [0.6, 0.6, 1, 1]); paint(CAPST, 0.95); k.box('stone', 0, L, h - 0.02, h + 0.16, -0.5, 0.08, ['bottom'], 1, 0.6); return; } // the plaza's edge over Eighth Avenue: a pebbled concrete wall
      const foot = low > 0 ? low - 0.3 : FOOT; panels(k, L, foot, h, [4.6, 12.4, 20.4, 28.4], 7.4, lod); if (lod < 2 && L > 1) wash(k, L, Math.max(foot, h - 1.6 - 6 - rnd() * 8), h - 1.6, 0.45 + rnd() * 0.45);
      if (lod < 2) { const n = Math.max(1, Math.round(L / 7.4)); for (let q = 0; q < (L < 6 ? 1 : n + 1); q++) { const c = Math.min(L - 0.32, Math.max(0.32, (q * L) / n)); if (L < 1.5) break; paint(TAN, 1.08); k.box(CONC, c - 0.3, c + 0.3, Math.max(foot, low ? foot : 4.6), h - 1.6, 0, 0.3, ['back', 'top', 'bottom'], 1, 0.75); } }
      paint(TAN, 0.98); k.box(CONC, 0, L, h - 1.6, h + 0.5, -0.3, 0.42, ['back', 'left', 'right'], 1, 0.55);
    });
    k.grime = 0.3; for (const tr of earclip(r)) k.worldPoly(CONC, tr.map((i) => r[i]).map(([x, z]) => [x, oy + h, z] as V3), [0, 1, 0]);
  }
  // the name, bent round the ring over 33rd and 31st Streets
  const text = 'MADISON SQUARE GARDEN', step = 1.95 / DRUM.r;
  for (const mid of [-Math.PI / 2, Math.PI / 2]) [...text].forEach((ch, i) => { if (ch === ' ') return; const a = mid - (i - (text.length - 1) / 2) * step, w = step / 2, e = (q: number): P2 => [DRUM.x + Math.cos(q) * (DRUM.r + 0.8), DRUM.z + Math.sin(q) * (DRUM.r + 0.8)], { fr, L } = t.frameFor(e(a + w), e(a - w), oy); k.f = fr; paint([0.72, 0.7, 0.64], 1); letters(k, 'globe', ch, L / 2, 43.1, 0, 2.1, 0.16, lod === 0 ? 1 : 2); });
  for (const mid of [-Math.PI / 2, Math.PI / 2]) marquee(k, oy, lod, t, mid);
  plaza(k, oy, lod, t); mall(k, oy, lod, t);
  paint(null, 1);
}
/** the covered mall between the drum and Two Penn, over the taxiway from 31st to 33rd: a low dark glass box of tall narrow panes between two white edges (the Two Pennsylvania
 *  Plaza brochure at Columbia, doi 10.7916/D8KD3DQZ: its picture and plan, 56 m by the drum's axis; the picture is likely a model of the design). Its height over the road: GUESS */
const MALL = { x0: -731.5, x1: -688.75, z0: -772.4, z1: -720.4, y0: 4.9, y1: 10.2 };
function mall(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const M = MALL, a = M.y0 + 0.75, b = M.y1 - 0.75;
  for (const [p, q] of [[[M.x1, M.z0], [M.x0, M.z0]], [[M.x0, M.z1], [M.x1, M.z1]]] as [P2, P2][]) {
    const { fr, L } = t.frameFor(p, q, oy); k.f = fr; k.resetState(); paint(CAPST, 1); k.box(CONC, 0, L, M.y0, a, 0, 0.35, ['back'], 1, 0.55); k.box(CONC, 0, L, b, M.y1, 0, 0.35, ['back'], 1, 0.55);
    const n = Math.round(L / 1.45), w = L / n; if (lod === 2) { paint([0.05, 0.05, 0.053], 1); k.wall('sash', 0, L, a, b, 0); continue; }
    for (let i = 0; i < n; i += 5) { const e = Math.min(n, i + 5), s0 = i * w, s1 = e * w, c = (s0 + s1) / 2; k.rgb = t.glassRGB(rnd() < 0.3, rnd(), (s1 - s0) / 2, 99, b - a); k.uvMap = (s, y) => [s - c, y - a]; k.wall('glass', s0, s1, a, b, 0); k.rgb = null; k.uvMap = null; }
    paint([0.06, 0.055, 0.05], 1); for (let i = 0; i <= n; i++) k.box(CONC, i * w - 0.045, i * w + 0.045, a, b, 0, 0.12, ['back', 'top', 'bottom'], 1, 0.8);
  }
  k.resetState(); k.grime = 0.3; k.worldPoly(CONC, ([[M.x0, M.z0], [M.x0, M.z1], [M.x1, M.z1], [M.x1, M.z0]] as P2[]).map(([x, z]) => [x, oy + M.y1, z] as V3), [0, 1, 0]);
  paint(SHADE, 0.6); k.worldPoly(CONC, ([[M.x0, M.z0], [M.x1, M.z0], [M.x1, M.z1], [M.x0, M.z1]] as P2[]).map(([x, z]) => [x, oy + M.y0, z] as V3), [0, -1, 0]);
  if (lod < 2) { paint([1, 0.88, 0.66], 1); for (const x of [-719, -709, -699]) for (let z = M.z0 + 4; z < M.z1; z += 6) k.worldPoly('globe', ([[x - 0.35, z - 0.35], [x + 0.35, z - 0.35], [x + 0.35, z + 0.35], [x - 0.35, z + 0.35]] as P2[]).map(([u, v]) => [u, oy + M.y0 - 0.02, v] as V3), [0, -1, 0]); }
  k.resetState();
}
/** what stands on the bare paving: the house behind Penn Station's doors on Eighth; from the city's photographs of 1983 to 1988 square lanterns on dark posts and a round metal vent
 *  4 m high near W 31st; benches, a hot dog wagon and a line behind rope at the box office side are ours: GUESS */
function plaza(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  { const q = t.frameFor([-863.07 - 0.1127 * 4.6, -727.06 - 0.9936 * 4.6], [-863.07 + 0.1127 * 4.6, -727.06 + 0.9936 * 4.6], 0); k.f = q.fr; k.resetState(); paint(TAN, 0.9); k.box('stone', 0, q.L, -4.5, 2.35, -5.5, -0.31, ['bottom'], 1, 0.6); paint(CAPST, 0.95); k.box('stone', -0.1, q.L + 0.1, 2.35, 2.6, -5.6, -0.2, ['bottom'], 1, 0.6); }
  if (lod === 2) return; const stand = (x: number, z: number, yaw: number, f: () => void) => { const g = t.groundAt(x, z), c = Math.cos(yaw), s = Math.sin(yaw); k.f = { ox: x, oy: (g === null ? oy : g + 0.15), oz: z, tx: c, tz: s, nx: -s, nz: c }; k.resetState(); f(); };
  const POST: V3 = [0.045, 0.043, 0.04];
  for (const [x, z] of [[-846, -684], [-856, -700], [-858, -786], [-848, -802], [-812, -675.5], [-770, -675.5], [-812, -813], [-770, -813]] as P2[]) stand(x, z, 0.4, () => {
    paint(POST, 1); k.box('roofkit', -0.07, 0.07, 0, 3.5, -0.07, 0.07, ['bottom'], 1, 0.8); k.box('roofkit', -0.3, 0.3, 4.02, 4.14, -0.3, 0.3, [], 1, 0.7); k.box('roofkit', -0.26, 0.26, 3.45, 3.52, -0.26, 0.26, [], 1, 0.7); paint([1, 0.88, 0.66], 1); k.box('globe', -0.22, 0.22, 3.52, 4.02, -0.22, 0.22, ['top', 'bottom']); });
  stand(-859, -692.5, 0, () => { paint([0.17, 0.165, 0.155], 0.9); k.lathe('roofkit', [0, -0.2, 0], [0, 1, 0], [[1.55, 0], [1.55, 4.0], [1.45, 4.1], [0, 4.1]], lod ? 14 : 26, [false, false]); paint([0.07, 0.068, 0.065], 1); for (const y of [1.3, 2.6, 3.75]) k.lathe('roofkit', [0, y, 0], [0, 1, 0], [[1.56, 0], [1.575, 0.03], [1.56, 0.06]], lod ? 14 : 26, [false, false]); });
  for (const [x, z, w] of [[-838, -678.5, 0.1], [-830, -677.5, 0.05], [-838, -809, 0.1], [-829, -811, 0]] as [number, number, number][]) stand(x, z, w, () => { paint([0.34, 0.315, 0.27], 0.9); for (const q of [-0.85, 0.85]) k.box('stone', q - 0.14, q + 0.14, 0, 0.4, -0.2, 0.2, ['bottom', 'top']); paint([0.2, 0.125, 0.07], 1); for (const d of [-0.18, 0, 0.18]) k.box('sash', -1.15, 1.15, 0.4, 0.46, d - 0.075, d + 0.075, []); });
  // tubs of pebbled concrete, their planting dead or gone, used for ash and wrappers; wire baskets; paper on the ground: GUESS
  const tub = (q: number) => () => { paint([0.33, 0.3, 0.255], 0.9); k.lathe('stone', [0, -0.1, 0], [0, 1, 0], [[0.62, 0], [0.8, 0.85], [0.8, 0.95], [0.66, 0.95], [0.64, 0.82]], lod ? 12 : 22, [false, false]); paint([0.07, 0.05, 0.035], 1); k.lathe('stone', [0, 0.7, 0], [0, 1, 0], [[0.65, 0], [0, 0.03]], lod ? 12 : 22, [false, false]);
    if (!lod) for (let i = 0; i < 7; i++) { const a = i * 2.4 + q, r = 0.12 + ((i * 0.37 + q) % 0.42), x = r * Math.cos(a), z = r * Math.sin(a), w = 0.05 + (i % 3) * 0.03; paint(i % 3 ? [0.55, 0.52, 0.45] : [0.5, 0.09, 0.05], 1); k.poly('roofkit', [[x - w, 0.735, z - w * 0.7], [x - w * 0.8, 0.75, z + w * 0.7], [x + w, 0.76, z + w * 0.6], [x + w * 0.9, 0.74, z - w * 0.8]], [0, 1, 0]); }
    if (!lod) { paint([0.13, 0.095, 0.06], 1); for (let i = 0; i < 9; i++) { const a = i * 0.7 + q; k.bar('roofkit', [0.3 * Math.cos(a), 0.7, 0.3 * Math.sin(a)], [0.5 * Math.cos(a + 0.4), 1.0 + ((i * 0.31) % 0.35), 0.5 * Math.sin(a + 0.4)], 0.012); } } };
  ([[-849, -689], [-852.5, -694.5], [-822, -676.5], [-804, -673.8], [-786, -673.3], [-852, -794], [-847.5, -799], [-819, -812.5], [-803, -815], [-785, -815.5]] as P2[]).forEach(([x, z], i) => stand(x, z, i, tub(i * 1.7)));
  if (!lod) for (let i = 0; i < 46; i++) { const a = i * 2.39996, south = i % 2, x = south ? -848 + ((i * 7.31) % 62) : -850 + ((i * 5.77) % 66), z = (south ? -811.5 : -676.5) + ((i * 3.17) % 4) - 2; stand(x, z, a, () => { const w = 0.07 + (i % 4) * 0.035; paint([[0.5, 0.47, 0.4], [0.6, 0.58, 0.52], [0.45, 0.3, 0.1], [0.42, 0.07, 0.05]][i % 4] as V3, 1); k.poly('roofkit', [[-w, 0.012, -w * 0.7], [-w, 0.03, w * 0.7], [w, 0.012, w * 0.7], [w, 0.022, -w * 0.7]], [0, 1, 0]); }); }
  // the wagon: a steel box on two wheels, its striped umbrella, a lid open on the rolls
  for (const [x, z, w] of [[-822, -811.5, 0.2], [-851, -696, 1.9]] as [number, number, number][]) stand(x, z, w, () => {
    paint([0.42, 0.42, 0.4], 0.9); k.box('roofkit', -0.75, 0.75, 0.42, 1.05, -0.38, 0.38, [], 1, 0.6); paint([0.5, 0.06, 0.04], 1); k.box('roofkit', -0.7, 0.7, 0.55, 0.92, 0.38, 0.392, ['back']); paint([0.62, 0.58, 0.46], 1); letters(k, 'roofkit', 'HOT DOGS', 0, 0.64, 0.396, 0.2, 0.004, 2, 0.12);
    paint(POST, 1); for (const q of [-0.5, 0.5]) k.lathe('roofkit', [q, 0.3, 0.3], [0, 0, 1], [[0.3, 0], [0.3, 0.05], [0, 0.05]], 12, [false, false]); k.bar('roofkit', [0.3, 1.05, 0], [0.3, 2.35, 0], 0.04);
    const N = 8; for (let i = 0; i < N; i++) { const a = (i * 2 * Math.PI) / N, b = ((i + 1) * 2 * Math.PI) / N, R = 1.05; paint(i % 2 ? [0.55, 0.36, 0.04] : [0.09, 0.14, 0.33], 1); const A: V3 = [0.3 + R * Math.cos(a), 2.05, R * Math.sin(a)], B: V3 = [0.3 + R * Math.cos(b), 2.05, R * Math.sin(b)], C: V3 = [0.3, 2.42, 0]; k.poly('roofkit', [C, B, A], [0, 1, 0]); k.poly('roofkit', [A, B, C], [0, -1, 0], 0.5); } });
  k.resetState();
}
/** the way in from 33rd and from 31st: a letterboard over the doors with narrative's bill, bulbs under it, the box office, the week's fight cards */
const BILLS: [string, string, V3][] = [['OKORO', 'ORTIZ', [0.62, 0.12, 0.07]], ['MALLORY', 'DEMPSTER', [0.1, 0.16, 0.36]], ['OKORO', 'MALLORY', [0.5, 0.33, 0.05]], ['ORTIZ', 'DEMPSTER', [0.08, 0.27, 0.15]]];
function marquee(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, mid: number) {
  const e = (q: number): P2 => [DRUM.x + Math.cos(q) * DRUM.r, DRUM.z + Math.sin(q) * DRUM.r], h = 9 / DRUM.r, { fr, L } = t.frameFor(e(mid + h), e(mid - h), oy); k.f = fr; k.resetState();
  const c = L / 2, y0 = 3.9, y1 = 6.5, out = 5.2, BRZ: V3 = [0.1, 0.075, 0.05], BOARD: V3 = [0.66, 0.62, 0.5], INK: V3 = [0.03, 0.03, 0.035], p = k.w(c, 0, out + 0.5), g = t.groundAt(p[0], p[2]), lift = Math.max(0, (g === null ? 0 : g + 0.15 - oy) + 3.1 - y0), a = y0 + lift, b = y1 + lift;
  paint(BRZ, 1); k.box(CONC, 0, L, a, b, -0.2, out, ['back'], 1, 0.7);
  const line = (text: string, s: number, y: number, hh: number, d: number, col: V3) => { const w = strokeWidth(text, hh); k.col = col; strokes(text, hh, hh * 0.17, (q) => k.poly('globe', q.map(([u, v]) => [s - w / 2 + u, y + v, d] as V3), [0, 0, 1])); };
  const board = (len: number) => { paint(BOARD, 1); k.wall('globe', 0.25, len - 0.25, a + 0.25, b - 0.25, 0.012); if (lod < 2) { paint(BRZ, 1); for (let y = a + 0.95; y < b - 0.4; y += 0.7) k.wall(CONC, 0.25, len - 0.25, y - 0.012, y + 0.012, 0.018); } };
  k.f = { ...fr, ox: fr.ox + fr.nx * out, oz: fr.oz + fr.nz * out }; board(L);
  if (lod < 2) { line('SUMMER HORSE SHOW', c, b - 1.32, 0.8, 0.03, INK); line('ALL WEEK', c * 0.55, a + 0.42, 0.62, 0.03, [0.4, 0.03, 0.02]); line('BOXING FRIDAYS', c * 1.42, a + 0.42, 0.62, 0.03, INK); }
  for (const sd of [0, 1]) { // the two ends
    const o = k.f, s0 = sd ? L : 0; k.f = { ...fr, ox: fr.ox + fr.tx * s0 + fr.nx * (sd ? out : 0), oz: fr.oz + fr.tz * s0 + fr.nz * (sd ? out : 0), tx: sd ? -fr.nx : fr.nx, tz: sd ? -fr.nz : fr.nz, nx: sd ? fr.tx : -fr.tx, nz: sd ? fr.tz : -fr.tz }; board(out); if (lod < 2) { line('HORSE SHOW', out / 2, b - 1.3, 0.55, 0.03, INK); line('ALL WEEK', out / 2, a + 0.45, 0.5, 0.03, INK); } k.f = o;
  }
  k.f = fr; if (lod < 2) { paint([1, 0.86, 0.6], 1); for (let i = 0; i < 14; i++) for (const d of [0.9, 2.3, 3.7]) { const s = ((i + 0.5) * L) / 14; k.poly('globe', [[s - 0.09, a - 0.015, d - 0.09], [s + 0.09, a - 0.015, d - 0.09], [s + 0.09, a - 0.015, d + 0.09], [s - 0.09, a - 0.015, d + 0.09]], [0, -1, 0]); }
    k.rgb = [1, c, 0.8]; k.uvMap = (s, _y, d) => [s - c, d]; t.pavePool(k, -1.5, L + 1.5, 0.3, 6.5); k.rgb = null; k.uvMap = null;
    // the box office under the marquee, two windows with their hours; a program stand; police sawhorses keeping the line along the glass
    const gy = g === null ? 0 : g + 0.15 - oy;
    for (const s of [c - 6.6, c + 6.6]) {
      paint(BRZ, 1); k.box(CONC, s - 1.3, s + 1.3, gy - 0.3, gy + 2.5, 0.2, 1.5, ['back', 'bottom'], 1, 0.7); paint([0.9, 0.78, 0.52], 1); k.wall('globe', s - 1, s - 0.08, gy + 1.05, gy + 1.95, 1.51); k.wall('globe', s + 0.08, s + 1, gy + 1.05, gy + 1.95, 1.51);
      paint([0.5, 0.05, 0.03], 1); k.wall(CONC, s - 1.2, s + 1.2, gy + 2.05, gy + 2.42, 1.515); line('TICKETS', s, gy + 2.13, 0.2, 1.53, [0.8, 0.74, 0.6]); paint(INK, 1); k.box(CONC, s - 1.05, s + 1.05, gy + 0.96, gy + 1.02, 1.5, 1.72, ['back']); line('TONIGHT 8 PM', s, gy + 0.62, 0.11, 1.53, [0.6, 0.55, 0.45]);
    }
    paint([0.42, 0.07, 0.045], 1); k.box(CONC, c + 2.2, c + 3.6, gy, gy + 0.95, 5.6, 6.1, ['bottom']); line('PROGRAMS 50¢', c + 2.9, gy + 0.62, 0.15, 6.12, [0.75, 0.7, 0.58]); paint([0.6, 0.57, 0.5], 1); for (let i = 0; i < 4; i++) k.box(CONC, c + 2.28 + i * 0.33, c + 2.53 + i * 0.33, gy + 0.95, gy + 1.04 + (i % 3) * 0.06, 5.68, 6.02, ['bottom']);
    for (let i = 0; i < 6; i++) { // a plank on two A-frames, police blue, the paint rubbed off its edge
      const s = c - 7.6 + i * 2.75 + (i > 2 ? 1.2 : 0), d = 7.1 + ((i * 7) % 5) * 0.09; paint([0.05, 0.085, 0.24], 1); k.box('paint', s - 1.2, s + 1.2, gy + 0.78, gy + 0.98, d - 0.025, d + 0.025, []); for (const q of [-0.95, 0.95]) for (const e of [-0.3, 0.3]) k.bar('paint', [s + q, gy, d + e], [s + q, gy + 0.92, d], 0.05);
      line('POLICE LINE', s, gy + 0.82, 0.11, d + 0.03, [0.75, 0.73, 0.66]);
    }
    // fight cards in cases on the piers either side
    BILLS.forEach(([x, z, col], i) => {
      const w = mid - [-30, -18, 18, 30][i] * (Math.PI / 180), q = 1 / DRUM.r, f = t.frameFor(e(w + q), e(w - q), oy); k.f = f.fr; const s = f.L / 2, r = 0.7, at = k.w(s, 0, 0.6), gr = t.groundAt(at[0], at[2]), y = (gr === null ? 0 : gr + 0.15 - oy) + 0.95, d = 0.2; // on the pier's face
      paint(BRZ, 1); k.box(CONC, s - r - 0.08, s + r + 0.08, y - 0.08, y + 2.18, d - 0.2, d, ['back']); paint([0.62, 0.58, 0.48], 1); k.wall('globe', s - r, s + r, y, y + 2.1, d + 0.01); paint(col, 1); k.wall('globe', s - r, s + r, y + 1.55, y + 2.1, d + 0.015);
      const fit = (tx: string, hh: number) => Math.min(hh, (hh * (2 * r - 0.16)) / strokeWidth(tx, hh)); line('BOXING', s, y + 1.67, fit('BOXING', 0.3), d + 0.03, [0.7, 0.66, 0.56]); line(x, s, y + 1.1, fit(x, 0.3), d + 0.03, INK); line('VS', s, y + 0.8, 0.16, d + 0.03, col); line(z, s, y + 0.4, fit(z, 0.3), d + 0.03, INK); line('FRIDAYS 8 PM', s, y + 0.12, 0.13, d + 0.03, INK);
    });
  }
}
/** shadow stand-in: a plain drum half a metre inside the lit one, its ring, the blocks as prisms */
function gardenShadow(k: Kit, oy: number, t: FacadeTools) {
  const N = 24, at = (i: number, r: number): P2 => { const a = (-i / N) * Math.PI * 2; return [DRUM.x + Math.cos(a) * r, DRUM.z + Math.sin(a) * r]; };
  for (let i = 0; i < N; i++) { const f = t.frameFor(at(i, DRUM.r - 1.4), at(i + 1, DRUM.r - 1.4), oy); k.f = f.fr; k.wall('shadow', 0, f.L, FOOT, DRUM.rim - 0.1); const p = at(i, DRUM.r - 1.4), q = at(i + 1, DRUM.r - 1.4); k.worldPoly('shadow', [[DRUM.x, oy + DRUM.roof - 3.1, DRUM.z], [p[0], oy + DRUM.roof - 0.1, p[1]], [q[0], oy + DRUM.roof - 0.1, q[1]]], [0, 1, 0]); }
  for (const y of [MALL.y0 + 0.05, MALL.y1 - 0.05]) k.worldPoly('shadow', ([[MALL.x0, MALL.z0], [MALL.x0, MALL.z1], [MALL.x1, MALL.z1], [MALL.x1, MALL.z0]] as P2[]).map(([x, z]) => [x, oy + y, z] as V3), [0, 1, 0]);
  for (const [h, r] of GARDEN_BLOCKS) { r.forEach((a, i) => { const f = t.frameFor(a, r[(i + 1) % r.length], oy); if (f.L < 0.05) return; k.f = f.fr; const p = k.w(f.L / 2, 0, 0.35); if (over(p[0], p[2], r) >= h - 0.1) return; k.wall('shadow', 0, f.L, FOOT, h + 0.4, -0.12); }); for (const tr of earclip(r)) k.worldPoly('shadow', tr.map((i) => r[i]).map(([x, z]) => [x, oy + h - 0.06, z] as V3), [0, 1, 0]); }
}
const all: P2[] = [...GARDEN_BLOCKS.flatMap(([, r]) => r), ...GARDEN_EXTENT, [DRUM.x - DRUM.r, DRUM.z], [DRUM.x + DRUM.r, DRUM.z], [DRUM.x, DRUM.z - DRUM.r], [DRUM.x, DRUM.z + DRUM.r]];
export const GARDEN: BuildingSpec = {
  id: 'garden', name: 'Madison Square Garden', address: '4 Pennsylvania Plaza', gameId: 4187, bbox: [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))],
  ownSigns: true, floors: [{ kind: 'single', h: 42 }], cornice: { h: 0, proj: 0 }, roofH: DRUM.rim, reveal: 0, faces: [], seat: all.slice(-4), ownFar: true, build: garden, proxy: gardenShadow,
};
