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
