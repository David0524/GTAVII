/** The leap aside in numbers, foot heights over the ground frame by frame: npx tsx tools/characters/leap.ts [--act dive_l] [--who 41] [--still] */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu'), args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib);
const act = opt('act', 'dive_l'), dir = act.endsWith('_r') ? -1 : 1, ch = new Character(body, lib, { seed: +opt('who', '41') } as never, { lod: 3 } as never); ch.setGround(() => ({ y: 0 }) as never);
let side = 0; for (let i = 0; i < 150; i++) {
  const t = i / 30 - 1; if (i === 30) void ch.play(act, { loop: false, blendIn: 0.08 }).catch(() => undefined);
  const v = args.includes('--still') ? 0 : t > 0.12 && t < 0.52 ? 3.75 : t >= 0.52 && t < 0.72 ? 0.5 : 0; side += v * dir / 30; ch.object.position.set(side, 0, 0);
  ch.setLocomotion({ velocity: [v * dir, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 30); ch.object.updateMatrixWorld(true);
  const f = (n: string) => ch.jointWorld(n).clone(), l = f('foot_l'), r = f('foot_r'), p = f('pelvis');
  if (t >= -0.05 && t < 2.4 && i % 2 === 0) console.log(t.toFixed(2), 'l', l.y.toFixed(2), 'r', r.y.toFixed(2), 'pelvis', p.y.toFixed(2), 'feet from the hips', (l.x - p.x).toFixed(2), (r.x - p.x).toFixed(2), ch.animator.planted.l ? 'L' : '-', ch.animator.planted.r ? 'R' : '-', ch.animator.standing ? 'standing' : '');
}
ch.dispose();
