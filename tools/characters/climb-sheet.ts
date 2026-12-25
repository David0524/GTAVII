/**
 * A person on a ladder as a drawn mesh, moment by moment, with the ladder; for judging the climb without a browser.
 *   npx tsx tools/characters/climb-sheet.ts out.json [--who char.teddy_arce] [--ladder roof|fire|parapet|shaft|stair] [--way up|down] [--n 12] [--from 0] [--to 99] [--front]   then side-sheet.py out.json out.png
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { LadderClimb, PACE } = await import('../../src/characters/anim/Ladder.ts');
const { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib);
const kind = opt('ladder', 'roof'), spec = kind === 'stair' ? { foot: [0, 0, 0], first: 0.22, rung: 0.22, top: 4, over: 0.85, out: [0, -1], lean: 0.35 } : kind === 'fire' ? { foot: [0, 2.4, 0], ground: 0, first: 0.15, top: 4.2, over: 1, out: [0, -1] } : kind === 'shaft' ? { foot: [0, 0, 0], first: 0.25, top: 3.6, over: 0.25, out: [0, -1], exit: [0.95, -0.35] } : kind === 'parapet' ? { foot: [0, 0, 0], top: 4.0, land: 3.1, out: [0, -1] } : { foot: [0, 0, 0], top: 3.6, over: 1, out: [0, -1] };
const w = opt('who', 'char.teddy_arce'), hero = w.startsWith('char.'), ch = new Character(body, lib, (hero ? { seed: 7, hero: w } : { seed: +w }) as never, (hero ? { lod: 2, build: HEROES[w]() } : { lod: 2 }) as never); ch.setGround(() => null as never);
const way = opt('way', 'up') === 'up' ? 1 : -1, front = args.includes('--front'), climb = new LadderClimb(spec as never, way > 0 ? 'foot' : 'top', ch.shoulderHeight), DT = 1 / 60, shots: { p: number[]; t: number[]; k: number[] }[] = [];
const snap = () => {
  ch.object.updateMatrixWorld(true); const p: number[] = [], t: number[] = [], k: number[] = [], q = new THREE.Vector3(), base0 = new THREE.Vector3(0, ch.object.position.y, 0), put = (x: number, y: number, z: number) => p.push(+(front ? x : z + 0.0).toFixed(3), +(y - base0.y).toFixed(3), +(front ? z : -x).toFixed(3));
  ch.object.traverse((o) => { const m = o as InstanceType<typeof THREE.SkinnedMesh>; if (!m.isSkinnedMesh) return; m.skeleton.update(); const base = p.length / 3, P = m.geometry.attributes.position, I = m.geometry.index!, C = m.geometry.attributes.color; for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, q); q.applyMatrix4(m.matrixWorld); put(q.x, q.y, q.z); } for (let i = 0; i < I.count; i += 3) { t.push(base + I.getX(i), base + I.getX(i + 1), base + I.getX(i + 2)); const c = I.getX(i); k.push(C ? +C.getX(c).toFixed(2) : 0.6, C ? +C.getY(c).toFixed(2) : 0.6, C ? +C.getZ(c).toFixed(2) : 0.6); } });
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number[]) => { if (y1 < base0.y - 0.3 || y0 > base0.y + 2.3) return; y0 = Math.max(y0, base0.y - 0.3); y1 = Math.min(y1, base0.y + 2.3); const b = p.length / 3; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) put(x, y, z); for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) { t.push(b + f[0], b + f[1], b + f[2], b + f[0], b + f[2], b + f[3]); k.push(...c, ...c); } };
  const top = spec.top + ((spec as { over?: number }).over ?? 0), y0 = spec.foot[1]; for (const x of [-0.21, 0.21]) box(x - 0.02, x + 0.02, y0, top, -0.02, 0.02, [0.5, 0.1, 0.05]); for (let y = y0 + ((spec as { first?: number }).first ?? 0.3); y <= top + 0.01; y += 0.3) box(-0.21, 0.21, y - 0.012, y + 0.012, -0.012, 0.012, [0.5, 0.1, 0.05]);
  const land = (spec as { land?: number }).land ?? spec.top; box(-0.5, 0.5, land - 0.1, land, 0.08, 1.2, [0.3, 0.3, 0.3]); if (land < spec.top) box(-0.5, 0.5, land, spec.top, 0.05, 0.3, [0.35, 0.3, 0.3]); box(-0.5, 0.5, -0.05, 0, -1, 0.05, [0.3, 0.3, 0.3]);
  shots.push({ p, t, k });
};
const all: number[] = []; let time = 0; const every = +opt('every', '0.31'), from = +opt('from', '0'), N = +opt('n', '12'); let next = from;
for (let i = 0; i < 3000 && shots.length < N; i++) { climb.update(DT, way, PACE.calm); const P = climb.at(); ch.setClimb(P); ch.update(DT); time += DT; all.push(climb.s); if (time >= next) { snap(); next += every; } if (climb.phase === 'done') { snap(); break; } }
console.log(kind, way > 0 ? 'up' : 'down', `${time.toFixed(2)} s, states ${climb.s0} to ${climb.s1}, ended ${climb.ended}`);
fs.writeFileSync(args[0], JSON.stringify(Array.from({ length: Math.ceil(shots.length / 7) }, (_, r) => ({ title: `${w} ${kind} ${way > 0 ? 'up' : 'down'}`, frames: shots.slice(r * 7, r * 7 + 7) })))); ch.dispose();
