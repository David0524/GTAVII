/**
 * MakeHuman community clothes (CC0 / CC-BY, hm08 base mesh; docs/licenses/ASSETS.md) as garment
 * bases. A MakeHuman garment is bound to the base mesh itself: every garment vertex is a
 * barycentric combination of three base-mesh vertices plus an offset scaled by body measurements
 * (.mhclo), and it lists the body vertices it hides (delete_verts). Our body IS the hm08 base mesh
 * (compact vertex order, tools/characters/build-body.ts), so the binding carries over exactly: the
 * runtime (src/characters/build/rbGarment.ts, fitMh) evaluates it on any morphed body and takes
 * the skin weights from the bound body vertices.
 *
 *   npx tsx tools/characters/build-mh-garments.ts [--only id,id]
 *
 * Specs: tools/characters/mhg_specs.json. Output: public/characters/rbg/<id>.bin + textures (the
 * same folder and index as the Rocketbox garments; meta.kind = 'mh').
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

/** reference pairs for garments whose .mhclo has none (from toigo_basic_tucked_t-shirt.mhclo, CC0) */
const DEFAULT_SCALES = { x_scale: [5399, 11998, 1.434], y_scale: [791, 881, 2.4098], z_scale: [962, 5320, 2.0001] } as const;
/** CC-BY assets with no version stated, accepted one by one (see the gate below) */
const UNVERSIONED_CC_BY: Record<string, { sha256: string; licence: string }> = {
  // Elvaerwyn, "Elvs Male Shirt w/tie tucked1", MakeHuman community repository nid 1799
  elvs_male_shirt_tie_tucked1: { sha256: '3dd4b9f0c132435bc3431efb89c844030a538e8c2f06ef6ff575ef7d420a68dc', licence: 'CC-BY (version unstated; source: MakeHuman community repository, nid 1799)' },
};
import { writeContainer } from '../../src/characters/format.ts';
import { JOINTS, LANDMARKS } from '../../src/characters/rig.ts';
import { parseObj } from './lib/io.ts';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const RAW = path.resolve(import.meta.dirname, '../../data/raw/characters');
const OUT = path.resolve(import.meta.dirname, '../../public/characters/rbg');
const TMP = path.resolve(import.meta.dirname, 'scratch/rbg');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

interface Piece { dir: string; /** crowd tint slot (MeshBuilder.slot: 1 top, 2 bottom, 3 outer, 5 accessory/tie) for the whole piece, and UV-rect overrides */ slot?: number; slotUV?: { slot: number; uv: [number, number, number, number][] }[]; /** fabric of the micro-detail layer: wool (herringbone suitings), twill (gabardine), jersey, poplin, cord, poly (sheen); UV rects may override (fabricUV) */ fabric?: string; fabricUV?: { fabric: string; uv: [number, number, number, number][] }[]; /** UV rects tagging restyle roles per vertex: lapel (1), shirt collar leaves (2) */ lapelUV?: [number, number, number, number][]; collarUV?: [number, number, number, number][]; recolor?: unknown[]; /** keep only faces whose texture centroid is in these UV rects (e.g. the trousers of a suit) */ keepUV?: [number, number, number, number][]; /** drop faces whose texture centroid falls in these UV rects (e.g. a tie, a fur trim) */ dropUV?: [number, number, number, number][] }
/** A garment or an outfit kit: one or more MakeHuman pieces merged into one mesh and one texture atlas (one draw). */
interface Spec extends Partial<Piece> { id: string; tex?: number; pieces?: Piece[] }

// --- the compact vertex order of our body (same rule as build-body.ts) ------------------------------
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
let NK = 0; const srcList: number[] = []; for (let v = 0; v < NSRC; v++) if (keep[v]) { compactOf[v] = NK++; srcList.push(v); }
const srcOf = (k: number) => srcList[k];
const C = (v: number) => { const c = compactOf[v]; if (c < 0) throw new Error(`base vertex ${v} not in the compact body`); return c; };

interface Loaded { rest: number[]; slot: number[]; fab: number[]; role: number[]; ref: number[]; w: number[]; off: number[]; uv: number[]; idx: number[]; hide: number[]; scales: number[][]; licence: string; author: string; dir: string; maps: { c?: string; n?: string; r?: string; b?: string }; dropped: number }
function loadPiece(pc: Piece): Loaded {
  const dir = path.join(RAW, 'mh_clothes', pc.dir);
  const clo = fs.readdirSync(dir).find((f) => f.endsWith('.mhclo'))!;
  const text = fs.readFileSync(path.join(dir, clo), 'utf8').split('\n');
  const head = (k: string) => text.find((l) => l.startsWith(k + ' '))?.split(/\s+/).slice(1);
  const licence = text.find((l) => l.startsWith('# license'))!.slice(10).trim(), author = text.find((l) => l.startsWith('# author'))!.slice(9).trim();
  // exact-asset allowlist (oversight 2026-12-10): CC-BY from the MakeHuman community repository with no version stated
  // (header and repository metadata both say only CC-BY). Accepted per asset, by file hash, never as a general rule; each
  // is attributed as modified in docs/licenses/ASSETS.md and CREDITS-MakeHuman.md (meeting CC BY 3.0 and 4.0 terms)
  const sha = createHash('sha256').update(fs.readFileSync(path.join(dir, clo))).digest('hex');
  const allowed = UNVERSIONED_CC_BY[pc.dir];
  const licenceOut = allowed && allowed.sha256 === sha ? allowed.licence : licence;
  if (!(allowed && allowed.sha256 === sha) && !/^(CC0|CC BY [34]\.0)$/.test(licence)) throw new Error(`${pc.dir}: licence ${licence} not allowed`);
  if (head('basemesh')?.[0] !== 'hm08') throw new Error(`${pc.dir}: not hm08`);
  // x_scale v1 v2 dist; older MakeClothes files give shear_x v1 v2 c1 c2 (the pair's reference coordinates): dist = |c1 - c2|
  const sc = (k: string) => {
    const h = head(k); if (h) return [C(+h[0]), C(+h[1]), +h[2] * 0.1]; // ref distance dm → m
    const sh = head(k.replace('_scale', '').replace(/^(.)/, 'shear_$1'));
    // neither (an older export with unscaled offsets: Elvaerwyn's shirt): the torso reference pairs of a CC0 shirt bound to the
    // same hm08 mesh (toigo_basic_tucked_t-shirt), so the offsets follow the body's measurements like the other kits'
    if (!sh) { const r = DEFAULT_SCALES[k as keyof typeof DEFAULT_SCALES]; return [C(r[0]), C(r[1]), r[2] * 0.1]; }
    return [C(+sh[0]), C(+sh[1]), Math.abs(+sh[2] - +sh[3]) * 0.1];
  };
  const scales = [sc('x_scale'), sc('y_scale'), sc('z_scale')];
  const ref: number[] = [], w: number[] = [], off: number[] = [], hide: number[] = [];
  let mode = '';
  for (const raw of text) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (/^verts\b/.test(l)) { mode = 'v'; continue; }
    if (/^delete_verts\b/.test(l)) { mode = 'd'; continue; }
    if (/^[a-z_]+/.test(l)) { mode = ''; continue; }
    const p = l.split(/\s+/);
    if (mode === 'v') {
      if (p.length === 1) { ref.push(C(+p[0]), C(+p[0]), C(+p[0])); w.push(1, 0, 0); off.push(0, 0, 0); }
      else { ref.push(C(+p[0]), C(+p[1]), C(+p[2])); w.push(+p[3], +p[4], +p[5]); off.push(+p[6] * 0.1, +p[7] * 0.1, +p[8] * 0.1); }
    } else if (mode === 'd') {
      for (let i = 0; i < p.length; i++) {
        if (p[i] === '-') continue;
        if (p[i + 1] === '-') { for (let v = +p[i]; v <= +p[i + 2]; v++) if (compactOf[v] >= 0) hide.push(compactOf[v]); i += 2; }
        else if (compactOf[+p[i]] >= 0) hide.push(compactOf[+p[i]]);
      }
    }
  }
  const obj = parseObj(fs.readFileSync(path.join(dir, head('obj_file')![0]), 'utf8'));
  if (obj.v.length / 3 !== ref.length / 3) throw new Error(`${pc.dir}: ${obj.v.length / 3} obj verts vs ${ref.length / 3} bindings`);
  const key = new Map<string, number>(), src: number[] = [], uv: number[] = [], idx: number[] = [];
  const corner = (v: number, t: number) => { const k = `${v}/${t}`; let o = key.get(k); if (o === undefined) { o = src.length; key.set(k, o); src.push(v); uv.push(obj.vt[t * 2], obj.vt[t * 2 + 1]); } return o; };
  let dropped = 0;
  for (const f of obj.faces) {
    if (pc.keepUV) {
      const cu = f.t.reduce((a, t) => a + obj.vt[t * 2], 0) / f.t.length, cv = f.t.reduce((a, t) => a + obj.vt[t * 2 + 1], 0) / f.t.length;
      if (!pc.keepUV.some(([u0, v0, u1, v1]) => cu >= u0 && cu <= u1 && cv >= v0 && cv <= v1)) { dropped++; continue; }
    }
    if (pc.dropUV) {
      const cu = f.t.reduce((a, t) => a + obj.vt[t * 2], 0) / f.t.length, cv = f.t.reduce((a, t) => a + obj.vt[t * 2 + 1], 0) / f.t.length;
      if (pc.dropUV.some(([u0, v0, u1, v1]) => cu >= u0 && cu <= u1 && cv >= v0 && cv <= v1)) { dropped++; continue; }
    }
    const c = f.v.map((v, i) => corner(v, f.t[i]));
    for (let i = 1; i + 1 < c.length; i++) idx.push(c[0], c[i], c[i + 1]);
  }
  // a partial piece (keepUV/dropUV) hides only the body vertices whose nearest garment vertex it kept
  let hidden = hide;
  if (pc.keepUV || pc.dropUV) {
    const kept = new Uint8Array(obj.v.length / 3); for (const s2 of src) kept[s2] = 1;
    hidden = hide.filter((k) => {
      const bv = srcOf(k), bx = base.v[bv * 3], by = base.v[bv * 3 + 1], bz = base.v[bv * 3 + 2];
      let best = -1, bd = Infinity;
      for (let g = 0; g < obj.v.length / 3; g++) { const d = (obj.v[g * 3] - bx) ** 2 + (obj.v[g * 3 + 1] - by) ** 2 + (obj.v[g * 3 + 2] - bz) ** 2; if (d < bd) { bd = d; best = g; } }
      return best >= 0 && kept[best] === 1;
    });
  }
  const inR = (rs: [number, number, number, number][] | undefined, u: number, v: number) => !!rs && rs.some(([u0, v0, u1, v1]) => u >= u0 && u <= u1 && v >= v0 && v <= v1);
  const role = src.map((_, i) => (inR(pc.lapelUV, uv[i * 2], uv[i * 2 + 1]) ? 1 : inR(pc.collarUV, uv[i * 2], uv[i * 2 + 1]) ? 2 : 0));
  const FAB: Record<string, number> = { wool: 0, twill: 1, jersey: 2, poplin: 3, cord: 4, poly: 5 };
  const fab = src.map((_, i) => { const o = pc.fabricUV?.find((f) => inR(f.uv, uv[i * 2], uv[i * 2 + 1])); return FAB[o?.fabric ?? pc.fabric ?? 'wool'] ?? 0; });
  const slot = src.map((_, i) => pc.slotUV?.find((f) => inR(f.uv, uv[i * 2], uv[i * 2 + 1]))?.slot ?? pc.slot ?? 3);
  // rest positions (MakeHuman units, dm) of the split vertices: for the crowd LOD simplification only
  const rest = src.flatMap((v) => [obj.v[v * 3] * 0.1, obj.v[v * 3 + 1] * 0.1, obj.v[v * 3 + 2] * 0.1]);
  const out: Loaded = { rest, slot, fab, role, ref: [], w: [], off: [], uv, idx, hide: hidden, scales, licence: licenceOut, author, dir: pc.dir, maps: {}, dropped };
  for (const s2 of src) for (let a = 0; a < 3; a++) { out.ref.push(ref[s2 * 3 + a]); out.w.push(w[s2 * 3 + a]); out.off.push(off[s2 * 3 + a]); }
  const mat = fs.readFileSync(path.join(dir, head('material')![0]), 'utf8');
  const texOf = (k: string) => { const t = mat.match(new RegExp(`^${k}\\s+(\\S+)`, 'm'))?.[1]; return t ? path.join(dir, path.basename(t)) : undefined; };
  // normal: the material's normal map, else a *norm*/*normal* image in the folder; bump (height) maps become normals in the atlas job
  const files = fs.readdirSync(dir);
  const findF = (re: RegExp) => { const f = files.find((x) => re.test(x) && /\.(png|jpe?g)$/i.test(x)); return f ? path.join(dir, f) : undefined; };
  out.maps = { c: texOf('diffuseTexture'), n: texOf('normalmapTexture') ?? findF(/norm/i), r: texOf('specularmapTexture') ?? texOf('specularTexture') ?? findF(/spec/i), b: texOf('bumpTexture') ?? findF(/bump/i) } as Loaded['maps'];
  return out;
}

function build(spec: Spec) {
  const pieces: Piece[] = spec.pieces ?? [{ ...spec, dir: spec.dir! }];
  const L = pieces.map(loadPiece);
  // atlas: pieces on a grid (1 → whole texture, 2 → halves stacked, 3-4 → quadrants)
  const T = spec.tex ?? 2048, grid = L.length === 1 ? [1, 1] : L.length === 2 ? [1, 2] : [2, 2];
  const cell = (k: number) => ({ u0: (k % grid[0]) / grid[0], v0: 1 - (Math.floor(k / grid[0]) + 1) / grid[1], du: 1 / grid[0], dv: 1 / grid[1] });
  const ref: number[] = [], w: number[] = [], off: number[] = [], uv: number[] = [], idx: number[] = [], piece: number[] = [];
  const role: number[] = [], fab: number[] = [], slot: number[] = [], rest: number[] = [];
  const hide = new Set<number>();
  L.forEach((p, k) => {
    const base = ref.length / 3, c = cell(k);
    ref.push(...p.ref); w.push(...p.w); off.push(...p.off);
    for (let i = 0; i < p.uv.length; i += 2) uv.push(c.u0 + Math.min(1, Math.max(0, p.uv[i])) * c.du, c.v0 + Math.min(1, Math.max(0, p.uv[i + 1])) * c.dv);
    for (const x of p.idx) idx.push(base + x);
    for (let i = 0; i < p.ref.length / 3; i++) piece.push(k);
    role.push(...p.role); fab.push(...p.fab); slot.push(...p.slot); rest.push(...p.rest);
    for (const h of p.hide) hide.add(h);
  });
  const n = ref.length / 3;
  // textures: each piece restyled at its cell size, composed into the atlas (python job), the WebP masters (KTX2 tiers: tools/characters/ktx2-garments.ts)
  const job = path.join(TMP, 'atlas.json');
  fs.writeFileSync(job, JSON.stringify({ size: T, grid, out: path.join(OUT, spec.id), pieces: L.map((p, k) => ({ maps: p.maps, recolor: pieces[k].recolor ?? [] })) }));
  execFileSync('python3', ['-I', path.resolve(import.meta.dirname, 'mhg_atlas.py'), job], { stdio: ['ignore', 'inherit', 'inherit'] });
  // crowd: per-vertex colour from the finished atlas (sRGB u8), and two simplified index sets over the
  // same vertices (meshopt collapses onto existing vertices, so every binding stays valid)
  const uvFile = path.join(TMP, 'uv.json'); fs.writeFileSync(uvFile, JSON.stringify(uv));
  const vcol = Uint8Array.from(JSON.parse(execFileSync('python3', ['-I', '-c', `
import sys, json
import numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((256, 256), Image.BOX)); H, W = im.shape[:2]
uv = json.load(open(sys.argv[2])); out = []
for i in range(0, len(uv), 2):
    x = min(W - 1, max(0, int(uv[i] * W))); y = min(H - 1, max(0, int((1 - uv[i + 1]) * H))); out += [int(c) for c in im[y, x]]
print(json.dumps(out))`, path.join(OUT, `${spec.id}_c.webp`), uvFile], { maxBuffer: 64 << 20 }).toString()));
  // mean texture luminance per tint slot (over the vertices; Rec.709 on sRGB/255): the runtime colours a kit
  // from the outfit as fabric colour × (texel luminance / slot mean), so one kit dresses any colour
  const slotLum = [0, 0, 0, 0, 0, 0, 0].map((_, k) => { let a = 0, n2 = 0; for (let v = 0; v < slot.length; v++) if (slot[v] === k) { const l = (0.2126 * vcol[v * 3] + 0.7152 * vcol[v * 3 + 1] + 0.0722 * vcol[v * 3 + 2]) / 255; if (l > 0.05) { a += l; n2++; } } return n2 ? +(a / n2).toFixed(4) : 0.5; });
  const P = Float32Array.from(rest), I = Uint32Array.from(idx);
  const lodIdx = (tris: number) => { const target = Math.min(I.length, tris * 3); const [ix] = MeshoptSimplifier.simplify(I, P, 3, target, 0.05, ['LockBorder']); return ix; };
  const l2 = lodIdx(3500), l3 = lodIdx(1100);
  const sz = (f: string) => (fs.existsSync(path.join(OUT, f)) ? fs.statSync(path.join(OUT, f)).size : 0);
  const sizes = { c: sz(`${spec.id}_c.webp`), n: sz(`${spec.id}_n.webp`), r: sz(`${spec.id}_r.webp`) };
  const licences = [...new Set(L.map((p) => `${p.licence} (${p.author}: ${p.dir})`))];
  const meta = { id: spec.id, kind: 'mh', source: L.map((p) => p.dir).join('+'), licence: `${licences.join('; ')}, MakeHuman community assets`, scales: L.map((p) => p.scales), tex: T, maps: ['c', 'n', 'r'], joints: {}, slotLum };
  const blob = writeContainer(meta, { ref: Uint16Array.from(ref), w: Float32Array.from(w), off: Float32Array.from(off), piece: Uint8Array.from(piece), role: Uint8Array.from(role), fab: Uint8Array.from(fab), slot: Uint8Array.from(slot), vcol, idx_l2: n < 65536 ? Uint16Array.from(l2) : l2, idx_l3: n < 65536 ? Uint16Array.from(l3) : l3, uv: Uint16Array.from(uv.map((x) => Math.round(x * 65535))), idx: n < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx), hide: Uint16Array.from([...hide]) });
  fs.writeFileSync(path.join(OUT, `${spec.id}.bin`), blob);
  const total = blob.length + sizes.c + sizes.n + sizes.r;
  console.log(spec.id.padEnd(20), meta.source.slice(0, 60).padEnd(40), 'verts', n, 'tris', idx.length / 3, 'dropped', L.reduce((a, p) => a + p.dropped, 0), 'hides', hide.size, 'crowd lods', l2.length / 3, l3.length / 3, 'KB', (total / 1024).toFixed(0), sizes);
  return { id: spec.id, source: meta.source, kind: 'mh', licence: meta.licence, bytes: total, tris: idx.length / 3 };
}

const specs = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'mhg_specs.json'), 'utf8')) as Spec[];
const idxFile = path.join(OUT, 'index.json');
const prev = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')).garments : [];
const done = specs.filter((s) => !only || only.includes(s.id)).map(build);
// keep the KTX2 marks of kits rebuilt with the same textures (re-run tools/characters/ktx2-garments.ts <id> --force after a recolour)
const kept = done.map((d) => ({ ...d, ...(prev.find((h: any) => h.id === d.id)?.ktx2 ? { ktx2: prev.find((h: any) => h.id === d.id).ktx2 } : {}) }));
fs.writeFileSync(idxFile, JSON.stringify({ licence: 'Rocketbox: MIT; MakeHuman community: per garment (CC0 / CC-BY, see docs/licenses/ASSETS.md)', garments: [...prev.filter((h: any) => !done.some((x) => x.id === h.id)), ...kept] }, null, 1));
