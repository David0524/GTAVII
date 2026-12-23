/** Who may be drawn as whom on the street. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { templatesOf } from '../src/characters/crowd/CrowdRenderer';

test('walkers never wear the indoor staff\'s bodies; other families keep to their own', () => {
  const plan = [{ kind: 'police', archetype: 'beat_cop' }, { kind: 'general' }, { kind: 'general' }, { kind: 'vendor', archetype: 'vendor' }, { kind: 'general', archetype: 'npc.occupant.nurse' }];
  assert.deepEqual(templatesOf(plan, 'general'), [1, 2]); assert.deepEqual(templatesOf(plan, 'police'), [0]); assert.deepEqual(templatesOf(plan, 'worker'), []);
});
