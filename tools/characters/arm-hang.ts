/**
 * How the arms hang: degrees outward (+, away from the body) and forward (+) of the upper arm and the forearm, the collarbone's
 * rise, and the gap between the wrists, for the standing idle and a walk (mean over the cycle).
 *   npx tsx tools/characters/arm-hang.ts [--q oldarms]
 */
import fs from 'node:fs';
const args = process.argv.slice(2), qi = args.indexOf('--q');
if (qi >= 0) (globalThis as { location?: unknown }).location = { search: `?${args[qi + 1]}` };
const THREE = await import('three/webgpu'), { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts');
const { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const deg = 180 / Math.PI;
for (const [name, hero, seed] of [['teddy', 'char.teddy_arce', 1], ['nick', 'char.nick_varelas', 1], ['delphine', 'char.delphine_moore', 1], ['street 5', null, 5], ['street 12', null, 12]] as const) for (const v of [0, 1.35]) {
  const c = new Character(body, lib, { seed, hero: hero ?? undefined } as never, { lod: 3, build: hero ? HEROES[hero]() : undefined } as never), S = [0, 0, 0, 0, 0, 0]; let n = 0, h0 = [0, 0, 0];
  for (let f = 0; f < 300; f++) {
    c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); if (f < 180) continue;
    for (const s of ['l', 'r'] as const) {
      const P = (j: string) => c.jointWorld(`${j}_${s}`), cl = P('clavicle'), u = P('upperarm'), e = P('lowerarm'), h = P('hand'), sx = Math.sign(u.x - c.jointWorld('spine_03').x);
      S[0] += Math.atan2((e.x - u.x) * sx, u.y - e.y) * deg; S[1] += Math.atan2(e.z - u.z, u.y - e.y) * deg; S[2] += Math.atan2((h.x - e.x) * sx, e.y - h.y) * deg; S[3] += Math.atan2(h.z - e.z, e.y - h.y) * deg; S[4] += Math.atan2(u.y - cl.y, (u.x - cl.x) * sx) * deg; n++;
    }
    const a = c.jointWorld('hand_l'), b = c.jointWorld('hand_r'), p = c.jointWorld('upperarm_l'), q = c.jointWorld('upperarm_r'); h0[0] += Math.abs(a.x - b.x); h0[1] += Math.abs(p.x - q.x); h0[2]++;
  }
  console.log(`${name.padEnd(10)} ${v ? 'walk' : 'idle'}  upper arm out ${(S[0] / n).toFixed(1)} fwd ${(S[1] / n).toFixed(1)}   forearm out ${(S[2] / n).toFixed(1)} fwd ${(S[3] / n).toFixed(1)}   collarbone ${(S[4] / n).toFixed(1)}   wrists ${(h0[0] / h0[2] * 100).toFixed(0)} cm, shoulder joints ${(h0[1] / h0[2] * 100).toFixed(0)} cm`);
}
