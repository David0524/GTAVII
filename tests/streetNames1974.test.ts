import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** narrative's 1974 street names (docs/narrative/STREET_NAMES_1974.md): no post-1974 name reaches the map, route calls or signs */
test('streets.json and the corner signs carry 1974 names only', () => {
  const streets: { n: string | null }[] = JSON.parse(readFileSync('public/data/streets.json', 'utf8'));
  const signs: [number, number, number, string, string][] = JSON.parse(readFileSync('public/data/furniture.json', 'utf8')).signs;
  const names = new Set([...streets.map((s) => s.n ?? ''), ...signs.flatMap((s) => [s[3], s[4]])]);
  for (const modern of ['Hudson Boulevard East', 'Hudson Boulevard West', 'West 27th Drive', 'Lincoln Tunnel Expressway']) assert.ok(!names.has(modern), `${modern} is post-1974`);
  assert.equal(streets.filter((s) => s.n === 'Lincoln Tunnel Approach').length, 17, 'the tunnel ramps are the Lincoln Tunnel Approach');
  for (const s of signs) assert.ok(s[3] && s[4], 'a corner sign names both streets');
});
