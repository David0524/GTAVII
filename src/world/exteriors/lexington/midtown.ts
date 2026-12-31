/**
 * Fifth to Park Avenue, E 39th to E 46th Street: the big houses a player sees, each after its row in building research's EAST_MIDTOWN page and the block
 * records 1275 to 1279 (tax photographs of the 1980s: pink all over, so walls here are gray, tan or brown). Outlines and heights: the map's survey pieces
 * (boxes.ts). Grade C unless a line says B; 90 Park and the tower at 10 E 40th are only guessed from their years. Shops are guesses.
 */
import { BOXES } from './boxes';
import { described, type House } from './described';

type V3 = [number, number, number]; type P2 = [number, number]; type Side = 'n' | 'e' | 's' | 'w';
const PALE: V3 = [0.4, 0.375, 0.325], GRAY: V3 = [0.35, 0.335, 0.305], CREAM: V3 = [0.45, 0.42, 0.355], WHITE: V3 = [0.52, 0.51, 0.475], TAN: V3 = [0.33, 0.255, 0.175], BUFF: V3 = [0.37, 0.31, 0.225], BROWN: V3 = [0.2, 0.14, 0.095], BLACK: V3 = [0.1, 0.082, 0.07], METAL: V3 = [0.3, 0.31, 0.32];
type Text = Omit<House, 'boxes' | 'ring' | 'street' | 'seat' | 'covers' | 'name'> & { /** its street fronts, the one with the doors first (it stands level with that sidewalk) */ on: Side[] };
function from(t: Text): House {
  const { boxes, ring, pieces } = BOXES[t.id], x0 = Math.min(...boxes.map((b) => b[0])), x1 = Math.max(...boxes.map((b) => b[1])), z0 = Math.min(...boxes.map((b) => b[2])), z1 = Math.max(...boxes.map((b) => b[3])), at = { n: z0, e: x1, s: z1, w: x0 };
  const along = (q: Side): [P2, P2] => { const B = boxes.filter((b) => ({ n: b[2] === z0, e: b[1] === x1, s: b[3] === z1, w: b[0] === x0 })[q]), xs = B.flatMap((b) => [b[0], b[1]]), zs = B.flatMap((b) => [b[2], b[3]]), lo = [Math.min(...xs), Math.min(...zs)], hi = [Math.max(...xs), Math.max(...zs)]; return q === 'n' ? [[hi[0], z0], [lo[0], z0]] : q === 's' ? [[lo[0], z1], [hi[0], z1]] : q === 'e' ? [[x1, hi[1]], [x1, lo[1]]] : [[x0, lo[1]], [x0, hi[1]]]; };
  return { ...t, name: t.address, boxes, ring, covers: pieces.filter((p) => p !== t.gameId), seat: along(t.on[0]), street: Object.fromEntries(t.on.map((q) => [q, at[q]])) };
}
const HOUSES: Text[] = [
  { id: 'fifth473', address: '473 Fifth Avenue', gameId: 5141, on: ['w', 'n'], wall: [0.23, 0.165, 0.11], stone: PALE, base: [['shop', 5.2], ['row', 7.6, 2], ['ledge', 0.35, 0.3], ['rounds', 4.4], ['ledge', 0.45, 0.45]], body: { kind: 'pair', bay: 3.7 }, bay: 5.4 },
  { id: 'fifth521', shops: [[9, 'CC EVERYBODY', 'CARBONS · ENVELOPES / ALIBIS']], address: '521 Fifth Avenue', gameId: 4986, on: ['w', 's'], wall: [0.36, 0.33, 0.275], stone: CREAM, pier: CREAM, base: [['shop', 5.4], ['wide', 11.4, 3], ['ledge', 0.5, 0.45]], body: { kind: 'pair', bay: 3.8, piers: true }, bay: 5.8 }, // B
  { id: 'fifth529', address: '529 Fifth Avenue', gameId: 4967, on: ['w', 'n'], wall: METAL, stone: WHITE, base: [['wide', 8.4, 2], ['ledge', 0.8, 0.12]], body: { kind: 'close', bay: 1.75, floor: 3.55 }, bay: 5.4 },
  { id: 'fifth531', shops: [[9, 'LINE FOUR', 'EYEGLASSES / TRY LINE THREE']], address: '531 Fifth Avenue', gameId: 4439, on: ['w', 's'], wall: [0.31, 0.235, 0.16], stone: CREAM, base: [['shop', 6], ['small', 3.6], ['slim', 3.4], ['ledge', 0.55, 0.55]], body: { kind: 'pair', bay: 3.8 }, bay: 6 },
  { id: 'fifth545', address: '545 Fifth Avenue', gameId: 2744, on: ['w', 'n'], wall: CREAM, stone: PALE, base: [['shop', 4.8], ['wide', 4], ['ledge', 0.4, 0.35], ['row', 7.2, 2], ['ledge', 0.35, 0.3], ['row', 10.8, 3], ['ledge', 0.35, 0.3]], body: { kind: 'pair', bay: 3.6 }, head: [['ledge', 0.35, 0.3], ['row', 7.2, 2], ['ledge', 0.9, 1.3]], bay: 5 },
  { id: 'madison352', address: '352 Madison Avenue', gameId: 5462, on: ['e', 'n'], wall: BLACK, stone: PALE, base: [['shop', 5], ['slim', 7.2, 2], ['ledge', 0.35, 0.25], ['small', 6.4], ['ledge', 0.45, 0.4]], body: { kind: 'pair', bay: 3.6 }, bay: 5.2 },
  { id: 'madison346', address: '346 Madison Avenue', gameId: 4454, on: ['e', 's'], wall: BROWN, stone: PALE, base: [['arch', 6.4], ['row', 11.1, 3], ['ledge', 0.5, 0.45]], body: { kind: 'pair', bay: 3.8 }, head: [['ledge', 0.5, 0.4], ['rounds', 5.4], ['ledge', 0.8, 0.9]], bay: 4.9 },
  { id: 'madison295', address: '295 Madison Avenue', gameId: 4421, on: ['w', 'n'], wall: [0.185, 0.145, 0.105], stone: GRAY, pier: TAN, base: [['arch', 12.6, 3], ['ledge', 0.8, 0.8], ['slim', 4.2], ['ledge', 0.8, 0.8]], body: { kind: 'close', bay: 2.5, piers: true }, bay: 4.6, tiles: [0.05, 0.12, 0.26] },
  { id: 'park100', address: '100 Park Avenue', gameId: 4530, on: ['e', 'n', 's'], wall: GRAY, stone: CREAM, pier: CREAM, base: [['shop', 6.2], ['plain', 2.3], ['ledge', 0.25, 0.1]], body: { kind: 'close', bay: 1.95, piers: true, floor: 3.55 }, bay: 7.2 },
  { id: 'e41_18', address: '18 East 41st Street', gameId: 3711, on: ['n'], wall: [0.46, 0.43, 0.37], stone: WHITE, pier: WHITE, base: [['wide', 8.2, 2], ['ledge', 0.3, 0.15]], body: { kind: 'close', bay: 1.7, piers: true }, head: [['rounds', 10.4], ['ledge', 0.6, 0.35]], bay: 5.1 }, // B, report
  { id: 'e41_10', address: '10 East 41st Street', gameId: 2886, on: ['n'], wall: [0.43, 0.39, 0.31], stone: PALE, base: [['shop', 5], ['ledge', 0.35, 0.3], ['slim', 14.4, 4], ['ledge', 0.55, 0.5]], body: { kind: 'close', bay: 2.2 }, bay: 4.9 },
  { id: 'vand52', shops: [[6, 'TO GO ALREADY', 'COFFEE 20 CENTS / LID EXTRA']], address: '52 Vanderbilt Avenue', gameId: 2573, on: ['e', 'n'], wall: [0.43, 0.4, 0.345], stone: PALE, pier: CREAM, base: [['shop', 5], ['row', 21.6, 6], ['ledge', 0.35, 0.3], ['small', 2.8], ['ledge', 0.55, 0.6]], body: { kind: 'close', bay: 2.1, piers: true }, bay: 4.7 },
  { id: 'madison347', shops: [[9], [9, 'BRIEF & CASE', 'BRIEFCASES']], address: '347 Madison Avenue', gameId: 900105, on: ['w', 'n'], wall: BUFF, stone: PALE, base: [['shop', 5], ['wide', 14.4, 4], ['ledge', 0.5, 0.5]], body: { kind: 'single', bay: 2.9 }, bay: 5.4 },
  { id: 'madison343', shops: [[6, 'THE LONG LUNCH', 'BAR · GRILL']], address: '343 Madison Avenue', gameId: 900106, on: ['w'], wall: BROWN, stone: PALE, base: [['shop', 5], ['row', 10.8, 3], ['ledge', 0.45, 0.4]], body: { kind: 'close', bay: 2.2 }, bay: 5 },
  { id: 'madison341', shops: [[9, 'PENNYWEIGHT TRUST']], address: '341 Madison Avenue', gameId: 900107, on: ['w', 's'], wall: TAN, stone: PALE, base: [['shop', 5], ['slim', 14.4, 4], ['ledge', 0.5, 0.5]], body: { kind: 'single', bay: 2.8 }, bay: 4.5 },
  { id: 'e40_7', address: '7 East 40th Street', gameId: 1470, on: ['s'], wall: PALE, stone: CREAM, base: [['shop', 4.6], ['wide', 4.4], ['ledge', 0.4, 0.3]], body: { kind: 'pair', bay: 4 }, head: [['ledge', 0.6, 0.8], ['row', 7, 2], ['ledge', 0.6, 0.6]], bay: 5.3 },
  { id: 'e40_15', shops: [[16, 'STAND STILL', 'SHINES 50 CENTS / OTHER FOOT']], address: '15 East 40th Street', gameId: 1141, on: ['s'], wall: PALE, stone: CREAM, base: [['shop', 4.6], ['wide', 4], ['ledge', 0.4, 0.3], ['row', 7.2, 2], ['ledge', 0.3, 0.25]], body: { kind: 'pair', bay: 3.2 }, head: [['rounds', 4.4], ['ledge', 0.6, 0.8]], bay: 5.4 },
  { id: 'e40_10street', address: '10 East 40th Street', gameId: 4669, on: ['n'], wall: TAN, stone: PALE, base: [['slim', 13, 3], ['ledge', 0.55, 0.5]], body: { kind: 'pair', bay: 3.7 }, bay: 5.5 },
  { id: 'e40_10', address: '10 East 40th Street, tower', gameId: 4667, on: ['n'], wall: TAN, stone: PALE, base: [['plain', 12]], body: { kind: 'pair', bay: 3.8 } },
  { id: 'park90', address: '90 Park Avenue', gameId: 4544, on: ['e', 'n'], wall: [0.17, 0.165, 0.16], stone: METAL, pier: METAL, base: [['slim', 5.6], ['ledge', 0.5, 0.15]], body: { kind: 'close', bay: 1.6, piers: true, floor: 3.55 }, bay: 6 },
  // Lexington to Third Avenue, E 40th to E 46th Street (blocks 1295 to 1300)
  { id: 'lex354', shops: [[14, 'CIGARS']], address: '360 Lexington Avenue', gameId: 5978, on: ['e', 's'], wall: WHITE, stone: WHITE, base: [['shop', 5.2], ['ledge', 0.5, 0.4]], body: { kind: 'ribbon', bay: 1.6, floor: 3.55 }, bay: 6 },
  { id: 'lex363', shops: [[6, 'LUNCHEONETTE']], address: '363 Lexington Avenue', gameId: 6008, on: ['w', 'n'], wall: [0.36, 0.3, 0.215], stone: PALE, base: [['shop', 4.6], ['wide', 5]], body: { kind: 'pair', bay: 3.7 }, bay: 5.6 },
  { id: 'lex355', shops: [[16, 'SHOE REPAIR']], address: '355 Lexington Avenue', gameId: 5999, on: ['w', 's'], wall: WHITE, stone: WHITE, base: [['shop', 4.9], ['ledge', 0.45, 0.9]], body: { kind: 'ribbon', bay: 1.6, floor: 3.55 }, bay: 6 },
  { id: 'lex364', shops: [[9], [9, 'FLORIST']], address: '370 Lexington Avenue', gameId: 5063, on: ['e', 'n'], wall: [0.37, 0.305, 0.215], stone: PALE, base: [['shop', 5], ['wide', 7.4, 2], ['ledge', 0.45, 0.4]], body: { kind: 'pair', bay: 3.7 }, bay: 5.3 },
  { id: 'third622', address: '622 Third Avenue', gameId: 5819, on: ['s'], wall: [0.07, 0.072, 0.078], stone: METAL, base: [['wide', 7]], body: { kind: 'ribbon', bay: 1.55, floor: 3.7 }, bay: 7 },
  { id: 'third630', address: '630 Third Avenue', gameId: 5961, on: ['e', 'n'], wall: [0.44, 0.44, 0.42], stone: WHITE, base: [['shop', 5], ['ledge', 0.4, 0.3]], body: { kind: 'ribbon', bay: 1.3, floor: 3.5 }, bay: 5.6 },
  { id: 'e42_155', address: '155 East 42nd Street', gameId: 5767, on: ['s'], wall: CREAM, stone: CREAM, pier: CREAM, base: [['shop', 5.2], ['ledge', 0.35, 0.3], ['wide', 15, 4], ['ledge', 0.5, 0.5]], body: { kind: 'pair', bay: 4 }, bay: 5.9 },
  { id: 'third666', address: '666 Third Avenue', gameId: 5908, on: ['s', 'n', 'e'], wall: [0.38, 0.32, 0.24], stone: PALE, base: [['shop', 5.2], ['ledge', 0.4, 0.3]], body: { kind: 'single', bay: 2.6, floor: 3.5 }, bay: 5.6 },
  { id: 'lex425n', address: '433 Lexington Avenue', gameId: 5801, on: ['w', 'n'], wall: TAN, stone: PALE, base: [['shop', 4.8], ['ledge', 0.35, 0.25]], body: { kind: 'pair', bay: 3.7 }, bay: 5.4 }, // assumed altogether: no record of what stood here in 1974
  { id: 'lex425s', address: '425 Lexington Avenue', gameId: 5802, on: ['w', 's'], wall: BROWN, stone: PALE, base: [['shop', 4.6], ['ledge', 0.3, 0.2]], body: { kind: 'pair', bay: 3.5 }, bay: 5.2 }, // assumed too
  { id: 'lex437', address: '437 Lexington Avenue', gameId: 5800, on: ['w', 's'], wall: [0.13, 0.1, 0.082], stone: PALE, base: [['slim', 11.4, 3], ['ledge', 0.5, 0.45]], body: { kind: 'pair', bay: 3.4 }, bay: 5 },
  { id: 'third708', address: '708 Third Avenue', gameId: 6089, on: ['e', 's'], wall: [0.26, 0.16, 0.11], stone: GRAY, base: [['shop', 5], ['wide', 25.2, 7], ['ledge', 0.4, 0.3]], body: { kind: 'close', bay: 2.2 }, bay: 4.6 },
  { id: 'lex459', address: '459 Lexington Avenue', gameId: 5790, on: ['w', 's'], wall: CREAM, stone: CREAM, base: [['shop', 4.4], ['slim', 7.4, 2]], body: { kind: 'pair', bay: 3.6 }, bay: 4.4 },
];
export const MIDTOWN = Object.fromEntries(HOUSES.map((h) => [h.id, described(from(h))]));
export const MIDTOWN_PIECES = HOUSES.flatMap((h) => BOXES[h.id].pieces);
