import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { driveByArc } from '../index';
import { needs, SPEC } from '../police/police';
import { assignPursuit } from '../police/pursuit';
import { ramOutcome } from '../cars/theft';

const deg = (d: number) => (d * Math.PI) / 180;

test('drive-by by seat: your own side wide, across the car narrow and looser; nothing straight ahead or behind', () => {
  // + is left: a 1974 driver sits on the left
  assert.deepEqual(driveByArc('driver', deg(90)), { ok: true, spreadMul: 1 });
  assert.equal(driveByArc('driver', deg(-90)).ok, true); assert.equal(driveByArc('driver', deg(-90)).spreadMul, 1.5);
  assert.equal(driveByArc('driver', deg(-40)).ok, false, 'across the car only 65–115°');
  assert.equal(driveByArc('passenger', deg(-40)).ok, true, 'out of his own window');
  assert.equal(driveByArc('driver', deg(10)).ok, false, 'not through the windscreen');
  assert.equal(driveByArc('passenger', deg(175)).ok, false, 'not out of the back');
});

test('the passenger gunner puts a round in a tyre of the car beside you; he holds fire on what the window can\'t reach', () => {
  const r = rig();
  r.g.addCar('t', 12, 0, 0, 0);
  r.g.setContext({ vehicle: { id: 'mine', vclass: 'sedan', colour: 'tan', seat: 'driver' } as never, vehicleYaw: 0, speed: 8 });
  r.g.setGunner({ id: 'nick', weapon: 'weapon.service', skill: 0.7 }); r.g.gunnerTarget('t');
  let hit = -1; r.g.on('tyreShot', (e) => { if (e.vehicleId === 't' && hit < 0) hit = e.shooter === 'nick' ? 1 : 0; });
  r.until(() => hit >= 0, 15);
  assert.equal(hit, 1, 'a tyre, by the gunner');
  // ahead and to the left (27° off the nose, across the car): out of the passenger's reach
  const q = rig(); q.g.addCar('t', -6, 0, -12, 0);
  q.g.setContext({ vehicle: { id: 'mine', vclass: 'sedan', colour: 'tan', seat: 'driver' } as never, vehicleYaw: 0, speed: 8 });
  q.g.setGunner({ id: 'nick', weapon: 'weapon.service', skill: 0.7 }); q.g.gunnerTarget('t');
  let shots = 0; q.g.on('shot', (e) => { if (e.shooter === 'nick') shots++; });
  q.step(3);
  assert.equal(shots, 0, 'he holds fire: nothing he can reach');
});

test('1974 pursuit: no helicopters at any tier; on a violent case the second car rams', () => {
  for (let t = 1; t <= 5; t++) assert.ok(!('helicopter' in needs(t)), `tier ${t}`);
  assert.ok(!('helicopter' in needs(5, true)), 'not even for a dead cop');
  assert.ok(!('helicopter' in SPEC), 'no helicopter unit kind exists at all');
  const units = [{ id: 'a', car: true, x: 0, z: 20, seesSuspect: true }, { id: 'b', car: true, x: 5, z: 30, seesSuspect: true }];
  const s = { x: 0, z: 0, vx: 0, vz: -15, inVehicle: true } as never;
  assert.deepEqual(assignPursuit(units, s, () => [], { ram: true }).map((x) => x.role), ['tail', 'ram']);
  assert.deepEqual(assignPursuit(units, s, () => []).map((x) => x.role), ['tail', 'tail'], 'ordinary: no ram');
});

test('rams: a PIT into the rear quarter spins him, a T-bone stops him, a square shunt just shoves; ramming a police car is assault', () => {
  assert.equal(ramOutcome({ contact: 'rear_quarter', closing: 4, angleDeg: 25, targetSpeed: 12 })!.kind, 'pit');
  assert.equal(ramOutcome({ contact: 'rear_quarter', closing: 4, angleDeg: 25, targetSpeed: 4 }), null, 'too slow to spin');
  assert.equal(ramOutcome({ contact: 'side', closing: 10, angleDeg: 90, targetSpeed: 0 })!.kind, 'tbone');
  assert.equal(ramOutcome({ contact: 'rear', closing: 7, angleDeg: 0, targetSpeed: 10 })!.kind, 'shunt');
  const r = rig();
  r.g.setContext({ vehicle: { id: 'mine', vclass: 'sedan', colour: 'tan', seat: 'driver' } as never });
  const u = r.g.policeSys.addUnit('radio_car', r.g.policeSys.precinctAt(0, 0).id, 0, -10, { state: 'pursuit' });
  const crimes: string[] = []; const orig = r.g.crime.bind(r.g); (r.g as any).crime = (k: string, o: any) => { crimes.push(k); return orig(k as never, o); };
  r.g.carCollision({ attacker: 'mine', target: u.id, contact: 'rear_quarter', closing: 5, angleDeg: 30, targetSpeed: 14 });
  assert.ok(r.events.some((x) => x.type === 'notice' && x.e.kind === 'takedown' && x.e.how === 'pit' && x.e.byPlayer));
  assert.deepEqual(crimes, ['assault_officer']);
});

test('1974: a chase escalated to the top tier, officer down included, never puts anything in the air', () => {
  const r = rig();
  r.g.setContext({ vehicle: { id: 'mine', vclass: 'sedan', colour: 'tan', seat: 'driver' } as never, speed: 14 });
  for (const k of ['shooting', 'assault_officer', 'officer_down', 'homicide'] as const) r.g.crime(k, { visible: true, noise: 30 });
  for (const rep of r.g.policeSys.reports) rep.heat = 99;
  r.step(120);
  const kinds = new Set([...r.g.policeSys.units.values()].map((u) => u.kind as string));
  assert.ok(!kinds.has('helicopter'), [...kinds].join());
});
