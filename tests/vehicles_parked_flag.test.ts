import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trafficMode } from '../src/vehicles/traffic';

test('parked: false is a parked renderer without LOD0 promotion, not moving traffic', () => {
  assert.deepEqual(trafficMode('high', false), { moving: false, lod0Near: 0 });
  assert.ok(!trafficMode('high', true).moving && trafficMode('high', true).lod0Near > 0);
  assert.ok(trafficMode('high').moving && trafficMode('high').lod0Near > 0);
});
