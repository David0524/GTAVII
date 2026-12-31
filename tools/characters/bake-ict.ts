/**
 * Bake a synthesised ICT-FaceKit Light identity into a shipping head (same container as the
 * Rocketbox heads, so fitHead / headMesh / the neck conform reuse it unchanged).
 *   npx tsx tools/characters/bake-ict.ts delphine
 * Reads data/raw_ict/ict_basis.bin (build-ict.ts) and tools/characters/ict_leads.json; writes
 * public/characters/rb/lead_<name>.bin, _c.webp, _n.webp and merges the index entry.
 *
 * Only the baked head ships (positions for one hand-chosen coefficient vector); the basis never
 * does. Identities are synthesised; we never fit the model to photographs of real people.
 *
 * Kept: face, head and neck, mouth and eye sockets, gums, teeth, the eyeballs' outer shell
 * (sclera + cornea dome; the iris is painted under the dome) and the lashes. Dropped: the inner
 * iris layer, lacrimal, eye-blend and occlusion films (translucent layers we don't draw yet).
 * UVs: ICT's UDIM-style tiles are packed into one atlas (texture.py layout below).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readContainer, formatReady, writeContainer } from '../../src/characters/format.ts';
import { JOINT_INDEX as JI } from '../../src/characters/rig.ts';
import { repack } from './meshopt.ts';
await formatReady(); // meshopt-coded index blobs

const name = process.argv[2];
// --pool: a near-ring pool identity (tools/characters/ict_pool.json). Pool heads share one
// topology: every cut that picks triangles is decided on ICT's neutral, not on the identity, so all
// pool heads keep the same vertices in the same order and one simplified index serves them all
// (tools/characters/ict-lod.ts --topo). Smaller textures (512), tagged for HeadLibrary.pick.
const pool = process.argv.includes('--pool'), texOnly = process.argv.includes('--texonly'); // --texonly: repaint the maps, leave the mesh and the index
const specs = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, pool ? 'ict_pool.json' : 'ict_leads.json'), 'utf8'));
const spec = pool ? { texSize: 512, ...specs.defaults, ...specs.heads[name] } : specs[name];
if (!spec) throw new Error(`no ICT ${pool ? 'pool head' : 'lead'} ${name}`);
const id = pool ? `ict_${name}` : `lead_${name}`;
const OUT = path.resolve(import.meta.dirname, '../../public/characters/rb');
const TMP = path.resolve(import.meta.dirname, 'scratch/ict');
fs.mkdirSync(TMP, { recursive: true });

const raw = fs.readFileSync(path.resolve(import.meta.dirname, '../../data/raw_ict/ict_basis.bin'));
const C = readContainer(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const B = (k: string) => C.blobs.get(k) as any;
const neutral = B('neutral') as Float32Array, splitSrc = B('splitSrc') as Uint32Array, uvIn = B('uv') as Float32Array, idxIn = B('idx') as Uint32Array;
const deltas = B('deltas') as Int16Array, scales = B('scales') as Float32Array;
const nv = C.meta.numSrc as number, modes = C.meta.modes as number;
const parts = C.meta.parts as Record<string, [number, number]>;

// --- identity positions --------------------------------------------------------------------
const P = Float32Array.from(neutral);
(spec.c as number[]).forEach((w, m) => { if (!w || m >= modes) return; const s = w * scales[m], o = m * nv * 3; for (let i = 0; i < nv * 3; i++) P[i] += s * deltas[o + i]; });

// --- hand sculpt (spec.sculpt, each 0..1): anatomy the identity modes don't reach. East Asian features (oversight
// board 89: "epicanthic fold / monolid, lower nasal bridge, flatter midface, wider cheekbones: respectful, not
// caricature"): small smooth displacements of the skin, measured from each eyeball's centre and the face midline.
//   lid: the supratarsal crease filled, the upper lid fuller and hanging lower over the lash line (monolid)
//   fold: skin drawn over the inner corner (epicanthic fold)
//   bridge: the nasal bridge and radix set back; midface: nose and the centre of the face flatter; cheek: zygomas wider
if (spec.sculpt) {
  const sc = spec.sculpt as { lid?: number; fold?: number; bridge?: number; midface?: number; cheek?: number; naso?: number; undereye?: number; jaw?: number; broken?: number; neck?: number; old?: number; asym?: number; woman?: number };
  const ctr = (a: number, b: number) => { const c = [0, 0, 0]; for (let k = a; k < b; k++) for (let i = 0; i < 3; i++) c[i] += P[k * 3 + i] / (b - a); return c; };
  const EL = ctr(parts.eyeL[0], parts.irisL[0]), ER = ctr(parts.eyeR[0], parts.irisR[0]);
  const mx = (EL[0] + ER[0]) / 2, ey = (EL[1] + ER[1]) / 2, ez = (EL[2] + ER[2]) / 2;
  const g = (x: number, s: number) => Math.exp(-((x / s) ** 2));
  const lidParts = ['face', 'eyeSocketL', 'eyeSocketR', 'lashesL', 'lashesR'], faceParts = ['face', 'headNeck'];
  const inAny = (k: number, ps: string[]) => ps.some((q) => k >= parts[q][0] && k < parts[q][1]);
  let moved = 0, maxD = 0;
  for (let k = 0; k < nv; k++) {
    const lidOK = inAny(k, lidParts), faceOK = inAny(k, faceParts);
    if (!lidOK && !faceOK) continue;
    const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
    const E = x > mx ? EL : ER, out = Math.sign(E[0] - mx); // +1 lateral (away from the nose) on this side
    const lat = (x - E[0]) * out, dy = y - E[1], front = z - E[2];
    let dx = 0, dyy = 0, dz = 0;
    if (lidOK && front > 0.002) {
      // monolid: fill the crease band 5-14 mm above the eye centre across the lid
      const wl = (sc.lid ?? 0) * g(dy - 0.0095, 0.0045) * g(lat - 0.001, 0.014);
      dz += 0.0022 * wl; dyy -= 0.0011 * wl;
      // epicanthic fold: over the inner corner (~13 mm medial, at the eye line), skin forward and drawn toward the eye
      const wf = (sc.fold ?? 0) * g(lat + 0.0135, 0.0045) * g(dy - 0.0015, 0.0055);
      dz += 0.0016 * wf; dx += 0.0012 * wf * out;
    }
    if (faceOK) {
      // neck: slimmer (1 = a tenth) from just under the jaw down
      if (sc.neck) { const t = Math.min(1, Math.max(0, (ey - 0.108 - y) / 0.022)), q = t * t * (3 - 2 * t) * sc.neck * 0.1; dx -= (x - mx) * q; dz -= (z - (ez - 0.075)) * q; }
      const m = Math.abs(x - mx);
      // bridge: radix (between the eyes) to mid-nose, set back
      const wb = (sc.bridge ?? 0) * g(m, 0.011) * g(y - (ey - 0.004), 0.014) * (z > ez ? 1 : 0);
      dz -= 0.0032 * wb;
      // midface: nose tip and the central face a little flatter
      const wm = (sc.midface ?? 0) * g(m, 0.022) * g(y - (ey - 0.038), 0.02) * (z > ez ? 1 : 0);
      dz -= 0.0025 * wm;
      // a nose broken once and badly set: the bridge pushed to one side under a small hump, the tip a little back the other way
      if (sc.broken) { const fz = z > ez ? 1 : 0; dx += sc.broken * fz * (0.0026 * g(m, 0.013) * g(y - (ey - 0.017), 0.011) - 0.0009 * g(m, 0.014) * g(y - (ey - 0.04), 0.009)); dz += sc.broken * fz * 0.0015 * g(m, 0.009) * g(y - (ey - 0.012), 0.007); }
      // cheekbones: wider and a touch forward under the outer eye
      const wc = (sc.cheek ?? 0) * g(m - 0.05, 0.014) * g(y - (ey - 0.022), 0.015) * (z > ez - 0.03 ? 1 : 0);
      dx += 0.0032 * wc * Math.sign(x - mx); dz += 0.0012 * wc;
      // age (an adult read: oversight on Mi-sook): nasolabial folds (a crease from the nose wing to past the mouth
      // corner, the cheek just lateral of it fuller), a slight hollow under each eye, a firmer jaw line
      if (sc.naso) {
        const ax0 = 0.017, ay0 = ey - 0.042, ax1 = 0.028, ay1 = ey - 0.07, sx2 = Math.abs(x - mx);
        const ux = ax1 - ax0, uy = ay1 - ay0, L2 = ux * ux + uy * uy, tt = Math.min(1, Math.max(0, ((sx2 - ax0) * ux + (y - ay0) * uy) / L2));
        const px2 = ax0 + ux * tt, py2 = ay0 + uy * tt, dl = Math.hypot(sx2 - px2, y - py2), side = (sx2 - px2) * uy - (y - py2) * ux > 0 ? 1 : -1;
        const fr = z > ez ? 1 : 0;
        dz -= 0.0016 * sc.naso * g(dl, 0.0025) * fr; dz += 0.001 * sc.naso * g(dl - 0.005, 0.004) * (side > 0 ? 1 : 0) * fr;
      }
      if (sc.undereye) { const lat2 = Math.abs(x - mx) - Math.abs(EL[0] - mx); dz -= 0.0009 * sc.undereye * g(lat2, 0.009) * g(y - (ey - 0.014), 0.004) * (z > ez ? 1 : 0); }
      // years (0 at 30, 1 at about 65): what sinks, what hangs. Bags under the eyes over a hollow, the outer lid hanging,
      // temples and cheeks hollow, a fold from the mouth corner down, jowls either side of the chin, thinner lips, neck bands
      if (sc.old) {
        const o = sc.old, fr = z > ez ? 1 : 0, eL = m - Math.abs(EL[0] - mx), Y = y - ey, S1 = Math.sign(x - mx);
        dz += o * fr * (0.0013 * g(eL + 0.002, 0.011) * g(Y + 0.0125, 0.0035) - 0.0013 * g(eL + 0.004, 0.014) * g(Y + 0.0195, 0.0035));
        dyy -= o * 0.0022 * g(eL - 0.013, 0.009) * g(Y - 0.011, 0.007) * fr; dz += o * 0.0009 * g(eL - 0.013, 0.008) * g(Y - 0.007, 0.004) * fr;
        dx -= o * 0.0026 * S1 * g(m - 0.066, 0.016) * g(Y - 0.018, 0.018); dx -= o * 0.0028 * S1 * g(m - 0.052, 0.014) * g(Y + 0.058, 0.016); dz -= o * 0.0012 * g(m - 0.046, 0.013) * g(Y + 0.056, 0.015) * fr;
        const t3 = Math.min(1, Math.max(0, (-0.076 - Y) / 0.024)), d3 = m - (0.027 + 0.004 * t3), in3 = g(Math.max(0, Y + 0.076) + Math.max(0, -0.1 - Y), 0.004);
        dz -= o * 0.0014 * g(d3, 0.0024) * in3 * fr; dz += o * 0.0009 * g(d3 - 0.006, 0.0045) * in3 * fr;
        const j = g(m - 0.041, 0.012) * g(Y + 0.098, 0.011) * (z > ez - 0.05 ? 1 : 0); dyy -= o * 0.0036 * j; dx += o * 0.0016 * S1 * j; dz += o * 0.0008 * j;
        const pj = g(m - 0.024, 0.006) * g(Y + 0.107, 0.009) * fr; dz -= o * 0.001 * pj; dyy += o * 0.001 * pj;
        const lip = g(m, 0.02) * fr; dz -= o * 0.0016 * lip * g(Y + 0.071, 0.009); dyy += o * 0.0011 * lip * (g(Y + 0.076, 0.0045) - g(Y + 0.0665, 0.0045));
        dyy -= o * 0.0018 * g(m, 0.012) * g(Y + 0.046, 0.009) * fr;
        if (Y < -0.112) dz += o * 0.0022 * g(m - 0.015, 0.0045) * Math.min(1, (-0.112 - Y) / 0.012) * (z > ez - 0.075 ? 1 : 0);
      }
      // no face has two like halves: the jaw a little to one side, one brow and one mouth corner lower, one cheek and one nostril fuller, the
      // nose a touch askew (each up to about 1.5 mm at asym 1, the sides by the person's seed)
      if (sc.asym) {
        const a = sc.asym, S = (spec.seed ?? 7) % 97, k = (i: number) => Math.sin(S * 12.9898 + i * 78.233) , fr = z > ez ? 1 : 0, sx = Math.sign(x - mx), Y = y - ey, one = (i: number, w: number) => (sx === Math.sign(k(i)) ? 1 : 0) * w * (0.55 + 0.45 * Math.abs(k(i + 40)));
        const low = Math.min(1, Math.max(0, (-0.045 - Y) / 0.05)) * (z > ez - 0.06 ? 1 : 0) * Math.min(1, Math.max(0, (Y + 0.135) / 0.015)); dx += a * 0.0017 * Math.sign(k(1)) * low * low;
        dyy -= a * one(2, 0.0017) * g(m - 0.032, 0.02) * g(Y - 0.02, 0.011) * fr; dyy -= a * one(3, 0.0015) * g(m - 0.026, 0.012) * g(Y + 0.072, 0.012) * fr;
        dz += a * one(4, 0.0018) * g(m - 0.045, 0.018) * g(Y + 0.045, 0.022) * fr; dx += a * one(5, 0.0009) * sx * g(m - 0.016, 0.006) * g(Y + 0.043, 0.007) * fr;
        dx += a * 0.0013 * Math.sign(k(6)) * g(m, 0.012) * g(Y + 0.032, 0.018) * fr; dyy += a * one(7, 0.0016) * g(m - 0.075, 0.012) * g(Y + 0.02, 0.03);
      }
      // a grown woman's face where the identity came out neither: ears smaller and closer, no ridge over the brows, the nose's wings and tip
      // finer, the corners of the jaw and the chin narrower, cheekbones fuller (never a rounder or smoother face: that reads young)
      if (sc.woman) {
        const w = sc.woman, S1 = Math.sign(x - mx), Y = y - ey, fr = z > ez ? 1 : 0, up = (a: number, b: number, q: number) => { const t = Math.min(1, Math.max(0, (q - a) / (b - a))); return t * t * (3 - 2 * t); };
        const ear = up(0.07, 0.079, m) * up(ez - 0.055, ez - 0.07, z) * up(-0.075, -0.05, Y) * up(0.05, 0.03, Y); // (0 on the head, 1 on the ear)
        dx -= w * ear * S1 * (m - 0.07) * 0.3; dyy -= w * ear * (Y + 0.012) * 0.14; dz -= w * ear * (z - (ez - 0.075)) * 0.14;
        dz -= w * fr * 0.0016 * g(Y - 0.017, 0.008) * g(m - 0.02, 0.022); dz += w * fr * 0.0012 * g(Y - 0.045, 0.016) * g(m, 0.035);
        dx -= w * fr * S1 * 0.0021 * g(m - 0.016, 0.006) * g(Y + 0.042, 0.009); dz -= w * fr * 0.0012 * g(m, 0.011) * g(Y + 0.038, 0.009);
        dx -= w * S1 * 0.0042 * g(Y + 0.075, 0.024) * up(0.035, 0.052, m) * up(ez - 0.095, ez - 0.06, z) * (1 - ear); dx -= w * fr * S1 * 0.0022 * g(m - 0.022, 0.012) * g(Y + 0.107, 0.014);
        dx += w * fr * S1 * 0.0012 * g(m - 0.045, 0.013) * g(Y + 0.026, 0.012); dz += w * fr * 0.0016 * g(m - 0.036, 0.013) * g(Y + 0.03, 0.013);
      }
      if (sc.jaw) { const m2 = Math.abs(x - mx); const wj = g(y - (ey - 0.095), 0.01) * g(m2 - 0.045, 0.02) * (z > ez - 0.04 ? 1 : 0); dx += 0.002 * sc.jaw * wj * Math.sign(x - mx); dyy -= 0.0015 * sc.jaw * wj; }
    }
    if (dx || dyy || dz) { P[k * 3] += dx; P[k * 3 + 1] += dyy; P[k * 3 + 2] += dz; moved++; maxD = Math.max(maxD, Math.hypot(dx, dyy, dz)); }
  }
  console.log(`${id}: sculpt ${JSON.stringify(sc)}: ${moved} vertices, max ${(maxD * 1000).toFixed(1)} mm`);
}

// S: positions the triangle-selecting cuts are decided on (the neutral for the pool)
const S = pool ? Float32Array.from(neutral) : P;
let neckCutY = 0, liftY = 0;
// --- neck length: ICT's neck runs down past the collarbones, so our body would be cut open at the
// chest. Skin below `neckCut` (metres under the eye line; spec.neckCut, default 0.125: the Rocketbox leads end ~2.3 interocular distances under the eyes, ICT ~3.1) is lifted
// onto the cut, which leaves a clean, level-ish bottom edge for the body to conform to.
{
  const eyeLine = (Q: Float32Array) => { let ey = 0, c = 0; for (let k = parts.eyeL[0]; k < parts.eyeR[1]; k++) { ey += Q[k * 3 + 1]; c++; } return ey / c; };
  neckCutY = eyeLine(S) - (spec.neckCut ?? 0.125);
  liftY = eyeLine(P) - (spec.neckCut ?? 0.125);
}
// skin triangles wholly below the cut are dropped (ICT's front neck flaps reach onto the chest);
// the remaining vertices below it are lifted onto it after triangle selection
const belowCut = (k: number) => k < parts.headNeck[1] && S[k * 3 + 1] < neckCutY;

// --- parts ---------------------------------------------------------------------------------
const inP = (k: number, p: string) => k >= parts[p][0] && k < parts[p][1];
type Region = 'face' | 'scalp' | 'eye' | 'teeth' | 'gums' | 'lash' | 'mouth' | 'socket' | 'occl' | null;
// eye shells: the first 770 vertices of each eye range are the outer shell (sclera + cornea)
const outerEye = (k: number) => (k >= parts.eyeL[0] && k < parts.irisL[0]) || (k >= parts.eyeR[0] && k < parts.irisR[0]);
// the mouth's back half (molars, back gums) is never seen with lips that only part a little: it
// was ~28% of the head's vertices. Teeth/gums more than 2.6 cm behind the front of the mouth go.
let mouthFrontZ = -Infinity;
for (let k = parts.teeth[0]; k < parts.teeth[1]; k++) mouthFrontZ = Math.max(mouthFrontZ, S[k * 3 + 2]);
const backOfMouth = (k: number) => S[k * 3 + 2] < mouthFrontZ - (spec.mouthDepth ?? 0.026);
const eyeCzL = (() => { let a = Infinity, b = -Infinity; for (let k = parts.eyeL[0]; k < parts.irisL[0]; k++) { a = Math.min(a, S[k * 3 + 2]); b = Math.max(b, S[k * 3 + 2]); } return (a + b) / 2; })();
const eyeCzR = (() => { let a = Infinity, b = -Infinity; for (let k = parts.eyeR[0]; k < parts.irisR[0]; k++) { a = Math.min(a, S[k * 3 + 2]); b = Math.max(b, S[k * 3 + 2]); } return (a + b) / 2; })();
const eyeCz = (k: number) => (k < parts.eyeR[0] ? eyeCzL : eyeCzR);
function regionOf(k: number, tileU: number): Region {
  if (inP(k, 'face') || inP(k, 'headNeck')) return tileU < 1 ? 'face' : 'scalp';
  if (inP(k, 'mouthSocket')) return 'mouth';
  if (inP(k, 'eyeSocketL') || inP(k, 'eyeSocketR')) return 'socket';
  if (inP(k, 'gums')) return backOfMouth(k) ? null : 'gums';
  if (inP(k, 'teeth')) return backOfMouth(k) ? null : 'teeth';
  // the back half of each eyeball sits inside the socket, never seen
  if (outerEye(k)) return S[k * 3 + 2] < eyeCz(k) - 0.004 ? null : 'eye';
  if (inP(k, 'lashesL') || inP(k, 'lashesR')) return 'lash';
  // (the eye-occlusion film is not drawn: alpha-tested it would be a hard band; the lid shadow is
  // painted into the sclera from the lid contour instead, see ict_tex.py)
  return null;
}
const REGION_CODE: Record<Exclude<Region, null>, number> = { face: 0, scalp: 1, eye: 2, teeth: 3, gums: 4, lash: 5, mouth: 6, socket: 7, occl: 8 };
// atlas cells [u0, v0, size] (v up); local [0,1] coordinates are inset so cells never bleed
const CELL: Record<string, [number, number, number]> = { face: [0, 0.5, 0.5], scalp: [0.5, 0.5, 0.5], mouth: [0.5, 0.5, 0.5], socket: [0.5, 0.5, 0.5], eye: [0, 0.25, 0.25], teeth: [0.25, 0.25, 0.25], gums: [0.5, 0.25, 0.25], lash: [0.75, 0.25, 0.25], occl: [0.75, 0, 0.25] };
const TILE_OF: Record<string, number> = { face: 0, scalp: 1, mouth: 1, socket: 1, eye: 0, teeth: 3, gums: 2, lash: 6, occl: 0 };

// --- triangles, atlas vertices ---------------------------------------------------------------
const vkey = new Map<string, number>();
const vSplit: number[] = [], vRegion: number[] = [], vUV: number[] = [], vOrig: number[] = [];
const tris: number[] = [];
for (let t = 0; t < idxIn.length; t += 3) {
  const s = [idxIn[t], idxIn[t + 1], idxIn[t + 2]];
  const cu = (uvIn[s[0] * 2] + uvIn[s[1] * 2] + uvIn[s[2] * 2]) / 3;
  const reg = regionOf(splitSrc[s[0]], Math.floor(cu));
  if (!reg || s.some((i) => regionOf(splitSrc[i], Math.floor(cu)) !== reg)) continue;
  if (s.every((i) => belowCut(splitSrc[i]))) continue;
  const [u0, v0, sz] = CELL[reg];
  let tile = TILE_OF[reg];
  if (reg === 'lash') tile = cu >= 6.5 ? 6.5 : 6; // the two lash strips share tile 6: each half fills the cell
  for (const i of s) {
    const k = `${i}|${reg}`;
    let o = vkey.get(k);
    if (o === undefined) {
      o = vSplit.length; vkey.set(k, o);
      let fu = uvIn[i * 2] - tile, fv = uvIn[i * 2 + 1];
      if (reg === 'lash') fu *= 2;
      fu = Math.min(1, Math.max(0, fu)); fv = Math.min(1, Math.max(0, fv));
      vSplit.push(i); vRegion.push(REGION_CODE[reg]);
      vUV.push(u0 + (0.006 + 0.988 * fu) * sz, v0 + (0.006 + 0.988 * fv) * sz);
      vOrig.push(uvIn[i * 2], uvIn[i * 2 + 1]);
    }
    tris.push(o);
  }
}
let n = vSplit.length;
// onto the identity's own cut: everything under it, and (pool) everything the neutral's cut selected,
// so the bottom edge is level for every identity (for leads S = P: the same set)
for (const k of new Set(vSplit.map((i) => splitSrc[i]))) if (k < parts.headNeck[1] && (belowCut(k) || P[k * 3 + 1] < liftY)) P[k * 3 + 1] = liftY;
if (!Number.isFinite(liftY)) throw new Error('no neck cut');
// relaxed upper lids: ICT's neutral holds the eyes wide open (sclera above the iris). The upper lid
// margin and the skin above it (falloff over ~9 mm) and the upper lashes drop by spec.lidDrop
// (default 1.3 mm), so the lid rests on the top of the iris as in a relaxed gaze.
{
  const drop = spec.lidDrop ?? 0.0013;
  const faceEdge = new Map<number, number>();
  for (let t = 0; t < tris.length; t += 3) {
    if (vRegion[tris[t]] !== REGION_CODE.face) continue;
    for (let e = 0; e < 3; e++) { const a = splitSrc[vSplit[tris[t + e]]], b = splitSrc[vSplit[tris[t + (e + 1) % 3]]]; const k = Math.min(a, b) * nv + Math.max(a, b); faceEdge.set(k, (faceEdge.get(k) ?? 0) + 1); }
  }
  for (const [e0, e1] of [[parts.eyeL[0], parts.irisL[0]], [parts.eyeR[0], parts.irisR[0]]]) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let k = e0; k < e1; k++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], P[k * 3 + a]); mx[a] = Math.max(mx[a], P[k * 3 + a]); }
    const c = [0, 1, 2].map((a) => (mn[a] + mx[a]) / 2);
    const margin: number[][] = [];
    for (const [k, cnt] of faceEdge) if (cnt === 1) for (const q of [Math.floor(k / nv), k % nv]) if (Math.hypot(P[q * 3] - c[0], P[q * 3 + 1] - c[1]) < 0.02 && P[q * 3 + 1] > c[1] + 0.001 && P[q * 3 + 2] > c[2]) margin.push([P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]);
    if (!margin.length) continue;
    const span = Math.max(...margin.map((m) => m[0])) - Math.min(...margin.map((m) => m[0])), cx = (Math.max(...margin.map((m) => m[0])) + Math.min(...margin.map((m) => m[0]))) / 2;
    const moved = new Set<number>();
    for (const i of vSplit) {
      const k = splitSrc[i];
      if (moved.has(k) || !(inP(k, 'face') || inP(k, 'lashesL') || inP(k, 'lashesR'))) continue;
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
      if (y < c[1] || z < c[2] - 0.004 || Math.abs(x - c[0]) > 0.022) continue;
      let d = Infinity; for (const m of margin) d = Math.min(d, Math.hypot(x - m[0], y - m[1], z - m[2]));
      const along = 1 - Math.min(1, Math.abs(x - cx) / (span / 2)) ** 2; // most at the middle of the lid
      const w = (1 - Math.min(1, d / 0.009)) ** 2 * along;
      if (w > 0) { P[k * 3 + 1] -= drop * w; moved.add(k); }
    }
  }
}
// lash triangles go last: they are alpha cards (kind 1, the head material's card branch)
{
  const skin: number[] = [], cards: number[] = [];
  for (let t = 0; t < tris.length; t += 3) (vRegion[tris[t]] === REGION_CODE.lash || vRegion[tris[t]] === REGION_CODE.occl ? cards : skin).push(tris[t], tris[t + 1], tris[t + 2]);
  tris.length = 0; for (const x of skin) tris.push(x); for (const x of cards) tris.push(x);
  var nSkinIdx = skin.length;
}
let kind = Uint8Array.from(vRegion, (r) => (r === REGION_CODE.lash || r === REGION_CODE.occl ? 1 : 0));
let pos = new Float32Array(n * 3);
for (let v = 0; v < n; v++) { const k = splitSrc[vSplit[v]]; for (let a = 0; a < 3; a++) pos[v * 3 + a] = P[k * 3 + a]; }

// normals per source vertex (UV seams share them)
const nAcc = new Float64Array(nv * 3);
for (let t = 0; t < tris.length; t += 3) {
  const k = [0, 1, 2].map((e) => splitSrc[vSplit[tris[t + e]]]);
  const p = k.map((q) => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]);
  const e1 = [0, 1, 2].map((a) => p[1][a] - p[0][a]), e2 = [0, 1, 2].map((a) => p[2][a] - p[0][a]);
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  for (const q of new Set(k)) for (let a = 0; a < 3; a++) nAcc[q * 3 + a] += cr[a];
}
let nrm = new Float32Array(n * 3);
for (let v = 0; v < n; v++) { const k = splitSrc[vSplit[v]]; const l = Math.hypot(nAcc[k * 3], nAcc[k * 3 + 1], nAcc[k * 3 + 2]) || 1; for (let a = 0; a < 3; a++) nrm[v * 3 + a] = nAcc[k * 3 + a] / l; }

// --- landmarks (topology picks: ICT's face tile is a frontal layout, so UV points are stable) ---
const src3 = (k: number) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
function atFaceUV(u: number, v: number) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < splitSrc.length; i++) { if (!inP(splitSrc[i], 'face')) continue; const d = (uvIn[i * 2] - u) ** 2 + (uvIn[i * 2 + 1] - v) ** 2; if (d < bd) { bd = d; best = i; } }
  return src3(splitSrc[best]);
}
function centre(a: number, b: number) { const c = [0, 0, 0]; let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let k = a; k < b; k++) for (let x = 0; x < 3; x++) { mn[x] = Math.min(mn[x], P[k * 3 + x]); mx[x] = Math.max(mx[x], P[k * 3 + x]); } for (let x = 0; x < 3; x++) c[x] = (mn[x] + mx[x]) / 2; return c; }
const LEye = centre(parts.eyeL[0], parts.irisL[0]), REye = centre(parts.eyeR[0], parts.irisR[0]);
const eyeY = (LEye[1] + REye[1]) / 2, eyeZ = (LEye[2] + REye[2]) / 2;
const MNose = atFaceUV(0.5, 0.6), MUpperLip = atFaceUV(0.5, 0.447), MBottomLip = atFaceUV(0.5, 0.415), MJaw = atFaceUV(0.5, 0.3);
const LMouthCorner = atFaceUV(0.555, 0.431), RMouthCorner = atFaceUV(0.445, 0.431), LCheek = atFaceUV(0.68, 0.6), RCheek = atFaceUV(0.32, 0.6);
const mouthY = (MUpperLip[1] + MBottomLip[1]) / 2;

// bottom boundary loop of the skin (source topology, so UV seams don't count as edges)
const edgeCount = new Map<number, number>();
for (let t = 0; t < tris.length; t += 3) {
  if (vRegion[tris[t]] > 1) continue;
  for (let e = 0; e < 3; e++) { const a = splitSrc[vSplit[tris[t + e]]], b = splitSrc[vSplit[tris[t + (e + 1) % 3]]]; const k = Math.min(a, b) * nv + Math.max(a, b); edgeCount.set(k, (edgeCount.get(k) ?? 0) + 1); }
}
const loop = new Set<number>();
for (const [k, c] of edgeCount) if (c === 1) for (const q of [Math.floor(k / nv), k % nv]) if (P[q * 3 + 1] < eyeY - 0.12) loop.add(q);
if (loop.size < 20) throw new Error(`${id}: neck loop has ${loop.size} vertices (cut not found)`);
const lc = [0, 0, 0]; for (const q of loop) for (let a = 0; a < 3; a++) lc[a] += P[q * 3 + a] / loop.size;
const Neck = [lc[0], lc[1] + 0.03, lc[2]];
const Head = [(LEye[0] + REye[0]) / 2, eyeY + 0.02, eyeZ - 0.075];
const RING = 16;
const ringY = new Float64Array(RING), ringR = new Float64Array(RING), ringN = new Float64Array(RING);
for (const q of loop) {
  const x = P[q * 3] - Neck[0], z = P[q * 3 + 2] - Neck[2];
  const a = Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * RING) % RING;
  ringY[a] += P[q * 3 + 1]; ringR[a] += Math.hypot(x, z); ringN[a]++;
}
const fillRing = (s: Float64Array) => {
  const r = Array.from(s, (v, a) => (ringN[a] ? v / ringN[a] : NaN));
  for (let it = 0; it < RING; it++) for (let a = 0; a < RING; a++) if (Number.isNaN(r[a])) { const l = r[(a + RING - 1) % RING], rr = r[(a + 1) % RING]; r[a] = Number.isNaN(l) ? rr : Number.isNaN(rr) ? l : (l + rr) / 2; }
  return r.map((y, a) => (r[(a + RING - 1) % RING] + 2 * y + r[(a + 1) % RING]) / 4);
};
const neckRing = [...fillRing(ringY), ...fillRing(ringR)];
// eye openings: boundary vertices of the face skin within 2 cm of each eye centre (the lid margins)
const lids: { L: number[][]; R: number[][] } = { L: [], R: [] };
for (const [k, c] of edgeCount) if (c === 1) for (const q of [Math.floor(k / nv), k % nv]) {
  if (!inP(q, 'face')) continue;
  for (const [side, e] of [['L', LEye], ['R', REye]] as const) if (Math.hypot(P[q * 3] - e[0], P[q * 3 + 1] - e[1]) < 0.02 && Math.abs(P[q * 3 + 2] - e[2]) < 0.03) lids[side].push([P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]);
}

// --- skin weights (no rig in ICT Light: by region) ------------------------------------------
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let sj = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
const earZ = Math.min(LEye[2], REye[2]) - 0.075;
for (let v = 0; v < n; v++) {
  const k = splitSrc[vSplit[v]], [x, y, z] = src3(k), r = vRegion[v];
  const w: Record<number, number> = {};
  if (r === REGION_CODE.eye) w[x > 0 ? JI.eye_l : JI.eye_r] = 1;
  else if (r === REGION_CODE.teeth || r === REGION_CODE.gums || r === REGION_CODE.mouth) w[y < mouthY ? JI.jaw : JI.Head] = 1;
  else if (r === REGION_CODE.lash || r === REGION_CODE.socket || r === REGION_CODE.occl) w[JI.Head] = 1;
  else {
    // neck below the jaw line (front: under the chin; back: below the occiput)
    const front = ss(earZ - 0.02, earZ + 0.04, z);
    const yTop = (MJaw[1] - 0.02) * front + (eyeY - 0.1) * (1 - front);
    const wn = ss(yTop, yTop - 0.05, y);
    const wj = (1 - wn) * ss(mouthY - 0.004, mouthY - 0.016, y) * ss(earZ, earZ + 0.05, z);
    if (wn > 0) w[JI.neck_01] = wn;
    if (wj > 0) w[JI.jaw] = wj;
    const wh = 1 - wn - wj; if (wh > 0) w[JI.Head] = wh;
  }
  const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const tot = e.reduce((s, [, x]) => s + x, 0);
  e.forEach(([j, x], c) => { sj[v * 4 + c] = +j; sw[v * 4 + c] = Math.round((x / tot) * 255); });
}

// --- the neck under the jaw, denser (spec.neckSubdiv levels, default 0 = off) ---------------
// At runtime the head's lowest band is laid on our neck vertex by vertex (rocketbox.ts headMeshSteps); ICT's neck rows are
// coarse, and between vertices the triangles cut inside our rounder neck, which showed through them in teeth under the
// jaw (stitch gate board 151: Jimmy, Janos). Skin triangles wholly below the jaw split 1 -> 4 at edge midpoints;
// neighbours sharing a split edge split into 2 or 3 (no T-junctions). Midpoints average position, normal, UVs and weights.
{
  const levels = spec.neckSubdiv ?? 0, yMax = liftY + (spec.neckSubdivH ?? 0.03); // (the band only: the head's bottom 3 cm, where it is laid on our neck; below the jaw line doubled the head) // (off until the 29 are rebaked with it: Jimmy at 2 levels, 'skin in the head's band' 444 -> 118 px, bake +15%)
  for (let lv = 0; lv < levels; lv++) {
    const P2: number[] = Array.from(pos), N2: number[] = Array.from(nrm), U2: number[] = [...vUV], O2: number[] = [...vOrig], R2: number[] = [...vRegion], K2: number[] = Array.from(kind), J2: number[] = Array.from(sj), W2: number[] = Array.from(sw);
    const sel = (a: number, b: number, c: number) => R2[a] <= 1 && R2[b] <= 1 && R2[c] <= 1 && P2[a * 3 + 1] < yMax && P2[b * 3 + 1] < yMax && P2[c * 3 + 1] < yMax;
    const mid = new Map<number, number>();
    const edgeKey = (a: number, b: number) => Math.min(a, b) * 4194304 + Math.max(a, b);
    // which edges split is decided on positions, not vertex ids: ICT duplicates vertices along its UV seams, and a split
    // edge on one side of a seam left its twin whole on the other: a T-junction crack (seam test: Marjorie 10, Albertine 5
    // open head edges). The midpoint vertices stay per side (their UVs differ), at the same position.
    const weld = new Map<string, number>(), cv = new Int32Array(P2.length / 3);
    for (let v = 0; v < cv.length; v++) { const k = `${Math.round(P2[v * 3] * 1e6)},${Math.round(P2[v * 3 + 1] * 1e6)},${Math.round(P2[v * 3 + 2] * 1e6)}`; let w = weld.get(k); if (w === undefined) { w = v; weld.set(k, w); } cv[v] = w; }
    const splitE = new Set<number>(), isSplit = (a: number, b: number) => splitE.has(edgeKey(cv[a], cv[b]));
    // pass 1: mark the split edges (those of selected triangles)
    for (let t = 0; t < nSkinIdx; t += 3) { const a = tris[t], b = tris[t + 1], c = tris[t + 2]; if (!sel(a, b, c)) continue; for (const [x, y] of [[a, b], [b, c], [c, a]]) splitE.add(edgeKey(cv[x], cv[y])); }
    const midOf = (a: number, b: number) => {
      const k = edgeKey(a, b); let m = mid.get(k); if (m !== undefined) return m;
      m = P2.length / 3; mid.set(k, m);
      for (let i = 0; i < 3; i++) P2.push((P2[a * 3 + i] + P2[b * 3 + i]) / 2);
      { const x = N2[a * 3] + N2[b * 3], y = N2[a * 3 + 1] + N2[b * 3 + 1], z = N2[a * 3 + 2] + N2[b * 3 + 2], l = Math.hypot(x, y, z) || 1; N2.push(x / l, y / l, z / l); }
      U2.push((U2[a * 2] + U2[b * 2]) / 2, (U2[a * 2 + 1] + U2[b * 2 + 1]) / 2); O2.push((O2[a * 2] + O2[b * 2]) / 2, (O2[a * 2 + 1] + O2[b * 2 + 1]) / 2);
      R2.push(R2[a]); K2.push(K2[a]);
      const acc = new Map<number, number>(); for (const v of [a, b]) for (let c = 0; c < 4; c++) { const w = W2[v * 4 + c]; if (w) acc.set(J2[v * 4 + c], (acc.get(J2[v * 4 + c]) ?? 0) + w / 2); }
      const top = [...acc].sort((p, q) => q[1] - p[1]).slice(0, 4), tot = top.reduce((u, e) => u + e[1], 0) || 1;
      let left = 255; for (let c = 0; c < 4; c++) { const e = top[c]; const w = e ? (c === top.length - 1 ? left : Math.round((e[1] / tot) * 255)) : 0; J2.push(e ? e[0] : 0); W2.push(w); left -= w; }
      return m;
    };
    const skinOut: number[] = [];
    for (let t = 0; t < nSkinIdx; t += 3) {
      const a = tris[t], b = tris[t + 1], c = tris[t + 2];
      const sab = isSplit(a, b), sbc = isSplit(b, c), sca = isSplit(c, a), ns = +sab + +sbc + +sca;
      if (ns === 0) { skinOut.push(a, b, c); continue; }
      if (ns === 3) { const ab = midOf(a, b), bc = midOf(b, c), ca = midOf(c, a); skinOut.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); continue; }
      // rotate so the split edges lead: (x, y, z) with x-y split
      let x = a, y = b, z = c, s1 = sab, s2 = sbc, s3 = sca;
      for (let r = 0; r < 3 && !(s1 && (ns === 1 || s2)); r++) { [x, y, z] = [y, z, x]; [s1, s2, s3] = [s2, s3, s1]; }
      if (ns === 1) { const m = midOf(x, y); skinOut.push(x, m, z, m, y, z); }
      else { const m1 = midOf(x, y), m2 = midOf(y, z); skinOut.push(x, m1, z, m1, y, m2, m1, m2, z); }
      void s3;
    }
    const cards = tris.slice(nSkinIdx);
    tris.length = 0; for (const v of skinOut) tris.push(v); for (const v of cards) tris.push(v); nSkinIdx = skinOut.length;
    n = P2.length / 3; pos = Float32Array.from(P2); nrm = Float32Array.from(N2); kind = Uint8Array.from(K2); sj = Uint8Array.from(J2); sw = Uint8Array.from(W2);
    vUV.length = 0; vUV.push(...U2); vOrig.length = 0; vOrig.push(...O2); vRegion.length = 0; vRegion.push(...R2);
  }
  if (levels > 0) console.log(`${id}: neck under the jaw subdivided x${levels}: ${n} verts, ${tris.length / 3} tris`);
}
// --- quantise and write ---------------------------------------------------------------------
const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
for (let v = 0; v < n; v++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], pos[v * 3 + a]); mx[a] = Math.max(mx[a], pos[v * 3 + a]); }
const qp = new Uint16Array(n * 3);
for (let v = 0; v < n; v++) for (let a = 0; a < 3; a++) qp[v * 3 + a] = Math.round(((pos[v * 3 + a] - mn[a]) / (mx[a] - mn[a])) * 65535);
const qn = Int8Array.from(nrm, (x) => Math.round(x * 127));
const quv = Uint16Array.from(vUV, (x) => Math.round(x * 65535));
let neckMinY = Infinity; for (let v = 0; v < n; v++) if (vRegion[v] <= 1) neckMinY = Math.min(neckMinY, pos[v * 3 + 1]);
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const meta = {
  id, source: 'ICT-FaceKit Light, synthesised identity', licence: 'MIT (ICT-FaceKit, Copyright (c) 2020 USC Institute for Creative Technologies)', lead: pool ? null : id,
  bbox: { min: mn, max: mx }, skinIdx: nSkinIdx, cardIdx: tris.length - nSkinIdx,
  skinRGB: hex(spec.tone), neckRGB: hex(spec.tone), neckMinY, neckRing,
  landmarks: { Head, Neck, LEye, REye, MNose, MJaw, LCheek, RCheek, MUpperLip, MBottomLip, LMouthCorner, RMouthCorner },
  tag: pool ? spec.tag : null, coef: spec.c, packed: true,
};


// --- textures (procedural; texture.py) -------------------------------------------------------
const job = {
  pattern: spec.pattern ?? null, flush: spec.flush, freckles: spec.freckles, scars: spec.scars, moles: spec.moles, lipFull: spec.lipFull, stubble: spec.stubble ?? 0, size: spec.texSize ?? 2048, out: path.join(OUT, id), tone: spec.tone, brow: spec.brow ?? '#141010', iris: spec.iris ?? '#2a1a10', lip: spec.lip ?? null, seed: spec.seed ?? 7,
  uv: vUV, orig: vOrig, region: vRegion, pos: Array.from(pos), tris,
  eyes: { L: LEye, R: REye }, lids, eyeY, mouthY,
  cavity: path.resolve(import.meta.dirname, '../faces/cavity.webp'), browK: spec.browK, browHair: spec.browHair, pores: spec.pores, lipLine: spec.lipLine, skin: spec.skin, lipSat: spec.lipSat, skins: process.env.SKINS ?? path.resolve(import.meta.dirname, '../../data/raw_skins'), relief: spec.relief, old: (spec.sculpt as { old?: number } | undefined)?.old ?? 0,
  // CC0 MakeHuman skin for photographic micro-detail (data/raw, gitignored; licence in the .mhmat)
  detail: spec.detail && fs.existsSync(path.resolve(import.meta.dirname, '../..', spec.detail.png)) ? { ...spec.detail, png: path.resolve(import.meta.dirname, '../..', spec.detail.png) } : null,
};
const jf = path.join(TMP, `${id}.json`);
fs.writeFileSync(jf, JSON.stringify(job));
execFileSync('python3', ['-I', path.resolve(import.meta.dirname, 'ict_tex.py'), jf], { stdio: 'inherit' });
if (texOnly) { fs.rmSync(path.join(OUT, `${id}_hair.json`)); console.log(id, 'maps repainted'); process.exit(0); }
const hairJ = JSON.parse(fs.readFileSync(path.join(OUT, `${id}_hair.json`), 'utf8'));
const blob = writeContainer(meta, { pos: qp, nrm: qn, uv: quv, sj, sw, kind, hair: Uint8Array.from(hairJ.hair), brow: Uint8Array.from(hairJ.brow), idx: n < 65536 ? Uint16Array.from(tris) : Uint32Array.from(tris) },
  // vertex order follows first use in the triangle list, so deltas are small and gzip well
  { pos: { kind: 'delta3', seg: n * 3 }, nrm: { kind: 'delta3', seg: n * 3 }, uv: { kind: 'delta', seg: n * 2, stride: 2 } });
fs.writeFileSync(path.join(OUT, `${id}.bin`), blob);
await repack(path.join(OUT, `${id}.bin`)); // meshopt index coding
fs.rmSync(path.join(OUT, `${id}_hair.json`));
const sizes = { c: fs.statSync(path.join(OUT, `${id}_c.webp`)).size, n: fs.statSync(path.join(OUT, `${id}_n.webp`)).size, o: fs.statSync(path.join(OUT, `${id}_o.webp`)).size };
const bytes = blob.length + sizes.c + sizes.n + sizes.o;

const idxFile = path.join(OUT, 'index.json');
const index = JSON.parse(fs.readFileSync(idxFile, 'utf8'));
index.heads = [...index.heads.filter((h: any) => h.id !== id), { id, source: meta.source, bytes, tag: pool ? spec.tag : null, skinRGB: meta.skinRGB, lead: pool ? null : id, ownHair: spec.ownHair ?? true }];
fs.writeFileSync(idxFile, JSON.stringify(index, null, 1));
console.log(id, 'verts', n, 'tris', tris.length / 3, 'bin', blob.length, 'tex', sizes, 'total KB', (bytes / 1024).toFixed(0), 'eyes', LEye.map((x) => x.toFixed(3)), 'neck', Neck.map((x) => x.toFixed(3)));
