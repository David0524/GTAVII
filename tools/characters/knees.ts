/**
 * Walk knee check (see posture.ts): trunk pitch (pelvis → neck_01 vs vertical, + = leaning forward, degrees)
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
import { formatReady } from '../../src/characters/format.ts';
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const deg = (r: number) => (r * 180) / Math.PI;

// (a) source: Quaternius GLB, node world matrices per frame
function sourceK(clip: string) {
  const glb = readGlb(fs.readFileSync(path.join(RAW, 'UAL1_Standard.glb')));
  const nodes = glb.json.nodes.map((n: any) => { const o = new THREE.Object3D(); o.name = n.name; if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
  glb.json.nodes.forEach((n: any, i: number) => (n.children || []).forEach((c: number) => nodes[i].add(nodes[c])));
  const anim = glb.json.animations.find((a: any) => a.name === clip);
  const acc = (i: number) => { const a = glb.json.accessors[i], bv = glb.json.bufferViews[a.bufferView]; const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type as string]!; return new Float32Array(glb.bin.buffer, glb.bin.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * n); };
  const dur = Math.max(...anim.samplers.map((s: any) => glb.json.accessors[s.input].max[0]));
  const byName = new Map(nodes.map((o: THREE.Object3D, i: number) => [o.name, i]));
  const out: number[][] = [];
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
    const knee = (s: string) => deg(P(`thigh_${s}`).sub(P(`calf_${s}`)).angleTo(P(`foot_${s}`).sub(P(`calf_${s}`))));
    const ground = Math.min(P('foot_l').y, P('foot_r').y), leg = P('thigh_l').distanceTo(P('calf_l')) + P('calf_l').distanceTo(P('foot_l'));
    out.push([180 - knee('l'), 180 - knee('r'), (P('thigh_l').y - ground) / leg]);
  }
  return out;
}

function liveK(hero: string | null, v: number) {
  const build = hero ? HEROES[hero]() : undefined;
  const ch = new Character(body, lib, { seed: 7, hero: hero ?? undefined }, { lod: 3, build });
  const out: number[][] = [];
  for (let f = 0; f < 240; f++) {
    ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60);
    if (f < 120 || f % 3) continue;
    const P = (n: string) => ch.jointWorld(n);
    const knee = (s: string) => deg(P(`thigh_${s}`).sub(P(`calf_${s}`)).angleTo(P(`foot_${s}`).sub(P(`calf_${s}`))));
    const ground = Math.min(P('foot_l').y, P('foot_r').y), leg = P('thigh_l').distanceTo(P('calf_l')) + P('calf_l').distanceTo(P('foot_l'));
    out.push([180 - knee('l'), 180 - knee('r'), (P('thigh_l').y - ground) / leg]);
  }
  return out;
}
// knee flexion (0 = straight): the straighter leg each frame (stance) and the bent one (swing); hip height / leg length
const kst = (a: number[][]) => { const st = a.map((x) => Math.min(x[0], x[1])), sw = a.map((x) => Math.max(x[0], x[1])), h = a.map((x) => x[2]);
  const m = (q: number[]) => (q.reduce((s, x) => s + x, 0) / q.length).toFixed(1);
  return `stance knee mean ${m(st)}° min ${Math.min(...st).toFixed(1)}° | swing knee max ${Math.max(...sw).toFixed(1)}° | hip/leg mean ${(h.reduce((s, x) => s + x, 0) / h.length).toFixed(3)} min ${Math.min(...h).toFixed(3)}`; };
console.log('source Walk_Loop        ', kst(sourceK('Walk_Loop')));
console.log('source Walk_Formal_Loop ', kst(sourceK('Walk_Formal_Loop')));
for (const [h, v] of [[null, 1.4], ['char.teddy_arce', 1.4], ['char.delphine_moore', 1.4], ['char.nick_varelas', 1.4], [null, 0]] as const) console.log(`live ${(h ?? 'ped seed 7').padEnd(20)} v=${v}`, kst(liveK(h, v)));
{ // where the drop comes from: footIK's pelvisDrop and the animator's pelvis
  const ch = new Character(body, lib, { seed: 7 }, { lod: 3 });
  const d: number[] = [], ap: number[] = [];
  for (let f = 0; f < 240; f++) { ch.setLocomotion({ velocity: [0, 0, 1.4], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); if (f >= 120) { d.push((ch as any).pelvisDrop); ap.push(ch.animator.pose.pelvis[1]); } }
  console.log('pelvisDrop mean', (d.reduce((s, x) => s + x, 0) / d.length).toFixed(4), 'min', Math.min(...d).toFixed(4), '| animator pelvis y mean', (ap.reduce((s, x) => s + x, 0) / ap.length).toFixed(4), 'rest', (ch as any).restPelvis[1].toFixed(4));
}
