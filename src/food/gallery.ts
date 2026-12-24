/** Food in the interiors' test page (?interiors=1&gallery=..): the same set as in the game, lit from the same probes. */
import * as THREE from 'three/webgpu';
import type { BuiltInterior } from '../interiors/spec';
import { lightInVolume, personLight, softLimit } from '../interiors/runtime/peopleLight';
import type { InteriorLook } from '../interiors/runtime/material';
import { pickCell } from '../interiors/runtime/locate';
import { FoodSet } from './FoodSet';
import { FOOD_PLACES } from './places';

export async function galleryFood(built: BuiltInterior, look: InteriorLook, unit: string, parent: THREE.Object3D, low: boolean) {
  const at = FOOD_PLACES[unit]; if (!at?.length) return undefined;
  const set = new FoodSet(at, (x, y, z) => { const c = pickCell(built.cells, [x, y, z])?.cell as BuiltInterior['cells'][number] | undefined; return c?.irradiance ? softLimit(lightInVolume(c.irradiance, x, y, z, look, personLight())) : null; }, { low });
  parent.add(set.object); await set.ready; return set;
}
