/**
 * People doing something as drawn meshes, for judging it without a browser.
 *   npx tsx tools/characters/act-sheet.ts out.json --who char.teddy_arce,24,... --act react_cower,react_point,... [--at 0,0.2,0.5,...] [--speed 0] [--prop frank,cup] [--front | --three] [--pole]   then side-sheet.py out.json out.png
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts');
const { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); lib.addContainer(rd('anims_ambient.bin')); if (opt('pack', '')) { const b = fs.readFileSync(opt('pack', '')); lib.addContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); } registerAuthored(lib);
const N = +opt('n', '5'), front = args.includes('--front'), three = args.includes('--three'), out: { title: string; frames: { p: number[]; t: number[]; k: number[] }[] }[] = [];
const who = opt('who', 'char.teddy_arce,5,24,3').split(','), AT = opt('at', '').split(',').filter(Boolean).map(Number);
for (const [i, act] of opt('act', '').split(',').entries()) {
  const w = who[i % who.length], hero = w.startsWith('char.'), ch = new Character(body, lib, (hero ? { seed: 7, hero: w } : { seed: +w, ...(opt('arch', '') ? { archetype: opt('arch', '') } : {}) }) as never, (hero ? { lod: +opt('lod', '2'), build: HEROES[w]() } : { lod: +opt('lod', '2') }) as never); ch.setGround(() => ({ y: 0 })); if (opt('carry', '')) (ch.animator as unknown as { p: { carry?: string } }).p.carry = opt('carry', '').split(',')[i % opt('carry', '').split(',').length];
  const v = +opt('speed', '0'), go = () => { ch.object.position.z += v / 60; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }; for (let k = 0; k < 90; k++) go(); if (opt('prop', '')) ch.holdProp(opt('prop', '').split(',')[i % opt('prop', '').split(',').length] as never); if (act !== "none") void ch.play(act, { blendIn: 0.15 }).catch((e) => console.log(String(e)));
  const L = lib.clips[lib.byName.get(act) ?? -1]?.info, at = AT.length ? AT : Array.from({ length: N }, (_, k) => ((L?.duration ?? 2) * (k + (L?.loop ? 0.5 : 0.35))) / N), F = { title: `${w}: ${act}`, frames: [] as { p: number[]; t: number[]; k: number[] }[] }; let t = 0;
  // --script "0 listen;12 talk:warm;30 listen": a talk with somebody 1.3 m in front; a new row every eight pictures
  const plan = opt('script', '').split(';').filter(Boolean).map((x) => { const [a, b] = x.trim().split(' '); return [+a, b] as const; }); if (plan.length) { ch.stop(); ch.lookAt(new THREE.Vector3(0.15, 1.62, 1.3)); }
  if (opt('habit', '')) { const H = opt('habit', '').split(','); (ch.animator as unknown as { habit(n: string): boolean }).habit(H[i % H.length]); }
  for (const s of at) {
    while (t < s) { while (plan.length && t >= plan[0][0]) void ch.play(plan.shift()![1], { loop: true }).catch(() => undefined); go(); t += 1 / 60; } ch.object.updateMatrixWorld(true); const p: number[] = [], tr: number[] = [], k: number[] = [], q = new THREE.Vector3();
    if (args.includes('--pole')) { const b = p.length / 3, V: number[][] = []; for (const y of [1.0, 2.2]) for (const [x, z] of [[-0.018, 0.3], [0.018, 0.3], [0.018, 0.34], [-0.018, 0.34]]) V.push([x, y, z]); for (const [x, y, z] of V) { const v = new THREE.Vector3(x, y, z); if (three) v.applyAxisAngle(new THREE.Vector3(0, 1, 0), +opt('turn', '-0.7')); p.push(+(front || three ? v.x : v.z).toFixed(3), +v.y.toFixed(3), +(front || three ? v.z : -v.x).toFixed(3)); } for (const [i, j, l, m2] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) { tr.push(b + i, b + j, b + l, b + i, b + l, b + m2); k.push(0.45, 0.25, 0.1, 0.45, 0.25, 0.1); } }
    ch.object.traverse((o) => { const m = o as InstanceType<typeof THREE.SkinnedMesh>; if (!m.isMesh || (!m.isSkinnedMesh && !m.geometry.index)) return; if (m.isSkinnedMesh) m.skeleton.update(); const base = p.length / 3, P = m.geometry.attributes.position, I = m.geometry.index!; for (let j = 0; j < P.count; j++) { m.getVertexPosition(j, q); q.applyMatrix4(m.matrixWorld).sub(ch.object.position); if (three) q.applyAxisAngle(new THREE.Vector3(0, 1, 0), +opt('turn', '-0.7')); p.push(+(front || three ? q.x : q.z).toFixed(3), +q.y.toFixed(3), +(front || three ? q.z : -q.x).toFixed(3)); } const C = m.geometry.attributes.color; for (let j = 0; j < I.count; j += 3) { tr.push(base + I.getX(j), base + I.getX(j + 1), base + I.getX(j + 2)); const c = I.getX(j); k.push(C ? +C.getX(c).toFixed(2) : 0.6, C ? +C.getY(c).toFixed(2) : 0.6, C ? +C.getZ(c).toFixed(2) : 0.6); } });
    F.frames.push({ p, t: tr, k });
  }
  if (opt('script', '')) for (let r = 0; r < F.frames.length; r += 8) out.push({ title: `${F.title} from ${at[r]} s`, frames: F.frames.slice(r, r + 8) }); else out.push(F); ch.dispose();
}
fs.writeFileSync(args[0], JSON.stringify(out));
