/**
 * Falls, lying, getting up: the lowest point of the skinned body over the clip (cm, 0 = the ground), and what it is.
 *   npx tsx tools/characters/ground-depth.ts [--q oldfloor] [seed ...]
 */
import fs from 'node:fs';
const args = process.argv.slice(2), qi = args.indexOf('--q'); if (qi >= 0) (globalThis as { location?: unknown }).location = { search: `?${args.splice(qi, 2)[1]}` };
const { groundDepth } = await import('./lib/groundDepth.ts');
for (const seed of args.length ? args.map(Number) : [101, 7, 33, 90]) { const r = await groundDepth(seed, fs); console.log(r.who); for (const c of r.clips) console.log(`  ${c.name.padEnd(13)} lowest ${(c.min * 100).toFixed(1).padStart(6)} cm at ${(c.at * 100).toFixed(0).padStart(3)} % (${c.joint})   along it ${c.along.map((x) => (x * 100).toFixed(0).padStart(4)).join('')}`); }
