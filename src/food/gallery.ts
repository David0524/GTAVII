/** Food in the interiors' test page (?interiors=1&gallery=..): the same set as in the game, lit from the same probes. */
import * as THREE from 'three/webgpu';
import type { BuiltInterior } from '../interiors/spec';
import { lightInVolume, personLight, softLimit } from '../interiors/runtime/peopleLight';
import type { InteriorLook } from '../interiors/runtime/material';
import { pickCell } from '../interiors/runtime/locate';
import { FoodSet } from './FoodSet';
import type { Placed } from './dish';
import { FOOD_PLACES } from './places';

export async function galleryFood(built: BuiltInterior, look: InteriorLook, unit: string, parent: THREE.Object3D, low: boolean) {
  // ?dish=pie,x,y,z,yaw;coffee,.. shows other dishes in place of the room's own
  const q = new URLSearchParams(location.search).get('dish'), at: readonly Placed[] | undefined = q ? q.split(';').map((t) => { const [dish, x, y, z, yaw] = t.split(','); return { dish, x: +x, y: +y, z: +z, yaw: +(yaw ?? 0) }; }) : FOOD_PLACES[unit]; if (!at?.length) return undefined;
  const set = new FoodSet(at, (x, y, z) => { const c = pickCell(built.cells, [x, y, z])?.cell as BuiltInterior['cells'][number] | undefined; return c?.irradiance ? softLimit(lightInVolume(c.irradiance, x, y, z, look, personLight())) : null; }, { low });
  parent.add(set.object); await set.ready; return set;
}
