/** Food in the interiors' test page (?interiors=1&gallery=..): the same set as in the game, lit from the same probes. */
import * as THREE from 'three/webgpu';
import type { BuiltInterior } from '../interiors/spec';
import { lightInVolume, personLight, softLimit } from '../interiors/runtime/peopleLight';
import type { InteriorLook } from '../interiors/runtime/material';
import { pickCell } from '../interiors/runtime/locate';
import { FoodSet, updateTogether } from './FoodSet';
import { Tops } from './tops';
import type { Placed } from './dish';
import { FOOD_SCENES, type FoodScene } from './scenes';
import { FOOD_BUDGET, FOOD_PLACES, ROOM_BUDGET } from './places';

const parse = (q: string): Placed[] => q.split(';').map((t) => { const [dish, x, y, z, yaw] = t.split(','); return { dish, x: +x, y: +y, z: +z, yaw: +(yaw ?? 0) }; });
export async function galleryFood(built: BuiltInterior, look: InteriorLook, unit: string, parent: THREE.Object3D, low: boolean) {
  // ?dish=pie,x,y,z,yaw;coffee,.. shows other dishes in place of the room's own. Otherwise all the room's groups, one set each, as RoomFood does
  const Q = new URLSearchParams(location.search).get('dish'), groups: [string, readonly Placed[]][] = Q ? [['', parse(Q)]] : Object.entries(FOOD_PLACES).filter(([k, l]) => l.length && k.split('#')[0] === unit); 
  // ?scene=m12.half (several with ;) puts the story's food down as RoomFood.place does
  for (const k of (new URLSearchParams(location.search).get('scene') ?? '').split(';')) { const [m, st] = k.split('.'), sc = (FOOD_SCENES as Record<string, Record<string, FoodScene>>)[m]?.[st]; if (sc?.room !== unit) continue; const key = unit + sc.name, i = groups.findIndex(([g]) => g === key); if (i >= 0) groups[i] = [key, sc.places]; else groups.push([key, sc.places]); }
  if (!groups.length) return undefined;
  const tops = new Tops(built.cells);
  const sets = groups.map(([key, at]) => new FoodSet(at, (x, y, z) => { const c = pickCell(built.cells, [x, y, z])?.cell as BuiltInterior['cells'][number] | undefined; return c?.irradiance ? tops.lift(x, y, z, look, softLimit(lightInVolume(c.irradiance, x, y, z, look, personLight()))) : null; }, { low, budget: FOOD_BUDGET[key] }));
  const object = new THREE.Group(); sets.forEach((s) => object.add(s.object)); parent.add(object); await Promise.all(sets.map((s) => s.ready));
  return { object, /** what the room's light points say (tools/food) */ probe: (x: number, y: number, z: number) => { const c = pickCell(built.cells, [x, y, z])?.cell as BuiltInterior['cells'][number] | undefined; return c?.irradiance ? { ...lightInVolume(c.irradiance, x, y, z, look, personLight()), cell: c.irradiance.cell, dims: c.irradiance.dims, origin: c.irradiance.origin } : null; }, update: (dt: number, eye: THREE.Vector3) => { const all = Q ? 0 : ROOM_BUDGET[unit]; if (all) updateTogether(sets.map((set, i) => ({ set, d: Math.min(...groups[i][1].map((p) => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z))) })), all, dt, eye); else sets.forEach((s) => s.update(dt, eye)); }, get stats() { return { steps: sets.flatMap((s) => s.stats.steps), tris: sets.reduce((n, s) => n + s.stats.tris, 0) }; } };
}
