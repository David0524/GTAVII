/**
 * Per-frame allocation pressure of Character.update (PERF x15 lever 3a): N peds (LOD 1, the near ring's) walking a circle and
 * standing, 3000 frames each; counts minor GCs (scavenges: young-generation fills) and the mean update ms per ped.
 *   npx tsx tools/characters/alloc-probe.ts [--n 12] [--json]
 */
import fs from 'node:fs';
import { PerformanceObserver } from 'node:perf_hooks';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../../src/characters/anim/authored.ts';
import { Character } from '../../src/characters/Character.ts';
import { formatReady } from '../../src/characters/format.ts';
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const args = process.argv.slice(2), N = args.includes('--n') ? +args[args.indexOf('--n') + 1] : 12;
const peds = Array.from({ length: N }, (_, i) => { const c = new Character(body, lib, { seed: 100 + i }, { lod: 1 }); c.setGround(() => ({ y: 0 })); c.object.position.set(i * 2, 0, 0); return c; });
let scav = 0; const obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) if ((e as unknown as { detail?: { kind?: number } }).detail?.kind === 1 || (e as { kind?: number }).kind === 1) scav++; }); obs.observe({ entryTypes: ['gc'] });
const DT = 1 / 60, out: Record<string, { scavenges: number; msPerPedFrame: number }> = {};
for (const mode of ['walk', 'stand'] as const) {
  for (let f = 0; f < 120; f++) for (const [i, c] of peds.entries()) { const a = f * DT * 0.8 + i; c.setLocomotion({ velocity: mode === 'walk' ? [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3] : [0, 0, 0], grounded: true, heading: mode === 'walk' ? a + Math.PI / 2 : 0, mode: 'walk' }); c.update(DT); }
  await new Promise((r) => setTimeout(r, 50)); scav = 0;
  const t0 = performance.now();
  for (let f = 0; f < 3000; f++) for (const [i, c] of peds.entries()) { const a = f * DT * 0.8 + i; c.setLocomotion({ velocity: mode === 'walk' ? [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3] : [0, 0, 0], grounded: true, heading: mode === 'walk' ? a + Math.PI / 2 : (f % 600 < 300 ? 0 : 1.5), mode: 'walk' }); c.update(DT); }
  const ms = performance.now() - t0;
  await new Promise((r) => setTimeout(r, 50));
  out[mode] = { scavenges: scav, msPerPedFrame: +(ms / 3000 / N).toFixed(4) };
}
obs.disconnect();
if (args.includes('--json')) console.log(JSON.stringify({ n: N, ...out }));
else for (const [k, v] of Object.entries(out)) console.log(`${k}: ${v.scavenges} scavenges over 3000 frames x ${N} peds, ${v.msPerPedFrame} ms per ped-frame`);
