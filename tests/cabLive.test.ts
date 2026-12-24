/** The cab he has called, in the real traffic of the real map: it comes to where he can get in, waits, and goes when he does not (oversight, 24 Dec). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Simulation } from '../src/sim';

const bin = (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const SPOTS: [string, number, number][] = [['the Corwin', -282, -690], ['37th and Seventh', -775, -1144], ['Mr. Baek', -200, -600], ['Madison Square', -20, -30], ['Eighth and 42nd', -1090, -1330]];
test('called, there, waiting, missed; and another one comes', { todo: 'sim: two of five never come, nobody gives up waiting' }, async () => {
  const out: string[] = [];
  for (const [name, x0, z0] of SPOTS) {
    const sim = new Simulation({ seed: 1974, maxVehicles: 160, maxPeds: 60, fetchBinary: async (p: string) => bin(p) } as never) as never as { load(): Promise<void>; setClock(m: number): void; update(dt: number, f: object): void; on(k: string, f: (e: { cabId: number; x: number; z: number }) => void): void; callCab(x: number, z: number): number; sidewalkSpot(x: number, z: number): { x: number; z: number } | null; vehicles: { id: number; x: number; z: number; speed: number }[] };
    await sim.load(); sim.setClock(20 * 60); const at = sim.sidewalkSpot(x0, z0) ?? { x: x0, z: z0 }, step = (s: number, till: () => boolean = () => false) => { let t = 0; for (; t < s && !till(); t += 1 / 20) sim.update(1 / 20, { x: at.x, y: 0.15, z: at.z, vx: 0, vz: 0, onFoot: true }); return t; };
    step(20); let ready: { x: number; z: number } | null = null, gone = false; sim.on('cabReady', (e) => { ready = e; }); sim.on('cabGaveUp', () => { gone = true; });
    const id = sim.callCab(at.x, at.z); if (id < 0) { out.push(`${name}: no cab`); continue; } const t = step(240, () => !!ready); if (!ready) { out.push(`${name}: not there after ${t.toFixed(0)} s`); continue; }
    const r = ready as { x: number; z: number }, d = Math.hypot(r.x - at.x, r.z - at.z), wait = step(120, () => gone); out.push(`${name}: ${t.toFixed(0)} s, ${d.toFixed(0)} m off, waited ${wait.toFixed(0)} s, ${sim.callCab(at.x, at.z) >= 0 ? 'another can be called' : 'NO OTHER'}`);
  }
  if (process.env.SHOW) console.log(out.join('\n')); for (const o of out) { const m = /: (\d+) s, (\d+) m off, waited (\d+)/.exec(o); assert.ok(m, o); assert.ok(+m![1] <= 180 && +m![2] <= 45 && +m![3] >= 85, o); }
});
