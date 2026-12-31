/** Who may be drawn as whom on the street. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stateAction, templatesOf } from '../src/characters/crowd/CrowdRenderer';

test('walkers never wear the indoor staff\'s bodies; other families keep to their own', () => {
  const plan = [{ kind: 'police', archetype: 'beat_cop' }, { kind: 'general' }, { kind: 'general' }, { kind: 'vendor', archetype: 'vendor' }, { kind: 'general', archetype: 'npc.occupant.nurse' }];
  assert.deepEqual(templatesOf(plan, 'general'), [1, 2]); assert.deepEqual(templatesOf(plan, 'police'), [0]); assert.deepEqual(templatesOf(plan, 'worker'), []);
});

test('people standing about do what the sim says, near and further off alike', () => {
  const at = (state: string) => stateAction('general', { id: 1, x: 0, y: 0, z: 0, yaw: 0, speed: 0, state, archetype: 'npc.commuter', variant: 0 } as never);
  assert.equal(at('act:smoke')?.near, 'smoke'); assert.equal(at('act:talk')?.near, 'talk:neutral'); assert.equal(at('hail')?.near, 'hail_cab'); assert.equal(at('act:shelter'), null);
});
