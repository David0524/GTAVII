/** What this area's buildings put on the sidewalk: the department store's pedestals and the Empire State's shop fronts. As boxes on the ground, and as
 *  the circles the sim's walkers step around (Simulation.setObstacles, next to the street furniture). World meters. */
import { SHOP_FOOT } from './empire';
import { PEDESTAL_FOOT } from './store';

type P2 = [number, number];
/** a box standing on the wall line a..b, `out` meters deep; the street is on the right hand of a → b in x, z */
export const STAND_OUT: { a: P2; b: P2; out: number }[] = [...PEDESTAL_FOOT, ...SHOP_FOOT].map(([a, b, out]) => ({ a, b, out }));
/** circles that cover the outer edge of each box to within 15 cm */
export const STAND_OUT_CIRCLES: { x: number; z: number; r: number }[] = STAND_OUT.flatMap(({ a, b, out }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], r = 1, step = 1.05, m = Math.max(1, Math.ceil((L - 1) / step));
  return Array.from({ length: m }, (_, i) => { const s = m === 1 ? L / 2 : 0.5 + ((L - 1) * i) / (m - 1); return { x: a[0] + t[0] * s + n[0] * (out - r), z: a[1] + t[1] * s + n[1] * (out - r), r }; });
});
