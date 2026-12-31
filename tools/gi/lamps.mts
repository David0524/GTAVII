/** Every street, park and other fixed lamp the game lights with (main.ts outdoorLamps), for the bake, its checks and the light list. */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './scene.mts';
import { placeStreetLights, lampsOf } from '../../src/world/StreetLights';
import { CURB_HEIGHT, heightAt } from '../../src/shared/terrain';
export interface BakeLamp { x: number; y: number; z: number; kind: number; ax: number; az: number }
export async function allLamps(): Promise<BakeLamp[]> {
  const J = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8')), sheds = path.join(ROOT, 'src/world/streets/siteSheds.ts'); // (streets' lamps under scaffolds and the twin lamps at Fifth and 23rd: in the game once their branch is)
  const more = fs.existsSync(sheds) && /export const shedLampList/.test(fs.readFileSync(sheds, 'utf8')) ? ((await import(sheds)) as { shedLampList(): BakeLamp[] }).shedLampList() : [];
  return [...lampsOf(placeStreetLights(J('streets.json'))), ...(J('parks.json').lamps as number[][]).map(([x, z]) => ({ x, y: heightAt(x, z) + CURB_HEIGHT + 3.85, z, ax: 0, az: 0, kind: 2 })), ...more];
}
