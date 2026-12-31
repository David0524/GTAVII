/**
 * Ground truth for one board camera: a path trace of the bake's own scene (same geometry and mean albedos, no textures),
 * 8 bounces, under the game's 1974 light levels, through the game's tone curve. For named patches of the picture it splits
 * the arriving light by source and sets it against what the light volume gives at the same points.
 *   npx tsx tools/gi/reference.mts --time 15:00 --sun 1.7 [--spp 96] [--size 320x180] [--out shots/gi/ref.png]
 * The camera is board.ts's `corner`; patches are in 960×540 picture coordinates.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { buildScene, ROOT, TWO_SIDED } from './scene.mts';
import { buildBvh, Tracer, type Bvh } from './bvh';
import { sunVector, GI_DATE } from '../../src/render/gi/sunKeys';
import { sunBlend, type GiHeader } from '../../src/render/gi/format';
import { sunPosition } from '../../src/world/Clock';
import { heightAt } from '../../src/shared/terrain';

const CH = 5; // sky direct | sun, 1st bounce | sun, later | sky, 1st bounce | sky, later   (+ direct sun, kept apart)
interface Job { bvh: Bvh; albedo: Float32Array; flags: Uint8Array; W: number; H: number; spp: number; cam: number[]; sun: number[]; sunE: number[]; skyE: number[]; E: Float32Array; D: Float32Array; hit: Int32Array; pos: Float32Array; nor: Float32Array }
if (!isMainThread) {
  const J = workerData as Job, tr = new Tracer(J.bvh), V = J.bvh.verts, slot = new Uint32Array(J.bvh.tri.length); J.bvh.tri.forEach((t, k) => { slot[t] = k; });
  let s = 1; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = [0, 0, 0], normal = (f: number, dx: number, dy: number, dz: number) => { const o = slot[f] * 9, x = V[o + 4] * V[o + 8] - V[o + 5] * V[o + 7], y = V[o + 5] * V[o + 6] - V[o + 3] * V[o + 8], z = V[o + 3] * V[o + 7] - V[o + 4] * V[o + 6], l = Math.hypot(x, y, z), g = (x * dx + y * dy + z * dz > 0 ? -1 : 1) / l; N[0] = x * g; N[1] = y * g; N[2] = z * g; };
  const [cx, cy, cz, fx, fy, fz, rx, rz, ux, uy, uz, th] = J.cam, L = J.sun;
  parentPort!.on('message', (y: number) => {
    for (let x = 0; x < J.W; x++) {
      const p = y * J.W + x; s = Math.imul(p + 1, 2654435761) >>> 0; const a = ((x + 0.5) / J.W * 2 - 1) * th * (J.W / J.H), b = (1 - (y + 0.5) / J.H * 2) * th;
      let dx = fx + rx * a + ux * b, dy = fy + uy * b, dz = fz + rz * a + uz * b; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const f0 = tr.closest(cx, cy, cz, dx, dy, dz); J.hit[p] = f0; if (f0 < 0) continue;
      normal(f0, dx, dy, dz); const n0 = [...N], P0 = [cx + dx * tr.t + n0[0] * 0.01, cy + dy * tr.t + n0[1] * 0.01, cz + dz * tr.t + n0[2] * 0.01]; J.pos.set(P0, p * 3); J.nor.set(n0, p * 3);
      const lit = (P: number[], n: number[]) => { const c = n[0] * L[0] + n[1] * L[1] + n[2] * L[2]; return c > 0 && tr.closest(P[0], P[1], P[2], L[0], L[1], L[2], 1e9, true) < 0 ? c : 0; };
      const d0 = lit(P0, n0); for (let c = 0; c < 3; c++) J.D[p * 3 + c] = d0 * J.sunE[c];
      for (let q = 0; q < J.spp; q++) {
        let P = P0, n = n0; const T = [1, 1, 1];
        for (let d = 0; d < 8; d++) {
          const u = rnd(), ph = rnd() * 6.283185307, r = Math.sqrt(u), h = Math.sqrt(1 - u), sg = n[2] >= 0 ? 1 : -1, k = -1 / (sg + n[2]), m = n[0] * n[1] * k, X = r * Math.cos(ph), Z = r * Math.sin(ph);
          const ex = X * (1 + sg * n[0] * n[0] * k) + Z * m + h * n[0], ey = X * sg * m + Z * (sg + n[1] * n[1] * k) + h * n[1], ez = -X * sg * n[0] - Z * n[1] + h * n[2];
          const f = tr.closest(P[0], P[1], P[2], ex, ey, ez);
          if (f < 0) { if (ey > 0) { const c0 = d === 0 ? 0 : d === 1 ? 3 : 4; for (let c = 0; c < 3; c++) J.E[(p * CH + c0) * 3 + c] += T[c] * J.skyE[c] / J.spp; } break; }
          if (tr.back && !(J.flags[f] & TWO_SIDED)) break;
          normal(f, ex, ey, ez); const n1 = [...N], P1 = [P[0] + ex * tr.t + n1[0] * 0.01, P[1] + ey * tr.t + n1[1] * 0.01, P[2] + ez * tr.t + n1[2] * 0.01];
          for (let c = 0; c < 3; c++) T[c] *= J.albedo[f * 3 + c];
          const e = lit(P1, n1); if (e) { const c0 = d === 0 ? 1 : 2; for (let c = 0; c < 3; c++) J.E[(p * CH + c0) * 3 + c] += T[c] * e * J.sunE[c] / J.spp; }
          P = P1; n = n1;
        }
      }
    }
    parentPort!.postMessage(y);
  });
} else {
  const argv = process.argv.slice(2), arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
  const [W, H] = arg('size', '320x180').split('x').map(Number), time = arg('time', '15:00'), min = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)), sunK = Number(arg('sun', '1.7')), expo = Number(arg('exp', '0.72')), t0 = Date.now();
  const { soup } = await buildScene([-136, 184, -284, 80], 150, 1974), sf = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4));
  const albedo = sf(soup.albedo.length); albedo.set(soup.albedo); const flags = new Uint8Array(new SharedArrayBuffer(soup.flags.length)); flags.set(soup.flags);
  const from = [-28.2, 1.6, -20.6], to = [-32.7, 3.2, -16.3], d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), F = d.map((v) => v / l), hl = Math.hypot(F[0], F[2]), R = [-F[2] / hl, F[0] / hl], U = [-F[1] * F[0] / hl, hl, -F[1] * F[2] / hl];
  const el = sunPosition(GI_DATE, min).elevation, sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, day = sm(-4, 12, el), gold = 1 - sm(2, 18, el), mix = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * gold);
  // Atmosphere.ts, clear, neutral fill
  const sunI = 3.1 * sunK * day * (1 - 0.45 * gold), sunE = mix([1, 0.95, 0.86], [1, 0.62, 0.36]).map((v) => v * sunI), skyE = mix([0.6, 0.69, 0.84], [0.36, 0.41, 0.56]).map((v) => v * (1.5 * day + 0.2 + 1.4 * gold * day));
  const job: Job = { bvh: buildBvh(soup.position, soup.index), albedo, flags, W, H, spp: Number(arg('spp', '96')), cam: [from[0], from[1] + 0.15, from[2], ...F, R[0], R[1], ...U, Math.tan(Math.PI / 6)], sun: sunVector(GI_DATE, min), sunE, skyE, E: sf(W * H * CH * 3), D: sf(W * H * 3), hit: new Int32Array(new SharedArrayBuffer(W * H * 4)), pos: sf(W * H * 3), nor: sf(W * H * 3) };
  void heightAt; // board.ts adds no terrain here either: World has no heightAt, so its cameras stand on y = 0.15
  await new Promise<void>((res, rej) => { let next = 0, done = 0; for (let k = 0; k < Math.min(H, os.cpus().length); k++) { const w = new Worker(new URL(import.meta.url), { workerData: job }); w.on('error', rej); w.on('message', () => { if (++done >= H) { res(); return; } if (next < H) w.postMessage(next++); }); w.postMessage(next++); } });
  console.log(`traced in ${((Date.now() - t0) / 1000).toFixed(0)} s; sun E ${sunE.map((v) => v.toFixed(2))}, open sky E ${skyE.map((v) => v.toFixed(2))}`);
  // the volume at a point (raw bake, trilinear, BakedLight's offset)
  const raw = path.join(ROOT, 'tools/gi/out/madison'), h = JSON.parse(fs.readFileSync(`${raw}.json`, 'utf8')) as GiHeader, rd = (n: string) => { const b = fs.readFileSync(`${raw}.${n}`); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); }, sky = rd('sky'), A = rd('a'), B = rd('b'), Z = h.layers.length * 3, kb = sunBlend(h.sunKeys, min), g = h.grids[0];
  const vol = (P: number[], n: number[]) => { const f = [0, 1, 2].map((e) => Math.min(g.dims[e] - 1.001, Math.max(0, (P[e] + n[e] * 0.55 - g.origin[e]) / g.cell[e]))), i0 = f.map(Math.floor), o = [0, 0, 0]; // sky, sun bounce, sky bounce (luminance)
    for (let m = 0; m < 8; m++) { const c = [m & 1, (m >> 1) & 1, m >> 2], w = c.reduce((s, v, e) => s * (v ? f[e] - i0[e] : 1 - f[e] + i0[e]), 1), p = ((i0[2] + c[2]) * g.dims[1] + i0[1] + c[1]) * g.dims[0] + i0[0] + c[0];
      o[0] += w * Y(skyE) * (sky[p * 4] + sky[p * 4 + 1] * n[0] + sky[p * 4 + 2] * n[1] + sky[p * 4 + 3] * n[2]); const E = (q: number, light: number[]) => Y([0, 1, 2].map((e) => A[p * Z + q * 3 + e] * light[e])) + Y(light) * (B[p * Z + q * 3] * n[0] + B[p * Z + q * 3 + 1] * n[1] + B[p * Z + q * 3 + 2] * n[2]);
      o[1] += w * (E(1 + kb.i, sunE) * (1 - kb.t) + E(1 + kb.j, sunE) * kb.t); o[2] += w * E(0, skyE); } return o.map((v) => Math.max(0, v)); };
  const Y = (c: ArrayLike<number>) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  const patches: Record<string, number[]> = { pier: [430, 220, 480, 490], brick: [430, 60, 530, 135], pavement: [100, 480, 300, 530], enamel: [300, 190, 400, 215] };
  for (const [name, [x0, y0, x1, y1]] of Object.entries(patches)) {
    const e = Array(CH).fill(0).map(() => [0, 0, 0]), D = [0, 0, 0], al = [0, 0, 0], vo = [0, 0, 0]; let n = 0;
    for (let y = Math.floor(y0 * H / 540); y < y1 * H / 540; y++) for (let x = Math.floor(x0 * W / 960); x < x1 * W / 960; x++) { const p = y * W + x, f = job.hit[p]; if (f < 0) continue; n++; for (let k = 0; k < CH; k++) for (let c = 0; c < 3; c++) e[k][c] += job.E[(p * CH + k) * 3 + c]; for (let c = 0; c < 3; c++) { D[c] += job.D[p * 3 + c]; al[c] += albedo[f * 3 + c]; } vol([...job.pos.subarray(p * 3, p * 3 + 3)], [...job.nor.subarray(p * 3, p * 3 + 3)]).forEach((v, c) => { vo[c] += v; }); }
    const E = e.map((v) => Y(v) / n), tot = E.reduce((a, b) => a + b, 0), rgb = [0, 1, 2].map((c) => e.reduce((s, v) => s + v[c], 0) / n), V = vo.map((v) => v / n), vt = V[0] + V[1] + V[2], pc = (v: number, t: number) => `${(100 * v / t).toFixed(0)}%`;
    console.log(`${name.padEnd(9)} albedo ${(Y(al) / n * 100).toFixed(1)}% | TRUTH indirect ${tot.toFixed(3)}: sky ${pc(E[0], tot)}, sun 1st bounce ${pc(E[1], tot)}, later ${pc(E[2], tot)}, sky 1st bounce ${pc(E[3], tot)}, later ${pc(E[4], tot)}; red/blue ${(rgb[0] / rgb[2]).toFixed(2)}; direct sun ${(Y(D) / n).toFixed(2)} | VOLUME ${vt.toFixed(3)} (${pc(vt, tot)} of truth): sky ${pc(V[0], vt)}, sun bounce ${pc(V[1], vt)}, sky bounce ${pc(V[2], vt)}`);
  }
  // three's AgX, sRGB, then the look's contrast and saturation (render/look.ts: 1.2 / 1.25)
  const M = (m: number[], v: number[]) => [0, 1, 2].map((r) => m[r] * v[0] + m[r + 3] * v[1] + m[r + 6] * v[2]);
  const toned = (v: number[], pow: number, sat: number) => {
    let c = M([0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956], v.map((x) => x * expo)); c = M([0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859], c);
    c = c.map((x) => Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-10)) + 12.47393) / (4.026069 + 12.47393)))).map((x) => { const a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232; });
    c = M([1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405], c).map((x) => Math.max(0, x) ** 2.2);
    c = M([1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187], c).map((x) => Math.min(1, Math.max(0, x))).map((x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) ** pow);
    const y = Y(c); return c.map((x) => Math.min(1, Math.max(0, y + (x - y) * sat)));
  };
  const out = path.resolve(ROOT, arg('out', 'shots/gi/ref.png')); fs.mkdirSync(path.dirname(out), { recursive: true });
  for (const [tag, pow, sat] of [['', 1.2, 1.25], ['.nocontrast', 1, 1]] as [string, number, number][]) {
    const px = Buffer.alloc(W * H * 3); for (let p = 0; p < W * H; p++) { const f = job.hit[p], v = f < 0 ? [0.45, 0.6, 0.85] : [0, 1, 2].map((c) => { let E = job.D[p * 3 + c]; for (let k = 0; k < CH; k++) E += job.E[(p * CH + k) * 3 + c]; return E * albedo[f * 3 + c] / Math.PI; }); toned(v, pow, sat).forEach((x, c) => { px[p * 3 + c] = Math.round(x * 255); }); }
    const ppm = `${out}.ppm`; fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px])); execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2])', ppm, out.replace(/\.png$/, `${tag}.png`)]); fs.rmSync(ppm);
    const m = Object.fromEntries(Object.entries(patches).map(([k, [x0, y0, x1, y1]]) => { let s = 0, n = 0; for (let y = Math.floor(y0 * H / 540); y < y1 * H / 540; y++) for (let x = Math.floor(x0 * W / 960); x < x1 * W / 960; x++) { const o = (y * W + x) * 3; s += Y([px[o], px[o + 1], px[o + 2]]); n++; } return [k, +(s / n).toFixed(1)]; }));
    console.log(`picture${tag || ' (look=hdr)'}, 0-255:`, JSON.stringify(m));
  }
  process.exit(0);
}
