/**
 * Variety helpers for placed cars (oversight: "no two identical cars sit adjacent").
 *
 * A car's look is its model plus its palette paint (registry.resolve; the per-car shade drift is ignored). Two different variants can still resolve to the
 * same look, so a placer that only makes neighbouring variants differ is not enough. `distinctVariant` takes the
 * variant a slot hashed to and the looks of the cars already placed next to it, and steps the variant until the
 * look differs from all of them. It is deterministic (the same slot and neighbours always give the same answer),
 * cheap (a few `resolve` calls), and works for sim's parked slots, cab stands and spawn queues alike.
 *
 * Fleet classes with one livery (taxis, police) may not find a different look within the step budget; then the
 * original variant is kept (a rank of yellow cabs is a real 1974 sight; their dirt and wear still differ).
 */
import type { VehicleClass } from '../shared/traffic';
import { resolve } from './registry';
import { MODEL_BY_ID } from './models';
import { variantOf } from './assets';

/** The look of a placed car: model id + paint hex. Equal keys mean identical-looking cars. */
export function lookKey(vclass: VehicleClass | string, variant: number): string {
  const r = resolve(vclass as VehicleClass, variant);
  const spec = MODEL_BY_ID.get(r.modelId);
  // the palette colour, not the per-car shade: two cars a shade apart still read as the same car side by side
  return r.modelId + (spec ? '#' + variantOf(spec, variant).paintBase.toString(16) : r.paint);
}

/**
 * A variant for `vclass` whose look differs from every neighbour's (`[vclass, variant]` pairs, typically the car
 * ahead and the car behind at the kerb). Starts from `variant` and tries `variant + k * 7919` for k = 1..maxSteps.
 */
export function distinctVariant(vclass: VehicleClass | string, variant: number, neighbours: readonly (readonly [VehicleClass | string, number])[], maxSteps = 12): number {
  if (!neighbours.length) return variant;
  const taken = new Set(neighbours.map(([c, v]) => lookKey(c, v)));
  for (let k = 0; k <= maxSteps; k++) {
    const v = (variant + k * 7919) >>> 0;
    if (!taken.has(lookKey(vclass, v))) return v;
  }
  return variant;
}
