/** 186 Fifth Avenue's own pieces: the stepped gable with its white tablet on Fifth, and the lit sign band of the frankfurter counter round the corner (the photograph of
 *  1979 has a light band there; the name and words are narrative's: content/signs_east.json). */
import { frame, type Kit, type MatKey } from './kit';
import { letters } from './props';
const WS: MatKey = 'limestone_smooth';
export function corner186(k: Kit, oy: number, lod: 0 | 1 | 2) {
  const w23 = frame(-32.74, oy, -16.3, -1, 0, 0, -1), fifth = frame(-32.73, oy, -7.6, 0, -1, 1, 0), y0 = 3.92, y1 = 5.08, P = 0.42;
  const cream: [number, number, number] = [1.0, 0.86, 0.6], orange: [number, number, number] = [0.72, 0.17, 0.02], ink: [number, number, number] = [0.12, 0.06, 0.03];
  for (const [f, a, b, big] of [[w23, -P, 8.2, 4.1], [fifth, 0.35, 8.7 + P, 4.7]] as const) {
    k.f = f; k.resetState(); k.col = [0.32, 0.31, 0.29]; k.grime = 0.9; k.box('paint', a, b, y0 - 0.06, y1 + 0.06, 0, P - 0.03, ['back', 'front'], 1, 0.6);
    for (const [q0, q1] of [[y0 - 0.06, y0], [y1, y1 + 0.06]]) k.wall('paint', a, b, q0, q1, P);
    k.col = cream; k.uvMap = () => [0, 0]; const n = Math.round((b - a) / 1.4); for (let i = 0; i < n; i++) k.wall('globe', a + ((b - a) * i) / n + 0.015, a + ((b - a) * (i + 1)) / n - 0.015, y0, y1, P); // (boxes of milk glass, a dark joint between)
    k.uvMap = null; k.col = [0.1, 0.1, 0.1]; k.wall('paint', a, b, y0, y1, P - 0.02);
    k.col = orange; letters(k, 'paint', 'FRANKLY ORANGE', big, y0 + 0.44, P + 0.012, 0.56, 0.02, lod, 0.1);
    k.col = ink; letters(k, 'paint', 'FRANKFURTERS', big - 2.75, y0 + 0.12, P + 0.012, 0.19, 0.012, lod, 0.12); letters(k, 'paint', 'HAMBURGERS', big, y0 + 0.12, P + 0.012, 0.19, 0.012, lod, 0.12); letters(k, 'paint', 'COLD DRINKS', big + 2.6, y0 + 0.12, P + 0.012, 0.19, 0.012, lod, 0.12);
  }
  // the gable: brick between stone edges, a pair of windows and the tablet
  k.f = fifth; k.resetState(); const g0 = 26.4, top = 31.6, c = 4.35, steps: [number, number, number][] = [[3.5, g0, 28.3], [2.5, 28.3, 30.1], [1.35, 30.1, top]];
  for (const [hw, a, b] of steps) { k.col = null; k.grime = 0.92; k.box('brick', c - hw, c + hw, a, b, -0.4, 0.06, ['bottom'], 0.95, 0.9); k.grime = 1; k.box(WS, c - hw - 0.1, c + hw + 0.1, b, b + 0.2, -0.45, 0.16, [], 1, 0.6); if (lod < 2) for (const e of [-1, 1]) k.box(WS, c + e * hw - 0.16, c + e * hw + 0.16, a, b, 0.02, 0.12, ['back', 'top', 'bottom'], 1, 0.9); }
  k.col = [0.045, 0.048, 0.05]; for (const s of [-0.75, 0.75]) k.wall('paint', c + s - 0.5, c + s + 0.5, 26.9, 28.9, 0.075); k.col = null; k.grime = 1;
  if (lod < 2) for (const s of [-0.75, 0.75]) { for (const e of [-0.6, 0.6]) k.box(WS, c + s + e - 0.1, c + s + e + 0.1, 26.8, 29, 0.06, 0.15, ['back', 'bottom']); k.box(WS, c + s - 0.7, c + s + 0.7, 28.9, 29.12, 0.06, 0.16, ['back']); }
  k.box(WS, c - 0.85, c + 0.85, 30.25, 31.25, 0.06, 0.14, ['back']); k.col = [0.2, 0.18, 0.16]; letters(k, 'paint', '1883', c, 30.5, 0.145, 0.5, 0.015, lod, 0.12); k.col = null;
}
