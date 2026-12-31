/** Sitting down and getting up as drawn pictures and in numbers: npx tsx tools/characters/sit-sheet.ts out.json [--who 29,char.nick_varelas] [--way 0] [--seat 0.46] [--view side|three|front|back] [--stool 1|-1: at a counter, from his left or right]; then side-sheet.py */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu'), args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { HEROES } = await import('../../src/characters/heroes.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); for (const f of ['anims.bin', 'moves.bin', 'anims_ambient.bin']) lib.addContainer(rd(f)); registerAuthored(lib);

const out: { title: string; frames: { p: number[]; t: number[]; k: number[] }[] }[] = [], V = THREE.Vector3, view = opt('view', 'side'), turn = view === 'side' ? -Math.PI / 2 : view === 'three' ? -0.9 : view === 'back' ? Math.PI - 0.7 : 0;
for (const w of opt('who', '29,char.nick_varelas').split(',')) {
  const hero = w.startsWith('char.'), ch = new Character(body, lib, (hero ? { seed: 7, hero: w } : { seed: +w }) as never, { lod: 0, ...(hero ? { build: HEROES[w]() } : {}) } as never); ch.setGround(() => ({ y: 0 }) as never);
  const stool = +opt('stool', '0'), seat = +opt('seat', stool ? '0.72' : '0.46'), S = new V(0, seat - 0.46, 0), at = stool ? Character.stoolSpot(S, 0, stool as 1) : null, J = (n: string) => ch.jointWorld(n).clone(); if (at) ch.object.position.set(at.x, 0, at.z); else ch.object.position.set(0, 0, +opt('ahead', '0.36')); const HZ = 60, step = () => { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: at ? at.yaw : 0, mode: 'walk' }); ch.update(1 / HZ); ch.object.updateMatrixWorld(true); }; for (let i = 0; i < 90; i++) step();
  for (const dir of ['down', 'up']) {
    const F = { title: `${w} ${dir}, seat ${seat}`, frames: [] as { p: number[]; t: number[]; k: number[] }[] }; let done = false; if (dir === 'down') ch.sitDown(S, `seat_${opt('way', stool ? '6' : '0')}`, () => { done = true; }, at ? 0 : undefined); else { for (let i = 0; i < 60; i++) step(); ch.standUp(() => { done = true; }); }
    const N = ['pelvis', 'Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'calf_l', 'calf_r'], was: Record<string, InstanceType<typeof V>> = {}; let fast = 0, what = '', slide = 0, low = 9, n = 0, t = 0;
    for (const x of N) was[x] = J(x); const every = +opt('every', '0.24');
    for (let i = 0; i < HZ * 6 && (!done || t < n * every || i < 0); i++) {
      if (t >= n * every - 1e-6) { n++; const p: number[] = [], tr: number[] = [], k: number[] = [], q = new V(); ch.object.traverse((o) => { const m = o as InstanceType<typeof THREE.SkinnedMesh>; if (!m.isSkinnedMesh || /near/i.test(m.name)) return; m.skeleton.update(); const b = p.length / 3, P = m.geometry.attributes.position, I = m.geometry.index!; for (let j = 0; j < P.count; j++) { m.getVertexPosition(j, q); q.applyMatrix4(m.matrixWorld).applyAxisAngle(new V(0, 1, 0), turn); p.push(+q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3)); } for (let j = 0; j < I.count; j += 3) { tr.push(b + I.getX(j), b + I.getX(j + 1), b + I.getX(j + 2)); k.push(0.6, 0.6, 0.62); } });
        for (const g of stool ? [[-0.6, 0], [0, 0], [0.6, 0]].map(([x]) => new THREE.CylinderGeometry(0.18, 0.18, 0.06, 14).translate(x, -0.01, 0.07)).concat([new THREE.BoxGeometry(2, 0.05, 0.5).translate(0, 0.275, 0.12 + 0.16 + 0.25) as never]) : [new THREE.BoxGeometry(0.44, 0.04, 0.42)]) { const b = p.length / 3, P = g.attributes.position; for (let j = 0; j < P.count; j++) { q.fromBufferAttribute(P, j).add(new V(0, seat - 0.02, -0.12)).applyAxisAngle(new V(0, 1, 0), turn); p.push(q.x, q.y, q.z); } for (let j = 0; j < g.index!.count; j += 3) { tr.push(b + g.index!.getX(j), b + g.index!.getX(j + 1), b + g.index!.getX(j + 2)); k.push(0.5, 0.2, 0.1); } }
        F.frames.push({ p, t: tr, k }); }
      step(); t += 1 / HZ; for (const x of N) { const c = J(x), v = c.distanceTo(was[x]) * HZ; if (args.includes('--log') && v > 2.5) console.log(dir, t.toFixed(3), x, v.toFixed(1)); if (v > fast) { fast = v; what = `${x} at ${t.toFixed(2)} s`; } if (/foot/.test(x)) { low = Math.min(low, c.y); if (c.y < 0.115 && was[x].y < 0.115) slide += c.distanceTo(was[x]); } was[x] = c; }
    }
    console.log(`${F.title}: ${t.toFixed(2)} s, fastest ${fast.toFixed(2)} m/s (${what}), feet slide ${(slide * 100).toFixed(1)} cm, lowest ankle ${(low * 100).toFixed(1)} cm`); out.push(F);
  }
  for (let i = 0; i < 60; i++) step(); ch.dispose();
}
fs.writeFileSync(args[0], JSON.stringify(out));
