/**
 * Exteriors material sets: content/exteriors/materials.json → public/textures/exteriors/<id>/{albedo,normal,orm}.
 *   npx tsx tools/exteriors/materials.ts [--stage board1] [--only id,id] [--force]
 * Poly Haven sets come from its public API (2K JPG: diff, nor_gl, arm = AO/rough/metal, disp); ambientCG sets from the
 * 2K-JPG zip. Masters live in tools/textures/masters/exteriors/ (gitignored). Encoding is engine's tools/textures/ktx2.ts
 * (same tiers and repo-size policy as the engine library). 'engine:' sets already ship in public/textures/materials/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

interface SetDef { id: string; src: string; tile: number; tint?: [number, number, number]; stage: string; use: string }
const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : null);
const stage = opt('stage'), only = opt('only') ? new Set(opt('only')!.split(',')) : null, force = args.includes('--force');
const lib = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/exteriors/materials.json'), 'utf8')) as { sets: SetDef[] };
const MASTERS = path.join(ROOT, 'tools/textures/masters/exteriors'), OUT = path.join(ROOT, 'public/textures/exteriors');
fs.mkdirSync(MASTERS, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const curl = (url: string, file: string) => { if (!fs.existsSync(file)) execFileSync('curl', ['-sfL', '--retry', '3', '-A', 'tenderloin74-exteriors/1.0', '-o', file, url], { stdio: 'inherit' }); };

const list: { src: string; out: string; kind: 'color' | 'normal' | 'data' }[] = [];
const picked = lib.sets.filter((s) => !s.src.startsWith('engine:') && (!only || only.has(s.id)) && (!stage || s.stage === stage));
for (const s of picked) {
  const [host, name] = s.src.split(':'), dir = path.join(MASTERS, name); fs.mkdirSync(dir, { recursive: true });
  const maps: Record<string, string | null> = { color: null, normal: null, ao: null, rough: null, metal: null, arm: null, disp: null };
  if (host === 'polyhaven') {
    const files = JSON.parse(execFileSync('curl', ['-sf', '-A', 'tenderloin74-exteriors/1.0', `https://api.polyhaven.com/files/${name}`]).toString());
    const get = (key: string, ext = 'jpg') => { const f = files[key]?.['2k']?.[ext] ?? files[key]?.['2k']?.png; if (!f) return null; const out = path.join(dir, path.basename(f.url)); curl(f.url, out); return out; };
    maps.color = get('Diffuse'); maps.normal = get('nor_gl'); maps.arm = get('arm'); maps.disp = get('Displacement');
  } else if (host === 'ambientcg') {
    const zip = path.join(MASTERS, `${name}_2K-JPG.zip`);
    curl(`https://ambientcg.com/get?file=${name}_2K-JPG.zip`, zip);
    execFileSync('unzip', ['-q', '-o', zip, '-d', dir]);
    const find = (tag: string) => fs.readdirSync(dir).map((f) => path.join(dir, f)).find((f) => /\.(jpg|png)$/.test(f) && f.replace(/\.(jpg|png)$/, '').endsWith(`_${tag}`)) ?? null;
    maps.color = find('Color'); maps.normal = find('NormalGL'); maps.ao = find('AmbientOcclusion'); maps.rough = find('Roughness'); maps.metal = find('Metalness'); maps.disp = find('Displacement');
  } else if (host !== 'own') throw new Error(`unknown source ${s.src}`);
  if (host !== 'own' && (!maps.color || !maps.normal)) throw new Error(`${s.id}: missing colour or normal map`);
  const packed = path.join(MASTERS, 'packed', s.id); fs.mkdirSync(packed, { recursive: true });
  if (host === 'own') { const [script, what] = name.split('/'); execFileSync('python3', ['-I', path.join(ROOT, 'tools/exteriors', `${script}.py`), what, packed], { stdio: 'inherit' }); } // drawn by a script of ours
  else if (force || !fs.existsSync(path.join(packed, 'orm.png'))) {
    execFileSync('python3', ['-I', '-c', `
import sys, json, os
from PIL import Image
m, out, tint = json.loads(sys.argv[1]), sys.argv[2], json.loads(sys.argv[3])
col = Image.open(m['color']).convert('RGB'); size = col.size
if tint:
    col = Image.merge('RGB', [c.point(lambda v, k=k: min(255, int(v * k + 0.5))) for c, k in zip(col.split(), tint)])
col.save(os.path.join(out, 'albedo.png'))
Image.open(m['normal']).convert('RGB').resize(size).save(os.path.join(out, 'normal.png'))
def grey(f, d): return Image.open(f).convert('L').resize(size) if f else Image.new('L', size, d)
if m.get('arm'):
    a, r, me = Image.open(m['arm']).convert('RGB').resize(size).split()
else:
    a, r, me = grey(m.get('ao'), 255), grey(m.get('rough'), 160), grey(m.get('metal'), 0)
Image.merge('RGBA', [a, r, me, grey(m.get('disp'), 128)]).save(os.path.join(out, 'orm.png'))
print('packed', out, size)`, JSON.stringify(maps), packed, JSON.stringify(s.tint ?? null)], { stdio: 'inherit' });
  }
  const o = path.relative(ROOT, path.join(OUT, s.id));
  list.push({ src: path.relative(ROOT, path.join(packed, 'albedo.png')), out: `${o}/albedo`, kind: 'color' });
  list.push({ src: path.relative(ROOT, path.join(packed, 'normal.png')), out: `${o}/normal`, kind: 'normal' });
  list.push({ src: path.relative(ROOT, path.join(packed, 'orm.png')), out: `${o}/orm`, kind: 'data' });
}
const listFile = path.join(ROOT, 'tools/textures/scratch/exteriors.list.json');
fs.mkdirSync(path.dirname(listFile), { recursive: true });
fs.writeFileSync(listFile, JSON.stringify(list, null, 1));
if (list.length) execFileSync('npx', ['tsx', path.join(ROOT, 'tools/textures/ktx2.ts'), listFile, ...(force ? ['--force'] : [])], { stdio: 'inherit', cwd: ROOT });
const index = lib.sets.map((s) => ({ id: s.id, src: s.src, tile: s.tile, stage: s.stage, base: s.src.startsWith('engine:') ? `textures/materials/${s.src.slice(7)}` : `textures/exteriors/${s.id}` }));
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ licence: 'CC0 1.0 (Poly Haven, ambientCG; own: drawn by our own scripts)', sets: index }, null, 1));
console.log(`exteriors materials: ${picked.length} sets encoded → ${path.relative(ROOT, OUT)}`);
