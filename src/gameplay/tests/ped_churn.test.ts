import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

test('ped churn: peds the sim streams out are forgotten (actors, health, melee); the registry stays the size of the street', () => {
  const r = rig();
  const count = () => [...(r.g as any).actors.values()].filter((a) => a.kind === 'ped').length;
  // an hour of streaming in miniature: 40 waves of 25 peds, each wave replacing the last
  for (let w = 0; w < 40; w++) {
    r.sim.peds.length = 0;
    for (let i = 0; i < 25; i++) r.sim.add(`p${w}_${i}`, 20 + i, 20);
    r.step(1.2);
  }
  assert.ok(count() <= 25, `only the street's peds are registered (${count()})`);
  assert.ok(r.g.melee.fighters.size <= 30, `melee fighters bounded (${r.g.melee.fighters.size})`);
  // a ped still in the street keeps its body
  assert.ok((r.g as any).actors.has('p39_0'));
});
