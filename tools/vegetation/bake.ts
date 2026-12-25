/**
 * Bake tree skeletons (vegetation stream): public/vegetation/skeletons.bin + skeletons.json.
 *   npx tsx tools/vegetation/bake.ts [--variants 4]
 * The runtime builds bark tubes and leaf cards from these per LOD and tier (a few ms per tree), so we ship ~0.5 MB of
 * skeletons instead of ~10 MB of meshes, and no generator runs on the phone.
 */
import fs from 'node:fs';
import path from 'node:path';
import { FORMS, SPECIES } from '../../src/vegetation/gen/species';
import { generateSkeleton, packSkeleton } from '../../src/vegetation/gen/tree';

const args = process.argv.slice(2);
const V = Number(args.includes('--variants') ? args[args.indexOf('--variants') + 1] : 4);
const OUT = path.resolve(import.meta.dirname, '../../public/vegetation');
fs.mkdirSync(OUT, { recursive: true });
const parts: Float32Array[] = []; let offset = 0;
const variants: { kind: number; key: string; seed: number; offset: number; nodes: number; form?: number }[] = [];
for (const sp of SPECIES) for (let v = 0; v < V; v++) {
  const seed = 1 + v * 17;
  const nodes = generateSkeleton(sp, seed); const a = packSkeleton(nodes);
  variants.push({ kind: sp.kind, key: sp.key, seed, offset, nodes: nodes.length });
  parts.push(a); offset += a.length;
  console.log(sp.key, v, nodes.length, 'nodes');
}
// street and young trees: two of each form, after the park trees (form: index into FORMS)
FORMS.slice(SPECIES.length).forEach((sp, f) => { for (let v = 0; v < 2; v++) {
  const seed = 3 + v * 23, nodes = generateSkeleton(sp, seed), a = packSkeleton(nodes);
  variants.push({ kind: sp.kind, key: sp.key, seed, offset, nodes: nodes.length, form: SPECIES.length + f }); parts.push(a); offset += a.length; console.log(sp.key, sp.H, 'm', v, nodes.length, 'nodes');
} });
const all = new Float32Array(offset); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
fs.writeFileSync(path.join(OUT, 'skeletons.bin'), Buffer.from(all.buffer));
fs.writeFileSync(path.join(OUT, 'skeletons.json'), JSON.stringify({ version: 1, floatsPerNode: 5, variants }, null, 1));
console.log(`skeletons.bin ${(all.byteLength / 1024).toFixed(0)} KiB, ${variants.length} variants`);
