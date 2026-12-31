import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PLUG_SHOP } from '../src/world/meshBuilder'; import { SHOP_KIND_ID } from '../src/interiors/windowRooms';
test('the stock ids behind plain shop glass are the ones interiors\' shader knows', () => {
  for (const [k, id] of Object.entries(PLUG_SHOP)) { if (k in SHOP_KIND_ID) assert.equal(id, SHOP_KIND_ID[k], k); assert.ok(id > 0 && id < 64); }
  const kinds = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')).kinds as string[];
  const none = kinds.filter((k) => !(k in PLUG_SHOP)); assert.deepEqual(none.sort(), ['garage', 'gym', 'loft', 'sro', 'tenement'], 'kinds without display windows');
});
