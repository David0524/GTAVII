/**
 * (header from garment-deform) (walk and run), measured headless: each lead in their modelled garment
 * kit walks (1.3 m/s) and runs (3.5 m/s) in place for one cycle; every frame the garment is skinned
 * on the CPU (the same LBS as the GPU) and compared with its rest shape and with the body.
 *   npx tsx tools/characters/garment-deform.ts [--sets nick:act2,teddy:epilogue,...]
 * Reports per kit: edge length change vs rest (p99 and max, mm; over 1 cm reads as a visible tear or
 * candy-wrapper; relative stretch is useless here: a 1 mm button edge moving 1 mm reads as 100%), and body intersection: garment vertices more than 5 mm inside the skinned body
 * (nearest body vertex, along its normal), p99 depth and count, over the cycle.
 */
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../../src/characters/anim/authored.ts';
import { Character } from '../../src/characters/Character.ts';
import { HEROES } from '../../src/characters/heroes.ts';
import { readContainer, formatReady } from '../../src/characters/format.ts';
import type { GarmentAsset } from '../../src/characters/build/rbGarment.ts';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
const loadG = (id: string): GarmentAsset => {
  const c = readContainer(rd(`public/characters/rbg/${id}.bin`)), b = c.blobs, t = new THREE.Texture();
  return { meta: c.meta, pos: new Float32Array(0), nrm: new Int8Array(0), uv: b.get('uv') as Uint16Array, sj: new Uint8Array(0), sw: new Uint8Array(0), idx: b.get('idx') as Uint16Array,
    ref: b.get('ref') as Uint16Array, w: b.get('w') as Float32Array, off: b.get('off') as Float32Array, hide: b.get('hide') as Uint16Array, piece: b.get('piece') as Uint8Array, role: b.get('role') as Uint8Array, fab: b.get('fab') as Uint8Array, slot: b.get('slot') as Uint8Array | undefined, vcol: b.get('vcol') as Uint8Array | undefined, maps: { c: t, n: null, r: null } };
};

/**
 * Arm pose solver for authored clips: finds upperarm + lowerarm Euler angles (the authored-clip convention, on top of
 * the RELAXED base) that put a joint's elbow and wrist near targets on Teddy (root-relative metres, +z forward, +x left).
 *   npx tsx tools/characters/armsolve.ts <side l|r> <hand x,y,z> [elbow x,y,z] [extra-joints-json]
 */
const { buildClip, MASKS, RELAXED } = await import('../../src/characters/anim/authored.ts');
const [side, hs, es, xj] = process.argv.slice(2);
const H = new THREE.Vector3(...hs.split(',').map(Number)), E = es && es !== '-' ? new THREE.Vector3(...es.split(',').map(Number)) : null;
const extra = xj ? JSON.parse(xj) : {};
const build = HEROES['char.teddy_arce']();
const ch = new Character(body, lib, { seed: 1, hero: 'char.teddy_arce', overrides: { rbGarment: false } }, { lod: 3, build });
for (let f = 0; f < 10; f++) ch.update(1 / 60);
let best: any = null, n = 0;
const ev = (x: number, y: number, z: number, e: number) => {
  const nm = `as_${n++}`, j = { ...extra, [`upperarm_${side}`]: [x, y, z], [`lowerarm_${side}`]: [0, e, 0] } as any;
  lib.add(buildClip({ name: nm, duration: 1, loop: true, mask: MASKS.upper, base: RELAXED, keys: [{ t: 0, j }, { t: 1, j }] } as any));
  void ch.animator.play(nm, { loop: true, blendIn: 0.01 }).catch(() => {});
  for (let f = 0; f < 3; f++) ch.update(1 / 60);
  const h = ch.jointWorld(`hand_${side}`), el = ch.jointWorld(`lowerarm_${side}`);
  const c = h.distanceTo(H) * 2 + (E ? el.distanceTo(E) : 0);
  if (!best || c < best.c) best = { c: +c.toFixed(3), upperarm: [x, y, z], lowerarm: [0, e, 0], hand: h.toArray().map((v) => +v.toFixed(2)), elbow: el.toArray().map((v) => +v.toFixed(2)) };
};
const es2 = side === 'l' ? -1 : 1; // elbow bend sign (lowerarm_l bends negative y)
for (let x = -150; x <= 150; x += 30) for (let y = -90; y <= 90; y += 30) for (let z = -120; z <= 120; z += 30) for (const e of [10, 40, 70, 100, 130]) ev(x, y, z, e * es2);
for (const step of [10, 4]) { const b0 = JSON.parse(JSON.stringify(best)); for (let x = b0.upperarm[0] - step * 2; x <= b0.upperarm[0] + step * 2; x += step) for (let y = b0.upperarm[1] - step * 2; y <= b0.upperarm[1] + step * 2; y += step) for (let z = b0.upperarm[2] - step * 2; z <= b0.upperarm[2] + step * 2; z += step) for (let e = b0.lowerarm[1] - step * 2; e <= b0.lowerarm[1] + step * 2; e += step) ev(x, y, z, e); }
console.log(JSON.stringify(best));
