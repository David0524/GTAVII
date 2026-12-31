/** Mission cars: legs driven in a bound role car, and what happens when that car is lost. Uses the shipped mission data. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, legVehicle, type MissionCar, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { Driving, carState } from '../src/engine/Driving';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const placeRecs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(read('public/data/streets.json'), placeRecs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const hack = read('content/missions/hack.json') as MissionDef;
const cab = 'vehicle_role.cab';
const at = (m: MissionDef, id: string) => m.objectives.findIndex((o) => o.id === id);

function rig(def: MissionDef = hack) {
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null as string | null, interior: null as string | null };
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const car: { now: (MissionCar & { id: string }) | null; n: number } = { now: null, n: 0 };
  const placed: { role: string; x: number; z: number }[] = [], ends: { result: string; reason?: string }[] = [], hud: string[] = [];
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 720, date: '1974-06-24' }), state: () => st,
    loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0', // a dialogue here stays open
    objective: (o) => { if (o) hud.push(o.text); }, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e), addMoney: () => {},
    placeMissionVehicle: (role, x, z) => { placed.push({ role, x, z }); car.now = { id: `veh.${++car.n}`, x, z, state: 'ok' }; return car.now.id; },
    missionVehicle: () => car.now,
  };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], placeRecs);
  const go = (ref: string) => { const w = rt.resolve(ref)!; p.x = w.x; p.z = w.z; };
  const board = () => { p.inCar = true; p.vehicleId = car.now!.id; };
  const run = (s: number) => { for (let t = 0; t < s; t += 0.5) rt.update(0.5); };
  const cur = () => rt.active?.def.objectives[rt.active.idx].id ?? null;
  return { rt, p, car, placed, ends, hud, go, board, run, cur };
}

test('legVehicle: drive legs carry the car; a foot chase, a switched lead and an opt-out do not', () => {
  assert.deepEqual(hack.objectives.filter((_, i) => legVehicle(hack, i)).map((o) => o.id), ['o2', 'o3', 'o4', 'o6', 'o7']);
  const labor = read('content/missions/labor_day.json') as MissionDef;
  assert.deepEqual(labor.objectives.filter((_, i) => legVehicle(labor, i)).map((o) => o.id), ['o1', 'o2']);
  const opt = { ...hack, objectives: hack.objectives.map((o) => (o.id === 'o3' ? { ...o, vehicleOptional: true } : o)) };
  assert.equal(legVehicle(opt, at(opt, 'o3')), null);
});

test('M3 fare and race count only from the mission cab, and the HUD sends the player back to it', () => {
  for (const [id, to, next] of [['o3', 'W 23rd St & 7th Ave', 'o4'], ['o4', 'W 34th St & 6th Ave', 'o5']]) {
    const r = rig(); r.rt.begin(hack, at(hack, id)); r.go(to);
    r.run(5); assert.equal(r.cur(), id, `${id} on foot`);
    assert.equal(r.hud.at(-1), 'Get back in the cab');
    r.p.inCar = true; r.p.vehicleId = 'veh.other'; r.run(5); assert.equal(r.cur(), id, `${id} in another car`);
    assert.equal(r.hud.filter((t) => t === 'Get back in the cab').length, 1, 'shown once, not every frame');
    r.board(); r.run(1); assert.equal(r.cur(), next, `${id} in the cab`);
  }
});

test('back in the cab away from the destination: the leg text returns', () => {
  const r = rig(); r.rt.begin(hack, at(hack, 'o3')); r.p.x = 9999; r.run(1); r.board(); r.run(1);
  assert.equal(r.hud.at(-1), hack.objectives[at(hack, 'o3')].text);
});

test('a wrecked cab fails the mission once, with a reason; retry puts a new cab by the player at the checkpoint', () => {
  const r = rig(); r.rt.begin(hack, at(hack, 'o6')); r.board(); r.run(1);
  r.car.now!.state = 'destroyed'; r.run(3);
  assert.deepEqual(r.ends.map((e) => [e.result, e.reason]), [['failed', 'The cab is wrecked']]);
  assert.equal(r.rt.active, null);
  r.p.inCar = false; r.p.vehicleId = null; r.p.x = 123; r.p.z = 456;
  assert.ok(r.rt.retry());
  assert.equal(r.cur(), 'o5', 'last checkpoint reached');
  assert.deepEqual(r.placed.at(-1), { role: cab, x: 123, z: 456 });
  r.run(20); assert.ok(r.rt.active, 'the new cab is fine: no second fail');
});

test('a cab wrecked before boarding, or during a dialogue between two drives, also fails', () => {
  for (const id of ['o2', 'o5']) {
    const r = rig(); r.rt.begin(hack, at(hack, id)); r.car.now!.state = 'destroyed'; r.run(1);
    assert.equal(r.ends[0]?.reason, 'The cab is wrecked', id);
  }
});

test('no dead end: a cab that will not run fails after 8 s, not on a stall it recovers from', () => {
  const r = rig(); r.rt.begin(hack, at(hack, 'o3')); r.board();
  r.car.now!.state = 'dead'; r.run(6); assert.ok(r.rt.active);
  r.car.now!.state = 'ok'; r.run(1); r.car.now!.state = 'dead'; r.run(6); assert.ok(r.rt.active, 'the clock starts over');
  r.run(3); assert.deepEqual(r.ends.map((e) => e.reason), ["The cab won't run any more"]);
});

test('a car nothing needs any more, or that no longer exists, never fails or blocks the mission', () => {
  const done = rig(); done.rt.begin(hack, at(hack, 'o8')); done.run(20); assert.deepEqual(done.ends, []);
  const past = rig(); past.rt.begin(hack, at(hack, 'o7')); past.board(); past.go('loc.penn_hack_stand'); past.run(1);
  assert.equal(past.cur(), 'o8'); past.car.now!.state = 'destroyed'; past.run(20); assert.deepEqual(past.ends, [], 'wrecked after the last drive');
  const gone = rig(); gone.rt.begin(hack, at(hack, 'o3')); gone.car.now = null; gone.go('W 23rd St & 7th Ave'); gone.run(1); assert.equal(gone.cur(), 'o4');
});

/** a stand-in for Vehicle with the fields carState and Driving read */
const at3 = (x: number) => { const q = new THREE.Object3D(); q.position.x = x; return q; };
const veh = (id: string, x: number, o: Record<string, unknown> = {}) => ({ id, stage: 'intact', speed: 0, components: { engine: 1 },
  engine: { running: false, fuelEnabled: true, fuel: 40, batteryCharge: 1 }, object: at3(x), ...o }) as never;

test('carState: parked cold is ok; no fuel, flat battery, no engine or on its roof is dead; wrecked is destroyed', () => {
  const eng = (o: object, rest = {}) => carState(veh('v', 0, { engine: { running: false, fuelEnabled: true, fuel: 40, batteryCharge: 1, ...o }, ...rest }));
  assert.equal(eng({}), 'ok');
  assert.equal(eng({ fuel: 0 }), 'dead'); assert.equal(eng({ fuel: 0, fuelEnabled: false }), 'ok');
  assert.equal(eng({ batteryCharge: 0.1 }), 'dead'); assert.equal(eng({ batteryCharge: 0.1 }, { speed: 6 }), 'ok', 'rolling: push start');
  assert.equal(eng({ batteryCharge: 0.1, running: true }), 'ok');
  assert.equal(eng({ running: true }, { components: { engine: 0.01 } }), 'dead');
  assert.equal(carState(veh('v', 0, { stage: 'destroyed' })), 'destroyed');
  const roof = new THREE.Object3D(); roof.rotation.z = Math.PI; roof.updateMatrixWorld(); assert.equal(carState(veh('v', 0, { object: roof })), 'dead');
});

test('F takes the mission car when it is in reach, even with traffic nearer (dr15); otherwise the nearest', () => {
  const traffic = { id: 7, vclass: 'taxi', variant: 0, x: 1.5, z: 0, yaw: 0, speed: 0 };
  const d = new Driving({ input: { isTouch: false }, player: { pos: { x: 0, z: 0 } }, sim: { vehicles: [traffic] }, parked: () => [] } as never);
  const mine = { v: veh('veh.cab', 3), vclass: 'taxi' }; d.cars.push(mine);
  assert.equal(d.nearestCar()?.kind, 'traffic', 'an ordinary owned car gets no priority');
  (d as unknown as { roleOf: Map<unknown, string> }).roleOf.set(mine, cab);
  assert.equal(d.nearestCar()?.kind, 'own');
  (mine.v as unknown as { object: THREE.Object3D }).object.position.x = 9;
  assert.equal(d.nearestCar()?.kind, 'traffic', 'out of reach');
});
test('down on a platform the cars of the avenue above are not offered (M23)', () => {
  const traffic = { id: 7, vclass: 'taxi', variant: 0, x: 1.5, y: 0, z: 0, yaw: 0, speed: 0 }, at = (y: number) => new Driving({ input: { isTouch: false }, player: { pos: { x: 0, y, z: 0 } }, sim: { vehicles: [traffic] }, parked: () => [] } as never).nearestCar();
  assert.equal(at(0.15)?.kind, 'traffic'); assert.equal(at(-9.6), null);
});

test('when the mission lets go of its car, a wreck puts the player out beside it; a running car is left to them', () => {
  for (const [stage, out] of [['destroyed', true], ['intact', false]] as const) {
    const player = { pos: { x: 0, z: 0 }, active: false, collider: { setEnabled: () => {} }, teleport: () => {} };
    const d = new Driving({ input: { isTouch: false }, player, sim: null, parked: () => [], seat: () => {}, gameplay: () => null } as never);
    const mine = { v: veh('veh.cab', 3, { stage, speed: 9, entryPoints: () => ({ doors: [] }), setInput: () => {}, ignition: () => {}, setParked: () => {} }), vclass: 'taxi' };
    d.cars.push(mine); d.car = mine;
    const inner = d as unknown as { roleOf: Map<unknown, string>; roleCars: Map<string, unknown> }; inner.roleOf.set(mine, cab); inner.roleCars.set(cab, mine);
    assert.equal(d.roleState(cab)?.state, stage === 'destroyed' ? 'destroyed' : 'ok');
    d.releaseRole(cab);
    assert.equal(d.car === null, out, stage); assert.equal(d.roleState(cab), null);
  }
});

test('a two-wheeler is never offered: taking one threw, and it had already left the traffic (mission play, 24 Dec)', () => {
  const at = (id: number, vclass: string) => ({ id, vclass, variant: 0, x: 1.5, z: 0, yaw: 0, speed: 0 });
  const offer = (v: unknown[], p: unknown[] = []) => new Driving({ input: { isTouch: false }, player: { pos: { x: 0, z: 0 } }, sim: { vehicles: v }, parked: () => p } as never).nearestCar()?.kind ?? null;
  for (const c of ['motorcycle', 'police_motorcycle', 'bicycle']) { assert.equal(offer([at(1, c)]), null, c); assert.equal(offer([], [at(1, c)]), null, `parked ${c}`); }
  assert.equal(offer([at(1, 'motorcycle'), { ...at(2, 'sedan'), x: 2.5 }]), 'traffic', 'the car behind it still is');
});

test("a scene's car (M25): not to be taken, the player rides in it without controls and gets out on his side", () => {
  const seats: unknown[] = [], player = { pos: { x: 0, y: 0, z: 0 }, active: true, solid: true, collider: { setEnabled(v: boolean) { player.solid = v; } }, teleport(x: number, y: number, z: number) { Object.assign(player.pos, { x, y, z }); } };
  const drawn: boolean[] = [], spawned: { id: string; pose: { x: number; z: number; yaw: number } }[] = [];
  const factory = { resolve: () => ({ modelId: 'bancroft' }), spawn: (_w: unknown, _s: unknown, id: string, pose: { x: number; y: number; z: number; yaw: number }) => { spawned.push({ id, pose }); const v = veh('veh.1', pose.x, { setParked: () => {}, setDrawn: (on: boolean) => { drawn.push(on); }, on: () => {}, dispose: () => {}, seatPose: (q: string) => new THREE.Matrix4().makeTranslation(pose.x + (q === 'driver' ? -0.4 : 0.4), 0.6, pose.z), entryPoints: () => ({ doors: [{ seat: 'driver', door: new THREE.Vector3(pose.x - 1.6, 0, pose.z) }, { seat: 'passenger', door: new THREE.Vector3(pose.x + 1.6, 0, pose.z) }] }) }); (v as unknown as { object: THREE.Object3D }).object.position.z = pose.z; return v; } };
  const d = new Driving({ input: { isTouch: false }, player, physics: { world: null, ray: () => null }, scene: null, factory, sim: { vehicles: [], parkedCars: () => [{ x: 5, z: 2 }] }, parked: () => [], seat: (m: unknown) => seats.push(m), gameplay: () => null } as never);
  assert.ok(d.sceneCar('m25', 'sedan', 5, 2, { yaw: 1.57 })); assert.deepEqual([spawned[0].pose.x, spawned[0].pose.z, spawned[0].pose.yaw], [5, 2, 1.57]);
  assert.equal(d.takenParked.size, 1, "the sim's own car on that spot is not drawn through it");
  Object.assign(player.pos, { x: 4, z: 2 }); assert.equal(d.nearestCar(), null, 'nobody is offered it');
  assert.ok(d.scenePose('m25', 'driver')); assert.equal(d.scenePose('other', 'driver'), null);
  { const e = d.scenePose('m25', 'driver')!.elements; assert.ok(e[10] < -0.99 && Math.abs(e[12] - 4.6) < 1e-6, 'he looks where the car goes (cars face -Z, people +Z), in his own seat'); }
  d.hideSceneCars(true); d.hideSceneCars(false); assert.deepEqual(drawn, [false, true], 'out of a film of its own, shadow and all, and back');
  assert.equal(d.ride('other'), false); assert.equal(d.ride('m25'), true); assert.ok(d.driving && !d.car && !player.solid && !player.active);
  assert.equal(d.useInCar(), 'moving', 'no way out by himself'); assert.ok(d.driving);
  const out = d.getOut()!; assert.ok(out.x > 5, 'the passenger side'); assert.ok(!d.driving && player.solid); assert.equal(seats.at(-1), null);
  d.ride('m25'); d.sceneCarGone('m25'); assert.ok(!d.driving && player.solid, 'the car goes: he is out first'); assert.equal(d.cars.length, 0); assert.equal(d.takenParked.size, 0);
});

test('a job\'s car stands where its step says, not where the job began (M10: Moretti\'s van was at the Corwin; Bulldog Scoop had none at all)', () => {
  let n = 0;
  for (const dir of ['content/missions', 'content/side']) for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const def = read(`${dir}/${f}`) as MissionDef; if (!Array.isArray(def.objectives)) continue;
    for (const o of def.objectives as (MissionDef['objectives'][number] & { place?: string })[]) {
      if (o.type !== 'enter_vehicle' || !o.vehicle?.startsWith('vehicle_role.')) continue; const w = places.resolve(o.at ?? o.place ?? ''); if (!w) continue; n++;
      const r = rig(def); r.rt.begin(def); const c = r.placed.find((q) => q.role === o.vehicle); assert.ok(c, `${def.id}: ${o.vehicle} is not placed`); assert.ok(Math.hypot(c.x - w.x, c.z - w.z) < 1, `${def.id} ${o.id}: ${Math.hypot(c.x - w.x, c.z - w.z).toFixed(0)} m from ${o.at ?? o.place}`);
    }
  }
  assert.ok(n > 8, `${n} cars looked at`);
});

test('the camera behind a car: a sedan as ever, a van, a truck and a bus from outside, also when a wall stands right behind them (M10)', async () => {
  const { chaseEye } = await import('../src/engine/Driving');
  assert.deepEqual([chaseEye({ top: 1.4, half: 2.6 }, 0).back, chaseEye({ top: 1.4, half: 2.6 }, 0).up, chaseEye({ top: 1.4, half: 2.6 }, 0).roof], [6.2, 2.3, 1.6]);
  for (const [name, top, half] of [['van', 2.0, 2.43], ['box truck', 3.2, 4], ['bus', 3.0, 6.1], ['cab with its sign', 1.65, 2.7]] as const) for (const speed of [0, 15]) {
    const e = chaseEye({ top, half }, speed); assert.ok(e.back > half + 2, `${name}: ${e.back} m back`); assert.ok(e.roof > top && e.up > e.roof, `${name}: the way back begins over the roof and rises`);
  }
});

test('a talk out of the car: the lens closes in on who speaks, and is as it was afterwards, and at once when he gets out in the middle of it (M10: Mr. Baek a hand high)', () => {
  const d = new Driving({ input: { isTouch: false }, player: { pos: { x: 0, z: 0 } }, sim: null, parked: () => [] } as never), cam = { fov: 60, updateProjectionMatrix() {} } as never as import('three').PerspectiveCamera;
  d.lens(cam, 0.1, false); assert.equal(cam.fov, 60); for (let i = 0; i < 40; i++) d.lens(cam, 0.1, true); assert.equal(cam.fov, 30); for (let i = 0; i < 40; i++) d.lens(cam, 0.1, false); assert.equal(cam.fov, 60);
  d.lens(cam, 0.1, true); assert.ok(cam.fov < 60); d.lens(cam, 0, false); assert.equal(cam.fov, 60); cam.fov = 72; d.lens(cam, 0.1, false); assert.equal(cam.fov, 72, 'the player\'s own setting is left alone');
});

test('a hot-wire that stalls: the engine is off, gas moves nothing, and the wires have to catch first (hands run, KIT 0b5de1484: it drove off all the same)', () => {
  for (const ok of [false, true]) { let on = true, input = { throttle: 0 }, tries = 0;
    const v = veh('veh.p', 1.5, { speed: 0, gear: 1, ignition: (b: boolean) => { on = b; }, hotwire: () => { on = true; }, breakWindow: () => {}, setParked: () => {}, setInput: (i: { throttle: number }) => { input = i; }, update: () => {}, on: () => {}, installMod: () => {} });
    const player = { pos: { x: 0, y: 0, z: 0 }, active: true, collider: { setEnabled() {} } }, g = { cars: { cars: new Map(), add() {}, methods: () => ['smash'] }, enterCar: () => ({ ok: true, needsHotwire: true }), hotwire: () => ({ ok: ok || ++tries > 1 }) };
    const d = new Driving({ input: { isTouch: false, gas: 1, brake: 0, move: { x: 0, y: 0 }, isHeld: () => false, activeDevice: 'kbm' }, player, lead: () => 'char.teddy_arce', gameplay: () => g, sim: null, parked: () => [], seat: () => {}, scene: null, physics: { world: null }, factory: {} } as never);
    d.cars.push({ v, vclass: 'sedan' }); assert.equal(d.tryEnter(), true); assert.equal(on, ok); d.fixed(1 / 60); assert.equal(input.throttle > 0, ok, 'gas');
    if (!ok) { assert.equal(d.useInCar(), 'started'); assert.equal(on, true); d.fixed(1 / 60); assert.ok(input.throttle > 0); } }
});
