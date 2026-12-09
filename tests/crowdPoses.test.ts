/**
 * Crowd pose sanity: no everyday crowd clip (standing, waiting, walking, walking while eating,
 * sipping or drunk) tips the hip-to-head axis more than 30° off vertical. A torso folded past that
 * reads in the street as a ped falling over mid-walk (sim pose census, docs/SIM_PROGRESS.md).
 * Poses are the crowd baker's: the same Animator and forward kinematics as bakeTemplate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { formatReady } from '../src/characters/format.ts';
import { BodyModel } from '../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../src/characters/anim/authored.ts';
import { Animator } from '../src/characters/anim/Animator.ts';
import { CROWD_SET } from '../src/characters/crowd/bake.ts';
import { JOINTS, JOINT_INDEX, NUM_JOINTS } from '../src/characters/rig.ts';
import { assemble } from '../src/characters/build/assemble.ts';
import { generateAppearance } from '../src/characters/body/appearance.ts';
import { generateOutfit } from '../src/characters/wardrobe/outfit.ts';

const EVERYDAY = ['idle', 'idle_heat', 'walk_slow', 'walk', 'walk_brisk', 'talk', 'smoke', 'read', 'lean', 'hail', 'rubberneck', 'wave_off', 'queue', 'watch', 'walk_eat', 'walk_sip', 'walk_drunk', 'details', 'toss'];

test('everyday crowd clips stay within 30° of upright (hip to head)', async () => {
  await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const body = new BodyModel(rd('public/characters/body.bin'));
  const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
  const PEL = JOINT_INDEX.pelvis, HEAD = JOINT_INDEX.Head;
  const app = generateAppearance(4242, {});
  const outfit = generateOutfit(4242 ^ 0x5bd1e995, { sex: app.sex, age: app.age } as never);
  const restJoints = assemble(body, body.evaluate({ ...app.body, stature: app.stature }), app, outfit, 2, false, {}).joints;
  const restOff = new Float32Array(NUM_JOINTS * 3);
  for (let j = 0; j < NUM_JOINTS; j++) { const par = JOINTS[j].parent; for (let c = 0; c < 3; c++) restOff[j * 3 + c] = restJoints[j * 3 + c] - (par >= 0 ? restJoints[par * 3 + c] : 0); }
  // world positions of every joint (same chain walk as the baker's skinFrame)
  const fk = (q: Float32Array, pelvis: Float32Array) => {
    const wq = new Float32Array(NUM_JOINTS * 4), wp = new Float32Array(NUM_JOINTS * 3);
    for (let j = 0; j < NUM_JOINTS; j++) {
      const par = JOINTS[j].parent;
      const lx = j === 1 ? pelvis[0] : restOff[j * 3], ly = j === 1 ? pelvis[1] : restOff[j * 3 + 1], lz = j === 1 ? pelvis[2] : restOff[j * 3 + 2];
      const qx = q[j * 4], qy = q[j * 4 + 1], qz = q[j * 4 + 2], qw = q[j * 4 + 3];
      if (par < 0) { wq.set([qx, qy, qz, qw], j * 4); wp.set([lx, ly, lz], j * 3); continue; }
      const px = wq[par * 4], py = wq[par * 4 + 1], pz = wq[par * 4 + 2], pw = wq[par * 4 + 3];
      const tx = 2 * (py * lz - pz * ly), ty = 2 * (pz * lx - px * lz), tz = 2 * (px * ly - py * lx);
      wp[j * 3] = wp[par * 3] + lx + pw * tx + (py * tz - pz * ty);
      wp[j * 3 + 1] = wp[par * 3 + 1] + ly + pw * ty + (pz * tx - px * tz);
      wp[j * 3 + 2] = wp[par * 3 + 2] + lz + pw * tz + (px * ty - py * tx);
      wq[j * 4] = pw * qx + px * qw + py * qz - pz * qy; wq[j * 4 + 1] = pw * qy - px * qz + py * qw + pz * qx;
      wq[j * 4 + 2] = pw * qz + px * qy - py * qx + pz * qw; wq[j * 4 + 3] = pw * qw - px * qx - py * qy - pz * qz;
    }
    return wp;
  };
  const p = { stride: app.gait.stride, swing: app.gait.swing, bounce: app.gait.bounce, slump: app.slump, age: app.age, heat: 0.6, formal: !!outfit.tie, girth: 0 };
  const bad: string[] = [];
  for (const def of CROWD_SET) {
    if (!EVERYDAY.includes(def.name)) continue;
    const an = new Animator(lib, [restOff[3], restOff[4], restOff[5]], p); an.setRestJoints(restJoints);
    const dt = 1 / 60, speed = def.kind === 'move' ? def.speed! : 0;
    const step = () => { an.setLocomotion({ velocity: [0, 0, speed], grounded: true, heading: 0, mode: 'walk' }, dt); an.update(dt); };
    if (def.overlay) void an.play(def.overlay, { loop: true, blendIn: 0.01 }).catch(() => {});
    for (let i = 0; i < (def.kind === 'move' ? 120 : 30); i++) step();
    if (def.kind === 'action' && def.action) void an.play(def.action, { loop: true, blendIn: 0.01 }).catch(() => {});
    for (let i = 0; i < 20; i++) an.update(dt);
    let worst = 0;
    for (let i = 0; i < Math.round((def.seconds ?? 2) * 60); i++) {
      step();
      const wp = fk(an.pose.q, an.pose.pelvis);
      const dx = wp[HEAD * 3] - wp[PEL * 3], dy = wp[HEAD * 3 + 1] - wp[PEL * 3 + 1], dz = wp[HEAD * 3 + 2] - wp[PEL * 3 + 2];
      worst = Math.max(worst, (Math.atan2(Math.hypot(dx, dz), dy) * 180) / Math.PI);
    }
    if (worst > 30) bad.push(`${def.name} ${worst.toFixed(1)}°`);
  }
  assert.deepEqual(bad, [], `crowd clips tipped past 30°: ${bad.join(', ')}`);
});
