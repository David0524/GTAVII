import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveShots, humanoidHitbox, partOfVehicle } from '../combat/ballistics';
import { rig } from './harness';

const ray = (origin: [number, number, number], dir: [number, number, number]) => ({ origin, dir, range: 60, damage: 30, falloff: [20, 50, 0.5] as [number, number, number], power: 3, weapon: 'weapon.service', pellet: 0 });

test("a shooter's rounds leave through his own car; everyone else's hit it, and the man inside through it", () => {
  const r = rig();
  r.g.addCar('mine', 0, 0, 0, 0); // a hollow thin-metal shell, as gameplay builds every car
  const w = r.g.world;
  const driver = humanoidHitbox('player', [0, 0, 0], 0, 'crouch'), thug = humanoidHitbox('thug', [-12, 0, 0], 0);
  const vehicleOf = (s: string) => (s === 'player' ? 'mine' : null);
  // the driver shoots out of the side of his car at the thug: the car costs him nothing
  const [out] = resolveShots([{ shooter: 'player', ray: ray([0, 1.1, 0], [-1, 0, 0]) }], [driver, thug], w, [], vehicleOf);
  assert.ok(out.actorHits.some((h) => h.actorId === 'thug'), 'the thug is hit');
  assert.ok(!out.surfaces.some((s) => s.id.startsWith('mine')), 'not his own car');
  // the thug shoots back: the door is in the way, and the round reaches the driver through it
  const [back] = resolveShots([{ shooter: 'thug', ray: ray([-12, 1.1, 0], [1, 0, 0]) }], [driver, thug], w, [], vehicleOf);
  assert.ok(back.surfaces.some((s) => s.id === 'mine'), "the car's shell is hit");
  assert.ok(back.actorHits.some((h) => h.actorId === 'player'), 'and the man inside, through it');
  assert.ok(partOfVehicle('mine:engine', 'veh:mine') && partOfVehicle('veh:mine', 'mine') && !partOfVehicle('mine2', 'mine'));
});

test('impact events carry the surface normal when the world gives one', () => {
  const r = rig();
  r.g.addCover('wall', [0, 1, -6], [3, 1, 0.3], 0, 'brick');
  const imps: any[] = []; r.g.on('impact', (e) => imps.push(e));
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.2); r.g.setFiring(false);
  assert.ok(imps.length > 0);
  assert.ok(imps.every((e) => !('normal' in e) || (Array.isArray(e.normal) && e.normal.length === 3)));
  if (imps[0].normal) assert.ok(imps[0].normal[2] > 0.5, 'the wall faces the shooter');
});
