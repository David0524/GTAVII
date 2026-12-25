/**
 * Occupant check over every kind of unit (8 of each, all heroes and slice shops): nobody floats or stands on a seat, seated
 * people have a seat, churchgoers face the altar and moviegoers the screen, and staff at a wall have
 * their backs to it (ticket windows in a wall and staff facing the street front are left out).
 *   npx tsx tools/interiors/slotScan.ts        exit code 1 when anything is found
 * A slot faces (sin yaw, cos yaw) in the unit's frame (spec.ts SlotOut).
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex, type UnitRec, type BuildingIdx } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { validateBuilt } from '../../src/interiors/validate';
import { readChunk } from '../../src/shared/chunkFormat';
const R = path.resolve(import.meta.dirname, '../../public/data');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(R, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const per = new Map<string, { b: BuildingIdx; u: UnitRec }[]>();
for (const b of idx.buildings) for (const u of b.units) { const k = u.kind === 'hero' || /^b\d+s\d+$/.test(u.id) ? u.id : u.kind; per.set(k, [...(per.get(k) ?? []), { b, u }]); }
/** known and accepted: a car on a lift, a towel on a roof */
const SKIP = /vehicle_on_lift|sunbather/, STAFF = /shopkeeper|counterman|desk_clerk|bartender|cashier|concession|cigar_stand|doorman|guard|starter|attendant|cobbler|tailor|rack_man|speaker|barber$|beautician/;
const out = new Map<string, number>(); let built = 0, seen = 0;
for (const [kind, L] of per) for (const { b, u } of L.filter((_, i) => i % Math.max(1, Math.floor(L.length / 8)) === 0).slice(0, 8)) {
  const buf = fs.readFileSync(path.join(R, `chunks/${b.i}_${b.j}.bin`)), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer).buildings.find((x) => x.id === b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
  const B = buildInterior({ unit: u, building: b, quality: 'high', ring, street: '', debug: true }); built++;
  const hit = (d: string) => { const k = `${kind} | ${d}`; out.set(k, (out.get(k) ?? 0) + 1); };
  for (const i of validateBuilt(B, { unit: u, building: b })) if (i.kind === 'slot' && /floats|\(sit\)|\(lie\)|inside a collider|outside every cell/.test(i.detail) && !SKIP.test(i.detail)) hit(i.detail.replace(/\d+\.\d+/g, (m) => (+m).toFixed(1)));
  for (const s of B.slots) {
    seen++; const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    const c = B.cells.filter((q) => !q.variant && s.x > q.box[0] && s.x < q.box[3] && s.z > q.box[2] && s.z < q.box[5] && s.y > q.box[1] - 0.3 && s.y < q.box[4]).sort((p, q) => (p.box[3] - p.box[0]) * (p.box[5] - p.box[2]) - (q.box[3] - q.box[0]) * (q.box[5] - q.box[2]))[0]; if (!c) continue;
    if (/^(parishioner|moviegoer)$/.test(s.role) && fz < 0.7) hit(`${s.role} faces away from the ${s.role === 'moviegoer' ? 'screen' : 'altar'}`);   // both stand on the back wall (z1)
    const ahead = (dx: number, dz: number) => Math.min(dx > 0.7 ? c.box[3] - s.x : 9, dx < -0.7 ? s.x - c.box[0] : 9, dz > 0.7 ? c.box[5] - s.z : 9, dz < -0.7 ? s.z - c.box[2] : 9), wall = ahead(fx, fz), behind = ahead(-fx, -fz);
    if (STAFF.test(s.role) && s.pose !== 'sit' && fz > -0.7 && wall < 1.3 && behind > wall) hit(`${s.role} faces a wall ${wall.toFixed(1)} m away`);
    // behind a counter: they face the customer's spot (the nearest 'shop' marker within 3 m, unless they work side-on to it)
    if (STAFF.test(s.role) && s.pose !== 'sit') { const m = B.markers.filter((q) => q.type === 'shop' && Math.abs(q.y - s.y) < 1).map((q) => ({ dx: q.x - s.x, dz: q.z - s.z, d: Math.hypot(q.x - s.x, q.z - s.z) })).filter((q) => q.d > 0.3 && q.d < 3).sort((p, q) => p.d - q.d)[0]; if (m && (m.dx * fx + m.dz * fz) / m.d < -0.35) hit(`${s.role} has their back to the customer`); }
  }
}
console.log(`${built} units, ${seen} slots, ${out.size} kinds of fault`); for (const [k, n] of [...out].sort()) console.log(`${String(n).padStart(4)}  ${k}`);
process.exitCode = out.size ? 1 : 0;
