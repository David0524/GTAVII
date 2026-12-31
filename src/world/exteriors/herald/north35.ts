/** W 35th St, south side from Seventh to Eighth: the backs of the 34th St block, garment lofts of 1924 stepping back from the 23rd meter up under the
 *  1916 zoning law. Steps measured from the public laser survey (docs/exteriors/n35_massing.json). */
import { LOFTS } from './lofts'; import { MORE34 } from './more34'; import { NORTH34 } from './north34'; import { split } from './real34';
import type { BuildingSpec } from '../facade';
import { ENAMEL, rowSpec, type RowPrev } from '../rowKit';
import { setbackSpecs, type SetbackStyle } from '../setback';
import { N35_FRONTS } from './north35Fronts';
import { N35_SETBACKS } from './north35Setbacks';

/** in walking order; neighbors differ in brick, bay and window rhythm */
const WALK = [920022, 2635, 338, 2828, 3020, 933, 2725, 2059];
const STYLE: Record<number, SetbackStyle> = {
  2635: { wall: 'terracotta_buff', manner: 2 } /* pale brick: the city's photograph of block 784 lot 51 */, 2828: { wall: 'terracotta_buff', manner: 0 }, 3020: { wall: 'brick', manner: 1, brick: 1 }, 933: { wall: 'brick', manner: 3, brick: 0 }, 2725: { wall: 'terracotta_buff', manner: 4 },
};
const specs: BuildingSpec[] = [], groups: Record<string, string[]> = {}; let prev: RowPrev | undefined, last: { manner: number; brick: number } | undefined;
for (const id of WALK) {
  const front = N35_FRONTS.find((f) => f.id === id)!, steps = N35_SETBACKS.find((s) => s.id === id); let own: BuildingSpec[];
  if (steps) { const r = setbackSpecs(steps, front, STYLE[id], last); last = r; own = r.specs; }
  else { const r = rowSpec(front, prev), n = id % ENAMEL.length; prev = r; own = NORTH34[id] ?? LOFTS[id] ?? MORE34[id] ? split(r.spec, NORTH34[id] ?? LOFTS[id] ?? MORE34[id]) : [front.faces.some((q) => Math.hypot(q[2] - q[0], q[3] - q[1]) > 16) ? { ...r.spec, enamels: [...ENAMEL.slice(n), ...ENAMEL.slice(0, n)] } : r.spec]; }
  const g = id === 338 ? 'n35_920022' : `n35_${id}`; // (the low house swaps with the narrow front two doors away)
  specs.push(...own); groups[g] = [...(groups[g] ?? []), ...own.map((s) => s.id)];
}
export const N35: Record<string, BuildingSpec> = Object.fromEntries(specs.map((s) => [s.id, s]));
export const N35_GROUPS = groups;
