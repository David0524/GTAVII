/**
 * Garment kits → the engine's shared KTX2 tiers (tools/textures/ktx2.ts; loaded by src/render/Textures.ts).
 *   npx tsx tools/characters/ktx2-garments.ts [id,id,...] [--force]
 * For each MakeHuman kit in public/characters/rbg/index.json, the full-size WebP maps are the masters:
 *   <id>_c (colour, ETC1S sRGB) 2048/1024/512; <id>_n (normal, UASTC, hero: up to its 1024 master) 1024/512;
 *   <id>_r (roughness, UASTC data) 1024/512 (the engine's non-hero cap: roughness is low-frequency).
 * Output: <id>_<m>.<tier>.ktx2 + <id>_<m>.json, which the loader picks by quality preset (phone 512, medium 1K,
 * high 2K). Removes the older per-kit files (<id>_<m>.ktx2, <id>_<m>_lo.ktx2/.webp) and marks index.json
 * garments[].ktx2 with the maps encoded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DIR = path.join(ROOT, 'public/characters/rbg');
const args = process.argv.slice(2), force = args.includes('--force');
const only = args.find((a) => !a.startsWith('--'))?.split(',');
const index = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')) as { garments: { id: string; kind?: string; ktx2?: string[] }[] };
const kits = index.garments.filter((g) => g.kind === 'mh' && (!only || only.includes(g.id)));
const KIND: Record<string, { kind: 'color' | 'normal' | 'data'; hero?: boolean }> = { c: { kind: 'color' }, n: { kind: 'normal', hero: true }, r: { kind: 'data' } };
const list: { src: string; out: string; kind: string; hero?: boolean }[] = [];
for (const g of kits) {
  const maps: string[] = [];
  for (const m of ['c', 'n', 'r']) {
    const src = path.join(DIR, `${g.id}_${m}.webp`);
    if (!fs.existsSync(src)) continue;
    list.push({ src: path.relative(ROOT, src), out: path.relative(ROOT, path.join(DIR, `${g.id}_${m}`)), ...KIND[m] });
    maps.push(m);
  }
  g.ktx2 = maps;
}
const scratch = path.join(ROOT, 'tools/textures/scratch'); fs.mkdirSync(scratch, { recursive: true });
const listFile = path.join(scratch, 'garments.json');
fs.writeFileSync(listFile, JSON.stringify(list, null, 1));
execFileSync('npx', ['tsx', path.join(ROOT, 'tools/textures/ktx2.ts'), listFile, ...(force ? ['--force'] : [])], { stdio: 'inherit', cwd: ROOT });
// the older layout: one file per map plus a half-size phone set
for (const g of kits) for (const m of ['c', 'n', 'r']) for (const f of [`${g.id}_${m}.ktx2`, `${g.id}_${m}_lo.ktx2`, `${g.id}_${m}_lo.webp`]) {
  const p = path.join(DIR, f); if (fs.existsSync(p)) fs.unlinkSync(p);
}
fs.writeFileSync(path.join(DIR, 'index.json'), JSON.stringify(index, null, 1));
let bytes = 0; for (const f of fs.readdirSync(DIR)) if (/^mh_.*\.(ktx2|webp)$/.test(f)) bytes += fs.statSync(path.join(DIR, f)).size;
console.log(`kits: ${kits.length}; mh texture files now ${(bytes / 1048576).toFixed(1)} MiB`);
