/**
 * 10 East 40th Street (1928-1929; block 869, lot 66), after its record in building research's block page (grade B: a photograph of 1929 and recent ones): tan brick with stone
 * trim, three dark strips of windows and panels up the middle of each side, giant round-headed windows four floors high under a heavy cornice, a smaller
 * story with little arches, and a steep hipped roof of green copper. Outline and steps: the map's survey pieces. The wide west side has three giant windows, the
 * narrow north and south one; the east side, toward Madison, is a blind field of brick with the same shapes only in relief, and a plain square block beside the roof. Assumed: the
 * roof's green in 1974, and that the south side is like the north.
 */
import { paint } from '../fifth/fifth277';
import { described } from './described';
import { FAR, K, L, M, around, facet, flat, rect, top, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number];
const TAN: V3 = [0.33, 0.255, 0.175], STONE: V3 = [0.42, 0.385, 0.32], DARK: V3 = [0.075, 0.07, 0.065], GREEN: V3 = [0.2, 0.31, 0.25];
const X0 = 47.4, X1 = 69.5, S0 = -1361.6, S1 = -1328.1; // the shaft
const TOP: [number, number, number, number] = [49.3, 67.6, -1360, -1329.6], SETBACK: P2[] = rect(50.9, 66, -1358.4, -1331.2);
function over(l: number, lo: number, hi: number, side: number) {
  if (side === 1 && l > 15 && (hi === 140 || hi === 170)) { const a = 7.6, b = l - 7.6, y0 = hi === 140 ? Math.max(lo, 60) + 1 : 145, y1 = hi === 140 ? 138.6 : 168; flat(TAN, a, b, y0, y1, 0.07, 0.97); if (hi === 170) for (const [y, h, o] of [[145.3, 0.6, 0.35], [168.6, 1.5, 1]] as const) { paint(STONE, 1.05); K.box(M(), -o * 0.9, l + o * 0.9, y, y + h, 0, o, ['back'], 1.05, 0.6); }
    if (!FAR && L < 2) for (let i = 0; i < 3; i++) { const c = l / 2 + (i - 1) * 4.6; paint(TAN, 1.12); for (const e of [-1.3, 1.3]) K.box(M(), c + e - 0.16, c + e + 0.16, y0 + 1.5, y1 - 2.6, 0.07, 0.17, ['back']); if (hi === 170) K.strip(M(), arch(c, y1 - 2.6, 1.14, 0.17), arch(c, y1 - 2.6, 1.46, 0.17)); } return; }
  if (hi === 140 && l > 15) { const y0 = Math.max(lo, 60) + 6, n = Math.floor((134 - y0) / 3.6), w = 1.75; for (const e of [-1, 0, 1]) { const c = l / 2 + e * 2.7; if (!FAR) flat(DARK, c - w / 2, c + w / 2, y0, y0 + n * 3.6, 0.045); windows(c - w / 2, c + w / 2, y0, y0 + n * 3.6, n, 1, 0.8, 0.55, 0.06, DARK); if (!FAR && L < 2) for (const s of [-1, 1]) { paint(STONE, 0.95); K.box(M(), c + s * 1.03 - 0.12, c + s * 1.03 + 0.12, y0 - 0.4, y0 + n * 3.6 + 0.6, 0, 0.2, ['back']); } } }
  if (hi === 170 && l > 15) { const n = l > 22 ? 3 : 1, w = 6.6, a = l / 2 - (n * w) / 2; flat(STONE, 0, l, 145, hi, 0.006); giants(a, n, w); if (!FAR) for (let i = 0; i < Math.round(l / 1.9); i++) { const s = 0.95 + i * 1.9; if (s < l - 0.5) { paint(STONE, 0.72); facet(M(), [[s - 0.45, 142.6, 0.03], [s, 142.1, 0.03], [s + 0.45, 142.6, 0.03], [s + 0.45, 143.8, 0.03], [s - 0.45, 143.8, 0.03]]); } } for (const [y, h, o] of [[145.3, 0.6, 0.35], [168.6, 1.5, 1]] as const) { paint(STONE, 1.05); K.box(M(), -o * 0.9, l + o * 0.9, y, y + h, 0, o, ['back'], 1.05, 0.6); } }
}
/** the giant windows: `n` of them, each `w` wide with its share of wall, from `a` on; the kit's arches over four floors */
function giants(a: number, n: number, w: number) {
  const y = 147, h = 21, r = w * 0.36, sp = y + h - 1.4 - r, q = L === 2 || FAR ? 6 : 14; for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * w, A = (R: number, d: number): V3[] => Array.from({ length: q + 1 }, (_, j) => { const t = Math.PI * (1 - j / q); return [c + Math.cos(t) * R, sp + Math.sin(t) * R, d]; });
    if (FAR) windows(c - r, c + r, y, sp, 4, 3, 0.84, 0.8, 0.03, DARK); else { flat(DARK, c - r, c + r, y, sp, 0.03); for (let j = 0; j < 3; j++) windows(c - r + (j * r * 2) / 3, c - r + ((j + 1) * r * 2) / 3, y - 0.9, sp - 0.9, 4, 1, 0.84, 0.74, 0.045, DARK); } paint(DARK, 1); K.strip(M(), A(r, 0.03).map((p): V3 => [p[0], sp, 0.03]), A(r, 0.03));
    if (!FAR && L < 2) { paint(STONE, 1.12); K.strip(M(), A(r, 0.14), A(r + 0.5, 0.14)); for (const s of [-1, 1]) K.box(M(), c + s * (r + 0.25) - 0.25, c + s * (r + 0.25) + 0.25, y - 0.6, sp, 0, 0.14, ['back']); } }
}
const arch = (c: number, sp: number, R: number, d: number): V3[] => Array.from({ length: 11 }, (_, j) => { const t = Math.PI * (1 - j / 10); return [c + Math.cos(t) * R, sp + Math.sin(t) * R, d]; });
function crown() {
  const B = rect(61.5, 67.55, -1350.5, -1339.1); around(B, (l) => { flat(TAN, 0, l, 169.5, 184.5); paint(STONE, 1); K.box(M(), 0, l, 183.9, 184.6, 0, 0.12, ['back']); if (l > 8) for (let i = 0; i < 3; i++) { const c = (l * (i + 1)) / 4; paint(DARK, 1); facet(M(), Array.from({ length: 12 }, (_, j): V3 => [c + Math.cos((j / 12) * 6.2832) * 0.7, 180.4 + Math.sin((j / 12) * 6.2832) * 0.7, 0.03])); } }); top(B, 184.5);
  around(SETBACK, (l) => { flat(TAN, 0, l, 169, 176.4); const n = Math.round(l / 2); if (FAR) windows(0, l, 170.6, 175, 1, n, 0.45, 0.6); else { for (let i = 0; i < n; i++) { const c = ((i + 0.5) * l) / n; flat(DARK, c - 0.45, c + 0.45, 171.6, 174, 0.02); paint(DARK, 1); facet(M(), [[c - 0.45, 174, 0.02], [c + 0.45, 174, 0.02], [c + 0.3, 174.36, 0.02], [c, 174.5, 0.02], [c - 0.3, 174.36, 0.02]]); } paint(STONE, 1.05); K.box(M(), -0.5, l + 0.5, 176, 176.7, 0, 0.55, ['back'], 1.05, 0.6); } });
  const E = rect(50.5, 66.4, -1358.8, -1330.8), run = 6.4, y0 = 176.7, y1 = 190.5; around(E, (l) => { paint(GREEN, 1); facet(M(), [[0, y0, 0], [l, y0, 0], [l - run, y1, -run], [run, y1, -run]]); if (FAR || L === 2) return; const m = Math.round(l / 1.1); paint(GREEN, 0.82); for (let i = 1; i < m; i++) { const s = (i * l) / m, up = Math.min(1, Math.min(s, l - s) / run); if (up > 0.08) facet(M(), [[s - 0.05, y0, 0.05], [s + 0.05, y0, 0.05], [s + 0.05, y0 + (y1 - y0) * up, -run * up + 0.05], [s - 0.05, y0 + (y1 - y0) * up, -run * up + 0.05]]); }
    for (let i = 0; i < Math.floor(l / 5); i++) { const c = l / 2 + (i - (Math.floor(l / 5) - 1) / 2) * 4.4, y = y0 + 2.1; paint(GREEN, 1.15); K.box(M(), c - 0.7, c + 0.7, y, y + 1.9, -2.2, -0.35, ['back'], 1.1, 0.8); paint(DARK, 1); K.wall(M(), c - 0.42, c + 0.42, y + 0.4, y + 1.5, -0.33); } });
  top(rect(50.5 + run, 66.4 - run, -1358.8 + run, -1330.8 - run), y1, GREEN);
  around(rect(58.2, 58.7, -1351.9, -1351.4), (l) => { paint(GREEN, 0.7); K.wall(M(), 0, l, y1, y1 + 3.2); }); around(rect(58.2, 58.7, -1338.2, -1337.7), (l) => { paint(GREEN, 0.7); K.wall(M(), 0, l, y1, y1 + 3.2); }); for (const z of [-1351.9, -1338.2]) top(rect(58.2, 58.7, z, z + 0.5), y1 + 3.2, GREEN);
}
export const TOWER40 = described({ id: 'e40_10', name: '10 East 40th Street', address: '10 East 40th Street', gameId: 4669, covers: [4659, 4660, 4661, 4662, 4663, 4664, 4665, 4666, 4667, 4668, 4670, 4671], seat: [[69.4, -1377], [47.3, -1377]], street: { n: -1377, s: -1316.1 },
  ring: [47.12, -1377.12, 69.5, -1377.1, 69.8, -1316, 47.4, -1315.96], wall: TAN, stone: STONE, base: [['slim', 13, 3], ['ledge', 0.55, 0.5]], baseOn: { s: [['shop', 5], ['ledge', 0.35, 0.3], ['row', 7.2, 2]] }, body: { kind: 'pair', bay: 3.8 }, bay: 5.4,
  boxes: [[47.3, 69.4, -1377, -1373.6, 50], [47.3, 69.4, -1373.6, -1368.2, 60], [47.3, 69.4, -1368.2, -1365, 70], [47.4, 69.5, -1365, S0, 85], [X0, X1, S0, S1, 140], [48.4, 68.6, -1361, -1328.6, 145], [...TOP, 170], [47.5, 69.6, S1, -1326.9, 85], [47.5, 69.6, -1326.9, -1320.5, 65], [47.5, 69.6, -1320.5, -1318.3, 55], [47.5, 69.6, -1318.3, -1316.1, 50]], roof: crown, over });

