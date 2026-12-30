/**
 * Two Shift Taxi's garage (narrative's loc.cab_garage), 325 W 35th St: one storey of yellow-brown brick with a wide roll-up door, and a higher piece at the
 * right with a dark open doorway, after the city's tax photograph of the 1980s (building research 2, block 759 lot 26, record C: whether it stood in 1974
 * is not proven). Tenant, words and chalkboard are invented; so are the skylight and the heights, read from the photograph to about half a metre.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type P2 = [number, number]; type V3 = [number, number, number];
export const TWO_SHIFT = 3411;
const A: P2 = [-988.36, -1002.02], B: P2 = [-971.91, -1002.04], BACK = -1020.75, L = 16.45, MID = 11.1, LOW = 5.0, HIGH = 5.75;
/** the roll-up door and the doorway, m from the west end */
export const CAB_DOOR = { s0: 4.6, s1: 10.0, h: 3.55 }, YARD_DOOR = { s0: 12.5, s1: 15.0, h: 3.0 };
export function twoShift(): BuildingSpec {
  return {
    id: 'row3411', name: 'Two Shift Taxi, garage', address: '325 WEST 35 STREET', gameId: TWO_SHIFT, bbox: [-988.43, -971.91, -1021.06, -1002.02], collapse: 'faces', cut: { ring: [-988.36, -1002.02, -971.91, -1002.04, -972.15, -1018.06, -972.2, -1021.06, -988.43, -1020.75, -988.42, -1017.79, -988.4, -1012.86, -988.39, -1009.91], h: 36.2 },
    floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: HIGH, reveal: 0, blades: [], ownSigns: true, faces: [{ a: A, b: B, kind: 'street' }], tint: { brick: [0.84, 0.94, 0.78], stone: [0.62, 0.6, 0.56] },
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      const face = (a: P2, b: P2) => { const q = t.frameFor(a, b, oy); k.f = q.fr; return q.L; }, street = () => { face(A, B); k.resetState(); }, foot = -1.2, G = CAB_DOOR, Y = YARD_DOOR; street();
      // the two brick fronts, with their openings
      k.grime = 0.88; t.wallWithHoles(k, 'brick', 0, MID, foot, LOW, [{ s0: G.s0, s1: G.s1, y0: foot, y1: G.h, arch: false }]); t.wallWithHoles(k, 'brick', MID, L, foot, HIGH, [{ s0: Y.s0, s1: Y.s1, y0: foot, y1: Y.h, arch: false }]);
      k.grime = 0.8; k.poly('brick', [[MID, LOW, 0], [MID, LOW, -0.35], [MID, HIGH, -0.35], [MID, HIGH, 0]], [-1, 0, 0]);
      const jamb = (s0: number, s1: number, h: number, D: number) => { k.grime = 0.6; k.poly('brick', [[s0, foot, 0], [s0, foot, D], [s0, h, D], [s0, h, 0]], [1, 0, 0]); k.poly('brick', [[s1, foot, D], [s1, foot, 0], [s1, h, 0], [s1, h, D]], [-1, 0, 0]); k.grime = 0.4; k.poly('brick', [[s0, h, D], [s1, h, D], [s1, h, 0], [s0, h, 0]], [0, -1, 0]); };
      jamb(G.s0, G.s1, G.h, -0.3); jamb(Y.s0, Y.s1, Y.h, -2.2);
      // steel lintels, tile copings
      k.col = [0.075, 0.06, 0.05]; k.grime = 0.9; for (const q of [G, Y]) k.box('paint', q.s0 - 0.2, q.s1 + 0.2, q.h, q.h + 0.2, 0, 0.015); k.col = null; k.grime = 0.9; k.box('stone', -0.02, MID, LOW - 0.02, LOW + 0.1, -0.38, 0.06, ['bottom']); k.box('stone', MID - 0.02, L + 0.02, HIGH - 0.02, HIGH + 0.1, -0.38, 0.06, ['bottom']);
      // the door: flat steel slats once green, dented and patched low down, a row of dusty panes, a wicket at the left
      const n = lod === 2 ? 1 : 14, hs = (G.h - foot) / n; for (let i = 0; i < n; i++) { const y = foot + i * hs, v = 0.86 + ((i * 7) % 5) * 0.05; k.col = [0.085 * v, 0.115 * v, 0.1 * v]; k.wall('paint', G.s0, G.s1, y, y + hs, -0.28, lod === 2 ? undefined : [0.72, 0.72, 1, 1]); }
      if (lod < 2) {
        for (let i = 0; i < 6; i++) { const s = G.s0 + 0.35 + i * 0.8; k.col = [0.03, 0.034, 0.036]; k.wall('paint', s, s + 0.66, 1.75, 2.12, -0.272); } k.col = [0.17, 0.16, 0.14]; k.wall('paint', G.s0 + 3.4, G.s0 + 4.5, 0.35, 0.85, -0.273); k.col = [0.055, 0.07, 0.062]; for (const e of [0.25, 1.15]) k.box('paint', G.s0 + e, G.s0 + e + 0.05, 0.05, 2.2, -0.28, -0.25); k.box('paint', G.s0 + 0.25, G.s0 + 1.2, 2.16, 2.22, -0.28, -0.25);
        k.col = [0.4, 0.29, 0.03]; for (const s of [G.s0 - 0.18, G.s1 + 0.18]) k.cyl('paint', s, 0.22, -0.4, 0.95, 0.1, 0.1, 8); // guard posts, taxi yellow, scraped
      }
      // the doorway: a dark passage, a bulb far back
      k.col = [0.022, 0.02, 0.018]; k.wall('roofkit', Y.s0, Y.s1, foot, Y.h, -2.2); k.col = [0.1, 0.095, 0.085]; k.poly('roofkit', [[Y.s0, 0.03, 0], [Y.s1, 0.03, 0], [Y.s1, 0.03, -2.2], [Y.s0, 0.03, -2.2]], [0, 1, 0], [0.9, 0.9, 0.25, 0.25]); if (lod < 2) { k.col = [1, 0.8, 0.5]; k.lathe('globe', [(Y.s0 + Y.s1) / 2, 2.55, -1.9], [0, -1, 0], [[0.03, 0], [0.07, 0.07], [0.02, 0.14]], 7, [false, true]); }
      // the words, painted on the brick over the door; the small board; the chalkboard
      k.col = [0.42, 0.3, 0.04]; k.grime = 0.86; k.wall('roofkit', G.s0 - 3.6, G.s1 + 0.7, G.h + 0.34, LOW - 0.2, 0.02);
      if (lod < 2) {
        k.col = [0.035, 0.034, 0.033]; k.grime = 1; line(k, 'TWO SHIFT TAXI · GARAGE', (G.s0 - 3.6 + G.s1 + 0.7) / 2, G.h + 0.52, 0.032, 0.56, 9.2);
        k.col = [0.5, 0.48, 0.4]; k.box('roofkit', 1.3, 3.9, 2.45, 2.95, 0, 0.04); k.col = [0.27, 0.045, 0.035]; line(k, 'DRIVERS WANTED. ALWAYS.', 2.6, 2.61, 0.052, 0.18, 2.35);
        k.col = [0.2, 0.13, 0.07]; k.box('roofkit', 1.55, 3.55, 1.0, 2.2, 0, 0.05); k.col = [0.03, 0.04, 0.034]; k.wall('roofkit', 1.62, 3.48, 1.07, 2.13, 0.056); k.col = [0.5, 0.5, 0.47]; ['CAB 12', 'HANDBRAKE!!', 'TELL BENNY'].forEach((q, i) => line(k, q, 2.55 + (i - 1) * 0.06, 1.78 - i * 0.32, 0.062, 0.19, 1.6));
        for (const [s, w, len] of [[4.0, 0.8, 2.2], [10.4, 0.7, 2.6], [15.7, 0.6, 2.8], [1, 0.9, 1.6]] as const) { const top = s > MID ? HIGH : LOW; k.rgb = [0.8, w, s * 0.31 % 1]; k.uvMap = (x, y) => [(x - s) / w, (top - y) / len]; k.wall('streak', s, s + w, top - len, top, 0.026); k.rgb = null; k.uvMap = null; }
      }
      // roofs inside their parapets, a wired-glass skylight over the pit, the back wall
      k.resetState(); k.grime = 0.8; const flat = (s0: number, s1: number, y: number) => k.poly('roof', [[s0, y, -0.3], [s1, y, -0.3], [s1, y, BACK - A[1]], [s0, y, BACK - A[1]]], [0, 1, 0]); flat(0, MID, LOW - 0.45); flat(MID, L, HIGH - 0.45); k.grime = 0.6; k.poly('brick', [[MID, LOW - 0.45, -0.35], [MID, LOW - 0.45, BACK - A[1]], [MID, HIGH - 0.4, BACK - A[1]], [MID, HIGH - 0.4, -0.35]], [-1, 0, 0]);
      for (const [s0, s1, y] of [[0, MID, LOW], [MID, L, HIGH]] as const) { k.grime = 0.7; k.poly('brick', [[s1, y - 0.45, -0.35], [s0, y - 0.45, -0.35], [s0, y, -0.35], [s1, y, -0.35]], [0, 0, -1]); }
      k.col = [0.11, 0.12, 0.115]; k.box('paint', 3.2, 7.8, LOW - 0.45, LOW + 0.55, -11, -7, ['bottom'], 0.9, 0.7); k.col = null;
      face([B[0], BACK], [A[0], BACK]); k.grime = 0.7; k.wall('brick', 0, L, foot, LOW); k.resetState();
    },
    proxy: (k, oy, t) => { k.f = t.frameFor(A, B, oy).fr; k.wall('shadow', 0, L, -0.3, LOW, -0.35); k.poly('shadow', [[0, LOW - 0.1, -0.35], [L, LOW - 0.1, -0.35], [L, LOW - 0.1, BACK - A[1]], [0, LOW - 0.1, BACK - A[1]]] as V3[], [0, 1, 0]); } };
}
