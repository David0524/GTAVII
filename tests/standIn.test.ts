import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StandInBody } from '../src/player/StandInBody';

test('the stand-in body draws nothing in the game page, still carries heading, and can be shown as the fallback', () => {
  const b = new StandInBody(undefined, false), shown = () => b.object.children.filter((c) => c.visible).length;
  assert.equal(shown(), 0);
  assert.equal(b.object.visible, true, 'the owner\'s own flag is untouched');
  b.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 1.2, mode: 'walk' });
  assert.equal(b.object.rotation.y, 1.2);
  b.setDrawn(true);
  assert.equal(shown(), b.object.children.length);
  assert.ok(new StandInBody().drawn, 'test scenes draw it');
});
