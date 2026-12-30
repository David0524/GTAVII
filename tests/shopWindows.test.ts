/** Shop windows of the kit's fronts: food only where the city has a food shop, and no two windows of one kind with the same version of its display along a front. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { bayKinds, baySeed } from '../src/world/exteriors/facade';
import { SIGN_KINDS } from '../src/world/exteriors/signKinds';
import { BAY_KINDS } from '../src/world/exteriors/bayFloors';
import { SHOP_KIND_ID } from '../src/interiors/windowRooms';
const K = SHOP_KIND_ID, FOOD = new Set([K.bodega, K.coffee_shop, K.deli, K.diner, K.bar]);
test('food only where it is sold, no display twice within eight shops of a kind', () => {
  let bays = 0, madeUp = 0; const food: string[] = [], twice: string[] = [];
  for (const [id, spec] of Object.entries(HERO_BUILDINGS)) spec.faces.forEach((face, fI) => {
    if (face.kind === 'party' || spec.floors[0]?.kind !== 'shop') return;
    const named = { ...face, trade: undefined }, kinds = bayKinds({ ...spec, faces: spec.faces.map((f, i) => (i === fI ? named : f)) }, fI), known = (b: number) => !!(SIGN_KINDS[`${id}:${fI}:${b}`] || BAY_KINDS[`${id}:${fI}`]?.[b] || face.shopKind || face.shopEdges || face.dress?.[b]?.kind || face.dress?.[b]?.trade || face.doors?.length || /^(wu186|flatiron|f200|b1107)$/.test(id));
    kinds.forEach((k, b) => { bays++; if (!known(b)) { madeUp++; if (FOOD.has(k)) food.push(`${id}:${fI}:${b} ${k}`); } });
    for (const salt of [0.03, 0.4, 0.97]) { const got = new Map<number, number[]>(); kinds.forEach((k, b) => { const v = Math.floor(baySeed(b, salt, kinds) * 8), l = got.get(k) ?? []; assert.ok(v >= 0 && v < 8); if (l.slice(-7).includes(v) || l.slice(-3).some((o) => o >> 1 === v >> 1)) twice.push(`${id}:${fI}:${b}`); l.push(v); got.set(k, l); }); }
  });
  assert.ok(bays > 1500, `${bays} bays`); assert.ok(madeUp > 100, `${madeUp} made up`); assert.deepEqual(food.slice(0, 10), []); assert.deepEqual(twice.slice(0, 10), []); console.log(`${bays} bays, ${madeUp} of them surely made up`);
});
