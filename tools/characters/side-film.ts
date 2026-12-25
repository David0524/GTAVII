/**
 * Side film for judging walks: each person walking on the spot of a level camera, beside the captured performer's own skeleton at the same moment of the same stride.
 *   npx tsx tools/characters/side-film.ts outdir --src <100STYLE> --accad <ACCAD> [--who seed:walk,...] [--s 4] ; then side-film.py outdir out.mp4
 */
import fs from 'node:fs'; import path from 'node:path';
import { parseBvh, bvhWorld, type Bvh } from './lib/bvh.ts'; import { MAP_100STYLE, MAP_ACCAD } from './lib/retarget.ts';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; }, FPS = 30;
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts');
const { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib);
const cuts = new Map(fs.readFileSync(path.join(opt('src', ''), 'Frame_Cuts.csv'), 'utf8').trim().split('\n').slice(1).map((l) => { const c = l.split(','); return [c[0], c.slice(1).map(Number)] as const; })), TAKES = ['BR', 'BW', 'FR', 'FW'];
const load = (src: string): { b: Bvh; map: Record<string, string>; strides: [number, number][] } => {
  const strides = [...src.matchAll(/(\d+)-(\d+)/g)].map((m) => [+m[1], +m[2]] as [number, number]);
  if (src.startsWith('ACCAD')) { const t = fs.readFileSync(path.join(opt('accad', ''), `${src.split(' ')[1]}.bvh`), 'utf8'); return { b: parseBvh(t, 0, Infinity, Math.max(1, Math.round(1 / FPS / parseBvh(t, 0, 1).dt))), map: MAP_ACCAD, strides }; }
  const [st, tk] = src.split(' ')[1].split('_'), i = TAKES.indexOf(tk) * 2, c = cuts.get(st)!; return { b: parseBvh(fs.readFileSync(path.join(opt('src', ''), `${st}_${tk}.bvh`), 'utf8'), c[i], c[i + 1], 60 / FPS), map: MAP_100STYLE, strides };
};
const BONES = [['Head', 'neck_01'], ['neck_01', 'spine_03'], ['spine_03', 'spine_02'], ['spine_02', 'spine_01'], ['spine_01', 'pelvis'], ...['l', 'r'].flatMap((s) => [['pelvis', `thigh_${s}`], [`thigh_${s}`, `calf_${s}`], [`calf_${s}`, `foot_${s}`], [`foot_${s}`, `ball_${s}`], ['neck_01', `upperarm_${s}`], [`upperarm_${s}`, `lowerarm_${s}`], [`lowerarm_${s}`, `hand_${s}`]])];
const out = args[0], meta: unknown[] = []; fs.mkdirSync(out, { recursive: true });
for (const [n, w] of opt('who', 'char.teddy_arce:,29:walk_man_b,char.nick_varelas:,3:walk_woman_a,char.delphine_moore:,5:walk_neutral').split(',').entries()) {
  const [id, walk] = w.split(':'), hero = id.startsWith('char.'), ch = new Character(body, lib, (hero ? { seed: 7, hero: id } : { seed: +id }) as never, (hero ? { lod: 1, build: HEROES[id]() } : { lod: 1 }) as never); ch.setGround(() => ({ y: 0 })); if (walk) ch.animator.setWalk(walk);
  const an = ch.animator as unknown as { walkName: string; lap: number; phase: number; walk: number; p: { age: number } }, info = lib.clips[an.walk].info as unknown as { src: string; cycles: number; speed: number }, S = load(info.src), v = Math.max(1.0, Math.min(1.45, info.speed * 1.15)), dt = 1 / 60;
  const go = () => { ch.object.position.z += v * dt; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(dt); }; for (let i = 0; i < 180; i++) go();
  const Q = new Float64Array(S.b.joints.length * 4), P = new Float64Array(S.b.joints.length * 3), at = (f: number, j: string) => { bvhWorld(S.b, Math.max(0, Math.min(S.b.frames - 1, Math.round(f))), Q, P); return new THREE.Vector3().fromArray(P, S.b.index.get(S.map[j])! * 3); };
  let tris: number[] | null = null, cols: number[] = []; const frames: Float32Array[] = [], sticks: number[][] = [];
  for (let f = 0; f < +opt('s', '4') * FPS; f++) {
    go(); go(); ch.object.updateMatrixWorld(true); const p: number[] = [], t: number[] = [], k: number[] = [], q = new THREE.Vector3();
    for (const m of (ch as unknown as { meshes: InstanceType<typeof THREE.SkinnedMesh>[] }).meshes) { m.skeleton.update(); const base = p.length / 3, A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { m.getVertexPosition(i, q); q.applyMatrix4(m.matrixWorld).sub(ch.object.position); p.push(q.z, q.y, -q.x); } if (!tris) { const I = m.geometry.index!; for (let i = 0; i < I.count; i++) t.push(base + I.getX(i)); const C = m.geometry.attributes.color; for (let i = 0; i < I.count; i += 3) for (const g of ['getX', 'getY', 'getZ'] as const) k.push(C ? C[g](I.getX(i)) : 0.55); } }
    if (!tris) { tris = t; cols = k; } frames.push(new Float32Array(p));
    const N = S.strides.length, [a, b] = S.strides[an.lap % N], x = a + (b - a) * an.phase, h = at(x + 14, 'pelvis').sub(at(x - 14, 'pelvis')), yaw = Math.atan2(h.x, h.z), hip = at(x, 'pelvis'), tall = at(x, 'thigh_l').y + at(x, 'thigh_r').y, scale = 0.93 * 2 / Math.max(1e-6, tall), un = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
    sticks.push(BONES.flatMap(([c, d]) => [at(x, c), at(x, d)].flatMap((u) => { u.x -= hip.x; u.z -= hip.z; u.applyQuaternion(un).multiplyScalar(scale); return [+u.z.toFixed(4), +u.y.toFixed(4)]; })));
  }
  fs.writeFileSync(path.join(out, `${n}.bin`), Buffer.concat(frames.map((f) => Buffer.from(f.buffer)))); meta.push({ title: `${hero ? id.slice(5).split('_')[0] : `passer-by ${id}`}, ${Math.round(an.p.age)}: ${an.walkName}, ${v.toFixed(2)} m/s`, src: info.src.split(' ').slice(0, 2).join(' '), verts: frames[0].length / 3, tris, cols: cols.map((c) => +c.toFixed(3)), sticks }); ch.dispose();
}
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta));
