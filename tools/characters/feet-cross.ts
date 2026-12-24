/** Do the feet of a standing person cross through each other? (oversight on the first street view.) The gap between the two shoes
 *  over the ground (ankle to toe lines, less two half shoe widths of 4.5 cm), negative where they overlap: every standing clip,
 *  and standing after a walk that stops at any phase of the stride, with and without a turn.
 *   npx tsx tools/characters/feet-cross.ts [--old] */
import fs from 'node:fs';
const args = process.argv.slice(2); if (args.includes('--old')) (globalThis as { location?: unknown }).location = { search: '?oldstance' };
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts');
const { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts');
const { formatReady } = await import('../../src/characters/format.ts'), { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const DT = 1 / 60, HALF = 0.045;
type P2 = [number, number];
const segD = (a: P2, b: P2, c: P2, d: P2) => {
  const o = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return 0;
  const pd = (p: P2, q: P2, r: P2) => { const x = r[0] - q[0], y = r[1] - q[1], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * x + (p[1] - q[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - q[0] - x * t, p[1] - q[1] - y * t); };
  return Math.min(pd(a, c, d), pd(b, c, d), pd(c, a, b), pd(d, a, b)); };
const v = new THREE.Vector3();
const gap = (ch: any) => { const at = (n: string) => { v.setFromMatrixPosition(ch.bones[JI[n]].matrixWorld); return [v.x, v.z, v.y] as number[]; }; const f = (s: string) => { const a = at(`foot_${s}`), b = at(`ball_${s}`), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1; return { a: [a[0] - (d[0] / l) * 0.04, a[1] - (d[1] / l) * 0.04] as P2, b: [b[0] + (d[0] / l) * 0.06, b[1] + (d[1] / l) * 0.06] as P2, y: a[2] }; }; const L = f('l'), R = f('r'); return Math.abs(L.y - R.y) > 0.12 ? 1 : segD(L.a, L.b, R.a, R.b) - 2 * HALF; };
const mk = (seed: number) => { const ch = new Character(body, lib, { seed }, { lod: 2 }) as any; ch.setGround(() => ({ y: 0 })); return ch; };
const step = (ch: any, V: number, h = 0) => { ch.object.position.x += Math.sin(h) * V * DT; ch.object.position.z += Math.cos(h) * V * DT; ch.setLocomotion({ velocity: [Math.sin(h) * V, 0, Math.cos(h) * V], heading: h, crouch: false, grounded: true }); ch.update(DT); ch.object.updateMatrixWorld(true); };
// (moving at V toward d while facing h)
const drift = (ch: any, V: number, d: number, h: number) => { ch.object.position.x += Math.sin(d) * V * DT; ch.object.position.z += Math.cos(d) * V * DT; ch.setLocomotion({ velocity: [Math.sin(d) * V, 0, Math.cos(d) * V], heading: h, crouch: false, grounded: true }); ch.update(DT); ch.object.updateMatrixWorld(true); };
const rows: [string, number, number][] = [];
for (const seed of [1, 46, 40]) for (const n of lib.byName.keys()) {
  if (/crouch|sit|lie|lying|jump|seat|car_|walk|jog|run|sprint|roll|death|swim|fall|climb|vault|down|kneel|drive|punch|kick|dodge|step/i.test(n) || (lib.clips[lib.get(n)] as any).mask) continue;
  const ch = mk(seed); void ch.play(n, { loop: true, blendIn: 0.01 }).catch(() => {}); await 0; let m = 9, bad = 0; for (let f = 0; f < 360; f++) { step(ch, 0); if (f > 30) { const g = gap(ch); m = Math.min(m, g); if (g < 0) bad++; } }
  rows.push([`${n} seed ${seed}`, m, bad / 330]);
}
rows.sort((a, b) => a[1] - b[1]); console.log(`clips: shoes overlap in ${rows.filter((r) => r[1] < 0).length} of ${rows.length}`); for (const r of rows.slice(0, 14)) console.log(`  ${r[0].padEnd(40)} gap ${(r[1] * 100).toFixed(1)} cm, ${(100 * r[2]).toFixed(0)}% of the time`);
for (const [name, dh] of [['stop', 0], ['stop and turn 60', 1.05], ['stop and turn -60', -1.05], ['stop and turn 180', Math.PI], ['turn 90 standing', 1.57]] as const) {
  let bad = 0, n = 0, m = 9; const end: number[] = [];
  for (const seed of [1, 46, 40, 12]) for (let ph = 0; ph < 12; ph++) { const ch = mk(seed), st = name === 'turn 90 standing'; for (let f = 0; f < 120 + ph * 6; f++) step(ch, st ? 0 : 1.3); let g = 9; for (let f = 0; f < 240; f++) { const h = dh * Math.min(1, f / 30); step(ch, 0, h); if (f > 60) g = Math.min(g, gap(ch)); } n++; end.push(g); if (g < 0) bad++; m = Math.min(m, g); }
  console.log(`${name.padEnd(20)} shoes overlap in ${bad} of ${n}, worst ${(m * 100).toFixed(1)} cm, median ${(end.sort((a, b) => a - b)[n >> 1] * 100).toFixed(1)}`);
}

// jostled in a crowd: drifting slowly any way but forward, then standing where the feet were left
for (const V of [0.1, 0.25, 0.5, 0.9]) { const o: string[] = []; for (const deg of [0, 45, 90, 135, 180]) { let m = 9, bad = 0, n = 0, after = 9; for (const seed of [1, 46, 40]) for (const sg of [1, -1]) { const ch = mk(seed); for (let f = 0; f < 30; f++) step(ch, 0); for (let f = 0; f < 240; f++) { drift(ch, V, sg * deg / 57.3, 0); const g = gap(ch); m = Math.min(m, g); n++; if (g < 0) bad++; } for (let f = 0; f < 90; f++) step(ch, 0); after = Math.min(after, gap(ch)); } o.push(`${deg} deg ${(100 * bad / n).toFixed(0)}% (${(m * 100).toFixed(0)} cm, left standing ${(after * 100).toFixed(0)})`); } console.log(`drift ${V} m/s: ${o.join(' | ')}`); }
