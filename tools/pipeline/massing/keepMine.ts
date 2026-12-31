/**
 * The city's public sources change, so a build today moves tiles nobody touched. This keeps only what the change in tools/pipeline/massing did:
 *   1. with the old lists: npm run data:shapes, copy public/data to <base>/data and src/world/houseIds.json to <base>; git checkout public/data src/world
 *   2. with the new lists: npm run data:shapes
 *   3. npx tsx tools/pipeline/massing/keepMine.ts <base>      files: committed + (new - base)
 */
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { mergeTile, mergeJson } from './graft';
const B = process.argv[2], git = (f: string) => execFileSync('git', ['show', `HEAD:${f}`], { maxBuffer: 1 << 28 }), all = execFileSync('git', ['ls-files', 'public/data', 'data/building_ids.json', 'src/world/houseIds.json']).toString().trim().split('\n');
const W: string[] = [];
for (const f of all) { const b = `${B}/${f.startsWith('public/data/') ? f.slice(7) : f.split('/').pop()}`; if (!fs.existsSync(b)) { console.log('no base', f); continue; } const o = fs.readFileSync(b), n = fs.readFileSync(f), h = git(f);
  if (o.equals(n)) { if (!h.equals(n)) fs.writeFileSync(f, h); continue; }
  if (h.equals(o)) { W.push(f); continue; }
  if (f.endsWith('.bin')) { fs.writeFileSync(f, mergeTile(o, n, h)); W.push(f + ' merged'); }
  else if (f.endsWith('world.json')) { const w = JSON.parse(h.toString()), nn = new Map(JSON.parse(n.toString()).chunks.map((c: any) => [c.key, c])), oo = new Map(JSON.parse(o.toString()).chunks.map((c: any) => [c.key, c])); for (const c of w.chunks) { const x: any = nn.get(c.key), y: any = oo.get(c.key); for (const k of Object.keys(c)) if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) c[k] = k === 'bytes' ? 0 : x[k]; } fs.writeFileSync(f, JSON.stringify(w)); W.push('world'); }
  else { const notes: string[] = []; const m = mergeJson(JSON.parse(o.toString()), JSON.parse(n.toString()), JSON.parse(h.toString()), f, notes); fs.writeFileSync(f, JSON.stringify(m) + (h.toString().endsWith('\n') ? '\n' : '')); W.push(f + ' json ' + notes.slice(0, 5).join('; ')); } }
const w = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')); for (const c of w.chunks) c.bytes = fs.statSync(`public/data/chunks/${c.key}.bin`).size; fs.writeFileSync('public/data/world.json', JSON.stringify(w));
console.log(W.join('\n'));
execFileSync('npx', ['tsx', 'tools/pipeline/massing/houseIds.ts'], { stdio: 'inherit' });
