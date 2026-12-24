/**
 * Standing turns: do the feet step, or pivot and skate? A character standing still is turned ±90° and ±180° with its heading
 * rate-limited the way sim drives peds (sim 8a0cfffa: at most 7 rad/s; also 2 and 4 rad/s), and per foot we measure:
 *   - steps: lift-offs (a foot is down while its heel (ankle) is within 2.5 cm and its ball within 2 cm of their settled heights);
 *   - plantSlide: the worst XZ drift of a foot over a stretch it is down (cm), i.e. skating;
 *   - plantSpin: the worst change of a foot's world yaw over a stretch it is down (deg), i.e. pivoting on the spot;
 *   - twist: the worst angle between a foot's yaw and the pelvis's (deg), i.e. a leg wrung round;
 *   - endErr: each foot's yaw against the final heading 0.6 s after the turn (deg), i.e. feet left behind;
 *   - cross: the least side-to-side gap between the ankles across the hips' line (cm; < 0: the legs crossed).
 *   npx tsx tools/characters/turn-feet.ts [--json] [--hero char.teddy_arce]
 */
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../../src/characters/anim/authored.ts';
import { Character } from '../../src/characters/Character.ts';
import { HEROES } from '../../src/characters/heroes.ts';
import { formatReady } from '../../src/characters/format.ts';
import { JOINT_INDEX as JI } from '../../src/characters/rig.ts';
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const args = process.argv.slice(2), hero = args.includes('--hero') ? args[args.indexOf('--hero') + 1] : 'char.teddy_arce';
const DT = 1 / 60;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const D = 180 / Math.PI;

export interface TurnRow { turn: number; rate: number; steps: { l: number; r: number }; plantSlide: number; plantSpin: number; twist: number; endErr: number; cross: number }
const rows: TurnRow[] = [];
const ch = new Character(body, lib, { seed: 7, hero }, { lod: 3, build: HEROES[hero]() });
ch.setGround(() => ({ y: 0 }));
const bone = (n: string) => (ch as unknown as { bones: THREE.Bone[] }).bones[(JI as Record<string, number>)[n]];
const wp = (n: string, v = new THREE.Vector3()) => bone(n).getWorldPosition(v);
const footYaw = (s: 'l' | 'r') => { const f = wp('foot_' + s), b = wp('ball_' + s); return Math.atan2(b.x - f.x, b.z - f.z); };
const pelvisYaw = () => { const l = wp('thigh_l'), r = wp('thigh_r'); return Math.atan2(l.z - r.z, -(l.x - r.x)) ; };
// each turn from four phases of the idle (its weight shift moves the feet; Animator starts it at a random time): the worst kept
for (const turnDeg of [90, -90, 180, -180]) for (const rate of [2, 4, 7]) for (const phase of [0, 2.5, 5, 7.5]) {
  // settle facing 0
  ch.object.position.set(0, 0, 0); (ch as unknown as { yaw: number }).yaw = 0; ch.resetFootLocks();
  (ch.animator as unknown as { time: number }).time = phase;
  let heading = 0;
  for (let f = 0; f < 90; f++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(DT); }
  ch.object.updateMatrixWorld(true);
  // yaws relative to the settled stance (the rest pose's feet toe out a little; the thigh line is sideways)
  const off = { l: footYaw('l'), r: footYaw('r'), p: pelvisYaw() };
  const rest = { l: { a: wp('foot_l').y, b: wp('ball_l').y }, r: { a: wp('foot_r').y, b: wp('ball_r').y } };
  const target = turnDeg / D;
  const st = { l: { down: true, at: wp('ball_l'), yaw: footYaw('l'), steps: 0 }, r: { down: true, at: wp('ball_r'), yaw: footYaw('r'), steps: 0 } };
  let plantSlide = 0, plantSpin = 0, twist = 0, cross = 1;
  const turnFrames = Math.ceil(Math.abs(target) / rate / DT) + Math.round(0.6 / DT);
  for (let f = 0; f < turnFrames; f++) {
    // sim: the heading moves toward the target at most `rate` rad/s
    const rem = target - heading; heading += Math.sign(rem) * Math.min(Math.abs(rem), rate * DT);
    ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading, mode: 'walk' }); ch.update(DT);
    ch.object.updateMatrixWorld(true);
    const py = pelvisYaw() - off.p;
    { const tl = wp('thigh_l'), tr = wp('thigh_r'), al = wp('foot_l'), ar = wp('foot_r'), sx = tl.x - tr.x, sz = tl.z - tr.z, sl = Math.hypot(sx, sz);
      cross = Math.min(cross, ((al.x - ar.x) * sx + (al.z - ar.z) * sz) / sl); }
    for (const s of ['l', 'r'] as const) {
      const b = wp('ball_' + s), S = st[s];
      const down = wp('foot_' + s).y < rest[s].a + 0.025 && b.y < rest[s].b + 0.02;
      if (S.down && !down) S.steps++;
      if (down && !S.down) { S.at = b.clone(); S.yaw = footYaw(s); }
      if (down && S.down) { const sl = Math.hypot(b.x - S.at.x, b.z - S.at.z) * 100; if (process.env.TF_DBG && sl > plantSlide + 0.5) console.log('DBG', turnDeg, rate, phase, s, f, sl.toFixed(1), (ch as any).footLock[s].step ? 'stepping t=' + (ch as any).footLock[s].step.t.toFixed(2) : 'planted', 'heel', (wp('foot_' + s).y - rest[s].a).toFixed(3), 'ball', (b.y - rest[s].b).toFixed(3)); plantSlide = Math.max(plantSlide, sl); plantSpin = Math.max(plantSpin, Math.abs(wrap(footYaw(s) - S.yaw)) * D); }
      S.down = down;
      twist = Math.max(twist, Math.abs(wrap(footYaw(s) - off[s] - py)) * D);
    }
  }
  const endErr = Math.max(...(['l', 'r'] as const).map((s) => Math.abs(wrap(footYaw(s) - off[s] - target)) * D));
  const row: TurnRow = { turn: turnDeg, rate, steps: { l: st.l.steps, r: st.r.steps }, plantSlide: +plantSlide.toFixed(1), plantSpin: +plantSpin.toFixed(1), twist: +twist.toFixed(1), endErr: +endErr.toFixed(1), cross: +(cross * 100).toFixed(1) };
  const prev = rows.find((r) => r.turn === turnDeg && r.rate === rate);
  if (!prev) rows.push(row);
  else { // worst of the phases
    if (row.steps.l + row.steps.r < prev.steps.l + prev.steps.r) prev.steps = row.steps;
    prev.plantSlide = Math.max(prev.plantSlide, row.plantSlide); prev.plantSpin = Math.max(prev.plantSpin, row.plantSpin);
    prev.twist = Math.max(prev.twist, row.twist); prev.endErr = Math.max(prev.endErr, row.endErr); prev.cross = Math.min(prev.cross, row.cross);
  }
}
// controls: 10 s standing on each idle with no turn (no steps wanted: idle sway is not a reason to step); a walk then a stop
const still: Record<string, number> = {};
for (const idle of ['idle_relaxed', 'idle_heat', 'idle_pockets', 'idle_hands_behind']) {
  if (!lib.get(idle)) continue;
  ch.animator.setIdle(idle); ch.object.position.set(0, 0, 0); (ch as unknown as { yaw: number }).yaw = 0; ch.resetFootLocks();
  for (let f = 0; f < 60; f++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(DT); }
  let n = 0; ch.on('footstep', () => n++);
  const before = n;
  for (let f = 0; f < 600; f++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(DT); }
  still[idle] = n - before;
}
ch.animator.setIdle('idle_relaxed');
if (args.includes('--json')) console.log(JSON.stringify({ hero, rows, still }));
else console.log('steps while standing 10 s per idle (no turn):', JSON.stringify(still));
if (!args.includes('--json')) for (const r of rows) console.log(`turn ${String(r.turn).padStart(4)}° at ${r.rate} rad/s: steps L${r.steps.l} R${r.steps.r}  plant slide ${r.plantSlide} cm  plant spin ${r.plantSpin}°  twist ${r.twist}°  end err ${r.endErr}°  ankle gap ${r.cross} cm`);
