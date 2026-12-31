/** Hands in trouser pockets and at the medal: on every body the wrist is at the cloth of the hip and the fingers inside it, nobody in a coat or a skirt does it, and nothing jumps on the way. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
const setup = async () => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { HEROES } = await import('../src/characters/heroes'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib);
  return (who: string | number) => { const hero = typeof who === 'string', c = new Character(body, lib, (hero ? { seed: 7, hero: who } : { seed: who }) as never, { lod: 1, ...(hero ? { build: HEROES[who as string]() } : {}) } as never); c.setGround(() => ({ y: 0 }) as never); return c; };
};
const HZ = 60;
test('waiting on the corner: hands in the pockets, the medal between two fingers, no jump on the way', async () => {
  const make = await setup();
  for (const who of ['char.teddy_arce', 29, 9]) {
    const c = make(who), go = () => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); }; for (let i = 0; i < 60; i++) go(); void c.play('wait_corner', { loop: false });
    const was: Record<string, THREE.Vector3> = {}; let fast = 0, when = 0;
    for (let i = 0; i < 17.5 * HZ; i++) {
      go(); const t = i / HZ, p = c.jointWorld('pelvis').clone(), hip = c.jointWorld('thigh_l').clone();
      for (const n of ['hand_l', 'hand_r']) { const h = c.jointWorld(n).clone(); if (was[n]) { const v = h.distanceTo(was[n]) * HZ; if (v > fast) { fast = v; when = t; } } was[n] = h; if ((t > 2 && t < 9.4) || t > 15.6 && t < 16.4) { assert.ok(Math.abs(h.x - p.x) < 0.24 && Math.abs(h.y - hip.y) < 0.09, `${who}, ${n} at ${t.toFixed(1)} s: ${((h.x - p.x) * 100).toFixed(0)} cm out, ${((h.y - hip.y) * 100).toFixed(0)} over the hip`); assert.ok(c.jointWorld(`middle_01_${n.slice(-1)}`).y < h.y - 0.05, `${who}, ${n}: the fingers point down`); } }
      if (t > 11.6 && t < 13.5) { const f = c.jointWorld('middle_01_r').clone(), b = c.jointWorld('neck_01').clone(); assert.ok(Math.abs(f.x - b.x) < 0.11 && b.y - f.y > 0.08 && b.y - f.y < 0.28, `${who}: the hand is at the breastbone (${((f.x - b.x) * 100).toFixed(0)}, ${((b.y - f.y) * 100).toFixed(0)} cm)`); }
    }
    assert.ok(fast < 2.2, `${who}: a hand at ${fast.toFixed(1)} m/s at ${when.toFixed(1)} s`); c.dispose();
  }
});
test('counting on the fingers: the thumb meets all four tips, one after the other, and the left hand stays out of it', async () => {
  const make = await setup();
  for (const who of ['char.delphine_moore', 5]) {
    const c = make(who), go = () => { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); }; for (let i = 0; i < 90; i++) go(); const A = c.animator, seen: string[] = [], best: Record<string, number> = {}; assert.ok(A.habit('habit_count'));
    const tip = (f: string) => { const a = c.jointWorld(`${f}_02_r`).clone(), b = c.jointWorld(`${f}_03_r`).clone(); return b.clone().add(b.clone().sub(a).multiplyScalar(0.85)); };
    for (let i = 0; i < 3 * HZ; i++) { go(); const t = tip('thumb'); for (const f of ['index', 'middle', 'ring', 'pinky']) { const d = t.distanceTo(tip(f)); best[f] = Math.min(best[f] ?? 9, d); if (d < 0.02 && !seen.includes(f)) seen.push(f); } }
    assert.deepEqual(seen, ['index', 'middle', 'ring', 'pinky'], `${who}: ${JSON.stringify(best)}`); assert.ok(c.jointWorld('hand_l').distanceTo(c.jointWorld('hand_r').clone()) > 0.25); c.dispose();
  }
});
test('eating and drinking on the way: the hand stays before the chest, what it holds comes to the mouth, the other arm goes on walking', async () => {
  const make = await setup(), bad: string[] = [];
  for (const [act, prop] of [['eat_walk', 'frank'], ['eat_walk', 'pretzel'], ['sip_walk', 'cup'], ['eat', 'frank']] as const) for (const who of [29, 9, 24]) for (const v of [0, 1.2]) {
    const c = make(who); let z = 0; const go = () => { z += v / HZ; c.object.position.z = z; c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); }; for (let i = 0; i < 90; i++) go(); c.holdProp(prop); void c.play(act, { blendIn: 0.15 }).catch(() => undefined);
    let near = 9, was = c.jointWorld('hand_r').clone().add(new THREE.Vector3(0, 0, -z)), fast = 0; const say = (x: string) => { const t = `${act} ${prop} ${who} at ${v}: ${x}`; if (!bad.includes(t)) bad.push(t); };
    for (let i = 0; i < (act === 'eat' ? 3.4 : 9) * HZ; i++) {
      go(); const h = c.jointWorld('hand_r').clone(), b = c.jointWorld('spine_03').clone(), rel = h.clone().setZ(h.z - z); fast = Math.max(fast, rel.distanceTo(was) * HZ); was = rel; if (i < 0.7 * HZ) continue;
      if (h.z - b.z < 0.12) say('the hand is not before the chest'); if (h.x - b.x > 0.16) say('the hand is over on the other side');
      const m = c.jointWorld('eye_l').clone().add(c.jointWorld('eye_r')).multiplyScalar(0.5); m.y -= 0.075; near = Math.min(near, m.distanceTo(c.jointWorld('middle_01_r').clone()));
    }
    if (near > 0.15) say(`never at the mouth (${(near * 100).toFixed(0)} cm)`); if (fast > 3) say(`the hand at ${fast.toFixed(1)} m/s`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
test('hands behind the back meet there, standing and walking', async () => {
  const make = await setup();
  for (const who of ['char.nick_varelas', 5, 24]) for (const v of [0, 1.05]) {
    const c = make(who); if (v) c.animator.setWalk('walk_handsback'); let z = 0; const go = () => { z += v / HZ; c.object.position.z = z; c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); }; if (!v) void c.play('rest_behind', { loop: true });
    for (let i = 0; i < 4 * HZ; i++) { go(); if (i < 2 * HZ) continue; const l = c.jointWorld('hand_l').clone(), r = c.jointWorld('hand_r').clone(), p = c.jointWorld('pelvis').clone(); assert.ok(l.distanceTo(r) < 0.2, `${who} at ${v}: ${(l.distanceTo(r) * 100).toFixed(0)} cm apart`); assert.ok(l.z < p.z - 0.05 && r.z < p.z - 0.05, `${who} at ${v}: not behind`); }
    c.dispose();
  }
});
