/** Someone running is brought down: he falls, stays down, gets up, and what he held lies on the ground (oversight and sim, M4). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('a tackled runner goes down within 0.7 s, never stands in between, breathes, and is up again; his newspaper stays on the ground', async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored');
  const { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format'); await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const c = new Character(new BodyModel(rd('public/characters/body.bin')), lib, { seed: 14 }, { lod: 1 } as never), world = new THREE.Scene(); world.add(c.object); c.setGround((() => ({ y: 0 })) as never);
  assert.ok(c.outfit.props.includes('newspaper'));
  const h = 1 / 60, V = 5, head: [number, number][] = [], back: number[] = [], feet: number[] = []; let z = 0;
  for (let f = 0; f < 60 * 8.5; f++) {
    const t = f * h - 1.5; z += (t < 0 ? V : V * Math.max(0, 1 - t / 0.6)) * h; c.object.position.z = z;
    if (f === 90) { c.dropCarried([0, 0, V]); void c.play('fall_run', { blendIn: 0.08 }); }
    if (f === 90 + 240) void c.play('get_up_prone', { blendIn: 0.2 });
    c.setLocomotion({ velocity: [0, 0, t < 0 ? V : 0], heading: 0, grounded: true, mode: t < 0 ? 'run' : 'walk' }); c.update(h); c.object.updateMatrixWorld(true);
    head.push([t, c.jointWorld('Head').y]); if (t > 1.5 && t < 3.9) back.push(c.jointWorld('spine_03').y); if (t > 0) feet.push(Math.min(c.jointWorld('ball_l').y, c.jointWorld('ball_r').y));
  }
  const at = (a: number, b: number) => head.filter(([t]) => t >= a && t <= b).map((x) => x[1]);
  assert.ok(Math.min(...at(-0.5, 0)) > 1.3, 'running upright before'); assert.ok(Math.max(...at(0.7, 3.95)) < 0.5, `head at ${Math.max(...at(0.7, 3.95)).toFixed(2)} m while down`);
  assert.ok(Math.min(...at(6.6, 7)) > 1.35, `up again: ${Math.min(...at(6.6, 7)).toFixed(2)}`); assert.ok(Math.min(...feet) > -0.03, `feet under the ground: ${Math.min(...feet).toFixed(3)}`);
  const breath = Math.max(...back) - Math.min(...back); assert.ok(breath > 0.003 && breath < 0.05, `chest moves ${breath.toFixed(4)} m`);
  const drop = world.children.find((o) => o.name === 'dropped:newspaper') as InstanceType<typeof THREE.SkinnedMesh> | undefined; assert.ok(drop, 'nothing dropped');
  const y = drop!.skeleton.bones[0].position.y; assert.ok(y > 0 && y < 0.05, `newspaper at ${y.toFixed(3)} m`); assert.ok(Math.abs(drop!.skeleton.bones[0].position.z - z) < 3);
  c.dispose(); assert.equal(world.children.length, 0, 'left behind');
});

test('falling, lying, getting up: nothing goes through the ground, on small and heavy bodies too (crowd and sim, M4)', async () => {
  const { groundDepth } = await import('../tools/characters/lib/groundDepth');
  for (const seed of [101, 33, 5]) { // a heavy man, a short man, a short woman
    const r = await groundDepth(seed, fs as never), stand = Math.min(...r.clips.filter((c) => c.name === 'fall_down' || c.name === 'fall_run').map((c) => c.along[0])); // (the soles, standing)
    for (const c of r.clips) assert.ok(c.min > stand - 0.055, `${r.who}: ${c.name} reaches ${((stand - c.min) * 100).toFixed(1)} cm under his soles (${c.joint}, at ${(c.at * 100).toFixed(0)} %)`);
  }
});

test("the shove: Nick's hands meet a runner's shoulder blades 0.2 s in, he stumbles on and never goes down", async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored');
  const { Character } = await import('../src/characters/Character'), { HEROES } = await import('../src/characters/heroes'), { formatReady } = await import('../src/characters/format'); await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const c = new Character(new BodyModel(rd('public/characters/body.bin')), lib, { seed: 1, hero: 'char.nick_varelas' }, { lod: 3, build: HEROES.nick() } as never); c.setGround((() => ({ y: 0 })) as never);
  let z = 0, touch = -1, head = 9, soles = 9; const hands: number[][] = []; c.on('contact', (e: { what?: string }) => { if (e.what === 'shove') touch = 1; });
  for (let f = 0; f < 60 * 3; f++) {
    const t = f / 60 - 1, v = t < 0 ? 5 : t < 0.2 ? 5 : 2.1 * Math.max(0, 1 - (t - 0.2) / 1.1); z += v / 60; c.object.position.z = z; if (f === 60) void c.play('shove_run', { blendIn: 0.08 });
    c.setLocomotion({ velocity: [0, 0, v], heading: 0, grounded: true, mode: v > 2 ? 'run' : 'walk' }); c.update(1 / 60); c.object.updateMatrixWorld(true);
    if (touch === 1) { touch = t; for (const h of ['hand_l', 'hand_r']) { const p = c.jointWorld(h); hands.push([Math.abs(p.x), p.y, p.z - z]); } }
    if (t > 0) { head = Math.min(head, c.jointWorld('Head').y); soles = Math.min(soles, c.jointWorld('ball_l').y, c.jointWorld('ball_r').y); }
  }
  assert.ok(Math.abs(touch - 0.2) < 0.03, `touch at ${touch.toFixed(2)} s`); for (const [x, y, d] of hands) assert.ok(x > 0.08 && x < 0.22 && y > 1.25 && y < 1.45 && d > 0.4, `hands at ${x.toFixed(2)}, ${y.toFixed(2)}, ${d.toFixed(2)} m`);
  assert.ok(head > 1.3, `head down to ${head.toFixed(2)} m`); assert.ok(soles > -0.03, `foot under the ground: ${soles.toFixed(3)}`); c.dispose();
});
