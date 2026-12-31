/**
 * Solves right-arm poses for authored clips: which joint angles put the fist here, the elbow there and the hand this way up.
 *   npx tsx tools/characters/armpose.ts          prints absolute angles (degrees, as authored.ts writes them) for the poses below
 * Character space of a 1.76 m man standing: x to his LEFT, y up, z forward. The grip is where the fist closes.
 */
import fs from 'node:fs';
import { BodyModel } from '../../src/characters/body/BodyModel';
import { generateAppearance } from '../../src/characters/body/appearance';
import { JOINTS, JOINT_INDEX as JI } from '../../src/characters/rig';
import { RELAXED } from '../../src/characters/anim/authored';
import { formatReady } from '../../src/characters/format';

type V = [number, number, number];
async function main() {
  await formatReady(); const b = fs.readFileSync('public/characters/body.bin'), body = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), app = generateAppearance(101), J = body.evaluate({ ...app.body, stature: 1.76 }).joints;
  const D = Math.PI / 180, chain = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r'], rest = (n: string): V => [J[JI[n] * 3], J[JI[n] * 3 + 1], J[JI[n] * 3 + 2]];
  for (let k = 1; k < chain.length; k++) if (JOINTS[JI[chain[k]]].parent !== JI[chain[k - 1]]) throw new Error('chain ' + chain[k]);
  const sub = (a: V, c: V): V => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], unit = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a: V, c: V) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], cross = (a: V, c: V): V => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const h = rest('hand_r'), mid = rest('middle_01_r'), grip0: V = [0, 1, 2].map((c) => h[c] * 0.35 + mid[c] * 0.65) as V, thumbSide = unit(sub(rest('index_01_r'), rest('pinky_01_r'))); let palm = unit(cross(unit(sub(mid, h)), thumbSide)); if (dot(sub(rest('thumb_02_r'), h), palm) < 0) palm = palm.map((x) => -x) as V;
  type Q = [number, number, number, number]; const E = (e: V): Q => { const [x, y, z] = e.map((v) => v * D / 2), c1 = Math.cos(x), s1 = Math.sin(x), c2 = Math.cos(y), s2 = Math.sin(y), c3 = Math.cos(z), s3 = Math.sin(z); return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3]; };
  const mul = (p: Q, q: Q): Q => [p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0], p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]];
  const rot = (q: Q, v: V): V => { const t = cross([q[0], q[1], q[2]], v).map((x) => 2 * x) as V, u = cross([q[0], q[1], q[2]], t); return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]]; };
  const fk = (a: number[]) => { let q: Q = [0, 0, 0, 1], p: V = rest('root'), elbow: V = p; for (let k = 1; k < chain.length; k++) { const n = chain[k], o = rot(q, sub(rest(n), rest(chain[k - 1]))); p = [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; const e: V = n === 'upperarm_r' ? [a[0], a[1], a[2]] : n === 'lowerarm_r' ? [a[3], a[4], a[5]] : n === 'hand_r' ? [a[6], a[7], a[8]] : (RELAXED[n] as V) ?? [0, 0, 0]; q = mul(q, E(e)); if (n === 'lowerarm_r') elbow = p; } const g = rot(q, sub(grip0, h)); return { grip: [p[0] + g[0], p[1] + g[1], p[2] + g[2]] as V, elbow, thumb: rot(q, thumbSide), palm: rot(q, palm) }; };
  const R = [...RELAXED.upperarm_r, ...RELAXED.lowerarm_r, ...RELAXED.hand_r];
  const solve = (t: { grip: V; elbow: V; thumb: V; palm?: V }, from: number[], near: number) => {
    // hinge elbow: its bend is free, its twist held to what a forearm can do; the wrist within 35 degrees
    const cost = (a: number[]) => { const f = fk(a); let c = 400 * sub(f.grip, t.grip).reduce((s, x) => s + x * x, 0) + 25 * sub(f.elbow, t.elbow).reduce((s, x) => s + x * x, 0) + 0.8 * (1 - dot(f.thumb, unit(t.thumb))) + (t.palm ? 0.5 * (1 - dot(f.palm, unit(t.palm))) : 0); for (let k = 0; k < 9; k++) c += near * ((a[k] - from[k]) / 90) ** 2; for (let k = 6; k < 9; k++) c += 3 * Math.max(0, Math.abs(a[k]) - 35) / 35; c += 2 * Math.max(0, Math.abs(a[3] - R[3]) - 70) / 70; return c; };
    let best = [...from], bc = cost(best), seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (const start of [from, ...Array.from({ length: near > 0.2 ? 0 : 24 }, () => from.map((x, k) => x + rnd() * (k > 5 ? 20 : 90)))]) { let a = [...start], c = cost(a), step = 25; for (let n = 0; n < 9000; n++) { if (n % 900 === 899) step *= 0.6; const q = a.map((x) => x + (rnd() + rnd()) * step * (rnd() > 0 ? 1 : 0)), d = cost(q); if (d < c) { a = q; c = d; } } if (c < bc) { best = a; bc = c; } }
    return best;
  };
  const show = (name: string, a: number[]) => { const f = fk(a), r = (v: number[], d = 2) => '[' + v.map((x) => x.toFixed(d)).join(', ') + ']'; console.log(`${name.padEnd(14)} upperarm_r: ${r(a.slice(0, 3), 0)}, lowerarm_r: ${r(a.slice(3, 6), 0)}, hand_r: ${r(a.slice(6), 0)}   grip ${r(f.grip)} elbow ${r(f.elbow)} thumb ${r(f.thumb, 1)} palm ${r(f.palm, 1)}`); };
  show('relaxed', R);
  // [low, high]: the high pose is solved from the low one and stays near it, so the way between them is an arc of the forearm
  const cup = solve({ grip: [-0.17, 1.14, 0.30], elbow: [-0.27, 1.08, 0.03], thumb: [0.1, 1, 0], palm: [1, 0, 0.2] }, R, 0.05); show('cup low', cup);
  show('cup at mouth', solve({ grip: [-0.06, 1.50, 0.24], elbow: [-0.30, 1.17, 0.14], thumb: [0.1, 0.9, -0.4], palm: [1, 0, -0.2] }, cup, 0.25));
  const cig = solve({ grip: [-0.19, 1.05, 0.26], elbow: [-0.28, 1.08, 0.00], thumb: [0.2, 1, 0], palm: [1, 0.2, 0] }, R, 0.05); show('cigarette low', cig);
  show('cig at mouth', solve({ grip: [-0.05, 1.49, 0.22], elbow: [-0.31, 1.15, 0.12], thumb: [0.3, 0.7, -0.6], palm: [0.3, 0, -1] }, cig, 0.25));
  show('umbrella', solve({ grip: [-0.17, 1.24, 0.25], elbow: [-0.28, 1.08, 0.02], thumb: [0, 1, 0], palm: [1, 0, -0.1] }, R, 0.05));
}
void main();
