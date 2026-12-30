/**
 * What a 42nd Street movie house hangs on its front in 1974: a marquee with a lit letter board on every side and bulbs along its edges and
 * underneath, a blade sign up the wall, glazed doors between poster cases. Signs light themselves (the 'globe' set comes up with the street lamps);
 * nothing here is a light object. The board's words are data (bills.ts), so a story can change them.
 *
 * Local frame as everywhere in the kit: s along the wall, y up, d out over the sidewalk.
 */
import type { FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { paint, rnd } from '../herald/mercys';
import { strokes, strokeWidth } from '../herald/strokes';
import { NAMED } from './named';

export type P2 = [number, number]; export type V3 = [number, number, number]; export type Lod = 0 | 1 | 2;

/** colors as drawn: enamel and paint are reflectances; tubes, bulbs and opal glass are what the lit part gives off */
export const BULB: V3 = [1.35, 1.02, 0.56], DEAD: V3 = [0.2, 0.18, 0.15], OPAL: V3 = [0.92, 0.84, 0.66], INK: V3 = [0.02, 0.018, 0.018], RED_LETTER: V3 = [0.3, 0.018, 0.012];
/** a letter board's glass: white tubes close behind it, cooler than any bulb and the brightest thing on the street (the dusk picture of 1975) */
const BOARD: V3 = [1.9, 1.98, 1.92];
export const TUBE = { red: [1.5, 0.12, 0.05] as V3, pink: [1.4, 0.2, 0.5] as V3, blue: [0.16, 0.42, 1.5] as V3, green: [0.12, 1.15, 0.34] as V3, gold: [1.45, 0.72, 0.1] as V3, white: [1.1, 1.05, 0.95] as V3 };

/** a lit rectangle for the light bake: centre, half width and half depth as vectors, the way it shines (world), color times strength on the shop
 *  windows' scale (a lit shop window is 1) */
export interface SignLight { x: number; y: number; z: number; u: V3; v: V3; n: V3; rgb: V3; /** a painted board under lamps on arms: the bake lets them spill onto the wall above it */ flood?: boolean }
let lights: SignLight[] | null = null;
/** the signs' light while `fn` builds them, so the list can't drift from what is drawn */
export function collectLights(fn: () => void): SignLight[] { const o: SignLight[] = []; lights = o; try { fn(); } finally { lights = null; } return o; }
/** where a house's marquee, doors and ticket booth stand (world x, z), for the people outside it */
export interface HousePlan { name: string; marquee: { a: P2; b: P2; out: number } | null; doors: { at: P2; width: number }[]; booth: P2 | null; porch: { a: P2; b: P2 } }
/** every word on a front, for the sheet the Unreal version is built from (tools/unreal/block_sheet.ts): middle of the word (world), the way it faces, letter
 *  height, width, color, how it is made */
export interface Word { text: string; how: 'tube' | 'painted' | 'hung' | 'bulbs'; face: string; x: number; y: number; z: number; n: V3; h: number; w: number; rgb: V3 }
let words: Word[] | null = null;
export function collectWords(fn: () => void): Word[] { const o: Word[] = []; words = o; try { fn(); } finally { words = null; } return o; }
export function word(k: Kit, text: string, how: Word['how'], face: string, s: number, y: number, d: number, h: number, w: number, rgb?: V3) { if (!words || !text.trim()) return; const p = k.w(s, y + h / 2, d); words.push({ text, how, face, x: p[0], y: p[1], z: p[2], n: k.wd(0, 0, 1), h, w, rgb: rgb ?? (k.col as V3 | null) ?? [1, 1, 1] }); }
/** the house whose front is being built (index.ts sets it): its shops may have names of their own */
let house = 0; export const setHouse = (id: number) => { house = id; };
let plans: HousePlan[] | null = null;
export function collectPlans(fn: () => void): HousePlan[] { const o: HousePlan[] = []; plans = o; try { fn(); } finally { plans = null; } return o; }
const flat = (k: Kit, s: number, d: number): P2 => { const p = k.w(s, 0, d); return [p[0], p[2]]; };
/** note a rectangle given in the present frame (s, y, d); it is moved 3 cm out along its normal, clear of its own bulbs and letters */
export function glow(k: Kit, c: V3, u: V3, v: V3, n: V3, col: V3, strength: number, flood = false) {
  if (!lights) return; const w = k.w(c[0] + n[0] * 0.03, c[1] + n[1] * 0.03, c[2] + n[2] * 0.03), m = Math.max(...col); lights.push({ x: w[0], y: w[1], z: w[2], u: k.wd(...u), v: k.wd(...v), n: k.wd(...n), rgb: col.map((q) => (q / m) * strength) as V3, ...(flood ? { flood } : {}) });
}

/** run `fn` in a frame along P → Q of the present one (s, d), its normal to the outside when the outline is walked with s */
export function along(k: Kit, P: P2, Q: P2, fn: (len: number) => void) {
  const f = k.f, ds = Q[0] - P[0], dd = Q[1] - P[1], len = Math.hypot(ds, dd), tx = (f.tx * ds + f.nx * dd) / len, tz = (f.tz * ds + f.nz * dd) / len;
  k.f = { ox: f.ox + f.tx * P[0] + f.nx * P[1], oy: f.oy, oz: f.oz + f.tz * P[0] + f.nz * P[1], tx, tz, nx: -tz, nz: tx }; fn(len); k.f = f;
}
/** a line of stroke letters centred on s; `jit` hangs each line a little off true */
export function say(k: Kit, m: MatKey, text: string, s: number, y: number, d: number, h: number, pen: number, squeeze = 1, mark: P2 = [0, 2001]) {
  word(k, text, m === 'globe' ? 'tube' : 'painted', 'stroke', s, y, d, h, strokeWidth(text, h) * squeeze);
  if (m === 'globe') k.uvMap = () => mark; // a neon tube (nodes.ts): grey glass while the street lights are off
  const x0 = s - (strokeWidth(text, h) * squeeze) / 2; strokes(text, h, pen, (q) => k.poly(m, q.map(([u, v]) => [x0 + u * squeeze, y + v, d] as V3), [0, 0, 1]));
  if (m === 'globe') k.uvMap = null;
}
const hex = (c: number, y: number, r: number): P2[] => [0, 1, 2, 3, 4, 5].map((j) => [c + r * Math.cos((j * Math.PI) / 3), y + r * Math.sin((j * Math.PI) / 3)]);
/** marquee letters: cast shapes hung one by one on a rail, thick, a little crooked; now and then one is missing, borrowed from another set or
 *  the wrong size. `red`: the set this line is made up from */
export function hang(k: Kit, text: string, s: number, y: number, d: number, h: number, room: number, red: boolean) {
  const pen = h * 0.27, adv = (c: string) => strokeWidth(c + 'I', h) - strokeWidth('I', h) + h * 0.05, w = [...text].reduce((n, c) => n + adv(c), 0), z = Math.min(1, room / w), a: V3 = red ? RED_LETTER : INK, b: V3 = red ? INK : RED_LETTER; let x = s - (w * z) / 2; word(k, text, 'hung', 'stroke', s, y, d, h, w * z, a);
  for (const c of text) { const step = adv(c) * z; if (c !== ' ' && !(rnd() < 0.006)) { const big = rnd() < 0.05 ? 0.86 : 1, tilt = rnd() < 0.12 ? (rnd() - 0.5) * 0.16 : 0, dy = (rnd() - 0.5) * h * 0.07; paint(rnd() < 0.06 ? b : a, 1);
      strokes(c, h * big, pen, (q) => k.poly('roofkit', q.map(([u, v]) => [x + u * z + pen * 0.5 * z - v * tilt, y + v + dy, d] as V3), [0, 0, 1])); } x += step; }
}
/** a row of bulbs from s0 to s1; one in fifteen is dead */
export function bulbs(k: Kit, s0: number, s1: number, y: number, d: number, step: number, r: number, lod: Lod) {
  if (lod === 2) { paint([BULB[0] * 0.55, BULB[1] * 0.55, BULB[2] * 0.55], 1); k.wall('globe', s0, s1, y - r * 0.8, y + r * 0.8, d); return; }
  const n = Math.max(1, Math.round((s1 - s0) / step)), q = (s1 - s0) / n;
  for (let i = 0; i < n; i++) { const c = s0 + (i + 0.5) * q, g = 0.85 + rnd() * 0.3; const dead = rnd() < 0.066; paint(dead ? DEAD : BULB, g); k.uvMap = () => (dead ? [0, 0] : [i, 1501]);
    if (lod === 0) { const p = hex(c, y, r).map(([u, v]) => [u, v, d] as V3), o: V3 = [c, y, d + r * 0.9]; for (let j = 0; j < 6; j++) k.poly('globe', [p[j], p[(j + 1) % 6], o], [0, 0, 1]); }
    else k.poly('globe', hex(c, y, r).map(([u, v]) => [u, v, d] as V3), [0, 0, 1]); }
  k.uvMap = null;
}
/** warm light the signs throw on the masonry: one soft additive strip per stretch of wall clear of windows, strongest at `from` */
export function wash(k: Kit, gaps: P2[], from: number, to: number, d: number, power: number, lod: Lod) {
  if (lod === 2) return; const H = Math.abs(to - from), y0 = Math.min(from, to), y1 = Math.max(from, to);
  k.rgb = [power, 1, 1]; k.uvMap = (_s, y) => [0, 0.1 + (Math.abs(y - from) / H) * 0.34];
  for (const [a, b] of gaps) if (b - a > 0.1) { const n = 3; for (let i = 0; i < n; i++) k.wall('halo', a, b, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n, d); }
  k.rgb = null; k.uvMap = null;
}

/** which bulbs of the grid are dead: the same sum as nodes.ts makes for the circles of light on the metal round them */
const luck = (x: number, y: number) => { const v = x * x * 0.137 + y * y * 0.241 + x * y * 0.369 + x * 0.711 + y * 0.523; return v - Math.floor(v); };
/** the ceiling of a marquee: pressed metal lit by the bare bulbs that hang from it in rows, dark strips between the rows. `plan`: its outline, wall side first and last */
export function underBulbs(k: Kit, plan: P2[], out: number, y: number, lod: Lod) {
  // rows along the curb about 45 cm apart, in a row a bulb every 16 cm (pictures of 1970 to 1975: W42_1972_1976.md); the metal red-brown to gold
  const rows = Math.max(3, Math.round(out / 0.45)), st = out / rows, q = st * 0.36, c = (plan[0][0] + plan[3][0]) / 2, seed = Math.floor(rnd() * 40), H = y + 0.06, xs = plan.map((p) => p[0]), n = Math.ceil((Math.max(...xs) - Math.min(...xs)) / q / 2) + 1;
  paint([0.36, 0.225, 0.1], 1); k.uvMap = (s, _y, d) => [(s - c) / q + n + seed, 9000 + Math.min(rows - 0.001, Math.max(0.001, d / st))]; k.poly('globe', [...plan].reverse().map(([s, d]) => [s, H, d] as V3), [0, -1, 0]); k.uvMap = null; if (lod === 2) return;
  const edge = (d: number): P2 => { const e = d / out; return [plan[0][0] + (plan[1][0] - plan[0][0]) * e, plan[3][0] + (plan[2][0] - plan[3][0]) * e]; }, r = 0.036, drop = 0.075, m = lod ? 4 : 6;
  for (let j = 0; j < rows; j++) { const d = (j + 0.5) * st, [a, b] = edge(d); for (let i = -n; i < n; i++) { const s = c + (i + 0.5) * q; if (s < a + 0.08 || s > b - 0.08) continue; const v0 = luck(i + n + seed, j), dead = v0 < 0.09, g = 0.72 + v0 * 0.5; paint(dead ? DEAD : [BULB[0] * g, BULB[1] * g, BULB[2] * g], 1); k.uvMap = () => [0, dead ? 0 : 9500]; // a pear of glass, its end toward the street; from farther off a point of four sides
    const at = (h: number, w: number, y1: number): V3 => [s + w * Math.cos(h), y1, d + w * Math.sin(h)], neck = lod ? H - 0.012 : H - drop * 0.62; for (let v = 0; v < m; v++) { const h0 = (v / m) * Math.PI * 2, h1 = ((v + 1) / m) * Math.PI * 2, hm = (h0 + h1) / 2; if (!lod) k.poly('globe', [at(h0, r * 0.35, H), at(h1, r * 0.35, H), at(h1, r, neck), at(h0, r, neck)], [Math.cos(hm), 0, Math.sin(hm)]); k.poly('globe', [at(h0, r, neck), at(h1, r, neck), [s, H - drop, d]], [Math.cos(hm) * 0.4, -0.9, Math.sin(hm) * 0.4]); } } }
  k.uvMap = null;
}
/** the Boudoir's kind: a smooth pale metal ceiling with a few small round lamps let into it */
function smoothUnder(k: Kit, plan: P2[], out: number, y: number, lod: Lod) {
  const H = y + 0.05, c = (plan[0][0] + plan[3][0]) / 2, half = Math.min(plan[3][0] - plan[0][0], plan[2][0] - plan[1][0]) / 2 - 0.35; paint([0.4, 0.36, 0.29], 1); k.poly('globe', [...plan].reverse().map(([s, d]) => [s, H, d] as V3), [0, -1, 0]); if (lod === 2) return;
  for (const d of [out * 0.25, out * 0.7]) for (let i = 0; i < 4; i++) { const s = c - half + ((i + 0.5) * 2 * half) / 4; paint([0.3, 0.3, 0.3], 1); k.poly('roofkit', hex(s, d, 0.13).map(([u, v]) => [u, H - 0.006, v] as V3), [0, -1, 0]); paint(BULB, 1); k.uvMap = () => [0, 9500]; k.poly('globe', hex(s, d, 0.09).map(([u, v]) => [u, H - 0.012, v] as V3), [0, -1, 0]); k.uvMap = null; }
}
/** the rim over or under a letter board: rows of small bulbs set like bricks. 'on' all lit, 'run' lit in groups that travel, 'off' dark glass */
function rim(k: Kit, len: number, y0: number, y1: number, how: 'on' | 'run' | 'off', lod: Lod) {
  if (lod === 2) { paint(how === 'off' ? [0.2, 0.17, 0.11] : [BULB[0] * 0.5, BULB[1] * 0.5, BULB[2] * 0.5], 1); k.wall('globe', 0.05, len - 0.05, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.7, 0.02); return; }
  const st = lod ? 0.17 : 0.14, n = Math.max(1, Math.floor((len - 0.12) / st)), r = 0.036; for (let j = 0; j < 2; j++) for (let i = 0; i < n - j; i++) { const c = (len - n * st) / 2 + (i + 0.5 + j * 0.5) * st, y = y0 + (y1 - y0) * (0.3 + j * 0.4), dead = how === 'off' || rnd() < 0.066; paint(how === 'off' ? [0.24, 0.21, 0.15] : dead ? DEAD : BULB, 0.85 + rnd() * 0.3); k.uvMap = () => (dead ? [0, 0] : how === 'run' ? [Math.floor(i / 2), 1501] : [0, 9500]);
    if (!lod) { const p = hex(c, y, r).map(([u, v]) => [u, v, 0.02] as V3); for (let v = 0; v < 6; v++) k.poly('globe', [p[v], p[(v + 1) % 6], [c, y, 0.055]], [0, 0, 1]); } else k.poly('globe', [[c - r, y, 0.03], [c, y - r, 0.03], [c + r, y, 0.03], [c, y + r, 0.03]], [0, 0, 1]); }
  k.uvMap = null;
}
/** a yellow-gold paint, dulled by weather, on the rims of the old houses */
const GOLD: V3 = [0.36, 0.235, 0.05];
export interface Marquee {
  s0: number; s1: number; /** how far it reaches over the sidewalk */ out: number; /** width of its front edge: as wide as the marquee makes a box, narrower a wedge */ nose: number;
  y: number; /** letter board height */ board: number; lines: string[]; /** the house's name on the crest; '' leaves the crest dark */ name: string; tube: V3; enamel: V3; trim: V3; /** a second board on the front of a wedge */ front?: string[]; /** strength of the underside in the light bake: 1.5 a busy house, 0.5 a tired one */ bright?: number; /** the bulbs over the board (under it they always burn) */ top?: 'on' | 'run' | 'off'; /** the newer kind: dark frame, one row of big round bulbs, a smooth ceiling with sunk lamps */ smooth?: boolean; /** a board hung under the street edge in summer */ cool?: string; /** from the wall to the curb */ curb?: number;
}
/** the marquee; returns its underside for baked lighting */
export function marquee(k: Kit, M: Marquee, lod: Lod, t: FacadeTools) {
  const c = (M.s0 + M.s1) / 2, y0 = M.y, yb = y0 + 0.34, yt = yb + M.board, y1 = yt + 0.3, plan: P2[] = [[M.s0, 0], [c - M.nose / 2, M.out], [c + M.nose / 2, M.out], [M.s1, 0]];
  if (Math.abs(M.nose - (M.s1 - M.s0)) < 0.2) { plan[1][0] = M.s0; plan[2][0] = M.s1; }
  glow(k, [c, y0, M.out / 2], [(M.s1 - M.s0 + M.nose) / 4, 0, 0], [0, 0, M.out / 2], [0, -1, 0], [1, 0.76, 0.42], M.bright ?? 4.4); // (hundreds of bare bulbs close together over the sidewalk: the brightest ground in the city, more than four lit shop windows' worth: the walk alternates, bright under a marquee, dim between)
  { const p = plans?.find((q) => !q.marquee); if (p) { p.name = M.name; p.marquee = { a: flat(k, M.s0, 0), b: flat(k, M.s1, 0), out: M.out }; } } // (a front draws its entrances first, then its marquees, in the same order)
  if (M.smooth) smoothUnder(k, plan, M.out, y0, lod); else underBulbs(k, plan, M.out, y0, lod);
  // the roof of the box, tarred and dirty
  paint(null, 0.55); k.poly('roof', [...plan].map(([s, d]) => [s, y1, d] as V3), [0, 1, 0]);
  const sides = plan.slice(0, -1).map((p, i) => [p, plan[i + 1]] as [P2, P2]);
  sides.forEach(([p, q], i) => along(k, p, q, (len) => {
    const nose = i === 1, dark = 0.9;
    paint(M.smooth ? M.enamel : GOLD, dark); k.wall('paint', 0, len, y0, yb, 0, [0.7, 0.7, 0.95, 0.95]); k.wall('paint', 0, len, yt, y1, 0);
    if (M.smooth) bulbs(k, 0.05, len - 0.05, y0 + 0.17, 0.02, 0.28, 0.07, lod); else { rim(k, len, y0, yb, 'on', lod); rim(k, len, yt, y1, M.top ?? 'off', lod); }
    if (nose && M.cool && len > 2) { const w = Math.min(len - 0.3, 6.2), a = (len - w) / 2; paint([0.012, 0.025, 0.13], 1); k.box('paint', a, a + w, y0 - 0.46, y0 - 0.04, -0.06, 0.02, [], 1, 0.9); paint([0.72, 0.7, 0.62], 1); if (lod < 2) { say(k, 'roofkit', M.cool, len / 2, y0 - 0.37, 0.03, 0.24, 0.045, Math.min(1, (w - 0.3) / strokeWidth(M.cool, 0.24))); for (const q of [a + 0.3, a + w - 0.3]) k.bar('iron', [q, y0, -0.02], [q, y0 - 0.05, -0.02], 0.02); } else k.wall('roofkit', a + 0.4, a + w - 0.4, y0 - 0.33, y0 - 0.18, 0.03); }
    // the board: opal glass over tubes that have aged apart
    const text = nose ? (M.front ?? (M.nose > 3 ? M.lines : [])) : M.lines, e0 = 0.16, e1 = len - 0.16;
    if (e1 - e0 < 0.5) return;
    glow(k, [len / 2, (yb + yt) / 2, 0], [(e1 - e0) / 2, 0, 0], [0, (yt - yb) / 2, 0], [0, 0, 1], BOARD, 2.0);
    paint(M.trim, 0.9); k.wall('roofkit', 0, e0, yb, yt, 0.012); k.wall('roofkit', e1, len, yb, yt, 0.012);
    const cells = lod === 2 ? 1 : Math.max(1, Math.round((e1 - e0) / 1.5)); for (let j = 0; j < cells; j++) { const a = e0 + ((e1 - e0) * j) / cells, b = e0 + ((e1 - e0) * (j + 1)) / cells, v = rnd() < 0.08 ? 0.45 : 0.86 + rnd() * 0.18, m = (yb + yt) / 2;
      paint([BOARD[0] * v, BOARD[1] * v, BOARD[2] * v], 1); if (lod === 2) k.wall('globe', a, b, yb, yt, 0); else { k.wall('globe', a, b, yb, m, 0, [0.78, 0.78, 1, 1]); k.wall('globe', a, b, m, yt, 0, [1, 1, 0.78, 0.78]); } }
    if (lod === 2) { text.forEach((l, j) => { const row = M.board / text.length, h = row * 0.68, y = yt - (j + 1) * row + row * 0.16; paint(j === 1 ? RED_LETTER : INK, 1); say(k, 'roofkit', l, len / 2, y, 0.01, h, h * 0.24, Math.min(1, (e1 - e0 - 0.2) / strokeWidth(l, h))); }); return; } // (Low has no nearer step than this one: plain letters, not bars)
    // no two lines of a size: the picture the house is proud of large, the others under it smaller; now and then COLOR stands upright at the edge (1973, 1975)
    const sizes = text.length === 3 ? [[1.25, 0.9, 0.85], [0.95, 1.2, 0.85], [1.1, 0.8, 1.1], [1.3, 0.85, 0.85]][Math.floor((text[0]?.length ?? 0) * 1.7) % 4] : text.map(() => 1), sum = sizes.reduce((n, q) => n + q, 0), upright = len > 4.5 && text.length > 1 && text[0].length % 3 !== 0 ? 0.34 : 0; let foot = yt;
    if (upright) [...'COLOR'].forEach((q, j) => { const h = (M.board - 0.16) / 5; paint(RED_LETTER, 1); say(k, 'roofkit', q, e1 - 0.2, yt - 0.08 - (j + 1) * h + h * 0.12, 0.02, h * 0.74, h * 0.17); });
    text.forEach((l, j) => { const row = (M.board * sizes[j]) / sum; foot -= row;
      const h = row * 0.7, y = foot + row * 0.15, room = e1 - e0 - 0.2 - upright; hang(k, l, len / 2 - upright / 2, y, 0.02, h, room, j === 1);
      paint([0.12, 0.115, 0.1], 1); k.wall('roofkit', e0, e1, y - 0.035, y - 0.02, 0.01); });
  }));
  // the crest: the house's name in tubes on a stepped panel over the front edge, a panel on each long side of a wedge
  const crest = (len: number, w: number, h: number) => { const a = len / 2 - w / 2, b = len / 2 + w / 2; paint(M.enamel, 1);
    k.box('paint', a, b, y1, y1 + h, -0.28, 0, ['bottom'], 1, 0.8); if (lod < 2) { paint(M.trim, 1); k.box('roofkit', a - 0.06, b + 0.06, y1 + h, y1 + h + 0.07, -0.32, 0.05, []); k.box('roofkit', a - 0.06, a, y1, y1 + h, -0.28, 0.05, ['bottom']); k.box('roofkit', b, b + 0.06, y1, y1 + h, -0.28, 0.05, ['bottom']); }
    if (!M.name) return; const hh = h * 0.56, z = Math.min(1, (w - 0.3) / strokeWidth(M.name, hh)); paint(M.tube, 1); if (lod === 2) { k.wall('globe', a + 0.2, b - 0.2, y1 + h * 0.35, y1 + h * 0.62, 0.01); return; }
    say(k, 'globe', M.name, len / 2, y1 + h * 0.22, 0.05, hh, 0.05, z); if (lod === 0) { paint([0.5, 0.48, 0.42], 1); say(k, 'roofkit', M.name, len / 2, y1 + h * 0.22, 0.012, hh, 0.11, z); } };
  if (M.nose > 3) along(k, plan[1], plan[2], (len) => crest(len, Math.min(len, 7.5), 0.95)); else { along(k, plan[0], plan[1], (len) => crest(len, len * 0.86, 0.85)); along(k, plan[2], plan[3], (len) => crest(len, len * 0.86, 0.85)); }
  // hung from the wall on rods
  if (lod < 2) { paint(null, 0.6); for (const q of [0.12, 0.5, 0.88]) { const s = M.s0 + (M.s1 - M.s0) * q; k.bar('iron', [s, y1, M.out * 0.55], [s, y1 + 2.5, 0.02], 0.045); } }
  // its light on the sidewalk
  // three pools of different width laid over each other, or the light would stop at a line beside the marquee
  const half = (M.s1 - M.s0) / 2, CURB = M.curb ?? 6.3, far = CURB + 4.2;
  for (const [g, p] of (lod === 2 ? [[half, 2.6]] : [[Math.max(0.3, half - 1.9), 0.95], [half - 0.3, 0.95], [half + 1.5, 0.8]]) as P2[]) {
    const e = g + 3.1; k.rgb = [p, g, 0]; k.uvMap = (s, _y, d) => [Math.abs(s - c), 0.35 + (d * 3) / far]; /* (unsigned: across the middle strip it never reaches 0, where the shader lays a window bar's shadow) */ t.pavePool(k, c - e, c + e, 0.02, CURB); // the sidewalk, then the roadway 15 cm lower, cars standing in it
    for (let i = 0; i < 3; i++) { const a = c - e + (2 * e * i) / 3, b = a + (2 * e) / 3, y = (s: number, d: number) => { const q = k.w(s, 0, d), h = t.groundAt(q[0], q[2]); return h === null ? -0.13 : Math.max(-1, Math.min(0.8, h + 0.03 - q[1])); }; k.poly('pavespill', [[a, y(a, CURB), CURB], [a, y(a, far), far], [b, y(b, far), far], [b, y(b, CURB), CURB]], [0, 1, 0]); }
  }
  k.rgb = null; k.uvMap = null; paint(null, 1);
}

export interface Blade { s: number; y0: number; y1: number; /** first and last distance from the wall */ d0: number; d1: number; text: string; tube: V3; enamel: V3; trim: V3; top?: 'moon' | 'step' | 'sun' }
/** a sign up the wall, read from both ways along the street */
export function blade(k: Kit, B: Blade, lod: Lod) {
  const f = k.f, half = 0.2, w = B.d1 - B.d0, H = B.y1 - B.y0; 
  for (const sd of [1, -1]) {
    // the side facing +s runs from its outer edge back to the wall; the other the other way (readable from both)
    const s = B.s + sd * half, o = sd > 0 ? B.d1 : B.d0;
    k.f = { ...f, ox: f.ox + f.tx * s + f.nx * o, oz: f.oz + f.tz * s + f.nz * o, tx: -sd * f.nx, tz: -sd * f.nz, nx: sd * f.tx, nz: sd * f.tz };
    glow(k, [w / 2, (B.y0 + B.y1) / 2, 0], [w / 2, 0, 0], [0, H / 2, 0], [0, 0, 1], B.tube, 0.5); // (tubes on dark enamel: a third of the face shines)
    paint(B.enamel, 0.95); k.wall('paint', 0, w, B.y0, B.y1, 0, [0.7, 0.7, 1, 1]); paint(B.trim, 0.9); for (const [a, b, c, e] of [[0, w, B.y0, B.y0 + 0.09], [0, w, B.y1 - 0.09, B.y1], [0, 0.09, B.y0, B.y1], [w - 0.09, w, B.y0, B.y1]]) k.wall('roofkit', a, b, c, e, 0.01);
    const word = [...B.text].filter((c) => c !== "'"), quote = B.text.indexOf("'") - 1 /* an apostrophe hangs at its letter's shoulder and takes no place of its own */, n = word.length, room = (H - 0.8) / Math.max(1, n), lh = Math.min(room * 0.84, (w - 0.5) / 0.5), h = Math.min(room, lh * 1.2), z = Math.min(1.12, (w - 0.5) / (lh * 0.67)), top = B.y1 - 0.4 - ((room - h) * n) / 2; // letters fill the board's width and stand close, the word in the middle of its height
    paint(B.tube, 1); if (lod === 2) { if (n) k.wall('globe', w * 0.38, w * 0.62, B.y0 + 0.6, B.y1 - 0.6, 0.012); }
    else word.forEach((c, i) => { if (c === ' ') return; const y = top - (i + 1) * h + (h - lh) / 2, m = Math.max(...B.tube); paint(B.tube.map((q) => 0.05 + (q / m) * 0.3) as V3, 1); say(k, 'globe', c, w / 2, y, 0.02, lh, Math.min(0.34, lh * 0.24), z); paint(B.tube, 1); say(k, 'globe', c, w / 2, y, 0.035, lh, Math.min(0.15, lh * 0.12), z); if (i === quote) { const q = Math.min(w - 0.32, w / 2 + lh * z * 0.42); k.poly('globe', [[q - 0.05, y + lh * 0.72, 0.035], [q + 0.03, y + lh * 0.72, 0.035], [q + 0.08, y + lh * 1.02, 0.035], [q - 0.04, y + lh * 1.02, 0.035]], [0, 0, 1]); } }); // (a painted letter in the tubes' own light, the tube along its middle)
    if (lod < 2) for (const e of [0.17, w - 0.17]) { const m = Math.max(2, Math.round(H / (lod ? 0.55 : 0.4))); for (let i = 0; i < m; i++) { const y = B.y0 + ((i + 0.5) * H) / m, r = 0.05; const dead = rnd() < 0.07; paint(dead ? DEAD : BULB, 0.9); k.uvMap = () => [0, dead ? 0 : 9500]; k.poly('globe', [[e - r, y, 0.025], [e, y - r, 0.025], [e + r, y, 0.025], [e, y + r, 0.025]], [0, 0, 1]); k.uvMap = null; } }
    if (B.top === 'moon') { // a crescent, horns to the street
      const R = w * 0.55, cx = w / 2, cy = B.y1 + R * 1.05, N = lod === 2 ? 5 : lod ? 10 : 18, dir = sd > 0 ? -1 : 1, al = 0.864, be = 1.253, ri = 0.8, off = 0.4;
      const arc = (q: number, x0: number, a0: number) => Array.from({ length: N + 1 }, (_, i) => { const h = a0 + (2 * (Math.PI - a0) * i) / N; return [cx + dir * R * (x0 + q * Math.cos(h)), cy + R * q * Math.sin(h), 0.02] as V3; }), a = arc(1, 0, al), b = arc(ri, off, be);
      paint([1.25, 1.02, 0.55], 1); for (let i = 0; i < N; i++) { const q = [a[i], a[i + 1], b[i + 1], b[i]], ar = q.reduce((n, v, j) => { const e = q[(j + 1) % 4]; return n + v[0] * e[1] - e[0] * v[1]; }, 0); k.poly('globe', ar >= 0 ? q : q.reverse(), [0, 0, 1]); }
    } else if (B.top === 'step') { paint(B.enamel, 1); k.wall('paint', w * 0.18, w * 0.82, B.y1, B.y1 + 0.5, 0); k.wall('paint', w * 0.34, w * 0.66, B.y1 + 0.5, B.y1 + 0.95, 0); paint(B.tube, 1); if (lod < 2) for (const q of [0.24, 0.62]) k.wall('globe', w * 0.4 - q * 0.1, w * 0.6 + q * 0.1, B.y1 + q, B.y1 + q + 0.05, 0.02); }
    else if (B.top === 'sun') { const N = lod === 2 ? 5 : 11, cx = w / 2; paint(B.tube, 1); for (let i = 0; i < N; i++) { const th = (Math.PI * (i + 0.5)) / N, u: P2 = [Math.cos(th), Math.sin(th)], v: P2 = [-u[1] * 0.045, u[0] * 0.045]; k.poly('globe', [[cx + u[0] * 0.3 - v[0], B.y1 + u[1] * 0.3 - v[1], 0.02], [cx + u[0] * w * 0.6 - v[0], B.y1 + u[1] * w * 0.6 - v[1], 0.02], [cx + u[0] * w * 0.6 + v[0], B.y1 + u[1] * w * 0.6 + v[1], 0.02], [cx + u[0] * 0.3 + v[0], B.y1 + u[1] * 0.3 + v[1], 0.02]] as V3[], [0, 0, 1]); } }
  }
  k.f = f; paint(B.enamel, 0.85); k.box('paint', B.s - half, B.s + half, B.y0, B.y1, B.d0, B.d1, ['left', 'right'], 0.9, 0.6);
  if (lod < 2) { bulbsUp(k, B, lod); paint(null, 0.7); for (let y = B.y0 + 0.8; y < B.y1; y += 3.2) { k.bar('iron', [B.s, y, 0], [B.s, y, B.d0 + 0.05], 0.09); k.bar('iron', [B.s - 1.5, y + 1.1, 0], [B.s, y, B.d0 + (B.d1 - B.d0) * 0.6], 0.03); k.bar('iron', [B.s + 1.5, y + 1.1, 0], [B.s, y, B.d0 + (B.d1 - B.d0) * 0.6], 0.03); } }
  paint(null, 1);
}
function bulbsUp(k: Kit, B: Blade, lod: Lod) { const st = lod ? 0.55 : 0.4, n = Math.round((B.y1 - B.y0) / st); for (let i = 0; i < n; i++) { paint(rnd() < 0.07 ? DEAD : BULB, 0.9); const y = B.y0 + ((i + 0.5) * (B.y1 - B.y0)) / n, r = 0.055; k.poly('globe', [[B.s - r, y, B.d1 + 0.02], [B.s, y - r, B.d1 + 0.02], [B.s + r, y, B.d1 + 0.02], [B.s, y + r, B.d1 + 0.02]], [0, 0, 1]); } }

// ---------------------------------------------------------------- one-sheets
const SHEETS: [V3, V3, V3, V3][] = [ // sky top, sky bottom, figure, title
  [[0.5, 0.05, 0.03], [0.8, 0.42, 0.06], [0.03, 0.015, 0.015], [0.85, 0.78, 0.55]], [[0.03, 0.05, 0.14], [0.12, 0.28, 0.42], [0.012, 0.014, 0.03], [0.85, 0.65, 0.1]], [[0.72, 0.6, 0.12], [0.75, 0.68, 0.5], [0.1, 0.02, 0.015], [0.5, 0.03, 0.02]],
  [[0.05, 0.16, 0.08], [0.5, 0.55, 0.2], [0.02, 0.03, 0.02], [0.85, 0.82, 0.7]], [[0.12, 0.02, 0.1], [0.6, 0.12, 0.2], [0.02, 0.01, 0.02], [0.85, 0.8, 0.3]], [[0.7, 0.68, 0.6], [0.55, 0.52, 0.42], [0.04, 0.04, 0.05], [0.45, 0.05, 0.03]],
];
const disc = (k: Kit, m: MatKey, cx: number, cy: number, r: number, d: number, n: number) => k.poly(m, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a), d] as V3; }), [0, 0, 1]);
/** a printed sheet in shapes: a two-tone sky, one picture, the title, a line of credits; lit from inside its case */
export function sheet(k: Kit, s0: number, s1: number, y0: number, y1: number, d: number, seed: number, title: string, lod: Lod, m: MatKey = 'globe') {
  const p = SHEETS[seed % SHEETS.length], w = s1 - s0, h = y1 - y0, c = (s0 + s1) / 2, g = 0.62, col = (v: V3, q = 1) => paint([v[0] * g * q, v[1] * g * q, v[2] * g * q], 1), ym = y0 + h * 0.3;
  col([0.8, 0.77, 0.68]); k.wall(m, s0, s1, y0, y1, d); const a = s0 + w * 0.05, b = s1 - w * 0.05;
  col(p[1]); k.wall(m, a, b, ym, ym + h * 0.3, d + 0.003); col([(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, (p[0][2] + p[1][2]) / 2]); k.wall(m, a, b, ym + h * 0.3, ym + h * 0.48, d + 0.003); col(p[0]); k.wall(m, a, b, ym + h * 0.48, y1 - h * 0.03, d + 0.003);
  if (lod === 2) return; const e = d + 0.006, F = (q: number[][]) => k.poly(m, q.map(([u, v]) => [c + u * w, ym + v * h, e + 0.003] as V3), [0, 0, 1]);
  const kind = Math.floor(seed / SHEETS.length) % 5; col(p[3], 0.9); disc(k, m, c + w * (kind % 2 ? 0.18 : -0.05), ym + h * 0.44, w * 0.24, e, lod ? 8 : 16); col(p[2]);
  if (kind === 0) { F([[-0.1, 0], [0.12, 0], [0.09, 0.28], [-0.08, 0.28]]); F([[-0.17, 0.28], [0.16, 0.26], [0.19, 0.42], [-0.16, 0.44]]); for (let i = 0; i < 4; i++) F([[-0.16 + i * 0.085, 0.42], [-0.085 + i * 0.085, 0.42], [-0.085 + i * 0.085, 0.485], [-0.16 + i * 0.085, 0.485]]); } // a raised fist
  else if (kind === 1) { const T = [0.2, 0.34, 0.26, 0.42, 0.3, 0.16, 0.24]; T.forEach((v, i) => F([[-0.45 + i * 0.128, 0], [-0.33 + i * 0.128, 0], [-0.33 + i * 0.128, v], [-0.45 + i * 0.128, v]])); } // rooftops
  else if (kind === 2) { F([[-0.06, 0.2], [0.09, 0.2], [0.11, 0.38], [-0.04, 0.39]]); disc(k, m, c + w * 0.05, ym + h * 0.43, w * 0.065, e + 0.003, 7); F([[-0.06, 0.21], [-0.2, 0.02], [-0.12, 0.01], [0.03, 0.2]]); F([[0.01, 0.2], [0.17, 0.0], [0.25, 0.02], [0.09, 0.22]]); F([[0.09, 0.36], [0.3, 0.3], [0.31, 0.33], [0.1, 0.39]]); } // a man running
  else if (kind === 3) { F([[-0.4, 0.05], [0.4, 0.05], [0.38, 0.16], [-0.4, 0.15]]); F([[-0.24, 0.15], [0.22, 0.15], [0.12, 0.25], [-0.16, 0.25]]); disc(k, m, c - w * 0.24, ym + h * 0.055, w * 0.085, e + 0.003, 8); disc(k, m, c + w * 0.25, ym + h * 0.055, w * 0.085, e + 0.003, 8); } // a car
  else { for (const q of [-0.2, 0.2]) F([[q - 0.15, 0.24], [q, 0.18], [q + 0.15, 0.24], [q, 0.3]]); F([[-0.44, 0], [0.44, 0], [0.3, 0.12], [-0.3, 0.12]]); } // eyes over a shadow
  col(p[2]); const words = title.split(' '), rows: string[] = []; for (const q of words) { const l = rows[rows.length - 1]; if (l && (l + ' ' + q).length <= 13) rows[rows.length - 1] = `${l} ${q}`; else rows.push(q); }
  const H = Math.min(0.1 * h, (0.22 * h) / Math.max(1, rows.length)); rows.forEach((r, i) => { const z = Math.min(1, (w * 0.84) / strokeWidth(r, H * 0.8)); say(k, m === 'globe' ? 'roofkit' : m, r, c, ym - (i + 1) * H - 0.01 * h, d + 0.004, H * 0.8, H * 0.13, z); });
  if (lod === 0) for (let i = 0; i < 2; i++) k.wall(m, a + w * 0.08 * (i + 1), b - w * 0.08 * (i + 1), y0 + h * (0.035 - i * 0.017), y0 + h * (0.044 - i * 0.017), d + 0.004);
}
/** a glazed poster case on a wall: metal frame, the sheet inside, a crack or two of dirt */
export function posterCase(k: Kit, c: number, w: number, y0: number, y1: number, d: number, seed: number, title: string, metal: V3, lod: Lod) {
  paint(metal, 0.95); if (lod === 2) { sheet(k, c - w / 2, c + w / 2, y0, y1, d + 0.03, seed, title, lod); return; }
  for (const [a, b, e, f] of [[c - w / 2 - 0.07, c + w / 2 + 0.07, y1, y1 + 0.09], [c - w / 2 - 0.07, c + w / 2 + 0.07, y0 - 0.07, y0], [c - w / 2 - 0.07, c - w / 2, y0, y1], [c + w / 2, c + w / 2 + 0.07, y0, y1]]) k.box('roofkit', a, b, e, f, d, d + 0.09, ['back']);
  sheet(k, c - w / 2, c + w / 2, y0, y1, d + 0.02, seed, title, lod);
}

export interface Entrance { s0: number; s1: number; top: number; /** pairs of doors */ pairs: number; /** how far the doors stand back; 0.35 keeps them on the wall for a live lobby behind */ back: number; clad: V3; metal: V3; seeds: number[]; titles: string[]; /** words on the lit strip over the doors */ over: string; boxOffice?: boolean }
/** glazed doors between poster cases, in a porch clad with polished slabs, all under the marquee's light */
export function entrance(k: Kit, E: Entrance, lod: Lod, t: FacadeTools) {
  const D = lod === 2 ? 0.01 : -E.back, dw = 1.75, mull = 0.22, doorsW = E.pairs * dw + (E.pairs - 1) * mull, d0 = (E.s0 + E.s1) / 2 - doorsW / 2, d1 = d0 + doorsW, hd = 2.35, POL: MatKey = 'sash', deep = E.back > 1;
  plans?.push({ name: '', marquee: null, doors: Array.from({ length: E.pairs }, (_, i) => ({ at: flat(k, d0 + i * (dw + mull) + dw / 2, D), width: dw })), booth: E.boxOffice ? flat(k, (E.s0 + E.s1) / 2, Math.min(-0.1, D + 1.1)) : null, porch: { a: flat(k, E.s0, 0), b: flat(k, E.s1, 0) } });
  if (lod < 2) {
    // the porch: sides, ceiling, terrazzo
    paint(E.clad, 0.9); k.poly(POL, [[E.s0, -0.9, 0], [E.s0, -0.9, D - 0.02], [E.s0, E.top + 0.03, D - 0.02], [E.s0, E.top + 0.03, 0]], [1, 0, 0], [0.8, 0.5, 0.5, 0.8]); k.poly(POL, [[E.s1, -0.9, D - 0.02], [E.s1, -0.9, 0], [E.s1, E.top + 0.03, 0], [E.s1, E.top + 0.03, D - 0.02]], [-1, 0, 0], [0.5, 0.8, 0.8, 0.5]);
    paint([0.4, 0.3, 0.17], 1); k.poly('globe', [[E.s0, E.top, 0], [E.s0, E.top, D], [E.s1, E.top, D], [E.s1, E.top, 0]], [0, -1, 0]);
    paint([0.3, 0.27, 0.23], 0.8); k.poly('roofkit', [[E.s0, 0.04, 0.02], [E.s1, 0.04, 0.02], [E.s1, 0.04, D], [E.s0, 0.04, D]], [0, 1, 0]); paint([0.3, 0.27, 0.23], 0.5); k.wall('roofkit', E.s0, E.s1, -0.9, 0.04, 0.02);
  }
  // the wall the doors stand in, slab by slab
  const slab = (a: number, b: number, y0: number, y1: number) => { if (b - a < 0.02) return; const n = lod === 2 ? 1 : Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < n; i++) { const v = 0.85 + rnd() * 0.3, p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, j = lod < 2 ? 0.006 : 0; paint([E.clad[0] * v, E.clad[1] * v, E.clad[2] * v], 1); k.wall(POL, p + j, q - j, y0, y1, D, [0.7, 0.7, 1, 1]); if (j) { paint([0.03, 0.028, 0.026], 1); k.wall(POL, p - 0.001, q + 0.001, y0, y1, D - 0.004); } } };
  slab(E.s0, d0, -0.9, E.top + 0.03); slab(d1, E.s1, -0.9, E.top + 0.03); if (lod < 2) { paint([0.1, 0.09, 0.08], 1); k.wall(POL, d0, d1, -0.9, 0.06, D); }
  // lit strip with its words, over the doors
  const o0 = hd + 0.42, o1 = Math.min(E.top - 0.1, o0 + 0.62); paint([0.75, 0.12, 0.05], 0.55); slab(d0, d1, hd + 0.1, E.top + 0.03); paint([0.62, 0.5, 0.3], 1); k.wall('globe', d0 + 0.1, d1 - 0.1, o0, o1, D + 0.03); if (lod < 2) { paint(RED_LETTER, 1); const h = (o1 - o0) * 0.56; say(k, 'roofkit', E.over, (d0 + d1) / 2, o0 + (o1 - o0) * 0.22, D + 0.045, h, h * 0.15, Math.min(1, (doorsW - 0.5) / strokeWidth(E.over, h))); }
  for (let i = 0; i < E.pairs; i++) {
    const a = d0 + i * (dw + mull), b = a + dw, m = (a + b) / 2;
    if (i) { paint(E.metal, 0.9); if (lod === 2) k.wall('roofkit', a - mull, a, 0, hd + 0.1, D); else k.box('roofkit', a - mull - 0.02, a + 0.02, -0.1, hd + 0.13, D - 0.05, D + 0.1, ['back', 'bottom']); }
    // the lobby behind: a red carpet in shade, walls catching the lamps, one even fall of light
    { const v = 0.8 + rnd() * 0.3, z = D - (lod < 2 ? 0.02 : 0), Q = [[0, 0.05, 0.018, 0.012], [0.7, 0.16, 0.065, 0.034], [1.6, 0.42, 0.24, 0.12], [hd + 0.14, 0.72, 0.5, 0.26]]; for (let q = 0; q < 3; q++) { const [y0, ...c0] = Q[q], [y1, ...c1] = Q[q + 1], n = 2; for (let u = 0; u < n; u++) { const f = u / n, h = (u + 1) / n, m = (w: number) => c0.map((x, j) => (x + (c1[j] - x) * w) * v) as V3, lo = m(f), hi = m(h), g = (lo[0] + lo[1]) / (hi[0] + hi[1]); paint(hi, 1); k.wall('globe', a - 0.04, b + 0.04, y0 + (y1 - y0) * f, y0 + (y1 - y0) * h, z, [g, g, 1, 1]); } } }
    if (lod < 2) { paint(E.metal, 0.95); for (const [l0, l1] of [[a, m], [m, b]]) { for (const [p, r, e, f] of [[l0, l0 + 0.07, 0, hd], [l1 - 0.07, l1, 0, hd], [l0, l1, 0.04, 0.3], [l0, l1, hd - 0.1, hd + 0.1]]) k.box('roofkit', p, r, e, f, D - 0.02, D + 0.03, lod ? ['back', 'top', 'bottom', 'left', 'right'] : ['back']); k.box('roofkit', l0 + 0.1, l1 - 0.1, 1.0, 1.07, D + 0.03, D + 0.08, ['back']); } }
  }
  // cases either side of the doors, and down the porch
  const side = (d0 - E.s0) / 2, cw = Math.min(0.95, side * 2 - 0.3); if (cw > 0.5) { posterCase(k, E.s0 + side, cw, 0.75, 0.75 + cw * 1.5, D, E.seeds[0], E.titles[0] ?? '', E.metal, lod); posterCase(k, E.s1 - side, cw, 0.75, 0.75 + cw * 1.5, D, E.seeds[1], E.titles[1] ?? '', E.metal, lod); }
  if (deep && lod < 2) { const f = k.f; k.f = { ...f, ox: f.ox + f.tx * E.s0, oz: f.oz + f.tz * E.s0, tx: -f.nx, tz: -f.nz, nx: f.tx, nz: f.tz }; posterCase(k, -(-E.back) / 2, 0.9, 0.75, 2.1, 0.01, E.seeds[2] ?? 4, E.titles[2] ?? '', E.metal, lod); k.f = { ...f, ox: f.ox + f.tx * E.s1 - f.nx * E.back, oz: f.oz + f.tz * E.s1 - f.nz * E.back, tx: f.nx, tz: f.nz, nx: -f.tx, nz: -f.tz }; posterCase(k, E.back / 2, 0.9, 0.75, 2.1, 0.01, (E.seeds[2] ?? 4) + 7, E.titles[0] ?? '', E.metal, lod); k.f = f; }
  if (lod < 2) { paint([0.86, 1.1, 1.22], 1); k.uvMap = () => [0, 9500]; for (const q of [E.s0 + 0.09, d0 - 0.1, d1 + 0.1, E.s1 - 0.09]) if (cw > 0.5) k.box('globe', q - 0.018, q + 0.018, 0.7, 2.35, D + 0.01, D + 0.045, ['back', 'top', 'bottom']); k.uvMap = null; if (cw > 0.5) for (const q of [E.s0 + side, E.s1 - side]) glow(k, [q, 1.5, D + 0.06], [side * 0.9, 0, 0], [0, 0.8, 0], [0, 0, 1], [0.86, 1.1, 1.22], 0.5); } else if (cw > 0.5) for (const q of [E.s0 + side, E.s1 - side]) glow(k, [q, 1.5, D + 0.06], [side * 0.9, 0, 0], [0, 0.8, 0], [0, 0, 1], [0.86, 1.1, 1.22], 0.5); // cold white tubes, upright beside the show cases: after the boards the brightest thing on the block (spring 1975)
  if (E.boxOffice) booth(k, (E.s0 + E.s1) / 2, Math.min(-0.1, D + 1.1), E, lod, t); paint(null, 1);
}
/** a glass box office on the sidewalk line: a rounded front, a lit ceiling, the price */
function booth(k: Kit, c: number, d: number, E: Entrance, lod: Lod, t: FacadeTools) {
  const r = 0.75, N = lod === 2 ? 2 : lod ? 4 : 8, pts: P2[] = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [c + r * Math.cos(a), d + r * 0.8 * Math.sin(a)]; }); pts.unshift([c - r, d - 0.8]); pts.push([c + r, d - 0.8]);
  for (let i = 0; i + 1 < pts.length; i++) along(k, pts[i], pts[i + 1], (len) => { paint(E.clad, 1); k.wall('sash', 0, len, 0, 1.05, 0, [0.6, 0.6, 1, 1]); k.rgb = t.shopRGB(true, 0.3, len / 2, 13, 1.2); k.uvMap = (s, y) => [s - len / 2, y - 1.05]; k.wall('shopglass', 0, len, 1.05, 2.15, 0); k.rgb = null; k.uvMap = null; paint(E.metal, 1); k.wall('roofkit', 0, len, 2.15, 2.6, 0); if (lod < 2) { k.wall('roofkit', 0, len, 1.0, 1.07, 0.02); k.wall('roofkit', 0, 0.03, 1.05, 2.15, 0.015); } });
  paint(E.metal, 0.6); k.poly('roofkit', pts.map(([s, e]) => [s, 2.6, e] as V3), [0, 1, 0]);
}

/** a lit box sign over a shop bay: enamel with tubes, or opal glass with painted letters */
export function shopSign(k: Kit, a: number, b: number, top: number, trade: readonly [string, string], look: 'neon' | 'opal', col: V3, field: V3, lod: Lod) {
  const text = NAMED[house]?.[trade[0]] ?? trade;
  const y0 = top - 0.98, y1 = top - 0.06, c = (a + b) / 2, w = b - a - 0.3, d = 0.4; paint(field, 0.9); k.box('paint', a, b, y0, y1, 0.1, d, ['back', 'bottom'], 1, 0.7); k.poly('roofkit', [[a, y0, 0.1], [b, y0, 0.1], [b, y0, d], [a, y0, d]], [0, -1, 0], 0.5);
  if (look === 'opal') { paint([OPAL[0] * 0.9, OPAL[1] * 0.9, OPAL[2] * 0.95], 1); k.wall('globe', a + 0.06, b - 0.06, y0 + 0.06, y1 - 0.06, d + 0.01); }
  glow(k, [c, (y0 + y1) / 2, d + 0.03], [(b - a) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 1], look === 'opal' ? OPAL : col, look === 'opal' ? 0.6 : 0.35);
  const m: MatKey = look === 'neon' ? 'globe' : 'roofkit'; paint(col, 1); if (lod === 2) { k.wall(m, c - w * 0.4, c + w * 0.4, y0 + 0.42, y0 + 0.66, d + 0.02); return; }
  const h = 0.4; say(k, m, text[0], c, y0 + 0.4, d + 0.025, h, look === 'neon' ? 0.05 : 0.085, Math.min(1, w / strokeWidth(text[0], h))); if (text[1]) say(k, m, text[1], c, y0 + 0.14, d + 0.025, 0.17, look === 'neon' ? 0.025 : 0.035, Math.min(1, w / strokeWidth(text[1], 0.17)));
  if (look === 'neon') for (const y of [y0 + 0.07, y1 - 0.09]) { k.uvMap = () => [0, 2001]; k.wall('globe', a + 0.08, b - 0.08, y, y + 0.03, d + 0.02); k.uvMap = null; }
  paint(null, 1);
}
/** a two-sided box on irons at right angles to the wall, over the sidewalk: the color photographs of 1971 near Eighth Avenue show three to five of them in
 *  40 m. `field` lights the whole face behind dark letters; `neon` instead is tubes on a dark field. `dark`: its lamps are out */
export interface Hung { s: number; y: number; h: number; w: number; l: string[]; ink: V3; field: V3; neon?: boolean; dark?: boolean; out?: number }
/** the box of a shop with a name of its own: the name in lines of up to nine letters, the trade under it */
const named = (H: Hung): Hung => { const q = NAMED[house]?.[H.l[0]]; if (!q || H.l.length > 2) return H; const l: string[] = []; for (const w of q[0].split(' ')) if (l.length && l[l.length - 1].length + w.length < 9) l[l.length - 1] += ' ' + w; else l.push(w); return { ...H, l: [...l, H.l[0]], h: Math.max(H.h, (l.length + 1) * 0.55) }; };
export function hung(k: Kit, box: Hung, lod: Lod) {
  const H = named(box);
  const f = k.f, d0 = H.out ?? 0.55, y1 = H.y + H.h, m: MatKey = H.neon ? 'globe' : 'roofkit', lit: V3 = H.dark ? [H.field[0] * 0.4, H.field[1] * 0.4, H.field[2] * 0.4] : H.field, row = (H.h - 0.24) / H.l.length;
  for (const sd of [1, -1]) {
    const s = H.s + sd * 0.17, o = sd > 0 ? d0 + H.w : d0; k.f = { ...f, ox: f.ox + f.tx * s + f.nx * o, oz: f.oz + f.tz * s + f.nz * o, tx: -sd * f.nx, tz: -sd * f.nz, nx: sd * f.tx, nz: sd * f.tz };
    if (!H.dark) glow(k, [H.w / 2, H.y + H.h / 2, 0.01], [H.w / 2, 0, 0], [0, H.h / 2, 0], [0, 0, 1], H.neon ? H.ink : H.field, H.neon ? 0.35 : 0.6);
    paint([0.3, 0.3, 0.3], 0.8); k.wall('roofkit', 0, H.w, H.y, y1, 0); paint(lit, 1); k.wall(H.neon || H.dark ? 'paint' : 'globe', 0.07, H.w - 0.07, H.y + 0.07, y1 - 0.07, 0.01); paint(H.ink, 1);
    H.l.forEach((text, i) => { const h = Math.min(H.w * 0.4, row * 0.7), y = y1 - 0.12 - (i + 1) * row + (row - h) / 2; if (lod === 2) k.wall(m, H.w * 0.14, H.w * 0.86, y + h * 0.3, y + h * 0.7, 0.02); else say(k, m, text, H.w / 2, y, 0.025, h, H.neon ? 0.06 : h * 0.19, Math.min(1.1, (H.w - 0.3) / strokeWidth(text, h))); });
  }
  k.f = f; paint([0.3, 0.3, 0.3], 0.6); const e = d0 + H.w; k.box('roofkit', H.s - 0.17, H.s + 0.17, H.y, y1, d0, e, ['left', 'right'], 1, 0.7);
  if (lod < 2) { k.bar('iron', [H.s, y1 - 0.1, 0], [H.s, y1 - 0.1, d0], 0.04); k.bar('iron', [H.s, H.y + 0.15, 0], [H.s, H.y + 0.15, d0], 0.04); k.bar('iron', [H.s, y1 + H.w * 0.55, 0], [H.s, y1, e - 0.2], 0.018); }
  paint(null, 1);
}
/** a square clock on irons at right angles to the wall, like the one over the New Rotterdam's sign in the photographs of 1972 to 1975: a lit face, its hands
 *  tell the game's time (nodes.ts 'clockhand': the vertex is the pivot, uv its place on the hand at twelve) */
export function wallClock(k: Kit, s: number, y: number, d0: number, w: number, lod: Lod) {
  const f = k.f, r = w * 0.42; paint([0.07, 0.07, 0.075], 0.9); k.box('roofkit', s - 0.2, s + 0.2, y - w / 2, y + w / 2, d0, d0 + w, [], 1, 0.7);
  for (const sd of [1, -1]) { const a = s + sd * 0.21, o = sd > 0 ? d0 + w : d0; k.f = { ...f, ox: f.ox + f.tx * a + f.nx * o, oz: f.oz + f.tz * a + f.nz * o, tx: -sd * f.nx, tz: -sd * f.nz, nx: sd * f.tx, nz: sd * f.tz }; paint([0.8, 0.77, 0.66], 1); k.wall('globe', 0.08, w - 0.08, y - w / 2 + 0.08, y + w / 2 - 0.08, 0.005);
    if (lod === 2) continue; paint(INK, 1); for (let i = 0; i < 12; i++) { const h = (i / 12) * Math.PI * 2, c = Math.sin(h), e = Math.cos(h), t = i % 3 ? 0.022 : 0.045, q0 = r * 0.8, q1 = r; k.poly('roofkit', [[w / 2 + c * q0 - e * t, y + e * q0 + c * t, 0.012], [w / 2 + c * q0 + e * t, y + e * q0 - c * t, 0.012], [w / 2 + c * q1 + e * t, y + e * q1 - c * t, 0.012], [w / 2 + c * q1 - e * t, y + e * q1 + c * t, 0.012]], [0, 0, 1]); }
    for (const [hour, tip, t, d] of [[1, r * 0.55, 0.05, 0.02], [0, r * 0.9, 0.035, 0.026]]) { const pts: P2[] = [[-t, -r * 0.15], [t, -r * 0.15], [t * 0.7, tip], [-t * 0.7, tip]]; let i = 0; k.rgb = [hour, 0, 0]; k.uvMap = () => pts[i++]; k.poly('clockhand', pts.map((): V3 => [w / 2, y, d]), [0, 0, 1]); k.rgb = null; k.uvMap = null; } }
  k.f = f; paint([0.2, 0.2, 0.2], 0.7); if (lod < 2) for (const v of [-0.3, 0.3]) k.bar('iron', [s, y + v * w, 0], [s, y + v * w, d0], 0.05); paint(null, 1);
}
