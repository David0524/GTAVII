import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { match } from '../police/description';

function lot() {
  const r = rig();
  r.g.cars.add({ id: 'sedan1', vclass: 'sedan', colour: 'green', locked: true, keysIn: false, x: 3, z: 0 });
  return r;
}

test('slim jim is quiet; smashing a window is loud and gets heard', () => {
  const a = lot();
  a.sim.add('w1', 25, 0, { yaw: -Math.PI / 2, nerve: 0.9 }); // facing away, 22 m off
  let res = a.g.enterCar('sedan1', 'slimjim', 0.5)!;
  assert.ok(res.ok && res.needsHotwire, 'in, now the dash');
  assert.ok(!a.has('crimeWitnessed'), 'nobody heard a slim jim');
  res = a.g.hotwire()!;
  assert.ok(res.ok || res.stalled);
  if (res.ok) assert.equal(a.g.pc.vehicle?.id, 'sedan1');
  const b = lot();
  b.sim.add('w1', 25, 0, { yaw: -Math.PI / 2, nerve: 0.9 });
  b.g.enterCar('sedan1', 'smash');
  assert.ok(b.has('crimeWitnessed'), 'breaking glass is heard');
});

test('Teddy (lockwork 70) beats Nick (20) at the slim jim', () => {
  let t = 0, n = 0;
  for (let i = 0; i < 200; i++) {
    const timing = i / 199;
    const a = rig('char.teddy_arce'); a.g.cars.add({ id: 'c', vclass: 'sedan', colour: 'tan', locked: true });
    if (a.g.enterCar('c', 'slimjim', timing)?.ok) t++;
    const b = rig('char.nick_varelas'); b.g.cars.add({ id: 'c', vclass: 'sedan', colour: 'tan', locked: true });
    if (b.g.enterCar('c', 'slimjim', timing)?.ok) n++;
  }
  assert.ok(t > n * 1.3, `Teddy's sweet spot is wider (${t} vs ${n} of 200)`);
});

test('the owner reports it: the plate, colour and class make the car hot; new plates break it', () => {
  const r = lot();
  r.g.enterCar('sedan1', 'slimjim', 0.5); r.g.hotwire(); if (!r.g.pc.vehicle) r.g.hotwire();
  assert.equal(r.g.pc.vehicle?.id, 'sedan1');
  r.until(() => r.g.policeSys.reports.length > 0, 4000, 1);
  const rep = r.g.policeSys.reports[0];
  assert.deepEqual(rep.kinds, ['theft']);
  assert.equal(rep.description.clothes.length, 0, 'nobody saw the driver');
  assert.ok(match(rep.description, r.g.appearance()) > 0.55, 'a cop who sees the car knows it');
  r.g.inv.give('char.teddy_arce', 'item.plates');
  assert.ok(r.g.swapPlates());
  const m = match(rep.description, r.g.appearance());
  assert.ok(m < 0.55, `new plates: ${m.toFixed(2)}`);
  // a respray changes the colour but the report still has the old one, and the class still fits
  assert.ok(r.g.cars.respray('sedan1', 'maroon'));
});

test('carjacking: instant, the driver is a witness who reacts', () => {
  const r = rig();
  r.sim.add('drv', 2, 0, { nerve: 0.5 });
  r.g.cars.add({ id: 'cab', vclass: 'taxi', colour: 'yellow', locked: false, driver: 'drv' });
  const reacts: any[] = []; r.g.on('notice', (e) => { if (e.kind === 'driverReacts') reacts.push(e); });
  const res = r.g.enterCar('cab', 'carjack')!;
  assert.ok(res.ok); assert.deepEqual(res.crimes, ['carjack']);
  assert.equal(reacts.length, 1);
  assert.ok(r.has('crimeWitnessed'));
});

test('shooting from a car: drive-by weapons only, out of the side windows', () => {
  const r = rig();
  r.g.cars.add({ id: 'mine', vclass: 'sedan', colour: 'tan', owner: 'char.teddy_arce' });
  r.g.enterCar('mine', 'keys');
  r.g.setContext({ vehicleYaw: 0 }); // nose to -z
  const shots: any[] = []; r.g.on('shot', (e) => { if (e.player && !e.jammed) shots.push(e); });
  r.g.equip('weapon.service');
  r.dir[0] = 0; r.dir[1] = 0; r.dir[2] = -1;           // through the windshield: no
  r.g.setFiring(true); r.step(0.1); assert.equal(shots.length, 0);
  r.dir[0] = 1; r.dir[2] = 0;                           // out of the right window: yes
  r.g.setFiring(true); r.step(0.1); assert.equal(shots.length, 1);
  r.g.inv.give('char.teddy_arce', 'item.pump'); r.g.equip('weapon.pump');
  r.g.setFiring(true); r.step(0.1); assert.equal(shots.length, 1, 'no pump shotgun from the driver seat');
});

import { RESPRAY } from '../index';
test("body shop respray: your own car or the one you're driving hot; a quick coat or a quality job; never someone else's", () => {
  const r = lot(); const T = 'char.teddy_arce'; r.g.inv.ensure(T).money = 50000;
  const c = r.g.cars.cars.get('sedan1')!;
  assert.ok(!r.g.respray('sedan1', 'black'), 'a stranger\'s car');
  c.stolenBy = T;
  assert.ok(r.g.respray('sedan1', 'black'));
  assert.equal(c.colour, 'black'); assert.equal(r.g.inv.ensure(T).money, 50000 - RESPRAY.quick);
  assert.ok(!r.g.respray('sedan1', 'black'), 'already black');
  const before = c.condition;
  assert.ok(r.g.respray('sedan1', 'maroon', 'quality'));
  assert.ok(Math.abs(c.condition - Math.min(1, before + 0.1)) < 1e-9, 'a proper job lifts the condition');
  assert.ok(r.events.some((x) => x.type === 'notice' && x.e.kind === 'respray'));
});

test("car work (vehicles' catalogue): one job per slot, ids for the engine; tinted glass hides the occupants, a plate swap re-plates, roof and wheels are things a witness sees", () => {
  const r = rig(); const T = 'char.teddy_arce'; r.g.inv.ensure(T).money = 5000000;
  const id = r.g.ownership.buyNew(T, 'showroom.coupe')!;
  assert.equal(r.g.carModsView(id).length, 13);
  assert.equal(r.g.installMod(id, 'rebuiltV8'), 'installed');
  assert.equal(r.g.installMod(id, 'rebuiltV8'), 'installed_already');
  assert.equal(r.g.installMod(id, 'policeEngine'), 'installed');
  assert.deepEqual(r.g.installedMods(id), ['policeEngine'], 'one engine at a time');
  const plate0 = r.g.cars.plate(id);
  assert.equal(r.g.installMod(id, 'plateSwap'), 'installed'); assert.notEqual(r.g.cars.plate(id), plate0);
  r.g.installMod(id, 'tintedGlass'); r.g.installMod(id, 'magWheels');
  const c = r.g.cars.cars.get(id)!;
  assert.ok(c.tinted); assert.deepEqual(c.features, ['mag wheels']);
  // vehicles' own description replaces the stand-in words
  r.g.setVehicleDescription(id, { colour: 'maroon', vinylRoof: 'tan', wheels: 'mag', whitewalls: true, tintedGlass: true });
  assert.deepEqual(c.features, ['tan vinyl roof', 'mag wheels', 'whitewalls']); assert.equal(c.colour, 'maroon');
  assert.equal(r.g.installMod('sedan_nobody', 'rebuiltV8'), 'not_yours');
});

import { observe } from '../police/description';
test('witnesses and a car: tinted glass leaves no description of the driver; a vinyl roof is remembered and matched', () => {
  const r = rig(); const app = r.g.appearance();
  const car = { id: 'c', vclass: 'sedan', colour: 'maroon', plate: 'ABC-123', features: ['tan vinyl roof'], tinted: true };
  let noPerson = 0, roof = 0;
  for (let i = 0; i < 200; i++) { const d = observe({ ...app, vehicle: car }, 0.9, new R2(i)); if (!d.sex && !d.clothes.length && !d.hat) noPerson++; if (d.vehicle?.features?.some((f) => f.v === 'tan vinyl roof')) roof++; }
  assert.equal(noPerson, 200, 'behind tinted glass nobody sees the driver');
  assert.ok(roof > 100, `the roof is remembered (${roof}/200)`);
  const d = { clothes: [], vehicle: { id: 'c', features: [{ v: 'tan vinyl roof', c: 1 }], colour: { v: 'maroon', c: 1 } } } as any;
  const withRoof = match(d, { ...app, vehicle: { ...car, tinted: false } }), without = match(d, { ...app, vehicle: { ...car, tinted: false, features: [] } });
  assert.ok(withRoof > without, 'a car without the roof matches worse');
});

import { carjackOdds, Cars } from '../cars/theft';
import { Rng as R2 } from '../core/rng';
test('carjacked drivers: a gun gets compliance, bare hands get a fight from a nervy one; a stalled hot-wire retries in half the time', () => {
  const armed = carjackOdds(true, 0.5), bare = carjackOdds(false, 0.9), meek = carjackOdds(false, 0.2);
  for (const o of [armed, bare, meek]) assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b, 0) - 1) < 1e-9, 'a distribution');
  assert.ok(armed.comply > 0.35 && armed.fight < 0.1);
  assert.ok(bare.fight > 0.4 && meek.fight < bare.fight);
  // through Cars.enter: over many drivers, armed carjacks see far fewer fights
  const count = (isArmed: boolean) => { let f = 0; for (let i = 0; i < 400; i++) { const c = new Cars(new R2(i)); c.add({ id: 'c', vclass: 'sedan', colour: 'tan', driver: 'ped:1' } as never); let got = ''; c.on('driverReacts', (e) => (got = e.reaction)); c.enter('c', 'char.teddy_arce', 'carjack', { armed: isArmed, nerve: 0.6 }); if (got === 'fight') f++; } return f; };
  assert.ok(count(true) * 3 < count(false));
  // the stall retry
  let first = 0, retry = 0;
  for (let i = 0; i < 200 && !retry; i++) { const c = new Cars(new R2(i)); c.add({ id: 'c', vclass: 'sedan', colour: 'tan', locked: false, keysIn: false }); const a = c.enter('c', 'char.teddy_arce', 'hotwire', { tempF: 95 }); if (a.stalled) { first = a.seconds; retry = c.enter('c', 'char.teddy_arce', 'hotwire', { tempF: 95 }).seconds; } }
  assert.ok(retry > 0 && Math.abs(retry - first / 2) < 1e-9, `${first} → ${retry}`);
});

test("a job's car is the lead's to drive: getting in is no crime, nobody reports it, and it needs no wires", () => {
  const r = rig('char.teddy_arce', { armed: false }); r.sim.add('w1', 4, 0, { nerve: 0.9 }); const lead = 'char.teddy_arce';
  const c = r.g.cars.add({ id: 'cab', vclass: 'taxi', colour: 'yellow', locked: false, x: 1, z: 0 }); c.owner = lead; c.keysIn = true; // as engine/Driving.placeRole registers it
  assert.deepEqual(r.g.cars.methods('cab', lead), ['keys']); const res = r.g.enterCar('cab', 'keys')!;
  assert.ok(res.ok && !res.needsHotwire); assert.equal(c.stolenBy, null); assert.ok(!r.g.cars.isHot('cab')); for (let i = 0; i < 600; i++) r.step(0.1); assert.ok(!r.has('crimeWitnessed') && !r.has('reportFiled'));
});
