import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weaponClass, weaponShort } from '../src/ui/weaponGlyphs';
test('wheel slots: each weapon its class and a short label that fits', () => {
  assert.equal(weaponClass('gun.snub38', 'Snub-nose .38 "Pocket Dutchman"'), 'snub');
  assert.equal(weaponClass('item.revolver_service', 'Hartwell .38 "Patrolman"'), 'revolver');
  assert.equal(weaponClass('gun.auto', '.45 automatic'), 'automatic');
  assert.equal(weaponClass('x', 'Ferrante 12-gauge "Farmhand"'), 'pump');
  assert.equal(weaponClass('x', 'Sawn-off double'), 'sawedoff');
  assert.equal(weaponClass('x', 'Hartwell .30 "Longshot"'), 'rifle');
  assert.equal(weaponClass('item.straight_razor', 'Straight razor'), 'blade');
  assert.equal(weaponShort('Hartwell .38 "Patrolman"', 'item.revolver_service'), 'Revolver .38');
  assert.equal(weaponShort('Ferrante 12-gauge "Farmhand"'), 'Pump gun 12-ga');
  assert.equal(weaponShort('Straight razor'), 'Razor');
  assert.equal(weaponShort('Two-shot derringer'), 'Derringer');
});
