/**
 * People from the side as drawn meshes, for judging posture without a browser: skinned bodies in their clothes, some moments of a stride.
 *   npx tsx tools/characters/side-sheet.ts out.json --who char.teddy_arce,24,... [--speed 1.3] [--n 4] [--stand] [--front]   then side-sheet.py out.json out.png
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts');
const { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib);
const N = +opt('n', '4'), front = args.includes('--front'), out: { title: string; frames: { p: number[]; t: number[]; k: number[] }[] }[] = [];
for (const w of opt('who', 'char.teddy_arce').split(',')) {
  const hero = w.startsWith('char.'), ch = new Character(body, lib, (hero ? { seed: 7, hero: w } : { seed: +w }) as never, (hero ? { lod: 2, build: HEROES[w]() } : { lod: 2 }) as never); ch.setGround(() => ({ y: 0 })); if (opt('walk', '')) ch.animator.setWalk?.(opt('walk', ''));
  const v = args.includes('--stand') ? 0 : +opt('speed', '1.3'), go = () => { ch.object.position.z += v / 60; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); };
  for (let i = 0; i < 150; i++) go(); const an = ch.animator as unknown as { walkName: string; cadenceNow: number; p: { age: number } }, step = v ? Math.max(1, Math.round(60 / an.cadenceNow / N)) : 100, F = { title: `${w} ${Math.round(an.p.age)} ${v ? an.walkName : 'stands'}`, frames: [] as { p: number[]; t: number[]; k: number[] }[] };
  for (let f = 0; f < N; f++) {
    for (let i = 0; i < step; i++) go(); ch.object.updateMatrixWorld(true); const p: number[] = [], t: number[] = [], k: number[] = [], q = new THREE.Vector3();
    ch.object.traverse((o) => { const m = o as InstanceType<typeof THREE.SkinnedMesh>; if (!m.isSkinnedMesh) return; m.skeleton.update(); const base = p.length / 3, P = m.geometry.attributes.position, I = m.geometry.index!; for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, q); q.applyMatrix4(m.matrixWorld).sub(ch.object.position); p.push(+(front ? q.x : q.z).toFixed(3), +q.y.toFixed(3), +(front ? q.z : -q.x).toFixed(3)); } const C = m.geometry.attributes.color; for (let i = 0; i < I.count; i += 3) { t.push(base + I.getX(i), base + I.getX(i + 1), base + I.getX(i + 2)); const c = I.getX(i); k.push(C ? +C.getX(c).toFixed(2) : 0.6, C ? +C.getY(c).toFixed(2) : 0.6, C ? +C.getZ(c).toFixed(2) : 0.6); } });
    F.frames.push({ p, t, k });
  }
  out.push(F); ch.dispose();
}
fs.writeFileSync(args[0], JSON.stringify(out));
