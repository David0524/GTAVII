/** Stick figures of clips, for a quick look: npx tsx tools/characters/clip-sheet.ts out.json clip [clip ...] [--n 8]; then python3 tools/characters/clip-sheet.py out.json out.png */
import fs from 'node:fs';
import { JOINTS, JOINT_INDEX as JI, NUM_JOINTS } from '../../src/characters/rig.ts';
import { readContainer, formatReady } from '../../src/characters/format.ts';
import { AnimLibrary, Pose, clearAcc, normalizePose } from '../../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../../src/characters/anim/authored.ts';
await formatReady();
const args = process.argv.slice(2), ni = args.indexOf('--n'), N = ni >= 0 ? +args.splice(ni, 2)[1] : 8, [out, ...names] = args;
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const rest = readContainer(rd('body.bin')).meta.restJoints as number[][], lo = Math.min(...rest.map((r) => r[1])), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); lib.addContainer(rd('anims_ambient.bin')); registerAuthored(lib);
const rot = (q: ArrayLike<number>, v: number[]) => { const [x, y, z] = v, tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); return [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]; };
const mul = (a: number[], b: ArrayLike<number>, o: number) => { const [ax, ay, az, aw] = a, bx = b[o], by = b[o + 1], bz = b[o + 2], bw = b[o + 3]; return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]; };
const sheet = names.map((name) => {
  const i = lib.get(name), c = lib.clips[i], frames: number[][][] = [];
  for (let k = 0; k < N; k++) {
    const p = new Pose(); clearAcc(p); lib.accumulate(i, (c.info.duration * k) / (c.info.loop ? N : N - 1), 1, p); normalizePose(p); const Q: number[][] = [], P: number[][] = [];
    for (let j = 0; j < NUM_JOINTS; j++) { const pa = JOINTS[j].parent; if (pa < 0) { Q[j] = [0, 0, 0, 1]; P[j] = [0, 0, 0]; continue; } P[j] = j === JI.pelvis ? (c.pelvisRelative ? [rest[1][0] + p.pelvis[0], rest[1][1] - lo + p.pelvis[1], rest[1][2] + p.pelvis[2]] : [p.pelvis[0], p.pelvis[1], p.pelvis[2] + rest[1][2]]) : rot(Q[pa], rest[j].map((v, a) => v - rest[pa][a])).map((v, a) => v + P[pa][a]); Q[j] = mul(Q[pa], p.q, j * 4); }
    const top = rot(Q[JI.Head], [0, 0.2, 0.02]).map((v, a) => v + P[JI.Head][a]), nose = rot(Q[JI.Head], [0, 0.08, 0.13]).map((v, a) => v + P[JI.Head][a]); frames.push([...P, top, nose].map((v) => v.map((x) => +x.toFixed(3))));
  }
  return { name, duration: c.info.duration, frames };
});
fs.writeFileSync(out, JSON.stringify({ parents: JOINTS.map((j) => j.parent), names: JOINTS.map((j) => j.name), sheet }));
