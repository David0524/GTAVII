import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shopDoors, nearestDoor } from '../src/engine/ShopDoors';

test('shop doors: located by their own corner, or their business\'s place or corner; unresolved ones listed, not guessed', () => {
  const pos: Record<string, { x: number; z: number }> = { 'W 38th St & 8th Ave': { x: 10, z: 20 }, 'loc.cafe': { x: -50, z: 5 } };
  const { doors, missing } = shopDoors(
    [{ id: 'shop.gun', at: 'W 38th St & 8th Ave', name: 'Wexler' }, { id: 'shop.cafe', biz: 'biz.cafe' }, { id: 'shop.lost', biz: 'biz.nowhere' }, { id: 'shop.none' }],
    [{ id: 'biz.cafe', name: 'Royal Cafeteria', where: 'loc.cafe' }, { id: 'biz.nowhere', where: 'Atlantis' }],
    (r) => pos[r] ?? null);
  assert.deepEqual(doors, [{ id: 'shop.gun', name: 'Wexler', x: 10, z: 20 }, { id: 'shop.cafe', name: 'Royal Cafeteria', x: -50, z: 5 }]);
  assert.deepEqual(missing, ['shop.lost', 'shop.none']);
  assert.equal(nearestDoor(doors, 18, 26)?.id, 'shop.gun');
  assert.equal(nearestDoor(doors, 200, 200), null);
});

test('shop doors: every shop in narrative\'s shops.json has an address to resolve (its own at, or its business\'s where)', () => {
  const shops = (JSON.parse(fs.readFileSync('content/shops.json', 'utf8')) as { shops: { id: string; biz?: string; at?: string }[] }).shops;
  const bj = JSON.parse(fs.readFileSync('content/businesses.json', 'utf8')) as { businesses?: { id: string; where?: string }[] } | { id: string; where?: string }[];
  const biz = Array.isArray(bj) ? bj : bj.businesses ?? [];
  const { doors, missing } = shopDoors(shops, biz, () => ({ x: 0, z: 0 }));
  assert.deepEqual(missing, [], `shops with no address: ${missing.join(', ')}`);
  assert.equal(doors.length, shops.length);
});
