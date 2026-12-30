/** How people carry themselves while they talk and listen: trunk and head against upright (deg), knees; on several people: npx tsx tools/characters/talk-lean.ts [seed,seed,...] */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib);
const rows: Record<string, unknown>[] = [];
for (const seed of (process.argv[2]?.match(/^\d/) ? process.argv[2] : '24,29,41,60,3,17,88,7').split(',').map(Number)) {
  const line: string[] = []; let who = '';
  for (const act of ['', 'talk:neutral', 'talk:warm', 'talk:happy', 'talk:angry', 'listen']) {
    const ch = new Character(body, lib, { seed } as never, { lod: 3 } as never); ch.setGround(() => ({ y: 0 })); const go = () => { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 30); }; for (let i = 0; i < 30; i++) go(); if (act) void ch.play(act, { loop: true }); for (let i = 0; i < 45; i++) go();
    let t = 0, h = 0, most = 0, n = 0; const K = { l: 0, r: 0 }; let bear = 0; for (let i = 0; i < 360; i++) { go(); if (i % 6) continue; ch.object.updateMatrixWorld(true); const P = (j: string) => ch.jointWorld(j), a = P('pelvis'), b = P('neck_01'), c = P('Head'), d = (y: { z: number; y: number }, x: { z: number; y: number }) => (Math.atan2(y.z - x.z, y.y - x.y) * 180) / Math.PI, tr = d(b, a); t += tr; most = Math.max(most, tr); h += d(c, b); n++; const both: number[] = [];
      for (const s of ['l', 'r'] as const) { const u = P(`thigh_${s}`), v = P(`calf_${s}`), w = P(`foot_${s}`); const kn = 180 - (v.clone().sub(u).angleTo(v.clone().sub(w)) * 180) / Math.PI; K[s] += kn; both.push(kn); } bear += Math.min(...both); }
    const A = ch as never as { appearance: { age: number; sex: number } }; who = `${A.appearance.sex >= 0.5 ? 'm' : 'f'} ${A.appearance.age}`; line.push(`${act || 'stand'} ${(t / n).toFixed(0)}/${most.toFixed(0)} neck ${(h / n).toFixed(0)} knees ${(K.l / n).toFixed(0)} ${(K.r / n).toFixed(0)}`); rows.push({ seed, act: act || 'stand', trunk: t / n, neck: h / n, bear: bear / n, age: A.appearance.age }); ch.dispose();
  }
  if (!process.argv.includes('--json')) console.log(`seed ${seed} (${who}): ${line.join(' | ')}`);
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
