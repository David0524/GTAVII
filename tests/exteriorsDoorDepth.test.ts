/**
 * A door with a room behind it has free depth: no wall of the map's shell (which is also what the player collides with) stands
 * within a step behind the door unless the chunk builder leaves that stretch out (a door opening, or interiors' cuts.json).
 * The modelled fronts of 1974 don't always stand on the map's ring: at the Flatiron's prow the ring ran 0.6 m behind the
 * cigar store's door and the player walked into it (playtest, Dec 2026).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { facadeOpenings } from '../src/interiors/facade';
import { sliceUnit, STORY_BAY_UNITS } from '../src/interiors/slice';
import { setWallCuts } from '../src/interiors/wallCuts';
import { edgeOpenings, setOpeningsIndex } from '../src/world/openings';
import { readChunk } from '../src/shared/chunkFormat';
const D = path.resolve(import.meta.dirname, '../public/data');
/** how far in the way must be free, and the body that goes through: half its width, and the height band that stops it */
const DEPTH = 2, HALF = 0.32, LO = 0.45, HI = 1.8;
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(D, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
type Shell = { id: number; y: number; r: number[] }; const chunks = new Map<string, Shell[]>();
const chunk = (i: number, j: number): Shell[] => { const k = `${i}_${j}`; let v = chunks.get(k); if (v) return v; v = []; const f = path.join(D, 'chunks', `${k}.bin`);
  if (fs.existsSync(f)) { const b = fs.readFileSync(f); for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) for (const r of q.rings) v.push({ id: q.id, y: q.minHeight, r: Array.from(r, (c, n) => c + ((n % 2 ? j : i) + 0.5) * 200) }); }
  chunks.set(k, v); return v; };
setOpeningsIndex(idx.buildings); setWallCuts(JSON.parse(fs.readFileSync(path.join(D, 'interiors/cuts.json'), 'utf8')));

const ours: string[] = [], rest: string[] = []; let doors = 0, nOurs = 0;
for (const b of idx.buildings) for (const u of b.units) {
  const near = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((c) => chunk(b.i + a, b.j + c))), front = !!sliceUnit(u) || STORY_BAY_UNITS.has(u.id);
  for (const o of facadeOpenings(u, b.year, b.fh)) {
    if ((o.kind !== 'door' && o.kind !== 'alcove') || o.y0 > 0.3) continue; doors++; if (front) nOurs++;
    const s = (o.s0 + o.s1) / 2, depth = Math.min(DEPTH, u.d - 0.3), y0 = u.y + LO, y1 = u.y + HI; let hit = '';
    for (const e of [-HALF, 0, HALF]) { if (hit) break; const px = u.ox + u.ux * (s + e), pz = u.oz + u.uz * (s + e), ax = px - u.nx * 0.3, az = pz - u.nz * 0.3, Lr = depth + 0.3;
      for (const w of near) { if (w.y > 3) continue;   // (a part of the building that starts higher up)
        const r = w.r, n = r.length / 2; for (let k = 0; k < n && !hit; k++) { const m = (k + 1) % n, x0 = r[2 * k], z0 = r[2 * k + 1], x1 = r[2 * m], z1 = r[2 * m + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), q = u.nx * dz - u.nz * dx;
        if (L < 0.05 || Math.abs(q) < 1e-6) continue; const t = ((x0 - ax) * dz - (z0 - az) * dx) / q, a = ((x0 - ax) * u.nz - (z0 - az) * u.nx) / q; if (t < 0 || t > Lr || a < 0 || a > 1) continue;
        if (edgeOpenings(w.id, x0, z0, x1, z1).some((c) => c.kind !== 'window' && c.kind !== 'transom' && c.s0 <= a * L + 0.02 && c.s1 >= a * L - 0.02 && c.y0 <= y0 && c.y1 >= y1)) continue;
        hit = `${u.id} (building ${b.id}, ${u.kind}) at ${px.toFixed(1)}, ${pz.toFixed(1)}: wall of building ${w.id} ${(t - 0.3).toFixed(2)} m behind the door`; } } }
    if (hit) (front ? ours : rest).push(hit);
  }
}
test('every front of the kit whose door has a room behind it has free depth', () => { assert.ok(nOurs > 20, `only ${nOurs} doors looked at`); assert.deepEqual(ours, []); });
if (process.env.LIST) console.log(`${doors} doors, ${nOurs} in modelled fronts; blocked elsewhere ${rest.length}\n${ours.join('\n')}\n--\n${rest.join('\n')}`);
