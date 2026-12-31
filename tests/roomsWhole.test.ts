/** Rooms are whole: nobody looks out through a wall that is missing, and nothing of a room stands out on the sidewalk (oversight, 31 Dec: a restaurant that showed
 *  the street; the station house's bench ran out through its front wall, and the cigar stands of 168 office lobbies stood before their doors).
 *  Every room of the city by hand: npx tsx tools/interiors/closed.ts --city, npx tsx tools/interiors/outside.ts --city */
import test from 'node:test';
import assert from 'node:assert/strict';
import { outside, units } from '../tools/interiors/outside';
import { holes } from '../tools/interiors/closed';
import { buildRoom } from '../tools/interiors/clearance';

const story = units.filter(({ u }) => u.kind === 'hero'), some = units.filter(({ u }, i) => u.kind !== 'hero' && i % 150 === 7);
/** the cigar shop in the prow of the Flatiron is glass on three sides; its show windows reach past its frontage rectangle */
const GLASS = new Set(['interior.mad_prow_cigar']);
test('no wall of a story room, or of one ordinary room in 150, has a hole one can look out through', () => {
  const bad: string[] = []; let lines = 0;
  for (const e of [...story, ...some]) { if (GLASS.has(e.u.id)) continue; const r = holes(buildRoom(e as never), { yaws: e.u.kind === 'hero' ? 24 : 16 }); lines += r.lines;
    for (const h of r.holes) if (h.lines >= 6) bad.push(`${e.u.id} ${h.cell}: ${h.lines} lines at ${h.at.map((v) => v.toFixed(1))}`); }
  assert.ok(lines > 20000, `${lines} lines`); assert.deepEqual(bad, []);
});
test('nothing of a room at street level stands out on the sidewalk', () => {
  const bad: string[] = []; for (const e of [...story, ...some, ...units.filter(({ u }, i) => u.kind === 'office_lobby' && i % 15 === 0)]) { if (GLASS.has(e.u.id)) continue;
    for (const s of outside(e)) { const [, y, z] = / (-?\d+),(-?\d+),(-?\d+) by /.exec(s)!.slice(1).map(Number); if (z < 0 && y >= 0 && y < 4) bad.push(`${e.u.id} ${s}`); } }
  assert.deepEqual(bad, []);
});
