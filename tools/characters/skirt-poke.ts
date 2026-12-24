/**
 * Legs through skirts, over the crowd (oversight on board 163): crowd women in skirts and dresses, built as the crowd builds
 * them (kits or our pieces, merged into the body mesh), walked through one stride. A leg vertex pokes when the skirt lies
 * behind it (up to 45 mm into the leg: further is the far side of the hem) and none lies in front. Near ring: a Character at LOD 1; mid ring: the LOD 2 template on its baked
 * atlas frames.
 *   npx tsx tools/characters/skirt-poke.ts [--n 24] [--speed 1.3] [--json out.json] [--old]
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
if (args.includes('--old')) (globalThis as { location?: unknown }).location = { search: '?oldskirt' };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts');
const { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts');
const { formatReady } = await import('../../src/characters/format.ts'), { loadGarmentData } = await import('../../src/characters/build/rbGarment.ts');
const { generateAppearance, dutyFit } = await import('../../src/characters/body/appearance.ts'), { generateOutfit } = await import('../../src/characters/wardrobe/outfit.ts');
const { kitFor } = await import('../../src/characters/wardrobe/kits.ts'), { assemble } = await import('../../src/characters/build/assemble.ts');
const { computeTemplate } = await import('../../src/characters/crowd/templateBuild.ts'), { CROWD_INDEX, NB } = await import('../../src/characters/crowd/bake.ts');
const { crowdJoint, JOINT_INDEX: JI } = await import('../../src/characters/rig.ts'), { KIND } = await import('../../src/characters/build/MeshBuilder.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const N = +opt('n', '24'), V = +opt('speed', '1.3'), PH = 12, DT = 1 / 60;
const kits = new Map<string, Awaited<ReturnType<typeof loadGarmentData>>>();
type Main = Awaited<ReturnType<typeof computeTemplate>>['lods'][0]['main'];

/** worst phase: poking share of the drawn leg vertices above the hem (%), and the deepest poke (mm) */
function poke(main: Main, hipY: number, frames: ((v: number, o: number[]) => void)[]) {
  const n = main.vertexCount, P = main.position, kind = (v: number) => main.m1[v * 4], leg: number[] = [], tri: number[] = [];
  const cloth = (v: number) => kind(v) === KIND.cloth && P[v * 3 + 1] < hipY + 0.02 && main.slot[v] >= 1 && main.slot[v] <= 3; // (not her socks)
  let hem = 9; for (let i = 0; i < main.index.length; i += 3) { const a = main.index[i], b = main.index[i + 1], c = main.index[i + 2]; if (cloth(a) && cloth(b) && cloth(c)) { tri.push(a, b, c); hem = Math.min(hem, P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]); } }
  const drawn = new Set(main.index);
  for (const v of drawn) if ((kind(v) === KIND.skin || kind(v) === KIND.hosiery) && P[v * 3 + 1] < hipY && P[v * 3 + 1] > hem - 0.06 && Math.abs(P[v * 3]) < 0.3) leg.push(v);
  const armless = leg.filter((v) => { for (let c = 0; c < 4; c++) { const j = main.skinIndex[v * 4 + c]; if (main.skinWeight[v * 4 + c] > 0.3 && [JI.thigh_l, JI.thigh_r, JI.calf_l, JI.calf_r, JI.pelvis].includes(j)) return true; } return false; });
  const step = Math.max(1, Math.floor(armless.length / 500)), pts = armless.filter((_, i) => i % step === 0);
  const dbg: number[][] = [];
  let worst = 0, deep = 0, visFrames = 0; const Q = new Float32Array(n * 3), o = [0, 0, 0], need = new Set([...tri, ...pts]);
  // leg normals after skinning: from the triangles would need the leg's faces; the rest normal turned by the same skin
  for (const f of frames) {
    for (const v of need) { f(v, o); Q[v * 3] = o[0]; Q[v * 3 + 1] = o[1]; Q[v * 3 + 2] = o[2]; }
    let c = 0; let zc = 0; if (process.env.DBG) { let q = 0; for (const v of tri) { zc += Q[v * 3 + 2]; q++; } zc /= q; }
    for (const v of pts) {
      const base = [Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]], sv = [main.position[v * 3], main.position[v * 3 + 1], main.position[v * 3 + 2]];
      for (let k = 0; k < 3; k++) main.position[v * 3 + k] += main.normal[v * 3 + k] * 0.01; f(v, o); for (let k = 0; k < 3; k++) main.position[v * 3 + k] = sv[k];
      const D = [(o[0] - base[0]) * 100, (o[1] - base[1]) * 100, (o[2] - base[2]) * 100]; let front = false, back = Infinity;
      for (let i = 0; i < tri.length && !front; i += 3) {
        const a = tri[i] * 3, b = tri[i + 1] * 3, d = tri[i + 2] * 3, e1x = Q[b] - Q[a], e1y = Q[b + 1] - Q[a + 1], e1z = Q[b + 2] - Q[a + 2], e2x = Q[d] - Q[a], e2y = Q[d + 1] - Q[a + 1], e2z = Q[d + 2] - Q[a + 2];
        const px = D[1] * e2z - D[2] * e2y, py = D[2] * e2x - D[0] * e2z, pz = D[0] * e2y - D[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue;
        const tx = base[0] - Q[a], ty = base[1] - Q[a + 1], tz = base[2] - Q[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (D[0] * qx + D[1] * qy + D[2] * qz) / det; if (w < 0 || u + w > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > -0.0005 && t < 0.35) front = true; else if (t < 0 && t > -0.045) back = Math.min(back, -t);
      }
      if (!front && back < 0.045) { c++; deep = Math.max(deep, back * 1000); if (process.env.DBG) dbg.push([frames.indexOf(f), P[v * 3 + 1] - hem, base[1], Math.atan2(base[0], base[2] - zc) * 57.3, Math.hypot(base[0], base[2] - zc), back * 1000, P[v * 3], Math.hypot(P[v * 3], P[v * 3 + 2])]); }
    }
    worst = Math.max(worst, c / Math.max(1, pts.length)); if (c / Math.max(1, pts.length) > 0.01) visFrames++;
  }
  if (process.env.DBG) { console.log('hem', hem.toFixed(3), 'hip', hipY.toFixed(3), 'legs', pts.length, 'top of drawn leg', Math.max(...pts.map((v) => P[v * 3 + 1])).toFixed(3)); console.log('phase above-hem y-now angle radius depth restx restr'); for (const d of dbg.filter((_, i) => i % Math.ceil(dbg.length / 28) === 0)) console.log(d.map((x) => x.toFixed(3)).join(' ')); }
  return { pts: Math.round(worst * pts.length), share: +(worst * 100).toFixed(1), mm: +deep.toFixed(0), frames: visFrames };
}

const rows: { seed: number; kit: string; hem: string; near: ReturnType<typeof poke>; mid: ReturnType<typeof poke> }[] = []; let women = 0, skirted = 0;
for (let seed = 1; rows.length < N; seed++) {
  const app0 = generateAppearance(seed), outfit = generateOutfit(seed ^ 0x5bd1e995, { sex: app0.sex, age: app0.age }); if (app0.sex >= 0.5) continue; women++;
  if (outfit.bottom.kind !== 'skirt') continue; skirted++;
  const appearance = dutyFit(app0, outfit.uniform), kc = kitFor(outfit, appearance.sex, seed);
  if (kc && !kits.has(kc.id)) kits.set(kc.id, await loadGarmentData('public/characters/rbg/', kc.id));
  const shape = body.evaluate({ ...appearance.body, stature: appearance.stature }), hipY = (shape.joints[JI.thigh_l * 3 + 1] + shape.joints[JI.thigh_r * 3 + 1]) / 2;
  if (opt('kit', '') && kc?.id !== opt('kit', '')) continue;
  const kit = kc ? { kit: { g: kits.get(kc.id)!, lod: 1, keep: kc.keep, style: kc.style, colour: () => null } } : {};
  const asm = assemble(body, shape, appearance, outfit, 1, false, { ...kit, noStrands: true } as never);
  const mainN = asm.main; // (its index is the one drawn: rigSkirt drops covered skin) // (the Character drops its reference once built)
  const ch = new Character(body, lib, { seed }, { lod: 1, prebuilt: asm, appearance, outfit } as never); ch.setGround(() => ({ y: 0 }));
  const frames: Parameters<typeof poke>[2] = [], vec = new THREE.Vector3(), walk = (t: number) => { for (let i = 0; i < t; i++) { ch.object.position.z += V * DT; ch.setLocomotion({ velocity: [0, 0, V], grounded: true, heading: 0, mode: 'walk' }); ch.update(DT); } };
  walk(120); const m = (ch as unknown as { meshes: InstanceType<typeof THREE.SkinnedMesh>[] }).meshes[0], skel = m.skeleton;
  // the mesh's own skin attributes (skirt bones included), its matrices kept per phase
  const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
  for (let p = 0; p < PH; p++) {
    walk(6); ch.object.updateMatrixWorld(true); const M = skel.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, skel.boneInverses[i]));
    frames.push((v, o) => { const x = mainN.position[v * 3], y = mainN.position[v * 3 + 1], z = mainN.position[v * 3 + 2]; o[0] = o[1] = o[2] = 0; for (let c = 0; c < 4; c++) { const w = sw.getComponent(v, c); if (!w) continue; vec.set(x, y, z).applyMatrix4(M[si.getComponent(v, c)]); o[0] += vec.x * w; o[1] += vec.y * w; o[2] += vec.z * w; } });
  }
  const near = poke(mainN as never, hipY, frames); ch.dispose();
  const T = computeTemplate(body, lib, { i: 0, seed, kind: 'general', ctx: {}, police: false, actions: 0, kits: true }, (id: string) => kits.get(id)), mm = T.lods[0].main;
  let f0 = 0, ci = 0; for (; ci < T.baked.clips.length; ci++) { const c = T.baked.clips[ci]; if (c.speed > 1.05 && c.speed < 1.6) break; f0 += c.frames; }
  const cl = T.baked.clips[ci], D = T.baked.data, mf: typeof frames = [];
  const cj = (v: number, c: number) => { const map = (mm as { crowdIndex?: Uint8Array }).crowdIndex; return map ? map[v * 4 + c] : CROWD_INDEX[crowdJoint(mm.skinIndex[v * 4 + c])]; };
  for (let p = 0; p < PH; p++) { const f = (f0 + Math.floor((p / PH) * cl.frames)) * NB * 12; mf.push((v, o) => { const P = mm.position, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; o[0] = o[1] = o[2] = 0; for (let c = 0; c < 4; c++) { const w = mm.skinWeight[v * 4 + c]; if (!w) continue; const b = f + cj(v, c) * 12; for (let k = 0; k < 3; k++) o[k] += w * (D[b + k * 4] * x + D[b + k * 4 + 1] * y + D[b + k * 4 + 2] * z + D[b + k * 4 + 3]); } }); }
  const mid = poke(mm, hipY, mf);
  if (process.env.DBG) console.log('^ seed', seed, kc?.id, 'len', outfit.bottom.length.toFixed(2));
  rows.push({ seed, kit: kc?.id ?? 'ours', hem: outfit.bottom.length.toFixed(2), near, mid });
}
console.log(`women ${women}, in skirts ${skirted}`);
const by = new Map<string, typeof rows>(); for (const r of rows) by.set(r.kit, [...(by.get(r.kit) ?? []), r]);
const avg = (a: number[]) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
for (const [k, r] of by) for (const ring of ['near', 'mid'] as const) console.log(k.padEnd(30), ring.padEnd(5), `n ${r.length}  poking peds ${r.filter((x) => x[ring].share > 1).length}  worst-phase share % mean ${avg(r.map((x) => x[ring].share))} max ${Math.max(...r.map((x) => x[ring].share))}  mean poking pts ${avg(r.map((x) => x[ring].pts))}  depth mm max ${Math.max(...r.map((x) => x[ring].mm))}  phases ${avg(r.map((x) => x[ring].frames))}/${PH}`);
if (args.includes('--json')) fs.writeFileSync(opt('json', 'skirt.json'), JSON.stringify(rows, null, 1));
