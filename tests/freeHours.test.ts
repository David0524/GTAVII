import test from 'node:test';
import assert from 'node:assert/strict';
import { freeHours, hoursYours } from '../src/ui/freeHours';
import { talkLabel } from '../src/mission/MissionRuntime';
const at = (ref: string) => ({ x: [...ref].reduce((n, c) => n + c.charCodeAt(0), 0) % 400, z: 0 });
test('before a job: three places at most, open now, nearest first, one of a kind, no side job twice', () => {
  for (const now of [60, 9 * 60 + 5, 13 * 60, 18 * 60 + 30]) { const r = freeHours('mission.night_desk', now, { x: 0, z: 0 }, at, () => false); assert.ok(r.length > 0 && r.length <= 3); assert.equal(new Set(r.map((q) => q.kind)).size, r.length); assert.deepEqual(r.map((q) => q.x), [...r.map((q) => q.x)].sort((a, b) => a - b)); }
  assert.ok(!freeHours('mission.night_desk', 120, { x: 0, z: 0 }, at, () => true).some((q) => q.side)); assert.deepEqual(freeHours('mission.none', 60, { x: 0, z: 0 }, at, () => false), []); assert.deepEqual(freeHours('mission.night_desk', 60, { x: 0, z: 0 }, () => null, () => false), []);
  assert.equal(hoursYours(1190), 'About 20 hours, all yours.'); assert.equal(hoursYours(60), 'About 1 hour, all yours.');
});
test('the key says whom he talks to, without the place', () => {
  assert.equal(talkLabel('Talk to Mrs. Pruitt in the lobby', 'Odessa'), 'Talk to Mrs. Pruitt'); assert.equal(talkLabel('Check on Mrs. Pruitt in the lobby'), 'Check on Mrs. Pruitt'); assert.equal(talkLabel('Meet Mayhew at the Flatiron'), 'Talk to Mayhew');
  assert.equal(talkLabel('Hear him out, Broadway & 31st', 'Mayhew'), 'Talk to Mayhew'); assert.equal(talkLabel(undefined), 'Talk');
});
