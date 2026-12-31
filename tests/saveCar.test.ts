import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three/webgpu'; import { Driving, type SavedCar } from '../src/engine/Driving'; import { MODEL_BY_ID } from '../src/vehicles/models';
const model = [...MODEL_BY_ID.keys()][0];
const rig = () => {
  const recs = new Map<string, Record<string, unknown>>(), made: { id: string; paint?: number }[] = []; let n = 0;
  const D = Object.assign(Object.create(Driving.prototype), { d: { player: { pos: { x: 0, y: 0, z: 0 } }, lead: () => 'char.teddy_arce', gameplay: () => ({ cars: { cars: recs } }) }, car: null, cars: [], roleCars: new Map(), roleOf: new Map() });
  D.placeRole = (role: string, vclass: string, x: number, z: number, m: string) => { const v = { id: `c${++n}`, modelId: m, object: { position: new THREE.Vector3(x + 2, 0, z) }, respray(p: number) { q.paint = p; } }, q: { id: string; paint?: number } = { id: v.id }, o = { v, vclass }; made.push(q); D.cars.push(o); D.roleCars.set(role, o); D.roleOf.set(o, role); recs.set(v.id, { owner: 'char.teddy_arce' }); return v.id; };
  const own = (x: number, rec: object) => { const v = { id: `own${++n}`, modelId: model, paint: 0x334455, object: { position: new THREE.Vector3(x, 0, 3) } }, o = { v, vclass: 'sedan' }; D.cars.push(o); recs.set(v.id, { ...rec }); return o; };
  return { D: D as Driving & { car: unknown; roleOf: Map<unknown, string> }, recs, made, own };
};
test('quitting at the wheel: the car comes back parked by him, in its color, and stays as stolen as it was', () => {
  const r = rig(), o = r.own(1, { owner: 'npc', stolenBy: 'char.teddy_arce' }); r.D.car = o as never; const c = JSON.parse(JSON.stringify(r.D.captureCar())) as SavedCar; assert.equal(c.model, model);
  const s = rig(), id = s.D.restoreCar(c)!; assert.ok(id); assert.equal(s.made[0].paint, 0x334455); assert.deepEqual(s.recs.get(id), { owner: 'npc', stolenBy: 'char.teddy_arce' }); assert.ok(s.D.captureCar(), 'and is saved again while he stands by it');
});
test('a car he left a block away is gone, and a job brings its own', () => { const r = rig(); r.own(80, {}); assert.equal(r.D.captureCar(), null); const o = r.own(1, {}); r.D.roleOf.set(o, 'vehicle_role.delroys_cab'); r.D.car = o as never; assert.equal(r.D.captureCar(), null); assert.equal(r.D.restoreCar({ model: 'no such', vclass: 'sedan', x: 0, z: 0, owner: null }), null); });
