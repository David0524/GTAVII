/**
 * Rocketbox clothed bodies (MIT) as garment bases for the leads (and later the crowd archetypes).
 * Adults only: reads Assets/Avatars/Professions and Assets/Avatars/Adults, never Children.
 *
 *   npx tsx tools/characters/build-rb-garments.ts --repo /home/user/microsoft/microsoft-rocketbox [--only id,id]
 *
 * Per garment (tools/characters/rbg_specs.json): the body material's triangles minus the hands
 * and any bare skin (our body supplies hands, neck and skin; a substituted head sits on top),
 * welded, skinned to OUR joint indices (Biped bones mapped by name), with the Biped rest joint
 * positions as landmarks so the runtime fitter (src/characters/build/rbGarment.ts) can carry the
 * mesh onto any body's skeleton and girth. Textures are restyled for 1974 here (Lab recolour of
 * the cloth, masked regions such as the tie recoloured separately), then written as WebP.
 * Output: public/characters/rbg/<id>.bin, <id>_c.webp, <id>_n.webp, <id>_r.webp, index.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { writeContainer } from '../../src/characters/format.ts';
import { JOINT_INDEX as JI } from '../../src/characters/rig.ts';

(globalThis as any).document = { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) };
(globalThis as any).window = globalThis; (globalThis as any).self = globalThis;
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;

const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const repo = opt('--repo') ?? '/home/user/microsoft/microsoft-rocketbox';
const only = opt('--only')?.split(',');
const OUT = path.resolve(import.meta.dirname, '../../public/characters/rbg');
const TMP = path.resolve(import.meta.dirname, 'scratch/rbg');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

export interface Recolor { /** UV rectangles [u0,v0,u1,v1] (v up), or 'cloth' for every non-skin texel */ where: 'cloth' | [number, number, number, number][]; target: string; /** 0..1: how much of the source's lightness variation is kept around the target (default 1) */ keep?: number; pattern?: 'pinstripe' | 'check' | 'paisley' | 'herringbone' }
interface Spec { id: string; source: string; tex?: number; recolor?: Recolor[]; /** keep bare-skin triangles (e.g. none for a suit) */ keepSkin?: boolean }

/** Biped bone → our joint. Facial bones go to Head; unknown bones fall back to their parent's mapping. */
const BIPED: Record<string, string> = {
  Pelvis: 'pelvis', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck_01', Head: 'Head',
  L_Clavicle: 'clavicle_l', R_Clavicle: 'clavicle_r', L_UpperArm: 'upperarm_l', R_UpperArm: 'upperarm_r', L_Forearm: 'lowerarm_l', R_Forearm: 'lowerarm_r', L_Hand: 'hand_l', R_Hand: 'hand_r',
  L_Thigh: 'thigh_l', R_Thigh: 'thigh_r', L_Calf: 'calf_l', R_Calf: 'calf_r', L_Foot: 'foot_l', R_Foot: 'foot_r', L_Toe0: 'ball_l', R_Toe0: 'ball_r',
};
for (const s of ['L', 'R']) {
  const f = ['thumb', 'index', 'middle', 'ring', 'pinky'];
  for (let n = 0; n < 5; n++) { BIPED[`${s}_Finger${n}`] = `${f[n]}_01_${s.toLowerCase()}`; BIPED[`${s}_Finger${n}1`] = `${f[n]}_02_${s.toLowerCase()}`; BIPED[`${s}_Finger${n}2`] = `${f[n]}_03_${s.toLowerCase()}`; }
}

function build(spec: Spec) {
  const sub = fs.existsSync(path.join(repo, 'Assets/Avatars/Professions', spec.source)) ? 'Professions' : 'Adults';
  const dir = path.join(repo, 'Assets/Avatars', sub, spec.source);
  if (dir.includes('/Children/')) throw new Error('adults only');
  const buf = fs.readFileSync(path.join(dir, 'Export', `${spec.source}.fbx`));
  const g = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
  g.updateMatrixWorld(true);
  let mesh: any = null; g.traverse((o: any) => { if (o.isSkinnedMesh) mesh = o; });
  const geo = mesh.geometry, mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m: any) => m.name as string);
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  const bm = mesh.bindMatrix, nm = new THREE.Matrix3().getNormalMatrix(bm);
  const bones = mesh.skeleton.bones as any[];
  const S = 0.01;
  // rest joints of the Biped, under our joint names
  const joints: Record<string, number[]> = {};
  const boneJoint = bones.map((b: any) => {
    let o = b; while (o && o.isBone) { const n = o.name.replace('Bip01_', ''); if (BIPED[n]) return JI[BIPED[n]]; if (/^[LMR][A-Z]/.test(n) && !/^[LR]_/.test(n)) return JI.Head; o = o.parent; }
    return JI.pelvis;
  });
  for (const b of bones) { const n = b.name.replace('Bip01_', ''); if (!BIPED[n]) continue; const v = new THREE.Vector3(); b.getWorldPosition(v); joints[BIPED[n]] = v.multiplyScalar(S).toArray(); }
  const isHandJ = (j: number) => { const n = Object.keys(JI).find((k) => JI[k] === j)!; return /^(hand|thumb|index|middle|ring|pinky)_/.test(n); };
  const handW = (v: number) => { let w = 0; for (let c = 0; c < 4; c++) if (isHandJ(boneJoint[SI.getComponent(v, c)])) w += SW.getComponent(v, c); return w; };

  // texture for skin detection (sampled at triangle centroids)
  const texFile = (suffix: string) => fs.readdirSync(path.join(dir, 'Textures')).find((f) => f.endsWith(suffix));
  const tris: { v: number[]; u: number; w: number; hand: boolean }[] = [];
  for (const gr of geo.groups) {
    if (!mats[gr.materialIndex].endsWith('_body')) continue;
    for (let i = gr.start; i < gr.start + gr.count; i += 3) {
      const v = [0, 1, 2].map((k) => (geo.index ? geo.index.getX(i + k) : i + k));
      tris.push({ v, u: (UV.getX(v[0]) + UV.getX(v[1]) + UV.getX(v[2])) / 3, w: (UV.getY(v[0]) + UV.getY(v[1]) + UV.getY(v[2])) / 3, hand: v.reduce((a, x) => a + handW(x), 0) / 3 > 0.5 });
    }
  }
  const pts = path.join(TMP, 'pts.json');
  fs.writeFileSync(pts, JSON.stringify(tris.map((t) => [t.u, t.w, t.hand ? 1 : 0])));
  // skin = within ~16 ΔE (Lab) of the median hand colour
  const skin: number[] = JSON.parse(execFileSync('python3', ['-I', '-c', `
import sys,json
import numpy as np
from PIL import Image
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H,W=im.shape[:2]
P=json.load(open(sys.argv[2]))
def lab(c):
  c=c/255.0; c=np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
  M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]]); x=c@M.T/np.array([0.95047,1,1.08883])
  f=np.where(x>0.008856,np.cbrt(x),7.787*x+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
cols=np.array([im[min(H-1,max(0,int((1-v)*H))),min(W-1,max(0,int(u*W)))] for u,v,h in P]); L=lab(cols)
hand=np.array([h for u,v,h in P])>0
ref=np.median(L[hand],0) if hand.any() else np.array([65,15,20])
d=np.linalg.norm((L-ref)*np.array([0.5,1,1]),axis=-1)
print(json.dumps([int(x) for x in (d<16)]))`, path.join(dir, 'Textures', texFile('_body_color.tga')!), pts]).toString());

  const key = new Map<string, number>();
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], sj: number[] = [], sw: number[] = [];
  const idx: number[] = [];
  let dropped = 0;
  tris.forEach((t, ti) => {
    if (t.hand || (skin[ti] && !spec.keepSkin)) { dropped++; return; }
    for (const v of t.v) {
      const p = new THREE.Vector3(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(bm).multiplyScalar(S);
      const n = new THREE.Vector3(N.getX(v), N.getY(v), N.getZ(v)).applyMatrix3(nm).normalize();
      const k = `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)},${Math.round(p.z * 1e4)}|${Math.round(UV.getX(v) * 4096)},${Math.round(UV.getY(v) * 4096)}|${Math.round(n.x * 20)},${Math.round(n.y * 20)},${Math.round(n.z * 20)}`;
      let o = key.get(k);
      if (o === undefined) {
        o = pos.length / 3; key.set(k, o);
        pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(UV.getX(v), UV.getY(v));
        const js: number[] = [], ws: number[] = [];
        for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (w <= 0) continue; let j = boneJoint[SI.getComponent(v, c)]; if (isHandJ(j)) j = j === JI.hand_l || Object.keys(JI).find((x) => JI[x] === j)!.endsWith('_l') ? JI.hand_l : JI.hand_r; const at = js.indexOf(j); if (at >= 0) ws[at] += w; else { js.push(j); ws.push(w); } }
        const tw = ws.reduce((a, b) => a + b, 0) || 1;
        for (let c = 0; c < 4; c++) { sj.push(js[c] ?? 0); sw.push((ws[c] ?? 0) / tw); }
      }
      idx.push(o);
    }
  });
  const nv = pos.length / 3;
  // --- textures: restyle ---
  const job = (src: string | undefined, dst: string, size: number, kind: 'c' | 'n' | 'r') => {
    if (!src) return 0;
    const j = path.join(TMP, 'job.json');
    fs.writeFileSync(j, JSON.stringify({ src: path.join(dir, 'Textures', src), dst: path.join(OUT, dst), size, kind, recolor: kind === 'c' ? spec.recolor ?? [] : [], pts }));
    execFileSync('python3', ['-I', path.resolve(import.meta.dirname, 'rbg_tex.py'), j], { stdio: ['ignore', 'inherit', 'inherit'] });
    return fs.statSync(path.join(OUT, dst)).size;
  };
  const T = spec.tex ?? 1024;
  const sizes = { c: job(texFile('_body_color.tga'), `${spec.id}_c.webp`, T, 'c'), n: job(texFile('_body_normal.tga'), `${spec.id}_n.webp`, T, 'n'), r: job(texFile('_body_specular.tga'), `${spec.id}_r.webp`, T / 2, 'r') };
  const meta = { id: spec.id, source: spec.source, licence: 'MIT (Microsoft Rocketbox, Copyright (c) 2020 Microsoft)', joints, tex: T };
  const blob = writeContainer(meta, { pos: Float32Array.from(pos), nrm: Int8Array.from(nrm.map((x) => Math.round(x * 127))), uv: Uint16Array.from(uv.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 65535))), sj: Uint8Array.from(sj), sw: Uint8Array.from(sw.map((x) => Math.round(x * 255))), idx: Uint16Array.from(idx) });
  fs.writeFileSync(path.join(OUT, `${spec.id}.bin`), blob);
  const total = blob.length + sizes.c + sizes.n + sizes.r;
  console.log(spec.id.padEnd(16), spec.source.padEnd(20), 'verts', nv, 'tris', idx.length / 3, 'dropped', dropped, 'bin', blob.length, 'tex', sizes, 'KB', (total / 1024).toFixed(0));
  return { id: spec.id, source: spec.source, bytes: total, tris: idx.length / 3 };
}

const specs = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'rbg_specs.json'), 'utf8')) as Spec[];
const prev = fs.existsSync(path.join(OUT, 'index.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')).garments : [];
const done = specs.filter((s) => !only || only.includes(s.id)).map(build);
const merged = [...prev.filter((h: any) => !done.some((x) => x.id === h.id)), ...done];
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ licence: 'MIT (Microsoft Rocketbox); see LICENSE-Rocketbox.md', garments: merged }, null, 1));
