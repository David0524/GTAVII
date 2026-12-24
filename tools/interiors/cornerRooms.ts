/**
 * A corner shop's side wall stands back from the side street. Exteriors' glass there sits up to 0.35 m inside the building line and
 * shows a painted room; a room built right up to the line put its dark back in front of that glass (Eighth Avenue and W 37th).
 * Generated units only; the street door does not move. Can be run again without harm.
 *   npx tsx tools/interiors/cornerRooms.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
const FILE = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex, IN = 0.55, r2 = (v: number) => Math.round(v * 100) / 100;
let n = 0, tight = 0;
for (const b of I.b as unknown[][]) { const F = b[13] as number[];
  for (const u of b[14] as (number | string)[][]) {
    if (I.kinds[u[0] as number] === 'hero' || (u[11] as number) & GONE || /^b\d+s\d+$/.test(String(u[16] ?? ''))) continue;
    const a = u[3] as number, ux = Math.cos(a), uz = Math.sin(a), w = u[4] as number, gap = (s: number) => {   // from the side wall at s to a side street's building line, or null
      let g: number | null = null; for (let k = 0; k < F.length; k += 5) { const [x0, z0, x1, z1] = F.slice(k, k + 4), L = Math.hypot(x1 - x0, z1 - z0); if (L < 3) continue; const ex = (x1 - x0) / L, ez = (z1 - z0) / L; if (Math.abs(ex * ux + ez * uz) > 0.35) continue;
        const px = (u[1] as number) + ux * s - uz * 2, pz = (u[2] as number) + uz * s + ux * 2, t = (px - x0) * ex + (pz - z0) * ez; if (t < 0 || t > L) continue; const d = Math.abs((px - x0) * -ez + (pz - z0) * ex) / Math.abs(ex * uz - ez * ux); if (d < IN) g = Math.min(g ?? 9, d); } return g; };
    const g0 = gap(0), g1 = gap(w); let lo = 0, hi = w; if (g0 !== null) lo = IN - g0; if (g1 !== null) hi = w - (IN - g1); if (hi - lo > w - 0.05) continue;
    const t = u[6] as number, half = Math.max((u[7] as number) / 2 + 0.25, Math.min(1.25, t, w - t)); if (t - half < lo) lo = Math.max(0, t - half); if (t + half > hi) hi = Math.min(w, t + half); if (hi - lo < 1.9 || hi - lo > w - 0.05) { tight++; continue; }
    u[1] = r2((u[1] as number) + ux * lo); u[2] = r2((u[2] as number) + uz * lo); u[4] = r2(hi - lo); u[6] = r2(t - lo); u[14] = r2((u[14] as number) + lo); n++;
  } }
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`${n} corner units stand back from the side street, ${tight} have no room to`);
