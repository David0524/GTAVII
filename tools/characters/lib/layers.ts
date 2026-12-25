/**
 * Layers of clothing in motion: for every drawn vertex of skin, shirt or trousers that another layer covers in the rest pose (a ray out
 * along its normal meets that layer within 4 cm), where it is against the very same spot of the cover once the body is posed. It counts as
 * through when it stands more than 3 mm outside. Used by layers.ts and tests/layers.test.ts.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { castBuild } from '../../../src/characters/cast';
import { BodyModel } from '../../../src/characters/body/BodyModel';
import { AnimLibrary } from '../../../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../../../src/characters/anim/authored';
import { Character } from '../../../src/characters/Character';
import { JOINT_INDEX as JI } from '../../../src/characters/rig';
import { formatReady } from '../../../src/characters/format';
import { KIND } from '../../../src/characters/build/MeshBuilder';
import { assemble } from '../../../src/characters/build/assemble';
import { loadGarmentData } from '../../../src/characters/build/rbGarment';
import { generateAppearance, dutyFit } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { kitFor } from '../../../src/characters/wardrobe/kits';
import { HEROES } from '../../../src/characters/heroes';

/** a cast member (char.gus_wilkie, char.carl_mayhew@act3) from the test page's sheets */
function castMember(w: string) {
  const [id, act] = w.split('@'), e = ['cast_principals', 'cast_secondary', 'cast_side'].flatMap((f) => JSON.parse(readFileSync(`src/characters/test/fixtures/${f}.json`, 'utf8')) as { id: string }[]).find((x) => x.id === id); if (!e) throw new Error(`${id}: not in the cast`);
  const b = castBuild(e as never); if (act) b.outfit = b.wardrobeSets![act](0); return b;
}
let body: BodyModel, lib: AnimLibrary; const kits = new Map<string, Awaited<ReturnType<typeof loadGarmentData>>>();
const NAME: Record<number, string> = { 0: 'skin', 1: 'shirt', 2: 'trousers', 3: 'jacket' };
export async function init(fs: { readFileSync(f: string): Buffer }) {
  if (body) return; THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  body = new BodyModel(rd('public/characters/body.bin')); lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
}
export interface Through { pose: string; pair: string; n: number; worst: number; y: number; /** where at rest, and the bone it hangs on */ at?: number[]; joint?: number }
/** seed: a street person; or a lead's name */
export async function layers(who: number | string, lod = 1): Promise<{ who: string; covered: number; out: Through[] }> {
  let a, o, kc: { id: string; keep: number[]; style: object } | null;
  if (typeof who === 'string') { const b = HEROES[who]?.() ?? castMember(who); a = b.appearance; o = b.outfit; kc = o.modelled ? { id: o.modelled.id, keep: o.modelled.keep ?? [], style: o.modelled.style ?? {} } : null; }
  else { const a0 = generateAppearance(who); o = generateOutfit(who ^ 0x5bd1e995, { sex: a0.sex, age: a0.age }); a = dutyFit(a0, o.uniform); kc = kitFor(o, a.sex, who) as never; }
  if (kc && !kits.has(kc.id)) kits.set(kc.id, await loadGarmentData('public/characters/rbg/', kc.id));
  const asm = assemble(body, body.evaluate({ ...a.body, stature: a.stature }), a, o, lod, false, { ...(kc ? { kit: { g: kits.get(kc.id)!, lod, keep: kc.keep, style: kc.style, colour: () => null } } : {}), noStrands: true } as never), M = asm.main as unknown as { position: Float32Array; normal: Float32Array; index: ArrayLike<number>; m1: Float32Array; slot: ArrayLike<number>; skinIndex: ArrayLike<number>; skinWeight: ArrayLike<number>; vertexCount: number };
  const P = M.position, N = M.normal, I = M.index, n = M.vertexCount, layer = new Int8Array(n).fill(-1), cell = 0.05;
  const headY = asm.joints[1] * 0 + a.stature * 0.8;
  for (let v = 0; v < n; v++) { const k = Math.round(M.m1[v * 4]); if (k === KIND.skin) layer[v] = 0; else if (k === KIND.cloth && M.slot[v] >= 1 && M.slot[v] <= 3) layer[v] = M.slot[v]; }
  const grid = new Map<string, number[]>(), used = new Set<number>();
  for (let i = 0; i < I.length; i += 3) {
    const l = layer[I[i]]; if (l < 0) continue; for (let c = 0; c < 3; c++) used.add(I[i + c]); if (l === 0) continue;
    const lo = [0, 1, 2].map((c) => Math.floor(Math.min(P[I[i] * 3 + c], P[I[i + 1] * 3 + c], P[I[i + 2] * 3 + c]) / cell)), hi = [0, 1, 2].map((c) => Math.floor(Math.max(P[I[i] * 3 + c], P[I[i + 1] * 3 + c], P[I[i + 2] * 3 + c]) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = `${x},${y},${z}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  }
  // (the armpits: skin and cloth fold together there between arm and ribs, out of sight)
  const pits = [JI.upperarm_l, JI.upperarm_r].map((j) => [asm.joints[j * 3], asm.joints[j * 3 + 1] + asm.lift - 0.06, asm.joints[j * 3 + 2]]);
  const hipY = asm.joints[JI.thigh_l * 3 + 1] + asm.lift;
  const cov: { v: number; i: number; u: number; w: number; out: number }[] = [];
  for (const v of used) {
    if (P[v * 3 + 1] > headY || (layer[v] === 0 && pits.some((q) => Math.hypot(P[v * 3] - q[0], P[v * 3 + 1] - q[1], P[v * 3 + 2] - q[2]) < 0.13))) continue; const O = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], D = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]; let best = 0.04, hit: (typeof cov)[number] | null = null; const seen = new Set<number>();
    for (let t = 0; t <= 0.04; t += 0.02) for (const i of grid.get([0, 1, 2].map((c) => Math.floor((O[c] + D[c] * t) / cell)).join()) ?? []) {
      if (seen.has(i) || layer[I[i]] === layer[v]) continue; seen.add(i); const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3;
      if (N[A] * D[0] + N[A + 1] * D[1] + N[A + 2] * D[2] < 0.3) continue; // (its lining)
      const e1 = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], e2 = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]], p = [D[1] * e2[2] - D[2] * e2[1], D[2] * e2[0] - D[0] * e2[2], D[0] * e2[1] - D[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-14) continue;
      const s = [O[0] - P[A], O[1] - P[A + 1], O[2] - P[A + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) continue;
      const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
      const d = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (d > 0 && d < best) { best = d; const f = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; hit = { v, i, u, w, out: Math.sign(f[0] * D[0] + f[1] * D[1] + f[2] * D[2]) || 1 }; /* (which way the triangle's winding faces: turned-in edges are reversed) */ }
    }
    // (a leg under a swinging skirt has no spot of its own on it: the hem goes one way, the shin the other, and the distance to that spot says
    // nothing. Legs through skirts are tests/walk-gait.test.ts, ray by ray over a stride: tools/characters/skirt-poke.ts)
    if (hit && layer[v] === 0 && o.bottom.kind === 'skirt' && P[v * 3 + 1] < hipY) hit = null;
    if (hit) cov.push(hit);
  }
  const c = new Character(body, lib, (typeof who === 'string' ? { seed: 1, ...(HEROES[who] ? { hero: who } : {}) } : { seed: who }) as never, { lod: 3, ...(typeof who === 'string' ? { build: HEROES[who]?.() ?? castMember(who) } : {}) } as never), bones = (c as unknown as { bones: THREE.Bone[] }).bones, out: Through[] = [];
  const Q = new Float32Array(n * 3), pose = (name: string) => {
    c.object.updateMatrixWorld(true); const m = bones.map((b, j) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, new THREE.Matrix4().makeTranslation(-asm.joints[j * 3], -asm.joints[j * 3 + 1] - asm.lift, -asm.joints[j * 3 + 2])).elements), done = new Uint8Array(n);
    const at = (v: number) => { if (done[v]) return; done[v] = 1; for (let r = 0; r < 3; r++) { let s = 0; for (let q = 0; q < 4; q++) { const w = M.skinWeight[v * 4 + q], e = m[M.skinIndex[v * 4 + q]]; if (w && e) s += w * (e[r] * P[v * 3] + e[4 + r] * P[v * 3 + 1] + e[8 + r] * P[v * 3 + 2] + e[12 + r]); } Q[v * 3 + r] = s; } };
    const by = new Map<string, Through>();
    for (const h of cov) {
      const A = I[h.i], B = I[h.i + 1], C = I[h.i + 2]; at(h.v); at(A); at(B); at(C); const e1 = [0, 1, 2].map((k) => Q[B * 3 + k] - Q[A * 3 + k]), e2 = [0, 1, 2].map((k) => Q[C * 3 + k] - Q[A * 3 + k]);
      const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...g) || 1, d = [0, 1, 2].reduce((s, k) => s + (Q[h.v * 3 + k] - (Q[A * 3 + k] + e1[k] * h.u + e2[k] * h.w)) * g[k] / l, 0) * h.out;
      if (d < 0.003) continue; const pair = `${NAME[layer[h.v]]} through ${NAME[layer[A]]}`, x = by.get(pair) ?? { pose: name, pair, n: 0, worst: 0, y: 0 }; x.n++; if (d > x.worst) { x.worst = d; x.y = P[h.v * 3 + 1]; x.at = [P[h.v * 3], P[h.v * 3 + 1], P[h.v * 3 + 2]].map((q) => +q.toFixed(3)); x.joint = M.skinIndex[h.v * 4] as number; } by.set(pair, x);
    }
    out.push(...by.values());
  };
  const go = (v: number, k: number) => { for (let i = 0; i < k; i++) { c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); } };
  go(0, 60); pose('standing'); go(1.35, 90); for (let i = 0; i < 6; i++) { go(1.35, 9); pose('walking'); }
  go(0, 40); void c.play('Sitting_Idle_Loop', { loop: true, blendIn: 0.05 } as never).catch(() => undefined); go(0, 50); pose('seated'); c.dispose();
  return { who: typeof who === 'string' ? who : `seed ${who}, ${a.sex < 0.5 ? 'woman' : 'man'} ${a.age}${kc ? `, ${kc.id}` : ', own pieces'}`, covered: cov.length, out };
}
