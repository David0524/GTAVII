/**
 * Every interior id used in content/ must lead to a built room, and the room must stand near its written address.
 *   npx tsx tools/interiors/contentRooms.ts [git ref with content/, default: the working tree]     exit code 1 on a missing room
 * A room is a unit of its own (public/data/interiors/index.json) or a cell inside a parent hero (heroChildren.ts, Kit.unitOf);
 * parents are built here, so a listed child whose cell is gone is reported too. Address distance is a warning only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { decodeIndex, type WireIndex, type UnitRec, type BuildingIdx } from '../../src/interiors/indexFormat';
import { HERO_CHILDREN } from '../../src/interiors/heroChildren';
import { buildInterior } from '../../src/interiors/build';
const ROOT = path.resolve(import.meta.dirname, '../..'), ref = process.argv[2];
const files = (ref ? execSync(`git ls-tree -r --name-only ${ref} content`, { cwd: ROOT, encoding: 'utf8' }).split('\n') : fs.readdirSync(path.join(ROOT, 'content'), { recursive: true }).map((f) => `content/${String(f)}`)).filter((f) => f.endsWith('.json'));
const read = (f: string) => (ref ? execSync(`git show ${ref}:${f}`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 }) : fs.readFileSync(path.join(ROOT, f), 'utf8'));
const used = new Map<string, Set<string>>();
for (const f of files) for (const m of read(f).matchAll(/interior\.[a-z0-9_]+/g)) (used.get(m[0]) ?? used.set(m[0], new Set()).get(m[0])!).add(f.slice(8));
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const units = new Map<string, { b: BuildingIdx; u: UnitRec }>(); for (const b of idx.buildings) for (const u of b.units) if (u.kind === 'hero' || u.id.startsWith('interior.')) units.set(u.id, { b, u });
// rooms inside heroes: build each hero once and list its cells
const rooms = new Map<string, string>();
if ([...used.keys()].some((id) => !units.has(id))) for (const [id, { b, u }] of units) { const B = buildInterior({ unit: u, building: b, quality: 'low', ring: null, street: '' }); for (const c of B.cells) for (const n of [c.name, c.unit]) if (n?.startsWith('interior.') && n !== id) rooms.set(n, id); }
const missing: string[] = []; let child = 0;
for (const id of [...used.keys()].sort()) { if (units.has(id)) continue; const parent = rooms.get(id); if (!parent) missing.push(`${id} (used in ${[...used.get(id)!].slice(0, 4).join(', ')})`); else { child++; if (HERO_CHILDREN[id] !== parent) console.log(`note: ${id} is a room of ${parent} but is not in heroChildren.ts, so ensure('${id}') will not load it`); } }
for (const [id, p] of Object.entries(HERO_CHILDREN)) if (rooms.size && rooms.get(id) !== p) missing.push(`${id} (heroChildren.ts says ${p}, which builds no such room)`);
// addresses: distance from the room's door to the nearest frontage on each street it names
const key = (s: string) => s.toLowerCase().replace(/\bwest\b/g, 'w').replace(/\beast\b/g, 'e').replace(/\bstreet\b/g, 'st').replace(/\bavenue\b/g, 'ave').replace(/(\d+)(st|nd|rd|th)\b/g, '$1').replace(/\s+/g, ' ').trim();
const names = new Map(idx.streets.map((s, i) => [key(s), i])), list = JSON.parse(read('content/interiors.json')).interiors as { id: string; address?: string }[]; let far = 0;
for (const { id, address } of list) { const p = units.get(id); if (!p || !address) continue;
  for (const m of address.matchAll(/\b([WE] \d+(?:st|nd|rd|th) St|\d+(?:st|nd|rd|th) Ave|Broadway|Madison Ave|Park Ave|Lexington Ave)\b/g)) { const si = names.get(key(m[1])); if (si === undefined) continue; let d = Infinity;
    for (const b of idx.buildings) for (const e of b.frontage) if (e[4] === si) for (const t of [0, 0.5, 1]) d = Math.min(d, Math.hypot(e[0] + (e[2] - e[0]) * t - p.u.ox, e[1] + (e[3] - e[1]) * t - p.u.oz)); if (d > 170) { far++; console.log(`far from its address: ${id} is ${d.toFixed(0)} m from ${m[1]} ("${address}")`); } } }
console.log(`${used.size} interior ids in ${files.length} content files${ref ? ` at ${ref}` : ''}: ${used.size - child - missing.length} units, ${child} rooms inside heroes, ${missing.length} missing, ${far} far from an address`);
for (const m of missing) console.log(`  missing: ${m}`); process.exitCode = missing.length ? 1 : 0;
