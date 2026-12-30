import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInterval, DIP } from '../src/engine/interval';
test('Gloria is gone in the dark before Ma hears about the money; another talk does not wait', () => {
  let a = 0, gone = 0; const v = createInterval({ fade: (x) => { a = x; }, gone: () => { gone++; assert.equal(a, 1, 'in full dark'); } });
  assert.equal(v.ask('mission.yes#o5'), false); assert.equal(v.ask('mission.yes#o3'), true);
  let s = 0; for (; v.ask('mission.yes#o3') && s < 5; s += 0.05) v.update(0.05, 'mission.yes#o3');
  assert.ok(Math.abs(s - DIP.out - DIP.dark) < 0.11); assert.equal(gone, 1); assert.ok(a > 0.99, 'it begins in the dark');
  for (let k = 0; k < 20; k++) v.update(0.05, 'mission.yes#o3'); assert.equal(a, 0); assert.equal(v.ask('mission.yes#o3'), false, 'once');
  v.update(0.05, 'mission.yes#o4'); assert.equal(v.ask('mission.yes#o3'), true, 'and again when it is played again'); v.update(0.05, ''); assert.equal(a, 0, 'left meanwhile: never stuck in the dark');
});
