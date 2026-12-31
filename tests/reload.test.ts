/** Reloading a revolver with it drawn: the hands really leave the ready pose, the steps come in order and in time, and the ready pose comes back. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { formatReady } from '../src/characters/format';
import { JOINT_INDEX as JI } from '../src/characters/rig';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
test('revolver: open, eject, rounds, close; loose rounds can stop early; aiming comes back after', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const dt = 1 / 60;
  for (const [name, start, stopAt, want, last] of [
    ['loader', { seconds: 4 }, 0, ['open', 'eject', 'load', 'close'], 3.45], ['as the rules time it', {}, 0, ['open', 'eject', 'load', 'close'], 2.24],
    ['six loose', { rounds: 6 }, 0, ['open', 'eject', 'round', 'round', 'round', 'round', 'round', 'round', 'close'], 6.95], ['stopped after two', { rounds: 6 }, 2.7, ['open', 'eject', 'round', 'round', 'close'], 3.15]] as const) {
    const ch = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() }); ch.setGround(() => ({ y: 0 })); ch.setHeldWeapon('weapon.revolver_service');
    let t = 0; const got: { s: string; t: number }[] = []; ch.on('reload' as never, ((e: { step: string }) => got.push({ s: e.step, t })) as never);
    const go = (s: number) => { for (let i = 0; i < Math.round(s / dt); i++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(dt); t += dt; } }, hand = (s: 'l' | 'r') => { ch.object.updateMatrixWorld(true); return (ch as any).bones[JI[`hand_${s}`]].getWorldPosition(new THREE.Vector3()) as THREE.Vector3; };
    go(1.5); ch.setAim(true, 0); go(0.8); const aimed = hand('l'), aimedR = hand('r'); t = 0; void ch.reload(start); let far = 0, fast = 0, prev = hand('l');
    while (t < (stopAt || last) + 0.02) { go(dt); const p = hand('l'); far = Math.max(far, p.distanceTo(aimed)); fast = Math.max(fast, p.distanceTo(prev) / dt); prev = p; }
    if (stopAt) { ch.stopReload(); while (t < last + 0.2) go(dt); }
    const end = t; go(1.6); // (a standing body sways 2 to 4 cm meanwhile)
    assert.deepEqual(got.map((g) => g.s), want, `${name}: ${JSON.stringify(got)}`); assert.ok(Math.abs(got.at(-1)!.t - last) < 0.25, `${name}: closed at ${got.at(-1)!.t.toFixed(2)}`);
    assert.ok(far > 0.35, `${name}: the left hand never left the gun (${far.toFixed(2)} m)`); assert.ok(fast < 6, `${name}: hand at ${fast.toFixed(1)} m/s`);
    assert.ok((ch as any).wrig.aimW > 0.99 && hand('r').distanceTo(aimedR) < 0.08, `${name}: aim not back, ${hand("r").distanceTo(aimedR).toFixed(3)} m off ${end.toFixed(1)}`);
    console.log(`${name}: ${got.map((g) => `${g.s} ${g.t.toFixed(2)}`).join(', ')}; left hand ${(far * 100).toFixed(0)} cm away, up to ${fast.toFixed(1)} m/s`);
  }
});
test('a shot goes through the body: the chest gives a little after the gun, more for a shotgun, over in a third of a second', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib); const dt = 1 / 60, back: number[] = [];
  for (const gun of ['weapon.revolver_service', 'weapon.shotgun_pump']) {
    // the same man twice, one of them shooting: a standing body sways by itself
    const track = [false, true].map((shoot) => {
      const ch = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() }); ch.setGround(() => ({ y: 0 })); ch.setHeldWeapon(gun);
      const go = () => { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(dt); }, at = (n: string) => { ch.object.updateMatrixWorld(true); return (ch as any).bones[(JI as any)[n]].getWorldPosition(new THREE.Vector3()) as THREE.Vector3; };
      for (let i = 0; i < 110; i++) go(); ch.setAim(true, 0); for (let i = 0; i < 50; i++) go(); if (shoot) assert.ok(ch.fire()); return Array.from({ length: 30 }, () => { go(); return { s: at('spine_03').lerp(at('neck_01'), 0.5), h: at('Head') }; });
    });
    const d = track[0].map((a, i) => a.s.z - track[1][i].s.z), head = Math.max(...track[0].map((a, i) => a.h.distanceTo(track[1][i].h))), far = Math.max(...d), when = (d.indexOf(far) + 1) * dt, end = d.at(-1)!;
    console.log(`${gun}: chest ${(far * 1000).toFixed(0)} mm back at ${when.toFixed(2)} s, ${(end * 1000).toFixed(1)} mm at 0.5 s, head ${(head * 1000).toFixed(0)} mm`); back.push(far); assert.ok(when > 0.03 && when < 0.15, `${gun}: at ${when}`); assert.ok(Math.abs(end) < 0.003, `${gun}: ${end}`);
  }
  assert.ok(back[0] > 0.002 && back[0] < 0.02 && back[1] > 1.5 * back[0], String(back));
});
