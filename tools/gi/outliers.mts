/**
 * Cells of a light file far brighter than all their open neighbours: a window in the middle of a road, a probe inside a lamp (opening film, 2026-12-31: a man burnt out white for a second).
 *   npx tsx tools/gi/outliers.mts [madison w23 ...]      all blocks with a file when none is named; ends with 1 if one has any
 */
import fs from 'node:fs';
import path from 'node:path';
import { LightFile } from '../../src/render/gi/unpack';
import { LAYER_BYTES } from '../../src/render/gi/format';
const DIR = path.resolve(import.meta.dirname, '../../public/data/gi');
export interface Outlier { layer: string; x: number; y: number; z: number; value: number; around: number }
/** street cells where a layer, at its night or noon strength, gives over `least` and over `times` the brightest of the six open neighbours */
export async function outliers(file: string, times = 2.5, least = 0.6): Promise<{ cells: number; found: Outlier[] }> {
  const b = fs.readFileSync(file), found: Outlier[] = []; let cells = 0;
  for (const minutes of [720, 1080]) {
    const F = await LightFile.open(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, minutes), h = F.header, g = h.grids[0], [nx, ny, nz] = g.dims, m = F.rec[0].mask, n = nx * ny * nz, rank = new Int32Array(n).fill(-1); let r = 0; for (let p = 0; p < n; p++) if ((m[p >> 3] >> (p & 7)) & 1) rank[p] = r++; cells = r;
    h.layers.forEach((l, li) => { const q = F.rec[0].layers[li]; if (!q || (minutes !== 720 && !l.name.startsWith('sun'))) return; const gain = l.name.startsWith('sun') ? 4.65 : l.name.startsWith('shops') ? 2 : l.name === 'lamps' ? 1 : 1.2, Y = (p: number) => { const o = rank[p] * LAYER_BYTES, k = (c: number) => (q[o + c] / 255) ** 2; return (k(0) * 0.2126 + k(1) * 0.7152 + k(2) * 0.0722) * l.peak * gain; };
      for (let p = 0; p < n; p++) { if (rank[p] < 0) continue; const v = Y(p); if (v < least) continue; const i = p % nx, j = Math.floor(p / nx) % ny, k = Math.floor(p / (nx * ny)); let top = 0, open = 0;
        for (const [a, e, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = i + a, y = j + e, z = k + c; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const s = (z * ny + y) * nx + x; if (rank[s] < 0) continue; open++; top = Math.max(top, Y(s)); }
        if (open > 2 && v > times * top) found.push({ layer: l.name, x: g.origin[0] + i * g.cell[0], y: g.origin[1] + j * g.cell[1], z: g.origin[2] + k * g.cell[2], value: v, around: top }); } });
  }
  return { cells, found: found.sort((a, b2) => b2.value - a.value) };
}
if (process.argv[1]?.endsWith('outliers.mts')) {
  const ids = process.argv.slice(2).filter((a) => !a.startsWith('--')), files = ids.length ? ids.map((i) => (i.includes('/') ? i : path.join(DIR, `${i}.bin`))) : fs.readdirSync(DIR).filter((f) => f.endsWith('.bin') && !f.includes('.low.')).map((f) => path.join(DIR, f)); let bad = 0;
  for (const f of files) { const { cells, found } = await outliers(f); bad += found.length; console.log(`${path.basename(f)}: ${found.length} of ${cells} cells stand out`); for (const o of found.slice(0, 12)) console.log(`  ${o.layer} at ${o.x.toFixed(1)}, ${o.y.toFixed(1)} up, ${o.z.toFixed(1)}: ${o.value.toFixed(2)}, brightest neighbor ${o.around.toFixed(2)}`); }
  process.exitCode = bad ? 1 : 0;
}
