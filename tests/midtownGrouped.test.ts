import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREA_BUILDINGS, AREA_GROUPS } from '../src/world/exteriors/midtown42/index';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';

// A house that stands in no group is built by every other test and never appears in the game (1485 Broadway, December 31).
/** houses the newest map has replaced; goneFronts.ts leaves their fronts out on purpose */
const GONE = new Set(['row2961', 'row2831', 'row2832', 'sq_prow', 'sq_prow_side', 'sq_ghost', 'sq_46']);
test('every house around 42nd Street is in a group the game calls up', () => {
  const on = new Set(Object.values(AREA_GROUPS).flat());
  assert.deepEqual(Object.keys(AREA_BUILDINGS).filter((id) => !GONE.has(id) && (!on.has(id) || !HERO_BUILDINGS[id])), []);
  assert.deepEqual([...on].filter((id) => !AREA_BUILDINGS[id]), []);
});
