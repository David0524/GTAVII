/** How far a standing foot creeps over the ground, in cm a step, for the walkers of the films: npx tsx tools/characters/foot-slide.ts [--who seed:speed,...] */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib); const rows: Record<string, unknown>[] = [];
for (const w of opt('who', 'char.teddy_arce:1.3,29:1.45,char.nick_varelas:1.05,3:1.2,char.delphine_moore:1.2,5:1.0').split(',')) {
  const [id, sp] = w.split(':'), v = +sp, hero = id.startsWith('char.'), ch = new Character(body, lib, (hero ? { seed: 7, hero: id } : { seed: +id }) as never, (hero ? { lod: 3, build: HEROES[id]() } : { lod: 3 }) as never); ch.setGround(() => ({ y: 0 }));
  const an = ch.animator as unknown as { walkName: string; planted: Record<'l' | 'r', boolean> }, go = () => { ch.object.position.z += v / 60; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }; for (let i = 0; i < 150; i++) go();
  const steps: number[] = []; for (const s of ['l', 'r'] as const) { let at: InstanceType<typeof THREE.Vector3> | null = null, far = 0; for (let i = 0; i < 600; i++) { go(); ch.object.updateMatrixWorld(true); const p = ch.jointWorld(`foot_${s}`).clone(); if (!an.planted[s]) { if (at && far >= 0) steps.push(far); at = null; far = 0; continue; } if (!at) at = p; far = Math.max(far, Math.hypot(p.x - at.x, p.z - at.z)); } }
  rows.push({ who: id, walk: an.walkName, speed: v, steps: steps.length, 'slide, cm a step': +((steps.reduce((a, b) => a + b, 0) / steps.length) * 100).toFixed(1), worst: +(Math.max(...steps) * 100).toFixed(1) }); ch.dispose();
}
console.table(rows);
