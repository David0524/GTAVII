/**
 * Houses on and around 42nd Street that stand lower than the map's old record: their stair halls and flats in the interiors' index still climbed to the old
 * roof and showed over the new one (573 Ninth Avenue, December 31). Sets each house's floors and roof height to the front's own. Run after a new index comes in;
 * can be run again without harm.   npx tsx tools/exteriors/lowerRooms.ts
 */
import fs from 'node:fs';
import { AREA_BUILDINGS } from '../../src/world/exteriors/midtown42/index';
import type { WireIndex } from '../../src/interiors/indexFormat';
const F = 'public/data/interiors/index.json', raw = fs.readFileSync(F, 'utf8'), I = JSON.parse(raw) as WireIndex, HOUSES = [794, 1169, 2875, 3471, 3472, 3847, 3848]; let n = 0;
for (const b of I.b as unknown as (number | string)[][]) {
  if (!HOUSES.includes(b[0] as number)) continue; const h = Math.max(...Object.values(AREA_BUILDINGS).filter((s) => s.gameId === b[0]).map((s) => s.roofH)), top = Math.round(((b[9] as number) + h) * 100) / 100; if ((b[8] as number) <= top + 0.02) continue;
  console.log(`${b[0]}: roof ${b[8]} to ${top}, ${b[6]} floors to ${Math.max(1, Math.floor((h + 0.4) / (b[7] as number)))}`); b[6] = Math.max(1, Math.floor((h + 0.4) / (b[7] as number))); b[8] = top; n++;
}
if (n) fs.writeFileSync(F, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : '')); console.log(`${n} houses lowered`);
