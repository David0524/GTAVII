/**
 * What stands behind the glass in this area: B. Alderman & Co.'s show windows, summer 1974 (one quiet idea a window, adult figures only, a small
 * cream card with the goods and the price and nothing else: the store does not need a sign), and the Empire State's lobby as the Fifth Avenue
 * doors show it. Light is baked into the vertex colors (../stage), so none of it costs a lamp, a texture or a program.
 */
import type { Kit, MatKey } from '../kit';
import { FINISH, Stagecraft, mannequin, mul, type Figure, type Outfit, type Pose, type Post, type V3 } from '../stage';
import { letters } from '../props';

/** build something without the fine caster round its windows: the kit's own fronts stop it 16 m up, where nobody on the street can tell */
export function noRelief(k: Kit, f: () => void) { const r = k.buf('relief'), n = r.idx.length, v = r.vc; f(); r.idx.length = n; r.p.length = v * 3; r.n.length = v * 3; r.uv.length = v * 2; r.c.length = v * 3; }

const CREAM: V3 = [0.62, 0.56, 0.44], WHITE: V3 = [0.7, 0.68, 0.62], GREEN: V3 = [0.025, 0.085, 0.045], LEAF: V3 = [0.07, 0.17, 0.045], CORAL: V3 = [0.58, 0.2, 0.13], SKY: V3 = [0.2, 0.36, 0.5], NAVY: V3 = [0.035, 0.055, 0.15], LEMON: V3 = [0.62, 0.5, 0.16], SAND: V3 = [0.46, 0.35, 0.21], TAN: V3 = [0.3, 0.15, 0.06], INK: V3 = [0.03, 0.03, 0.032], BRASS: V3 = [0.45, 0.32, 0.12];
type Theme = 'garden' | 'shore' | 'gentlemen' | 'evening' | 'gifts';
const THEMES: Theme[] = ['garden', 'gentlemen', 'evening', 'shore', 'gifts'];
/** share of the width, share of the depth, turn, clothes, two cloths, pose, finish, print */
type Cast = [number, number, number, Outfit, V3, V3, Pose, number, V3?];
const CAST: Record<Theme, Cast[]> = {
  garden: [[0.27, 0.42, 0.4, 'sundress', LEMON, WHITE, 'hip', 0], [0.6, 0.58, -0.3, 'maxi', CORAL, CREAM, 'stride', 1, WHITE]],
  shore: [[0.25, 0.5, 0.45, 'halter', WHITE, NAVY, 'turn', 1], [0.52, 0.4, -0.25, 'flares', SKY, WHITE, 'stride', 0, NAVY]],
  gentlemen: [[0.32, 0.45, 0.4, 'leisure', SAND, SAND, 'lean', 1, SKY], [0.62, 0.58, -0.35, 'sportshirt', LEMON, TAN, 'hip', 2]],
  evening: [[0.33, 0.45, 0.35, 'gown', GREEN, WHITE, 'hip', 0], [0.6, 0.6, -0.4, 'dinner', WHITE, INK, 'lean', 1]],
  gifts: [[0.3, 0.45, 0.35, 'sundress', SKY, WHITE, 'lean', 2]],
};
const PAINT: Record<Theme, [V3, V3]> = { garden: [[0.32, 0.42, 0.33], [0.3, 0.29, 0.25]], shore: [[0.36, 0.46, 0.52], [0.5, 0.4, 0.26]], gentlemen: [[0.2, 0.1, 0.045], [0.07, 0.13, 0.08]], evening: [[0.05, 0.07, 0.14], [0.05, 0.05, 0.055]], gifts: [[0.5, 0.46, 0.37], [0.24, 0.22, 0.19]] };
/** narrative's words (content/window_displays.json, brand.b_alderman); prices are period estimates */
const CARDS: Record<Theme, [string, string]> = { garden: ['COTTON SUNDRESS', '$32'], shore: ['HALTER TOP', '$14'], gentlemen: ['SUMMER SUIT', '$95'], evening: ['LONG DRESS', 'INQUIRE'], gifts: ['GIFTS', 'THIRD FLOOR'] };

/** pen strokes for prices (the kit's cut letters have no numerals): x 0..1, y 0..1.6 */
const PEN: Record<string, [number, number][][]> = {
  $: [[[1, 1.3], [0.75, 1.5], [0.25, 1.5], [0, 1.2], [0.2, 0.9], [0.8, 0.7], [1, 0.4], [0.75, 0.1], [0.25, 0.1], [0, 0.3]], [[0.5, 1.75], [0.5, -0.15]]],
  '0': [[[0.3, 0], [0, 0.4], [0, 1.2], [0.3, 1.6], [0.7, 1.6], [1, 1.2], [1, 0.4], [0.7, 0], [0.3, 0]]], '1': [[[0.2, 1.25], [0.55, 1.6], [0.55, 0]]], '2': [[[0, 1.25], [0.25, 1.6], [0.75, 1.6], [1, 1.2], [0, 0], [1, 0]]],
  '3': [[[0, 1.6], [1, 1.6], [0.45, 0.95], [0.85, 0.85], [1, 0.45], [0.7, 0], [0.25, 0], [0, 0.25]]], '4': [[[0.75, 0], [0.75, 1.6], [0, 0.5], [1, 0.5]]], '5': [[[0.95, 1.6], [0.1, 1.6], [0, 0.9], [0.65, 1], [1, 0.6], [0.8, 0.1], [0.3, 0], [0, 0.2]]], '7': [[[0, 1.6], [1, 1.6], [0.35, 0]]], '8': [[[0.5, 0.85], [0.05, 1.2], [0.25, 1.6], [0.75, 1.6], [0.95, 1.2], [0.5, 0.85], [0, 0.4], [0.25, 0], [0.75, 0], [1, 0.4], [0.5, 0.85]]], '9': [[[1, 1], [0.7, 0.7], [0.25, 0.75], [0, 1.15], [0.25, 1.6], [0.75, 1.6], [1, 1.2], [0.8, 0.3], [0.4, 0]]],
};
export function pen(k: Kit, text: string, c: number, y: number, z: number, h: number, m: MatKey = 'globe') {
  const q = h / 1.6, adv = 1.45 * q, x0 = c - (text.length * adv - 0.45 * q) / 2, r = 0.09 * h;
  [...text].forEach((ch, i) => { for (const line of PEN[ch] ?? []) for (let j = 0; j + 1 < line.length; j++) { const a = [x0 + i * adv + line[j][0] * q, y + line[j][1] * q], b = [x0 + i * adv + line[j + 1][0] * q, y + line[j + 1][1] * q], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = ((b[0] - a[0]) / l) * r * 0.5, uy = ((b[1] - a[1]) / l) * r * 0.5; k.poly(m, [[a[0] - ux + uy, a[1] - uy - ux, z], [b[0] + ux + uy, b[1] + uy - ux, z], [b[0] + ux - uy, b[1] + uy + ux, z], [a[0] - ux - uy, a[1] - uy + ux, z]], [0, 0, 1]); } });
}

export interface Show { k: Kit; s0: number; s1: number; y0: number; y1: number; /** just behind the glass, and the back wall (both negative) */ d0: number; d1: number; lod: 0 | 1 | 2; pick: number }

export function showWindow(g: Show) {
  if (g.lod === 2) return;
  const { k, s0, s1, y0, y1, d0, d1: back, pick } = g, theme = THEMES[pick % THEMES.length], fine = g.lod === 0, w = s1 - s0, f0 = y0 + 0.4, top = Math.min(y1, y0 + 3.3), [wall, floor] = PAINT[theme], st = new Stagecraft(k, { s0, s1, y0, y1: top, d0, d1: back });
  const S = (u: number) => s0 + w * u, D = (v: number) => d0 + (back - d0) * v, N = fine ? 20 : 10;
  const flat = (a: number, b: number, u: number, v: number, c: V3, z: number) => st.face([[a, u, z], [b, u, z], [b, v, z], [a, v, z]], [0, 0, 1], c);
  const ball = (c: V3, r: number, col: V3, sq = 1) => st.surf(N, fine ? 8 : 5, (u, v) => { const a = u * 6.2832, p = v * Math.PI; return [c[0] + Math.sin(a) * Math.sin(p) * r, c[1] - Math.cos(p) * r * sq, c[2] + Math.cos(a) * Math.sin(p) * r]; }, col, { closed: true });
  const cast = CAST[theme].map(([u, v, turn, outfit, a, b, pose, fin, print]): Figure => ({ s: S(u), y: f0, d: D(v), turn, outfit, a, b, print, finish: FINISH[fin], pose, fine, hat: outfit === 'sundress' ? SAND : undefined }));
  const posts: Post[] = cast.map((m) => ({ x: m.s, z: m.d, r: 0.17, y0: m.y, y1: m.y + 1.7 })); st.posts.push(...posts);
  cast.forEach((m, i) => { const sd = i % 2 ? -1 : 1; st.spots.push({ p: [Math.min(s1 - 0.2, Math.max(s0 + 0.2, m.s + sd * 0.8)), top - 0.15, d0 - 0.22], to: [m.s, m.y + 1.1, m.d], e: 6.5 }); });
  st.spots.push({ p: [S(0.86), top - 0.15, d0 - 0.45], to: [S(0.84), f0 + 0.5, D(0.55)], e: 4 }, { p: [S(0.12), top - 0.15, d0 - 0.45], to: [S(0.14), f0 + 1.3, back], e: 2.6 });
  for (const u of [0.18, 0.5, 0.82]) st.spots.push({ p: [S(u), top - 0.12, d0 - 0.5], to: [S(u), f0 + 1.35, back], e: theme === 'evening' ? 3 : 4.5 }); st.fill = theme === 'evening' ? 0.22 : 0.36; // a wash over the back wall, and the floor's own bounce

  // the box, and over it a cream pelmet that hides the cans
  const nx = fine ? 18 : 8, ny = fine ? 10 : 5, nz = fine ? 7 : 3, h = top - y0;
  st.sheet([s0, y0, back], [w, 0, 0], [0, h, 0], nx, ny, theme === 'shore' ? (_u, v): V3 => (v < 0.36 ? [0.09, 0.24, 0.3] : [0.3 + 0.25 * (1 - v), 0.44, 0.55]) : wall);
  st.sheet([s0, y0, d0], [0, 0, back - d0], [0, h, 0], 2, 3, mul(wall, 0.9)); st.sheet([s1, y0, back], [0, 0, d0 - back], [0, h, 0], 2, 3, mul(wall, 0.9)); st.sheet([s0, f0, d0], [w, 0, 0], [0, 0, back - d0], nx, nz, floor);
  st.face([[s0, y0, d0], [s1, y0, d0], [s1, f0, d0], [s0, f0, d0]], [0, 0, 1], mul(CREAM, 0.6)); st.face([[s0, top, d0], [s0, top, back], [s1, top, back], [s1, top, d0]], [0, -1, 0], [0.09, 0.085, 0.08]);
  k.lit('globe', [[s0, top - 0.1, d0 - 0.005], [s1, top - 0.1, d0 - 0.005], [s1, y1, d0 - 0.005], [s0, y1, d0 - 0.005]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [0.34, 0.34, 0.2, 0.2].map((q) => mul(CREAM, q)));

  if (theme === 'garden') { // white trellis, two clipped trees in tubs, a white iron chair's worth of nothing: the dresses are the flowers
    for (let i = 0; i <= (fine ? 12 : 8); i++) flat(S(i / (fine ? 12 : 8)) - 0.02, S(i / (fine ? 12 : 8)) + 0.02, f0, top - 0.3, WHITE, back + 0.04); for (let j = 1; j < 7; j++) flat(s0, s1, f0 + j * 0.42 - 0.02, f0 + j * 0.42 + 0.02, WHITE, back + 0.035);
    for (const [u, r] of [[0.08, 0.27], [0.9, 0.33]]) { const x = S(u), z = D(0.62); st.block(x - 0.22, x + 0.22, f0, f0 + 0.42, z - 0.22, z + 0.22, WHITE); st.tube([[x, f0 + 0.42, z], [x, f0 + 1.1, z]], [0.022, 0.018], TAN, 5); ball([x, f0 + 1.1 + r, z], r, LEAF); if (fine) ball([x, f0 + 1.75 + r, z], r * 0.6, LEAF); }
  } else if (theme === 'shore') { // a canvas umbrella laid on the sand, hat boxes, a rope
    const c: V3 = [S(0.82), f0 + 0.5, D(0.55)], R = 0.78; st.surf(fine ? 32 : 16, 2, (u, v) => { const a = u * 6.2832, r = R * v; return [c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r * 0.92 + 0.2, c[2] + 0.42 * (1 - v * v)]; }, (i) => (Math.floor(i / (fine ? 4 : 2)) % 2 ? CORAL : WHITE), { closed: true, both: true });
    for (let i = 0; i < 2; i++) { const x = S(0.4), z = D(0.72), r = 0.24 - i * 0.05, y = f0 + i * 0.24; st.tube([[x, y, z], [x, y + 0.22, z], [x, y + 0.24, z], [x, y + 0.24, z]], [r, r, r * 1.03, 0.001], i ? WHITE : GREEN, N); }
  } else if (theme === 'gentlemen') { // panelling, a leather chair, two suitcases
    for (let i = 0; i < 5; i++) { const a = S((i + 0.12) / 5), b = S((i + 0.88) / 5); for (const [u, v] of [[f0 + 0.2, f0 + 0.85], [f0 + 1.05, top - 0.35]]) { flat(a, b, u, v, mul(wall, 1.45), back + 0.012); flat(a + 0.05, b - 0.05, u + 0.05, v - 0.05, mul(wall, 0.85), back + 0.018); } }
    const x = S(0.82), z = D(0.5); st.block(x - 0.36, x + 0.36, f0 + 0.16, f0 + 0.44, z - 0.34, z + 0.34, TAN, 0.4); st.block(x - 0.4, x + 0.4, f0 + 0.16, f0 + 0.98, z - 0.46, z - 0.3, TAN, 0.4); for (const q of [-1, 1]) st.block(x + q * 0.44 - 0.08, x + q * 0.44 + 0.08, f0 + 0.1, f0 + 0.64, z - 0.42, z + 0.34, TAN, 0.4);
    const a = S(0.07); st.block(a, a + 0.66, f0, f0 + 0.46, D(0.6) - 0.2, D(0.6), GREEN, 0.35); st.block(a + 0.1, a + 0.56, f0 + 0.46, f0 + 0.8, D(0.6) - 0.18, D(0.6) - 0.02, GREEN, 0.35); for (const q of [0.18, 0.44]) flat(a + q, a + q + 0.035, f0, f0 + 0.46, BRASS, D(0.6) + 0.004);
  } else if (theme === 'evening') { // night blue drape, a pair of columns, a bowl of white flowers
    st.surf(fine ? 90 : 36, 3, (u, v) => [s0 + w * u, y0 + h * v, back + 0.08 + Math.cos(u * 14 * 6.2832) * 0.05], wall);
    for (const [u, y] of [[0.1, 1.15], [0.86, 0.95]]) { const x = S(u), z = D(0.6); st.block(x - 0.22, x + 0.22, f0, f0 + 0.1, z - 0.22, z + 0.22, WHITE); st.tube([[x, f0 + 0.1, z], [x, f0 + y, z]], [0.16, 0.14], WHITE, N); st.block(x - 0.2, x + 0.2, f0 + y, f0 + y + 0.08, z - 0.2, z + 0.2, WHITE); if (u > 0.5) { st.tube([[x, f0 + y + 0.08, z], [x, f0 + y + 0.26, z]], [0.07, 0.17], BRASS, N, { gloss: 1 }); for (let i = 0; i < 7; i++) { const t = i * 2.4; ball([x + Math.sin(t) * 0.13 * (i > 0 ? 1 : 0), f0 + y + 0.32 + (i % 3) * 0.05, z + Math.cos(t) * 0.12], 0.075, WHITE); } } }
  } else { // the store's own boxes, dark green with a cream ribbon, stacked like a town
    st.spots.push({ p: [S(0.55), top - 0.12, d0 - 0.2], to: [S(0.7), f0 + 0.4, D(0.45)], e: 9 });
    [[0.52, 0.5, 0.42], [0.62, 0.8, 0.3], [0.72, 0.36, 0.55], [0.82, 1.1, 0.4], [0.93, 0.6, 0.5], [0.08, 0.7, 0.45]].forEach(([u, hh, v], i) => { const x = S(u), q = 0.23, z = D(v); let y = f0; for (let b = hh; b > 0.12; b *= 0.55) { const e = q * Math.min(1, 0.55 + b * 0.5), t = b * 0.55; st.block(x - e, x + e, y, y + t, z - e, z + e, i % 2 ? CREAM : GREEN); flat(x - 0.025, x + 0.025, y, y + t, i % 2 ? GREEN : CREAM, z + e + 0.004); y += t; } });
  }
  cast.forEach((m, i) => mannequin(st, m, posts[i]));
  // the card on its little easel by the glass
  const [goods, price] = CARDS[theme], cw = 0.62, ch = 0.42, cs = pick % 2 ? s0 + 0.2 : s1 - 0.2 - cw, cz = d0 - 0.14; { const plate = (e: number, z: number, c: V3) => k.lit('globe', [[cs - e, f0 + 0.12 - e, z], [cs + cw + e, f0 + 0.12 - e, z], [cs + cw + e, f0 + 0.12 + ch + e, z], [cs - e, f0 + 0.12 + ch + e, z]], [0, 0, 0, 0].map(() => [0, 0, 1] as V3), [0.8, 0.8, 0.95, 0.95].map((q) => mul(c, q))); plate(0.02, cz - 0.004, BRASS); plate(0, cz, CREAM); } // (lit by the glass, not by the cans)
  k.col = INK; k.grime = 1; letters(k, 'globe', goods, cs + cw / 2, f0 + 0.4, cz + 0.002, Math.min(0.07, 0.5 / goods.length), 0.002, 2, 0.1); if (price[0] === '$') pen(k, price, cs + cw / 2, f0 + 0.2, cz + 0.002, 0.13); else letters(k, 'globe', price, cs + cw / 2, f0 + 0.24, cz + 0.002, 0.055, 0.002, 2, 0.1); k.col = null;
}

/** The Fifth Avenue lobby through the doors: a hall lined with gray and red-veined marble, a bright leaf ceiling, lamps along both walls, a desk, and
 *  at the far end the metal relief under its own light (the tower with beams behind it, after the Landmarks report's description; the drawing is ours) */
export function lobby(k: Kit, c: number, hw: number, y1: number, d0: number, lod: 0 | 1 | 2) {
  if (lod === 2) return;
  const s0 = c - hw + 0.02, s1 = c + hw - 0.02, back = d0 - 15, w = s1 - s0, MARB: V3 = [0.36, 0.3, 0.27], RED: V3 = [0.24, 0.1, 0.075], ALU: V3 = [0.6, 0.6, 0.57], st = new Stagecraft(k, { s0, s1, y0: 0, y1, d0, d1: back }), n = lod ? 10 : 18; st.fill = 0.34;
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) st.spots.push({ p: [c + q * (hw - 0.5), 1.2, d0 - 2 - i * 3.6], to: [c + q * 0.4, y1, d0 - 2 - i * 3.6], e: 5 }, { p: [c, y1 - 0.1, d0 - 2 - i * 3.6], to: [c + q * hw * 0.6, 0, d0 - 2 - i * 3.6], e: 9 });
  st.spots.push({ p: [c, 0.4, back + 2.4], to: [c, 2.6, back], e: 9 }, { p: [c, y1 - 0.1, back + 2.6], to: [c, 1.8, back], e: 9 });
  const side = (u: number, v: number): V3 => (v < 0.16 ? RED : Math.floor(u * 9) % 2 ? MARB : mul(MARB, 1.18));
  st.sheet([s0, 0.03, d0], [0, 0, back - d0], [0, y1 - 0.03, 0], n * 2, 6, side); st.sheet([s1, 0.03, back], [0, 0, d0 - back], [0, y1 - 0.03, 0], n * 2, 6, side);
  st.sheet([s0, 0.03, d0], [w, 0, 0], [0, 0, back - d0], 6, n * 2, (u, v) => (Math.abs(u - 0.5) > 0.36 ? RED : Math.floor(v * 12) % 2 ? [0.3, 0.27, 0.23] : [0.22, 0.19, 0.17]));
  st.sheet([s0, y1, back], [w, 0, 0], [0, 0, d0 - back], 4, n, [0.5, 0.36, 0.13]); st.sheet([s0, 0.03, back], [w, 0, 0], [0, y1 - 0.03, 0], n, n, mul(MARB, 0.85));
  // the relief: beams, then the stepped tower over them
  const flat = (a: number, b: number, u: number, v: number, col: V3, z: number) => st.face([[a, u, z], [b, u, z], [b, v, z], [a, v, z]], [0, 0, 1], col, 0.5), z = back + 0.02, by = y1 - 0.9;
  flat(c - 1.35, c + 1.35, 0.95, y1 - 0.25, mul(ALU, 0.5), z); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.27, b = a + 0.12, r = Math.min(1.3 / Math.max(0.001, Math.abs(Math.sin(a))), (y1 - 0.3 - 1.3) / Math.max(0.05, Math.cos(a))); st.face([[c, 1.3, z + 0.01], [c + Math.sin(b) * r, 1.3 + Math.cos(b) * r, z + 0.01], [c + Math.sin(a) * r, 1.3 + Math.cos(a) * r, z + 0.01]], [0, 0, 1], BRASS, 0.6); }
  for (const [q, u, v] of [[0.62, 1.05, 1.5], [0.44, 1.5, 1.9], [0.3, 1.9, by - 0.3], [0.17, by - 0.3, by], [0.05, by, y1 - 0.4]]) flat(c - q, c + q, u, v, ALU, z + 0.03); for (const q of [-0.18, 0, 0.18]) flat(c + q - 0.025, c + q + 0.025, 1.9, by - 0.35, mul(ALU, 0.3), z + 0.035);
  st.block(c - 0.95, c + 0.95, 0.03, 1.0, back + 1.0, back + 1.5, RED, 0.4); st.block(c - 1.0, c + 1.0, 1.0, 1.06, back + 0.95, back + 1.55, INK, 0.6);
  // lamps down both walls
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const x = c + q * (hw - 0.1), zz = d0 - 2 - i * 3.6; k.lit('globe', q < 0 ? [[x, 2.2, zz + 0.11], [x, 2.2, zz - 0.11], [x, 2.85, zz - 0.11], [x, 2.85, zz + 0.11]] : [[x, 2.2, zz - 0.11], [x, 2.2, zz + 0.11], [x, 2.85, zz + 0.11], [x, 2.85, zz - 0.11]], [0, 0, 0, 0].map(() => [-q, 0, 0.3] as V3), [0, 0, 0, 0].map(() => [1.3, 1.08, 0.74] as V3)); }
}
