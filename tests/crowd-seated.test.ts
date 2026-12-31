/** Sitting on a chair (anim/seated.ts), for small and tall, thin and heavy: feet on the floor, hips on the seat, hands above the legs, knees at a human angle. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Animator } from '../src/characters/anim/Animator';
import { SEATS, SEAT_H, seatOf, STOOL_WAY } from '../src/characters/anim/seated';
import { generateAppearance } from '../src/characters/body/appearance';
import { formatReady } from '../src/characters/format';
import { stateAction } from '../src/characters/crowd/CrowdRenderer';
import { JOINTS, NUM_JOINTS, JOINT_INDEX as JI } from '../src/characters/rig';

const rot = (q: number[], v: number[]) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
const mul = (p: number[], q: number[]) => [p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0], p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]];

test('every way of sitting, on forty bodies', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  for (let n = 0; n < 40; n++) {
    const a = generateAppearance(900 + n * 7), R = body.evaluate({ ...a.body, stature: a.stature }).joints, k = n % SEATS.length, tag = `${SEATS[k].name}, ${a.stature.toFixed(2)} m`;
    const an = new Animator(lib, [R[3], R[4], R[5]], { stride: 1, swing: 0.6, bounce: 1, slump: a.slump, age: a.age, heat: 0.6, formal: false } as never); an.setRestJoints(R);
    void an.play(`seat_${k}`, { loop: true, blendIn: 0.01 }).catch(() => {}); for (let f = 0; f < 60; f++) { an.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }, 1 / 60); an.update(1 / 60); }
    const W: number[][] = [], X: number[][] = []; for (let j = 0; j < NUM_JOINTS; j++) { const p = JOINTS[j].parent, q = [...an.pose.q.slice(j * 4, j * 4 + 4)]; if (p < 0) { W[j] = q; X[j] = [0, 0, 0]; continue; } const o = j === JI.pelvis ? [...an.pose.pelvis] : [0, 1, 2].map((c) => R[j * 3 + c] - R[p * 3 + c]), r = rot(W[p], o); X[j] = X[p].map((v, c) => v + r[c]); W[j] = mul(W[p], q); }
    const at = (s: string) => X[JI[s]], d = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    assert.ok(Math.abs(at('thigh_l')[1] - SEAT_H - 0.095) < 0.03, `${tag}: hips at ${at('thigh_l')[1].toFixed(2)}`);
    for (const s of ['l', 'r']) {
      const foot = at(`foot_${s}`)[1] - R[JI[`foot_${s}`] * 3 + 1], raised = (SEATS[k] as any)[s].up ?? 0;
      assert.ok(Math.abs(foot - raised * (a.stature / 1.76)) < 0.04, `${tag}: foot ${s} ${(foot * 100).toFixed(1)} cm off the floor`);
      const th = at(`thigh_${s}`), ca = at(`calf_${s}`), fo = at(`foot_${s}`), c = (d(th, ca) ** 2 + d(ca, fo) ** 2 - d(th, fo) ** 2) / (2 * d(th, ca) * d(ca, fo)), bend = 180 - Math.acos(c) * 180 / Math.PI; assert.ok(bend > 25 && bend < 125, `${tag}: knee ${s} bent ${bend.toFixed(0)}`);
      assert.ok(ca[1] > (/counter/.test(SEATS[k].name) ? 0.3 : 0.38) && ca[2] > th[2] + 0.2, `${tag}: knee ${s}`);
      const h = at(`hand_${s}`); assert.ok(h[1] > th[1] + (k === 2 ? -0.08 : 0.02) && h[1] < 1, `${tag}: hand ${s} at ${h[1].toFixed(2)}`);
    }
  }
});
test('someone on a bench or a chair sits, near and far; in a skirt with the knees together', () => {
  for (const state of ['bench', 'act:sitstoop', 'idle']) assert.deepEqual(stateAction('general', { state, pose: 'sit', seat: 0.45, speed: 0, archetype: 'npc.shopper' } as never), { crowd: 'sit', near: 'seat' });
  assert.equal(stateAction('general', { state: 'act:sitstoop', speed: 0, archetype: 'npc.shopper' } as never)!.near, 'sit_stoop');
  for (let s = 0; s < 200; s++) assert.ok([1, 4].includes(seatOf(s * 7919, true)));
});

test('a seller on a stool behind his counter: forearms on it, whatever he is doing', () => {
  for (const state of ['vendor', 'serving', 'idle']) assert.deepEqual(stateAction('vendor', { state, pose: 'sit', y: 10.06, sitting: { top: 10.77, floor: 10.06, table: 11.05 }, speed: 0, archetype: 'npc.news_vendor' } as never), { crowd: 'sit_high', near: `seat_${STOOL_WAY}` });
});

test('on the grass: trousers only, sitting or on the back; of those who watch one in three bends in, whoever stares stands upright', () => {
  const at = (state: string, variant = 1) => stateAction('general', { state, speed: 0, archetype: 'npc.shopper', variant } as never);
  assert.equal(at('act:sitGrass')!.near, 'sit_grass'); assert.equal(at('act:lieGrass')!.near, 'lie_bed'); assert.equal(at('act:stare')!.near, '');
  let n = 0; for (let v = 0; v < 600; v++) if (at('act:watch', v)!.near === 'watch') n++; assert.ok(n > 150 && n < 250, `${n} of 600`); assert.equal(at('monte')!.near, 'watch');
});
