import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const P = JSON.parse(fs.readFileSync('public/data/ui/places.json', 'utf8')).places as { id: string; cat: string; name: string; x: number; z: number; source: string; placeholder?: boolean }[];
test('the map shows true places only: narrative\'s, and what stands on the street', () => {
  assert.deepEqual(P.filter((p) => p.placeholder || p.source === 'generated' || /pending|placeholder|for sale/i.test(p.name)).map((p) => p.id), []);
  const want = JSON.parse(fs.readFileSync('content/ui/map_shops.json', 'utf8')).places as { id: string; name: string }[]; for (const w of want) assert.equal(P.find((p) => p.id === w.id)?.name, w.name, `${w.id}: run tools/ui/places.ts`);
  const items = JSON.parse(fs.readFileSync('public/data/furniture.json', 'utf8')).items as [string, number, number][];
  for (const p of P) if (p.cat === 'payphone' || p.cat === 'callbox') assert.ok(items.some(([k, x, z]) => k === p.cat && Math.hypot(x - p.x, z - p.z) < 0.2), p.id);
});
