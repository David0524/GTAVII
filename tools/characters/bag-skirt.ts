/**
 * A carried handbag against the skirt beside it: how deep its corners hang in the cloth, walking and standing, with the bag arm held clear and without.
 *   npx tsx tools/characters/bag-skirt.ts [--n 10] [--speed 1.2]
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
const { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts'), { KIND } = await import('../../src/characters/build/MeshBuilder.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const N = +opt('n', '24'), V = +opt('speed', '1.3'), DT = 1 / 60;
const kits = new Map<string, Awaited<ReturnType<typeof loadGarmentData>>>();
type Main = { vertexCount: number; position: Float32Array; m1: ArrayLike<number>; slot: ArrayLike<number>; index: ArrayLike<number> & Iterable<number> };


const rows: Record<string, unknown>[] = [];
for (let seed = 1; rows.length < N; seed++) {
  const app0 = generateAppearance(seed), outfit = generateOutfit(seed ^ 0x5bd1e995, { sex: app0.sex, age: app0.age }); if (app0.sex >= 0.5 || outfit.bottom.kind !== 'skirt' || !outfit.props.includes('handbag')) continue;
  const appearance = dutyFit(app0, outfit.uniform), kc = kitFor(outfit, appearance.sex, seed); if (kc && !kits.has(kc.id)) kits.set(kc.id, await loadGarmentData('public/characters/rbg/', kc.id));
  const shape = body.evaluate({ ...appearance.body, stature: appearance.stature }), kit = kc ? { kit: { g: kits.get(kc.id)!, lod: 1, keep: kc.keep, style: kc.style, colour: () => null } } : {}, row: Record<string, unknown> = { seed, kit: kc?.id ?? 'ours' };
  for (const clear of [false, true]) {
    const asm = assemble(body, shape, appearance, outfit, 1, false, { ...kit, noStrands: true } as never), main = asm.main as unknown as Main, R = asm.carried ?? [], ch = new Character(body, lib, { seed }, { lod: 1, prebuilt: asm, appearance, outfit } as never); ch.setGround(() => ({ y: 0 }));
    const an = ch.animator as unknown as { p: { skirt?: boolean }; walkName: string }; if (!clear) an.p.skirt = false; row.walk = an.walkName;
    const m = (ch as unknown as { meshes: InstanceType<typeof THREE.SkinnedMesh>[] }).meshes[0], skel = m.skeleton, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, v3 = new THREE.Vector3(), out = new THREE.Vector3();
    const bag: number[] = [], cloth: number[] = []; for (const r of R) for (let v = r.v0; v < r.v1; v += 2) bag.push(v); for (const v of new Set(main.index)) if (main.m1[v * 4] === KIND.cloth && main.position[v * 3 + 1] < shape.joints[JI.pelvis * 3 + 1] && main.slot[v] >= 1 && main.slot[v] <= 3) cloth.push(v);
    const go = (v: number, n: number) => { for (let i = 0; i < n; i++) { ch.object.position.z += v * DT; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(DT); } };
    const deep = () => {
      ch.object.updateMatrixWorld(true); const M = skel.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, skel.boneInverses[i])), at = (v: number) => { out.set(0, 0, 0); for (let c = 0; c < 4; c++) { const w = sw.getComponent(v, c); if (w) out.addScaledVector(v3.fromArray(main.position, v * 3).applyMatrix4(M[si.getComponent(v, c)]), w); } return out; };
      const hip = skel.bones[JI.pelvis].getWorldPosition(new THREE.Vector3()), edge = new Map<string, number>(); for (const v of cloth) { const p = at(v), k = `${Math.round(p.y / 0.05)},${Math.round(Math.atan2(p.x - hip.x, p.z - hip.z) / 0.17)}`; edge.set(k, Math.max(edge.get(k) ?? 0, Math.hypot(p.x - hip.x, p.z - hip.z))); }
      let d = 0; for (const v of bag) { const p = at(v), e = edge.get(`${Math.round(p.y / 0.05)},${Math.round(Math.atan2(p.x - hip.x, p.z - hip.z) / 0.17)}`); if (e) d = Math.max(d, e - Math.hypot(p.x - hip.x, p.z - hip.z)); } return Math.round(d * 1000);
    };
    go(0, 120); let s0 = 0; for (let i = 0; i < 6; i++) { go(0, 40); s0 = Math.max(s0, deep()); } go(V, 90); const w: number[] = []; for (let i = 0; i < 16; i++) { go(V, 8); w.push(deep()); }
    row[clear ? 'stand' : 'stand before'] = s0; row[clear ? 'walk mm' : 'walk before'] = Math.max(...w); row[clear ? 'share' : 'share before'] = w.filter((x) => x > 5).length / 16; ch.dispose();
  }
  rows.push(row);
}
console.table(rows);
