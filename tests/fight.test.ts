/** Fists: blows land when the rules say, from the guard and back to it, on the feet standing and on the walk's legs walking; a hit goes the way it was struck. */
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
await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const DT = 1 / 60;
function man() {
  const ch = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() }); ch.setGround(() => ({ y: 0 }));
  const at = (n: string) => { ch.object.updateMatrixWorld(true); return (ch as any).bones[(JI as any)[n]].getWorldPosition(new THREE.Vector3()).sub(ch.object.position) as THREE.Vector3; };
  const step = (v = 0) => { ch.object.position.z += v * DT; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(DT); };
  return { ch, at, step, go: (s: number, v = 0) => { for (let i = 0; i < Math.round(s / DT); i++) step(v); } };
}
test('a blow is out when the rules land it, and the guard comes back', () => {
  for (const [kind, windup, limb] of [['light', 0.13, 'hand_l'], ['light', 0.13, 'hand_r'], ['light', 0.38, 'hand_l'], ['light', 0.38, 'hand_r'], ['heavy', 0.4, 'hand_r'], ['kick', 0.24, 'foot_r'], ['shove', 0.25, 'hand_l']] as const) {
    const m = man(); m.ch.setGuard(true); m.go(1); if (kind === 'light' && limb === 'hand_r') (m.ch as any).blowN = 1; const guard = m.at(limb), stood = m.at('foot_l');
    let t = 0, hit = -1, far = 0, farAt = 0, atHit = 0, low = 9, jump = 0; const off = (m.ch as any).on('contact', () => { hit = t; }); void off; void m.ch.blow(kind, windup); let hips = m.at('pelvis');
    for (; t < 1.6; ) { t += DT; m.step(); const p = m.at(limb), h = m.at('pelvis'); if (p.z > far) { far = p.z; farAt = t; } if (Math.abs(t - windup) < DT / 2) atHit = p.z; low = Math.min(low, m.at('foot_l').y, m.at('foot_r').y); jump = Math.max(jump, h.distanceTo(hips) / DT); hips = h; }
    console.log(`${kind} ${windup}: contact ${hit.toFixed(2)}, ${limb} out ${(guard.z * 100).toFixed(0)} -> ${(far * 100).toFixed(0)} cm at ${farAt.toFixed(2)} (${(atHit * 100).toFixed(0)} at contact), lowest ankle ${(low * 100).toFixed(1)}, hips ${jump.toFixed(1)} m/s`);
    assert.ok(Math.abs(hit - windup) < 0.035, `${kind}: contact at ${hit.toFixed(2)}, wanted ${windup}`); if (kind === 'kick') assert.ok(far > guard.z + 0.7, `the kick only got ${(far * 100).toFixed(0)} cm`); if (kind !== 'shove') assert.ok(atHit > far - 0.1, `${kind}: ${atHit} of ${far} at contact`);
    assert.ok(low > 0.04 && jump < 2.6, `${kind}: ankle ${low.toFixed(3)}, hips ${jump.toFixed(1)}`); assert.equal((m.ch as any).animator.playing('full'), 'fight_guard'); assert.ok(m.at('foot_l').distanceTo(stood) < 0.1, `${kind}: the lead foot ended ${m.at('foot_l').distanceTo(stood).toFixed(2)} m off`);
  }
});
test('walking he hits with the arms and the legs walk on; standing again the guard has the whole body', () => {
  const m = man(); m.ch.setGuard(true); m.go(1); m.go(1.2, 1.3); assert.equal((m.ch as any).animator.playing('upper'), 'fight_guard'); void m.ch.blow('light', 0.2); let a = 9, b = -9; for (let i = 0; i < 70; i++) { m.step(1.3); const z = m.at('foot_l').z; a = Math.min(a, z); b = Math.max(b, z); }
  assert.ok(b - a > 0.45, `the feet only moved ${(b - a).toFixed(2)} m`); m.go(1); assert.equal((m.ch as any).animator.playing('full'), 'fight_guard'); m.ch.setGuard(false); m.go(1); assert.equal((m.ch as any).animator.playing('full'), null); assert.ok(m.at('hand_l').y < 1, 'hands down');
});
test('a struck man goes the way of the blow and is steady after', () => {
  for (const [name, region, dir, heavy, see] of [['face', 'head', [0, 0, -1], false, (h: THREE.Vector3) => h.z < -0.06], ['belly', 'torso', [0, 0, -1], false, (h: THREE.Vector3) => h.z > 0.12], ['behind', 'torso', [0, 0, 1], false, (h: THREE.Vector3) => h.z > 0.15], ['swing', 'head', [0, 0, -1], true, () => true]] as const) {
    const m = man(); m.go(1); const h0 = m.at('Head'); m.ch.hit(region, { from: new THREE.Vector3(...dir), heavy, blow: 'light' }); let ok = false, low = 9; for (let i = 0; i < 40; i++) { m.step(); ok ||= see(m.at('Head').sub(h0).setY(0)); low = Math.min(low, m.at('foot_l').y, m.at('foot_r').y); }
    assert.ok(ok, name); assert.ok(low > 0.04, `${name}: ankle ${low.toFixed(3)}`); m.go(2.2); assert.equal((m.ch as any).animator.busy, false, `${name}: still at it`);
  }
});
