import { test } from 'node:test';
import assert from 'node:assert/strict';
import { takenList } from '../src/ui/screens/Outcomes';
test('the clerk\'s and the ambulance\'s lists count loose ammunition by the round, not the box', () => {
  assert.equal(takenList([{ id: 'item.ammo_38', qty: 24 }]), '24 rounds of .38');
  assert.equal(takenList([{ id: 'item.ammo_38', qty: 1 }]), '1 round of .38');
  assert.equal(takenList([{ id: 'item.straight_razor', qty: 1 }, { id: 'item.ammo_38', qty: 12 }]), 'Straight razor, 12 rounds of .38');
});
