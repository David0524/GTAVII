/**
 * The trade Times Square lived from in 1974: peep arcades, an adult movie house, go-go bars, burlesque, massage up a flight of stairs. What stood where is
 * the city's own map, surveyed in June 1972 and printed in 1973 (Office of Midtown Planning and Development; timessq.json, 'trade'): books and peep shows on
 * Seventh below W 43rd, a movie house on Broadway across from it, live burlesque at Broadway and W 46th, a topless bar and a movie house on Seventh above
 * W 47th. The city shut many of them in 1973; by the year's end most were back. Names and lines are narrative's (signs_trade.json).
 * Words only: painted-out glass, drawn curtains, neon and lamps. No picture, no figure, no likeness of a body anywhere.
 */
import type { Kit, MatKey } from '../kit';
import type { FacadeTools } from '../facade';
import { paint, rnd } from '../herald/mercys';
import { lamp } from '../midtown42/boards';
import { ink, neon, type FaceName } from '../midtown42/lettering';
import { blade, bulbs, entrance, glow, marquee, shopSign, TUBE, type Lod, type P2, type V3 } from '../midtown42/theater';

const R: MatKey = 'roofkit', G: MatKey = 'globe';
/** a painted patch that takes the street's light (not its own) */
const patch = (k: Kit, p: P2[], d: number, c: V3) => { paint(c, 1); k.poly(R, p.map(([u, v]) => [u, v, d] as V3), [0, 0, 1]); };
const BLACK: V3 = [0.018, 0.017, 0.019], IRON: V3 = [0.07, 0.066, 0.06], OXBLOOD: V3 = [0.17, 0.02, 0.018], CREAM: V3 = [0.72, 0.66, 0.52], YELLOW: V3 = [0.66, 0.46, 0.06], PLUM: V3 = [0.11, 0.02, 0.07], ROSE: V3 = [1.1, 0.32, 0.42], AMBER: V3 = [1.2, 0.62, 0.2];
type Line = [text: string, foot: number, h: number, face?: FaceName, ink?: V3];
/** glass painted out from behind, brush marks and a scratch or two, with its lines on it; the sign over it lights it, most at the top */
export function painted(k: Kit, a: number, b: number, y0: number, y1: number, d: number, field: V3, lines: Line[], lod: Lod, pen: V3 = CREAM) {
  const shine = (y: number) => 0.3 + 0.62 * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) ** 1.3, n = lod === 2 ? 1 : Math.max(1, Math.round((b - a) / 0.45)), m = lod === 2 ? 1 : 3, own = lamp.at; k.uvMap = () => [0, 0];
  for (let i = 0; i < n; i++) { const v = 0.82 + rnd() * 0.36; for (let j = 0; j < m; j++) { const p = y0 + ((y1 - y0) * j) / m, q = y0 + ((y1 - y0) * (j + 1)) / m, l = v * shine((p + q) / 2); paint([field[0] * l, field[1] * l, field[2] * l], 1); k.wall(field === BLACK ? R : G, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, p, q, d); } } k.uvMap = null;
  if (lod < 2) { paint(IRON, 1); for (const [p, q, u, w] of [[a, b, y0 - 0.05, y0], [a, b, y1, y1 + 0.05], [a - 0.05, a, y0 - 0.05, y1 + 0.05], [b, b + 0.05, y0 - 0.05, y1 + 0.05]]) k.box(R, p, q, u, w, d - 0.02, d + 0.03, ['back'], 1, 0.9); }
  lamp.at = (_s, y) => shine(y); try { for (const [t, y, h, face = 'gothic', c = pen] of lines) if (lod < 2 || h > 0.75) ink(k, t, (a + b) / 2, y0 + y, d + 0.012, h, b - a - 0.2, { face, ink: c }, lod); } finally { lamp.at = own; }
}
/** curtains drawn across a window with a lamp behind them: folds, brighter in the middle; out: only cloth */
export function curtain(k: Kit, a: number, b: number, y0: number, y1: number, d: number, c: V3, on: number, lod: Lod) {
  const n = lod === 2 ? 1 : Math.max(4, Math.round((b - a) / 0.17)); k.uvMap = () => [0, 0]; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, v = (lod === 2 ? 0.7 : (i % 2 ? 0.62 : 1) * (0.55 + 0.6 * Math.sin(u * Math.PI)) * (0.9 + rnd() * 0.2)) * (on || 0.12); paint([c[0] * v, c[1] * v, c[2] * v], 1); k.wall(on ? G : R, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, y0, y1, d); } k.uvMap = null;
  if (lod < 2) { paint(IRON, 1); for (const [p, q, u, w] of [[a - 0.07, b + 0.07, y0 - 0.1, y0], [a - 0.07, b + 0.07, y1, y1 + 0.08], [a - 0.07, a, y0, y1], [b, b + 0.07, y0, y1]]) k.box(R, p, q, u, w, 0, d + 0.05, ['back'], 1, 0.9); }
  if (on) glow(k, [(a + b) / 2, (y0 + y1) / 2, d + 0.05], [(b - a) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 1], c, 0.35 * on);
}
/** a folding board on the sidewalk, lettered on both leaves */
function sandwich(k: Kit, s: number, d: number, field: V3, words: string[], lod: Lod) { if (lod === 2) return;
  const f = k.f; for (const e of [1, -1]) { k.f = { ...f, ox: f.ox + f.tx * (s + e * 0.17) + f.nx * d, oz: f.oz + f.tz * (s + e * 0.17) + f.nz * d, tx: -e * f.nx, tz: -e * f.nz, nx: e * f.tx, nz: e * f.tz }; paint(field, 1); k.poly(R, [[-0.32, 0.02, 0.05], [0.32, 0.02, 0.05], [0.32, 1.12, -0.12], [-0.32, 1.12, -0.12]], [0, 0.15, 0.98]); if (lod < 2) { const h = Math.min(0.2, 0.86 / words.length); words.forEach((t, i) => ink(k, t, 0, 0.98 - (i + 1) * h * 1.12, -0.09 + (i + 1) * h * 0.17, h * 0.8, 0.56, { face: 'gothic', ink: CREAM }, lod, R)); } } k.f = f;
}
/** handbills pasted where a hand could reach */
function bills(k: Kit, s: number, d: number, words: string[], lod: Lod) { if (lod) return; words.forEach((t, i) => { const x = s + (rnd() - 0.5) * 0.12, y = 1.05 + i * 0.34 + rnd() * 0.05, c: V3 = [[0.62, 0.58, 0.46], [0.6, 0.3, 0.36], [0.62, 0.52, 0.14]][i % 3] as V3; k.uvMap = () => [0, 0]; patch(k, [[x - 0.15, y], [x + 0.14, y + 0.01], [x + 0.15, y + 0.29], [x - 0.14, y + 0.28]], d, c); k.uvMap = null; const w = t.split(' '), m = Math.ceil(w.length / 2); [w.slice(0, m).join(' '), w.slice(m).join(' ')].forEach((q, j) => q && ink(k, q, x, y + 0.16 - j * 0.1, d + 0.004, 0.07, 0.26, { face: 'gothic', ink: BLACK }, lod, R)); }); }
/** a lamp under a lintel in color: what falls out of the doorway */
const doorway = (k: Kit, a: number, b: number, y: number, d: number, c: V3, lod: Lod) => { k.uvMap = () => [0, 0]; paint([c[0] * 0.75, c[1] * 0.75, c[2] * 0.75], 1); k.wall(G, a, b, y, y + 0.32, d); k.uvMap = null; if (lod < 2) { paint(IRON, 1); k.box(R, a - 0.05, b + 0.05, y + 0.32, y + 0.4, 0, d + 0.1, ['back']); } glow(k, [(a + b) / 2, y, d + 0.3], [(b - a) / 2, 0, 0], [0, 0, 0.3], [0, -1, 0], c, 1.4); };
/** a way in behind a heavy curtain, a lamp over it */
function curtained(k: Kit, c: number, frame: V3, lod: Lod) { paint(frame, 0.8); k.box(R, c - 0.85, c + 0.85, -0.4, 3.5, 0, 0.12, ['back'], 1, 0.8); curtain(k, c - 0.55, c + 0.55, 0.05, 2.25, 0.16, [0.6, 0.05, 0.06], 0.3, lod); doorway(k, c - 0.6, c + 0.6, 2.42, 0.18, AMBER, lod); }
/** tubes bent round a window */
const outline = (k: Kit, a: number, b: number, y0: number, y1: number, d: number, c: V3, lod: Lod = 0) => { if (lod < 2) { k.uvMap = () => [0, 0]; paint(c, 1); for (const [p, q, u, v] of [[a, b, y0, y0 + 0.035], [a, b, y1 - 0.035, y1], [a, a + 0.035, y0, y1], [b - 0.035, b, y0, y1]]) k.wall(G, p, q, u, v, d); k.uvMap = null; } glow(k, [(a + b) / 2, (y0 + y1) / 2, d + 0.05], [(b - a) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 1], c, 0.12); };
/** a movie house's doors, standing before the wall of the shops with a ticket booth between them */
function lobby(k: Kit, c: number, w: number, half: number, clad: V3, lod: Lod, t: FacadeTools) { const f = k.f; paint(BLACK, 1); k.box(R, c - half, c + half, -0.5, 4.9, 0, 0.42, ['back'], 1, 0.8); k.f = { ...f, ox: f.ox + f.nx * 0.8, oz: f.oz + f.nz * 0.8 };
  entrance(k, { s0: c - w / 2, s1: c + w / 2, top: 3.7, pairs: 2, back: 0.35, clad, metal: [0.42, 0.34, 0.14], seeds: [0, 0, 0], titles: [], over: 'ADULTS ONLY', boxOffice: true }, lod, t); k.f = f; for (const e of [-1, 1]) { paint(clad, 1); const s = c + e * (w / 2); k.box(R, Math.min(s, s + e * 0.12), Math.max(s, s + e * 0.12), -0.5, 4.0, 0.42, 0.82, ['back']); } }
type Draw = (k: Kit, L: number, lod: Lod, t: FacadeTools) => void;

/** Seventh Avenue, the two shops before W 43rd Street: the arcades. Their street doors are the house's own (at 7.24 and 13.55 m) */
export const arcades: Draw = (k, _L, lod) => {
  const d = 0.13; painted(k, 8.75, 10.5, 0.75, 3.35, d, OXBLOOD, [['ADULTS ONLY', 2.0, 0.3], ['25¢', 0.95, 0.85, 'slab', YELLOW], ['A LOOK', 0.5, 0.32]], lod); painted(k, 10.98, 12.8, 0.75, 3.35, d, BLACK, [['MOVIES', 1.85, 0.5, 'gothic', [0.6, 0.05, 0.03]], ['25¢', 0.9, 0.8, 'slab', CREAM], ['CHANGE INSIDE', 0.35, 0.26]], lod);
  outline(k, 8.85, 10.4, 0.88, 3.24, d + 0.05, TUBE.pink, lod); outline(k, 11.08, 12.7, 0.88, 3.24, d + 0.05, TUBE.red, lod); doorway(k, 7.55, 8.55, 2.72, 0.1, ROSE, lod); doorway(k, 13.05, 13.95, 2.72, 0.1, AMBER, lod);
  shopSign(k, 7.4, 10.75, 4.5, ['QUARTER PAST', 'YOU WERE NEVER HERE'], 'neon', TUBE.pink, BLACK, lod); shopSign(k, 10.85, 14.2, 4.5, ['MOVIES 25¢', 'ADULTS ONLY · CHANGE INSIDE'], 'neon', TUBE.red, [0.4, 0.38, 0.34], lod); for (const [a, b] of [[7.45, 10.7], [10.9, 14.15]]) bulbs(k, a, b, 4.62, 0.36, lod ? 0.4 : 0.24, 0.05, lod);
  bills(k, 10.87, 0.15, ['TAKE ONE. TELL NO ONE', 'FREE PASS · COSTS $2'], lod); sandwich(k, 11.6, 1.7, OXBLOOD, ['25¢', 'A LOOK', 'OPEN', '24 HOURS'], lod);
  // over them the health club that was a massage parlor in the spring
  for (const [a, b, l] of [[8.0, 9.9, 'HEALTH'], [11.4, 13.3, 'CLUB']] as [number, number, string][]) { curtain(k, a, b, 4.92, 7.05, 0.14, [0.95, 0.42, 0.3], 0.38, lod); if (lod < 2) ink(k, l, (a + b) / 2, 6.2, 0.19, 0.48, 1.7, { face: 'show', ink: CREAM }, lod); } if (lod < 2) { ink(k, 'TRANQUIL ACRES', 8.95, 5.8, 0.19, 0.24, 1.75, { face: 'gothic', ink: CREAM }, lod); ink(k, 'MEN WELCOME', 12.35, 5.8, 0.19, 0.24, 1.75, { face: 'gothic', ink: CREAM }, lod); }
};
/** Broadway between W 42nd and W 43rd, east side: a stair to a massage parlor, a go-go bar, an adult movie house */
export const row3910: Draw = (k, _L, lod, t) => {
  // up the stairs behind the door at 5.49 m: The Warm Towel, its windows on the second floor
  doorway(k, 5.0, 6.0, 2.72, 0.1, ROSE, lod); shopSign(k, 4.7, 7.9, 4.5, ['MASSAGE', 'ONE FLIGHT UP · $15 · ADULTS'], 'neon', TUBE.pink, BLACK, lod); painted(k, 6.3, 7.9, 0.75, 3.35, 0.13, PLUM, [['THE', 2.0, 0.3], ['WARM', 1.45, 0.45, 'show'], ['TOWEL', 0.9, 0.45, 'show'], ['SAUNA · WALK UP', 0.4, 0.2]], lod, [0.7, 0.4, 0.42]); outline(k, 6.4, 7.8, 0.88, 3.24, 0.18, TUBE.pink, lod);
  for (const [a, l] of [[4.75, 'MASSAGE'], [8.65, 'SAUNA']] as [number, string][]) { curtain(k, a, a + 3.1, 5.5, 7.95, 0.16, [0.95, 0.2, 0.26], 0.4, lod); neon(k, l, a + 1.55, 6.4, 0.26, 0.7, 2.8, 'gothic', TUBE.red, lod, 0.1); glow(k, [a + 1.55, 6.75, 0.3], [1.3, 0, 0], [0, 0.35, 0], [0, 0, 1], TUBE.red, 0.8); } blade(k, { s: 4.35, y0: 5.4, y1: 11.4, d0: 0.35, d1: 1.65, text: 'MASSAGE', tube: TUBE.pink, enamel: BLACK, trim: [0.35, 0.3, 0.32] }, lod);
  // The Copper Garter: black glass with one round window, padded door
  painted(k, 8.45, 11.95, 0.55, 3.4, 0.13, BLACK, [['THE COPPER GARTER', 2.35, 0.34, 'show', [0.6, 0.3, 0.12]], ['NO COVER. TWO-DRINK MINIMUM. BE NICE.', 0.2, 0.17]], lod); painted(k, 12.35, 13.75, 0.55, 3.4, 0.13, BLACK, [], lod); neon(k, 'GO-GO', 10.2, 1.25, 0.3, 0.85, 3, 'gothic', TUBE.pink, lod, 0.14); glow(k, [10.2, 1.7, 0.35], [1.3, 0, 0], [0, 0.4, 0], [0, 0, 1], TUBE.pink, 1); if (lod < 2) neon(k, 'COCKTAILS', 13.05, 1.6, 0.28, 0.42, 1.25, 'script', TUBE.blue, lod, 0.12); doorway(k, 13.9, 14.95, 2.72, 0.1, AMBER, lod);
  shopSign(k, 8.35, 15.6, 4.5, ['THE COPPER GARTER', 'GO-GO · COCKTAILS'], 'neon', TUBE.gold, BLACK, lod); bulbs(k, 8.45, 15.5, 4.62, 0.36, lod ? 0.4 : 0.24, 0.05, lod); sandwich(k, 13.4, 1.7, BLACK, ['NO COVER.', 'TWO-DRINK', 'MINIMUM.', 'BE NICE.'], lod); bills(k, 12.15, 0.15, ['MASSAGE · 1 FLIGHT UP', 'LONELY? BRING $15'], lod);
  // The Peacock Row: its doors before the wall of the shops, a ticket booth, letters in place of pictures
  const c = 19.95; lobby(k, c, 5, 3.9, PLUM, lod, t);
  painted(k, c - 3.8, c - 2.75, 0.8, 3.3, 0.46, OXBLOOD, [['OVERTIME', 1.75, 0.3], ['FOR', 1.4, 0.24], ['WANDA', 1.0, 0.3], ['$3', 0.25, 0.5, 'slab', YELLOW]], lod); painted(k, c + 2.75, c + 3.8, 0.8, 3.3, 0.46, OXBLOOD, [['THE OFFICE', 1.75, 0.3], ['CHRISTMAS', 1.35, 0.3], ['FROM', 0.7, 0.2], ['10 A.M.', 0.3, 0.3, 'gothic', YELLOW]], lod);
  marquee(k, { s0: c - 3.9, s1: c + 3.9, out: 3.1, nose: 7.8, y: 3.75, board: 2, lines: lod === 2 ? ['OVERTIME FOR WANDA'] : ['OVERTIME FOR WANDA', 'THE NAUGHTY NOTARY'], blind: 0, name: 'THE PEACOCK ROW', tube: TUBE.pink, enamel: [0.16, 0.02, 0.09], trim: [0.42, 0.34, 0.14], bright: 1.8 }, lod, t);
  if (lod < 2) sandwich(k, c + 1.9, 2.4, OXBLOOD, ['SHOW STARTS', 'NOW.', 'IT ALWAYS', 'STARTS NOW.'], lod);
};
/** 1555 Broadway: live burlesque up the stairs, a doorway all in lamps */
export const burlesque: Draw = (k, L, lod) => { const c = L / 2; curtained(k, c, OXBLOOD, lod); painted(k, 0.3, c - 0.85, 0.4, 3.5, 0.14, OXBLOOD, [['LIVE', 1.7, 0.9, 'gothic', YELLOW], ['ON STAGE', 1.0, 0.45]], lod); painted(k, c + 0.85, L - 0.3, 0.4, 3.5, 0.14, OXBLOOD, [['ONE', 2.0, 0.55], ['FLIGHT', 1.35, 0.5], ['UP', 0.6, 0.6, 'gothic', YELLOW]], lod); shopSign(k, 0.2, L - 0.2, 4.7, ['LAST GLOVE', 'LIVE ON STAGE · IT TAKES HOURS'], 'neon', TUBE.red, BLACK, lod); bulbs(k, 0.3, L - 0.3, 4.82, 0.38, lod ? 0.4 : 0.26, 0.055, lod); curtain(k, 0.6, L - 0.6, 5.7, 8.5, 0.62, [1.0, 0.16, 0.1], 0.42, lod); neon(k, 'LAST GLOVE', c, 6.5, 0.76, 1.2, L - 1.6, 'show', TUBE.gold, lod, 0.12); glow(k, [c, 7.1, 0.8], [L / 2 - 0.8, 0, 0], [0, 0.6, 0], [0, 0, 1], TUBE.gold, 1); blade(k, { s: L - 0.5, y0: 8.7, y1: 14.2, d0: 0.35, d1: 1.7, text: 'BURLESK', tube: TUBE.red, enamel: BLACK, trim: [0.42, 0.36, 0.2] }, lod); };
/** 1557 Broadway: the second-floor ballroom */
export const ballroom: Draw = (k, L, lod) => { for (let i = 0; i < 3; i++) { const a = 1.2 + (i * (L - 2.4)) / 3; curtain(k, a + 0.25, a + (L - 2.4) / 3 - 0.25, 5.7, 8.1, 0.62, [0.95, 0.3, 0.42], 0.42, lod); } neon(k, 'Two Left Feet', L / 2, 8.9, 0.75, 1.7, L - 3, 'script', TUBE.pink, lod, 0.25); glow(k, [L / 2, 9.7, 0.8], [L / 2 - 1.5, 0, 0], [0, 0.8, 0], [0, 0, 1], TUBE.pink, 1); if (lod < 2) neon(k, 'BALLROOM · ADULTS', L / 2, 6.3, 0.76, 0.95, L - 4, 'gothic', TUBE.pink, lod, 0.12); };
/** 711-719 Seventh Avenue, the house at the north end: The Tall Heel */
export const tallHeel: Draw = (k, L, lod) => { curtained(k, L - 1.3, PLUM, lod); painted(k, 0.4, L - 2.2, 0.4, 3.5, 0.14, BLACK, [["THEY DANCE. YOU SIT. THAT'S THE SHOW.", 0.25, 0.26]], lod); neon(k, 'DANCING', L / 2 - 0.9, 1.7, 0.3, 1.0, L - 3.2, 'gothic', TUBE.pink, lod, 0.14); glow(k, [L / 2 - 0.9, 2.2, 0.35], [L / 2 - 1.6, 0, 0], [0, 0.5, 0], [0, 0, 1], TUBE.pink, 1); shopSign(k, 0.2, L - 0.2, 4.7, ['THE TALL HEEL', 'DANCING · TILL 4'], 'neon', TUBE.gold, BLACK, lod); blade(k, { s: 0.6, y0: 5, y1: 9.6, d0: 0.35, d1: 1.6, text: 'GO-GO', tube: TUBE.pink, enamel: BLACK, trim: [0.35, 0.3, 0.32] }, lod); };
/** 711 Seventh Avenue: The Little Midnight, and over it a parlor the city has shut */
export const littleMidnight: Draw = (k, L, lod, t) => { const c = L / 2; lobby(k, c, 5, L / 2 - 0.3, [0.03, 0.03, 0.08], lod, t); painted(k, 0.6, c - 2.75, 0.5, 3.4, 0.46, OXBLOOD, [['TWO WIVES', 2.2, 0.42], ['IN YONKERS', 1.7, 0.4], ['TILL 4 A.M.', 0.5, 0.42, 'gothic', YELLOW]], lod); painted(k, c + 2.75, L - 0.6, 0.5, 3.4, 0.46, OXBLOOD, [['HOTEL MANAGER', 2.2, 0.4], ['NO. 9', 1.6, 0.45], ['NO REFUNDS', 0.5, 0.42, 'gothic', YELLOW]], lod);
  marquee(k, { s0: 1.5, s1: L - 1.5, out: 3, nose: L - 3, y: 3.8, board: 2, lines: lod === 2 ? ['TWO WIVES IN YONKERS'] : ['TWO WIVES IN YONKERS', 'THE PLUMBER STAYED'], blind: 0, name: 'THE LITTLE MIDNIGHT', tube: TUBE.blue, enamel: [0.03, 0.03, 0.12], trim: [0.4, 0.4, 0.42], bright: 1.5 }, lod, t); curtain(k, 1.2, 6.4, 8.6, 11.2, 0.62, [0.5, 0.42, 0.3], 0, lod); if (lod < 2) { ink(k, 'SWEDISH MASSAGE', 3.8, 10.0, 0.7, 0.5, 4.8, { face: 'gothic', ink: CREAM }, lod, R); ink(k, 'NOBODY IS SWEDISH', 3.8, 9.3, 0.7, 0.32, 4.6, { face: 'gothic', ink: CREAM }, lod, R); } };
/** the island's Seventh Avenue side above W 47th: books in front */
export const backRoom: Draw = (k, L, lod) => { const a = L / 2 - 3.6, b = L / 2 + 3.6; painted(k, a, b, 0.5, 3.4, 0.14, [0.3, 0.2, 0.03], [['BOOKS', 1.6, 0.95, 'slab', BLACK], ['ADULTS ONLY. THE FRONT IS COOKBOOKS', 0.6, 0.3, 'gothic', BLACK]], lod); shopSign(k, a, b, 4.6, ['BACK ROOM BOOKS', 'MAGAZINES · MOVIES 25¢'], 'neon', TUBE.red, BLACK, lod); outline(k, a + 0.12, b - 0.12, 0.62, 3.28, 0.19, TUBE.red, lod); };
