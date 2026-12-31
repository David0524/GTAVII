/**
 * Posture in numbers, from the side: standing and walking, person by person, beside each body's own bind pose.
 *   npx tsx tools/characters/posture.ts [--seeds 1,2,3] [--speed 1.3]
 * trunk: hip joints to the base of the neck, degrees forward of vertical. head: neck base to the head joint, forward. ear: how far the head joint is ahead of the shoulder joints (cm).
 * armOut: the upper arms out from straight down (degrees, mean). wrist: how far each wrist hangs outside its shoulder (cm). knees, feet: how far apart (cm).
 * pelvis: its turn from the bind pose, forward. knee: the least bend in the stride. hip: hips ahead (+) of the ankles standing, cm.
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
type P = (n: string) => InstanceType<typeof THREE.Vector3>; const deg = 57.2958, V = THREE.Vector3;
const measure = (p: P, pelvis?: InstanceType<typeof THREE.Quaternion>) => {
  const mid = (a: string) => p(`${a}_l`).clone().add(p(`${a}_r`)).multiplyScalar(0.5), hip = mid('thigh'), sh = mid('upperarm'), an = mid('foot'), neck = p('neck_01'), head = p('Head'), lean = (a: InstanceType<typeof V>, b: InstanceType<typeof V>) => Math.atan2(b.z - a.z, b.y - a.y) * deg;
  return { trunk: lean(hip, neck), low: lean(p('spine_01'), p('spine_03')), up: lean(p('spine_03'), neck), head: lean(neck, head), ear: (head.z - sh.z) * 100, hip: (hip.z - an.z) * 100, sh: (sh.z - hip.z) * 100, armOut: (Math.atan2(p('lowerarm_l').x - p('upperarm_l').x, p('upperarm_l').y - p('lowerarm_l').y) - Math.atan2(p('lowerarm_r').x - p('upperarm_r').x, p('upperarm_r').y - p('lowerarm_r').y)) / 2 * deg, wrist: (Math.abs(p('hand_l').x - p('hand_r').x) - Math.abs(p('upperarm_l').x - p('upperarm_r').x)) * 50, knees: Math.abs(p('calf_l').x - p('calf_r').x) * 100, feet: Math.abs(p('foot_l').x - p('foot_r').x) * 100, elbow: Math.acos(Math.max(-1, Math.min(1, p('lowerarm_r').clone().sub(p('upperarm_r')).normalize().dot(p('hand_r').clone().sub(p('lowerarm_r')).normalize())))) * deg, arm: lean(p('lowerarm_r'), p('upperarm_r')) * -1, track: (p('foot_l').x - p('foot_r').x) * 100, footL: p('foot_l').y, footR: p('foot_r').y, pelvis: pelvis ? Math.atan2(new V(0, 1, 0).applyQuaternion(pelvis).z, new V(0, 1, 0).applyQuaternion(pelvis).y) * deg : 0 };
};
type M = ReturnType<typeof measure>; const f1 = (m: M) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, +v.toFixed(1)])), mean = (a: M[]) => Object.fromEntries(Object.keys(a[0]).map((k) => [k, a.reduce((s, m) => s + m[k as keyof M], 0) / a.length])) as M;
const rows: Record<string, unknown>[] = [];
const who: [string, object, object][] = [...['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas'].map((h) => [h.slice(5), { seed: 7, hero: h }, { lod: 3, build: HEROES[h]() }] as [string, object, object]), ...opt('seeds', '3,11,17,24,29,38,41,52,60,73').split(',').map((s) => [`seed ${s}`, { seed: +s }, { lod: 3 }] as [string, object, object])];
for (const [name, d, o] of who) for (const v of [0, +opt('speed', '1.3')]) {
  const ch = new Character(body, lib, d as never, o as never); ch.setGround(() => ({ y: 0 })); const go = () => { ch.object.position.z += v / 60; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }, B = (ch as unknown as { bones: InstanceType<typeof THREE.Bone>[] }).bones, an = ch.animator as unknown as { walkName: string; p: { age: number; slump: number; sex: string } };
  for (let i = 0; i < 150; i++) go(); const a: M[] = []; for (let i = 0; i < 240; i++) { go(); if (i % 4) continue; ch.object.updateMatrixWorld(true); a.push(measure((n) => B[JI[n as never]].getWorldPosition(new V()).sub(ch.object.position), B[JI.pelvis].getWorldQuaternion(new THREE.Quaternion()))); }
  const M = mean(a), range = (k: keyof M) => Math.max(...a.map((m) => m[k])) - Math.min(...a.map((m) => m[k])), trunkArm = a.map((m) => m.arm + m.trunk), strike = (s: 'footL' | 'footR') => a.filter((m) => m[s] < Math.min(...a.map((x) => x[s])) + 0.008).map((m) => m.track);
  const { footL: _l, footR: _r, arm: _a, track: _t, ...rest } = f1(M); void _l; void _r; void _a; void _t;
  // arm: forward (+) and back of the trunk's own line; track: between the ankles while a foot is flat
  const down = [...strike('footL'), ...strike('footR')]; rows.push({ who: name, age: Math.round(an.p.age), do: v ? an.walkName : 'stand', ...rest, ...(v ? { fwd: +Math.max(...trunkArm).toFixed(0), back: +Math.min(...trunkArm).toFixed(0), tilt: +range('pelvis').toFixed(1), track: +(down.reduce((q, x) => q + x, 0) / down.length).toFixed(1) } : {}) });
  if (v === 0) { const J = (ch as unknown as { asm: { joints: Float32Array } }).asm.joints; { const { footL: _1, footR: _2, arm: _3, track: _4, elbow: _5, ...b } = f1(measure((n) => new V(J[JI[n as never] * 3], J[JI[n as never] * 3 + 1], J[JI[n as never] * 3 + 2]))); void _1; void _2; void _3; void _4; void _5; rows.push({ who: name, do: 'own bind', ...b }); } }
}
if (args.includes('--json')) console.log(JSON.stringify(rows)); else console.table(rows);
