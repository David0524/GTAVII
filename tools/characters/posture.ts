/**
 * Locomotion posture check: trunk pitch (pelvis → neck_01 vs vertical, + = leaning forward, degrees)
 * and head pitch over a walk / run cycle, measured (a) in the Quaternius source clip (bind-space
 * world joints, no retarget), (b) in our retargeted clip sampled raw from anims.bin, and (c) on a
 * live Character with every runtime layer (gait, slump, procedural lean, foot IK).
 *   npx tsx tools/characters/posture.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../../src/characters/anim/authored.ts';
import { Character } from '../../src/characters/Character.ts';
import { HEROES } from '../../src/characters/heroes.ts';
import { readGlb } from './lib/io.ts';
import { RAW } from './sources.ts';
import { formatReady, readContainer } from '../../src/characters/format.ts';
import { JOINTS, JOINT_INDEX as JIx } from '../../src/characters/rig.ts';
import { Pose } from '../../src/characters/anim/AnimLibrary.ts';
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const deg = (r: number) => (r * 180) / Math.PI;
const pitch = (a: THREE.Vector3, b: THREE.Vector3, fwd: THREE.Vector3) => { const d = b.clone().sub(a); const f = d.dot(fwd); return deg(Math.atan2(f, d.y)); };

// (a) source: Quaternius GLB, node world matrices per frame
function source(clip: string) {
  const glb = readGlb(fs.readFileSync(path.join(RAW, 'UAL1_Standard.glb')));
  const nodes = glb.json.nodes.map((n: any) => { const o = new THREE.Object3D(); o.name = n.name; if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
  glb.json.nodes.forEach((n: any, i: number) => (n.children || []).forEach((c: number) => nodes[i].add(nodes[c])));
  const anim = glb.json.animations.find((a: any) => a.name === clip);
  const acc = (i: number) => { const a = glb.json.accessors[i], bv = glb.json.bufferViews[a.bufferView]; const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type as string]!; return new Float32Array(glb.bin.buffer, glb.bin.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * n); };
  const dur = Math.max(...anim.samplers.map((s: any) => glb.json.accessors[s.input].max[0]));
  const byName = new Map(nodes.map((o: THREE.Object3D, i: number) => [o.name, i]));
  const out: number[] = [];
  for (let f = 0; f < 30; f++) {
    const t = (f / 30) * dur;
    for (const ch of anim.channels) {
      const s = anim.samplers[ch.sampler], T = acc(s.input), V = acc(s.output), k = ch.target.path === 'rotation' ? 4 : 3;
      let i = 0; while (i < T.length - 2 && T[i + 1] < t) i++; const u = Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i] || 1)));
      const o = nodes[ch.target.node];
      if (k === 4) { const a = new THREE.Quaternion().fromArray(V, i * 4), b = new THREE.Quaternion().fromArray(V, (i + 1) * 4); o.quaternion.copy(a.slerp(b, u)); }
      else if (ch.target.path === 'translation') o.position.fromArray(V, i * 3).lerp(new THREE.Vector3().fromArray(V, (i + 1) * 3), u);
    }
    nodes.filter((o: THREE.Object3D) => !o.parent).forEach((r: THREE.Object3D) => r.updateMatrixWorld(true));
    const P = (n: string) => new THREE.Vector3().setFromMatrixPosition(nodes[byName.get(n) as number].matrixWorld);
    out.push(pitch(P('pelvis'), P('neck_01'), new THREE.Vector3(0, 0, 1)));
  }
  return out;
}
// (b)/(c): a live character (all runtime layers), and the same with the procedural layers off where possible
function live(hero: string | null, v: number) {
  const build = hero ? HEROES[hero]() : undefined;
  const ch = new Character(body, lib, { seed: 7, hero: hero ?? undefined }, { lod: 3, build });
  const out: number[] = [], head: number[] = [];
  for (let f = 0; f < 240; f++) {
    ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60);
    if (f < 120 || f % 4) continue;
    out.push(pitch(ch.jointWorld('pelvis'), ch.jointWorld('neck_01'), new THREE.Vector3(0, 0, 1)));
    head.push(pitch(ch.jointWorld('neck_01'), ch.jointWorld('Head'), new THREE.Vector3(0, 0, 1)));
  }
  return { trunk: out, head };
}
const stat = (a: number[]) => `mean ${(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1)}° [${Math.min(...a).toFixed(1)}, ${Math.max(...a).toFixed(1)}]`;
console.log('source Walk_Loop   trunk', stat(source('Walk_Loop')));
console.log('source Jog_Fwd     trunk', stat(source('Jog_Fwd_Loop')));
console.log('source Sprint      trunk', stat(source('Sprint_Loop')));
console.log('source Idle        trunk', stat(source('Idle_Loop')));
for (const [h, v] of [[null, 0], [null, 1.4], [null, 3.5], [null, 6], ['char.teddy_arce', 1.4], ['char.teddy_arce', 3.5], ['char.delphine_moore', 1.4], ['char.nick_varelas', 1.4], ['char.nick_varelas', 3.5]] as const) {
  const r = live(h, v); console.log(`live ${(h ?? 'ped seed 7').padEnd(20)} v=${v}  trunk ${stat(r.trunk)}  head ${stat(r.head)}`);
}

// (b) the raw retargeted clip on our rest skeleton (no runtime layers): FK from local rotations
const restJ = (readContainer(rd('public/characters/body.bin')).meta.restJoints as number[][]).map((p) => new THREE.Vector3(...p));
function raw(clip: string) {
  const ci = lib.get(clip), info = (lib as any).clips[ci].info, out: number[] = [];
  for (let f = 0; f < 30; f++) {
    const pose = new Pose(); pose.q.fill(0);
    lib.accumulate(ci, (f / 30) * info.duration, 1, pose);
    const W: THREE.Quaternion[] = [], P: THREE.Vector3[] = [];
    JOINTS.forEach((j, i) => {
      const q = new THREE.Quaternion(pose.q[i * 4], pose.q[i * 4 + 1], pose.q[i * 4 + 2], pose.q[i * 4 + 3]).normalize();
      if (j.parent < 0) { W[i] = q; P[i] = restJ[i].clone(); return; }
      W[i] = W[j.parent].clone().multiply(q);
      P[i] = P[j.parent].clone().add(restJ[i].clone().sub(restJ[j.parent]).applyQuaternion(W[j.parent]));
    });
    out.push(pitch(P[JIx.pelvis], P[JIx.neck_01], new THREE.Vector3(0, 0, 1)));
  }
  return out;
}
console.log('rest pose          trunk', pitch(restJ[JIx.pelvis], restJ[JIx.neck_01], new THREE.Vector3(0, 0, 1)).toFixed(1) + '°');
for (const c of ['Idle_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop']) console.log('retargeted', c.padEnd(18), 'trunk', stat(raw(c)));

// rest-relative: each skeleton's own bind trunk angle, so the numbers compare posture, not proportions
{
  const glb = readGlb(fs.readFileSync(path.join(RAW, 'UAL1_Standard.glb')));
  const skin = glb.json.skins[0], names = skin.joints.map((i: number) => glb.json.nodes[i].name);
  const a = glb.json.accessors[skin.inverseBindMatrices], bv = glb.json.bufferViews[a.bufferView];
  const ibm = new Float32Array(glb.bin.buffer, glb.bin.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * 16);
  const bp = (n: string) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(ibm, names.indexOf(n) * 16).invert());
  console.log('source bind trunk', pitch(bp('pelvis'), bp('neck_01'), new THREE.Vector3(0, 0, 1)).toFixed(1) + '°');
  for (const h of [null, 'char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) {
    const ch = new Character(body, lib, { seed: 7, hero: h ?? undefined }, { lod: 3, build: h ? HEROES[h]() : undefined });
    const J = (ch as any).asm.joints as Float32Array, v = (j: number) => new THREE.Vector3(J[j * 3], J[j * 3 + 1], J[j * 3 + 2]);
    console.log(`bind trunk ${(h ?? 'ped seed 7').padEnd(20)}`, pitch(v(JIx.pelvis), v(JIx.neck_01), new THREE.Vector3(0, 0, 1)).toFixed(1) + '°');
  }
}
