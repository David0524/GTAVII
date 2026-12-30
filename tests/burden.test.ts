/** What a delivery's man has with him (engine/Burden.ts): M4's racks and sample bags. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { loadAt, rackWay, PushedRack, REACH } from '../src/engine/Burden';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { formatReady } from '../src/characters/format';
import { rig } from '../src/gameplay/tests/harness';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;

test('M4: both push a rack on the way to the dock, then he has a bag in each hand, then nothing', () => {
  const o = JSON.parse(fs.readFileSync('content/missions/surcharge.json', 'utf8')).objectives, by = (id: string) => loadAt(o, o.findIndex((q: { id: string }) => q.id === id));
  assert.deepEqual(by('o1'), { lead: null, other: null }); assert.deepEqual(by('o2'), { lead: 'rack', other: 'char.dwayne_little' });
  assert.deepEqual(by('o3'), { lead: 'rack', other: null }); assert.deepEqual(by('o4'), { lead: 'bags', other: null }); assert.deepEqual(by('o5b'), { lead: null, other: null });
});

test('the rack goes ahead of him, swings round, and turns aside from a wall', () => {
  const open = () => null, wall = (_x: number, _y: number, z: number, _a: number, _b: number, dz: number, len: number) => (dz > 0.01 && (3 - z) / dz < len ? (3 - z) / dz : null); // a wall across z = 3
  assert.equal(rackWay(open, 0, 0, 0, 0.4), 0.4); const k = rackWay(wall, 0, 0, 2, 0)!; assert.ok(Math.abs(k) >= 1.1, `${k}`); assert.equal(rackWay(() => 0.1, 0, 0, 0, 0), null);
  const m = new THREE.Object3D(), r = new PushedRack(m, open, () => 0), at = { x: 0, y: 0, z: 0, yaw: 0 }; r.update(0.1, at); assert.ok(m.visible && Math.abs(m.position.z - REACH) < 1e-6);
  at.yaw = Math.PI / 2; r.update(0.1, at); assert.ok(m.position.x > 0.1 && m.position.z > 0.8, 'not all at once'); for (let i = 0; i < 40; i++) r.update(0.05, at); assert.ok(Math.abs(m.position.x - REACH) < 0.02);
  const d = new THREE.Vector3(1, 0, 0).applyQuaternion(m.quaternion); assert.ok(Math.abs(d.x) > 0.99, 'pushed by its end'); r.update(0.1, null); assert.equal(m.visible, false);
});

test('the bags hang from his fists, clear of the ground, and the arms go out to the rack while the legs walk', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
  const ch = new Character(new BodyModel(rd('public/characters/body.bin')), lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() });
  const run = (s: number, v: number) => { for (let t = 0; t < s; t += 1 / 30) { ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 30); } ch.object.updateMatrixWorld(true); };
  const bags = ['hand_l', 'hand_r'].map((h) => ch.attachProp('sample_bag', h)!); let low = 9, high = 0;
  for (let i = 0; i < 12; i++) { run(0.1, 1.4); for (const b of bags) { const q = new THREE.Box3().setFromObject(b, true); low = Math.min(low, q.min.y); high = Math.max(high, q.max.y); } }
  assert.ok(low > 0.1, `lowest ${low.toFixed(2)}`); assert.ok(high < 1.15, `highest ${high.toFixed(2)}`);
  ch.attachProp(null); ch.act('push_rack'); run(1, 1.2); for (const h of ['hand_l', 'hand_r']) { const p = ch.jointWorld(h); console.log(h, p.toArray().map((q) => +q.toFixed(2))); assert.ok(p.z > 0.25 && p.y > 0.8 && p.y < 1.5, `${h} ${p.toArray().map((q) => q.toFixed(2))}`); }
});

test('a rack: no sprint; a man coming at him, and he lets go of it', () => {
  const r = rig(); assert.ok(r.g.storyLoad('crate')); assert.equal((r.g as unknown as { pc: { carrying: string } }).pc.carrying, 'crate');
  const g = r.g as unknown as { fightOn(p: unknown): boolean; pc: { carrying: string } }; g.fightOn = () => true; assert.equal(r.g.storyLoad('crate'), false); assert.equal(g.pc.carrying, 'none');
  g.fightOn = () => false; assert.ok(r.g.storyLoad('bag')); r.g.storyLoad(null); assert.equal(g.pc.carrying, 'none');
});
