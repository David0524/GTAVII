import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CarryOnGuard } from '../integration/carryOn';

test('Carry on after a fail: no auto restart while he stands there; walking 30 m away and back begins it; 2 game hours lift it; retry clears', () => {
  const g = new CarryOnGuard();
  g.decline('mission.dusk_on_broadway', 0, 0, 1200);
  for (let s = 0; s < 20; s++) assert.equal(g.blocks('mission.dusk_on_broadway', 1, 1, 1200 + s * 0.2), true, 'standing in the start radius: no restart');
  assert.equal(g.blocks('mission.other', 0, 0, 1200), false, 'other missions are unaffected');
  assert.equal(g.blocks('mission.dusk_on_broadway', 35, 0, 1210), false, '35 m away: lifted');
  assert.equal(g.blocks('mission.dusk_on_broadway', 0, 0, 1211), false, 'back in the radius: it begins');
  g.decline('mission.dusk_on_broadway', 0, 0, 1300);
  assert.equal(g.blocks('mission.dusk_on_broadway', 0, 0, 1300 + 119), true);
  assert.equal(g.blocks('mission.dusk_on_broadway', 0, 0, 1300 + 120), false, '2 game hours');
  g.decline('mission.dusk_on_broadway', 0, 0, 1500); g.clear('mission.dusk_on_broadway');
  assert.equal(g.blocks('mission.dusk_on_broadway', 0, 0, 1500), false, 'retry clears');
  g.decline('m', 5, 5, 10); const s = JSON.parse(JSON.stringify(g.serialize())); const h = new CarryOnGuard(); h.restore(s);
  assert.equal(h.blocks('m', 5, 5, 11), true, 'survives save/load');
});
