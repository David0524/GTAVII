// the game sends the mission markers' keep-clear points once, sometimes before the lanes are loaded: they must not be lost, and must not throw
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Simulation } from '../src/sim/index';

const fetchBinary = async (n: string) => { const b = fs.readFileSync('public/data/' + n); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const points = (s: Simulation) => s.debugAgents().core.keepClear;

test('keep-clear points sent before the lanes are loaded hold once they are', async () => {
  const sim = new Simulation({ seed: 1974, maxVehicles: 1, maxPeds: 1, fetchBinary });
  sim.setKeepClear([{ x: 1, z: 2 }]); sim.setKeepClear([{ x: -40, z: -36 }]);
  await sim.load(); assert.deepEqual(points(sim), [{ x: -40, z: -36 }], 'the last list sent early');
  sim.setKeepClear([]); assert.deepEqual(points(sim), [], 'later lists replace it');
});
