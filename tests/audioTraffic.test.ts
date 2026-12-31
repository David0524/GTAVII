import test from 'node:test'; import assert from 'node:assert/strict'; import { VehicleAudio } from '../src/audio/vehicles/vehicles'; import { VehicleLights } from '../src/shared/traffic';
/** Found in the running game (24 Dec): the real sim's queues squealed 24 times a minute, and two cars at one distance traded an engine every 0.7 s. */
function street(cars: { id: number; x: (t: number) => number; speed: number; lights: number }[], fps: number, seconds: number, engines = 2) {
  let t = 0; const played: string[] = [], handle = { stop() {}, setGain() {}, src: null, o: {} }, r = { next: Math.random, range: (a: number, b: number) => a + (b - a) * Math.random(), u32: () => 1, bi: () => 0 };
  const env = { live: true, q: { engines }, rng: r, geo: { streets: [], nearestStreet: () => null }, clock: { hour: 14 }, weather: { rain: 0, wet: 0, kind: 'clear' }, interior: null, traffic: {}, peds: {}, canyon: { state: { ax: 1, az: 0, width: 20, street: '' } }, ctx: { get currentTime() { return t; } }, bank: { get: () => null, groupsLoaded: new Set() }, vm: { listener: { position: [0, 1.6, 0], velocity: [0, 0, 0] }, play: (o: { name: string }) => { played.push(o.name); return handle; } }, oneShot: (n: string) => { played.push(n); return handle; }, emit() {} };
  const V = new VehicleAudio(env as never); const views = cars.map((c) => ({ id: c.id, vclass: 'sedan', variant: 0, x: 0, y: 0, z: 3, yaw: 0, speed: c.speed, lights: c.lights, state: 'drive' })); V.bindSim({ on() {}, vehicles: views, peds: [] } as never);
  for (; t < seconds; t += 1 / fps) { cars.forEach((c, i) => { views[i].x = c.x(t); }); V.update(1 / fps); } return played;
}
test('brakes squeal now and then, as often on a fast machine as on a slow one', () => {
  const queue = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, x: () => i * 1.7 - 34, speed: 1.2, lights: VehicleLights.Brake })), per = (fps: number) => street(queue, fps, 240).filter((n) => n === 'brake.squeal').length / 4, slow = per(20), fast = per(120);
  assert.ok(slow >= 3 && slow <= 13, `${slow} a minute at 20 fps`); assert.ok(fast >= 3 && fast <= 13, `${fast} a minute at 120 fps`);
});
test('a frame that takes 0.7 s does not cut and restart the engines', () => {
  const parked = [{ id: 10, x: () => 5, speed: 0, lights: 0 }]; assert.equal(street(parked, 1.4, 20).filter((n) => n === 'traffic.10').length, 1);
});
test('two cars at about the same distance do not trade an engine back and forth', () => {
  const near = [10, 11, 12].map((id, k) => ({ id, x: (t: number) => 8 + 0.6 * Math.sin(t * 9 + k * 2.1), speed: 0, lights: 0 })), starts = street(near, 30, 20).filter((n) => n.startsWith('traffic.1')).length;
  assert.equal(starts, 2);
});
test('doors of sim\'s cars: open and shut; a driver who runs leaves his open until somebody comes back to it; brakes by speed', () => {
  const on: Record<string, (e: any) => void> = {}, said: string[] = [], r = { next: Math.random, range: (a: number, b: number) => (a + b) / 2, u32: () => 1, bi: () => 0 };
  const env = { rng: r, geo: { streets: [] }, ctx: { currentTime: 0 }, vm: { listener: { position: [0, 1.6, 0] }, play: (o: { name: string }) => { said.push(o.name); return { stop() {} }; } }, weather: { wet: 0 }, oneShot: (n: string, o: { delay?: number }) => void said.push(`${n}${o.delay ? '+' : ''}`) };
  const V = new VehicleAudio(env as never); V.bindSim({ on: (t: string, f: (e: any) => void) => { on[t] = f; }, vehicles: [], peds: [] } as never); const take = () => said.splice(0);
  on.carDoor({ vehicle: 1, act: 'enter', duration: 1.2, x: 5, z: 0 }); assert.deepEqual(take(), ['door.latch', 'door.slam+']); on.carDoor({ vehicle: 1, act: 'exit', x: 200, z: 0 }); assert.deepEqual(take(), []);
  on.driverReacts({ vehicle: 2, act: 'bail', x: 5, z: 0 }); on.carDoor({ vehicle: 2, act: 'exit', duration: 0.8, x: 5, z: 0 }); assert.deepEqual(take(), ['door.latch']); on.carDoor({ vehicle: 2, act: 'enter', x: 5, z: 0 }); assert.deepEqual(take(), ['door.slam+']);
  on.driverReacts({ vehicle: 3, act: 'duck', speed: 1, x: 5, z: 0 }); assert.deepEqual(take(), []); on.driverReacts({ vehicle: 3, act: 'duck', speed: 11, x: 5, z: 0 }); assert.equal(take().length, 1);
});
