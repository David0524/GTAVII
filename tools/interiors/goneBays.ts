/** Writes src/interiors/goneBays.json: the shop bays of exteriors' fronts whose room is not in the index (taken out, or never fitted), as
 *  '<front id>/<room id>'. slice.ts leaves the room out there, so the front draws its own mapped shop window instead of clear glass onto
 *  nothing; slice_bays.json keeps the bay's trade. Run after anything that takes rooms out or fits them.   npx tsx tools/interiors/goneBays.ts */
import fs from 'node:fs';
import { decodeIndex } from '../../src/interiors/indexFormat';
import { goneBays } from '../../src/interiors/slice';

const units = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings.flatMap((b) => b.units), gone = goneBays(units);
fs.writeFileSync('src/interiors/goneBays.json', JSON.stringify(gone, null, 0).replace(/","/g, '",\n"') + '\n');
const bays = JSON.parse(fs.readFileSync('public/data/interiors/slice_bays.json', 'utf8')) as { id: string; unit: string | null }[], set = new Set(gone); let n = 0;
for (const b of bays) if (b.unit && set.has(`${b.id.split(':')[0]}/${b.unit}`)) { b.unit = null; n++; }
fs.writeFileSync('public/data/interiors/slice_bays.json', JSON.stringify(bays));
console.log(gone.length, 'rooms gone,', n, 'bays closed');
