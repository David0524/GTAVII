import test from 'node:test';
import assert from 'node:assert/strict';
import { VendorCarts } from '../src/engine/vendorCarts';

const view = (id: string, x: number, prop: string | null = 'cart_hot_dog') => ({ id, prop, cartX: x, cartZ: 0, cartYaw: 0, open: true, umbrella: true, variant: 0, state: 'open' });
function rig(views: ReturnType<typeof view>[], ground = (_x: number) => true) {
  const on = new Map<string, (e: any) => void>(), log: string[] = []; let synced: string[] = [];
  const props = { on: (t: string, cb: (e: any) => void) => { on.set(t, cb); return () => true; }, sync: (v: any[]) => { synced = v.map((x) => x.id); }, update() {}, dispose() {}, right: (id: string) => log.push(`right ${id}`),
    shove: (id: string, _f: unknown, j: number) => { log.push(`shove ${id} ${j}`); on.get('cartHit')!({ id, by: null, speed: 5 }); } };
  const sim = { vendorViews: views, vendorCartMoved: (id: string) => { log.push(`moved ${id}`); return true; }, on: (t: string, cb: (e: any) => void) => on.set(`sim.${t}`, cb) };
  const c = new VendorCarts(props as never, sim as never, { reach: 100, ground, game: () => ({ cartHit: (id, o) => { log.push(`hit ${id} ${o.by}`); return true; } }) });
  return { c, on, log, synced: () => synced };
}

test('carts near the player exist, one new one a frame, and stay a little past the edge', () => {
  const r = rig([view('a', 10), view('b', 50), view('far', 300), view('coat', 5, null)]);
  r.c.sync({ x: 0, z: 0 }); assert.deepEqual(r.synced(), ['a']);
  r.c.sync({ x: 0, z: 0 }); assert.deepEqual(r.synced(), ['a', 'b']);
  r.c.sync({ x: -60, z: 0 }); assert.deepEqual(r.synced(), ['a', 'b'], '110 m away: kept');
  r.c.sync({ x: -100, z: 0 }); assert.deepEqual(r.synced(), ['a']);
  r.c.sync({ x: -60, z: 0 }); assert.deepEqual(r.synced(), ['a'], 'not made again before 100 m');
});
test('no cart over ground that is not solid yet', () => {
  let solid = false; const r = rig([view('a', 10)], () => solid);
  r.c.sync({ x: 0, z: 0 }); assert.deepEqual(r.synced(), []);
  solid = true; r.c.sync({ x: 0, z: 0 }); assert.deepEqual(r.synced(), ['a']);
});
test('hits go to gameplay, a cart overturned on foot gets its push once', () => {
  const r = rig([view('a', 10)]); r.c.sync({ x: 0, z: 0 });
  r.on.get('cartHit')!({ id: 'a', by: 'player', byVehicle: 'car7', speed: 8 }); r.on.get('cartHit')!({ id: 'a', by: null, byVehicle: 'car8', speed: 8 });
  r.c.overturned('a', 'car', { x: 0, z: 0 }); r.c.overturned('a', 'player', { x: 0, z: 0 });
  r.on.get('sim.cartRighted')!({ id: 'a' }); r.on.get('cartMoved')!({ id: 'a', x: 1, z: 1, yaw: 0 });
  assert.deepEqual(r.log, ['hit a player', 'hit a car', 'shove a 700', 'right a', 'moved a']);
});
