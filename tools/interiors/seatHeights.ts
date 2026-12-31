/**
 * Every seat people take in the rooms: its real top above the floor, and the counter or table before it (kit/seats.ts).
 *   node --import tsx tools/interiors/seatHeights.ts [--each 3] [--json out.json]     all story rooms, and --each shops of every other kind
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
const D = path.resolve(import.meta.dirname, '../../public/data'), A = process.argv, opt = (k: string, d: string) => { const i = A.indexOf(k); return i > 0 ? A[i + 1] : d; };
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(D, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined), each = +opt('--each', '3'), seen = new Map<string, number>(), rows: Record<string, unknown>[] = []; let missing = 0, odd = 0;
for (const b of idx.buildings) for (const u of b.units) {
  if (u.kind !== 'hero') { const n = seen.get(u.kind) ?? 0; if (n >= each) continue; seen.set(u.kind, n + 1); }
  const B = buildInterior({ unit: u, building: b, quality: 'high', ring: null, street: '', noBake: true } as unknown as Parameters<typeof buildInterior>[0]);
  const lines = new Map<string, { n: number; s: string }>();
  for (const s of B.slots) if (s.pose === 'sit') { const q = s.sitting; if (!q) { missing++; console.log(`  NO SEAT ${u.id} ${s.role} at ${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)}`); continue; }
    const h = q.top - q.floor, said = s.y + (s.seat ?? 0.47) - q.floor, t = q.table === undefined ? '-' : (q.table - q.floor).toFixed(2); rows.push({ unit: u.id, kind: u.kind, slot: s.id, role: s.role, seat: +h.toFixed(3), table: q.table === undefined ? null : +(q.table - q.floor).toFixed(3), said: +said.toFixed(3) });
    const off = Math.abs(h - said) > 0.05; if (off) odd++; const k = `${s.role} seat ${h.toFixed(2)} table ${t}${off ? ` (slot says ${said.toFixed(2)})` : ''}`; const l = lines.get(k) ?? { n: 0, s: k }; l.n++; lines.set(k, l); }
  if (lines.size) console.log(`${u.id} [${u.kind}]: ${[...lines.values()].map((l) => `${l.n} x ${l.s}`).join('; ')}`);
}
console.log(`${rows.length} seats, ${missing} without a seat found, ${odd} where the slot's own number is off by more than 5 cm`);
if (opt('--json', '')) fs.writeFileSync(opt('--json', ''), JSON.stringify(rows));
