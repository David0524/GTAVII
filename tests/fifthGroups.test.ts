import { test } from 'node:test'; import assert from 'node:assert/strict';
import { AREA_BUILDINGS, AREA_GROUPS } from '../src/world/exteriors/fifth/index';
// a building drawn but named in no group is never shown: the church at 272 Fifth was nearly lost that way
test('every building of the Fifth Avenue area is in a group, and every group names real buildings', () => {
  const shown = new Set(Object.values(AREA_GROUPS).flat()); assert.deepEqual(Object.keys(AREA_BUILDINGS).filter((id) => !shown.has(id)), []); assert.deepEqual([...shown].filter((id) => !AREA_BUILDINGS[id]), []);
});
