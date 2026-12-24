/** Where to? The subway and the cab, on the city's real stations and timetable (gameplay's half of UI's Travel screen). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rig } from '../src/gameplay/tests/harness';
import { Simulation } from '../src/sim/index';
import { setTerrainData } from '../src/shared/terrain';

const bin = (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }; setTerrainData(bin('terrain.bin'));
const sim = new Simulation({ seed: 1974, maxVehicles: 10, maxPeds: 10, fetchBinary: async (p: string) => bin(p) } as never); await sim.load(); sim.setClock(14 * 60);
const T = 'char.teddy_arce', PLACES = [{ id: 'mark', name: 'Broadway & W 38th St', x: -430, z: -1200, note: 'The mark on your map' }, { id: 'near', name: 'Across the street', x: 30, z: 0 }];

test('every station offers stops on its own lines, with a time from the timetable, and none is the station itself', () => {
  const r = rig(); r.g.bindSubway(sim as never); const all = sim.subwayStations().filter((s) => s.line !== 'path'); assert.ok(all.length > 10); let n = 0;
  for (const s of all) for (const e of s.entrances) {
    r.pos[0] = e.x; r.pos[2] = e.z; const v = r.g.contextAction(); if (v?.kind !== 'subway') { assert.fail(`${s.name}: no way in at ${e.x.toFixed(0)}, ${e.z.toFixed(0)} (${v?.kind})`); } r.g.doContextAction(); const o = r.g.travelOffer([]); assert.ok(o && o.mode === 'subway', s.name); n++;
    for (const q of o.stops) { assert.ok(q.minutes >= 3 && q.minutes <= 40, `${s.name} to ${q.name}: ${q.minutes} min`); assert.ok(Math.hypot(q.x - s.x, q.z - s.z) > 100, `${s.name} offers itself`); assert.ok(q.lineName && !/^[a-z]/.test(q.lineName)); } r.g.travelCancel();
  }
  assert.ok(n > 30, `${n} entrances`);
});

test('a token is paid, the time passes, he comes up at the way out nearest to where he is going; without the money he stays', () => {
  const r = rig(); r.g.bindSubway(sim as never); const s = sim.subwayStations().find((q) => q.line === 'sixth')!, inv = r.g.inv.ensure(T); r.pos[0] = s.entrances[0].x; r.pos[2] = s.entrances[0].z; inv.money = 100; r.g.doContextAction(); const o = r.g.travelOffer([])!, to = o.stops.at(-1)!;
  const t0 = r.g.clock.clock.minutes, go = r.g.travelGo(to.id, [], { x: to.x + 500, z: to.z }); assert.ok(go.ok); assert.equal(inv.money, 65); assert.ok(Math.abs(r.g.clock.clock.minutes - t0 - to.minutes) <= 1); if (go.ok) { const st = sim.subwayStations().find((q) => `station:${q.id}` === to.id)!; assert.equal(go.x, Math.max(...st.entrances.map((e) => e.x))); }
  assert.equal(r.g.travelOffer([]), null, 'asked once, ridden once'); inv.money = 20; r.g.doContextAction(); const no = r.g.travelGo(r.g.travelOffer([])!.stops[0].id, []); assert.equal(no.ok, false); assert.equal(inv.money, 20);
});

test('from the platform itself: the train is there without another token, indoors or not; not with somebody of the story beside him, and not in any other room', () => {
  const r = rig(); r.g.bindSubway(sim as never); const s = sim.subwayStations().find((q) => q.line === 'eighth')!, inv = r.g.inv.ensure(T); r.pos[0] = s.x + 40; r.pos[2] = s.z; inv.money = 0; r.g.setContext({ indoors: true });
  assert.notEqual(r.g.contextAction()?.kind, 'subway'); r.g.onPlatform = { line: 'eighth' }; assert.equal(r.g.contextAction()?.label, 'Take the train'); r.g.noTravel = true; assert.notEqual(r.g.contextAction()?.kind, 'subway'); r.g.noTravel = false;
  r.g.doContextAction(); const o = r.g.travelOffer([])!; assert.equal(o.from.name, s.name); const go = r.g.travelGo(o.stops[0].id, []); assert.ok(go.ok); assert.equal(inv.money, 0);
});

test('a cab: known addresses, not the one across the street; the meter and a tip are paid; let go if he thinks better of it', () => {
  const r = rig(), left: number[] = [], g = r.g as unknown as { simLike: object; cab: unknown; contextAction(): { kind: string } | null }; g.simLike = { callCab: () => 7, leaveCab: (id: number) => { left.push(id); return true; }, vehicles: [{ x: 20, z: 0, vclass: 'taxi', lights: 64 }] };
  assert.notEqual(g.contextAction()?.kind, 'hailCab', 'not from the middle of the sidewalk'); r.g.atKerb = () => true; assert.equal(g.contextAction()?.kind, 'hailCab'); r.g.doContextAction(); assert.ok(g.cab); g.cab = { id: 7, state: 'ready', kerb: [2, 1] };
  assert.equal(g.contextAction()?.kind, 'cabIn'); r.g.doContextAction(); const o = r.g.travelOffer(PLACES)!; assert.deepEqual(o.stops.map((q) => q.id), ['cab:mark']); const inv = r.g.inv.ensure(T); inv.money = 1000; const go = r.g.travelGo('cab:mark', PLACES); assert.ok(go.ok && go.x === -430); assert.ok(inv.money < 1000 - o.stops[0].cents && left.length === 1); assert.equal(g.cab, null);
  g.cab = { id: 9, state: 'ready', kerb: [2, 1] }; r.g.doContextAction(); r.g.travelCancel(); assert.deepEqual(left, [7, 9]); r.g.noTravel = true; g.cab = { id: 9, state: 'ready', kerb: [2, 1] }; assert.notEqual(g.contextAction()?.kind, 'cabIn', 'not with somebody of the story beside him');
});
