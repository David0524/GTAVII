/** Building research's table (docs/research/buildings/kit/rows.json on claude/building-research-74-west) → src/world/exteriors/garment/researched.ts: a front record for every plain row house
 *  of this area that has none written by hand. Never edit the output: mend the row (tell research) or this reader. What is left out, and why, goes to the screen.
 *    npx tsx tools/exteriors/garment_research.ts <rows.json> */
import fs from 'node:fs';
import { GARMENT_FRONTS } from '../../src/world/exteriors/garment/fronts';
import { GARMENT_FRONTS_EAST } from '../../src/world/exteriors/garment/frontsEast';
import { HAND_RECORDS, type Rec } from '../../src/world/exteriors/garment/records';
import { GARMENT_SETBACKS } from '../../src/world/exteriors/garment/setbacks';
/** houses with drawing of their own in garment/index.ts and walls.ts */
const OWN = new Set([522, 2842, 2382, 2548, 309, 3925, 920157, 2264, 4586, 2214, 340, 462, 1282]);
const sb = new Set(GARMENT_SETBACKS.flatMap((q) => [q.id, ...(q.slices ?? [])])), F = new Map([...GARMENT_FRONTS, ...GARMENT_FRONTS_EAST].map((q) => [q.id, q]));
const TRIM: Record<string, [number, number, number]> = { dark: [0.035, 0.034, 0.033], brown: [0.13, 0.085, 0.06], pale: [0.42, 0.4, 0.35], cream: [0.45, 0.4, 0.3], white: [0.5, 0.49, 0.46], gray: [0.2, 0.2, 0.195], green: [0.07, 0.11, 0.085], tan: [0.3, 0.23, 0.16] };
const out: [number, Rec][] = [], left: string[] = [];
for (const r of JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).rows) {
  const f = F.get(r.id); if (!f || !f.faces.length || sb.has(r.id) || HAND_RECORDS[r.id]) continue;
  const why = OWN.has(r.id) ? 'drawn by hand' : r.note ? r.note : !r.wall ? 'no wall' : !r.window || r.window === 'blank panels' ? `window ${r.window}` : ''; if (why) { left.push(`${r.id} ${r.address}: ${why}`); continue; }
  const words = (r.words ?? '').toLowerCase(), fits = (n: number) => { const h = (f.h - 4.1 - 0.9) / Math.max(1, n - 1); return n > 1 && h > 2.55 && h < 5.6; }; let n = r.storeys as number, c: Rec['c'] = r.conf === 'A' || r.conf === 'B' ? 'B' : r.conf === 'D' ? 'D' : 'C';
  if (n === 1 && f.h < 7) { left.push(`${r.id} ${r.address}: one story`); continue; } if (!fits(n)) { const g = Math.max(2, Math.round((f.h - 5) / 3.6) + 1); left.push(`${r.id} ${r.address}: ${n} stories do not fit ${f.h} m, drawn with ${g}`); n = g; }
  const up = n - 1, stone = r.material === 'limestone', wall: Rec['wall'] = r.wall === 'redbrown' ? 'darkred' : r.wall === 'pale' ? (stone ? 'stone' : 'cream') : r.material === 'terracotta' ? 'buff' : r.wall === 'white' && stone ? 'stone' : r.wall === 'brick' ? 'red' : r.wall;
  const all = ({ paired: 'pair', triple: 'three', band: 'show' } as Record<string, 'pair' | 'three' | 'show' | undefined>)[r.window], some: string[] = r.windowSome ?? [], rows: NonNullable<Rec['rows']> = [];
  const crowd = (w: number) => { const L = Math.max(...f.faces.map((q) => Math.hypot(q[2] - q[0], q[3] - q[1]))); return r.bays ? L / r.bays < w : false; }; // (more window groups than the wall has room for: the row counted single windows)
  const kind = all && crowd(all === 'three' ? 2.6 : all === 'pair' ? 3.1 : 2.1) ? undefined : all; if (all && !kind) left.push(`${r.id} ${r.address}: ${r.bays} bays of ${r.window} windows are too tight, drawn single`);
  if (r.window === 'arched') for (let i = 0; i < up; i++) rows[i] = 'arch'; else if (some.includes('arched') && up > 1) { for (let i = 0; i < up - 1; i++) rows[i] = kind ?? 'one'; rows[up - 1] = kind === 'pair' ? 'arches' : kind ? kind : 'arch'; }
  if (r.second === 'show window') rows[0] = 'show';
  const way = r.ave && !r.street ? 'ave' : 'side', q: Rec = { c, up, ...(r.bays ? { [way]: r.bays } : {}), wall, heads: r.heads === 'hood' ? 'hood' : r.heads === 'lintel' || stone || n > 7 ? 'lintel' : r.heads === 'arched' ? 'brick' : r.id % 2 ? 'lintel' : 'brick', crown: r.crown === 'bracket' ? 'bracket' : n > 7 && r.id % 3 === 0 && r.crown !== 'plain' ? 'corbel' : 'parapet',
    ...(r.trim && TRIM[r.trim] ? { trim: TRIM[r.trim] } : {}), ...(kind ? { all: kind } : {}), ...(rows.length ? { rows: Array.from(rows, (v) => v ?? kind ?? 'one') } : {}), ...(n > 5 && !stone && /(stone|pale|light|white) (base|lower|ground)|(base|lower floors?) of (pale |light )?stone/.test(words) ? { base: n > 9 ? 2 : 1 } : {}), ...(kind && n > 4 && /pier/.test(words) ? { piers: true } : {}), ...(r.fire && (r.bays ?? 3) > 1 ? { fe: [[way, 'm', r.bays > 2 ? 2 : 1]] } : {}), ...(r.ground === 'house door' ? { noShops: true } : {}) } as Rec;
  out.push([r.id, q]);
}
out.sort((a, b) => a[0] - b[0]);
fs.writeFileSync('src/world/exteriors/garment/researched.ts', `/** Made by tools/exteriors/garment_research.ts from building research 2's table (read from city photographs of 1983 to 1988: shape, floors, windows and brick are safe for 1974, paint may be later). Do not edit. */\nimport type { Rec } from './records';\nexport const RESEARCHED: Record<number, Rec> = {\n${out.map(([id, q]) => `  ${id}: ${JSON.stringify(q).replace(/"(\w+)":/g, '$1: ').replace(/,(\w+: )/g, ', $1').replace(/"/g, "'")},`).join('\n')}\n};\n`);
console.log(`${out.length} records\n${left.join('\n')}`);
