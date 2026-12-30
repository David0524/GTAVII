/**
 * Shop fronts of Times Square with a name of their own (narrative, signs_times_square.json, 'shop front'); what kind of shop stood where is seen in dated
 * photographs: five-and-ten, camera shop and a dead shoe store under the clothier's wall, a shoe store at W 46th under the champagne sign, a savings bank at
 * W 47th, a restaurant with a carved cuckoo clock in its gable on W 46th (research 2, TIMES_SQUARE_SIGNS_1972_1976.md; 1018.json).
 */
import type { Kit, MatKey } from '../kit';
import type { FacadeTools } from '../facade';
import { paint, rnd } from '../herald/mercys';
import { oval, turn } from '../midtown42/boards';
import { ink, neon } from '../midtown42/lettering';
import { bulbs, glow, shopSign, TUBE, type Lod, type P2, type V3 } from '../midtown42/theater';
import { curtain, painted } from './trade';

const R: MatKey = 'roofkit', G: MatKey = 'globe', BLACK: V3 = [0.018, 0.017, 0.019], IRON: V3 = [0.07, 0.066, 0.06], WHITE: V3 = [0.72, 0.71, 0.67], BRONZE: V3 = [0.24, 0.16, 0.07], WOOD: V3 = [0.13, 0.065, 0.03];
type Draw = (k: Kit, L: number, lod: Lod, t: FacadeTools) => void;
const patch = (k: Kit, p: P2[], d: number, c: V3, m: MatKey = R) => { k.uvMap = () => [0, 0]; paint(c, 1); k.poly(m, p.map(([u, v]) => [u, v, d] as V3), [0, 0, 1]); k.uvMap = null; };

/** under the clothier's wall, along Broadway */
export const underTheWall: Draw = (k, _L, lod) => {
  if (lod === 2) return; // (Low: too small to read from where one stands)
  ink(k, 'SMALL CHANGE', 28.6, 5.36, 0.06, 0.66, 11, { face: 'slab', ink: [0.5, 0.035, 0.025] }, lod, R); if (lod < 2) ink(k, '5 · 10 · 25 · IT ADDS UP', 28.6, 5.07, 0.06, 0.24, 8, { face: 'gothic', ink: [0.5, 0.035, 0.025] }, lod, R);
  // letters nobody took down when the shoes went; the first E is gone, a paler place where it hung
  ink(k, 'W LL HEELED', 44.7, 5.3, 0.05, 0.6, 6.6, { face: 'slab', ink: BLACK }, lod, R); if (lod < 2) patch(k, [[42.02, 5.3], [42.38, 5.3], [42.38, 5.88], [42.02, 5.88]], 0.012, [0.5, 0.47, 0.46]);
  // the camera shop's upright board
  paint(IRON, 1); k.box(R, 37.0, 39.7, 2.95, 6.3, 0, 0.55, ['back'], 1, 0.8); patch(k, [[37.08, 3.03], [39.62, 3.03], [39.62, 6.22], [37.08, 6.22]], 0.56, WHITE, G); glow(k, [38.35, 4.6, 0.6], [1.27, 0, 0], [0, 1.6, 0], [0, 0, 1], WHITE, 0.45);
  if (lod < 2) for (const [q, y, h, c] of [['LAST', 5.45, 0.5, BLACK], ['GASP', 4.85, 0.5, BLACK], ['CAMERAS', 4.25, 0.45, [0.5, 0.03, 0.02]], ['EVERYTHING', 3.75, 0.26, BLACK], ['MUST GO.', 3.45, 0.26, BLACK], ['ASK HOW LONG', 3.15, 0.2, BLACK]] as [string, number, number, V3][]) ink(k, q, 38.35, y, 0.57, h, 2.3, { face: 'gothic', ink: c }, lod);
};
/** 1552 Broadway, the corner of W 46th Street */
export const looseLaces: Draw = (k, L, lod) => { shopSign(k, 0.15, L - 0.15, 4.75, ['LOOSE LACES', 'SHOES'], 'neon', TUBE.blue, [0.36, 0.36, 0.37], lod); if (lod < 2) { k.uvMap = () => [0, 0]; paint(TUBE.blue, 1); for (const y of [3.62, 4.86]) k.wall(G, 0.2, L - 0.2, y, y + 0.035, 0.3); k.uvMap = null; painted(k, 1, 2.5, 0.9, 1.6, 0.05, WHITE, [['PAIRS $9.95', 0.38, 0.2], ['SINGLES, ASK', 0.1, 0.17]], lod, BLACK); } };
/** 1568 Broadway at W 47th */
export const mattress: Draw = (k, L, lod) => { if (lod < 2) ink(k, 'MATTRESS SAVINGS BANK', L / 2, 4.55, 0.42, 0.85, L - 2, { face: 'deco', ink: BRONZE, shade: [0.05, 0.04, 0.03] }, lod, R); if (lod < 2) painted(k, L / 2 - 1.3, L / 2 + 1.3, 1.0, 2.0, 0.05, [0.03, 0.06, 0.05], [['NOW WITHOUT', 0.66, 0.2], ['THE LUMPS.', 0.42, 0.2], ['5 1/4%', 0.08, 0.28, 'slab', [0.6, 0.42, 0.1]]], lod); };
/** W 46th Street, west of Broadway: a gable in yellow neon with the clock carved into it, on a dark red ribbed wall */
export const halfPastVeal: Draw = (k, _L, lod) => {
  const a = 0.5, b = 9.7, c = (a + b) / 2, d = 0.62, RED: V3 = [0.13, 0.02, 0.018]; paint(RED, 1); k.box(R, a, b, 3.5, 7.6, 0, d, ['back'], 1, 0.8); patch(k, [[a, 7.6], [b, 7.6], [c, 11.4]], d, RED); paint([0.08, 0.012, 0.012], 1); if (lod < 2) for (let x = a + 0.3; x < b; x += 0.42) k.box(R, x - 0.05, x + 0.05, 3.5, 7.6, d, d + 0.07, ['back', 'top', 'bottom'], 1, 0.9);
  for (const [p, q] of [[[a - 0.35, 7.35], [c, 11.75]], [[c, 11.75], [b + 0.35, 7.35]]] as [P2, P2][]) { paint(WOOD, 1); k.bar(R, [p[0], p[1], d], [q[0], q[1], d], 0.34); k.uvMap = () => [0, 0]; paint(TUBE.gold, 1); k.bar(G, [p[0], p[1] - 0.05, d + 0.22], [q[0], q[1] - 0.05, d + 0.22], 0.05); k.uvMap = null; glow(k, [(p[0] + q[0]) / 2, 9.4, d + 0.25], [2.4, 0, 0], [0, 0.1, 0], [0, 0, 1], TUBE.gold, 0.8); }
  // the clock: a carved house, the bird's door, a dial at half past, two cones on their chains
  const y = 8.35, e = d + 0.3, n = lod === 2 ? 8 : 20; paint(WOOD, 1); k.box(R, c - 0.85, c + 0.85, y - 0.85, y + 0.95, d, e, ['back'], 1, 0.8); patch(k, [[c - 1.2, y + 0.75], [c + 1.2, y + 0.75], [c, y + 1.9]], e + 0.02, [0.09, 0.045, 0.02]); patch(k, oval(c, y - 0.05, 0.6, 0.6, n), e + 0.02, [0.62, 0.55, 0.4], G);
  if (lod < 2) { for (let i = 0; i < 12; i++) patch(k, turn([[-0.025, 0.44], [0.025, 0.44], [0.025, 0.55], [-0.025, 0.55]], c, y - 0.05, (i * Math.PI) / 6), e + 0.03, BLACK); patch(k, turn([[-0.03, -0.05], [0.03, -0.05], [0.02, 0.5], [-0.02, 0.5]], c, y - 0.05, Math.PI), e + 0.035, BLACK); patch(k, turn([[-0.04, -0.05], [0.04, -0.05], [0.03, 0.33], [-0.03, 0.33]], c, y - 0.05, -3.4), e + 0.035, BLACK);
    patch(k, [[c - 0.2, y + 0.82], [c + 0.2, y + 0.82], [c + 0.2, y + 1.2], [c, y + 1.36], [c - 0.2, y + 1.2]], e + 0.03, BLACK); patch(k, [[c - 0.13, y + 0.86], [c + 0.08, y + 0.86], [c + 0.13, y + 1.02], [c + 0.24, y + 1.06], [c + 0.12, y + 1.14], [c, y + 1.15], [c - 0.1, y + 1.02]], e + 0.05, [0.5, 0.36, 0.08]);
    for (const q of [-0.35, 0.35]) { const l = q < 0 ? 1.0 : 0.6; paint(IRON, 1); k.bar(R, [c + q, y - 0.85, e - 0.08], [c + q, y - 0.85 - l * 0.4, e - 0.08], 0.03); patch(k, [[c + q - 0.09, y - 0.85 - l * 0.4 - 0.32], [c + q + 0.09, y - 0.85 - l * 0.4 - 0.32], [c + q + 0.06, y - 0.85 - l * 0.4], [c + q - 0.06, y - 0.85 - l * 0.4]], e, [0.1, 0.06, 0.03]); } }
  if (lod < 2) neon(k, 'HALF PAST', c, 6.05, d + 0.14, 0.85, b - a - 1, 'show', TUBE.green, lod, 0.1); if (lod < 2) neon(k, 'VEAL', c, 4.85, d + 0.14, 1.1, b - a - 2, 'show', TUBE.green, lod, 0.1); glow(k, [c, 5.9, d + 0.2], [(b - a) / 2 - 0.6, 0, 0], [0, 0.95, 0], [0, 0, 1], TUBE.green, 0.8); if (lod < 2) neon(k, 'SCHNITZEL · BEER · CLOCK', c, 4.05, d + 0.14, 0.46, b - a - 0.8, 'gothic', TUBE.gold, lod, 0.1); bulbs(k, a + 0.1, b - 0.1, 3.6, d + 0.04, lod ? 0.4 : 0.26, 0.05, lod);
  for (const [p, q] of [[0.9, 4.0], [6.2, 9.3]]) curtain(k, p, q, 0.95, 3.2, 0.14, [0.9, 0.45, 0.16], 0.4, lod); void rnd;
};
