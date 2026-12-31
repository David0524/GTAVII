/**
 * The captured performer's skeleton for every frame of a film made in the game, from the strides the walkers were in: phases.json is [[walk, lap, phase], ...].
 *   npx tsx tools/characters/side-sticks.ts phases.json sticks.json --src <100STYLE> --accad <ACCAD>
 */
import fs from 'node:fs'; import path from 'node:path'; import * as THREE from 'three';
import { parseBvh, bvhWorld, type Bvh } from './lib/bvh.ts'; import { MAP_100STYLE, MAP_ACCAD } from './lib/retarget.ts';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; }, FPS = 30;
const { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { formatReady } = await import('../../src/characters/format.ts'); await formatReady();
const lib = new AnimLibrary(), m = fs.readFileSync('public/characters/moves.bin'); lib.addContainer(m.buffer.slice(m.byteOffset, m.byteOffset + m.length) as ArrayBuffer);
const cuts = new Map(fs.readFileSync(path.join(opt('src', ''), 'Frame_Cuts.csv'), 'utf8').trim().split('\n').slice(1).map((l) => { const c = l.split(','); return [c[0], c.slice(1).map(Number)] as const; })), TAKES = ['BR', 'BW', 'FR', 'FW'];
interface Src { b: Bvh; map: Record<string, string>; strides: [number, number][]; name: string }
const load = (src: string): Src => {
  const strides = [...src.matchAll(/(\d+)-(\d+)/g)].map((x) => [+x[1], +x[2]] as [number, number]), name = src.split(' ').slice(0, 2).join(' ');
  if (src.startsWith('ACCAD')) { const t = fs.readFileSync(path.join(opt('accad', ''), `${src.split(' ')[1]}.bvh`), 'utf8'); return { b: parseBvh(t, 0, Infinity, Math.max(1, Math.round(1 / FPS / parseBvh(t, 0, 1).dt))), map: MAP_ACCAD, strides, name }; }
  const [st, tk] = src.split(' ')[1].split('_'), i = TAKES.indexOf(tk) * 2, c = cuts.get(st)!; return { b: parseBvh(fs.readFileSync(path.join(opt('src', ''), `${st}_${tk}.bvh`), 'utf8'), c[i], c[i + 1], 60 / FPS), map: MAP_100STYLE, strides, name };
};
const BONES = [['Head', 'neck_01'], ['neck_01', 'spine_03'], ['spine_03', 'spine_02'], ['spine_02', 'spine_01'], ['spine_01', 'pelvis'], ...['l', 'r'].flatMap((s) => [['pelvis', `thigh_${s}`], [`thigh_${s}`, `calf_${s}`], [`calf_${s}`, `foot_${s}`], [`foot_${s}`, `ball_${s}`], ['neck_01', `upperarm_${s}`], [`upperarm_${s}`, `lowerarm_${s}`], [`lowerarm_${s}`, `hand_${s}`]])];
const had = new Map<string, Src>();
fs.writeFileSync(args[1], JSON.stringify((JSON.parse(fs.readFileSync(args[0], 'utf8')) as [string, number, number][]).map(([walk, lap, phase]) => {
  if (!had.has(walk)) had.set(walk, load((lib.clips[lib.byName.get(walk)!].info as unknown as { src: string }).src)); const S = had.get(walk)!, Q = new Float64Array(S.b.joints.length * 4), P = new Float64Array(S.b.joints.length * 3);
  const at = (f: number, j: string) => { bvhWorld(S.b, Math.max(0, Math.min(S.b.frames - 1, Math.round(f))), Q, P); return new THREE.Vector3().fromArray(P, S.b.index.get(S.map[j])! * 3); };
  const [a, b] = S.strides[lap % S.strides.length], x = a + (b - a) * phase, h = at(x + 14, 'pelvis').sub(at(x - 14, 'pelvis')), un = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(h.x, h.z)), hip = at(x, 'pelvis'), k = 1.86 / Math.max(1e-6, at(x, 'thigh_l').y + at(x, 'thigh_r').y);
  return { walk, src: S.name, s: BONES.flatMap(([c, d]) => [at(x, c), at(x, d)].flatMap((u) => { u.x -= hip.x; u.z -= hip.z; u.applyQuaternion(un).multiplyScalar(k); return [+u.z.toFixed(4), +u.y.toFixed(4)]; })) };
})));
