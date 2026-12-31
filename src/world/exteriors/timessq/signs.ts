/**
 * The great signs of Times Square in July 1974, each in the place and size dated photographs of 1973 and 1974 show (docs/research/buildings/timessq.md),
 * with narrative's names and lines (content/signs_times_square.json: spectaculars, northOf43rd, realHouses). Painted sheet metal, tubes and lamps in the
 * kit's 'globe' and 'roofkit': no light objects and no material of their own. Every lit field reports itself to the light bake through glow().
 * Letters are drawn fresh; no real mark, poster or face is copied.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { flat, flood, lamp, oval, turn } from '../midtown42/boards';
import { frame, word } from '../midtown42/giants';
import { strokeWidth } from '../herald/strokes';
import { bulbWord, faceWidth, ink, neon, wear, writes, type FaceName } from '../midtown42/lettering';
import { board as plate } from '../midtown42/shadows';
import { arcades, backRoom, littleMidnight, row3910, tallHeel } from './trade';
import { arcade, arms, automat, blindArches, cornerSouth, cornerWest, lastCorner, lastCornerNorth, oldThree, oneBay, quoins, saleHouse, stepped, upstairs } from './west46';
import { cone, tipper, trousers } from './tipper';
import { arches, longSide, movieBox, showroomFront, strand, strandNorth, upright } from './north';
import { boot, bridgeOut, easel, elevators } from './art';
import { halfPastVeal, looseLaces, mattress, underTheWall } from './shops';
import { blade, bulbs, glow, marquee, say, TUBE, type Lod, type P2, type V3 } from '../midtown42/theater';

const G: MatKey = 'globe', R: MatKey = 'roofkit';
/** the letter boards' second line is for eyes that can read it: Low sees them from a street away */
const lines = (lod: Lod, ...l: string[]) => (lod === 2 ? l.slice(0, 1) : l);
const WHITE: V3 = [0.86, 0.85, 0.8], CREAM: V3 = [0.8, 0.74, 0.6], BLACK: V3 = [0.02, 0.02, 0.022], IRON: V3 = [0.075, 0.07, 0.065], RED: V3 = [0.5, 0.03, 0.025], ROSE: V3 = [1.4, 0.42, 0.5], AMBER: V3 = [1.45, 0.66, 0.16];
type Draw = (k: Kit, L: number, lod: Lod, t: FacadeTools) => void;
interface Sign { id: string; group: string; game: number; name: string; a: P2; b: P2; y: [number, number]; draw: Draw; /** where the house stands on a slope: the sidewalk the sign is measured from */ seat?: P2[] }

/** a board under lamps on arms: everything painted on it takes their light, a pool under each, dim between them and far from them, one lamp in fifteen out.
 *  [from, to, foot, head, distance from the wall]; `below`: the lamps stand at its foot */
let cell = 2.4, far = false;
const lit = (draw: Draw, box: (L: number) => [number, number, number, number, number], below = false, worn?: V3, /** a tall board: lamps at its head and its foot */ both = false): Draw => (k, L, lod, t) => { const [x0, x1, y0, y1, d] = box(L), F = flood(x0, x1, y0, y1, below, rnd), E = both ? flood(x0, x1, y0, y1, !below, rnd) : null;
  cell = lod === 2 ? 6 : 1.25; lamp.at = E ? (s, y) => Math.min(2.05, F.at(s, y) + E.at(s, y) - 0.3) : F.at; try { draw(k, L, lod, t); if (worn) wear(k, x0, x1, y0, y1, d + 0.012, worn, lod); } finally { lamp.at = null; } arms(k, F, below ? y0 : y1, below, d, lod); if (E) arms(k, E, below ? y1 : y0, !below, d, lod); };
/** a painted or lit field with its emitter */
const field = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, c: V3, lit: number) => { k.uvMap = () => [0, 0]; const n = Math.max(1, Math.round((x1 - x0) / (lamp.at ? cell : 6))), m = Math.max(1, Math.round((y1 - y0) / (lamp.at ? cell : 5))); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, p = y0 + ((y1 - y0) * j) / m, q = y0 + ((y1 - y0) * (j + 1)) / m, v = 1; flat(k, 0, 0, [[a, p], [b, p], [b, q], [a, q]], d, [c[0] * v, c[1] * v, c[2] * v]); } k.uvMap = null; glow(k, [(x0 + x1) / 2, (y0 + y1) / 2, d + 0.1], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 1], c.map((q) => q + 0.03) as V3, lit, true); };
const rim = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, w: number, c: V3) => { paint(c, 1); for (const [a, b, p, q] of [[x0, x1, y0, y0 + w], [x0, x1, y1 - w, y1], [x0, x0 + w, y0, y1], [x1 - w, x1, y0, y1]]) if (far) k.wall(R, a, b, p, q, d + 0.16); else k.box(R, a, b, p, q, d, d + 0.18, ['back'], 1, 0.85); };
/** a line of letters: painted, or tubes (their light is the ink) */
const line = (k: Kit, t: string, s: number, y: number, h: number, room: number, face: FaceName, c: V3, lod: Lod, d = 0.12, shade?: V3) => (lod === 2 && h < 1.3 ? undefined : ink(k, t, s, y, d, h, room, { face, ink: c, shade }, lod)); // (Low, a street away: a line under 1.3 m can't be read and isn't drawn)
const tubes = (k: Kit, t: string, s: number, y: number, h: number, room: number, c: V3, lod: Lod, face: FaceName = 'script', d = 0.22, dead = -1) => { if (lod < 2 || h > 1.24) neon(k, t, s, y, d, h, room, face, c, lod, 0.08, dead); glow(k, [s, y + h / 2, d + 0.1], [room / 2, 0, 0], [0, h / 2, 0], [0, 0, 1], c, 1.1); };
/** a thing cut out of paint: [color, outline in a square of 2 x 2] one over the other */
const thing = (k: Kit, x: number, y: number, u: number, d: number, parts: [V3, P2[]][]) => { k.uvMap = () => [0, 0]; parts.forEach(([c, p], i) => flat(k, x, y, p.map(([a, b]) => [a * u, b * u] as P2), d + i * 0.02, c)); k.uvMap = null; };
/** a run of tube round a rectangle, `n` lines one inside the other */
const ring = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, c: V3, lod: Lod, n = 2, gap = 0.16) => { k.uvMap = () => [0, 0]; paint(c, 1); for (let i = 0; i < (lod === 2 ? 1 : n); i++) { const o = i * gap, w = lod === 2 ? 0.12 : 0.055; for (const [a, b, p, q] of [[x0 + o, x1 - o, y0 + o, y0 + o + w], [x0 + o, x1 - o, y1 - o - w, y1 - o], [x0 + o, x0 + o + w, y0 + o, y1 - o], [x1 - o - w, x1 - o, y0 + o, y1 - o]]) k.wall(G, a, b, p, q, d); } k.uvMap = null; paint(null, 1); for (const y of [y0, y1]) glow(k, [(x0 + x1) / 2, y, d + 0.1], [(x1 - x0) / 2, 0, 0], [0, 0.15, 0], [0, 0, 1], c, 1); };
/** open steel lattice between two heights */
const lattice = (k: Kit, x0: number, x1: number, y0: number, y1: number, d: number, lod: Lod) => { paint(IRON, 1); const n = Math.max(1, Math.round((x1 - x0) / 5)), m = Math.max(1, Math.round((y1 - y0) / 5)), X = (i: number) => x0 + ((x1 - x0) * i) / n, Y = (j: number) => y0 + ((y1 - y0) * j) / m; for (let i = 0; i <= n; i++) k.bar(R, [X(i), y0, d], [X(i), y1, d], 0.26); for (let j = 0; j <= m; j++) k.bar(R, [x0, Y(j), d], [x1, Y(j), d], 0.2); if (lod < 2) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.bar(R, (i + j) % 2 ? [X(i), Y(j), d] : [X(i + 1), Y(j), d], (i + j) % 2 ? [X(i + 1), Y(j + 1), d] : [X(i), Y(j + 1), d], 0.12); };

/** the island's south end: one white board over the whole wall above the shop, a painted landscape at its left, dark red script (color photograph, August 1974) */
const showroom: Draw = (k, L, lod) => {
  const a = 0.2, b = L - 0.2, e = a + 5.4, c = (e + b) / 2, W = b - e; field(k, a, b, 4.4, 13.2, 0.4, WHITE, 0.7);
  // one small island, late in the day
  const P = (p: P2[], q: V3, i: number) => { k.uvMap = () => [0, 0]; flat(k, a + 0.2, 4.6, p, 0.42 + i * 0.012, q); k.uvMap = null; }, band = (y0: number, y1: number, q: V3) => { for (let i = 0; i < 2; i++) P([[i * 2.5, y0], [(i + 1) * 2.5, y0], [(i + 1) * 2.5, y1], [i * 2.5, y1]], q, 1); }; band(0, 2.2, [0.06, 0.2, 0.26]); band(2.2, 3.5, [0.1, 0.3, 0.36]); band(3.5, 5, [0.74, 0.44, 0.2]); band(5, 6.6, [0.62, 0.5, 0.36]); band(6.6, 8.4, [0.34, 0.46, 0.55]);
  P(oval(3.7, 4.1, 0.6, 0.6, lod === 2 ? 8 : 18), [0.9, 0.7, 0.3], 2); P([[0, 3.5], [1.6, 3.5], [1.2, 3.9], [0.5, 4.15], [0, 4]], [0.24, 0.24, 0.3], 2); P([[0.7, 1.7], [4.4, 1.7], [3.9, 2.25], [2.7, 2.55], [1.4, 2.35]], [0.62, 0.5, 0.28], 3); P([[2.3, 2.4], [2.55, 2.4], [2.95, 4.4], [3.15, 6], [2.98, 6], [2.7, 4.4]], [0.2, 0.11, 0.06], 4);
  if (lod < 2) for (const [t, l] of [[0.1, 1.5], [0.75, 1.25], [1.6, 1.1], [2.5, 1.35], [3.2, 1.6], [-0.45, 1.35]] as P2[]) P(turn([[0, 0], [l * 0.4, 0.02], [l, -0.35], [l * 0.6, 0.2], [l * 0.25, 0.22]], 3.06, 6, t), [0.05, 0.16 + 0.05 * Math.abs(Math.cos(t)), 0.06], 5); else P(oval(3.06, 6, 1.3, 0.5, 8), [0.05, 0.17, 0.06], 5); rim(k, a, b, 4.4, 13.2, 0.3, 0.2, IRON); line(k, 'Castaway', c, 9.6, 3, W - 0.8, 'script', [0.5, 0.02, 0.02], lod, 0.46); line(k, 'CONVERTIBLES', c, 8.2, 1, W * 0.7, 'gothic', BLACK, lod, 0.46); line(k, 'COMPANY NEVER LEAVES', c, 4.9, 0.7, W * 0.7, 'gothic', [0.3, 0.02, 0.02], lod, 0.46);
  k.uvMap = () => [0, 0]; const F = (p: P2[], q: V3, e: number) => flat(k, c, 6.6, p, 0.44 + e * 0.02, q); F([[-3.2, -0.7], [3.2, -0.7], [3.2, 0.2], [-3.2, 0.2]], [0.5, 0.26, 0.08], 0); F([[-3.7, -0.8], [-3.1, -0.8], [-3.1, 0.7], [-3.7, 0.7]], [0.42, 0.2, 0.06], 1); F([[3.1, -0.8], [3.7, -0.8], [3.7, 0.7], [3.1, 0.7]], [0.42, 0.2, 0.06], 1); F([[-3.1, 0.2], [3.1, 0.2], [2.9, 1.1], [-2.9, 1.1]], [0.45, 0.22, 0.07], 1); F([[-2.4, 0.15], [1.9, 0.15], [1.6, 0.55], [0.4, 0.75], [-1.9, 0.5]], [0.15, 0.25, 0.42], 2); k.uvMap = null; // (someone asleep under a blanket)
  ring(k, a - 0.05, b + 0.05, 4.25, 13.35, 0.62, TUBE.red, lod, 3, 0.17);
};
/** 1600 Broadway's narrow end, the landmark of the view: cola on the wall, whisky over the roof, four capitals round it */
const stack: Draw = (k, L, lod) => {
  const a = 9, b = L - 9, c = L / 2, W = b - a; lattice(k, 5, L - 5, 34, 56, -0.7, lod); if (lod < 2) lattice(k, 5, L - 5, 34, 56, -5, lod);
  field(k, a, b, 18.2, 35.4, 0.4, RED, 0.9); rim(k, a, b, 18.2, 35.4, 0.3, 0.3, [0.5, 0.48, 0.45]); // cream capitals; no thermometer by August 1974 (color photograph, research 2)
  tubes(k, 'Cola', c - 1.2, 28.6, 5.2, W - 5, [1.2, 1.16, 1.06], lod, 'show', 0.55); tubes(k, 'Coma', c + 1.2, 22.9, 5.2, W - 4, [1.2, 1.16, 1.06], lod, 'show', 0.55); line(k, 'WAKE UP LATER', c, 20.6, 1.1, W - 3, 'gothic', CREAM, lod, 0.5);
  field(k, a, b, 36.5, 50.5, 0.4, [0.1, 0.13, 0.17], 0.4); if (lod < 2) { paint([0.05, 0.06, 0.08], 1); for (let i = 1; i < 12; i++) { const x = a + (W * i) / 12; k.wall(R, x - 0.03, x + 0.03, 36.5, 50.5, 0.43); } } rim(k, a, b, 36.5, 50.5, 0.3, 0.3, [0.4, 0.4, 0.4]); writes(0, 0.55, () => tubes(k, "Seagrump's", c, 44, 4.8, W - 1.2, AMBER, lod, 'script', 0.6)); writes(0.55, 1, () => tubes(k, 'Canadian', c, 38.8, 4.6, W - 2, AMBER, lod, 'script', 0.6)); line(k, 'NORTH OF SORRY', c, 37.2, 1.1, W - 2, 'gothic', BLACK, lod, 0.5); for (const y of [36.9, 50.1]) bulbs(k, a + 0.4, b - 0.4, y, 0.6, lod ? 0.8 : 0.55, 0.12, lod);
  const x0 = a - 4.6, x1 = b + 4.6; paint(BLACK, 1); k.box(R, x0, x1, 51, 57.6, -0.5, 0.3, [], 1, 0.9); [...'MONO'].forEach((q, i) => tubes(k, q, x0 + ((i + 0.5) * (x1 - x0)) / 4, 51.9, 4.8, 6, [1.15, 1.13, 1.08], lod, 'slab', 0.4)); for (const s of [x0, b + 0.5]) { paint(BLACK, 1); k.box(R, s, s + 4.1, 33.5, 51, -0.4, 0.3, [], 1, 0.9); [...'MONO'].forEach((q, i) => tubes(k, q, s + 2.05, 46.9 - i * 4.25, 3.4, 3.5, [1.15, 1.13, 1.08], lod, 'slab', 0.4)); }
};
/** Broadway, W 45th to 46th: one film on a board as long as the block, the painters' scaffold still hanging at its end */
const bridge: Draw = (k, L, lod) => {
  const y0 = 8, y1 = 22.6; paint(IRON, 1); k.box(R, 0, L, y0 - 0.5, y1 + 0.5, 0.1, 0.9, ['back'], 1, 0.8); { const E = easel(k, 0.2, L - 0.2, y0, y1, 0.95, lod); bridgeOut(E); E.weather(); } glow(k, [L / 2, (y0 + y1) / 2, 1.05], [L / 2 - 0.2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 1], [0.62, 0.3, 0.1], 0.8, true);
  // the painters' plank on its ropes
  paint([0.2, 0.13, 0.07], 1); k.box(R, L - 9, L - 3.4, y0 + 4.2, y0 + 4.45, 1.3, 2.0, []); paint(IRON, 1); for (const s of [L - 8.7, L - 3.7]) k.bar(R, [s, y0 + 4.4, 1.65], [s, y1 + 0.6, 1.2], 0.05);
};
/** its W 45th Street end: an undercover policeman, gray beard, glasses, in black and white */
const badge: Draw = (k, L, lod) => { const x1 = L - 0.3, x0 = Math.max(0.3, L - 11); { const E = easel(k, x0, x1, 8, 22.6, 0.5, lod); boot(E); E.weather(); } rim(k, x0, x1, 8, 22.6, 0.4, 0.25, IRON); glow(k, [(x0 + x1) / 2, 15.3, 0.6], [(x1 - x0) / 2, 0, 0], [0, 7.3, 0], [0, 0, 1], [0.4, 0.4, 0.41], 0.7, true); };
/** the two old marquees under the great board */
const marquees: Draw = (k, L, lod, t) => {
  marquee(k, { s0: 3, s1: 15, out: 3.4, nose: 12, y: 3.7, board: 1.7, lines: lines(lod, 'FLEA MARKET', 'OPEN DAILY. NOBODY\'S WARRANTY'), blind: 2, name: '', tube: TUBE.white, enamel: [0.3, 0.3, 0.29], trim: [0.4, 0.4, 0.38], bright: 0.7, under: 1.6, face: 1 }, lod, t);
  // pennants on a string along its front (photograph, August 1974)
  if (lod < 2) for (let i = 0; i < 24; i++) { const s = 3.1 + i * 0.5, sag = (u: number) => 7.1 - 0.35 * Math.sin((((u - 3) / 6) % 1) * Math.PI), c: V3 = [[0.5, 0.05, 0.04], [0.08, 0.14, 0.4], [0.62, 0.5, 0.08], [0.62, 0.6, 0.55]][i % 4] as V3; paint(IRON, 1); k.bar(R, [s - 0.1, sag(s - 0.1), 3.5], [s + 0.4, sag(s + 0.4), 3.5], 0.012); paint(c, 1); const p: V3[] = [[s, sag(s), 3.5], [s + 0.15, sag(s) - 0.42, 3.53], [s + 0.3, sag(s + 0.3), 3.5]]; k.poly(R, p, [0, 0, 1]); k.poly(R, [...p].reverse(), [0, 0, -1]); }
  marquee(k, { s0: L - 14, s1: L - 1.2, out: 4.2, nose: 12.8, y: 3.8, board: 2.3, lines: lines(lod, 'FIVE BOWS OF THE MANTIS', 'HE BOWS. YOU FALL.'), blind: 2, name: 'VICTORIA', tube: TUBE.red, enamel: [0.12, 0.02, 0.02], trim: [0.4, 0.38, 0.3], bright: 3.2, under: 3.4, face: 1.5 }, lod, t);
};
const state: Draw = (k, L, lod, t) => { marquee(k, { s0: L - 33, s1: L - 12, out: 4.6, nose: 21, y: 4.1, board: 2.7, lines: lines(lod, 'THE LONG INVOICE', 'FORTY A DAY'), blind: 0, name: 'STATE', tube: TUBE.gold, enamel: [0.36, 0.05, 0.1], trim: [0.5, 0.4, 0.12], bright: 3.6, under: 3.4, face: 1.5 }, lod, t);
  // the two houses in one: panels of orange, violet and yellow at the ends of the front board, a big 1 and a big 2 (color photograph, August 1973)
  k.uvMap = () => [0, 0]; for (const [s, w, c, q] of [[L - 32.84, 1.05, [1.25, 0.4, 0.04], ''], [L - 31.79, 1.4, [0.42, 0.08, 0.75], '1'], [L - 14.61, 1.4, [1.2, 0.86, 0.08], '2'], [L - 13.21, 1.05, [0.42, 0.08, 0.75], '']] as [number, number, V3, string][]) { paint(c, 1); k.wall(G, s, s + w - 0.04, 4.46, 7.12, 4.64); glow(k, [s + w / 2, 5.8, 4.7], [w / 2, 0, 0], [0, 1.3, 0], [0, 0, 1], c, 1.1); if (q && lod < 2) { ink(k, q, s + w / 2, 4.85, 4.67, 1.9, 1.15, { face: 'slab', ink: q === '1' ? [1.1, 1.05, 0.95] : [0.3, 0.02, 0.05] }, lod); k.uvMap = () => [0, 0]; } } k.uvMap = null; };
/** 1600 Broadway's Seventh Avenue side: an upright clothing sign in neon, and the long name of the trade over the shops (color photograph, 1974) */
const clothing: Draw = (k, L, lod) => { blade(k, { s: 4.2, y0: 7, y1: 21, d0: 0.4, d1: 2.3, text: 'CLOTHING', tube: TUBE.red, enamel: [0.03, 0.05, 0.14], trim: [0.4, 0.38, 0.32], top: 'step' }, lod); if (lod < 2) { neon(k, 'Suits', 12.5, 6.7, 0.5, 1.7, 7, 'script', TUBE.blue, lod, 0.12); neon(k, 'SLACKS', 21.5, 6.9, 0.5, 1.15, 7, 'deco', TUBE.green, lod, 0.12); } for (const [s, c] of [[12.5, TUBE.blue], [21.5, TUBE.green]] as [number, V3][]) glow(k, [s, 7.5, 0.6], [3.2, 0, 0], [0, 0.6, 0], [0, 0, 1], c, 1); void L; };
/** the island's shops. On Seventh from the south: dance hall in green and red neon, arcade in red with running lamps, cameras in yellow, black and red, shoes in pink, a pale green board (photograph, October 1973); names of the kind only. `order`: the kinds from left to right, -1 leaves a bay free */
const islandShops = (order: number[]): Draw => (k, L, lod) => { if (lod === 2) return; const n = order.length, w = L / n; order.forEach((q, i) => { const a = i * w + 0.2, b = (i + 1) * w - 0.2, c = (a + b) / 2, m = w / 2 - 0.4; if (q < 0) return; const black = (hue: V3) => { paint(hue, 1); k.box(R, a, b, 3.6, 5.05, 0, 0.45, ['back'], 1, 0.8); }, light = (hue: V3) => glow(k, [c, 4.3, 0.6], [m, 0, 0], [0, 0.55, 0], [0, 0, 1], hue, 1);
    if (q === 0) { black([0.02, 0.05, 0.03]); neon(k, 'DANCING', c, 3.85, 0.5, 0.95, b - a - 1.2, 'deco', TUBE.green, lod, 0.05); ring(k, a + 0.08, b - 0.08, 3.66, 4.99, 0.5, TUBE.red, lod, 1); light(TUBE.green); }
    else if (q === 1) { black([0.1, 0.01, 0.012]); neon(k, 'ARCADE', c, 3.88, 0.5, 0.95, b - a - 1.2, 'block', TUBE.red, lod, 0.05); for (const y of [3.68, 4.97]) bulbs(k, a + 0.1, b - 0.1, y, 0.48, lod ? 0.4 : 0.24, 0.06, lod); light(TUBE.red); }
    else if (q === 2) { const z = (b - a) / 3; ([['FILM', [1.3, 0.9, 0.1], BLACK], ['CAMERAS', [0.02, 0.02, 0.024], [1.2, 0.85, 0.15]], ['REPAIR', [1.25, 0.12, 0.06], CREAM]] as [string, V3, V3][]).forEach(([t, C, p], j) => { k.uvMap = () => [0, 0]; paint(C, 1); k.wall(G, a + j * z + 0.05, a + (j + 1) * z - 0.05, 3.65, 5.0, 0.5); k.uvMap = null; ink(k, t, a + (j + 0.5) * z, 4.02, 0.53, 0.6, z - 0.3, { face: 'block', ink: p }, lod); if (j !== 1) glow(k, [a + (j + 0.5) * z, 4.3, 0.55], [z / 2 - 0.1, 0, 0], [0, 0.6, 0], [0, 0, 1], C, 1); }); }
    else if (q === 3) { k.uvMap = () => [0, 0]; paint([1.25, 0.42, 0.62], 0.9); k.wall(G, a, b, 3.65, 5.0, 0.5); k.uvMap = null; ink(k, 'Shoes', c, 3.8, 0.53, 1.05, b - a - 1.6, { face: 'script', ink: [0.06, 0.012, 0.03] }, lod); light([1.25, 0.42, 0.62]); }
    else { k.uvMap = () => [0, 0]; paint([0.62, 1.1, 0.72], 1); k.wall(G, a, b, 3.75, 4.85, 0.5); k.uvMap = null; ink(k, 'LUNCHEONETTE', c, 3.98, 0.52, 0.62, b - a - 0.5, { face: 'deco', ink: [0.02, 0.12, 0.05] }, lod); light([0.62, 1.1, 0.72]); } }); };
/** W 46th, over the shoe store: rose script, a bottle and a saucer glass on an open frame */
const champagne: Draw = (k, L, lod) => {
  lattice(k, 0, L, 15.5, 36, -0.4, lod); tubes(k, 'Gold', L * 0.42, 30, 4.4, L * 0.8, ROSE, lod); tubes(k, 'Squeal', L * 0.52, 25.2, 4.4, L * 0.95, ROSE, lod);
  k.uvMap = () => [0, 0]; const n = lod === 2 ? 10 : 22; flat(k, L * 0.2, 21.2, oval(0, 0, 1.9, 1.5, n).filter(([, v]) => v <= 0.3), 0.3, [1.0, 0.72, 0.3]); flat(k, L * 0.2, 18, [[-0.12, 0], [0.12, 0], [0.12, 2], [-0.12, 2]], 0.3, WHITE); flat(k, L * 0.72, 21, [[-3, -0.9], [0.8, -0.9], [1.2, -0.5], [3, -0.35], [3, 0.35], [1.2, 0.5], [0.8, 0.9], [-3, 0.9]], 0.3, [0.05, 0.22, 0.09]); flat(k, L * 0.72, 21, [[-1.8, -0.8], [0.2, -0.8], [0.2, 0.8], [-1.8, 0.8]], 0.32, [0.7, 0.6, 0.35]); k.uvMap = null; bulbWord(k, 'ALMOST FRENCH', L / 2, 16.4, 0.3, 1.1, L - 1, [1.3, 0.7, 0.6], lod);
};
/** the watchmaker's lamp field, white rim, a clock */
const clock: Draw = (k, L, lod) => { field(k, 0.1, L - 0.1, 7.2, 19.5, 0.5, [0.012, 0.013, 0.015], 0.05); rim(k, 0, L, 7.1, 19.6, 0.5, 0.42, WHITE); k.uvMap = (s, y) => [((s - 0.7) / (L - 1.4)) * 56, 4000 + ((y - 13.1) / 5.7) * 40]; paint([1, 1, 1], 1); k.wall(G, 0.7, L - 0.7, 13.1, 18.8, 0.56); k.uvMap = null; glow(k, [L / 2, 16, 0.6], [L / 2 - 0.8, 0, 0], [0, 2.8, 0], [0, 0, 1], AMBER, 0.45); /* pictures in orange lamps */ bulbWord(k, '8:19', L / 2, 10.9, 0.7, 1.7, L - 1.8, [1.5, 0.62, 0.3], lod); tubes(k, 'TARDEX', L / 2, 8.9, 1.35, L - 1.8, [1.05, 0.95, 0.75], lod, 'deco', 0.7); if (lod < 2) line(k, 'LATE, BUT EXACTLY', L / 2, 7.9, 0.6, L - 1.8, 'gothic', CREAM, lod, 0.7); };
/** 1515 Broadway's roof: capitals 6 m high */
const grudges = (seen: boolean): Draw => (k, L, lod) => { if (lod === 2 && !seen) return; if (lod < 2) lattice(k, 2, L - 2, 205, 206.4, 0, lod); word(k, "GRUDGE'S", L / 2, 206.4, 6.1, L - 5, [0.7, 0.68, 0.62], [1.3, 1.22, 1.05], 0.24, lod); glow(k, [L / 2, 209.4, 0.2], [L / 2 - 2, 0, 0], [0, 3, 0], [0, 0, 1], [1.2, 1.1, 0.95], 1); };
/** W 47th, a record: a guitarist bent over his guitar, his face behind his hair */
const record: Draw = (k, L, lod) => {
  { const E = easel(k, 0.3, L - 0.3, 9.5, 29.5, 0.5, lod); elevators(E); E.weather(); } rim(k, 0.2, L - 0.2, 9.4, 29.6, 0.4, 0.25, [0.5, 0.5, 0.48]); glow(k, [L / 2, 19.5, 0.6], [L / 2 - 0.3, 0, 0], [0, 10, 0], [0, 0, 1], [0.34, 0.26, 0.3], 0.7, true);
};
/** beside the Victoria: white on black, an unamused sheep */
const sheep: Draw = (k, L, lod) => { lattice(k, 0.6, L - 0.6, 12.2, 26, 0, lod); field(k, 0.4, L - 0.4, 15.6, 27, 0.4, BLACK, 0.1); rim(k, 0.3, L - 0.3, 15.5, 27.1, 0.3, 0.2, IRON); k.uvMap = () => [0, 0]; const m = L / 2, n = lod === 2 ? 5 : 20, F = (p: P2[], c: V3, e: number) => flat(k, m, 22.6, p, 0.45 + e * 0.02, c); for (let i = 0; i < 9; i += lod === 2 ? 2 : 1) F(oval(Math.cos(i * 0.7) * 2, Math.sin(i * 0.7) * 1.7 + 0.4, 1, 1, n), WHITE, 1); F(oval(0, 0, 2.2, 1.9, n), WHITE, 2); F(oval(0, -0.4, 1.15, 1.7, n), [0.12, 0.11, 0.1], 3); for (const q of [-1, 1]) { F(oval(q * 0.45, 0.2, 0.26, 0.13, n), WHITE, 4); F(oval(q * 0.45, 0.16, 0.1, 0.1, 8), BLACK, 5); F(oval(q * 1.6, 0.35, 0.65, 0.24, n), [0.12, 0.11, 0.1], 2); } k.uvMap = null; line(k, 'SHEEP BOARD OF AMERICA', m, 17.9, 1.5, L - 2, 'gothic', WHITE, lod, 0.6); line(k, 'IT ITCHES BECAUSE IT CARES', m, 16.4, 0.95, L - 2, 'gothic', WHITE, lod, 0.6); };
const embassy: Draw = (k, _L, lod, t) => { marquee(k, { s0: 0.3, s1: 7.2, out: 3.4, nose: 6.9, y: 3.7, board: 1.9, lines: lod === 2 ? [] : ['SEVEN SLOW PUNCHES', 'CRANE OWES TIGER'], blind: 0, name: 'EMBASSY', tube: TUBE.white, enamel: [0.5, 0.49, 0.46], trim: [0.4, 0.4, 0.38], bright: 2.8, under: 3.4, face: 1.5 }, lod, t); };
/** two narrow painted boards, five storeys high, on the actors' union's house */
const tall = (x: number, words: string[], c: V3, pen: V3, foot: typeof cone, face: FaceName, low: V3): Draw => (k, _L, lod) => { field(k, x, x + 4, 12, 34, 0.4, c, 0.35); rim(k, x, x + 4, 12, 34, 0.35, 0.18, IRON); if (lod < 2) words.forEach((w, i) => ink(k, w, x + 2, 31 - i * 2.1, 0.5, i ? 1.35 : 1.6, 3.4, { face, ink: pen, low: low, shade: [c[0] * 0.35, c[1] * 0.35, c[2] * 0.35] }, lod)); foot(k, x, 12.4, 0.46, lod); };
const palace: Draw = (k, L, lod, t) => { marquee(k, { s0: 0.6, s1: L - 0.6, out: 3.8, nose: L - 1.2, y: 3.8, board: 1.9, lines: lines(lod, 'BIG TIPPER'), blind: 0, name: 'PALACE', tube: TUBE.gold, enamel: [0.2, 0.13, 0.03], trim: [0.42, 0.34, 0.16], bright: 3.6, under: 3.4, face: 1.5 }, lod, t); };
const bigTipper: Draw = (k, L, lod) => { tipper(k, 0.5, L - 0.5, 9.5, 30, 0.4, lod); rim(k, 0.4, L - 0.4, 9.4, 30.1, 0.35, 0.2, [0.4, 0.33, 0.15]); glow(k, [L / 2, 19.7, 0.5], [L / 2 - 0.5, 0, 0], [0, 10.2, 0], [0, 0, 1], [0.6, 0.2, 0.09], 0.5, true); };
/** Howard Yawnson's at the corner of W 46th: tomato and cream */
const yawnsonBand = (k: Kit, a: number, b: number, lod: Lod) => { field(k, a, b, 4.4, 6.25, 0.6, [0.03, 0.085, 0.06], 0.1); rim(k, a, b, 4.4, 6.25, 0.5, 0.1, RED); tubes(k, "HOWARD YAWNSON'S", (a + b) / 2, 5.0, 1.05, b - a - 1, [1.45, 0.3, 0.1], lod, 'chrome', 0.7); if (lod < 2) line(k, 'ONE FLAVOR, MANY COLORS', (a + b) / 2, 4.56, 0.32, b - a - 3, 'gothic', CREAM, lod, 0.68); };
const yawnson: Draw = (k, L, lod) => yawnsonBand(k, 0.4, L + 0.5, lod);
const yawnsonWest: Draw = (k, L, lod) => yawnsonBand(k, -0.45, L - 3.7, lod);

/** 1514-1530 Broadway after two color photographs of 1974 and 1975 from W 44th Street (vintag.es, 'Times Square, 1974' and '1975') and research 1's of spring 1975
 *  (997.json): the store's name again and again in red tubes, a clock inside its last letter at the north end, half of the script line dark, the Criterion's marquee under it toward W 45th, a band of running lamps along the top, on the roof a gin bottle
 *  pouring into a glass and a smoker as high as six storeys. */
const criterion: Draw = (k, _L, lod, t) => marquee(k, { s0: 9.5, s1: 22.5, out: 4.6, nose: 13, y: 3.9, board: 3, lines: lines(lod, 'WILLA STORM COLLECTS', 'THE BLOCK CALLED. SHE PICKED UP.'), blind: 0, name: 'CRITERION', tube: TUBE.red, enamel: [0.42, 0.41, 0.38], trim: [0.3, 0.3, 0.29], bright: 4, under: 3.4, face: 1.5 }, lod, t);
const LAMP: V3 = [2.3, 1.2, 0.5];
const store: Draw = (k, L, lod) => {
  const N = 'BLAND', h = 4.7, w = (q: string) => faceWidth('gothic', q, h), z = Math.min(1.12, 16 / w(N)), q = Math.max(z, 0.62), x = 9.4 + (w('BLAN') + w('D') * 0.5 - w(N) / 2) * z, y = 8.9 + h / 2, u = (z / q) * 1.25; tubes(k, N, 9.4, 8.9, h, 16, TUBE.red, lod, 'gothic', 0.3);
  // the clock in the D: twelve past four, whatever the hour
  if (lod < 2) { const F = (p: P2[], c: V3, e: number) => { k.uvMap = () => [0, 0]; flat(k, x, y, p.map(([a, b]): P2 => [a * u, b * u]), 0.34 + e * 0.015, c); k.uvMap = null; }; F(oval(0, 0, 0.62, 0.62, 20), [0.95, 0.92, 0.8], 0); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, c = Math.cos(a), q = Math.sin(a); F([[c * 0.46 - q * 0.02, q * 0.46 + c * 0.02], [c * 0.46 + q * 0.02, q * 0.46 - c * 0.02], [c * 0.57 + q * 0.02, q * 0.57 - c * 0.02], [c * 0.57 - q * 0.02, q * 0.57 + c * 0.02]], BLACK, 1); } F(turn([[-0.035, -0.08], [0.035, -0.08], [0.03, 0.5], [-0.03, 0.5]], 0, 0, -1.26), BLACK, 2); F(turn([[-0.045, -0.06], [0.045, -0.06], [0.04, 0.33], [-0.04, 0.33]], 0, 0, -2.2), BLACK, 2); }
  // the script lights word by word, stands, goes dark, the last word last (pictures of one spring show it with one word and with all: research 2, TIMES_SQUARE_SIGNS_1972_1976.md)
  const c1 = 29.8, words = ['Two', 'pairs', 'one', 'regret'], g = 2, ws = words.map((q) => faceWidth('script', q, g)), gap = 0.7, all = ws.reduce((n, q) => n + q, 0) + gap * 3, m = Math.min(1, 16.5 / all); tubes(k, "BLAND'S", c1, 10.1, 2.8, 13.5, TUBE.red, lod, 'gothic', 0.3); { let x = c1 - (all * m) / 2; words.forEach((q, i) => { writes(i / 4, i / 4, () => tubes(k, q, x + (ws[i] * m) / 2, 7.2, g, ws[i] * m, [1.3, 0.62, 0.72], lod, 'script', 0.3), i === 3); x += (ws[i] + gap) * m; }); }
  // the upright board: tomorrow's weather in lamps, the slogan, the name
  const a = 41.1, b = 48.3, c = (a + b) / 2, ICE: V3 = [0.75, 1.15, 1.15]; field(k, a, b, 6.1, 14.1, 0.35, [0.13, 0.012, 0.012], 0.35); rim(k, a, b, 6.1, 14.1, 0.3, 0.12, [0.16, 0.02, 0.02]); k.uvMap = () => [0, 0]; flat(k, 0, 0, [[a + 0.35, 11.75], [b - 0.35, 11.75], [b - 0.35, 13.45], [a + 0.35, 13.45]], 0.37, BLACK); k.uvMap = null; if (lod < 2) line(k, "TOMORROW'S WEATHER", c, 13.5, 0.42, 5.6, 'gothic', TUBE.red, lod, 0.42); bulbWord(k, 'HOT', c, 12, 0.4, 1.2, 5.8, LAMP, lod);
  if (lod < 2) tubes(k, 'One regret', c, 9.6, 1.9, 6, ICE, lod, 'script', 0.45); tubes(k, 'ANY SEASON AT', c, 8.75, 0.62, 5.8, ICE, lod, 'gothic', 0.45); if (lod < 2) tubes(k, "BLAND'S", c, 7.3, 1.25, 5.8, TUBE.red, lod, 'gothic', 0.45); tubes(k, 'Most of the coast', c, 6.45, 0.7, 5.8, TUBE.red, lod, 'script', 0.45);
  bulbWord(k, "ONE REGRET     TWO PAIRS OF PANTS     ASK", L / 2, 15, 0.42, 2.6, L - 1, LAMP, lod, [0, 1001], 0.03, lod === 0); glow(k, [L / 2, 16.3, 0.5], [L / 2 - 1, 0, 0], [0, 1.2, 0], [0, 0, 1], LAMP, 0.4);
};
/** the cut corner at W 44th: the name, and a lit box over it */
const corner: Draw = (k, L, lod) => { tubes(k, 'BLAND', L / 2, 9.9, 3, L - 2, TUBE.red, lod, 'gothic', 0.3); tubes(k, 'CLOTHES', L / 2, 7.3, 1.8, L - 2.4, TUBE.red, lod, 'gothic', 0.3, 5); field(k, 1, L - 1, 14.9, 18.2, 0.45, [0.72, 0.8, 0.72], 0.9); rim(k, 1, L - 1, 14.9, 18.2, 0.4, 0.15, IRON); line(k, 'GRAND FINALE RADIO', L / 2, 16.4, 1.2, L - 3, 'gothic', BLACK, lod, 0.55); line(k, 'FINAL WEEK · 11TH YEAR', L / 2, 15.4, 0.65, L - 3.4, 'gothic', BLACK, lod, 0.55); };
/** the gin: a bottle of polished sheet metal tipped over its glass, nine storeys over the sidewalk */
const gin: Draw = (k, _L, lod) => {
  lattice(k, 1, 25, 18.7, 27, -0.8, lod); lattice(k, 6, 24, 27, 41, -1.4, lod); field(k, 0.8, 18.5, 20, 26.6, 0.2, [0.5, 0.49, 0.45], 0.6); rim(k, 0.8, 18.5, 20, 26.6, 0.15, 0.2, IRON); tubes(k, 'BEEFWAITER', 9.2, 22.6, 3, 16.4, [1.45, 0.3, 0.07], lod, 'slab', 0.35); line(k, 'DRY. NO, DRIER . . .', 8.6, 20.7, 1.2, 13, 'gothic', [0.5, 0.04, 0.025], lod, 0.3);
  k.uvMap = () => [0, 0]; const n = lod === 2 ? 10 : 20, t = -2.25, at = (p: P2[], c: V3, e: number) => flat(k, 14.5, 35.2, p.map(([u, v]): P2 => [u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)]), 0.7 + e * 0.05, c), SILVER: V3 = [0.62, 0.68, 0.72], PALE: V3 = [0.86, 0.9, 0.92];
  at([[-3.1, -6.5], [3.1, -6.5], [3.4, -6.1], [3.4, 1.4], [3.2, 2.6], [2.6, 3.5], [1.7, 4.1], [1.25, 4.9], [1.2, 7.4], [-1.2, 7.4], [-1.25, 4.9], [-1.7, 4.1], [-2.6, 3.5], [-3.2, 2.6], [-3.4, 1.4], [-3.4, -6.1]], SILVER, 0); at([[-3, -6.1], [-2.3, -6.1], [-2.3, 2.4], [-3, 2.4]], PALE, 1); at([[-1.45, 6.5], [1.45, 6.5], [1.45, 7.7], [-1.45, 7.7]], [0.5, 0.36, 0.12], 1); at([[-2.1, -4.9], [3, -4.9], [3, 1.1], [-2.1, 1.1]], [0.72, 0.6, 0.36], 2); at([[-1.8, -4.6], [2.7, -4.6], [2.7, -3.9], [-1.8, -3.9]], [0.55, 0.05, 0.03], 3); at([[-1.8, 0.1], [2.7, 0.1], [2.7, 0.8], [-1.8, 0.8]], [0.55, 0.05, 0.03], 3); at(oval(0.45, -1.9, 1.3, 1.5, n), [0.55, 0.05, 0.03], 3);
  const W = (p: P2[], c: V3, e: number) => flat(k, 21.8, 20.4, p, 0.7 + e * 0.05, c); W([[-2.3, 0], [2.3, 0], [2.9, 7.6], [-2.9, 7.6]], [0.42, 0.5, 0.54], 0); W([[-2.1, 0.5], [2.1, 0.5], [2.45, 5], [-2.45, 5]], PALE, 1); W([[-1.7, 3.4], [-0.1, 3.0], [0.2, 4.6], [-1.4, 4.9]], [0.6, 0.72, 0.78], 2); W([[0.4, 2.2], [1.8, 2.5], [1.6, 4], [0.2, 3.7]], [0.6, 0.72, 0.78], 2); W([[-1.5, 5], [-0.6, 5], [-1.1, 9.6], [-1.9, 9.8]], [1.0, 1.2, 1.35], 2); k.uvMap = null; glow(k, [16, 33, 1], [6, 0, 0], [0, 6, 0], [0, 0, 1], [0.6, 0.66, 0.7], 0.7, true);
};
/** the smoker, mouth in an O; a ring about once a minute, now and then only a cough */
const smoker: Draw = (k, _L, lod) => { const a = 31.5, b = 44.5, c = (a + b) / 2, y0 = 20.5, y1 = 43.5; lattice(k, a, b, 18.7, y0, -0.6, lod); paint(IRON, 1); k.box(R, a, b, y0, y1, -0.6, 0.1, [], 1, 0.8); field(k, a, b, y0, y1, 0.15, [0.085, 0.045, 0.025], 0.35); line(k, 'WINCETON', c, y1 - 3.6, 2.6, b - a - 1, 'slab', [0.72, 0.13, 0.05], lod, 0.3); line(k, 'SOMEBODY HAD TO', c, y0 + 0.7, 1.1, b - a - 2, 'gothic', CREAM, lod, 0.6);
  // (his face waits for the painter) the hand, the cigarette, and the round hole the rings of steam come out of (../nodes.ts, 'halo'): around 1974 about a thousand a day
  if (lod < 2) { const n = 28, ring = (i: number, e: number) => k.w(c, y0 + 14.6, 0.45).concat([i / n, 1000 + e]), B = k.buf('halo'), N = k.wd(0, 0, 1); for (let i = 0; i < n; i++) for (const [e, g] of [[0, 0.5], [0.5, 1]]) { const v = B.vc, q = [ring(i, e), ring(i, g), ring(i + 1, g), ring(i + 1, e)]; for (const p of q) { B.p.push(p[0], p[1], p[2]); B.n.push(...N); B.uv.push(p[3], p[4]); B.c.push(1, 1, 1); } B.idx.push(v, v + 1, v + 2, v, v + 2, v + 3, v, v + 2, v + 1, v, v + 3, v + 2); } }
  thing(k, c, y0 + 14.6, 4, 0.3, [[[0.2, 0.1, 0.05], oval(0, 0, 1, 1, 24)], [BLACK, oval(0, 0, 0.78, 0.78, 24)]]); thing(k, c, y0 + 6.4, 4.6, 0.3, [[WHITE, [[-0.35, 0.16], [0.62, 0.5], [0.57, 0.66], [-0.41, 0.32]]], [[1.1, 0.3, 0.06], [[0.62, 0.5], [0.74, 0.54], [0.69, 0.7], [0.57, 0.66]]], [[0.52, 0.31, 0.19], [[-1.1, -0.9], [-0.2, -0.9], [0.15, -0.35], [0.1, 0.1], [-0.02, 0.34], [-0.14, 0.32], [-0.12, 0.0], [-0.24, 0.02], [-0.3, 0.46], [-0.43, 0.44], [-0.44, 0.0], [-0.62, -0.1], [-0.85, -0.3]]], [[0.06, 0.13, 0.25], [[-1.25, -1.0], [-0.12, -1.0], [-0.24, -0.72], [-1.2, -0.5]]]]); };
/** the power company, on the low roof at Seventh and W 42nd: lines of lamps on black. EDISON and the lower line share a switch: every forty seconds it reads CONFUSED for five (nodes.ts, mark 3001) */
const confused: Draw = (k, L, lod) => { const y0 = 21, y1 = 29.5, c = L / 2, room = L - 2, h = 2.9, z = Math.min(1, room / strokeWidth('CONFUSED EDISON', h)), W = strokeWidth('CONFUSED EDISON', h) * z, A = strokeWidth('CONFUSED', h) * z, B = strokeWidth('EDISON', h) * z, dark: P2 = [0, 3001]; frame(k, L, 18.7, y0, y1, [0.02, 0.022, 0.028], lod);
  paint([1.5, 1.05, 0.3], 1); say(k, G, 'CONFUSED', c - W / 2 + A / 2, 25.6, 0.12, h, h * 0.13, z); say(k, G, 'EDISON', c + W / 2 - B / 2, 25.6, 0.12, h, h * 0.13, z, dark); paint([1.3, 1.25, 1.15], 1); say(k, G, 'USE LESS POWER', c, 22.3, 0.12, 2, 0.26, Math.min(1, room / strokeWidth('USE LESS POWER', 2)), dark); for (const y of [y0 + 0.45, y1 - 0.45]) bulbs(k, 0.5, L - 0.5, y, 0.12, lod ? 0.6 : 0.45, 0.1, lod); glow(k, [c, 25.3, 0.2], [room / 2, 0, 0], [0, 3, 0], [0, 0, 1], [1.45, 1.1, 0.6], 0.7); };
/** a dancing school's painted board, second floor */
const tap: Draw = (k, L, lod) => { field(k, 0, L, 5.7, 10, 0.25, [0.5, 0.46, 0.36], 0.35); rim(k, 0, L, 5.7, 10, 0.2, 0.14, IRON); if (lod < 2) line(k, 'Learn to Tap', L / 2, 8.1, 1.4, L - 1.4, 'show', [0.45, 0.05, 0.03], lod, 0.32); line(k, 'ADULT CLASSES', L / 2, 7.1, 0.6, L - 2, 'gothic', BLACK, lod, 0.32); line(k, 'DOWNSTAIRS HAS ASKED US TO STOP', L / 2, 6.1, 0.6, L - 1.4, 'gothic', BLACK, lod, 0.32); };
const BWAY: P2[] = [[-633, -1806], [-638.2, -1833.8]];
const LIST: Sign[] = [
  { id: 'ts_sign_arcades', group: 'row1970', game: 1970, name: 'Quarter Past, Movies 25¢, Tranquil Acres', a: [-623.6, -1607.8], b: [-623.6, -1622.3], y: [0, 7.3], draw: arcades },
  { id: 'ts_sign_row3910', group: 'row3910', game: 3910, name: 'The Warm Towel, The Copper Garter, The Peacock Row', a: [-557.8, -1615.9], b: [-550.2, -1588.7], y: [0, 8], draw: row3910 },
  { id: 'ts_sign_shops1440', group: 'row1440', game: 1440, name: 'Nickels & Sense, Last Gasp Cameras, Laced & Lost', a: [-589.91, -1781.75], b: [-581.91, -1733.76], y: [2.9, 6.3], draw: underTheWall },
  { id: 'ts_sign_laces_w', group: 'ts_1552', game: 920203, name: 'Loose Laces', a: [-595, -1891], b: [-595, -1882.5], y: [0.9, 4.9], draw: looseLaces },
  { id: 'ts_sign_laces_s', group: 'ts_1552', game: 920203, name: 'Loose Laces', a: [-595, -1882.5], b: [-579, -1882.5], y: [0.9, 4.9], draw: looseLaces },
  { id: 'ts_sign_mattress', group: 'ts_1568', game: 920214, name: 'Mattress Savings Bank', a: [-595, -1945.5], b: [-595, -1920], y: [1, 5.5], draw: mattress },
  { id: 'ts_sign_veal', group: 'ts_1560', game: 920204, name: 'Half Past Veal', a: [-595, -1897.4], b: [-595, -1891], y: [0.9, 11.8], draw: halfPastVeal },
  { id: 'ts_sign_corner_s', group: 'ts_w46a', game: 920209, name: 'Last Glove', a: [-681, -1882.5], b: [-650, -1882.5], y: [3.5, 14.7], draw: cornerSouth },
  { id: 'ts_sign_corner_w', group: 'ts_w46a', game: 920209, name: 'Last Glove', a: [-650, -1882.5], b: [-653.6, -1897], y: [0, 14.7], draw: cornerWest },
  { id: 'ts_sign_yawnson_w', group: 'ts_w46a', game: 920209, name: "Howard Yawnson's", a: [-650, -1882.5], b: [-653.6, -1897], y: [4.3, 6.3], draw: yawnsonWest },
  { id: 'ts_sign_sale', group: 'ts_w46b', game: 920210, name: 'Public sale; Swell, Swell, Swell', a: [-653.6, -1897], b: [-655.4, -1904], y: [0, 16.3], draw: saleHouse },
  { id: 'ts_sign_automat', group: 'ts_w46c', game: 920211, name: 'Hoarder & Hart Automat', a: [-655.4, -1904], b: [-660.4, -1924], y: [0, 14.3], draw: automat },
  { id: 'ts_sign_arcade', group: 'ts_w46e', game: 920216, name: 'Bumpers; Ferry to Nowhere', a: [-660.4, -1924], b: [-662, -1930], y: [3.8, 15.7], draw: arcade },
  { id: 'ts_sign_bellwether', group: 'ts_w46d', game: 920212, name: 'The China Swan, Heel Thyself, boards', a: [-662, -1930], b: [-666, -1945.5], y: [0, 21.1], draw: lastCorner },
  { id: 'ts_sign_bellwether_n', group: 'ts_w46d', game: 920212, name: 'Heel Thyself, boards', a: [-666, -1945.5], b: [-705, -1945.5], y: [3.7, 21.1], draw: lastCornerNorth },
  { id: 'ts_front_711', group: 'ts_711', game: 920215, name: 'Three old houses', a: [-594, -2008], b: [-594, -1993], y: [5.5, 15.3], draw: oldThree },
  { id: 'ts_front_717', group: 'ts_717', game: 920224, name: 'White tile, one bay', a: [-594, -2016], b: [-594, -2008], y: [5, 14.3], draw: oneBay },
  { id: 'ts_front_719', group: 'ts_719', game: 920225, name: 'Papaya Baron', a: [-594, -2024], b: [-594, -2016], y: [0, 11.5], draw: stepped },
  { id: 'ts_front_1580e', group: 'ts_island', game: 920219, name: 'Blind arches', a: [-625, -1990], b: [-625, -2023], y: [5.2, 13.7], draw: blindArches },
  { id: 'ts_front_1580w', group: 'ts_island', game: 920219, name: 'Blind arches', a: [-661, -2023], b: [-652, -1990], y: [5.2, 13.7], draw: blindArches },
  { id: 'ts_sign_ballroom', group: 'ts_island', game: 920219, name: 'Step on Mine Ballroom', a: [-625, -1990], b: [-625, -2023], y: [5, 12.5], draw: upstairs },
  { id: 'ts_front_strand', group: 'ts_strand', game: 920218, name: 'Marigold; My Aunt the Getaway; Flapjack Flats', a: [-670, -1963], b: [-686, -2023], y: [3.9, 28.5], draw: strand },
  { id: 'ts_front_strand_s', group: 'ts_strand', game: 920218, name: 'Pillars', a: [-715, -1963], b: [-670, -1963], y: [5.2, 17.5], draw: strandNorth },
  { id: 'ts_front_1572w', group: 'ts_north', game: 920207, name: "Blinkon, Steaks, Heavy's", a: [-652, -1990], b: [-645, -1963], y: [5.2, 17.8], draw: longSide(true) },
  { id: 'ts_front_1572e', group: 'ts_north', game: 920207, name: "Blinkon, Steaks, Heavy's", a: [-625, -1963], b: [-625, -1990], y: [5.2, 17.8], draw: longSide(false) },
  { id: 'ts_sign_castaway', group: 'ts_north', game: 920207, name: 'Castaway, upright', a: [-625, -1963], b: [-625, -1990], y: [6.2, 18.6], draw: upright },
  { id: 'ts_front_1600w', group: 'ts_1600', game: 920208, name: 'Arches', a: [-670, -2076], b: [-662, -2044], y: [27, 36.2], draw: arches },
  { id: 'ts_front_1600e', group: 'ts_1600', game: 920208, name: 'Arches', a: [-626, -2044], b: [-626, -2076], y: [27, 36.2], draw: arches },
  { id: 'ts_front_1600s', group: 'ts_1600', game: 920208, name: 'Arches', a: [-662, -2044], b: [-626, -2044], y: [27, 36.2], draw: arches },
  { id: 'ts_sign_clothing', group: 'ts_1600', game: 920208, name: 'Clothing', a: [-626, -2044], b: [-626, -2076], y: [6.5, 22], draw: clothing },
  { id: 'ts_sign_shops_e', group: 'ts_island', game: 920219, name: 'Dancing, arcade, cameras, shoes, luncheonette', a: [-625, -1990], b: [-625, -2023], y: [3.5, 5.4], draw: islandShops([0, 1, 2, 3, 4]) },
  { id: 'ts_sign_shops_w', group: 'ts_island', game: 920219, name: 'Arcade, cameras, shoes, luncheonette', a: [-661, -2023], b: [-652, -1990], y: [3.5, 5.4], draw: islandShops([4, 3, -1, 2, 1]) },
  { id: 'ts_sign_shops_n', group: 'ts_island', game: 920219, name: 'Luncheonette, shoes', a: [-625, -2023], b: [-661, -2023], y: [3.5, 5.4], draw: islandShops([4, 3, 2, -1, 1]) },
  { id: 'ts_front_1580n', group: 'ts_island', game: 920219, name: 'White wall, W 48th', a: [-625, -2023], b: [-661, -2023], y: [5.2, 13.7], draw: (k, L, lod, t) => { if (lod < 2) blindArches(k, L, lod, t); } },
  { id: 'ts_sign_solitaire', group: 'ts_island', game: 920219, name: 'Solitaire', a: [-625, -1990], b: [-625, -2023], y: [6, 12.8], draw: movieBox },
  { id: 'ts_sign_showroom', group: 'ts_north', game: 920207, name: 'Castaway showroom', a: [-645, -1963], b: [-625, -1963], y: [2.9, 4.2], draw: showroomFront },
  { id: 'ts_quoins_w', group: 'ts_1560', game: 920204, name: 'Corner stones', a: [-586, -1912], b: [-586, -1891], y: [15, 56], draw: quoins },
  { id: 'ts_quoins_s', group: 'ts_1560', game: 920204, name: 'Corner stones', a: [-586, -1891], b: [-540, -1891], y: [15, 56], draw: quoins },
  { id: 'ts_sign_heel', group: 'ts_717', game: 920224, name: 'The Tall Heel', a: [-594, -2016], b: [-594, -2008], y: [0, 9], draw: tallHeel },
  { id: 'ts_sign_midnight', group: 'ts_711', game: 920215, name: 'The Little Midnight, Sweden on Seventh', a: [-594, -2008], b: [-594, -1993], y: [0, 11.3], draw: littleMidnight },
  { id: 'ts_sign_backroom', group: 'ts_island', game: 920219, name: 'Back Room Books', a: [-661, -2023], b: [-652, -1990], y: [0, 4.6], draw: backRoom },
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
  { id: 'ts_sign_winceton', group: 'row1440', game: 1440, name: 'Winceton', a: [-589.91, -1781.75], b: [-581.91, -1733.76], y: [20.5, 43.5], draw: lit(smoker, () => [31.5, 44.5, 20.5, 43.5, 0.15], false, [0.085, 0.045, 0.025]) },
  { id: 'ts_sign_state', group: 'ts_state', game: 920201, name: 'State', a: [-594.7, -1863.6], b: [-594.7, -1803], y: [4, 7], draw: state },
  { id: 'ts_sign_gold', group: 'ts_1552', game: 920203, name: 'Gold Squeal', a: [-596, -1893], b: [-584, -1882.8], y: [15.5, 36], draw: champagne },
  { id: 'ts_sign_tardex', group: 'ts_1552', game: 920203, name: 'Tardex', a: [-595, -1891], b: [-595, -1882.5], y: [7, 19.6], draw: clock },
  ...([[[-671.9, -1726.7], [-671.9, -1778.1]], [[-705.4, -1726.7], [-671.9, -1726.7]], [[-671.9, -1778.1], [-705.4, -1778.1]], [[-705.4, -1778.1], [-705.4, -1726.7]]] as [P2, P2][]).map(([a, b], i): Sign => ({ id: `ts_sign_grudges${i}`, group: 'astor1515', game: 4256, name: "Grudge's", a, b, y: [205, 212.5], draw: grudges(i === 0 || i === 1) })),
  { id: 'ts_sign_record_w', group: 'ts_w47', game: 920206, name: 'The Glass Elevators', a: [-596, -1980], b: [-596, -1961], y: [9.5, 29.5], draw: lit(record, (L) => [0.3, L - 0.3, 9.5, 29.5, 0.5]) },
  { id: 'ts_sign_record_s', group: 'ts_w47', game: 920206, name: 'The Glass Elevators', a: [-596, -1961], b: [-577, -1961], y: [9.5, 29.5], draw: lit(record, (L) => [0.3, L - 0.3, 9.5, 29.5, 0.5]) },
  { id: 'ts_sign_sheep', group: 'ts_w46a', game: 920209, name: 'Sheep Board of America', a: [-667, -1882.5], b: [-650, -1882.5], y: [15.5, 27], draw: sheep },
  { id: 'ts_sign_yawnson', group: 'ts_w46a', game: 920209, name: "Howard Yawnson's", a: [-681, -1882.5], b: [-650, -1882.5], y: [4.3, 6.3], draw: yawnson },
  { id: 'ts_sign_embassy', group: 'ts_1560', game: 920204, name: 'Embassy', a: [-595, -1905], b: [-595, -1891], y: [3.7, 34], draw: embassy },
  { id: 'ts_sign_union1', group: 'ts_1560', game: 920204, name: 'Shrink to Fit', a: [-595, -1905], b: [-595, -1891], y: [12, 34], draw: lit(tall(1, ['SHRINK', 'TO', 'FIT.', 'THEN', 'SHRINK', 'AGAIN'], [0.5, 0.4, 0.14], [0.04, 0.07, 0.3], trousers, 'slab', [0.02, 0.03, 0.1]), () => [1, 5, 12, 34, 0.4], false, [0.5, 0.4, 0.14], true) },
  { id: 'ts_sign_union2', group: 'ts_1560', game: 920204, name: "Howard Yawnson's", a: [-595, -1905], b: [-595, -1891], y: [12, 34], draw: lit(tall(6.2, ['HOWARD', "YAWNSON'S", 'ONE', 'FLAVOR,', 'MANY', 'COLORS'], [0.56, 0.5, 0.38], [0.6, 0.05, 0.03], cone, 'show', [0.7, 0.2, 0.03]), () => [6.2, 10.2, 12, 34, 0.4], false, [0.56, 0.5, 0.38], true) },
  { id: 'ts_sign_tipper', group: 'ts_palace', game: 920205, name: 'Big Tipper', a: [-595, -1920], b: [-595, -1905], y: [9.4, 30.1], draw: lit(bigTipper, (L) => [0.5, L - 0.5, 9.5, 30, 0.44], false, undefined, true) },
  { id: 'ts_sign_palace', group: 'ts_palace', game: 920205, name: 'Palace', a: [-595, -1920], b: [-595, -1905], y: [3.8, 30], draw: palace },
];
export const SIGN_IDS: [string, string][] = LIST.map((s) => [s.group, s.id]);
/** the signs as parts of the houses they hang on: seated on the house's own ground */
export const signs = (house: (group: string) => BuildingSpec | undefined): Record<string, BuildingSpec> => Object.fromEntries(LIST.flatMap((S): [string, BuildingSpec][] => { const h = house(S.group); if (!h) return [];
  return [[S.id, { id: S.id, name: S.name, address: h.address, gameId: S.game, bbox: h.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: S.y[1], reveal: 0, seat: S.seat ?? h.seat ?? h.faces.map((f) => f.a), faces: [], keepFar: true,
    build: (k, oy, lod, t) => { begin(k, lod, t, S.game + S.id.length); const { fr, L } = t.frameFor(S.a, S.b, oy); k.f = fr; far = lod === 2; lamp.gain = 1.6; try { S.draw(k, L, lod, t); } finally { lamp.gain = 0; } far = false; k.uvMap = null; paint(null, 1); k.resetState(); }, proxy: plate(S.a, S.b, S.y[0], S.y[1]) }]]; }));
