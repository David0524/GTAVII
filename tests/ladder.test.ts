/** Climbing: hands and feet on the rungs, one rung a step, no jumps, up and down and back; off at the top, over a parapet, the drop from a fire escape. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { LadderClimb, PACE, type LadderSpec } from '../src/characters/anim/Ladder';

const LADDERS: Record<string, LadderSpec> = {
  roof: { foot: [2, 1, 3], top: 6.4, over: 1, out: [0, -1] }, parapet: { foot: [0, 0, 0], top: 4, land: 3.1, out: [1, 0] },
  // the elevator shaft of M19: off sideways onto a ledge; the marks interiors gives (first rung 25 cm up, rungs 30 cm past the top)
  shaft: { foot: [0, 0, 0], first: 0.25, top: 3.6, over: 0.25, out: [1, 0], exit: [0.35, -0.95] },
  fire: { foot: [0, 2.4, 0], ground: 0, first: 0.15, top: 4.2, over: 1, out: [0.6, 0.8] },
};
const people = async () => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  return (seed: number) => { const c = new Character(body, lib, { seed } as never, { lod: 3 } as never); c.setGround(() => null as never); return c; };
};

// an animator begins at a random moment of ten seconds: the same one every time here, and every quarter second of them in the test after the next
Math.random = () => 0.5;

test('up and down each ladder: limbs on the rungs, no part jumps, and it ends where it should', async () => {
  const make = await people(); const DT = 1 / 60, bad: string[] = [];
  for (const [name, L] of Object.entries(LADDERS)) for (const way of [1, -1]) for (const seed of [1, 3, 5, 18, 24, 52]) {
    const c = make(seed), climb = new LadderClimb(L, way > 0 ? 'foot' : 'top', c.shoulderHeight), was: Record<string, THREE.Vector3> = {}; let t = 0, off = 0, held = 0, fast = 0, what = '';
    for (; t < 40 && climb.phase !== 'done'; t += DT) {
      climb.update(DT, way, PACE.calm); const P = climb.at(); c.setClimb(P); c.update(DT); c.object.updateMatrixWorld(true);
      if (climb.phase === 'on') for (const s of ['l', 'r'] as const) {
        // a hand's palm and a foot's ball within reach of the place they hold
        const h = c.jointWorld(`middle_01_${s}`), b = c.jointWorld(`ball_${s}`); if (t > 0.5 && P.hands[s].w > 0.99 && P.free === 0) { const d = h.distanceTo(P.hands[s].p); held++; off = Math.max(off, d); if (d > 0.07) bad.push(`${name} ${way} seed ${seed}: ${s} hand ${(d * 100).toFixed(0)} cm off its rung at ${climb.s.toFixed(2)}`); }
        if (t > 0.5 && P.feet[s].w > 0.99) { const d = Math.hypot(b.x - P.feet[s].p.x, b.z - P.feet[s].p.z); if (d > 0.04) bad.push(`${name} ${way} seed ${seed}: ${s} foot ${(d * 100).toFixed(0)} cm off at ${climb.s.toFixed(2)}`); }
      }
      for (const n of ['pelvis', 'Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r']) { const p = c.jointWorld(n); if (was[n] && t > 0.3 && climb.phase !== 'drop') { const v = p.distanceTo(was[n]) / DT; if (v > fast) { fast = v; what = `${n} at ${climb.phase} ${climb.s.toFixed(2)} ${climb.t.toFixed(2)}`; } } was[n] = p; }
    }
    if (fast > 5) bad.push(`${name} ${way} seed ${seed}: ${what} moves ${fast.toFixed(1)} m/s`); assert.ok(held > 50);
    const y = climb.at().root.y, want = way > 0 ? L.land ?? L.top : L.ground ?? L.foot[1]; if (climb.ended !== (way > 0 ? 'top' : 'foot') || Math.abs(y - want) > 0.02) bad.push(`${name} ${way}: ended ${climb.ended} at ${y.toFixed(2)}, wanted ${want}`);
    if (way > 0 && L.exit) { const r = climb.at().root; if (Math.hypot(r.x - L.exit[0], r.z - L.exit[1]) > 0.02) bad.push(`${name}: ended at ${r.x.toFixed(2)}, ${r.z.toFixed(2)}`); } else if (way > 0 && climb.at().root.clone().sub(new THREE.Vector3(...L.foot)).dot(new THREE.Vector3(L.out[0], 0, L.out[1])) > -0.4) bad.push(`${name}: not off the edge`); c.dispose();
  }
  assert.deepEqual([...new Set(bad)].slice(0, 12), []);
});

test('one rung a step, half a meter a second; let go of the stick and the step is finished, turn back and he goes back', () => {
  const c = new LadderClimb({ foot: [0, 0, 0], top: 9, over: 1, out: [0, 1] }, 'foot'); const run = (s: number, way: number, pace = PACE.calm) => { for (let i = 0; i < s * 60; i++) c.update(1 / 60, way, pace); };
  run(3, 1); const y = c.at().root.y; run(3.1, 1); const v = (c.at().root.y - y) / 3.1; assert.ok(v > 0.4 && v < 0.6, `${v.toFixed(2)} m/s`);
  run(1, 0); assert.equal(c.s, Math.round(c.s)); const s = c.s; run(2, 0); assert.equal(c.s, s); run(1.3, -1); assert.ok(c.s < s - 1.5); assert.equal(c.phase, 'on');
  for (let i = 0; i < 6000 && c.phase !== 'done'; i++) c.update(1 / 60, -1, PACE.hurry); assert.equal(c.ended, 'foot');
});

test('getting off, whatever moment of his standing it falls on: no foot jumps', async () => {
  // (his weight goes over to the other leg every 11 to 20 seconds; if that fell on the end of the climb, the right foot went 10 cm in one frame: once in 12 to 40 runs, f69d3cc217)
  const make = await people(); const DT = 1 / 60, bad: string[] = [];
  for (let k = 0; k < 40; k++) for (const [name, L] of Object.entries(LADDERS)) for (const seed of [5, 24]) {
    Math.random = () => k / 40; const c = make(seed), climb = new LadderClimb(L, 'foot', c.shoulderHeight), was: Record<string, THREE.Vector3> = {}; let fast = 0, what = '';
    for (let t = 0; t < 40 && climb.phase !== 'done'; t += DT) {
      climb.update(DT, 1, PACE.calm); c.setClimb(climb.at()); c.update(DT); c.object.updateMatrixWorld(true);
      for (const n of ['foot_l', 'foot_r']) { const p = c.jointWorld(n); if (was[n] && t > 0.3) { const v = p.distanceTo(was[n]) / DT; if (v > fast) { fast = v; what = `${n} at ${climb.phase} ${climb.t.toFixed(2)}`; } } was[n] = p; }
    }
    if (fast > 5) bad.push(`${name} seed ${seed}, start ${(k / 4).toFixed(2)}: ${what} moves ${fast.toFixed(1)} m/s`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
