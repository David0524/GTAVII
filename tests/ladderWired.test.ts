import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/** 12-31: a merge kept the prompt and the grab but lost the step that climbs, so the player could take hold of a ladder and never move again. Nothing failed. */
test('the main loop climbs what it lets the player take hold of', () => {
  const s = fs.readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(s, /ladders\.use\(\)/, 'takes hold');
  assert.match(s, /ladders\.update\(/, 'climbs, every frame');
  assert.match(s, /setClimb\?\.\(P\)/, 'the body holds the rungs'); assert.match(s, /setClimb\?\.\(null\)/, 'and lets go');
  assert.match(s, /!ladders\.climbing\) player\.fixedUpdate/, 'the walker does not pull the climber down');
  assert.match(s, /wasUp && inCar\) ladders\.off\(\)/, 'off when in a car');
});
