/** Baked crowd bodies in skirts: the walk atlas keeps skirt bones in the toe, root and lower-spine slots, so no skin may stay on those. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onSkirtBones, packMesh, unpackMesh, type BakedMesh } from '../src/characters/crowd/bakedPool';
import { CROWD_INDEX } from '../src/characters/crowd/bake';
import { JOINT_INDEX as JI } from '../src/characters/rig';

const at = (j: number) => CROWD_INDEX[j];
const mesh = (rows: { p: [number, number, number]; j: number[]; w: number[] }[]): BakedMesh => ({ pos: Float32Array.from(rows.flatMap((r) => r.p)), nrm: new Float32Array(rows.length * 3).fill(0.577), uv: new Float32Array(rows.length * 2).fill(0.5), ji: Float32Array.from(rows.flatMap((r) => r.j)), jw: Float32Array.from(rows.flatMap((r) => r.w)), cut: new Float32Array(rows.length), idx: Uint16Array.from([0, 1, 2]) });
test('toes leave the skirt slots and the skirt takes them', () => {
  const P = at(JI.pelvis), L = at(JI.thigh_l), R = at(JI.thigh_r), hem: [number, number, number][] = [[0.2, 0.5, 0.2], [-0.2, 0.5, 0.1], [0, 0.5, -0.25]];
  const m = mesh([{ p: [0.1, 0.02, 0.1], j: [at(JI.ball_l), at(JI.foot_l), 0, 0], w: [0.8, 0.2, 0, 0] }, { p: [0, 1, 0.1], j: [at(JI.spine_01), P, 0, 0], w: [0.5, 0.5, 0, 0] }, ...hem.map((p) => ({ p, j: [P, L, R, P], w: [0.3, 0.4, 0.3, 0] }))]);
  onSkirtBones(m, { hipY: 0.9, x: 0, z: 0 });
  assert.equal(m.ji[0], at(JI.foot_l)); assert.equal(m.ji[4], at(JI.spine_02));
  const slots = [JI.root, JI.spine_01, JI.ball_l, JI.ball_r].map(at);
  for (let v = 2; v < 5; v++) { let on = 0, all = 0; for (let c = 0; c < 4; c++) { all += m.jw[v * 4 + c]; if (slots.includes(m.ji[v * 4 + c])) on += m.jw[v * 4 + c]; } assert.ok(Math.abs(all - 1) < 1e-5 && on > 0.99, `hem vertex ${v}: ${on}`); }
});
test('a packed mesh comes back within its precision, weights summing to one', () => {
  const m = mesh([0, 1, 2].map((k) => ({ p: [k * 0.1, 1.2, -0.3] as [number, number, number], j: [1, 2, 3, 4], w: [0.401, 0.299, 0.2, 0.1] }))), b = packMesh(m), u = unpackMesh(b.buffer as ArrayBuffer, 3);
  for (let i = 0; i < 9; i++) assert.ok(Math.abs(u.pos[i] - m.pos[i]) < 1e-6 && Math.abs(u.nrm[i] - m.nrm[i]) < 0.005);
  for (let v = 0; v < 3; v++) assert.ok(Math.abs(u.jw[v * 4] + u.jw[v * 4 + 1] + u.jw[v * 4 + 2] + u.jw[v * 4 + 3] - 1) < 1e-5);
  assert.deepEqual([...u.idx], [0, 1, 2]);
});
