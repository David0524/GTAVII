/** Thigh pitch (deg forward of straight down, relative to the hip) and knee flexion, planted-foot slide and ankle height over the stride, by speed, as drawn; and the raw clip.
 *   npx tsx tools/characters/gait-angles.ts [--seeds 1,2,5] [--speeds 0.8,1.05,1.3,1.6,3] */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const marks = args.includes('--marks'); // as cutscenes do it: the root placed each frame, velocity 0, Walk_Loop playing
if (args.includes('--oldstair')) (globalThis as { location?: unknown }).location = { search: '?oldstair' };
else if (args.includes('--oldmarks')) (globalThis as { location?: unknown }).location = { search: '?oldmarks&oldgait' };
else if (args.includes('--old')) (globalThis as { location?: unknown }).location = { search: '?oldgait' };
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts');
const { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts');
const { formatReady } = await import('../../src/characters/format.ts'), { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const DT = 1 / 60, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
for (const ground of [false, true]) for (const V of opt('speeds', '0.8,1.05,1.3,1.6,3').split(',').map(Number)) {
  const out: string[] = [];
  for (const seed of opt('seeds', '1,2,5,20').split(',').map(Number)) {
    const ch = new Character(body, lib, { seed }, { lod: 2 }) as never as { bones: InstanceType<typeof THREE.Bone>[]; object: InstanceType<typeof THREE.Group>; setGround(f: unknown): void; setLocomotion(l: unknown, d: number): void; update(d: number): void; animator: Record<string, unknown> & { p: Record<string, unknown> } };
    const slope = Math.tan(+opt('slope', '0') / 57.3), step = +opt('step', '0'); /* --slope deg (+ up); --step m: stairs of that tread on it, the body on the ramp */ const gy = (z: number) => (step ? Math.floor(z / step) * step * slope : z * slope); if (ground) ch.setGround((_x: number, z: number) => ({ y: gy(z) }));
    let hi = -99, lo = 99, kf = 0, travel = 0, tn = 0, low = 9, high = -9; const last: Record<string, number | null> = { l: null, r: null };
    for (let f = 0; f < 300; f++) {
      ch.object.position.z += V * DT; ch.object.position.y = ground ? ch.object.position.z * slope : 0; if (marks && !f) void (ch as never as { play(n: string, o: object): Promise<void> }).play('Walk_Loop', { loop: true, blendIn: 0.3 }); if (opt('over', '') && f % 90 === 60) void (ch as never as { play(n: string, o: object): Promise<void> }).play(opt('over', ''), { loop: false, blendIn: 0.2 }); ch.setLocomotion({ velocity: [0, 0, marks ? 0 : V], grounded: true, heading: 0, mode: 'walk' }, DT); ch.update(DT); if (f < 120) continue; ch.object.updateMatrixWorld(true);
      for (const s of ['l', 'r']) {
        a.setFromMatrixPosition(ch.bones[JI[`thigh_${s}`]].matrixWorld); b.setFromMatrixPosition(ch.bones[JI[`calf_${s}`]].matrixWorld); c.setFromMatrixPosition(ch.bones[JI[`foot_${s}`]].matrixWorld);
        const p = Math.atan2(b.z - a.z, a.y - b.y) * 57.3; hi = Math.max(hi, p); lo = Math.min(lo, p); kf = Math.max(kf, 180 - a.clone().sub(b).angleTo(c.clone().sub(b)) * 57.3);
        // foot slide: how fast a planted foot moves over the ground, share of the speed; and the ankle's lowest and highest
        const pl = (ch.animator as never as { planted: Record<string, boolean> }).planted[s]; if (pl && last[s] !== null) { travel += (c.z - last[s]!) / DT; tn++; } last[s] = pl ? c.z : null; low = Math.min(low, c.y); high = Math.max(high, c.y);
      }
    }
    out.push(`seed ${seed}: ${lo.toFixed(0)}..${hi.toFixed(0)} knee ${kf.toFixed(0)} slide ${(100 * travel / Math.max(1, tn) / V).toFixed(0)}% ankle ${low.toFixed(2)}-${high.toFixed(2)}`);
  }
  console.log(ground ? 'IK ' : 'raw', `${V} m/s`, out.join(' | '));
}
