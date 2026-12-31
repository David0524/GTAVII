/**
 * Garment deformation check (walk and run), measured headless: each lead in their modelled garment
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
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const loadG = (id: string): GarmentAsset => {
  const c = readContainer(rd(`public/characters/rbg/${id}.bin`)), b = c.blobs, t = new THREE.Texture();
  return { meta: c.meta, pos: new Float32Array(0), nrm: new Int8Array(0), uv: b.get('uv') as Uint16Array, sj: new Uint8Array(0), sw: new Uint8Array(0), idx: b.get('idx') as Uint16Array,
    ref: b.get('ref') as Uint16Array, w: b.get('w') as Float32Array, off: b.get('off') as Float32Array, hide: b.get('hide') as Uint16Array, piece: b.get('piece') as Uint8Array, role: b.get('role') as Uint8Array, fab: b.get('fab') as Uint8Array, slot: b.get('slot') as Uint8Array | undefined, vcol: b.get('vcol') as Uint8Array | undefined, maps: { c: t, n: null, r: null } };
};
const arg = process.argv.indexOf('--sets');
const sets = (arg > 0 ? process.argv[arg + 1] : 'nick:act2,nick:act3,teddy:act1,teddy:act2,teddy:epilogue,delphine:act1,delphine:act2,delphine:act3').split(',');
const heroOf: Record<string, string> = { teddy: 'char.teddy_arce', nick: 'char.nick_varelas', delphine: 'char.delphine_moore' };
const pct = (a: number[], p: number) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const rows: string[] = [];
for (const s of sets) {
  const [lead, set] = s.split(':');
  const build = HEROES[heroOf[lead]]();
  const outfit = build.wardrobeSets![set](1);
  if (!outfit.modelled) { console.log(s, 'no modelled garment'); continue; }
  const g = loadG(outfit.modelled.id);
  const ch = new Character(body, lib, { seed: 1, hero: heroOf[lead], overrides: { rbGarment: g, ...(process.env.NOSKIRT ? { garmentStyle: { ...outfit.modelled.style, skirt: 0 } } : {}) } }, { lod: 0, build });
  ch.setWardrobe(set);
  const meshes = (ch as any).meshes as THREE.SkinnedMesh[];
  const gm = meshes.find((m) => m.name.startsWith('garment'))!;
  const fb = ch['asm'].fitBody!;
  const lift = ch['asm'].lift;
  // body: rest positions (lifted) + our skin weights, skinned with the same bones

  const skel = gm.skeleton;
  const bodyIds = Array.from(fb.ids).filter((_, i) => i % 3 === 0); // every 3rd vertex is plenty for nearest-surface
  const out: Record<string, number[]> = {}; const skMs: number[] = [];
  for (const [mode, v] of [['idle', 0], ['walk', 1.3], ['run', 3.5]] as const) {
    const stretch: number[] = [], depth: number[] = []; let inside = 0, samples = 0; const where = new Map<string, number>();
    const gp = gm.geometry.attributes.position, idx = gm.geometry.index!;
    const restLen = new Float32Array(idx.count);
    for (let i = 0; i < idx.count; i++) { const a = idx.getX(i), b = idx.getX(i - (i % 3) + ((i % 3) + 1) % 3); restLen[i] = Math.hypot(gp.getX(a) - gp.getX(b), gp.getY(a) - gp.getY(b), gp.getZ(a) - gp.getZ(b)); }
    const tmp = new THREE.Vector3();
    for (let f = 0; f < 150; f++) {
      ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60);
      if ((ch as any).skirt && process.env.SKIRTMS) { const t0 = performance.now(); for (let r = 0; r < 200; r++) (ch as any).skirt.update((ch as any).bones, 1 / 60); skMs.push((performance.now() - t0) / 200); }
      if (f < 60 || f % 6) continue;
      ch.object.updateMatrixWorld(true); skel.update();
      const P = new Float32Array(gp.count * 3);
      for (let k = 0; k < gp.count; k++) { gm.getVertexPosition(k, tmp); tmp.applyMatrix4(gm.matrixWorld); P[k * 3] = tmp.x; P[k * 3 + 1] = tmp.y; P[k * 3 + 2] = tmp.z; }
      for (let i = 0; i < idx.count; i++) { const a = idx.getX(i), b = idx.getX(i - (i % 3) + ((i % 3) + 1) % 3); const l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); if (restLen[i] > 1e-4) { const st = Math.abs(l - restLen[i]) / 0.01 * 0.3; /* scaled so 0.3 == 1 cm absolute change */ stretch.push(st); if (process.env.WORST && st > ((globalThis as any).__w ?? 0)) { (globalThis as any).__w = st; const si = gm.geometry.attributes.skinIndex, sw = gm.geometry.attributes.skinWeight; const wv = (v: number) => [0, 1, 2, 3].map((c) => `${skel.bones[si.getComponent(v, c)].name}:${sw.getComponent(v, c).toFixed(2)}`).join(' '); (globalThis as any).__wd = `${mode} f${f} rest ${(restLen[i] * 1000).toFixed(0)}mm now ${(l * 1000).toFixed(0)}mm a@${[gp.getX(a), gp.getY(a), gp.getZ(a)].map((x) => x.toFixed(3))} [${wv(a)}] b@${[gp.getX(b), gp.getY(b), gp.getZ(b)].map((x) => x.toFixed(3))} [${wv(b)}]`; } if (st > 0.3 && process.env.WHERE) { const si = gm.geometry.attributes.skinIndex, sw = gm.geometry.attributes.skinWeight; let bj = 0, bw = -1; for (let c = 0; c < 4; c++) if (sw.getComponent(a, c) > bw) { bw = sw.getComponent(a, c); bj = si.getComponent(a, c); } where.set(skel.bones[bj].name, (where.get(skel.bones[bj].name) ?? 0) + 1); } } }
      // skinned body sample (positions + normals by LBS with the bone matrices)
      const bm = skel.boneMatrices!, bi = gm.bindMatrix, bii = gm.bindMatrixInverse;
      const BP: number[] = [], BN: number[] = [];
      const m4 = new THREE.Matrix4(), acc = new THREE.Matrix4();
      for (const k of bodyIds) {
        acc.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        for (let c = 0; c < 4; c++) { const w = body.skinW[k * 4 + c] / 255; if (!w) continue; m4.fromArray(bm, body.skinJ[k * 4 + c] * 16); for (let e = 0; e < 16; e++) acc.elements[e] += m4.elements[e] * w; }
        const p = new THREE.Vector3(fb.pos[k * 3], fb.pos[k * 3 + 1] + lift, fb.pos[k * 3 + 2]).applyMatrix4(bi).applyMatrix4(acc).applyMatrix4(bii).applyMatrix4(gm.matrixWorld);
        const nn = new THREE.Vector3(fb.nrm[k * 3], fb.nrm[k * 3 + 1], fb.nrm[k * 3 + 2]).transformDirection(acc);
        BP.push(p.x, p.y, p.z); BN.push(nn.x, nn.y, nn.z);
      }
      const cell = 0.05, grid = new Map<string, number[]>();
      for (let i = 0; i < BP.length / 3; i++) { const kk = `${Math.floor(BP[i * 3] / cell)},${Math.floor(BP[i * 3 + 1] / cell)},${Math.floor(BP[i * 3 + 2] / cell)}`; (grid.get(kk) ?? grid.set(kk, []).get(kk)!).push(i); }
      for (let k = 0; k < gp.count; k += 2) {
        const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
        let best = -1, bd = Infinity;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of grid.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (BP[i * 3] - x) ** 2 + (BP[i * 3 + 1] - y) ** 2 + (BP[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = i; } }
        if (best < 0) continue;
        samples++;
        const d = (x - BP[best * 3]) * BN[best * 3] + (y - BP[best * 3 + 1]) * BN[best * 3 + 1] + (z - BP[best * 3 + 2]) * BN[best * 3 + 2];
        if (d < -0.005) { inside++; depth.push(-d); if (process.env.INSIDE && d < -0.03) { const bk = bodyIds[best]; let bj = 0, bw = -1; for (let c = 0; c < 4; c++) if (body.skinW[bk * 4 + c] > bw) { bw = body.skinW[bk * 4 + c]; bj = body.skinJ[bk * 4 + c]; } const nm = `${skel.bones[bj].name}|${skel.bones[gm.geometry.attributes.skinIndex.getComponent(k, 0)].name}|y${(gp.getY(k)).toFixed(1)}`; where.set(nm, (where.get(nm) ?? 0) + 1); if (process.env.INSIDE === '2' && Math.random() < 0.05) console.log(mode, f, 'g', [x, y, z].map((q) => q.toFixed(3)).join(','), 'rest', [gp.getX(k), gp.getY(k), gp.getZ(k)].map((q) => q.toFixed(3)).join(','), 'body', [BP[best * 3], BP[best * 3 + 1], BP[best * 3 + 2]].map((q) => q.toFixed(3)).join(','), 'n', [BN[best * 3], BN[best * 3 + 1], BN[best * 3 + 2]].map((q) => q.toFixed(2)).join(','), 'd', d.toFixed(3), 'ang', Array.from((ch as any).skirt?.ang ?? []).filter((_, i) => i % 2 === 0).map((a: any) => (a * 57.3).toFixed(0)).join(' ')); } }
      }
    }
    // baseline: the body skin's own stretch over the same frames (main mesh triangles), so garment numbers read against LBS itself
    {
      const mm = meshes[0], mp = mm.geometry.attributes.position, mi = mm.geometry.index!, bs: number[] = [];
      const t2 = new THREE.Vector3(), t3 = new THREE.Vector3();
      for (let i = 0; i < mi.count; i += 9) { const a = mi.getX(i), b = mi.getX(i + 1); const r0 = Math.hypot(mp.getX(a) - mp.getX(b), mp.getY(a) - mp.getY(b), mp.getZ(a) - mp.getZ(b)); if (r0 < 1e-4) continue; mm.getVertexPosition(a, t2); mm.getVertexPosition(b, t3); bs.push(Math.abs(t2.distanceTo(t3) - r0) / 0.01 * 0.3); }
      (out as any)[mode + '_body'] = [pct(bs, 0.99), bs.filter((x) => x > 0.3).length / bs.length * 100];
    }
    if (process.env.WORST) { console.log((globalThis as any).__wd); (globalThis as any).__w = 0; }
    if (process.env.WHERE || process.env.INSIDE) console.log(mode, [...where].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k}:${n}`).join(' '));
    out[mode] = [pct(stretch, 0.99), stretch.reduce((a, x) => (x > a ? x : a), 0), (stretch.filter((x) => x > 0.3).length / stretch.length) * 100, (inside / Math.max(1, samples)) * 100, pct(depth, 0.99) * 1000];
  }
  const f = (a: number[]) => `edge length change p99 ${(a[0] / 0.3 * 10).toFixed(1)}mm max ${(a[1] / 0.3 * 10).toFixed(0)}mm, edges >1cm: ${a[2].toFixed(2)}% | inside>5mm ${a[3].toFixed(2)}% p99 ${a[4].toFixed(1)}mm`;
  const line = `${s.padEnd(16)} ${outfit.modelled.id.padEnd(28)}\n   idle: ${f(out.idle)}\n   walk: ${f(out.walk)}  [body skin: p99 ${((out as any).walk_body[0] / 0.3 * 10).toFixed(1)}mm, >1cm ${(out as any).walk_body[1].toFixed(2)}%]\n   run:  ${f(out.run)}  [body skin p99 ${((out as any).run_body[0] / 0.3 * 10).toFixed(1)}mm]`;
  if (skMs.length) console.log(`   skirt bones update: ${(skMs.reduce((a, b) => a + b, 0) / skMs.length * 1000).toFixed(1)} us/frame (${(ch as any).skirt.ptsJ.length} body points)`);
  console.log(line); rows.push(line);
}
fs.writeFileSync('/tmp/claude-0/-home-user-GTAVII/f1aa9716-ae55-53f2-889c-1cd3d9ef5c0b/scratchpad/deform.txt', rows.join('\n'));
