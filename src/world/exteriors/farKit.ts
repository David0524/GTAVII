/** Draws a hand-made building's far version in the one material the whole city's far fronts share ('farwall', far.ts): plain faces get their color alone,
 *  windows are drawn floor by floor in the shader. */
import type { Kit, MatKey } from './kit';
type V3 = [number, number, number];

/** every wall, box and strip this kit draws from now on goes to 'farwall' (lamps stay what they are); `stone`: the color of parts drawn without one */
const done = new WeakMap<Kit, { set(c: V3): void; api: FarApi }>();
interface FarApi { windows(a: number, b: number, y0: number, y1: number, rows: number, n?: number, full?: boolean, d?: number): void }
export function farOnly(k: Kit, stone0: V3): FarApi {
  // asked again for the same kit (once a face): the first wrapper goes on with the new color. A second one round it blanked every window from the second face on
  const had = done.get(k); if (had) { had.set(stone0); return had.api; }
  const poly = k.poly.bind(k); let win = false, cell = 1, stone = stone0;
  k.poly = (m: MatKey, pts, nl, g) => {
    if (m === 'globe') { poly(m, pts, nl, g); return; } const c = k.col, u = k.uvMap;
    if (!c) k.col = stone; if (!win) k.uvMap = () => [0, -5]; poly('farwall', pts, nl, g); k.col = c; k.uvMap = u;
  };
  const api: FarApi = {
    /** windows one above the other, `rows` storeys, `n` side by side; `full`: the glass fills the width (a strip between piers), or half of every bay */
    windows(a: number, b: number, y0: number, y1: number, rows: number, n = 1, full = true, d = 0) {
      const x0 = 64 * (cell % 60) + 8 * Math.floor(cell / 60); cell++; k.uvMap = (s, y) => [x0 + (full ? 0.25 + ((s - a) / (b - a)) * 0.5 : ((s - a) / (b - a)) * n), 400 + ((y - y0) / (y1 - y0)) * rows]; win = true; k.wall('paint', a, b, y0, y1, d); win = false; k.uvMap = null;
    },
  };
  done.set(k, { set: (c) => { stone = c; }, api }); return api;
}
