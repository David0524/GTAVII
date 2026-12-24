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
    c.animator.setWalk(w); let v = 0, slip = 0, n = 0; const last: Record<string, { x: number; z: number } | null> = {}, was: Record<string, InstanceType<typeof THREE.Quaternion>> = {};
    for (let f = 0; f < 330; f++) {
      if (f > 100) v = Math.min(1.2, v + 1.4 * DT); if (f === 0) v = 0; z += v * DT; c.object.position.set(0, 0, z); c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }, DT); c.update(DT); if (f < 98) continue;
      for (const s of ['l', 'r'] as const) { const p = c.jointWorld(`foot_${s}`), on = c.animator.planted[s]; if (on && last[s]) { slip += Math.hypot(p.x - last[s]!.x, p.z - last[s]!.z); n++; } last[s] = on ? { x: p.x, z: p.z } : null; }
      for (const b of names) { const q = bones[JI[b]].quaternion.clone(); if (was[b]) { const d = (q.angleTo(was[b]) * 57.3) / DT; assert.ok(d < 1080, /* today's worst: 1027, a short-stepping walk taking over from the brisk first step; people: about 450 */  `${w}: ${b} turns ${d.toFixed(0)} degrees a second at ${((f - 100) * DT).toFixed(2)} s`); } was[b] = q; }
    }
    assert.ok(slip / n / DT < 0.09, `${w}: planted feet slide ${((slip / n / DT) * 100).toFixed(1)} cm/s`);
  }
  c.dispose();
});

test('different people walk differently, and nobody draws the cane without one', async () => {
  const { pickWalk } = await import('../src/characters/anim/walks'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { formatReady } = await import('../src/characters/format'); await formatReady();
  const b = fs.readFileSync('public/characters/moves.bin'), lib = new AnimLibrary(); lib.addContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  const n: Record<string, number> = {}; for (let i = 0; i < 400; i++) { const w = lib.clips[pickWalk(lib, { stride: 1, swing: 0.7, bounce: 1, slump: (i % 5) / 10, age: 25 + ((i * 7) % 55), heat: 0.5, formal: i % 3 === 0, girth: (i % 9) / 90, rest: { seed: i * 7919, shift: true } })].info.name; n[w] = (n[w] ?? 0) + 1; }
  assert.ok(Object.keys(n).length >= 12, JSON.stringify(n)); assert.ok(Math.max(...Object.values(n)) < 160, JSON.stringify(n)); assert.equal(n.walk_cane_r, undefined);
});

test('the leads and the cast walk as their sheets say', async () => {
  const { LEAD_WALK, walkFromWords } = await import('../src/characters/anim/walks'), { HEROES } = await import('../src/characters/heroes'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary');
  for (const id of Object.keys(LEAD_WALK)) assert.ok(HEROES[id], `no lead ${id}`);
  const b = fs.readFileSync('public/characters/moves.bin'), lib = new AnimLibrary(); lib.addContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  for (const [words, walk] of [['A heavy, rolling walk', 'walk_heavy'], ['A slow shuffle in canvas shoes', 'walk_shuffle'], ['A swaggering roll', 'walk_strut'], ['A long, graceful stride', 'walk_proud'], ['A brisk, tidy step', 'walk_brisk'], ['A steady, unhurried walk', 'walk_neutral']]) assert.equal(walkFromWords(words), walk, words);
  for (const w of [...Object.values(LEAD_WALK), 'walk_cane_r', 'walk_limp_l', 'walk_belly', 'walk_jaunty', 'walk_reserved', 'walk_handsback', 'walk_stiff']) assert.ok(lib.byName.has(w), w);
});
