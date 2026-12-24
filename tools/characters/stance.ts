/**
 * The leg somebody stands on, in numbers: how far its knee is bent at heel strike, taking the weight, under the hips and as the heel comes up (degrees), and how high the hips ride.
 *   npx tsx tools/characters/stance.ts [--seeds 1,2] [--speed 1.3] [--json]    People, level walking (Perry; Winter): strike 0-5, taking the weight 15-20, under the hips 5-12, straightest 0-8, swing 60.
 * hips: hip joint over ankle at the straightest, share of the leg's length.
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts');
const { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts'), { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib);
type V3 = InstanceType<typeof THREE.Vector3>; const rows: Record<string, unknown>[] = [];
const who: [string, object, object][] = [...['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas'].map((h) => [h.slice(5), { seed: 7, hero: h }, { lod: 3, build: HEROES[h]() }] as [string, object, object]), ...opt('seeds', '3,5,11,17,24,29,38,41').split(',').map((s) => [`seed ${s}`, { seed: +s }, { lod: 3 }] as [string, object, object])];
for (const [name, d, o] of who) {
  const v = +opt('speed', '1.3'), ch = new Character(body, lib, d as never, o as never); ch.setGround(() => ({ y: 0 }));
  const go = () => { ch.object.position.z += v / 60; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }, B = (ch as unknown as { bones: InstanceType<typeof THREE.Bone>[] }).bones, an = ch.animator as unknown as { walkName: string; easyPace: number; cadenceNow: number }, at = (n: string): V3 => B[JI[n as never]].getWorldPosition(new THREE.Vector3()).sub(ch.object.position);
  for (let i = 0; i < 150; i++) go(); const both: Record<'l' | 'r', { k: number; z: number; y: number; r: number }[]> = { l: [], r: [] };
  for (let i = 0; i < 240; i++) { go(); ch.object.updateMatrixWorld(true); for (const s of ['l', 'r'] as const) { const h = at(`thigh_${s}`), k = at(`calf_${s}`), a = at(`foot_${s}`), A = k.clone().sub(h), C = a.clone().sub(k); both[s].push({ k: A.angleTo(C) * 57.3, z: a.z - h.z, y: a.y, r: h.distanceTo(a) / (A.length() + C.length()) }); } }
  for (const s of ['l', 'r'] as const) { const S = both[s];
  const lo = Math.min(...S.map((s) => s.y)), down = S.map((s, i) => i > 0 && s.z < S[i - 1].z), pick = (a: number, b: number) => S.filter((s, i) => down[i] && s.z <= a && s.z > b && s.y < lo + 0.05), m = (a: typeof S, f: (x: number[]) => number) => (a.length ? +f(a.map((s) => s.k)).toFixed(0) : NaN), avg = (x: number[]) => x.reduce((p, q) => p + q, 0) / x.length, front = Math.max(...S.map((s) => s.z));
  // the curve: from the strike to toe-off in tenths, mean of all whole stances
  const curve = Array.from({ length: 11 }, () => 0); let cn = 0; for (let i = 1; i < S.length; i++) if (down[i] && !down[i - 1]) { let e = i; while (e < S.length && down[e]) e++; if (e >= S.length) break; if (e - i > 15) { cn++; for (let q = 0; q <= 10; q++) curve[q] += S[Math.round(i + ((e - 1 - i) * q) / 10)].k; } i = e; }
  rows.push({ who: name, leg: s, walk: an.walkName, own: +an.easyPace.toFixed(2), steps: Math.round(an.cadenceNow * 120), strike: m(S.filter((s, i) => down[i] && s.z > front - 0.03), avg), weight: m(pick(front - 0.05, 0.08), (x) => Math.max(...x)), under: m(pick(0.05, -0.05), avg), least: m(pick(front, -0.3), (x) => Math.min(...x)), swing: m(S, (x) => Math.max(...x)), hips: +Math.max(...S.map((s) => s.r)).toFixed(3), curve: curve.map((c) => Math.round(c / Math.max(1, cn))).join(' ') }); } ch.dispose();
}
if (args.includes('--json')) console.log(JSON.stringify(rows)); else console.table(rows);
