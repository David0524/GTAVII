/** Stopping and starting, frame by frame: how the whole body tilts against the feet (deg), the trunk, and which feet are down: npx tsx tools/characters/stop-lean.ts [--seed n | --hero id] [--start s] [--slow m/s2] */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib);
const hero = opt('hero', ''), desc = hero ? { seed: 7, hero } : { seed: +opt('seed', '7') }, slow = +opt('slow', '2'), v0 = +opt('speed', '1.3');
for (const t0 of opt('start', '2.0,2.15,2.3,2.45,2.6').split(',').map(Number)) {
  const ch = new Character(body, lib, desc as never, { lod: 3 } as never); ch.setGround(() => ({ y: 0 })); let v = 0, z = 0; const rows: string[] = []; let worst = 0;
  for (let f = 0; f < 60 * (t0 + 2.2); f++) {
    const t = f / 60, want = t < t0 ? v0 : 0; v += Math.sign(want - v) * Math.min(Math.abs(want - v), (want > v ? 1.3 : slow) / 60); z += v / 60; ch.object.position.z = z;
    ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); if (t < t0 - 0.1) continue; ch.object.updateMatrixWorld(true);
    const P = (n: string) => ch.jointWorld(n), pel = P('pelvis'), nk = P('neck_01'), l = P('ball_l'), r = P('ball_r'), al = P('foot_l'), ar = P('foot_r'), mid = (al.z + ar.z) / 2, deg = (a: number, b: number) => (Math.atan2(a, b) * 180) / Math.PI;
    const whole = deg(nk.z - mid, nk.y), trunk = deg(nk.z - pel.z, nk.y - pel.y), legs = deg(pel.z - mid, pel.y), side = deg(nk.x - (al.x + ar.x) / 2, nk.y), sideTrunk = deg(nk.x - pel.x, nk.y - pel.y), hips = deg(P('thigh_l').y - P('thigh_r').y, Math.abs(P('thigh_l').x - P('thigh_r').x)); if (t >= t0) worst = Math.abs(whole) > Math.abs(worst) ? whole : worst;
    if (args.includes('--rows') && f % 4 === 0) rows.push(`${(t - t0).toFixed(2)}s v ${v.toFixed(2)} root-mid ${(z - mid).toFixed(2)} whole ${whole.toFixed(1)} trunk ${trunk.toFixed(1)} legs ${legs.toFixed(1)} side ${side.toFixed(1)} side trunk ${sideTrunk.toFixed(1)} hips ${hips.toFixed(1)} root x ${(pel.x * 100).toFixed(1)}  feet z ${(l.z - z).toFixed(2)}/${(r.z - z).toFixed(2)} y ${(l.y * 100).toFixed(0)}/${(r.y * 100).toFixed(0)} heel ${(al.y * 100).toFixed(0)}/${(ar.y * 100).toFixed(0)}`);
  }
  console.log(`stop at ${t0}: most tilt ${worst.toFixed(1)} deg`); if (rows.length) console.log(rows.join('\n')); ch.dispose();
}
