/** A resting hand is alive: the fingers move, each by itself, softly, and close toward the palm, never bent back. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from 'three/webgpu';
test('no finger is cast in plaster, standing or walking', async () => {
  (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin']) lib.addContainer(rd(f)); registerAuthored(lib); const bad: string[] = [];
  for (const seed of [2, 7]) for (const v of [0, 1.3]) {
    const c = new Character(body, lib, { seed } as never, { lod: 2 } as never); c.setGround(() => ({ y: 0 }) as never); const bend: Record<string, number[]> = {}; let fast = 0;
    for (let i = 0; i < 60 * 22; i++) { c.object.position.z += v / 60; c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); if (i < 120) continue; c.object.updateMatrixWorld(true);
      for (const f of ['index', 'middle', 'ring', 'pinky']) { const J = (n: string) => c.jointWorld(n).clone(), h = J('hand_r'), k = J(`${f}_01_r`), a = k.clone().sub(h).normalize(), t = J(`${f}_03_r`).sub(k).normalize(), b = a.angleTo(t) * 57.3; const L = (bend[f] ??= []); if (L.length) fast = Math.max(fast, Math.abs(b - L.at(-1)!) * 60); L.push(b); } }
    const tag = `seed ${seed}, ${v ? 'walking' : 'standing'}`, span = Object.values(bend).map((x) => Math.max(...x) - Math.min(...x)); console.log(tag, 'spans', span.map((x) => x.toFixed(0)).join(' '), 'bend', Object.values(bend).map((x) => `${Math.min(...x).toFixed(0)}..${Math.max(...x).toFixed(0)}`).join(' '), 'fastest', fast.toFixed(0));
    if (Math.min(...span) < 6) bad.push(`${tag}: a finger all but still (${Math.min(...span).toFixed(1)} degrees)`); if (Math.max(...span) > 50) bad.push(`${tag}: restless`); if (fast > 160) bad.push(`${tag}: twitches at ${fast.toFixed(0)} degrees a second`);
    const [i0, p0] = [bend.index, bend.pinky], d = i0.map((x, k) => x - p0[k]); if (Math.max(...d) - Math.min(...d) < 4) bad.push(`${tag}: all as one`); c.dispose();
  }
  assert.deepEqual(bad, []);
});
