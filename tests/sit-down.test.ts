/** Sitting down and getting up: hips on the seat, feet planted, no jump anywhere, in every way of sitting (the ways come with crowd's anim/seated.ts: without them there is nothing to sit in, and he says so). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
test('down on the seat and up again', async (T) => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { HEROES } = await import('../src/characters/heroes'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib); const HZ = 60, bad: string[] = [], V = THREE.Vector3;
  const make = (who: string | number) => { const hero = typeof who === 'string', c = new Character(body, lib, (hero ? { seed: 7, hero: who } : { seed: who }) as never, { lod: 2, ...(hero ? { build: HEROES[who as string]() } : {}) } as never); c.setGround(() => ({ y: 0 }) as never); return c; };
  if (!lib.byName.has('seat_0')) { const c = make(29); assert.equal(c.sitDown(new V(0, 0, 0)), false); assert.equal(c.sits, null); c.dispose(); T.skip('no ways of sitting here yet'); return; }
  for (const [who, way, seat] of [[29, 0, 0.46], ['char.nick_varelas', 0, 0.46], [60, 4, 0.46], [24, 3, 0.42], [5, 2, 0.46], ['char.delphine_moore', 1, 0.46], [29, 6, 0.72]] as [string | number, number, number][]) {
    const c = make(who), J = (n: string) => c.jointWorld(n).clone(), N = ['pelvis', 'Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'], was: Record<string, THREE.Vector3> = {}; let fast = 0, what = '', heard = ''; c.object.position.set(0, 0, 0.36);
    const go = (n: number, look = true) => { for (let i = 0; i < n; i++) { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); for (const x of N) { const p = J(x); if (look && was[x]) { const v = p.distanceTo(was[x]) * HZ; if (v > fast) { fast = v; what = `${x} ${c.sits}`; } } was[x] = p; } } };
    go(90, false); const tall = J('Head').y; assert.ok(c.sitDown(new V(0, seat - 0.46, 0), `seat_${way}`, () => { heard += 'down '; })); assert.equal(c.sits, 'down'); go(60); const f = J('foot_l'); go(4 * HZ - 60); assert.equal(c.sits, 'sat');
    const h = J('thigh_l').y - seat; if (h < 0.05 || h > 0.16) bad.push(`${who}, way ${way}: the hip ${(h * 100).toFixed(0)} cm over the seat`); if (f.y > 0.16) bad.push(`${who}: a foot up while going down`);
    c.standUp(() => { heard += 'up'; }); assert.equal(c.sits, 'up'); go(5 * HZ); assert.equal(c.sits, null); assert.equal(heard, 'down up'); if (Math.abs(J('Head').y - tall) > 0.04) bad.push(`${who}: not upright again`); if (Math.abs(J('pelvis').z - 0.36) > 0.12) bad.push(`${who}: stands elsewhere`);
    if (fast > 5) bad.push(`${who}, way ${way}: ${what} at ${fast.toFixed(1)} m/s`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
