/**
 * The great signs of Times Square in July 1974, each in the place and size dated photographs of 1973 and 1974 show (docs/research/buildings/timessq.md),
 * with narrative's names and lines (content/signs_times_square.json: spectaculars, northOf43rd, realHouses). Painted sheet metal, tubes and lamps in the
 * kit's 'globe' and 'roofkit': no light objects and no material of their own. Every lit field reports itself to the light bake through glow().
 * Letters are drawn fresh; no real mark, poster or face is copied.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { flat, lamp, oval, turn } from '../midtown42/boards';
import { frame, word } from '../midtown42/giants';
import { strokeWidth } from '../herald/strokes';
import { bulbWord, ink, neon, wear, type FaceName } from '../midtown42/lettering';
import { board as plate } from '../midtown42/shadows';
import { bulbs, glow, marquee, say, TUBE, type Lod, type P2, type V3 } from '../midtown42/theater';

const G: MatKey = 'globe', R: MatKey = 'roofkit';
const WHITE: V3 = [0.86, 0.85, 0.8], CREAM: V3 = [0.8, 0.74, 0.6], BLACK: V3 = [0.02, 0.02, 0.022], IRON: V3 = [0.075, 0.07, 0.065], RED: V3 = [0.5, 0.03, 0.025], ROSE: V3 = [1.4, 0.42, 0.5], AMBER: V3 = [1.45, 0.66, 0.16];
type Draw = (k: Kit, L: number, lod: Lod, t: FacadeTools) => void;
interface Sign { id: string; group: string; game: number; name: string; a: P2; b: P2; y: [number, number]; draw: Draw; /** where the house stands on a slope: the sidewalk the sign is measured from */ seat?: P2[] }

/** a board under lamps on arms: everything painted on it takes their light, a pool under each, dim between them and far from them, one lamp in fifteen out.
 *  [from, to, foot, head, distance from the wall]; `below`: the lamps stand at its foot */
let cell = 2.4;
const lit = (draw: Draw, box: (L: number) => [number, number, number, number, number], below = false, worn?: V3): Draw => (k, L, lod, t) => { const [x0, x1, y0, y1, d] = box(L), W = x1 - x0, n = Math.max(2, Math.round(W / 4.2)), on = Array.from({ length: n }, () => (rnd() > 0.067 ? 0.85 + rnd() * 0.3 : 0.08));
  cell = lod === 2 ? 5 : 1.9; lamp.at = (s, y) => { const v = Math.max(0, below ? y - y0 : y1 - y); let l = 0.34; for (let i = 0; i < n; i++) { const u = (s - x0 - ((i + 0.5) * W) / n) / (1.7 + v * 0.42); l += (on[i] * 0.95 * Math.exp(-u * u)) / (1 + (v / 8.5) ** 2 * 1.5); } return Math.min(1.12, l); };
  try { draw(k, L, lod, t); if (worn) wear(k, x0, x1, y0, y1, d + 0.012, worn, lod); } finally { lamp.at = null; } if (lod === 2) return; const Y = below ? y0 - 0.9 : y1 + 0.75;
  on.forEach((v, i) => { const s = x0 + ((i + 0.5) * W) / n, h = below ? Y + 0.12 : Y - 0.1, c: V3[] = [[s - 0.31, h, d + 1.9], [s + 0.31, h, d + 1.9], [s + 0.31, h, d + 2.3], [s - 0.31, h, d + 2.3]]; paint(IRON, 1); k.bar(R, [s, below ? y0 : y1, d], [s, Y, d + 2.1], 0.07); k.box(R, s - 0.36, s + 0.36, Y - 0.1, Y + 0.12, d + 1.85, d + 2.35, [below ? 'top' : 'bottom'], 1, 0.8); paint(v > 0.1 ? [1.3, 1.15, 0.9] : [0.1, 0.1, 0.1], 1); k.poly(G, below ? c.reverse() : c, [0, below ? 1 : -1, 0]); }); paint(null, 1); };
/** a painted or lit field with its emitter */
const field = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, c: V3, lit: number) => { k.uvMap = () => [0, 0]; const n = Math.max(1, Math.round((x1 - x0) / (lamp.at ? cell : 6))), m = Math.max(1, Math.round((y1 - y0) / (lamp.at ? cell : 5))); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, p = y0 + ((y1 - y0) * j) / m, q = y0 + ((y1 - y0) * (j + 1)) / m, v = 0.9 + 0.1 * Math.sin(i * 2.7 + j * 1.9 + x0); flat(k, 0, 0, [[a, p], [b, p], [b, q], [a, q]], d, [c[0] * v, c[1] * v, c[2] * v]); } k.uvMap = null; glow(k, [(x0 + x1) / 2, (y0 + y1) / 2, d + 0.1], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 1], c.map((q) => q + 0.03) as V3, lit, true); };
const rim = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, w: number, c: V3) => { paint(c, 1); for (const [a, b, p, q] of [[x0, x1, y0, y0 + w], [x0, x1, y1 - w, y1], [x0, x0 + w, y0, y1], [x1 - w, x1, y0, y1]]) k.box(R, a, b, p, q, d, d + 0.18, ['back'], 1, 0.85); };
/** a line of letters: painted, or tubes (their light is the ink) */
const line = (k: Kit, t: string, s: number, y: number, h: number, room: number, face: FaceName, c: V3, lod: Lod, d = 0.12, shade?: V3) => ink(k, t, s, y, d, h, room, { face, ink: c, shade }, lod);
const tubes = (k: Kit, t: string, s: number, y: number, h: number, room: number, c: V3, lod: Lod, face: FaceName = 'script', d = 0.22, dead = -1) => { neon(k, t, s, y, d, h, room, face, c, lod, 0.08, dead); glow(k, [s, y + h / 2, d + 0.1], [room / 2, 0, 0], [0, h / 2, 0], [0, 0, 1], c, 1.1); };
/** a thing cut out of paint: [color, outline in a square of 2 x 2] one over the other */
const thing = (k: Kit, x: number, y: number, u: number, d: number, parts: [V3, P2[]][]) => { k.uvMap = () => [0, 0]; parts.forEach(([c, p], i) => flat(k, x, y, p.map(([a, b]) => [a * u, b * u] as P2), d + i * 0.02, c)); k.uvMap = null; };
const star = (x: number, y: number, r: number): P2[] => Array.from({ length: 14 }, (_, i) => { const h = Math.PI / 2 + (i / 14) * 2 * Math.PI, q = i % 2 ? r * 0.55 : r; return [x + q * Math.cos(h), y + q * Math.sin(h)]; });
/** open steel lattice between two heights */
const lattice = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, lod: Lod) => { paint(IRON, 1); const n = Math.max(1, Math.round((x1 - x0) / 5)), m = Math.max(1, Math.round((y1 - y0) / 5)), X = (i: number) => x0 + ((x1 - x0) * i) / n, Y = (j: number) => y0 + ((y1 - y0) * j) / m; for (let i = 0; i <= n; i++) k.bar(R, [X(i), y0, d], [X(i), y1, d], 0.26); for (let j = 0; j <= m; j++) k.bar(R, [x0, Y(j), d], [x1, Y(j), d], 0.2); if (lod < 2) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.bar(R, (i + j) % 2 ? [X(i), Y(j), d] : [X(i + 1), Y(j), d], (i + j) % 2 ? [X(i + 1), Y(j + 1), d] : [X(i), Y(j + 1), d], 0.12); };

/** the island's south end: one white board over the whole wall above the shop */
const showroom: Draw = (k, L, lod) => {
  const a = 0.2, b = L - 0.2, c = L / 2, W = b - a; field(k, a, b, 4.4, 13.2, 0.4, WHITE, 0.7); rim(k, a, b, 4.4, 13.2, 0.3, 0.2, IRON); line(k, 'Castaway', c, 9.4, 3, W - 1.4, 'script', [0.5, 0.02, 0.02], lod, 0.46); line(k, 'CONVERTIBLES', c, 8.1, 1, W * 0.5, 'gothic', BLACK, lod, 0.46); line(k, 'COMPANY NEVER LEAVES', c, 4.9, 0.7, W * 0.5, 'gothic', [0.3, 0.02, 0.02], lod, 0.46);
  k.uvMap = () => [0, 0]; const F = (p: P2[], q: V3, e: number) => flat(k, c, 6.6, p, 0.44 + e * 0.02, q); F([[-3.2, -0.7], [3.2, -0.7], [3.2, 0.2], [-3.2, 0.2]], [0.5, 0.26, 0.08], 0); F([[-3.7, -0.8], [-3.1, -0.8], [-3.1, 0.7], [-3.7, 0.7]], [0.42, 0.2, 0.06], 1); F([[3.1, -0.8], [3.7, -0.8], [3.7, 0.7], [3.1, 0.7]], [0.42, 0.2, 0.06], 1); F([[-3.1, 0.2], [3.1, 0.2], [2.9, 1.1], [-2.9, 1.1]], [0.45, 0.22, 0.07], 1); F([[-2.4, 0.15], [1.9, 0.15], [1.6, 0.55], [0.4, 0.75], [-1.9, 0.5]], [0.15, 0.25, 0.42], 2); k.uvMap = null; // (someone asleep under a blanket)
};
/** 1600 Broadway's narrow end, the landmark of the view: cola on the wall, whisky over the roof, four capitals round it */
const stack: Draw = (k, L, lod) => {
  const a = 9, b = L - 9, c = L / 2, W = b - a; lattice(k, 5, L - 5, 34, 56, -0.7, lod); lattice(k, 5, L - 5, 34, 56, -5, lod);
  field(k, a, b, 14.5, 32.5, 0.4, RED, 0.9); rim(k, a, b, 14.5, 32.5, 0.3, 0.3, [0.5, 0.48, 0.45]); // cream capitals; no thermometer by August 1974 (color photograph, research 2)
  tubes(k, 'COLA', c, 25.6, 4.8, W - 2, [1.15, 1.02, 0.78], lod, 'gothic', 0.55); tubes(k, 'COMA', c, 19.9, 4.8, W - 2, [1.15, 1.02, 0.78], lod, 'gothic', 0.55); line(k, 'WAKE UP LATER', c, 18, 1.1, W - 3, 'gothic', CREAM, lod, 0.5);
  field(k, a, b, 36.5, 50.5, 0.4, [0.05, 0.075, 0.12], 0.4); rim(k, a, b, 36.5, 50.5, 0.3, 0.3, [0.4, 0.4, 0.4]); tubes(k, "Seagrump's", c, 44, 4.8, W - 1.2, AMBER, lod, 'script', 0.6); tubes(k, 'Canadian', c, 38.2, 4.6, W - 2, [1.1, 1.05, 0.95], lod, 'script', 0.6); for (const y of [36.9, 50.1]) bulbs(k, a + 0.4, b - 0.4, y, 0.6, lod ? 0.8 : 0.55, 0.12, lod);
  const x0 = a - 4.6, x1 = b + 4.6; paint(BLACK, 1); k.box(R, x0, x1, 51, 57.6, -0.5, 0.3, [], 1, 0.9); [...'MONO'].forEach((q, i) => tubes(k, q, x0 + ((i + 0.5) * (x1 - x0)) / 4, 51.9, 4.8, 6, [1.15, 1.13, 1.08], lod, 'slab', 0.4)); for (const s of [x0, b + 0.5]) { paint(BLACK, 1); k.box(R, s, s + 4.1, 33.5, 51, -0.4, 0.3, [], 1, 0.9); [...'MONO'].forEach((q, i) => tubes(k, q, s + 2.05, 46.9 - i * 4.25, 3.4, 3.5, [1.15, 1.13, 1.08], lod, 'slab', 0.4)); }
};
/** Broadway, W 45th to 46th: one film on a board as long as the block, the painters' scaffold still hanging at its end */
const bridge: Draw = (k, L, lod) => {
  const y0 = 8, y1 = 22.6, H = y1 - y0; paint(IRON, 1); k.box(R, 0, L, y0 - 0.5, y1 + 0.5, 0.1, 0.9, ['back'], 1, 0.8); field(k, 0.2, L - 0.2, y0, y1, 0.95, [0.42, 0.24, 0.13], 0.75);
  const F = (p: P2[], c: V3, e = 1) => { k.uvMap = () => [0, 0]; flat(k, 0, y0, p, 0.95 + e * 0.02, c); k.uvMap = null; };
  const strip = (lo: (u: number) => number, hi: (u: number) => number, c: V3) => { const n = Math.ceil(L / cell), m = lod === 2 ? 1 : 2; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const at = (v: number, q: number): P2 => [0.2 + (L - 0.4) * v, lo(v) + ((hi(v) - lo(v)) * q) / m]; F([at(i / n, j), at((i + 1) / n, j), at((i + 1) / n, j + 1), at(i / n, j + 1)], c); } }; // (in cells, so that it takes the lamps' light)
  strip(() => 0, (u) => 2.2 + u * 0.9, [0.05, 0.11, 0.15]); strip((u) => H * (0.62 + u * 0.1), () => H, [0.62, 0.3, 0.1]); F(oval(L * 0.14, H * 0.6, 2.6, 2.6, lod === 2 ? 12 : 28), [0.9, 0.62, 0.2], 2);
  // the bridge, walking off to the right on its own legs, cars holding on
  const S = L * 0.44, W = L * 0.52, B: V3 = [0.035, 0.05, 0.065]; F([[S, 5.2], [S + W, 7.4], [S + W, 8.1], [S, 5.9]], B, 3); for (const [u, h] of [[0.27, 13.2], [0.74, 14.2]] as P2[]) { const x = S + W * u, y = 5.4 + u * 2.3; F([[x - 0.55, y], [x + 0.55, y], [x + 0.4, h], [x - 0.4, h]], B, 4); F([[x - 0.5, y], [x + 0.6, y], [x + 2.9, 2.2], [x + 1.9, 2.1]], B, 4); F([[x - 0.6, y], [x + 0.4, y], [x - 1.3, 2.3], [x - 2.3, 2.2]], B, 4); F([[x + 1.7, 1.7], [x + 4.1, 1.9], [x + 3.9, 2.5], [x + 1.8, 2.4]], B, 4); F([[x - 2.5, 1.8], [x - 0.3, 1.8], [x - 0.6, 2.5], [x - 2.4, 2.5]], B, 4); }
  const n = lod === 2 ? 10 : 26, cab = (u: number) => { const p = [[0, 9.4], [0.27, 13.1], [0.505, 9.2], [0.74, 14.1], [1, 10.6]], i = Math.min(3, p.slice(1).findIndex(([e]) => u <= e)), [a, b] = [p[i], p[i + 1]], v = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * v - Math.sin(v * Math.PI) * 1.2; }; for (let i = 0; i < n; i++) { const u = i / n, w = (i + 1) / n; F([[S + W * u, cab(u)], [S + W * w, cab(w)], [S + W * w, cab(w) + 0.22], [S + W * u, cab(u) + 0.22]], B, 5); if (i) F([[S + W * u - 0.05, 5.8 + u * 2.2], [S + W * u + 0.05, 5.8 + u * 2.2], [S + W * u + 0.05, cab(u)], [S + W * u - 0.05, cab(u)]], B, 5); }
  for (let i = 0; i < 7; i++) { const x = S + W * (0.08 + i * 0.13), y = 5.95 + (0.08 + i * 0.13) * 2.2, c: V3 = [[0.6, 0.42, 0.05], [0.45, 0.05, 0.04], [0.6, 0.6, 0.56], [0.1, 0.2, 0.34]][i % 4] as V3; F([[x - 0.95, y], [x + 0.95, y + 0.08], [x + 0.95, y + 0.45], [x + 0.45, y + 0.5], [x + 0.2, y + 0.85], [x - 0.5, y + 0.8], [x - 0.75, y + 0.45], [x - 0.95, y + 0.42]], c, 6); }
  line(k, 'THE BRIDGE', L * 0.23, y0 + 9.2, 3.9, L * 0.4, 'block', [0.92, 0.86, 0.68], lod, 1.12, [0.16, 0.05, 0.02]); line(k, 'THAT LEFT TOWN', L * 0.23, y0 + 5.2, 3.0, L * 0.4, 'block', [0.92, 0.86, 0.68], lod, 1.12, [0.16, 0.05, 0.02]); line(k, '5:15 P.M. EVERYONE WAS ON IT.', L * 0.23, y0 + 3.1, 1.2, L * 0.38, 'gothic', [0.9, 0.72, 0.35], lod, 1.12);
  // the painters' plank on its ropes
  paint([0.2, 0.13, 0.07], 1); k.box(R, L - 9, L - 3.4, y0 + 4.2, y0 + 4.45, 1.3, 2.0, []); paint(IRON, 1); for (const s of [L - 8.7, L - 3.7]) k.bar(R, [s, y0 + 4.4, 1.65], [s, y1 + 0.6, 1.2], 0.05);
};
/** its W 45th Street end: an undercover policeman, gray beard, glasses, in black and white */
const badge: Draw = (k, L, lod) => { const x1 = L - 0.3, x0 = Math.max(0.3, L - 11); field(k, x0, x1, 8, 22.6, 0.5, [0.62, 0.62, 0.6], 0.7); rim(k, x0, x1, 8, 22.6, 0.4, 0.25, IRON); thing(k, (x0 + x1) / 2, 16.4, (x1 - x0) * 0.4, 0.55, [[BLACK, [[-0.5, 1], [0.35, 1], [0.38, 0.1], [0.45, -0.25], [1.0, -0.5], [1.12, -0.78], [1.08, -0.92], [-0.62, -0.92], [-0.6, -0.4], [-0.5, 0.1]]], [[0.2, 0.2, 0.2], [[-0.5, 1], [-0.28, 1], [-0.3, 0.1], [-0.4, -0.5], [-0.6, -0.5], [-0.5, 0.1]]], [[0.32, 0.32, 0.31], [[-0.62, -1.02], [1.1, -1.02], [1.08, -0.9], [-0.62, -0.9]]], [WHITE, star(0.02, 0.98, 0.36)], [[0.4, 0.4, 0.4], oval(0.02, 0.98, 0.14, 0.14, 12)]]); line(k, 'BADGE IN HIS BOOT', (x0 + x1) / 2, 9.6, 1.5, x1 - x0 - 0.8, 'block', BLACK, lod, 0.7); line(k, 'NOBODY AT THE STATION KNOWS HIM. GOOD.', (x0 + x1) / 2, 8.6, 0.6, x1 - x0 - 0.8, 'gothic', BLACK, lod, 0.7); };
/** the two old marquees under the great board */
const marquees: Draw = (k, L, lod, t) => {
  marquee(k, { s0: 3, s1: 15, out: 3.4, nose: 12, y: 3.7, board: 1.7, lines: ['FLEA MARKET', '60 STALLS. NOBODY\'S WARRANTY'], name: '', tube: TUBE.white, enamel: [0.3, 0.3, 0.29], trim: [0.4, 0.4, 0.38], bright: 0.5 }, lod, t);
  marquee(k, { s0: L - 14, s1: L - 1.2, out: 4.2, nose: 12.8, y: 3.8, board: 2.3, lines: ['FIVE BOWS OF THE MANTIS', 'HE BOWS. YOU FALL.'], name: 'VICTORIA', tube: TUBE.red, enamel: [0.12, 0.02, 0.02], trim: [0.4, 0.38, 0.3], bright: 1.6 }, lod, t);
};
const state: Draw = (k, L, lod, t) => marquee(k, { s0: L - 33, s1: L - 12, out: 4.6, nose: 21, y: 4.1, board: 2.7, lines: ['THE LONG INVOICE', 'FORTY A DAY. HATS EXTRA.'], name: 'STATE', tube: TUBE.gold, enamel: [0.36, 0.05, 0.1], trim: [0.5, 0.4, 0.12], bright: 1.8 }, lod, t);
/** W 46th, over the shoe store: rose script, a bottle and a saucer glass on an open frame */
const champagne: Draw = (k, L, lod) => {
  lattice(k, 0, L, 15.5, 36, -0.4, lod); tubes(k, 'Gold', L * 0.42, 30, 4.4, L * 0.8, ROSE, lod); tubes(k, 'Squeal', L * 0.52, 25.2, 4.4, L * 0.95, ROSE, lod);
  k.uvMap = () => [0, 0]; const n = lod === 2 ? 10 : 22; flat(k, L * 0.2, 21.2, oval(0, 0, 1.9, 1.5, n).filter(([, v]) => v <= 0.3), 0.3, [1.0, 0.72, 0.3]); flat(k, L * 0.2, 18, [[-0.12, 0], [0.12, 0], [0.12, 2], [-0.12, 2]], 0.3, WHITE); flat(k, L * 0.72, 21, [[-3, -0.9], [0.8, -0.9], [1.2, -0.5], [3, -0.35], [3, 0.35], [1.2, 0.5], [0.8, 0.9], [-3, 0.9]], 0.3, [0.05, 0.22, 0.09]); flat(k, L * 0.72, 21, [[-1.8, -0.8], [0.2, -0.8], [0.2, 0.8], [-1.8, 0.8]], 0.32, [0.7, 0.6, 0.35]); k.uvMap = null; bulbWord(k, 'ALMOST FRENCH', L / 2, 16.4, 0.3, 1.1, L - 1, [1.3, 0.7, 0.6], lod);
};
/** the watchmaker's lamp field, white rim, a clock eleven minutes slow */
const clock: Draw = (k, L, lod) => { field(k, 0.1, L - 0.1, 7.2, 19.5, 0.5, [0.012, 0.013, 0.015], 0.05); rim(k, 0, L, 7.1, 19.6, 0.5, 0.42, WHITE); bulbWord(k, '8:19', L / 2, 10.9, 0.7, 1.7, L - 1.8, [1.5, 0.62, 0.3], lod); tubes(k, 'TARDEX', L / 2, 8.9, 1.35, L - 1.8, [1.05, 0.95, 0.75], lod, 'deco', 0.7); if (lod < 2) line(k, 'LATE, BUT EXACTLY', L / 2, 7.9, 0.6, L - 1.8, 'gothic', CREAM, lod, 0.7); };
/** 1515 Broadway's roof: capitals 6 m high */
const grudges: Draw = (k, L, lod) => { lattice(k, 2, L - 2, 205, 206.4, 0, lod); word(k, "GRUDGE'S", L / 2, 206.4, 6.1, L - 5, [0.7, 0.68, 0.62], [1.3, 1.22, 1.05], 0.24, lod); glow(k, [L / 2, 209.4, 0.2], [L / 2 - 2, 0, 0], [0, 3, 0], [0, 0, 1], [1.2, 1.1, 0.95], 1); };
/** W 47th, a record: a guitarist bent over his guitar, his face behind his hair */
const record: Draw = (k, L, lod) => {
  const y0 = 9.5, y1 = 29.5, m = L / 2; field(k, 0.3, L - 0.3, y0, y1, 0.5, [0.02, 0.02, 0.03], 0.35); rim(k, 0.2, L - 0.2, y0 - 0.1, y1 + 0.1, 0.4, 0.25, [0.5, 0.5, 0.48]); const n = lod === 2 ? 10 : 22, WOOD: V3 = [0.5, 0.09, 0.03]; // (the guitarist waits for the painter: his guitar)
  thing(k, m - 0.6, 18.6, Math.min(L * 0.36, 5.6), 0.55, [[WOOD, turn(oval(-0.42, -0.42, 0.5, 0.42, n), 0, 0, 0)], [WOOD, oval(-0.1, -0.1, 0.36, 0.33, n)], [[0.75, 0.7, 0.6], oval(-0.25, -0.24, 0.24, 0.2, n)], [[0.1, 0.05, 0.03], [[-0.18, -0.1], [-0.1, -0.18], [0.88, 0.8], [0.8, 0.88]]], [[0.12, 0.06, 0.03], [[0.76, 0.86], [0.88, 0.74], [1.12, 0.96], [1.0, 1.1]]], [BLACK, [[-0.42, -0.3], [-0.3, -0.42], [-0.22, -0.34], [-0.34, -0.22]]]]);
  line(k, 'THE GLASS ELEVATORS', m, y1 - 2.3, 1.7, L - 1.4, 'show', [0.85, 0.82, 0.74], lod, 0.75); line(k, 'TWO FLOORS DOWN', m, y0 + 0.9, 1.6, L - 1.4, 'block', [0.85, 0.55, 0.12], lod, 0.75);
};
/** beside the Victoria: white on black, an unamused sheep */
const sheep: Draw = (k, L, lod) => { field(k, 0.4, L - 0.4, 15.6, 27, 0.4, BLACK, 0.1); rim(k, 0.3, L - 0.3, 15.5, 27.1, 0.3, 0.2, IRON); k.uvMap = () => [0, 0]; const m = L / 2, n = lod === 2 ? 10 : 20, F = (p: P2[], c: V3, e: number) => flat(k, m, 22.6, p, 0.45 + e * 0.02, c); for (let i = 0; i < 9; i++) F(oval(Math.cos(i * 0.7) * 2, Math.sin(i * 0.7) * 1.7 + 0.4, 1, 1, n), WHITE, 1); F(oval(0, 0, 2.2, 1.9, n), WHITE, 2); F(oval(0, -0.4, 1.15, 1.7, n), [0.12, 0.11, 0.1], 3); for (const q of [-1, 1]) { F(oval(q * 0.45, 0.2, 0.26, 0.13, n), WHITE, 4); F(oval(q * 0.45, 0.16, 0.1, 0.1, 8), BLACK, 5); F(oval(q * 1.6, 0.35, 0.65, 0.24, n), [0.12, 0.11, 0.1], 2); } k.uvMap = null; line(k, 'SHEEP BOARD OF AMERICA', m, 17.9, 1.5, L - 2, 'gothic', WHITE, lod, 0.6); line(k, 'IT ITCHES BECAUSE IT CARES', m, 16.4, 0.95, L - 2, 'gothic', WHITE, lod, 0.6); };
const embassy: Draw = (k, _L, lod, t) => { marquee(k, { s0: 2.2, s1: 11.8, out: 3.4, nose: 9.6, y: 3.7, board: 1.9, lines: ['SEVEN SLOW PUNCHES', 'CRANE OWES TIGER'], name: 'EMBASSY', tube: TUBE.white, enamel: [0.5, 0.49, 0.46], trim: [0.4, 0.4, 0.38], bright: 1.4 }, lod, t); for (const [s, a, c] of [[1, 'SHRINK TO FIT', [0.62, 0.52, 0.2]], [6.2, 'ONE FLAVOR, MANY COLORS', [0.6, 0.56, 0.46]]] as [number, string, V3][]) { void a; field(k, s, s + 4, 12, 34, 0.4, c, 0.4); rim(k, s, s + 4, 12, 34, 0.35, 0.18, WHITE); } };
const palace: Draw = (k, L, lod, t) => { marquee(k, { s0: 0.6, s1: L - 0.6, out: 3.8, nose: L - 1.2, y: 3.8, board: 1.9, lines: ['LORELEI'], name: 'PALACE', tube: TUBE.gold, enamel: [0.2, 0.13, 0.03], trim: [0.42, 0.34, 0.16], bright: 1.8 }, lod, t); field(k, 0.5, L - 0.5, 9.5, 30, 0.4, [0.62, 0.55, 0.42], 0.5); rim(k, 0.4, L - 0.4, 9.4, 30.1, 0.35, 0.2, [0.4, 0.33, 0.15]); line(k, 'LORELEI', L / 2, 20, 2.2, L - 1.6, 'deco', [0.3, 0.02, 0.05], lod, 0.5); line(k, 'PALACE', L / 2, 12, 1.4, L - 2, 'gothic', BLACK, lod, 0.5); };
/** Howard Yawnson's at the corner of W 46th: tomato and cream */
const yawnson: Draw = (k, L, lod) => { const a = L - 21, b = L - 0.4; field(k, a, b, 5.4, 9, 0.6, CREAM, 0.8); rim(k, a, b, 5.4, 9, 0.5, 0.18, RED); line(k, "HOWARD YAWNSON'S", (a + b) / 2, 6.9, 1.5, b - a - 1.4, 'chrome', [0.55, 0.06, 0.03], lod, 0.7); line(k, 'ONE FLAVOR, MANY COLORS', (a + b) / 2, 5.8, 0.7, b - a - 3, 'gothic', [0.55, 0.06, 0.03], lod, 0.7); };

/** 1514-1530 Broadway after two color photographs of 1974 and 1975 from W 44th Street (vintag.es, 'Times Square, 1974' and '1975'): the store's name again and
 *  again in red tubes on the tan wall, the Criterion's marquee under it toward W 45th, a band of running lamps along the top, on the roof a gin bottle
 *  pouring into a glass and a smoker as high as six storeys. */
const criterion: Draw = (k, _L, lod, t) => marquee(k, { s0: 9.5, s1: 22.5, out: 4.6, nose: 13, y: 3.9, board: 3, lines: ['WILLA STORM COLLECTS', 'THE BLOCK CALLED. SHE PICKED UP.'], name: 'CRITERION', tube: TUBE.gold, enamel: [0.42, 0.41, 0.38], trim: [0.3, 0.3, 0.29], bright: 2 }, lod, t);
const store: Draw = (k, L, lod) => {
  tubes(k, "BLAND'S", 28.5, 9.9, 3, 14, TUBE.red, lod, 'gothic', 0.3, 3); tubes(k, 'Two pairs of pants', 28.5, 7.1, 2, 15.5, TUBE.red, lod, 'script', 0.3);
  const a = 38.2, b = 45.4, c = (a + b) / 2; field(k, a, b, 6.4, 13.6, 0.35, [0.14, 0.012, 0.012], 0.4); rim(k, a, b, 6.4, 13.6, 0.3, 0.14, [0.3, 0.3, 0.28]); tubes(k, 'ONE', c, 11, 1.9, 5.6, [1.2, 1.12, 1], lod, 'gothic', 0.45); tubes(k, 'regret', c, 8.6, 2, 6, [1.2, 1.12, 1], lod, 'script', 0.45); tubes(k, 'AT BLAND\'S', c, 7, 1.1, 6.2, TUBE.red, lod, 'gothic', 0.45);
  bulbWord(k, "TWO PAIRS OF PANTS  -  ONE REGRET  -  TWO PAIRS OF PANTS", L / 2, 15.3, 0.42, 1.7, L - 2, [1.45, 0.95, 0.45], lod); glow(k, [L / 2, 16.1, 0.5], [L / 2 - 1, 0, 0], [0, 0.8, 0], [0, 0, 1], [1.45, 0.95, 0.45], 0.45);
};
/** the cut corner at W 44th: the name, and a lit box over it */
const corner: Draw = (k, L, lod) => { tubes(k, 'BLAND', L / 2, 9.9, 3, L - 2, TUBE.red, lod, 'gothic', 0.3); tubes(k, 'CLOTHES', L / 2, 7.3, 1.8, L - 2.4, TUBE.red, lod, 'gothic', 0.3, 5); field(k, 1, L - 1, 14.9, 18.2, 0.45, [0.72, 0.8, 0.72], 0.9); rim(k, 1, L - 1, 14.9, 18.2, 0.4, 0.15, IRON); line(k, 'GRAND FINALE RADIO', L / 2, 16.4, 1.2, L - 3, 'gothic', BLACK, lod, 0.55); line(k, 'FINAL WEEK · 11TH YEAR', L / 2, 15.4, 0.65, L - 3.4, 'gothic', BLACK, lod, 0.55); };
/** the gin: a bottle of polished sheet metal tipped over its glass, nine storeys over the sidewalk */
const gin: Draw = (k, _L, lod) => {
  lattice(k, 1, 25, 18.7, 27, -0.8, lod); lattice(k, 6, 24, 27, 41, -1.4, lod); field(k, 0.8, 18.5, 20, 26.6, 0.2, [0.62, 0.55, 0.42], 0.6); rim(k, 0.8, 18.5, 20, 26.6, 0.15, 0.2, IRON); tubes(k, 'BEEFWAITER', 9.2, 22.6, 3, 16.4, [1.4, 0.18, 0.08], lod, 'slab', 0.35); line(k, 'DRY. NO, DRIER', 8.6, 20.7, 1.2, 13, 'gothic', BLACK, lod, 0.3);
  k.uvMap = () => [0, 0]; const n = lod === 2 ? 10 : 20, t = -2.25, at = (p: P2[], c: V3, e: number) => flat(k, 14.5, 35.2, p.map(([u, v]): P2 => [u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)]), 0.7 + e * 0.05, c), SILVER: V3 = [0.62, 0.68, 0.72], PALE: V3 = [0.86, 0.9, 0.92];
  at([[-3.1, -6.5], [3.1, -6.5], [3.4, -6.1], [3.4, 1.4], [3.2, 2.6], [2.6, 3.5], [1.7, 4.1], [1.25, 4.9], [1.2, 7.4], [-1.2, 7.4], [-1.25, 4.9], [-1.7, 4.1], [-2.6, 3.5], [-3.2, 2.6], [-3.4, 1.4], [-3.4, -6.1]], SILVER, 0); at([[-3, -6.1], [-2.3, -6.1], [-2.3, 2.4], [-3, 2.4]], PALE, 1); at([[-1.45, 6.5], [1.45, 6.5], [1.45, 7.7], [-1.45, 7.7]], [0.5, 0.36, 0.12], 1); at([[-2.1, -4.9], [3, -4.9], [3, 1.1], [-2.1, 1.1]], [0.72, 0.6, 0.36], 2); at([[-1.8, -4.6], [2.7, -4.6], [2.7, -3.9], [-1.8, -3.9]], [0.55, 0.05, 0.03], 3); at([[-1.8, 0.1], [2.7, 0.1], [2.7, 0.8], [-1.8, 0.8]], [0.55, 0.05, 0.03], 3); at(oval(0.45, -1.9, 1.3, 1.5, n), [0.55, 0.05, 0.03], 3);
  const W = (p: P2[], c: V3, e: number) => flat(k, 21.8, 20.4, p, 0.7 + e * 0.05, c); W([[-2.3, 0], [2.3, 0], [2.9, 7.6], [-2.9, 7.6]], [0.42, 0.5, 0.54], 0); W([[-2.1, 0.5], [2.1, 0.5], [2.45, 5], [-2.45, 5]], PALE, 1); W([[-1.7, 3.4], [-0.1, 3.0], [0.2, 4.6], [-1.4, 4.9]], [0.6, 0.72, 0.78], 2); W([[0.4, 2.2], [1.8, 2.5], [1.6, 4], [0.2, 3.7]], [0.6, 0.72, 0.78], 2); W([[-1.5, 5], [-0.6, 5], [-1.1, 9.6], [-1.9, 9.8]], PALE, 2); k.uvMap = null; glow(k, [16, 33, 1], [6, 0, 0], [0, 6, 0], [0, 0, 1], [0.6, 0.66, 0.7], 0.7, true);
};
/** the smoker, mouth in an O; the machine that blew his rings has been broken for years */
const smoker: Draw = (k, _L, lod) => { const a = 31.5, b = 44.5, c = (a + b) / 2, y0 = 20.5, y1 = 43.5; lattice(k, a, b, 18.7, y0, -0.6, lod); paint(IRON, 1); k.box(R, a, b, y0, y1, -0.6, 0.1, [], 1, 0.8); field(k, a, b, y0, y1, 0.15, [0.085, 0.045, 0.025], 0.35); line(k, 'WINCETON', c, y1 - 3.6, 2.6, b - a - 1, 'slab', [0.72, 0.13, 0.05], lod, 0.3); line(k, 'SOMEBODY HAD TO', c, y0 + 0.7, 1.1, b - a - 2, 'gothic', CREAM, lod, 0.6);
  // (his face waits for the painter) the hand, the cigarette, and the round hole the rings came out of
  thing(k, c, y0 + 14.6, 4, 0.3, [[[0.2, 0.1, 0.05], oval(0, 0, 1, 1, 24)], [BLACK, oval(0, 0, 0.78, 0.78, 24)]]); thing(k, c, y0 + 6.4, 4.6, 0.3, [[WHITE, [[-0.35, 0.16], [0.62, 0.5], [0.57, 0.66], [-0.41, 0.32]]], [[1.1, 0.3, 0.06], [[0.62, 0.5], [0.74, 0.54], [0.69, 0.7], [0.57, 0.66]]], [[0.52, 0.31, 0.19], [[-1.1, -0.9], [-0.2, -0.9], [0.15, -0.35], [0.1, 0.1], [-0.02, 0.34], [-0.14, 0.32], [-0.12, 0.0], [-0.24, 0.02], [-0.3, 0.46], [-0.43, 0.44], [-0.44, 0.0], [-0.62, -0.1], [-0.85, -0.3]]], [[0.06, 0.13, 0.25], [[-1.25, -1.0], [-0.12, -1.0], [-0.24, -0.72], [-1.2, -0.5]]]]); };
/** the power company, on the low roof at Seventh and W 42nd: lines of lamps on black. EDISON and the lower line share a switch: every forty seconds it reads CONFUSED for five (nodes.ts, mark 3001) */
const confused: Draw = (k, L, lod) => { const y0 = 21, y1 = 29.5, c = L / 2, room = L - 2, h = 2.9, z = Math.min(1, room / strokeWidth('CONFUSED EDISON', h)), W = strokeWidth('CONFUSED EDISON', h) * z, A = strokeWidth('CONFUSED', h) * z, B = strokeWidth('EDISON', h) * z, dark: P2 = [0, 3001]; frame(k, L, 18.7, y0, y1, [0.02, 0.022, 0.028], lod);
  paint([1.5, 1.05, 0.3], 1); say(k, G, 'CONFUSED', c - W / 2 + A / 2, 25.6, 0.12, h, h * 0.13, z); say(k, G, 'EDISON', c + W / 2 - B / 2, 25.6, 0.12, h, h * 0.13, z, dark); paint([1.3, 1.25, 1.15], 1); say(k, G, 'USE LESS POWER', c, 22.3, 0.12, 2, 0.26, Math.min(1, room / strokeWidth('USE LESS POWER', 2)), dark); for (const y of [y0 + 0.45, y1 - 0.45]) bulbs(k, 0.5, L - 0.5, y, 0.12, lod ? 0.6 : 0.45, 0.1, lod); glow(k, [c, 25.3, 0.2], [room / 2, 0, 0], [0, 3, 0], [0, 0, 1], [1.45, 1.1, 0.6], 0.7); };
/** a dancing school's painted board, second floor */
const tap: Draw = (k, L, lod) => { field(k, 0, L, 5.7, 10, 0.25, [0.5, 0.46, 0.36], 0.35); rim(k, 0, L, 5.7, 10, 0.2, 0.14, IRON); line(k, 'Learn to Tap', L / 2, 8.1, 1.4, L - 1.4, 'show', [0.45, 0.05, 0.03], lod, 0.32); line(k, 'ADULT CLASSES', L / 2, 7.1, 0.6, L - 2, 'gothic', BLACK, lod, 0.32); line(k, 'DOWNSTAIRS HAS ASKED US TO STOP', L / 2, 6.1, 0.6, L - 1.4, 'gothic', BLACK, lod, 0.32); };
const BWAY: P2[] = [[-633, -1806], [-638.2, -1833.8]];
const LIST: Sign[] = [
  { id: 'ts_sign_confused', group: 'row1970', game: 1970, seat: [[-624, -1576]], name: 'Confused Edison', a: [-625.4, -1566.5], b: [-625.4, -1587], y: [21, 29.5], draw: confused },
  { id: 'ts_sign_tap', group: 'ts_globe', game: 920217, name: 'Learn to Tap', a: [-698, -1882.5], b: [-685, -1882.5], y: [5.7, 10], draw: tap },
  { id: 'ts_sign_north', group: 'ts_north', game: 920207, name: 'Castaway Convertibles', a: [-645, -1963], b: [-625, -1963], y: [4.4, 13.2], draw: lit(showroom, (L) => [0.2, L - 0.2, 4.4, 13.2, 0.4], false, WHITE) },
  { id: 'ts_sign_stack', group: 'ts_1600', game: 920208, name: "Cola-Coma, Seagrump's, Mono", a: [-662, -2044], b: [-626, -2044], y: [14.5, 57.6], draw: stack },
  { id: 'ts_sign_bridge', group: 'victoria1547', game: 920114, seat: BWAY, name: 'The Bridge That Left Town', a: [-633, -1803.4], b: [-643.8, -1862.9], y: [7.5, 23], draw: lit(bridge, (L) => [0.2, L - 0.2, 8, 22.6, 0.95]) },
  { id: 'ts_sign_badge', group: 'astor1537', game: 920113, seat: BWAY, name: 'Badge in His Boot', a: [-659.9, -1803.4], b: [-633, -1803.4], y: [8, 22.6], draw: lit(badge, (L) => [Math.max(0.3, L - 11), L - 0.3, 8, 22.6, 0.5]) },
  { id: 'ts_sign_marquees', group: 'victoria1547', game: 920114, seat: BWAY, name: 'Flea market, Victoria', a: [-633, -1803.4], b: [-643.8, -1862.9], y: [3.7, 6.3], draw: marquees },
  { id: 'ts_sign_criterion', group: 'row1440', game: 1440, name: 'Criterion', a: [-589.91, -1781.75], b: [-581.91, -1733.76], y: [3.9, 8], draw: criterion },
  { id: 'ts_sign_bland', group: 'row1440', game: 1440, name: 'Bland Clothes', a: [-589.91, -1781.75], b: [-581.91, -1733.76], y: [6, 17], draw: store },
  { id: 'ts_sign_bland_corner', group: 'row1440', game: 1440, name: 'Bland Clothes', a: [-581.91, -1733.76], b: [-573.86, -1723.95], y: [6, 18], draw: corner },
  { id: 'ts_sign_gin', group: 'row1440', game: 1440, name: 'Beefwaiter Gin', a: [-589.91, -1781.75], b: [-581.91, -1733.76], y: [20, 43], draw: gin },
  { id: 'ts_sign_winceton', group: 'row1440', game: 1440, name: 'Winceton', a: [-589.91, -1781.75], b: [-581.91, -1733.76], y: [20.5, 43.5], draw: lit(smoker, () => [31.5, 44.5, 20.5, 43.5, 0.15], true, [0.085, 0.045, 0.025]) },
  { id: 'ts_sign_state', group: 'ts_state', game: 920201, name: 'State', a: [-594.7, -1863.6], b: [-594.7, -1803], y: [4, 7], draw: state },
  { id: 'ts_sign_gold', group: 'ts_1552', game: 920203, name: 'Gold Squeal', a: [-596, -1893], b: [-584, -1882.8], y: [15.5, 36], draw: champagne },
  { id: 'ts_sign_tardex', group: 'ts_1552', game: 920203, name: 'Tardex', a: [-595, -1891], b: [-595, -1882.5], y: [7, 19.6], draw: clock },
  ...([[[-671.9, -1726.7], [-671.9, -1778.1]], [[-705.4, -1726.7], [-671.9, -1726.7]], [[-671.9, -1778.1], [-705.4, -1778.1]], [[-705.4, -1778.1], [-705.4, -1726.7]]] as [P2, P2][]).map(([a, b], i): Sign => ({ id: `ts_sign_grudges${i}`, group: 'astor1515', game: 4256, name: "Grudge's", a, b, y: [205, 212.5], draw: grudges })),
  { id: 'ts_sign_record_w', group: 'ts_w47', game: 920206, name: 'The Glass Elevators', a: [-596, -1980], b: [-596, -1961], y: [9.5, 29.5], draw: lit(record, (L) => [0.3, L - 0.3, 9.5, 29.5, 0.5]) },
  { id: 'ts_sign_record_s', group: 'ts_w47', game: 920206, name: 'The Glass Elevators', a: [-596, -1961], b: [-577, -1961], y: [9.5, 29.5], draw: lit(record, (L) => [0.3, L - 0.3, 9.5, 29.5, 0.5]) },
  { id: 'ts_sign_sheep', group: 'ts_w46a', game: 920209, name: 'Sheep Board of America', a: [-667, -1882.5], b: [-650, -1882.5], y: [15.5, 27], draw: sheep },
  { id: 'ts_sign_yawnson', group: 'ts_w46a', game: 920209, name: "Howard Yawnson's", a: [-681, -1882.5], b: [-650, -1882.5], y: [5, 9], draw: yawnson },
  { id: 'ts_sign_embassy', group: 'ts_1560', game: 920204, name: 'Embassy', a: [-595, -1905], b: [-595, -1891], y: [3.7, 34], draw: embassy },
  { id: 'ts_sign_palace', group: 'ts_palace', game: 920205, name: 'Palace', a: [-595, -1920], b: [-595, -1905], y: [3.8, 30], draw: palace },
];
export const SIGN_IDS: [string, string][] = LIST.map((s) => [s.group, s.id]);
/** the signs as parts of the houses they hang on: seated on the house's own ground */
export const signs = (house: (group: string) => BuildingSpec | undefined): Record<string, BuildingSpec> => Object.fromEntries(LIST.flatMap((S): [string, BuildingSpec][] => { const h = house(S.group); if (!h) return [];
  return [[S.id, { id: S.id, name: S.name, address: h.address, gameId: S.game, bbox: h.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: S.y[1], reveal: 0, seat: S.seat ?? h.seat ?? h.faces.map((f) => f.a), faces: [], keepFar: true,
    build: (k, oy, lod, t) => { begin(k, lod, t, S.game + S.id.length); const { fr, L } = t.frameFor(S.a, S.b, oy); k.f = fr; S.draw(k, L, lod, t); k.uvMap = null; paint(null, 1); k.resetState(); }, proxy: plate(S.a, S.b, S.y[0], S.y[1]) }]]; }));
