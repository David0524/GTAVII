/** The captured walks: loops that close, first steps that hold the ground, knees that never snap, and different people walking differently. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('captured walks: planted feet hold, no joint snaps, from a stand to a walk and on', async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format'), { JOINT_INDEX: JI } = await import('../src/characters/rig');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const walks = lib.clips.filter((c) => c.info.natural && c.info.loop && c.info.name.startsWith('walk_')).map((c) => c.info.name); assert.ok(walks.length >= 12, `${walks.length} walks`);
  const DT = 1 / 60, c = new Character(body, lib, { seed: 5 } as never, { lod: 3 } as never); c.setGround(() => ({ y: 0, surface: 'concrete' }));
  const names = ['thigh_l', 'calf_l', 'thigh_r', 'calf_r', 'spine_02', 'upperarm_l', 'upperarm_r'], bones = (c as never as { bones: { quaternion: InstanceType<typeof THREE.Quaternion> }[] }).bones; let z = 0;
  for (const w of walks) {
    c.animator.setWalk(w); const pace = Math.min(1.2, c.animator.easyPace); let v = 0, slip = 0, n = 0; const last: Record<string, { x: number; z: number } | null> = {}, was: Record<string, InstanceType<typeof THREE.Quaternion>> = {};
    for (let f = 0; f < 330; f++) {
      if (f > 100) v = Math.min(pace, v + 1.4 * DT); if (f === 0) v = 0; z += v * DT; c.object.position.set(0, 0, z); c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }, DT); c.update(DT); if (f < 98) continue;
      for (const s of ['l', 'r'] as const) { const p = c.jointWorld(`foot_${s}`), on = c.animator.planted[s]; if (on && last[s]) { slip += Math.hypot(p.x - last[s]!.x, p.z - last[s]!.z); n++; } last[s] = on ? { x: p.x, z: p.z } : null; }
      for (const b of names) { const q = bones[JI[b]].quaternion.clone(); if (was[b]) { const d = (q.angleTo(was[b]) * 57.3) / DT; assert.ok(d < 1080, /* today's worst: about 1000 in one frame; people: about 450 */  `${w}: ${b} turns ${d.toFixed(0)} degrees a second at ${((f - 100) * DT).toFixed(2)} s`); } was[b] = q; }
    }
    assert.ok(slip / n / DT < 0.09, `${w}: planted feet slide ${((slip / n / DT) * 100).toFixed(1)} cm/s`);
  }
  c.dispose();
});

test('different people walk differently, and nobody draws the cane without one', async () => {
  const { pickWalk } = await import('../src/characters/anim/walks'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { formatReady } = await import('../src/characters/format'); await formatReady();
  const b = fs.readFileSync('public/characters/moves.bin'), lib = new AnimLibrary(); lib.addContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  const n: Record<string, number> = {}; for (let i = 0; i < 400; i++) { const w = lib.clips[pickWalk(lib, { stride: 1, swing: 0.7, bounce: 1, slump: (i % 5) / 10, age: 25 + ((i * 7) % 55), heat: 0.5, sex: i % 2 ? 'm' : 'f', formal: i % 3 === 0, girth: (i % 9) / 90, weight: 0.3 + (i % 9) / 20, rest: { seed: i * 7919, shift: true } })].info.name; n[w] = (n[w] ?? 0) + 1; }
  assert.ok(Object.keys(n).length >= 11, JSON.stringify(n)); assert.ok(!n.walk_woman_a || !n.walk_man_a || n.walk_woman_a + n.walk_man_a + n.walk_man_b > 150, 'most walk like the real walkers'); assert.ok(Math.max(...Object.values(n)) < 160, JSON.stringify(n)); assert.equal(n.walk_cane_r, undefined);
  const { easyPace } = await import('../src/characters/anim/walks'); for (const pace of [0.9, 1.2, 1.5, 1.7]) { const seen = new Set<number>(); for (let i = 0; i < 200; i++) { const w = pickWalk(lib, { stride: 1, swing: 0.7, bounce: 1, slump: 0.2, age: 25 + (i % 50), heat: 0.5, formal: i % 2 === 0, pace, rest: { seed: i * 104729, shift: true } }); assert.ok(easyPace(lib, w) >= pace, `${lib.clips[w].info.name} at ${pace}`); seen.add(w); } assert.ok(seen.size >= (pace > 1.4 ? 2 : 5), `${seen.size} walks at ${pace}`); }
});

test('the leads and the cast walk as their sheets say', async () => {
  const { LEAD_WALK, HEAVY, walkFromWords } = await import('../src/characters/anim/walks'), { HEROES } = await import('../src/characters/heroes'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary');
  for (const id of Object.keys(LEAD_WALK)) assert.ok(HEROES[id], `no lead ${id}`);
  const b = fs.readFileSync('public/characters/moves.bin'), lib = new AnimLibrary(); lib.addContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  for (const [words, walk] of [['A heavy, rolling walk', HEAVY ? 'walk_heavy' : 'walk_neutral'], ['A slow shuffle in canvas shoes', 'walk_shuffle'], ['A swaggering roll', 'walk_proud'], ['A long, graceful stride', 'walk_proud'], ['A brisk, tidy step', 'walk_man_b'], ['A steady, unhurried walk', 'walk_neutral']]) assert.equal(walkFromWords(words), walk, words);
  for (const w of [...Object.values(LEAD_WALK), 'walk_cane_r', 'walk_limp_l', 'walk_heavy', 'walk_reserved', 'walk_handsback', 'walk_man_a', 'walk_woman_a']) assert.ok(lib.byName.has(w), w);
});

test('people talk and listen on captured takes once the ambient pack is there, and without it on the keyed ones', async () => {
  const { Animator } = await import('../src/characters/anim/Animator'), { AnimLibrary, Pose, clearAcc, normalizePose } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { formatReady } = await import('../src/characters/format'); await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const who = (sex: 'm' | 'f') => new Animator(lib, [0, 0.92, 0], { stride: 1, swing: 0.7, bounce: 1, slump: 0.2, age: 40, heat: 0.5, formal: false, sex, rest: { seed: 77, shift: true } }), playing = (a: InstanceType<typeof Animator>) => lib.clips[(a as never as { actions: { clip: number }[] }).actions.at(-1)!.clip].info.name;
  let asked = 0; lib.wantAmbient = () => { asked++; }; const a = who('m'); assert.equal(asked, 0); void a.play('talk:warm'); assert.equal(asked, 1, 'the first to speak has the pack fetched, not the start of the game'); void a.play('talk:warm'); assert.equal(asked, 1); assert.equal(playing(a), 'talk:warm'); void a.play('listen'); a.update(1 / 60);
  lib.addContainer(rd('public/characters/anims_ambient.bin')); assert.ok(lib.byName.has('rb_newspaper_hand_idle'));
  for (const [sex, name, want] of [['m', 'talk:warm', /^talk_m_warm_/], ['f', 'talk:angry', /^talk_f_angry_/], ['f', 'talk:sad', /^talk_f_warm_/], ['m', 'talk:afraid', /^talk_m_nervous_/], ['f', 'listen', /^listen_f_/], ['m', 'argue', /^talk_m_angry_/]] as const) { const p = who(sex); void p.play(name); assert.match(playing(p), want); p.update(1 / 60); }
  // every loop runs on into itself: the step over the seam is no bigger than the largest inside the take
  const at = (i: number, t: number) => { const p = new Pose(); clearAcc(p); lib.accumulate(i, t, 1, p); normalizePose(p); return p.q; }, gap = (x: Float32Array, y: Float32Array) => { let m = 0; for (let j = 0; j < x.length; j += 4) m = Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(x[j] * y[j] + x[j + 1] * y[j + 1] + x[j + 2] * y[j + 2] + x[j + 3] * y[j + 3])))); return m * 57.3; };
  for (const c of lib.clips) if (/^(talk|listen)_/.test(c.info.name)) { const i = lib.get(c.info.name), d = 1 / c.info.fps; let most = 0; for (let f = 1; f < c.info.frames; f++) most = Math.max(most, gap(at(i, (f - 1) * d), at(i, f * d))); const seam = gap(at(i, c.info.duration - d), at(i, 0)); assert.ok(seam <= most * 1.15 + 0.5, `${c.info.name}: ${seam.toFixed(1)} degrees over the seam, ${most.toFixed(1)} inside`); }
});

test('coming to a halt, gently or at once: a few steps, no dragged feet, no snapping knee', async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format'), { JOINT_INDEX: JI } = await import('../src/characters/rig');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib); const DT = 1 / 60;
  for (const seed of [1, 20]) for (const dec of [1.3, 18]) for (const at of [100, 112, 124, 136]) {
    const c = new Character(body, lib, { seed } as never, { lod: 3 } as never), bones = (c as never as { bones: { quaternion: InstanceType<typeof THREE.Quaternion> }[] }).bones; c.setGround(() => ({ y: 0, surface: 'concrete' })); c.animator.setWalk('walk_neutral');
    let v = 1.3, z = 0, slide = 0, steps = 0; const last: Record<string, InstanceType<typeof THREE.Vector3>> = {}, was: Record<string, InstanceType<typeof THREE.Quaternion>> = {}, what = `seed ${seed}, ${dec} m/s2 at ${at}`; c.on('footstep', () => { if (v < 1.3) steps++; });
    for (let f = 0; f < at + 150; f++) {
      if (f >= at) v = Math.max(0, v - dec * DT); z += v * DT; c.object.position.set(0, 0, z); c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }, DT); c.update(DT); if (f < at - 1) continue;
      for (const s of ['l', 'r'] as const) { const p = c.jointWorld(`foot_${s}`).clone(); if (last[s] && p.y < 0.128 && c.jointWorld(`ball_${s}`).y < 0.06) slide += Math.hypot(p.x - last[s].x, p.z - last[s].z); last[s] = p; }
      for (const b of ['calf_l', 'calf_r']) { const q = bones[JI[b]].quaternion.clone(); if (was[b]) { const d = (q.angleTo(was[b]) * 57.3) / DT; assert.ok(d < 1080, /* as in the walks above; one start time in fourteen peaks at 960 to 1000 on a dead stop */ `${what}: ${b} at ${d.toFixed(0)} degrees a second`); } was[b] = q; }
    }
    assert.ok(slide < 0.14, `${what}: feet dragged ${(slide * 100).toFixed(0)} cm`); assert.ok(steps >= 1 && steps <= 5, `${what}: ${steps} steps`); c.dispose();
  }
});

test('off again right after a halt, at any moment: no foot jumps back to an old spot', async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib); const DT = 1 / 60;
  const c = new Character(body, lib, { seed: 5 } as never, { lod: 3 } as never); c.setGround(() => ({ y: 0, surface: 'concrete' })); let z = 0;
  for (const w of ['walk_neutral', 'walk_heavy', 'walk_man_b']) for (let wait = 2; wait < 100; wait += 7) {
    c.animator.setWalk(w); const last: Record<string, InstanceType<typeof THREE.Vector3>> = {};
    for (let f = 0; f < 60 + wait + 40; f++) {
      const v = f < 60 ? Math.min(1, f * 0.03) : f < 60 + wait ? 0 : Math.min(1.2, (f - 60 - wait) * 0.1); z += v * DT; c.object.position.set(0, 0, z); c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }, DT); c.update(DT); if (f < 58) { last.l = undefined as never; last.r = undefined as never; continue; }
      for (const s of ['l', 'r'] as const) { const p = c.jointWorld(`foot_${s}`).clone(); if (last[s]) assert.ok(p.distanceTo(last[s]) < 0.14, `${w}, off after ${wait} frames: ${s} foot moved ${(p.distanceTo(last[s]) * 100).toFixed(0)} cm in one frame`); last[s] = p; }
    }
  }
  c.dispose();
});
