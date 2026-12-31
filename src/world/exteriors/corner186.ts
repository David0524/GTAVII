/** 186 Fifth Avenue's own pieces: the stepped gable with its white tablet on Fifth, and the lit sign band of the frankfurter counter round the corner (the photograph of
 *  1979 has a light band there; the name and words are narrative's: content/signs_east.json). */
import { frame, type Kit, type MatKey } from './kit';
import { letters } from './props';
import { pavePool } from './facade';
const WS: MatKey = 'limestone_smooth';
export function corner186(k: Kit, oy: number, lod: 0 | 1 | 2) {
  const w23 = frame(-32.74, oy, -16.3, -1, 0, 0, -1), fifth = frame(-32.73, oy, -7.6, 0, -1, 1, 0), y0 = 3.92, y1 = 5.08, P = 0.42;
  const cream: [number, number, number] = [0.85, 0.77, 0.58], ink: [number, number, number] = [0.12, 0.06, 0.03];
  for (const [f, a, b, big] of [[w23, -P, 8.2, 4.1], [fifth, 0.35, 8.7 + P, 4.7]] as const) {
    k.f = f; k.resetState(); k.col = [0.32, 0.31, 0.29]; k.grime = 0.9; const a1 = f === w23 ? a + 0.05 : a, b1 = f === fifth ? b - 0.05 : b; /* (its end stops short of the other street's panels: in their plane it lay on them as a black splash) */ k.box('paint', a1, b1, y0 - 0.06, y1 + 0.06, 0, P - 0.03, ['back', 'front'], 1, 0.6);
    for (const [q0, q1] of [[y0 - 0.06, y0], [y1, y1 + 0.06]]) k.wall('paint', a, b, q0, q1, P);
    // boxes of milk glass, tubes behind: each brighter in its middle, dim toward the seams, one tube dying
    k.uvMap = (_s, y) => [(y - y0) / (y1 - y0), 9000.5]; const n = Math.round((b - a) / 1.4), m = lod === 2 ? 1 : 4; for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n + 0.02, q = a + ((b - a) * (i + 1)) / n - 0.02, own = (f === w23 ? [1, 0.9, 1.04, 0.62, 0.97, 0.9] : [0.94, 1.05, 0.9, 1, 0.8, 1.02, 0.95])[i % 6], at = (u: number, v: number): [number, number, number] => { const g = own * (0.64 + 0.36 * Math.sin(Math.PI * Math.min(0.94, Math.max(0.06, u)))) * (0.74 + 0.26 * Math.sin(Math.PI * v)); return [cream[0] * g, cream[1] * g, cream[2] * g]; };
      for (let x = 0; x < m; x++) for (let y = 0; y < (lod === 2 ? 1 : 2); y++) { const u0 = x / m, u1 = (x + 1) / m, H = lod === 2 ? 1 : 2, v0 = y / H, v1 = (y + 1) / H, P3 = (u: number, v: number): [number, number, number] => [p + (q - p) * u, y0 + (y1 - y0) * v, P]; k.lit('globe', [P3(u0, v0), P3(u1, v0), P3(u1, v1), P3(u0, v1)], [0, 1, 2, 3].map((): [number, number, number] => [0, 0, 1]), [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]); } }
    k.uvMap = null;
    // what it throws on the sidewalk below and on the brick over it (after dusk, additive; it never closes before one)
    { const c = (a + b) / 2, hw = (b - a) / 2 - 0.2; k.rgb = [2.3, hw + 20, 0.12]; k.uvMap = (s2, _y, d2) => [s2 - c, Math.max(0, d2 - P) * 0.8 + 0.3]; pavePool(k, a - 1.6, b + 1.6, 0.02, 4.4); k.rgb = [0.42, hw + 20, 0.1]; k.uvMap = (s2, y) => [s2 - c, 0.45 + (y - y1) * 2.1]; k.wall('pavespill', a, b, y1 + 0.06, y1 + 1.4, 0.05); k.rgb = null; k.uvMap = null; }
    k.uvMap = null; k.col = [0.1, 0.1, 0.1]; k.wall('paint', a1, b1, y0, y1, P - 0.02);
    k.col = [0.8, 0.14, 0.008]; k.uvMap = () => [0.5, 9000.5]; letters(k, 'globe', 'FRANKLY ORANGE', big, y0 + 0.46, P + 0.012, 0.5, 0.012, lod, 0.08); k.uvMap = null;
    k.col = ink; letters(k, 'paint', 'FRANKFURTERS', big - 2.6, y0 + 0.12, P + 0.012, 0.17, 0.012, lod, 0.1); letters(k, 'paint', 'HAMBURGERS', big, y0 + 0.12, P + 0.012, 0.17, 0.012, lod, 0.1); letters(k, 'paint', 'COLD DRINKS', big + 2.5, y0 + 0.12, P + 0.012, 0.17, 0.012, lod, 0.1);
  }
  // the gable: brick between stone edges, a pair of windows and the tablet
  k.f = fifth; k.resetState(); const g0 = 26.4, top = 31.6, c = 4.35, steps: [number, number, number][] = [[3.5, g0, 28.3], [2.5, 28.3, 30.1], [1.35, 30.1, top]];
  for (const [hw, a, b] of steps) { k.col = null; k.grime = 0.92; k.box('brick', c - hw, c + hw, a, b, -0.4, 0.06, ['bottom'], 0.95, 0.9); k.grime = 1; k.box(WS, c - hw - 0.1, c + hw + 0.1, b, b + 0.2, -0.45, 0.16, [], 1, 0.6); if (lod < 2) for (const e of [-1, 1]) k.box(WS, c + e * hw - 0.16, c + e * hw + 0.16, a, b, 0.02, 0.12, ['back', 'top', 'bottom'], 1, 0.9); }
  k.col = [0.045, 0.048, 0.05]; for (const s of [-0.75, 0.75]) k.wall('paint', c + s - 0.5, c + s + 0.5, 26.9, 28.9, 0.075); k.col = null; k.grime = 1;
  if (lod < 2) for (const s of [-0.75, 0.75]) { for (const e of [-0.6, 0.6]) k.box(WS, c + s + e - 0.1, c + s + e + 0.1, 26.8, 29, 0.06, 0.15, ['back', 'bottom']); k.box(WS, c + s - 0.7, c + s + 0.7, 28.9, 29.12, 0.06, 0.16, ['back']); }
  k.box(WS, c - 0.85, c + 0.85, 30.25, 31.25, 0.06, 0.14, ['back']); k.col = [0.2, 0.18, 0.16]; letters(k, 'paint', '1883', c, 30.5, 0.145, 0.5, 0.015, lod, 0.12); k.col = null;
}
