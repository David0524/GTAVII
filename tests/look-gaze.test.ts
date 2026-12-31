/** Looking: the eyes first, the head after them and only when it must, nothing jumps when it is let go. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { formatReady } from '../src/characters/format';

test('the eyes jump there, the head follows and stays behind on small ones, and lets go without a jump', async () => {
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const c = new Character(body, lib, { seed: 29 } as never, { lod: 3 } as never), DT = 1 / 60; c.setGround(() => ({ y: 0 }) as never); const bone = (n: string) => (c as never as { bones: THREE.Bone[] }).bones[idx[n]], idx: Record<string, number> = {};
  const { JOINT_INDEX: JI } = await import('../src/characters/rig'); for (const n of ['Head', 'eye_l', 'eye_r']) idx[n] = (JI as Record<string, number>)[n];
  const go = () => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }, DT); c.update(DT); c.object.updateMatrixWorld(true); };
  const yaw = (n: string) => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(bone(n).getWorldQuaternion(new THREE.Quaternion())); return (Math.atan2(f.x, f.z) * 180) / Math.PI; }, at = (deg: number) => { const e = c.jointWorld('eye_l').add(c.jointWorld('eye_r')).multiplyScalar(0.5), a = (deg * Math.PI) / 180; return new THREE.Vector3(e.x + Math.sin(a) * 2, e.y, e.z + Math.cos(a) * 2); };
  const run = (n: number) => { const h: number[] = [], e: number[] = []; for (let i = 0; i < n; i++) { go(); h.push(yaw('Head')); e.push(yaw('eye_l')); } return { h, e }; };
  c.lookAt(at(0)); run(90); const h0 = yaw('Head');
  // a big one: 40 degrees
  c.lookAt(at(40)); const a = run(90), eyes = a.e.findIndex((x) => x > 24), headGoes = a.h.findIndex((x) => x - h0 > 4), headThere = a.h.findIndex((x) => x > 30); assert.ok(eyes >= 0 && eyes <= 6, `eyes after ${eyes} frames`); assert.ok(headGoes > eyes, `head at ${headGoes}, eyes at ${eyes}`); assert.ok(headThere > 14 && headThere < 50, `head there after ${headThere} frames`); assert.ok(Math.abs(a.e.at(-1)! - 40) < 5, `eyes end at ${a.e.at(-1)}`); assert.ok(Math.max(...a.h) < 42, 'the head swings past');
  // a small one: only the eyes
  const h1 = yaw('Head'); c.lookAt(at(46)); const b = run(60); assert.ok(b.h.at(-1)! - h1 < 3, `head moved ${b.h.at(-1)! - h1}`); assert.ok(Math.abs(b.e.at(-1)! - 46) < 4);
  // let go
  c.lookAt(null); const d = run(120); let most = 0; for (let i = 1; i < d.h.length; i++) most = Math.max(most, Math.abs(d.h[i] - d.h[i - 1])); assert.ok(most < 3, `head jumps ${most} degrees in a frame`); assert.ok(Math.abs(d.h.at(-1)!) < 25, `still turned ${d.h.at(-1)}`); c.dispose();
});

test('a minute and a half in a talk: no hand, head or hip ever jumps, the feet hold, nothing comes round again', async () => {
  const { execFileSync } = await import('node:child_process');
  // (fixed starts, so it gives the same answer every time. The slides of 5.5 cm reported on 31 Dec were the tool's: it took the ground's height at one moment, now and then mid-step; 30bd42bea9)
  for (const [who, start] of [['char.nick_varelas', '1'], ['char.teddy_arce', '2'], ['41', '4'], ['41', '38']]) { const o = execFileSync('npx', ['tsx', 'tools/characters/presence.ts', '--who', who, '--start', start, '--json'], { encoding: 'utf8' }), R = JSON.parse(o.slice(o.indexOf('{'))) as { fastest: number; feetSlide: number; shifts: number; alikest: number; handsMove: number };
    assert.ok(R.fastest < 420, `${who}: something moves at ${R.fastest} cm a second`); assert.ok(R.feetSlide < 4, `${who}: feet slide ${R.feetSlide} cm`); assert.ok(R.shifts >= 2 && R.shifts <= 12, `${who}: ${R.shifts} shifts of weight`); assert.ok(R.alikest > 0.12, `${who}: two seconds alike to ${R.alikest} cm`); assert.ok(R.handsMove > 0.12 && R.handsMove < 0.75, `${who}: hands move ${R.handsMove}`); }
});
