import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { streetAt } from '../src/ui/map/grid';

const streets = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../public/data/streets.json'), 'utf8'));
test('minimap street label: the street you are on, and the cross street at a corner', () => {
  const corner = streetAt(streets, -250, -666); // Broadway & W 31st
  assert.ok(corner.on && corner.cross, JSON.stringify(corner));
  assert.deepEqual([corner.on, corner.cross].sort(), ['Broadway', 'W 31 St']);
  const mid = streetAt(streets, -605, -705); // 7th Ave between 31st and 32nd: no cross street
  assert.equal(mid.on, '7 Av'); assert.equal(mid.cross, null);
});
