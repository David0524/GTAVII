/**
 * SignalWriter works a junction out again only when its lights are due to change; the bytes must be those of the original
 * full pass at every instant, on the real lane graph, through brownouts, jumps in time and instants at the very edge of a change.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readLaneGraph } from '../src/sim/laneFormat';
import { Network, PED_SPEED, DarkSet } from '../src/sim/network';
import { buildSignalHeads, SignalWriter, type SignalHead } from '../src/sim/signals';
import { Rng } from '../src/gameplay/core/rng';

const buf = fs.readFileSync('public/data/lanes.bin');
const net = new Network(readLaneGraph(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
const heads = buildSignalHeads(net);
const signalled = [...new Set(heads.map((h) => h.junction))];

/** the original writeSignalStates, verbatim (Sig: 0 green, 1 yellow, 2 red; SignalState as numbers) */
function reference(heads: SignalHead[], t: number, out: Uint8Array) {
  const g = net.g;
  for (const h of heads) {
    if (!net.isSignal(h.junction)) { out[h.index] = 0; continue; }
    const ph = g.junctions[h.junction].arms[h.arm].phase;
    const s = net.phaseState(h.junction, ph, t);
    if (h.kind === 'vehicle') { out[h.index] = s === 0 ? 3 : s === 1 ? 2 : 1; continue; }
    if (s !== 2) { out[h.index] = 4; continue; }
    const cw = net.crosswalkOfJunctionArm.get(h.junction * 16 + h.arm)!;
    const cross = net.walkLen[cw] / PED_SPEED;
    out[h.index] = net.timeToGreen(h.junction, ph, t) >= cross + 2 ? 6 : 5;
  }
}
const want = new Uint8Array(heads.length), seen = new Set<number>();
let got = new Uint8Array(heads.length);
function check(w: SignalWriter, t: number, note = '') {
  reference(heads, t, want); w.write(t, got);
  if (Buffer.compare(want, got) !== 0) { const i = want.findIndex((v, k) => v !== got[k]); assert.fail(`${note} t=${t}: head ${i} (${heads[i].kind}, junction ${heads[i].junction}) is ${got[i]}, was ${want[i]}`); }
  for (const v of want) seen.add(v);
}

test('every fixed step of 15 simulated minutes, accumulated as the sim does', () => {
  net.dark.clear(); const w = new SignalWriter(net, heads); let t = 0;
  for (let i = 0; i < 27000; i++) { t += 1 / 30; check(w, t); if (i % 3 === 0) check(w, t, 'same time again'); }
});

test('six simulated days at uneven steps, with brownouts, clock jumps and fresh or scribbled buffers', () => {
  const rng = new Rng(4), w = new SignalWriter(net, heads); let t = 0;
  for (let i = 0; i < 20000; i++) {
    t += rng.chance(0.02) ? rng.range(0, 3600) : rng.chance(0.2) ? 0 : rng.range(0, 1);
    if (rng.chance(0.002)) t = Math.max(0, t - rng.range(0, 3600));
    if (rng.chance(0.01)) for (let k = 0; k < 5; k++) { const j = signalled[Math.floor(rng.range(0, signalled.length))]; if (rng.chance(0.5)) net.dark.add(j); else net.dark.delete(j); }
    // one out, another in: the same number dark
    if (rng.chance(0.005) && net.dark.size) { const j = [...net.dark][0]; net.dark.delete(j); net.dark.add(signalled[Math.floor(rng.range(0, signalled.length))]); }
    if (rng.chance(0.001)) net.dark.clear();
    if (rng.chance(0.001)) for (const j of signalled) net.dark.add(j);
    if (rng.chance(0.05)) got = new Uint8Array(heads.length); else if (rng.chance(0.05)) got.fill(9);
    check(w, t);
  }
  assert.ok(t > 6 * 86400, `${t} s covered`); net.dark.clear();
});

test('at and around every change of every junction', () => {
  net.dark.clear(); const w = new SignalWriter(net, heads), rng = new Rng(6);
  const edges = new Set<number>();
  for (const h of heads) {
    const J = net.g.junctions[h.junction], n = J.arms[h.arm].phase; let st = 0; for (let k = 0; k < n; k++) st += J.phases[k].green + J.phases[k].yellow + J.phases[k].allRed;
    const p = J.phases[n], cross = h.kind === 'ped' ? net.walkLen[net.crosswalkOfJunctionArm.get(h.junction * 16 + h.arm)!] / PED_SPEED + 2 : 0;
    for (const e of [0, st, st + p.green, st + p.green + p.yellow, st - cross]) edges.add((((J.offset + e) % J.cycle) + J.cycle) % J.cycle + J.cycle * Math.floor(rng.range(0, 4)) );
  }
  const times: number[] = []; for (const e of edges) for (const d of [-0.02, -1e-5, -1e-6, -1e-9, -1e-13, 0, 1e-13, 1e-9, 1e-6, 1e-5, 0.02]) times.push(e + d);
  times.sort((a, b) => a - b); const step = Math.max(1, Math.floor(times.length / 30000));
  for (let i = 0; i < times.length; i += step) check(w, times[i], 'edge');
  for (const base of [90 * 1111, 90 * 11111]) for (let i = 0; i < times.length; i += step * 7) check(w, base + times[i], 'late edge');
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5, 6], 'every state occurred');
});

test('between changes the junctions are left alone', () => {
  const w = new SignalWriter(net, heads); let calls = 0; const real = net.phaseState;
  net.phaseState = function (...a) { calls++; return real.apply(this, a); };
  try { let t = 100; w.write(t, got); assert.ok(calls >= heads.length); calls = 0; for (let i = 0; i < 300; i++) w.write((t += 1 / 30), got); assert.ok(calls < heads.length * 30, `${calls} of ${heads.length * 300}`); } finally { delete (net as any).phaseState; }
});

test('DarkSet is a Set that counts changes only', () => {
  const s = new DarkSet(), v = () => s.version; s.add(1); const a = v(); s.add(1); s.delete(2); assert.equal(v(), a); s.delete(1); assert.equal(v(), a + 1); s.clear(); assert.equal(v(), a + 1); s.add(3).add(4); s.clear(); assert.equal(s.size, 0); assert.equal(v(), a + 4);
});
