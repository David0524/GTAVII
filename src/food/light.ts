/** the measure of light the rooms hand out (interiors runtime/peopleLight.ts) */
export interface DishLight { fillUp: number[]; fillDown: number[]; key: number[]; dir: number[] }
const lum = (c: readonly number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
/**
 * Rooms on the quick bake know how much light there is but not where from. Food needs a direction to look moist and rounded, and a table
 * under ceiling lamps gets far more light than the average round it: there, lamps above and a little to the side are made up, so a white
 * plate shows as bright as a white table top beside it. Measured rooms pass through unchanged.
 */
export function shapeLight(l: DishLight): DishLight {
  const mean = [0, 1, 2].map((i) => (l.fillUp[i] + l.fillDown[i]) / 2); if (lum(l.key) > 0.08 * lum(mean)) return l;
  return { fillUp: mean.map((v) => v * 0.95), fillDown: mean.map((v) => v * 0.6), key: mean.map((v, i) => v * 1.0 + l.key[i]), dir: [0.36, 0.86, -0.36] };
}

/** the one switch for the swung light below: off when the engine lights rooms for real (?foodside=0) */
export const SIDE_LIGHT = { on: typeof location === 'undefined' || !/[?&]foodside=0/.test(location.search) };
/**
 * Light from behind the eater's back (a shop window, mostly) shows food flat: no side in shade, every shadow hidden behind what casts it.
 * For one table the key is swung round to the side it is nearer to, a little beyond the eater's left or right, and lowered: `eater` points
 * from the plates to whoever eats (x, z). Its strength on what faces up stays. Where the light already comes from the side or from beyond, or
 * people sit all round (`eater` near zero), it is left alone.
 */
export function sideLight(l: DishLight, eater: readonly [number, number]): DishLight {
  if (!SIDE_LIGHT.on) return l;
  const e = Math.hypot(eater[0], eater[1]), [x, y, z] = l.dir, h = Math.hypot(x, z); if (e < 0.5 || y < 0.05) return l;
  const ex = eater[0] / e, ez = eater[1] / e, front = h > 0.02 ? (x * ex + z * ez) / h : 1, right = x * ez - z * ex; if (front < -0.2) return l;
  const sg = right >= 0 ? 1 : -1, y1 = Math.min(y, 0.72), r = Math.sqrt(1 - y1 * y1), a = -0.34, b = Math.sqrt(1 - a * a) * sg, k = Math.min(1.35, y / y1);
  return { ...l, key: l.key.map((v) => v * k), dir: [(ex * a + ez * b) * r, y1, (ez * a - ex * b) * r] };
}
