/**
 * How far apart are two light files of one block, as the game would show them?
 *   npx tsx tools/gi/compare.mts a.bin b.bin --box x0,x1,z0,z1 [--times 12:00,18:20,22:00]
 * 'in it' is mostly the inside of solid buildings, where a point counts as open or shut by chance: judge by the other rows.
 * Light at 1.6 m and 20 m up, six faces, every 3 m where people or walls can be; grouped by distance from the box. Difference as a share of b, over a floor of 2% of
 * the open sky's (by night: 0.01), so that black corners don't count. Median, 95th percentile, worst.
 */
import fs from 'node:fs';
import { LightFile } from '../../src/render/gi/unpack';
import { BOXES, fillBoxes, placeAt, sampleBox, TEX, type Block, type BoxName } from '../../src/render/gi/window';
import { clearSkyFill, sunTint } from '../../src/world/skyModel';
import { sunPosition } from '../../src/world/Clock';
const argv = process.argv.slice(2), arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; }, box = arg('box', '').split(',').map(Number);
const open = async (f: string, m: number) => { const b = fs.readFileSync(f); return LightFile.open(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, m); }, D = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], R = [0, 1, 16, 32, 48, 64, 96, 128, 200, 1e9];
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lum = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
for (const time of arg('times', '12:00,18:20,22:00').split(',')) {
  const m = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)), F = await Promise.all([open(argv[0], m), open(argv[1], m)]), h = F[0].header, el = sunPosition(h.date, m).elevation, sky = clearSkyFill(el), night = el < -8, I = 4.65 * ramp(-4, 12, el) * (1 - 0.45 * (1 - ramp(2, 18, el)));
  const L = { sky: night ? [0, 0, 0] : sky.rgb.map((v) => v * sky.level), fill: [0, 0, 0], ground: [0, 0, 0], sun: night ? [0, 0, 0] : sunTint(el).map((v) => v * I), minutes: m, lamps: night ? 170 / 520 : 0, shops: night ? 2 : 0 } as never, floor = night ? 0.01 : 0.02 * sky.level * lum(sky.rgb);
  const g = h.grids[0], x0 = g.origin[0], z0 = g.origin[2], x1 = x0 + g.dims[0], z1 = z0 + g.dims[2], bins = R.map(() => [] as number[]), T = [0, 1].map(() => new Uint8Array(TEX.w * TEX.h * TEX.d * 4)), c = [(x0 + x1) / 2, (z0 + z1) / 2];
  const parts = [c[0] - 90, c[0] + 90].flatMap((x) => [c[1] - 90, c[1] + 90].map((z) => [x, z]));
  parts.forEach(([cx, cz], q) => {
    const P = placeAt(cx, cz); F.forEach((f, i) => { const b: Block = { header: f.header, rec: f.rec, ground: f.ground }; fillBoxes({ near: [b], far: [], walls: [b], high: [] } as unknown as Record<BoxName, Block[]>, P, L, T[i]); });
    for (let x = x0 + 4; x < x1 - 4; x += 3) for (let z = z0 + 4; z < z1 - 4; z += 3) {
      if (parts.some(([a, b], o) => o < q && Math.abs(x - a) < 100 && Math.abs(z - b) < 100) || Math.abs(x - cx) > 100 || Math.abs(z - cz) > 100) continue;
      const d = Math.hypot(Math.max(0, box[0] - x, x - box[1]), Math.max(0, box[2] - z, z - box[3])), k = d === 0 ? 0 : R.findIndex((r) => d < r);
      for (const [B, y] of [[BOXES.near, 1.6], [BOXES.walls, 20]] as const) for (const n of D) { const [u, v] = T.map((t) => lum(sampleBox(t, B, x, y, z, n) as unknown as number[])); if (Math.max(u, v) < floor * 0.5) continue; bins[k].push(Math.abs(u - v) / Math.max(v, floor)); }
    }
  });
  console.log(`${time}   metres from the box: points, median, 95th percentile, worst`);
  bins.forEach((b, k) => { if (!b.length) return; b.sort((p, q) => p - q); const at = (s: number) => `${(b[Math.min(b.length - 1, Math.floor(b.length * s))] * 100).toFixed(1)}%`; console.log(`  ${k ? `${R[k - 1]} to ${R[k]}` : 'in it'}`.padEnd(16), String(b.length).padStart(7), at(0.5).padStart(8), at(0.95).padStart(8), at(1).padStart(9)); });
}
