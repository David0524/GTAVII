/**
 * The warm-up's list (src/characters/render/warmLayouts.json) read off real people: the whole named cast and 60 passers-by.
 *   npx tsx tools/characters/warmLayouts.ts [--write]
 */
import fs from 'node:fs';
import { peopleLayouts } from './lib/warmPeople';

const { layouts, others } = await peopleLayouts(60), file = new URL('../../src/characters/render/warmLayouts.json', import.meta.url);
for (const l of layouts) console.log(l.kind, `${l.bones} bones,`, l.attrs.map((a) => a[0]).join(' ')); console.log('not in the list (their own builders, or a material of each person):', [...others].join(', '));
if (process.argv.includes('--write')) fs.writeFileSync(file, `[\n${layouts.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
process.exit(0); // (the factory's timers)
