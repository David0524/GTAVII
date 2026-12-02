import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Take } from '../missions/stunt';
import { rig } from './harness';

const LIST = { beats: [
  { kind: 'speed' as const, min: 10, max: 16, seconds: 2, label: 'up to speed' },
  { kind: 'skid' as const, at: [0, -80] as [number, number], label: 'the slide by the hydrant' },
  { kind: 'stop' as const, at: [0, -110] as [number, number], label: 'on the mark' },
], camera: { min: 8, max: 25, inFrame: 0.7 } };

/** drive down -z at `v`, sliding (yaw turned 40°) between z -70 and -85, braking to a stop at -110 */
function drive(t: Take, o: { slide?: boolean; overshoot?: number; cam?: number } = {}) {
  let z = 0, v = 0;
  for (let i = 0; i < 60 * 130 && !t.done; i++) {
    const dt = 1 / 60;
    const stopAt = -110 - (o.overshoot ?? 0);
    v = z > -60 ? Math.min(13, v + 6 * dt) : Math.max(0, Math.min(v, Math.sqrt(Math.max(0, 2 * 4 * (z - stopAt)))));
    z -= v * dt;
    const yaw = o.slide !== false && z < -70 && z > -85 ? 40 * Math.PI / 180 : 0;
    t.update(dt, [0, z], v, yaw, o.cam ?? 15);
  }
  return t.done;
}

test('stunt: up to speed, the slide on cue, stopped on the mark, in frame: "Print it!"', () => {
  const r = drive(new Take(LIST))!;
  assert.ok(r.printed, JSON.stringify(r)); assert.deepEqual(r.beats.map((b) => b.ok), [true, true, true]);
});

test('stunt: no slide, overshooting the mark, out of frame or a crash: "Again!" (retakes are free)', () => {
  assert.equal(drive(new Take(LIST), { slide: false })!.printed, false);
  assert.equal(drive(new Take(LIST), { overshoot: 20 })!.printed, false);
  assert.equal(drive(new Take(LIST), { cam: 40 })!.printed, false);
  const t = new Take(LIST); t.update(1 / 60, [0, 0], 5, 0, 15); t.crash(); t.update(1 / 60, [0, -0.1], 5, 0, 15);
  assert.ok(t.done && !t.done.printed && t.done.crashed);
});

test('stunt in the facade: a printed take pays and calls it; the take reads the car', () => {
  const r = rig(); const ev: any[] = []; r.g.on('take', (e: any) => ev.push(e));
  const m0 = r.g.inv.ensure('char.teddy_arce').money;
  r.g.setContext({ vehicle: { id: 'pic', vclass: 'sedan', colour: '#222' } });
  r.g.startTake({ beats: [{ kind: 'mark', at: [0, -30], r: 6 }, { kind: 'stop', at: [0, -40] }] }, { payCents: 5000 });
  let z = 0;
  for (let i = 0; i < 600 && !ev.length; i++) { const v = z > -38 ? 8 : 0; z -= v / 60; r.pos[2] = z; r.g.setContext({ speed: v, vehicleYaw: 0 }); r.g.update(1 / 60); }
  assert.equal(ev[0]?.call, 'Print it!'); assert.equal(r.g.inv.ensure('char.teddy_arce').money, m0 + 5000);
});
