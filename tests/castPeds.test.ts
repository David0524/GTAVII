/** A mission's man to follow is drawn as himself, not as a passer-by (M5: Lisle in a teal sweater). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCastPeds, type CastPedBody, type CastPedView } from '../src/engine/CastPeds';

const flush = () => new Promise((r) => setImmediate(r));
function rig(fail = false) {
  const log: string[] = [], at = { x: 0, z: 0 }, staged = new Set<string>();
  const c = createCastPeds({ player: () => at, elsewhere: (w) => staged.has(w), build: async (who) => {
    log.push(`+${who}`); if (fail) throw new Error('no such body');
    return { object: { visible: true, position: { set: (x, y, z) => { log.push(`@${x},${y},${z}`); } }, removeFromParent() {} }, setLocomotion: (s) => { log.push(`${s.mode} ${Math.round(s.velocity[0])},${Math.round(s.velocity[2])}`); }, setDowned: (d) => { log.push(`down ${d}`); }, update() {}, dispose: () => { log.push(`-${who}`); } } satisfies CastPedBody; } });
  return { c, log, at, staged };
}
const ped = (o: Partial<CastPedView> = {}): CastPedView => ({ id: 7, cast: 'char.howard_lisle', x: 10, y: 1, z: 0, yaw: 0, speed: 1.4, state: 'walk', ...o });

test('himself near the player, his crowd figure hidden only once his body is there; passers-by and archetypes stay with the crowd', async () => {
  const r = rig(), peds = [ped(), ped({ id: 8, cast: '' }), ped({ id: 9, cast: 'npc.fare_runner' })];
  r.c.update(0.1, peds); assert.equal(r.c.hiddenPeds.size, 0, 'not hidden before there is something to see'); await flush(); r.c.update(0.1, peds);
  assert.deepEqual([...r.c.hiddenPeds], [7]); assert.deepEqual(r.log, ['+char.howard_lisle', '@10,1,0', 'walk 0,-1']); // sim yaw 0 walks toward -Z
});
test('the mission lets go of him: he stays himself until he is far away, or stands elsewhere', async () => {
  const r = rig(); r.c.update(0.1, [ped()]); await flush(); r.c.update(0.1, [ped({ cast: '' })]); assert.deepEqual([...r.c.hiddenPeds], [7]);
  r.c.update(0.1, [ped({ cast: '', x: 200 })]); assert.equal(r.c.hiddenPeds.size, 0); assert.equal(r.log.at(-1), '-char.howard_lisle');
  const q = rig(); q.c.update(0.1, [ped()]); await flush(); q.staged.add('char.howard_lisle'); q.c.update(0.1, [ped({ cast: '' })]); assert.equal(q.c.count, 0);
});
test('gone from the sim, or gone before his body was built: no body is left standing', async () => {
  const r = rig(); r.c.update(0.1, [ped()]); r.c.update(0.1, []); await flush(); assert.equal(r.log.at(-1), '-char.howard_lisle'); assert.equal(r.c.count, 0);
});
test('tackled he lies down; no body to be had: the crowd draws him, asked once', async () => {
  const r = rig(); r.c.update(0.1, [ped()]); await flush(); r.c.update(0.1, [ped({ state: 'down', speed: 0 })]); assert.ok(r.log.includes('down lie'));
  const w = console.warn; console.warn = () => {}; const q = rig(true); q.c.update(0.1, [ped()]); await flush(); q.c.update(0.1, [ped()]); await flush(); console.warn = w; assert.deepEqual(q.log, ['+char.howard_lisle']); assert.equal(q.c.hiddenPeds.size, 0);
});
