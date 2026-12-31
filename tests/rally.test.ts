/** The march of M28: the hands stay on the pole while he walks and stands, and nobody who listens jumps, loops included. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from 'three/webgpu';
test('hands on the pole, listeners without a jump', async () => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin']) lib.addContainer(rd(f)); registerAuthored(lib); const bad: string[] = [], HZ = 60;
  for (const seed of [3, 24, 60]) for (const [act, v] of [['pole_two', 1.2], ['pole_two', 0], ['pole_one', 1.2], ['rally_a', 0], ['rally_b', 0], ['rally_c', 0], ['rally_call', 0], ['rally_clap', 0]] as const) {
    const c = new Character(body, lib, { seed } as never, { lod: 2 } as never); c.setGround(() => ({ y: 0 }) as never); let was: THREE.Vector3[] | null = null, fast = 0, off = 0, what = '';
    const go = () => { c.object.position.z += v / HZ; c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); }; for (let i = 0; i < 90; i++) go(); void c.play(act, { loop: act !== 'rally_call', blendIn: 0.5 });
    for (let i = 0; i < 16 * HZ; i++) { go(); const z = c.object.position.z, now = ['hand_l', 'hand_r', 'Head', 'pelvis'].map((n) => c.jointWorld(n).clone().setZ(c.jointWorld(n).z - z)); if (was) now.forEach((p, k) => { const s = p.distanceTo(was![k]) * HZ; if (s > fast) { fast = s; what = ['left hand', 'right hand', 'head', 'hips'][k]; } }); was = now;
      if (act.startsWith('pole') && i > HZ) for (const s of act === 'pole_two' ? ['l', 'r'] : ['r']) { const p = c.jointWorld(`middle_02_${s}`), d = Math.hypot(p.x - c.object.position.x, p.z - z - 0.32); off = Math.max(off, d); } }
    if (fast > (act === 'rally_call' ? 5 : 4)) bad.push(`${seed} ${act}: ${what} at ${fast.toFixed(1)} m/s`); if (off > 0.05) bad.push(`${seed} ${act}: a finger ${(off * 100).toFixed(1)} cm from the pole`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
