/**
 * The same clothes at every distance (oversight, 2026-12-24): each baked person against the body the near ring builds from their seed
 * (crowd/buildWorker.ts: same outfit, same garment kit, LOD 1). Outline from the front and the side, and the colour of chest and legs.
 *   npx tsx tools/crowd/bake/match.ts <pool dir> <dir with the <i>.png pictures> [--most 12]      (- for the pictures: outlines only)   exit 1 when anybody differs
 * Outline: share of the two silhouettes together that only one of them fills, below the chin. A knee skirt against a long one is
 * about 0.25; a simplified mesh of the same clothes 0.03 to 0.07.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { BodyModel } from '../../../src/characters/body/BodyModel';
import { generateAppearance, dutyFit } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { kitFor } from '../../../src/characters/wardrobe/kits';
import { loadGarmentData, readyGarmentData } from '../../../src/characters/build/rbGarment';
import { assemble } from '../../../src/characters/build/assemble';
import { lin } from '../../../src/characters/build/garments';
import { formatReady } from '../../../src/characters/format';

const OUTLINE = 0.08, COLOUR = 0.12;
const [dir, pics] = process.argv.slice(2), most = process.argv.includes('--most') ? +process.argv[process.argv.indexOf('--most') + 1] : 1e9;
const real = globalThis.fetch; globalThis.fetch = (async (u: string) => (String(u).startsWith('public/') ? new Response(fs.readFileSync(String(u))) : real(u))) as typeof fetch;
const PX = 0.012, W = 150, H = 180;
type Tri = { pos: ArrayLike<number>; idx: ArrayLike<number>; keep: (v: number) => boolean };
/** which cells of a grid the triangles cover, looking along z (axis 0) or x (axis 2) */
function mask(t: Tri, axis: 0 | 2, y1: number): Uint8Array {
  const o = new Uint8Array(W * H), P = t.pos;
  for (let k = 0; k < t.idx.length; k += 3) {
    const v = [t.idx[k], t.idx[k + 1], t.idx[k + 2]]; if (!t.keep(v[0])) continue; const x = v.map((q) => P[q * 3 + axis] / PX + W / 2), y = v.map((q) => P[q * 3 + 1] / PX), A = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(A) < 1e-9) continue;
    for (let j = Math.max(0, Math.floor(Math.min(...y))); j <= Math.min(H - 1, Math.max(...y)); j++) { if (j * PX > y1) continue; for (let i = Math.max(0, Math.floor(Math.min(...x))); i <= Math.min(W - 1, Math.max(...x)); i++) { const px = i + 0.5, py = j + 0.5, u = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / A, w = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / A; if (u >= -0.02 && w >= -0.02 && u + w <= 1.02) o[j * W + i] = 1; } }
  }
  return o;
}
const apart = (a: Uint8Array, b: Uint8Array) => { let one = 0, any = 0; for (let k = 0; k < a.length; k++) { if (a[k] || b[k]) any++; if (a[k] !== b[k]) one++; } return one / Math.max(1, any); };

async function main() {
  await formatReady(); const b = fs.readFileSync('public/characters/body.bin'), body = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), people = JSON.parse(fs.readFileSync(path.join(dir, 'pool.json'), 'utf8')).people.slice(0, most);
  // the pictures' chest and legs, linear: small boxes in the middle of the front view
  const boxes = pics === '-' ? null : JSON.parse(execFileSync('python3', ['-I', '-c', `
import json,sys
from PIL import Image
import numpy as np
out={}
for a in sys.argv[2:]:
    i,h=a.split(':'); h=float(h); im=np.asarray(Image.open(sys.argv[1]+'/'+i+'.png').convert('RGB')).astype(float)/255; lin=np.where(im<=.04045,im/12.92,((im+.055)/1.055)**2.4); py=lambda y:int((h/2+.03+1.07-y)/2.14*256)
    out[i]=[np.median(lin[py(y1*h):py(y0*h),x0:x1].reshape(-1,3),0).tolist() for y0,y1,x0,x1 in((.64,.72,58,68),(.40,.46,62,70))]
print(json.dumps(out))`, pics, ...people.map((p: any) => `${p.i}:${generateAppearance(p.seed).stature}`)], { maxBuffer: 1e8 }).toString());
  const bad: string[] = [], all: { i: number; o: number }[] = [];
  for (const p of people) {
    const a0 = generateAppearance(p.seed), o = generateOutfit(p.seed ^ 0x5bd1e995, { sex: a0.sex, age: a0.age, archetype: p.archetype }), a = dutyFit(a0, o.uniform), shape = body.evaluate({ ...a.body, stature: a.stature });
    const kc = kitFor(o, a.sex, p.seed); if (kc && !readyGarmentData(kc.id)) await loadGarmentData('public/characters/rbg/', kc.id); const g = kc ? readyGarmentData(kc.id) : undefined;
    const colour = (s: number) => { const f = s === 1 ? o.top.fabric : s === 2 ? o.bottom.fabric : s === 3 ? o.outer?.fabric ?? o.top.fabric : s === 5 ? o.tie : null; return f ? lin(f.color) : null; };
    const near = assemble(body, shape, a, o, 1, false, { ...(kc && g ? { kit: { g, lod: 1, keep: kc.keep, style: kc.style, colour } } : {}), noStrands: true } as never), M = near.main, held = (near as unknown as { carried?: { v0: number; v1: number }[] }).carried ?? [];
    const f = fs.readFileSync(path.join(dir, `${p.i}.bin`)), n = p.verts, F = new Float32Array(n * 3); for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) F[v * 3 + c] = f.readFloatLE(v * 28 + c * 4);
    const idx = new Uint16Array(f.buffer.slice(f.byteOffset + n * 28, f.byteOffset + f.length)), top = a.stature * 0.84;
    const N: Tri = { pos: M.position, idx: M.index, keep: (v) => !held.some((r) => v >= r.v0 && v < r.v1) }, B: Tri = { pos: F, idx, keep: (v) => f[v * 28 + 15] === 0 };
    const out = Math.max(apart(mask(N, 0, top), mask(B, 0, top)), apart(mask(N, 2, top), mask(B, 2, top)));
    // near colours: what lies in the same two boxes, front-most
    const box = (y0: number, y1: number, x0: number, x1: number) => {
      const G = 9, z = new Float32Array(G * G).fill(-9), C: number[][] = Array.from({ length: G * G }, () => []), P = M.position, at = (g: number, lo: number, hi: number) => lo + (g + 0.5) / G * (hi - lo);
      for (let k = 0; k < M.index.length; k += 3) {
        const v = [M.index[k], M.index[k + 1], M.index[k + 2]]; if (!N.keep(v[0])) continue; const x = v.map((q) => P[q * 3]), y = v.map((q) => P[q * 3 + 1] / a.stature), A = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
        if (Math.abs(A) < 1e-9 || Math.max(...x) < x0 || Math.min(...x) > x1 || Math.max(...y) < y0 || Math.min(...y) > y1) continue;
        for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) { const px = at(c, x0, x1), py = at(r, y0, y1), u = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / A, w = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / A; if (u < 0 || w < 0 || u + w > 1) continue; const d = u * P[v[0] * 3 + 2] + w * P[v[1] * 3 + 2] + (1 - u - w) * P[v[2] * 3 + 2]; if (d > z[r * G + c]) { z[r * G + c] = d; C[r * G + c] = [0, 1, 2].map((q) => u * M.cA[v[0] * 3 + q] + w * M.cA[v[1] * 3 + q] + (1 - u - w) * M.cA[v[2] * 3 + q]); } }
      }
      const Q = C.filter((q) => q.length); return Q.length > 9 ? [0, 1, 2].map((c) => Q.map((q) => q[c]).sort((s, t) => s - t)[Q.length >> 1]) : null;
    };
    const pat = [o.outer ?? o.top, o.bottom].map((q) => ((q as { fabric?: { pattern?: string } })?.fabric?.pattern ?? 'solid') !== 'solid'), nc = [box(0.64, 0.72, -0.15, -0.04), box(0.40, 0.46, -0.13, -0.05)], sq = (v: number) => Math.sqrt(Math.max(0, v));
    const dc = nc.map((q, k) => (!q || !boxes || pat[k] ? 0 : Math.hypot(...q.map((v, c) => sq(v) - sq(boxes[p.i][k][c]))) / Math.sqrt(3)));
    all.push({ i: p.i, o: out }); if (out > OUTLINE || dc[0] > COLOUR || dc[1] > COLOUR) bad.push(`${p.i} ${p.sex < 0.5 ? 'woman' : 'man'} ${kc?.id ?? 'no kit'}: outline ${out.toFixed(2)}, chest ${dc[0].toFixed(2)}, legs ${dc[1].toFixed(2)}`);
  }
  all.sort((x, y) => y.o - x.o); console.log(`${people.length} people; outline apart: median ${all[all.length >> 1].o.toFixed(3)}, worst ${all.slice(0, 5).map((q) => `${q.i} ${q.o.toFixed(2)}`).join(', ')}`); console.log(bad.length ? `DIFFERENT CLOTHES near and far: ${bad.length}\n  ${bad.join('\n  ')}` : 'everybody wears the same clothes near and far');
  process.exit(bad.length ? 1 : 0);
}
void main();
