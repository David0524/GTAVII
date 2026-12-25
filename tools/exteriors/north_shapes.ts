/** The outlines of src/shared/chunkFormat.ts (RESHAPED, NOT_THERE) as a list for the city data: npx tsx tools/exteriors/north_shapes.ts
 *  { gone: [ids], houses: [{ from, id, year?, floors?, height, minHeight?, ring? }] }: `from` is the map's record that gives way (its first house keeps the
 *  record's use and style); no ring: only the height changes. Rings in world x, z. When the city data has them, both lists in chunkFormat.ts can go. */
import fs from 'node:fs'; import { NOT_THERE, RESHAPED } from '../../src/shared/chunkFormat';
const houses = [...RESHAPED].flatMap(([from, l]) => l.map((q) => ({ from, ...q, ...(q.ring ? { ring: Array.from({ length: q.ring.length / 2 }, (_, k) => [q.ring![k * 2], q.ring![k * 2 + 1]]) } : {}) })));
fs.writeFileSync('docs/exteriors/north_shapes.json', `{\n "gone": ${JSON.stringify([...NOT_THERE])},\n "houses": [\n${houses.map((h) => '  ' + JSON.stringify(h)).join(',\n')}\n ]\n}\n`); console.log(NOT_THERE.size, 'gone,', houses.length, 'houses');
