/** A whole visit to a lunch counter in one call: in order, no jumps, back in the aisle; and called off in the middle of it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
test('in, a bite, a sip, out and paid; and called off at any moment he still gets up properly', async (T) => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { HEROES } = await import('../src/characters/heroes'), { formatReady } = await import('../src/characters/format'), { LunchVisit } = await import('../src/characters/LunchVisit');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib);
  if (!lib.byName.has('seat_6')) { T.skip('no ways of sitting here'); return; }
  const V = THREE.Vector3, HZ = 60, face = 0.6, seat = new V(4, 0.26, 1), ahead = new V(Math.sin(face), 0, Math.cos(face)), bad: string[] = [];
  for (const [who, stop] of [['char.teddy_arce', 0], [274, 0], [29, 1.5], [29, 4.5], [29, 9]] as [string | number, number][]) {
    const hero = typeof who === 'string', c = new Character(body, lib, (hero ? { seed: 7, hero: who } : { seed: who }) as never, { lod: 2, ...(hero ? { build: HEROES[who as string]() } : {}) } as never), tag = `${who}${stop ? `, called off at ${stop} s` : ''}`; c.setGround(() => ({ y: 0 }) as never); c.object.position.set(4 - ahead.x * 0.8 + ahead.z * 2, 0, 1 - ahead.z * 0.8 - ahead.x * 2);
    const heard: string[] = [], v = new LunchVisit(c, { seat, face, floor: 0, plate: seat.clone().addScaledVector(ahead, 0.44).setY(1.0), order: ['bite', 'sip'], chew: 2, stay: 0.5, told: (m) => heard.push(m) });
    const N = ['pelvis', 'Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'], was: Record<string, THREE.Vector3> = {}; let t = 0, fast = 0, what = '', stood = 0; for (let i = 0; i < 60 * HZ && !v.done; i++) {
      if (stop && Math.abs(t - stop) < 0.5 / HZ) v.leave(); v.update(1 / HZ); c.update(1 / HZ); c.object.updateMatrixWorld(true); t += 1 / HZ; if (v.phase === 'turn') stood += 1 / HZ;
      for (const n of N) { const p = c.jointWorld(n).clone(); if (was[n] && t > 0.5) { const s = p.distanceTo(was[n]) * HZ - (/foot/.test(n) && (v.phase === 'walk' || v.phase === 'turn') ? 1.5 : 0) /* (a foot swings four times as fast as he walks) */; if (s > fast) { fast = s; what = `${n} at ${t.toFixed(2)} s, ${v.phase}`; } } was[n] = p; }
    }
    assert.ok(v.done, `${tag}: never leaves (${v.phase})`); if (fast > 5) bad.push(`${tag}: ${what} at ${fast.toFixed(1)} m/s`); if (stood > 1) bad.push(`${tag}: stands about ${stood.toFixed(1)} s before he sits`);
    if (!stop) assert.deepEqual(heard, ['walk', 'turn', 'sit', 'seated', 'bite', 'mouth', 'sip', 'cup_down', 'done', 'up', 'pay', 'left'], tag); else assert.ok(!heard.includes('pay') && heard.at(-1) === 'left', tag);
    if (stop > 1.5 || !stop) { if (Math.hypot(c.object.position.x - v.spot.x, c.object.position.z - v.spot.z) > 0.02) bad.push(`${tag}: ends elsewhere`); } assert.equal(c.sits, null, tag); c.dispose();
  }
  assert.deepEqual(bad, []);
});
