import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shopDoors, onStreet, nearestDoor, localArea, Greeter, refusal, closedSign, type LocalGoods } from '../src/engine/ShopDoors';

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
  const shops = (JSON.parse(fs.readFileSync('content/shops.json', 'utf8')) as { shops: { id: string; biz?: string; at?: string; everywhere?: boolean }[] }).shops.filter((s) => !s.everywhere); // (`everywhere`: stands for every shop of its kind; the test below)
  const bj = JSON.parse(fs.readFileSync('content/businesses.json', 'utf8')) as { businesses?: { id: string; where?: string }[] } | { id: string; where?: string }[];
  const biz = Array.isArray(bj) ? bj : bj.businesses ?? [];
  const { doors, missing } = shopDoors(shops, biz, () => ({ x: 0, z: 0 }));
  assert.deepEqual(missing, [], `shops with no address: ${missing.join(', ')}`);
  assert.equal(doors.length, shops.length);
});

test('shop counters: the nearest keyed counter marker within 2 m on the same floor; unkeyed and other markers ignored', async () => {
  const { nearestCounter } = await import('../src/engine/ShopDoors');
  const mk = [
    { type: 'shop', x: 0, y: 0, z: 0, shop: 'shop.penn_coffee', name: 'concourse coffee shop' },
    { type: 'shop', x: 1, y: 0, z: 0, name: 'counter' }, // a generic counter with no shop id yet
    { type: 'bed', x: 0.5, y: 0, z: 0, shop: 'nope' },
    { type: 'service', x: 0, y: 4, z: 0, shop: 'shop.upstairs' },
  ];
  assert.equal(nearestCounter(mk, { x: 0.9, y: 0, z: 0 })?.shop, 'shop.penn_coffee');
  assert.equal(nearestCounter(mk, { x: 0, y: 4, z: 0.5 })?.shop, 'shop.upstairs');
  assert.equal(nearestCounter(mk, { x: 5, y: 0, z: 0 }), null);
});

test('a counter down in a station is not offered at the street door of the station; one whose room this build lacks still is', () => {
  const shops = [{ id: 'mezz', at: 'interior.herald_sq_station' }, { id: 'corner', at: 'W 34th St & 6th Ave' }, { id: 'gone', at: 'interior.not_built' }, { id: 'biz', biz: 'b' }];
  assert.deepEqual(onStreet(shops, (r) => r === 'interior.herald_sq_station').map((q) => q.id), ['corner', 'gone', 'biz']);
});

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
test('a shop that stands for every one of its kind: no address, at least one open room of the kind in the city, and its counter names it', async () => {
  const every = (read('content/shops.json').shops as { id: string; biz?: string; at?: string; everywhere?: boolean; greetings?: string[] }[]).filter((s) => s.everywhere); assert.ok(every.length >= 12, `${every.length}`);
  assert.deepEqual(onStreet(every, () => false), []);
  const { decodeIndex } = await import('../src/interiors/indexFormat'), { stockCounters } = await import('../src/interiors/cityShops'), kinds = new Map<string, number>();
  for (const b of decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings) for (const u of b.units) if (!u.locked) kinds.set(u.kind, (kinds.get(u.kind) ?? 0) + 1);
  const sold = new Map<string, number>(); for (const [k, n] of kinds) { const m = [{ id: 'a', type: 'shop', x: 0, y: 0, z: 0 }] as never[]; stockCounters(k, m, [], 'u'); const s = (m[0] as { shop?: string }).shop; if (s) sold.set(s, (sold.get(s) ?? 0) + n); }
  for (const s of every) { assert.ok(!s.at && !s.biz, s.id); assert.ok((sold.get(s.id) ?? 0) > 0, `${s.id}: no room of its kind`); assert.ok((s.greetings ?? []).length >= 2, s.id); }
});
test('what a neighborhood adds: every area stands on the map, its own middle is in it, and the first area wins', async () => {
  const { Places } = await import('../src/mission/places'), pj = read('content/places.json'), recs = Array.isArray(pj) ? pj : pj.places, places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
  const c = (r: string) => places.resolve(r), seen = new Set<string>();
  for (const s of read('content/shops.json').shops as { id: string; local?: LocalGoods[] }[]) for (const l of s.local ?? []) {
    const q = [0, 1].flatMap((i) => [0, 1].map((k) => c(`W ${l.streets[i]}${['th', 'st', 'nd', 'rd'][l.streets[i] % 10] ?? 'th'} St & ${l.avenues[k]}`))); assert.ok(q.every(Boolean), `${s.id} ${l.area}: a corner is not on the map`);
    const x = q.reduce((n, p) => n + p!.x / 4, 0), z = q.reduce((n, p) => n + p!.z / 4, 0); assert.equal(localArea([l], x, z, c), l, `${s.id} ${l.area}`); assert.equal(localArea([l], x + 3000, z, c), null); seen.add(l.area);
  }
  assert.ok(seen.size >= 5);
});
test('greetings: never the same twice in a row; one visit hears one', () => {
  const g = new Greeter(), L = ['a', 'b', 'c', 'd']; let t = 0, was = '';
  for (let i = 0; i < 200; i++) { t += 130_000; const d = g.draw('s', 'room', L, t); assert.ok(d.fresh); assert.notEqual(d.text, was); was = d.text; assert.deepEqual(g.draw('s', 'room', L, t + 5000), { text: was, fresh: false }); }
  assert.ok(g.draw('s', 'next door', L, t + 6000).fresh, 'the next deli has its own man'); assert.deepEqual(g.draw('x', 'r', ['only'], 0).text, 'only');
});
test('the shop a counter names reaches the game: Interiors.markers() gives it on (no counter indoors opened until 25 Dec: the id was left out here)', async () => {
  (globalThis as unknown as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null, style: {} }) }; const { Interiors } = await import('../src/interiors/runtime/Interiors'), { nearestCounter } = await import('../src/engine/ShopDoors'), THREE = await import('three');
  const me = { live: new Map([['u', { matrix: new THREE.Matrix4().makeTranslation(10, 0, 5), built: { markers: [{ id: 'u:shop:0', type: 'shop', x: 1, y: 0, z: 0, name: 'counter', shop: 'shop.city_deli' }] } }]]), frameYaw: () => 0 };
  const m = (Interiors.prototype.markers as unknown as (this: unknown, id: string) => { shop?: string }[]).call(me, 'u'); assert.equal(m[0].shop, 'shop.city_deli'); assert.equal(nearestCounter(m as never, { x: 11.5, y: 0, z: 5 })?.shop, 'shop.city_deli');
});

test('a refusal is said in words, never in the code\'s own name for it', () => {
  const src = fs.readFileSync(new URL('../src/gameplay/items/shop.ts', import.meta.url), 'utf8');
  const codes = [...src.matchAll(/reason: '([a-z_]+)'/g)].map((m) => m[1]!); assert.ok(codes.includes('no_money'));
  for (const c of [...codes, 'closed', undefined, 'something_new']) assert.doesNotMatch(refusal(c), /_|^[a-z]/, `${c}`);
});

test('a real room of every kind, built as the game builds it: whoever stands at its counter is offered its shop', async () => {
  const { decodeIndex } = await import('../src/interiors/indexFormat'), { KINDS } = await import('../src/interiors/catalog'), { buildInterior } = await import('../src/interiors/build'), { readChunk } = await import('../src/shared/chunkFormat'), { Interiors } = await import('../src/interiors/runtime/Interiors'), { nearestCounter } = await import('../src/engine/ShopDoors'), THREE = await import('three');
  const ids = new Set((read('content/shops.json').shops as { id: string }[]).map((s) => s.id)), want = new Set(['bodega', 'deli', 'coffee_shop', 'diner', 'bar', 'liquor', 'newsstand', 'cinema_lobby', 'pool_hall', 'hardware', 'florist']), ix = decodeIndex(read('public/data/interiors/index.json'), (k) => (KINDS as Record<string, { hours?: [string, string] }>)[k]?.hours);
  const near = ix.buildings.flatMap((b) => b.units.map((u) => ({ b, u, d: Math.hypot(u.ox + 2, u.oz + 19) }))).filter((q) => !q.u.locked).sort((p, q) => p.d - q.d), left = new Map([...want].map((k) => [k, 3])); // (three of each, the nearest to the first step)
  for (const { b, u } of near) { const n = left.get(u.kind) ?? 0; if (!n) continue; left.set(u.kind, n - 1);
    const q = fs.readFileSync(`public/data/chunks/${b.i}_${b.j}.bin`), rec = readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings.find((r) => r.id === b.id), ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
    const built = buildInterior({ unit: u, building: b, quality: 'low', ring, street: '', noBake: true } as never), me = { live: new Map([[u.id, { matrix: new THREE.Matrix4(), built }]]), frameYaw: () => 0 };
    const m = (Interiors.prototype.markers as unknown as (this: unknown, id: string) => { type: string; x: number; y: number; z: number; shop?: string }[]).call(me, u.id), at = m.find((k) => k.type === 'shop'); assert.ok(at, `${u.id} ${u.kind}: no counter`);
    const c = nearestCounter(m as never, { x: at!.x, y: at!.y, z: at!.z }); assert.ok(c?.shop && ids.has(c.shop), `${u.id} ${u.kind}: the counter sells nothing (${c?.shop})`); }
  assert.deepEqual([...left].filter(([, n]) => n === 3), [], 'a kind with no open room');
});
test('from the first step, at any hour, a counter with something to eat or drink is open within 150 m; the coffee shop 19 m off is open the first evening', async () => {
  const { decodeIndex } = await import('../src/interiors/indexFormat'), { KINDS, isOpen } = await import('../src/interiors/catalog'), s = read('public/data/world.json').spawn, near: { id: string; hours?: [string, string]; d: number }[] = [];
  for (const b of decodeIndex(read('public/data/interiors/index.json'), (k) => (KINDS as Record<string, { hours?: [string, string] }>)[k]?.hours).buildings) for (const u of b.units) if (!u.locked && /^(diner|coffee_shop|deli)$/.test(u.kind)) { const d = Math.hypot(u.ox + u.ux * u.door.t - s.x, u.oz + u.uz * u.door.t - s.z); if (d < 150) near.push({ id: u.id, hours: u.hours, d }); }
  for (let m = 0; m < 1440; m += 30) assert.ok(near.some((q) => isOpen(q.hours, m)), `${Math.floor(m / 60)}:${m % 60}: nothing open`);
  const first = near.sort((a, b) => a.d - b.d)[0]; assert.ok(first.d < 25 && isOpen(first.hours, 20 * 60 + 16), `${first.id} ${first.hours}`);
  assert.equal(closedSign('06:00'), 'Closed. Opens at 6 AM'); assert.equal(closedSign('09:30'), 'Closed. Opens at 9:30 AM');
});
