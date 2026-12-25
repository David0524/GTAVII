/** Bystanders' reactions: every name sim sends plays, near and baked; standing feet stay put, nothing snaps, what is over ends; old people start small; a scared runner looks back. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
const setup = async () => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  return { lib, make: (seed: number) => { const c = new Character(body, lib, { seed } as never, { lod: 3 } as never); c.setGround(() => ({ y: 0, surface: 'concrete' }) as never); return c; } };
};
type Inner = { animator: { actions: { name: string; clip: number; w: number }[]; pose: { q: Float32Array }; p: { age: number }; scared: boolean } };

test('every reaction plays on its captured or keyed clip, without a snap, and what is over ends', async () => {
  const { lib, make } = await setup(), { reactsOnce } = await import('../src/characters/anim/Animator'), DT = 1 / 60, bad: string[] = [];
  for (const name of ['flinch', 'startle', 'hands_up_still', 'cower', 'duck', 'hold_face', 'back_off', 'dive_l', 'dive_r', 'point', 'shout_at', 'kneel_by', 'gawk', 'tell']) for (const seed of [3, 24]) {
    const c = make(seed), go = () => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(DT); }; for (let i = 0; i < 90; i++) go();
    void c.play(name, { loop: !reactsOnce(name), blendIn: reactsOnce(name) ? 0.08 : 0.3 }); const A = (c as never as Inner).animator, clip = lib.clips[A.actions.at(-1)!.clip].info.name; assert.match(clip, /^react_/, name);
    const was: Record<string, THREE.Vector3> = {}; let fast = 0, what = '', low = 9;
    for (let i = 0; i < 180; i++) { go(); c.object.updateMatrixWorld(true); for (const n of ['Head', 'pelvis', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'calf_l', 'calf_r', 'ball_l', 'ball_r']) { const p = c.jointWorld(n); low = Math.min(low, p.y); if (was[n]) { const v = p.distanceTo(was[n]) / DT; if (v > fast) { fast = v; what = n; } } was[n] = p; } }
    if (fast > (/dive|flinch|startle/.test(name) ? 8.5 : name === 'cower' ? 7 : 5)) bad.push(`${name}, seed ${seed}: ${what} at ${fast.toFixed(1)} m/s`); if (low < -0.01) bad.push(`${name}, seed ${seed}: ${(low * 100).toFixed(0)} cm in the ground`);
    if (reactsOnce(name) && name !== 'tell' && A.actions.some((a) => a.name === name && a.w > 0.1)) bad.push(`${name}: still going after 3 s`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
test('the old start small, the nervous big; a scared runner looks back over the shoulder', async () => {
  const { lib, make } = await setup(); const kinds = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) { const c = make(seed), A = (c as never as Inner).animator; void c.play('flinch', { loop: false }); const n = lib.clips[A.actions.at(-1)!.clip].info.name; kinds.add(n); if (A.p.age >= 60) assert.equal(n, 'react_flinch_a'); c.dispose(); }
  assert.equal(kinds.size, 2);
  const c = make(24), A = (c as never as Inner).animator; let z = 0, most = 0, calm = 0; const turn = () => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion((c as never as { bones: THREE.Object3D[] }).bones[(JIx).Head].getWorldQuaternion(new THREE.Quaternion())); return Math.abs(Math.atan2(f.x, f.z)) * 57.3; };
  const { JOINT_INDEX: JIx } = await import('../src/characters/rig') as unknown as { JOINT_INDEX: Record<string, number> };
  for (const scared of [false, true]) { A.scared = scared; for (let i = 0; i < 600; i++) { z += 4 / 60; c.object.position.z = z; c.setLocomotion({ velocity: [0, 0, 4], grounded: true, heading: 0, mode: 'run' }); c.update(1 / 60); c.object.updateMatrixWorld(true); if (scared) most = Math.max(most, turn()); else if (i > 120) calm = Math.max(calm, turn()); } }
  assert.ok(most > 60 && most < 110, `looks back ${most.toFixed(0)} degrees`); assert.ok(calm < 35, `${calm.toFixed(0)}`);
});
test('the crowd bakes them: everybody can start, put the hands up and back away', async () => {
  const { lib } = await setup(), { bakeTemplate } = await import('../src/characters/crowd/bake'), { readContainer } = await import('../src/characters/format'); const b = fs.readFileSync('public/characters/body.bin');
  const rest = new Float32Array(((readContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer).meta as { restJoints: number[][] }).restJoints).flat()); let frames = 0; const seen = new Set<string>();
  for (let i = 0; i < 12; i++) { const k = bakeTemplate(lib, rest, { stride: 1, swing: 1, bounce: 1, slump: 0.2, age: 28 + i * 3, heat: 0.6, formal: false, sex: i % 2 ? 'f' : 'm' } as never, 'general', { index: i, extra: 8 }); frames += k.frames / 12; for (const n of ['flinch', 'hands_up', 'walk_back', 'cower']) assert.ok(k.clips.some((x) => x.name === n), n); for (const x of k.clips) seen.add(x.name); }
  for (const n of ['crouch', 'hold_face', 'dive', 'point', 'kneel', 'gawk']) assert.ok(seen.has(n), n); assert.ok(frames < 850, `${frames.toFixed(0)} frames a template, the atlas holds 850`);
});
test('nothing played on the upper body tips a standing person over: the trunk stays within 14 degrees of how they stand', async () => {
  const { lib, make } = await setup(), { JOINT_INDEX: JI } = await import('../src/characters/rig') as unknown as { JOINT_INDEX: Record<string, number> }, bad: string[] = []; void JI; void lib;
  for (const seed of [3, 24]) for (const name of ['listen', 'talk:neutral', 'talk:happy', 'argue', 'phone', 'wave_off', 'hands_up', 'flag_down', 'smoke', 'eat_walk', 'sip_walk', 'hail_cab', 'back_off', 'tell', 'nod', 'shake_head', 'fold_arms', 'drink', 'carry', 'interact', 'eat', 'exchange_details']) {
    const c = make(seed), go = (n: number) => { for (let i = 0; i < n; i++) { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); } c.object.updateMatrixWorld(true); }, lean = () => { const h = c.jointWorld('pelvis').clone(), n = c.jointWorld('neck_01'); return Math.atan2(n.z - h.z, n.y - h.y) * 57.3; };
    go(90); const was = lean(); void c.play(name).catch(() => {}); go(60); const now = lean(); if (Math.abs(now - was) > 14) bad.push(`${name}, seed ${seed}: from ${was.toFixed(0)} to ${now.toFixed(0)}`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
test('whoever leaps aside lands: the feet leave the ground once, are down within 0.6 s, and stay under the body', async () => {
  const { make } = await setup(), DT = 1 / 30, bad: string[] = [];
  for (const act of ['dive_l', 'dive_r']) for (const seed of [3, 41]) {
    const c = make(seed), dir = act === 'dive_l' ? 1 : -1; let x = 0;
    for (let i = 0; i < 75; i++) {
      const t = i * DT - 1; if (i === 30) void c.play(act, { loop: false, blendIn: 0.08 });
      const v = t > 0.12 && t < 0.52 ? 3.75 : t >= 0.52 && t < 0.72 ? 0.5 : 0; x += v * dir * DT; c.object.position.set(x, 0, 0);
      c.setLocomotion({ velocity: [v * dir, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(DT); c.object.updateMatrixWorld(true); if (t < 0) continue;
      const l = c.jointWorld('foot_l').clone(), r = c.jointWorld('foot_r').clone(), p = c.jointWorld('pelvis'), low = Math.min(l.y, r.y), far = Math.max(Math.abs(l.x - p.x), Math.abs(r.x - p.x));
      if (t > 0.6 && low > 0.165) bad.push(`${act}, seed ${seed}: both feet up at ${t.toFixed(2)} s (${(low * 100).toFixed(0)} cm)`); if (far > 0.5) bad.push(`${act}, seed ${seed}: a foot ${(far * 100).toFixed(0)} cm out at ${t.toFixed(2)} s`);
    }
    c.dispose();
  }
  assert.deepEqual(bad, []);
});
