import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { INTERACT_VERBS, INTERACT_PRIORITY, INTERACT_KEYS } from '../index';
import { rig } from './harness';

test('every context verb has a kind and a place in the priority list (read from contextAction itself)', () => {
  const src = fs.readFileSync(new URL('../index.ts', import.meta.url), 'utf8');
  const union = src.match(/contextAction\(\): \{ kind: ([^;]+);/)![1].match(/'([a-zA-Z]+)'/g)!.map((x) => x.slice(1, -1));
  assert.ok(union.length >= 30);
  for (const k of union) { assert.ok(INTERACT_VERBS[k], `kind for ${k}`); assert.ok((INTERACT_PRIORITY as readonly string[]).includes(k), `priority for ${k}`); }
  assert.deepEqual([...INTERACT_PRIORITY].sort(), Object.keys(INTERACT_VERBS).sort());
  assert.equal(INTERACT_KEYS.action, 'use');
});

test('the key on the prompt is the one the engine has bound (E interact, F car after the GTA V PC split), with a fallback', () => {
  const r = rig(); r.g.cars.add({ id: 'c1', vclass: 'sedan', colour: 'tan', locked: false, keysIn: false, x: 2, z: 0 });
  assert.equal(r.g.nearestInteractable()!.key, 'F', 'fallback: today\'s single F key');
  r.g.bindKeyGlyphs((a, dev) => (dev === 'pad' ? 'Y' : a === 'vehicle' ? 'F' : 'E'));
  const car = r.g.nearestInteractable()!; assert.equal(car.keyAction, 'vehicle'); assert.equal(car.key, 'F');
  r.g.cars.cars.delete('c1'); r.sim.add('p1', 1.2, 0, { yaw: 0, nerve: 0.5 }); r.step(0.3);
  const hi = r.g.nearestInteractable(); if (hi) { assert.equal(hi.keyAction, 'use'); assert.equal(hi.key, 'E'); }
  { const pr = r.g.contextPrompt() ?? ''; if (pr.includes('Hold [')) assert.ok(pr.includes('Hold [E]'), pr); }
  r.g.setContext({ device: 'pad' }); if (r.g.nearestInteractable()) assert.equal(r.g.nearestInteractable()!.key, 'Y');
});

test('nearestInteractable: a gun on the ground, a car, the cart fire; anchored where they are', () => {
  const r = rig(); assert.equal(r.g.nearestInteractable(), null);
  r.g.droppedGuns.push({ id: 'drop.t', weapon: r.g.reg.weapons.keys().next().value!, x: 1, z: 0, faction: 'street' as never });
  r.step(1 / 60); // the per-frame prompt is shared within a tick (perf 679474e): a change made outside update() shows next frame
  const gun = r.g.nearestInteractable()!;
  assert.equal(gun.verb, 'pickUp'); assert.equal(gun.kind, 'item'); assert.equal(gun.keyAction, 'use'); assert.match(gun.label, /^Pick up/);
  assert.deepEqual([gun.worldPos![0], gun.worldPos![2]], [1, 0]);
  // a car alongside too: the gun on the ground still wins (priority), then the car once the gun is gone
  r.g.cars.add({ id: 'sedan1', vclass: 'sedan', colour: 'green', locked: false, keysIn: false, x: 2, z: 0 }); r.step(1 / 60);
  assert.equal(r.g.nearestInteractable()!.verb, 'pickUp');
  r.g.droppedGuns.length = 0; r.step(1 / 60);
  const car = r.g.nearestInteractable()!; assert.equal(car.kind, 'vehicle'); assert.equal(car.id, 'sedan1'); assert.equal(car.worldPos![0], 2);
  const q = rig(); q.g.giveItem('char.teddy_arce', 'item.fire_extinguisher', 1); q.g.startCartFire([0, -2]);
  const f = q.g.nearestInteractable()!; assert.equal(f.verb, 'douse'); assert.equal(f.kind, 'fire'); assert.ok(f.worldPos);
});

test('a passer-by: Say hello, with the hold alternate (Mouth off) on the same key', () => {
  const r = rig(); r.sim.add('p1', 1.2, 0, { yaw: 0, nerve: 0.5 });
  r.step(0.5);
  const i = r.g.nearestInteractable();
  if (i?.verb === 'greet') { assert.equal(i.kind, 'person'); assert.deepEqual(i.alt, { verb: 'antagonize', label: 'Mouth off' }); assert.ok(i.worldPos); }
  else assert.ok(i && INTERACT_VERBS[i.verb] === 'person', `a person verb: ${i?.verb}`);
});

test('with the engine driving (bindVehicles), getting in and out of cars is its job: gameplay offers neither (first-hour bot, M1)', () => {
  const r = rig(); r.g.cars.add({ id: 'parked1', vclass: 'sedan', colour: 'tan', locked: false, keysIn: false, x: 2, z: 0 });
  assert.equal(r.g.contextAction()?.kind, 'enterVehicle', 'standalone gameplay still offers it');
  r.g.bindVehicles({ on: () => {} });
  assert.notEqual(r.g.contextAction()?.kind, 'enterVehicle', 'the engine owns the press next to a car');
  r.g.setContext({ vehicle: { id: 'parked1' } as never });
  assert.equal(r.g.contextAction(), null, 'in a car the engine shows Get out itself');
});
