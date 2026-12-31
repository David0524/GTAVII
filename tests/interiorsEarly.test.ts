// The interiors can be ready before the simulation has its lanes (2 of about 7 starts with the title skipped): setInteriorTier threw, and that whole session had no rooms.
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Simulation } from '../src/sim/index'; import { RemoteSimulation, serveSimulation, type Port } from '../src/sim/remote';

const fetchBinary = async (n: string) => { const b = fs.readFileSync('public/data/' + n); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const opts = { seed: 1974, maxVehicles: 4, maxPeds: 10, fetchBinary }, at = { x: -300, z: -900 };
const bar = [0, 1, 2, 3, 4].map((i) => ({ id: `s${i}`, role: i ? 'patron' : 'bartender', x: at.x + i, y: 0.1, z: at.z, yaw: 0, prio: 1 as const, pose: 'stand' as const })), doors = [{ x: at.x, z: at.z + 5 }];
type Rooms = Pick<Simulation, 'setInteriorTier' | 'interiorShown' | 'interiorHidden' | 'setPlayerLook'>;
const tell = (s: Rooms) => { s.setInteriorTier('high'); s.interiorShown('bar', bar as never, doors); s.interiorShown('gone', bar.map((b) => ({ ...b, x: b.x + 30 })) as never, doors); s.interiorHidden('gone'); s.setPlayerLook('strange' as never, true); };
const seen = (O: readonly { interior: string; slot: string; archetype: string; variant: number }[]) => O.map((o) => `${o.interior}/${o.slot}/${o.archetype}/${o.variant}`).sort();
const run = (s: Simulation) => { s.setClock(20 * 60); for (let i = 0; i < 60; i++) s.update(1 / 30, at); return seen(s.occupants); };

test('rooms told of before the lanes are loaded hold as many people as rooms told of after', async () => {
  const early = new Simulation(opts), late = new Simulation(opts);
  assert.deepEqual([early.vendorViews, early.regularViews, early.scenarioViews, early.occupants].map((v) => v.length), [0, 0, 0, 0], 'drawn before it is ready: nobody, not an error');
  tell(early); await early.load(); await late.load(); tell(late);
  const E = early as any, L = late as any; assert.equal(E.occ.tier, 'high'); assert.equal(E.occ.others, E.core.react.others, 'people in the rooms know of guns in the street'); assert.ok(E.occ.onReact && E.occ.onSay && E.occ.onFled);
  assert.equal(E.memory.look, L.memory.look); assert.equal(E.memory.quiet, L.memory.quiet);
  const a = run(early), b = run(late); assert.ok(a.length > 0, 'nobody in the bar'); assert.ok(a.every((o) => o.startsWith('bar/')), 'only the room still there'); assert.deepEqual(a, b);
});

test('the same in the worker, whose orders arrive while it is loading', async () => {
  const mk = () => { // two ports, each posting to the other a moment later
    const A = { onmessage: null, postMessage: (m: unknown) => queueMicrotask(() => B.onmessage?.({ data: structuredClone(m) })) } as Port, B = { onmessage: null, postMessage: (m: unknown) => queueMicrotask(() => A.onmessage?.({ data: structuredClone(m) })) } as Port; return [A, B] as const;
  };
  const go = async (first: boolean) => {
    const [client, host] = mk(), errors: string[] = []; let inner!: Simulation; serveSimulation(host, async (o) => { await null; return (inner = new Simulation({ ...o, fetchBinary })); });
    const { fetchBinary: _, ...plain } = opts, r = new RemoteSimulation(client, plain); r.on('simError', (e) => errors.push(e.error));
    if (first) tell(r as never); await r.load(); if (!first) tell(r as never); await new Promise((ok) => setTimeout(ok, 20)); assert.deepEqual(errors, []); return run(inner);
  };
  const a = await go(true), b = await go(false); assert.ok(a.length > 0, 'nobody in the bar'); assert.deepEqual(a, b);
});
