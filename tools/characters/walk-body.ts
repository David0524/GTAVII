/** The hips, the shoulders and the head in the walk, in numbers against what is measured in people: npx tsx tools/characters/walk-body.ts [--who char.teddy_arce,1,2] [--speed 1.3] [--json]
 *  Ranges over a stride (highest less lowest, degrees; the median of ten strides): rot about the vertical, tip to the side, pitch; sway and rise in cm; phase: how far the shoulders' turn is behind the hips' (180: against them). */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu'), args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; }; THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts'), { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts'); await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib);
const v = +opt('speed', '1.3'), HZ = 60, rows: Record<string, unknown>[] = [], V = THREE.Vector3, med = (a: number[]) => a.slice().sort((x, y) => x - y)[a.length >> 1];
for (const w of opt('who', 'char.teddy_arce,char.nick_varelas,char.delphine_moore,1,2,3,4,5,6,7,8,9,10').split(',')) {
  const hero = w.startsWith('char.'), c = new Character(body, lib, (hero ? { seed: 7, hero: w } : { seed: +w }) as never, { lod: 2, ...(hero ? { build: HEROES[w]() } : {}) } as never); c.setGround(() => ({ y: 0 }) as never);
  const J = (n: string) => c.jointWorld(n).clone(), S: Record<string, number[]> = { pr: [], po: [], tr: [], to: [], hr: [], ho: [], hp: [], x: [], y: [], hy: [] }, down: number[] = []; let wasL = 9, falling = false; const bones = (c as unknown as { bones: InstanceType<typeof THREE.Bone>[] }).bones, first = new Map<number, InstanceType<typeof THREE.Quaternion>>();
  const turned = (j: number) => { const q = bones[j].getWorldQuaternion(new THREE.Quaternion()); if (!first.has(j)) first.set(j, q.clone().invert()); return new THREE.Euler().setFromQuaternion(q.multiply(first.get(j)!), 'YXZ'); };
  c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); c.object.updateMatrixWorld(true); turned(JI.Head);
  for (let i = 0; i < HZ * 18; i++) {
    c.object.position.z += v / HZ; c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / HZ); if (i < HZ * 4) continue; c.object.updateMatrixWorld(true);
    const h = J('thigh_l').sub(J('thigh_r')), s = J('upperarm_l').sub(J('upperarm_r')), e = turned(JI.Head), p = J('pelvis'), H = J('Head'), D = 180 / Math.PI; // left minus right: +x
    S.pr.push(Math.atan2(-h.z, h.x) * D); S.po.push(Math.asin(h.y / h.length()) * D); S.tr.push(Math.atan2(-s.z, s.x) * D); S.to.push(Math.asin(s.y / s.length()) * D); S.hr.push(e.y * D); S.hp.push(e.x * D); S.ho.push(e.z * D); S.x.push(p.x * 100); S.y.push(p.y * 100); S.hy.push(H.y * 100);
    const f = J('foot_l').z - c.object.position.z; if (falling && f < wasL) { down.push(S.x.length - 1); falling = false; } if (f > wasL) falling = f > 0; wasL = f; // (the left foot farthest ahead: once a stride)
  }
  const strides = down.slice(1).map((b, i) => [down[i], b]).filter(([a, b]) => b - a > 40), range = (k: string) => +med(strides.map(([a, b]) => { const x = S[k].slice(a, b); return Math.max(...x) - Math.min(...x); })).toFixed(1);
  // the first harmonic's angle, shoulders against hips
  const angle = (k: string, a: number, b: number) => { let re = 0, im = 0; for (let i = a; i < b; i++) { const t = (2 * Math.PI * (i - a)) / (b - a); re += S[k][i] * Math.cos(t); im -= S[k][i] * Math.sin(t); } return Math.atan2(im, re); };
  const ph = med(strides.map(([a, b]) => { let d = (angle('pr', a, b) - angle('tr', a, b)) * 57.3; while (d < 0) d += 360; return d % 360; }));
  rows.push({ who: w, walk: (c.animator as unknown as { walkName: string }).walkName, hipRot: range('pr'), hipTip: range('po'), chestRot: range('tr'), chestTip: range('to'), phase: +ph.toFixed(0), headRot: range('hr'), headTip: range('ho'), headPitch: range('hp'), sway: range('x'), rise: range('y'), headRise: range('hy') }); c.dispose();
}
if (args.includes('--json')) console.log(JSON.stringify(rows)); else console.table(rows);
