/**
 * What the drape needs of a lead: the body and its kit at rest, their skin weights, and the joints' skinning matrices in the poses
 * asked for (idle, a walk, seated, aiming). tools/characters/drape/drape.py hangs the garment on it.
 *   npx tsx tools/characters/drape/export.ts --who teddy --out <dir> [--set act1] [--q lift=-0.05] [--macro JSON] [--locals JSON]
 */
import fs from 'node:fs';
const args = process.argv.slice(2), arg = (k: string, d = '') => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
// the same stand every time: which leg he rests on is drawn by lot, and a coat hung on one stand does not fit a shirt exported on the other
let rs = 7; Math.random = () => { rs = (rs + 0x6d2b79f5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis as { location?: unknown }).location = { search: `?${arg('q')}` };
const THREE = await import('three/webgpu'), { BodyModel } = await import('../../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../../src/characters/anim/authored.ts');
const { Character } = await import('../../../src/characters/Character.ts'), { HEROES } = await import('../../../src/characters/heroes.ts'), { formatReady } = await import('../../../src/characters/format.ts'), { JOINTS } = await import('../../../src/characters/rig.ts');
const { assemble } = await import('../../../src/characters/build/assemble.ts'), { loadGarmentData } = await import('../../../src/characters/build/rbGarment.ts'), { fitGarment } = await import('../../../src/characters/build/garmentFit.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const model = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
// --who teddy|delphine|nick, a cast id (char.gus_wilkie) or a street seed (12); --kit: the kit whose pieces go with it, if not the outfit's own
const who = arg('who', 'teddy'), dir = arg('out'); let b: any;
if (HEROES[who]) b = HEROES[who]();
else if (/^\d+$/.test(who)) { const { generateAppearance } = await import('../../../src/characters/body/appearance.ts'), { generateOutfit } = await import('../../../src/characters/wardrobe/outfit.ts'); const a = generateAppearance(+who); b = { appearance: a, outfit: generateOutfit(+who, { sex: a.sex, age: a.age }) }; }
else { const { castBuild } = await import('../../../src/characters/cast.ts'); const e = ['cast_principals', 'cast_secondary', 'cast_side'].flatMap((f) => JSON.parse(fs.readFileSync(`src/characters/test/fixtures/${f}.json`, 'utf8'))).find((x: { id: string }) => x.id === who); if (!e) throw new Error(`${who}: not in the cast`); b = castBuild(e); } fs.mkdirSync(dir, { recursive: true });
if (arg('macro')) Object.assign(b.appearance.body.macro, JSON.parse(arg('macro'))); if (arg('locals')) b.appearance.body.locals = JSON.parse(arg('locals')); // (another build than the wearer's own: the street suit hangs on the average man below)
if (arg('set')) b.outfit = b.wardrobeSets[arg('set')](0);
if (arg('kit')) b.outfit = { ...b.outfit, modelled: { id: arg('kit'), keep: [], style: arg('style') ? JSON.parse(arg('style')) : {} } };
const F = (n: string, a: ArrayBufferView) => fs.writeFileSync(`${dir}/${n}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
const sh = model.evaluate({ ...b.appearance.body, stature: b.appearance.stature }), asm: any = assemble(model, sh, b.appearance, b.outfit, 0, false, { noStrands: true, keepShape: true } as never);
const g = await loadGarmentData('public/characters/rbg/', b.outfit.modelled.id), body = { ...asm.fitBody, skinJ: model.skinJ, skinW: model.skinW }, fit = fitGarment(g as never, body, b.outfit.modelled.style ?? {});
const bi = model.indices('body', 0), tri = Uint32Array.from(bi, (v: number) => model.splitSrc[v]);
F('body_pos.f32', body.pos); F('body_nrm.f32', body.nrm); F('body_skinJ.u8', model.skinJ.slice()); F('body_skinW.u8', model.skinW.slice()); F('body_tri.u32', tri); F('joints.f32', body.joints);
F('kit_pos.f32', fit.pos); F('kit_sj.u8', Uint8Array.from(fit.follow?.sj ?? g.sj)); F('kit_sw.f32', fit.follow?.sw ?? Float32Array.from(g.sw, (x) => x / 255)); F('kit_slot.u8', g.slot!.slice()); F('kit_piece.u8', g.piece!.slice()); F('kit_role.u8', g.role!.slice()); F('kit_tri.u32', Uint32Array.from(g.idx));
F('kit_uv.u16', g.uv.slice()); F('kit_fab.u8', g.fab!.slice()); F('kit_hide.u16', g.hide!.slice()); F('kit_vcol.u8', g.vcol!.slice()); F('kit_rsj.u8', Uint8Array.from(g.sj)); F('kit_rsw.u8', Uint8Array.from(g.sw));
const c = new Character(model, lib, { seed: 1, ...(HEROES[who] ? { hero: who } : {}) } as never, { lod: 3, build: b } as never) as any, m = new THREE.Matrix4(), poses: Record<string, number[]> = {};
const snap = (n: string) => { c.object?.updateMatrixWorld?.(true); const root = (c.root ?? c.object ?? c.group) as InstanceType<typeof THREE.Object3D>; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(); const out: number[] = []; c.skeleton.bones.forEach((x: any, i: number) => { m.multiplyMatrices(inv, x.matrixWorld).multiply(c.skeleton.boneInverses[i]); out.push(...m.elements); }); poses[n] = out; };
const run = (s: number, v = 0) => { for (let f = 0; f < s * 60; f++) { c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: v > 2 ? 'jog' : 'walk' }); c.update(1 / 60); } };
run(3); snap('idle'); run(1, 1.35); for (let i = 0; i < 8; i++) { run(0.14, 1.35); snap(`walk${i}`); } run(1, 3.2); for (let i = 0; i < 4; i++) { run(0.17, 3.2); snap(`jog${i}`); }
fs.writeFileSync(`${dir}/meta.json`, JSON.stringify({ who, lift: asm.lift, stature: b.appearance.stature, kit: b.outfit.modelled, gmeta: g.meta, joints: JOINTS.map((x) => x.name), parents: JOINTS.map((x) => x.parent), poses }));
console.log(who, b.outfit.modelled.id, 'kit verts', fit.pos.length / 3, 'tris', g.idx.length / 3, 'per slot', [1, 2, 3, 5].map((s) => { let n = 0; for (let i = 0; i < g.idx.length; i += 3) if (g.slot![g.idx[i]] === s) n++; return `${s}:${n}`; }).join(' '), 'lift', asm.lift);
