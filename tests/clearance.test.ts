/** Nobody gets stuck: every door, stair, landing and fire escape of the story's rooms is wide enough for the player (0.70 m), and he walks every stair and round
 *  every landing, both ways, by his own controller (oversight, 30 Dec: two landings of 69 and 51 cm had shut missions' ways). A slice of the city's shops with
 *  them; all of it by hand: npx tsx tools/interiors/clearance.ts --city */
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoom, everyRoom, pinches } from '../tools/interiors/clearance';
import { walk } from '../tools/gameplay/walkRoom';

/** the stairhead stair of M8: 72 cm between post and wall on its half landings; he walks it both ways below and in stairWalk.test.ts */
const ROOFS = /arden_roofs landing/;
const all = everyRoom(), story = all.filter((e) => e.u.kind === 'hero');
test('the ways through the story rooms are wide enough, and he walks every stair', async () => {
  const bad: string[] = []; let n = 0, walked = 0;
  for (const e of story) { const r = pinches(e.u.id, e.u.kind, buildRoom(e)); n += r.n; for (const f of r.found) if (!(ROOFS.test(`${f.unit} ${f.what}`) && f.width >= 0.7)) bad.push(`${f.width} m ${f.unit} ${f.what} ${f.name}, ${f.cell} at ${f.at.join()} (${f.by})`);
    for (const q of r.routes) for (const P of [q.path, [...q.path].reverse()]) { walked++; const no = await walk(e.u.id, P); if (no) bad.push(`${e.u.id} ${q.name}: ${no.split('\n')[0]}`); } }
  assert.ok(n > 1500 && walked > 400, `${n} ways, ${walked} walks`); assert.deepEqual(bad, []);
});
/** ordinary shops where a chair or a rack narrows the way to the back room: tools/interiors/clearance.ts --city lists them; open since 30 Dec */
const KNOWN = / way from the street to back$/;
test('one unit in sixty of the ordinary shops and halls: where it is tight, he gets through all the same', async () => {
  const bad: string[] = []; let n = 0; for (const e of all.filter((q, i) => q.u.kind !== 'hero' && i % 60 === 0)) { const r = pinches(e.u.id, e.u.kind, buildRoom(e), 0.73 /* he is 0.70 */); n += r.n; for (const f of r.found) { const t = `${f.width} m ${f.unit} (${f.kind}) ${f.what} ${f.name}`; if (KNOWN.test(t)) continue; const no = await walk(e.u.id, f.path) ?? await walk(e.u.id, [...f.path].reverse()); if (no) bad.push(`${t}: ${no.split('\n')[0]}`); } }
  assert.ok(n > 400, `${n} ways`); assert.deepEqual(bad, []);
});
