/**
 * MakeHuman CC0 system hair (makehuman_system_assets_cc0.zip, hair/*: alpha-card meshes with 2048² RGBA strand
 * textures, each .mhclo: "explicitly released as CC0 in september 2020") as hair assets bound to our body. Like the
 * garments (build-mh-garments.ts), a MakeHuman hair is bound to the hm08 base mesh by barycentric weights plus scaled
 * offsets, so the runtime's fitMh (build/garmentFit.ts) evaluates it on any morphed body; the character then conforms it
 * to a baked head's scalp (heads/rocketbox.ts conformHairTo) and draws it with the card-hair material (build/mhHair.ts).
 * Oversight (boards 99-101): our procedural cards read as cut paper and straw; these are authored, layered cards.
 *
 *   npx tsx tools/characters/build-mh-hair.ts
 * Input: data/raw/characters/mh_hair/hair/<id>/ (unzip -o makehuman_system_assets_cc0.zip 'hair/*').
 * Output: public/characters/rbh/<id>.bin + <id>_c.webp (RGBA, 2048²) + index.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { writeContainer } from '../../src/characters/format.ts';
import { JOINTS, LANDMARKS } from '../../src/characters/rig.ts';
import { parseObj } from './lib/io.ts';

const RAW = path.resolve(import.meta.dirname, '../../data/raw/characters');
const SRC = path.join(RAW, 'mh_hair/hair');
const OUT = path.resolve(import.meta.dirname, '../../public/characters/rbh');
fs.mkdirSync(OUT, { recursive: true });

// --- the compact vertex order of our body (same rule as build-body.ts / build-mh-garments.ts) ---------------------
const base = parseObj(fs.readFileSync(path.join(RAW, 'base.obj'), 'utf8'));
const skel = JSON.parse(fs.readFileSync(path.join(RAW, 'default.mhskel'), 'utf8'));
const GROUPS = ['body', 'helper-tights', 'helper-skirt', 'helper-hair', 'helper-l-eye', 'helper-r-eye', 'helper-upper-teeth', 'helper-lower-teeth', 'lashes'];
const groupOf = (g: string) => (/eyelashes/.test(g) ? 8 : GROUPS.indexOf(g));
const NSRC = base.v.length / 3, keep = new Uint8Array(NSRC);
for (const f of base.faces) if (groupOf(f.group) >= 0) for (const v of f.v) keep[v] = 1;
const jv = (names: string[]) => names.flatMap((n) => skel.joints[n] as number[]);
for (const j of JOINTS) for (const v of jv(j.mhHead)) keep[v] = 1;
for (const l of Object.values(LANDMARKS)) for (const v of jv(l)) keep[v] = 1;
const compactOf = new Int32Array(NSRC).fill(-1);
let NK = 0; for (let v = 0; v < NSRC; v++) if (keep[v]) compactOf[v] = NK++;
const C = (v: number) => { const c = compactOf[v]; if (c < 0) throw new Error(`base vertex ${v} not in the compact body`); return c; };

const index: { id: string; source: string; licence: string; bytes: number; tris: number }[] = [];
for (const id of fs.readdirSync(SRC).sort()) {
  const dir = path.join(SRC, id);
  const clo = fs.readdirSync(dir).find((f) => f.endsWith('.mhclo'));
  if (!clo) continue;
  const text = fs.readFileSync(path.join(dir, clo), 'utf8').split('\n');
  // licence gate: the system assets carry the CC0 release in their header comment
  if (!text.some((l) => /explicitly released as CC0/.test(l))) throw new Error(`${id}: no CC0 release statement`);
  const head = (k: string) => text.find((l) => l.startsWith(k + ' '))?.split(/\s+/).slice(1);
  if (head('basemesh')?.[0] !== 'hm08') throw new Error(`${id}: not hm08`);
  const sc = (k: string) => { const h = head(k); if (h) return [C(+h[0]), C(+h[1]), +h[2] * 0.1]; const sh = head(k.replace('_scale', '').replace(/^(.)/, 'shear_$1'))!; return [C(+sh[0]), C(+sh[1]), Math.abs(+sh[2] - +sh[3]) * 0.1]; };
  const scales = [sc('x_scale'), sc('y_scale'), sc('z_scale')];
  const ref: number[] = [], w: number[] = [], off: number[] = [];
  let mode = '';
  for (const raw of text) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (/^verts\b/.test(l)) { mode = 'v'; continue; }
    // keywords may sit between 'verts' and its data (bob01: 'material' right after 'verts 0'): a keyword ends the block
    // only once data has started
    if (/^[a-z_]+/.test(l)) { if (mode === 'v' && ref.length) mode = ''; continue; }
    if (mode !== 'v') continue;
    const p = l.split(/\s+/);
    if (p.length === 1) { ref.push(C(+p[0]), C(+p[0]), C(+p[0])); w.push(1, 0, 0); off.push(0, 0, 0); }
    else { ref.push(C(+p[0]), C(+p[1]), C(+p[2])); w.push(+p[3], +p[4], +p[5]); off.push(+p[6] * 0.1, +p[7] * 0.1, +p[8] * 0.1); }
  }
  const obj = parseObj(fs.readFileSync(path.join(dir, head('obj_file')![0]), 'utf8'));
  if (obj.v.length / 3 !== ref.length / 3) throw new Error(`${id}: ${obj.v.length / 3} obj verts vs ${ref.length / 3} bindings`);
  // split vertices per (vertex, uv)
  const key = new Map<string, number>(), src: number[] = [], uv: number[] = [], idx: number[] = [];
  const corner = (v: number, t: number) => { const k = `${v}/${t}`; let o = key.get(k); if (o === undefined) { o = src.length; key.set(k, o); src.push(v); uv.push(obj.vt[t * 2], obj.vt[t * 2 + 1]); } return o; };
  for (const f of obj.faces) { const c = f.v.map((v, i) => corner(v, f.t[i])); for (let i = 1; i + 1 < c.length; i++) idx.push(c[0], c[i], c[i + 1]); }
  const R: number[] = [], W: number[] = [], O: number[] = [];
  for (const s of src) for (let a = 0; a < 3; a++) { R.push(ref[s * 3 + a]); W.push(w[s * 3 + a]); O.push(off[s * 3 + a]); }
  const n = src.length;
  // texture: the RGBA strand map, 1024², alpha kept (the material alpha-tests it with alpha-to-coverage)
  const mat = fs.readFileSync(path.join(dir, head('material')![0]), 'utf8');
  const tex = path.join(dir, path.basename(mat.match(/^diffuseTexture\s+(\S+)/m)![1]));
  execFileSync('python3', ['-I', '-c', `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGBA')\nim=im if im.size[0]==2048 else im.resize((2048,2048),Image.LANCZOS)\nim.save(sys.argv[2],'WEBP',quality=88,method=6)`, tex, path.join(OUT, `${id}_c.webp`)]);
  const meta = { id, kind: 'mh', hair: true, source: `MakeHuman system assets hair/${id}`, licence: 'CC0 1.0 (MakeHuman system assets, "explicitly released as CC0 in september 2020")', scales: [scales], tex: 2048, maps: ['c'], joints: {} };
  const blob = writeContainer(meta, { ref: Uint16Array.from(R), w: Float32Array.from(W), off: Float32Array.from(O), piece: new Uint8Array(n), uv: Uint16Array.from(uv.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 65535))), idx: n < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx), hide: new Uint16Array(0) });
  fs.writeFileSync(path.join(OUT, `${id}.bin`), Buffer.from(blob));
  const bytes = blob.byteLength + fs.statSync(path.join(OUT, `${id}_c.webp`)).size;
  index.push({ id, source: meta.source, licence: meta.licence, bytes, tris: idx.length / 3 });
  console.log(id.padEnd(12), 'verts', n, 'tris', idx.length / 3, 'KB', (bytes / 1024).toFixed(0));
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ licence: 'CC0 1.0 (MakeHuman system assets)', hair: index }, null, 1) + '\n');
