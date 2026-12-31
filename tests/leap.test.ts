/** The leap over the shaft beside the Arden (M8): only by a jump, and with one nearly always (oversight, 31 December: "a gap she clears at a jog without jumping is no leap"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leap, room } from '../tools/gameplay/walkRoom';
import { roofWay } from '../src/mission/chase';

const A = [4.75, 18.778, 12], START = [9.4, 18.778, 12], over = (p: number[]) => p[1] > 17 && p[0] < 2.9; // the take-off mark, 15 cm before the edge; the roof over there is at 17.7
test('off the edge without a jump she falls, at a jog and at a sprint; with one from the last meter and a half she is over', async (t) => {
  try { room('interior.arden_roofs'); } catch { t.skip('not placed in this set yet: tools/interiors/m8Roofs.ts, with the Garment District fronts'); return; }
  for (const sprint of [false, true]) {
    assert.ok(!over(await leap('interior.arden_roofs', START, [-1, 0], { sprint, jumpAt: null })), `${sprint ? 'sprint' : 'jog'}, no jump: over`);
    for (const before of sprint ? [2.4, 1.8, 1.2, 0.6, 0] : [1.4, 1, 0.6, 0.3, 0]) { const p = await leap('interior.arden_roofs', START, [-1, 0], { sprint, jumpAt: START[0] - A[0] - before }); assert.ok(over(p), `${sprint ? 'sprint' : 'jog'}, jump ${before} m before the mark: ${p.map((v) => v.toFixed(1))}`); }
  }
});
test('a leap counts once he is down on the other side, not in the air over the shaft', () => {
  const hops = [{ kind: 'roof_gap', a: [4.75, 18.78, 12], b: [1.86, 17.7, 12] }], n = (x: number, y: number) => roofWay(hops, 0, { x, y, z: 12 }).n;
  assert.equal(n(4, 18.2), 0, 'falling'); assert.equal(n(3.3, 17), 0, 'against the wall over there'); assert.equal(n(3.3, 19), 0, 'in the air'); assert.equal(n(2.4, 17.72), 1, 'down'); assert.equal(n(1, 17.72), 1);
});
