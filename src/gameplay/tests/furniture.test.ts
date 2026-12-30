import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { Gameplay, CALLBOX_USE_M } from '../index';
import { STREAM } from '../props/furniture';

test('street furniture: call boxes and payphones report city-wide; props and cover stream in around the player', () => {
  const r = rig();
  const n = r.g.bindFurniture([['callbox', 40, -10, 0], ['payphone', 900, 0, 0], ['newsstand', 6, 4, 0], ['meter', 600, 600, 0], ['busstop', 2, 2, 0]], () => 0);
  assert.deepEqual(n, { reportPoints: 2, props: 4 }, 'a bus-stop pole is not a prop');
  assert.equal(r.g.witnesses.points.size, 2, 'both report points, the far payphone too');
  r.step(0.1);
  const live = [...r.g.props.list.keys()].sort();
  assert.deepEqual(live, ['furn.callbox.0', 'furn.newsstand.2'], `only what is within ${STREAM.radius} m`);
  r.g.cover.rebuild();
  assert.ok(r.g.cover.points.some((p) => p.id.startsWith('furn.newsstand.2')), 'the newsstand is cover');
  // walk 400 m away: the near props drop, the far meter streams in, the report points stay
  r.pos[0] = 600; r.pos[2] = 560; r.step(0.1);
  assert.deepEqual([...r.g.props.list.keys()], ['furn.meter.3']);
  assert.equal(r.g.witnesses.points.size, 2);
});

test('the whole chain on furniture alone: a shot, a witness, the nearest call box, a report', () => {
  const r = rig();
  r.g.bindFurniture([['callbox', 40, -10, 0], ['hydrant', 5, 5, 0]], () => 0);
  r.sim.add('w1', 8, 0, { yaw: Math.atan2(8, 0), nerve: 0.8 });
  r.g.equip('weapon.service');
  r.g.setAiming(true); r.g.setFiring(true); r.step(0.1);
  r.g.setFiring(false); r.g.setAiming(false); r.g.holster();
  assert.ok(r.has('crimeWitnessed'));
  assert.ok(r.until(() => r.has('reportFiled'), 60) >= 0, 'report filed from the furniture call box');
  const head = r.events.find((x) => x.type === 'witness' && x.e.kind === 'heading')!.e;
  assert.equal(head.id, 'furn.callbox.0');
});

test('the content loader hands furniture to the constructor; gameplay binds it on its first update', () => {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null, furniture: [['callbox', 1, 1, 0]] } as never });
  const pos: [number, number, number] = [0, 0, 0];
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: pos, dir: [0, 0, -1] }) });
  assert.equal(g.witnesses.points.size, 0);
  g.update(1 / 30);
  assert.equal(g.witnesses.points.size, 1);
  assert.ok(g.props.list.has('furn.callbox.0'));
});

test("a call box's caller stands at its door, half a metre out along the item's yaw (exteriors' pedestal faces local +z)", () => {
  const r = rig();
  r.g.bindFurniture([['callbox', 40, -10, Math.PI / 2], ['payphone', 900, 0, Math.PI / 2]], () => 0);
  const cb = r.g.witnesses.points.get('furn.callbox.0')!, pp = r.g.witnesses.points.get('furn.payphone.1')!;
  assert.ok(Math.abs(cb.x - (40 + CALLBOX_USE_M)) < 1e-9 && Math.abs(cb.z - -10) < 1e-9, `yaw 90° puts the door toward +x: ${cb.x}, ${cb.z}`);
  assert.deepEqual([pp.x, pp.z], [900, 0], 'a booth is stepped into: its point stays where it is');
});
