import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { decodeIndex } from '../src/interiors/indexFormat';
import { setShopList, shopAtBay, shopBehind, type ShopListFile } from '../src/interiors/shopList';
import { APART, OWNER_NAMES, kindOfTrade, type Shopfront } from '../src/interiors/shopNames';

const F = (JSON.parse(fs.readFileSync('docs/interiors/shopfronts.json', 'utf8')) as { fronts: Shopfront[] }).fronts;
const units = new Map(decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings.flatMap((b) => b.units.map((u) => [u.id, { b, u }] as const)));
test('every shop door has one name, and it is the name of the room behind it', () => {
  const seen = new Set<string>(); assert.ok(F.length > 2000);
  for (const f of F) { const r = f.unit ? units.get(f.unit) : undefined; assert.ok(r, `${f.unit} is in the index`); assert.ok(!seen.has(f.unit!), `${f.unit} once`); seen.add(f.unit!); assert.equal(r.b.id, f.b); assert.equal(r.u.kind, f.kind, `${f.name} hangs over its own trade`); assert.ok(f.name.length > 1); }
  const SHOP = new Set(F.map((f) => f.kind)); for (const [id, { u }] of units) if (u.kind !== 'hero' && SHOP.has(u.kind)) assert.ok(seen.has(id), `${id} (${u.kind}) has a name`);
});
test('a written board hangs over the trade it was written for', () => {
  const near = [['coffee_shop', 'diner'], ['deli', 'bodega'], ['clothing', 'garment_showroom']];
  const W = new Map(fs.readdirSync('content').filter((f) => /^signs_.*json$/.test(f)).flatMap((f) => ((JSON.parse(fs.readFileSync(`content/${f}`, 'utf8')) as { shops?: { id: string; trade?: string }[] }).shops ?? []).map((s) => [s.id, s.trade] as const)));
  for (const f of F) { const t = W.get(f.from), k = t && f.kind !== 'hero' ? kindOfTrade(t) : null; if (k) assert.ok(k === f.kind || near.some((n) => n.includes(k) && n.includes(f.kind)), `${f.name} (${t}) over ${f.kind}`); }
});
test(`no shop's name twice within ${APART} m; a bare trade word may repeat`, () => {
  const by = new Map<string, Shopfront[]>(); for (const f of F) if (f.from !== 'made' || OWNER_NAMES.has(f.name.split(' ')[0])) (by.get(f.name) ?? by.set(f.name, []).get(f.name)!).push(f);
  const twice: string[] = []; for (const [n, l] of by) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const d = Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z); if (d < APART) twice.push(`${n}: ${l[i].unit} and ${l[j].unit}, ${d.toFixed(0)} m`); }
  assert.deepEqual(twice, []);
});
test('the game reads the same names, by door and by bay', () => {
  setShopList(JSON.parse(fs.readFileSync('public/data/interiors/shopfronts.json', 'utf8')) as ShopListFile);
  for (const f of F) assert.equal(shopBehind(f.unit!)?.name, f.name); let n = 0;
  for (const f of F) for (const [h, face, a, b] of f.bays ?? []) for (let q = a; q <= b; q++) { const s = shopAtBay(h, face, q); assert.ok(s, `${h}:${face}:${q}`); if (s.name === f.name) n++; }
  assert.ok(n > 1000); assert.equal(shopAtBay('wu186', 1, 0)?.name, 'FRANKLY ORANGE');
});
