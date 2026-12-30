/** Writes public/data/interiors/shopfronts.json (names by room and by bay, for the game: src/interiors/shopList.ts) and docs/interiors/shopfronts.json (the full
 *  list): which shop is behind every street door. src/interiors/shopNames.ts says how it is decided.
 *  Run whenever the room index or narrative's signs change.   npx tsx tools/interiors/shopfronts.ts [--signs <folder with signs_*.json, default content>] [--check] [--open] [--fresh: forget the names given before] */
import fs from 'node:fs'; import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { KINDS } from '../../src/interiors/catalog';
import { planShopfronts, type WrittenShop } from '../../src/interiors/shopNames';
const A = process.argv, dir = A.includes('--signs') ? A[A.indexOf('--signs') + 1] : 'content';
const wire = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, idx = decodeIndex(wire, (k) => (KINDS as Record<string, { hours?: [string, string] }>)[k]?.hours);
const written = fs.readdirSync(dir).filter((f) => /^signs_.*\.json$/.test(f)).sort().flatMap((f) => ((JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { shops?: WrittenShop[] }).shops ?? []));
const story = new Map((JSON.parse(fs.readFileSync('content/interiors.json', 'utf8')) as { interiors: { id: string; name: string }[] }).interiors.map((i) => [i.id, i.name]));
const last = 'docs/interiors/shopfronts.json', prior = new Map(!A.includes('--fresh') && fs.existsSync(last) ? (JSON.parse(fs.readFileSync(last, 'utf8')) as { fronts: { unit: string; name: string; from: string }[] }).fronts.filter((f) => f.from === 'made').map((f) => [f.unit, f.name]) : []);
const { fronts, unplaced } = planShopfronts(idx.buildings, wire.streets, written, story, prior), from = (r: RegExp) => fronts.filter((f) => r.test(f.from)).length;
const full = JSON.stringify({ v: 1, fronts }).replace(/\},\{/g, '},\n{') + '\n', bays: Record<string, number> = {}; fronts.forEach((f, i) => { for (const [h, face, a, b] of f.bays ?? []) for (let q = a; q <= b; q++) bays[`${h}:${face}:${q}`] ??= i; });
const text = JSON.stringify({ v: 1, shops: fronts.map((f) => (f.window ? [f.unit, f.name, f.window] : [f.unit, f.name])), bays }) + '\n', FILES: [string, string][] = [['public/data/interiors/shopfronts.json', text], ['docs/interiors/shopfronts.json', full]];
if (A.includes('--check')) { const same = FILES.every(([f, t]) => fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t); console.log(same ? 'up to date' : 'out of date: run tools/interiors/shopfronts.ts'); process.exit(same ? 0 : 1); }
for (const [f, t] of FILES) fs.writeFileSync(f, t); console.log(`${fronts.length} fronts, ${(text.length / 1024).toFixed(0)} KB in the game: ${from(/^story$/)} story rooms, ${from(/^shopsign/)} of ${written.length} written shops hung, ${from(/^made$/)} made`);
if (A.includes('--open')) for (const w of unplaced) console.log(`  no room for ${w.id} (${w.trade ?? '?'}, ${w.address ?? ''} ${w.street ?? ''} ${w.mapIds ?? ''})`);
