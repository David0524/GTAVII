/** Blows and reloads take the time the rules give them (engine/fightShow.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { blowClip, clubOf, showBlow, showReload, CONTACT, RELOAD_CLIP } from '../src/engine/fightShow';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { formatReady } from '../src/characters/format';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

test('the fist is out when the blow lands, for his own quick blow, an opponent\'s, and a heavy one', async () => {
  await formatReady(); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib); const body = new BodyModel(rd('public/characters/body.bin'));
  const dt = 1 / 120, step = (c: Character) => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(dt); c.object.updateMatrixWorld(true); };
  for (const [kind, windup, hand] of [['light', 0.13, 'hand_l'], ['light', 0.38, 'hand_l'], ['heavy', 0.4, 'hand_r']] as const) {
    const c = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() }); for (let i = 0; i < 60; i++) step(c);
    showBlow(c as never, kind, windup); const z: number[] = []; for (let t = 0; t < 1.2; t += dt) { step(c); z.push(c.jointWorld(hand).z); }
    const far = Math.max(...z), t = z.findIndex((q) => q > far - 0.04) * dt; assert.ok(Math.abs(t - windup) < 0.09, `${kind} ${windup}: out at ${t.toFixed(2)} s`); assert.ok(far > 0.45);
  }
  assert.equal(blowClip('heavy', 0.4).clip, 'punch_heavy'); assert.ok(CONTACT.punch_light < CONTACT.punch_heavy);
});

test('the hands load for as long as the gun does, over and over for one round at a time, and stop with it', () => {
  const log: string[] = [], c = { play: async (a: string, o?: { loop?: boolean; speed?: number }) => { log.push(`${a} ${o?.loop ? 'loop' : ''}${(RELOAD_CLIP / (o?.speed ?? 1)).toFixed(1)}`); }, stopAct: (a: string) => { log.push(`stop ${a}`); } };
  let on = showReload(c, { reloading: null }, false); assert.deepEqual(log, []); on = showReload(c, { reloading: { dur: 2.6, perRound: false } }, on); on = showReload(c, { reloading: { dur: 2.6, perRound: false } }, on);
  assert.deepEqual(log, ['reload 2.6']); on = showReload(c, null, on); assert.equal(on, false); showReload(c, { reloading: { dur: 0.5, perRound: true } }, on); assert.deepEqual(log.slice(1), ['stop reload', 'reload loop1.7']);
});

test('a club lies in the right fist, its long end past the thumb; the briefcase is gone; a pistol is no club', async () => {
  const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib); const c = new Character(new BodyModel(rd('public/characters/body.bin')), lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() });
  const run = () => { for (let i = 0; i < 40; i++) { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); } c.object.updateMatrixWorld(true); }; run();
  for (const id of ['weapon.tire_iron', 'weapon.pipe', 'weapon.bat', 'weapon.nightstick', 'weapon.knife', 'weapon.bottle']) {
    c.holdClub(clubOf(id)); run(); const o = (c as unknown as { castProps: Map<string, { obj: THREE.Object3D }> }).castProps.get('hand_r')!.obj, q = new THREE.Box3().setFromObject(o, true), h = c.jointWorld('hand_r'), L = q.getSize(new THREE.Vector3()).length();
    assert.ok(L > 0.15 && L < 0.95, `${id} ${L.toFixed(2)} m`); assert.ok(q.distanceToPoint(h) < 0.1, `${id} is ${q.distanceToPoint(h).toFixed(2)} m from the hand`); assert.ok(q.max.z - h.z > h.z - q.min.z, `${id} points forward, past the thumb`);
  }
  c.holdClub(null); assert.equal((c as unknown as { castProps: Map<string, unknown> }).castProps.size, 0); for (const id of ['weapon.fists', 'weapon.snub', null]) assert.equal(clubOf(id), null);
});
