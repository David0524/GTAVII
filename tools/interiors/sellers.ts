/**
 * Which shops sell. For every unlocked shop in the index: has it a counter (a 'shop' or 'service' marker with a shop id of content/shops.json)?
 * Nearest to the start first; and, along the avenues, how far it is to something to eat or drink (oversight's rule: about 150 m).
 *   npx tsx tools/interiors/sellers.ts [--at x,z] [--list 40]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { readChunk } from '../../src/shared/chunkFormat';
const D = path.resolve(import.meta.dirname, '../../public/data'), A = process.argv, opt = (k: string, d: string) => { const i = A.indexOf(k); return i > 0 ? A[i + 1] : d; };
/** a new game's first step (the Flatiron's prow) */
const [sx, sz] = opt('--at', '40,30').split(',').map(Number), HOMES = /^(tenement|loft|sro|apartment_lobby|church|union_hall)$/;
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(D, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const shops = new Map((JSON.parse(fs.readFileSync(path.resolve(D, '../../content/shops.json'), 'utf8')).shops as { id: string; type: string; for?: string[] }[]).map((s) => [s.id, s.type]));
const FOR = new Map((JSON.parse(fs.readFileSync(path.resolve(D, '../../content/shops.json'), 'utf8')).shops as { id: string; for?: string[] }[]).flatMap((s) => (s.for ?? []).map((k) => [k, s.id] as [string, string])));   // the engine gives an ordinary counter the shop of its kind
const FOOD = /diner|newsstand|food_counter|bar|concession|deli|bodega|coffee|cafe|candy|liquor/;
export interface Seller { id: string; kind: string; x: number; z: number; d: number; counter: boolean; shop?: string; food: boolean }
const out: Seller[] = [], chunks = new Map<string, ReturnType<typeof readChunk>['buildings']>();
for (const b of idx.buildings) for (const u of b.units) {
  if (u.locked || HOMES.test(u.kind)) continue; const key = `${b.i}_${b.j}`;
  if (!chunks.has(key)) { const q = fs.readFileSync(path.join(D, `chunks/${key}.bin`)); chunks.set(key, readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings); }
  const rec = chunks.get(key)!.find((q) => q.id === b.id), ring = rec ? Array.from(rec.rings[0], (v, n) => v + ((n % 2 ? b.j : b.i) + 0.5) * 200) : null;
  const m = buildInterior({ unit: u, building: b, quality: 'low', ring, street: '', noBake: true } as never).markers.filter((q) => q.type === 'shop' || q.type === 'service'), s = m.find((q) => q.shop)?.shop ?? (m.some((q) => q.type === 'shop') ? FOR.get(u.kind) : undefined);
  const x = u.ox + u.ux * u.door.t, z = u.oz + u.uz * u.door.t; out.push({ id: u.id, kind: u.kind, x, z, d: Math.hypot(x - sx, z - sz), counter: m.length > 0, shop: s && shops.has(s) ? s : undefined, food: !!s && FOOD.test(shops.get(s) ?? '') });
}
out.sort((a, b) => a.d - b.d); const n = +opt('--list', '25');
const by = new Map<string, [number, number, number]>(); for (const s of out) { const e = by.get(s.kind) ?? by.set(s.kind, [0, 0, 0]).get(s.kind)!; e[0]++; if (s.counter) e[1]++; if (s.shop) e[2]++; }
console.log('kind: open / with a counter / selling'); for (const [k, e] of [...by].sort((a, b) => b[1][0] - a[1][0])) console.log(`  ${k}: ${e.join(' / ')}`);
console.log(`\nnearest that sell nothing (${out.filter((s) => !s.shop).length} of ${out.length}):`); for (const s of out.filter((q) => !q.shop).slice(0, n)) console.log(`  ${s.d.toFixed(0)} m ${s.id} ${s.kind}${s.counter ? '' : ', no counter'}`);
const near = out.find((s) => s.shop); console.log(`nearest that sells: ${near ? `${near.d.toFixed(0)} m, ${near.id} (${near.shop})` : 'none'}`);
const streets = JSON.parse(fs.readFileSync(path.join(D, 'streets.json'), 'utf8')) as { n: string; p: number[] }[], eat = out.filter((s) => s.food), far: [number, string, number, number][] = []; let pts = 0;
for (const s of streets) if (/^(5th|6th|7th|8th|9th|Madison|Park|Lexington|3rd|10th) Avenue$|^Broadway$/.test(s.n)) for (let k = 2; k < s.p.length; k += 2) { const L = Math.hypot(s.p[k] - s.p[k - 2], s.p[k + 1] - s.p[k - 1]); for (let t = 0; t < L; t += 25) { const x = s.p[k - 2] + (s.p[k] - s.p[k - 2]) * t / L, z = s.p[k - 1] + (s.p[k + 1] - s.p[k - 1]) * t / L; pts++; const d = Math.min(Infinity, ...eat.map((e) => Math.hypot(e.x - x, e.z - z))); if (d > 150) far.push([d, s.n, x, z]); } }
far.sort((a, b) => b[0] - a[0]); console.log(`\navenues: ${pts} places looked at, ${far.length} more than 150 m from food`); const av = new Map<string, number>(); for (const f of far) av.set(f[1], (av.get(f[1]) ?? 0) + 1); console.log([...av].map(([a, c]) => `${a} ${c}`).join(', ')); for (const f of far.slice(0, 6)) console.log(`  ${f[0].toFixed(0)} m from ${f[1]} at ${f[2].toFixed(0)}, ${f[3].toFixed(0)}`);
