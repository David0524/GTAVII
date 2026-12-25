/**
 * Hair grown from a baked head's own scalp (ICT heads carry a per-vertex hair weight): shell layers
 * offset along the scalp normal, drawn with the shared hair material, so the hair always sits on
 * the head it belongs to (our helper-mesh hair is shaped for our skull, not ICT's).
 * Close crops and teeny-weeny afros: an even layer that tapers to nothing at the hairline, with the
 * hair material's coily clumps (m1.w = 2) breaking it into tufts. Volume grows it outward.
 * Brows: short shells on the brow arcs (baked per-vertex brow weight), in the same draw.
 */
import { SLICE_MS, runToEnd } from '../slice';
import * as THREE from 'three/webgpu';
import type { HeadAsset, fitHead } from './rocketbox';
import { hairMaterial } from '../render/materials';
import { strandTangents } from '../render/meshes';
import { KIND } from '../build/MeshBuilder';
import type { Appearance } from '../body/appearance';

const lin = (h: string) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/** ?capk=: the cap's lift for near-black hair over x0.8 (measured: 3.2 took Mei-lin's blotches from 5 to 8 sRGB against the hair's 26) */
const CAP_DARK_K = typeof location !== 'undefined' && location.search.includes('capk=') ? +new URLSearchParams(location.search).get('capk')! : 11;
const CAP_NAPE = typeof location !== 'undefined' && location.search.includes('capnape');
const OLD_CAP = typeof location !== 'undefined' && location.search.includes('oldcap');
const OLD_CROWN = typeof location !== 'undefined' && location.search.includes('oldcrown');
const OLD_NAPE = typeof location !== 'undefined' && location.search.includes('oldnape');
const OLD_UV_SEAM = typeof location !== 'undefined' && location.search.includes('olduvseam');
const OLD_TAPER = typeof location !== 'undefined' && location.search.includes('oldtaper');
interface ShellSpec { w: Uint8Array; layers: number; thick: (up: number, w: number) => number; density: (w: number) => number; freq: number; clump: 0 | 2; brow: boolean }

/**
 * The opaque hair cap under our own hair on a baked head: one layer 1.2 mm off the head's own scalp (its baked hair
 * weight), the hair's colour in shadow, solid except for a soft edge at the hairline. Strands and cards on top carry
 * the look; the cap makes sure no scalp shows between them from any angle (oversight, board 89).
 */
export function scalpCapMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number) {
  return scalpHairMesh(h, fit, app, skeleton, bindMatrix, lift, 0, true);
}
/** scalpCapMesh sliced for the staged build (slice.ts) */
export function scalpCapMeshSteps(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number) { return scalpHairMeshSteps(h, fit, app, skeleton, bindMatrix, lift, 0, true); }
export function scalpHairMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number, lod = 0, cap = false) { return runToEnd(scalpHairMeshSteps(h, fit, app, skeleton, bindMatrix, lift, lod, cap)); }
export function* scalpHairMeshSteps(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number, lod = 0, cap = false): Generator<void, THREE.SkinnedMesh | null> {
  let t0 = performance.now();
  if (!h.hair) return null;
  const coily = /afro|curly/.test(app.hair.style) || app.hair.texture > 0.7;
  const lm = h.meta.landmarks, eyeY = (lm.LEye[1] + lm.REye[1]) / 2;
  const specs: ShellSpec[] = [{
    w: h.hair, layers: [6, 4, 3, 2][Math.min(lod, 3)],
    // ~1 cm for a close crop, growing with volume (an afro's crown rises most)
    // (a short crop is tapered: its volume is on top, close over the ears and at the nape. Even half volume at and below the eyes,
    // Delphine's flared out over her ears and ended in a straight bowl line at the nape, board 158. ?oldtaper)
    // (and its crown eased ~12%: from behind it read tall and narrow, board 159. ?oldcrown)
    thick: (up, w) => ((0.008 + 0.004 * up) + app.hair.volume * 0.05 * (app.hair.style === 'afroShort' && !OLD_TAPER ? (0.1 + 0.9 * up) * up * (OLD_CROWN ? 1 : 1 - 0.12 * up * up) : 0.5 + 0.5 * up)) * w,
    // coily edges thin out over a wider band of the baked hair weight: a soft, broken nape and hairline (a hard even line at the
    // nape, board 158/159). ?oldnape
    density: (w) => (coily && !OLD_NAPE ? Math.min(1, Math.max(0, (w - 0.05) / 0.75)) ** 1.6 : Math.min(1, w ** 1.3)) * (coily ? 1.1 : 1), freq: coily ? 3000 : 1800, clump: coily ? 2 : 0, brow: false,
  }];
  // straight short styles lie on the scalp (slicked back, side part): a slim shell, no afro volume
  if (!coily && /slick|sidePart|short|combOver/.test(app.hair.style)) specs.forEach((sp) => { if (sp.brow) return; const t = app.hair.style === 'slick' ? 0.007 : 0.012; sp.thick = (up, w) => (t * (0.7 + 0.3 * up)) * w; });
  // close crops (and bald: the head's weights hold only a fringe, see ict_tex.py 'horseshoe')
  // A buzz cut is stubble: the fine strand noise, near-full cover, even on coily hair. In the coily clump mode, centimetre
  // holes showed the scalp, and grey stubble on a dark scalp read as a black-and-white leopard pattern under every police cap
  // (board 119, oversight P1)
  if (app.hair.style === 'buzz' || app.hair.style === 'bald') specs.forEach((sp) => { sp.thick = (_u, w) => 0.004 * w; sp.layers = Math.min(sp.layers, 3); if (app.hair.style === 'buzz' && !sp.brow) { sp.clump = 0; sp.freq = 2400; sp.density = (w) => Math.min(1, 1.25 * w ** 1.1); } });
  // brows: ~1 mm of short straight strands
  // (both: triangles touching the mask are kept, density tapers to 0 at its edge: no hard cut) lying along the arc (LOD 0-1 only)
  if (h.brow && lod <= 1) specs.push({ w: h.brow, layers: 2, thick: (_u, w) => 0.0012 * w, density: (w) => w ** 1.5 * 0.85, freq: 5200, clump: 0, brow: true });
  // the cap's density ramps over the whole hairline weight (it saturated at a third of it: a hard edge), and the shell's
  // strand noise breaks that ramp up: a soft, ragged hairline instead of a drawn line (oversight, board 111b) (?oldcap)
  if (cap) specs.splice(0, specs.length, { w: h.hair, layers: 1, thick: () => 0.0024, density: OLD_CAP ? (w) => Math.min(1.2, w * 3) : (w) => 1.15 * Math.min(1, Math.max(0, (w - 0.08) / 0.85)) ** 1.4, freq: 1800, clump: 0, brow: false });
  const grey0 = [0.72, 0.7, 0.67].map((c) => c ** 2.2 / 0.72 ** 1.2);
  // the cap in the hair's apparent colour: dark hair reads lighter than its albedo through the cards' sheen, and the matte cap
  // in its shadow colour showed through card gaps as black blotches (Mei-lin's crown: cap 5 against hair 26 sRGB median,
  // board 114). x4 for near-black hair easing to x0.8 for brown (?oldcap: x0.45)
  const hl0 = lin(app.hair.color), hlum = (hl0[0] * 0.2126 + hl0[1] * 0.7152 + hl0[2] * 0.0722) * (1 - app.hair.grey) + 0.4 * app.hair.grey;
  const capK = OLD_CAP ? 0.45 : 0.8 + CAP_DARK_K * (1 - Math.min(1, Math.max(0, (hlum - 0.003) / 0.027)));
  const col = cap ? hl0.map((c, i) => (c + (grey0[i] - c) * app.hair.grey) * capK) : hl0, tip = cap ? col : col.map((c) => Math.min(1, c * 1.25 + 0.02));
  const hc = lm.Head;
  const out = { P: [] as number[], N: [] as number[], UV: [] as number[], SJ: [] as number[], SW: [] as number[], CA: [] as number[], CB: [] as number[], M0: [] as number[], M1: [] as number[], I: [] as number[] };
  for (const sp of specs) {
    if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
    const hw = sp.w;
    const tri: number[] = [];
    for (let t = 0; t < h.meta.skinIdx; t += 3) { if ((t & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } const a = h.idx[t], b = h.idx[t + 1], c = h.idx[t + 2]; if (!h.kind[a] && (hw[a] || hw[b] || hw[c])) tri.push(a, b, c); }
    if (!tri.length) continue;
    const used = [...new Set(tri)], at = new Map(used.map((v, i) => [v, i]));
    // u runs round the head by angle and wraps at the back: a triangle across the wrap ran a whole turn of strands backwards
    // over its few millimetres (a stripe down the back of the head, boards 158-161). Its vertices past the wrap are doubled
    // with u carried on. ?olduvseam
    const nU = used.length, loc = tri.map((v) => at.get(v)!);
    if (!sp.brow && !OLD_UV_SEAM) {
      const ang = (v: number) => Math.atan2(h.pos[v * 3] - hc[0], h.pos[v * 3 + 2] - hc[2]), dup = new Map<number, number>();
      for (let t = 0; t < tri.length; t += 3) {
        const a = [ang(tri[t]), ang(tri[t + 1]), ang(tri[t + 2])]; if (Math.max(...a) - Math.min(...a) <= Math.PI) continue;
        for (let c = 0; c < 3; c++) if (a[c] < 0) { const v = tri[t + c]; let i = dup.get(v); if (i === undefined) { i = used.length; dup.set(v, i); used.push(v); } loc[t + c] = i; }
      }
    }
    // a crop's nape thins out over its lowest 2.5 cm at the back (fewer, flatter coils: a soft broken edge, not a hard line at
    // the end of the baked hair weight; Delphine, board 158/159). ?oldnape
    let napeY = Infinity;
    const napeOn = !cap && !sp.brow && coily && app.hair.style === 'afroShort' && !OLD_NAPE;
    if (napeOn) for (const v of used) if (h.pos[v * 3 + 2] < hc[2] - 0.01 && hw[v] > 128) napeY = Math.min(napeY, h.pos[v * 3 + 1]);
    // (its height varies along the nape, so the edge breaks up instead of running level)
    const napeT = (y: number, z: number, x: number) => (napeOn && z < hc[2] - 0.01 && Number.isFinite(napeY) ? Math.min(1, Math.max(0, (y - napeY - 0.012 * Math.sin((x - hc[0]) * 95) - 0.008 * Math.sin((x - hc[0]) * 260 + 1.3)) / 0.025)) : 1);
    for (let L = 0; L < sp.layers; L++) {
      if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
      const hl = sp.layers === 1 ? 0.5 : L / (sp.layers - 1);
      const base = out.P.length / 3;
      for (let ui = 0; ui < used.length; ui++) {
        const v = used[ui], turn = ui >= nU ? 2 * Math.PI : 0;
        if (performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
        const w = hw[v] / 255;
        const x = h.pos[v * 3], y = h.pos[v * 3 + 1], z = h.pos[v * 3 + 2];
        const up = Math.min(1, Math.max(0, (y - eyeY) / 0.11));
        const nT = napeT(y, z, x), off = (cap ? sp.thick(up, w) : sp.thick(up, w) * (0.12 + 0.88 * hl)) * (0.35 + 0.65 * nT);
        const p = fit.map(x + h.nrm[v * 3] * off, y + h.nrm[v * 3 + 1] * off, z + h.nrm[v * 3 + 2] * off);
        out.P.push(p[0], p[1] + lift, p[2]);
        for (let c = 0; c < 3; c++) { out.N.push(h.nrm[v * 3 + c]); out.CA.push(col[c]); out.CB.push(tip[c]); }
        for (let c = 0; c < 4; c++) { out.SJ.push(h.sj[v * 4 + c]); out.SW.push(h.sw[v * 4 + c]); }
        // strand coordinates in metres. Scalp: around the head (u), down from the crown (v).
        // Brows: strands run along the arc, so v (the long axis of the strand noise) follows x
        if (sp.brow) out.UV.push((y - eyeY) * fit.s * 3, Math.abs(x - hc[0]) * fit.s);
        else out.UV.push((Math.atan2(x - hc[0], z - hc[2]) + turn) * 0.09 * fit.s, (hc[1] + 0.09 - y) * fit.s);
        // the cap at layer 0.03: out of the root-shell darkening (another ×0.55: at 0.45 × 0.55 the cap was a dark helmet
        // band under grey hair, and showed as dark blotches through the gaps of the hair on top)
        // the cap stops above the nape: below the ears at the back it showed under the hair shell's edge as a blunt strip
        // (Odessa's white nape, board 114); the shell and the scalp carry the hairline there (?capnape to keep it)
        const napeF = cap && !CAP_NAPE && z < hc[2] - 0.01 ? Math.min(1, Math.max(0, (y - (eyeY - 0.045)) / 0.04)) : 1;
        out.M0.push(cap ? (OLD_CAP ? 0 : 0.03) : hl, sp.density(w) * napeF * (0.25 + 0.75 * nT), sp.freq, sp.brow ? 0.1 : app.hair.texture);
        out.M1.push(KIND.hair, 0, cap ? 0 : app.hair.grey, sp.clump);
      }
      for (const k of loc) out.I.push(base + k);
    }
  }
  if (!out.I.length) return null;
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(out.P), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(out.N), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(out.UV), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(out.SJ), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(out.SW), 4));
  geo.setAttribute('cA', new THREE.BufferAttribute(Float32Array.from(out.CA), 3));
  geo.setAttribute('cB', new THREE.BufferAttribute(Float32Array.from(out.CB), 3));
  geo.setAttribute('m0', new THREE.BufferAttribute(Float32Array.from(out.M0), 4));
  geo.setAttribute('m1', new THREE.BufferAttribute(Float32Array.from(out.M1), 4));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(out.I), 1));
  // the hair material reads a strand tangent (its cards path); shells take the combed-down direction, but the attribute must exist
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); }
  geo.setAttribute('tangent', new THREE.BufferAttribute(strandTangents(geo.attributes.position.array, geo.attributes.uv.array, out.I, out.P.length / 3), 4));
  geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, hairMaterial());
  m.bind(skeleton, bindMatrix);
  m.frustumCulled = false; m.castShadow = true;
  return m;
}

/**
 * The hairline's fine hairs (oversight, boards 110-111: a hard line where the hair meets the skin; a real hairline thins
 * out over a centimetre into single short hairs): short cards of the thin-strand texture, rooted just inside the head's
 * hairline (its baked hair weight 0.2-0.6) and running out over the skin, down the weight's slope. Each card is a few
 * millimetres wide with ~10 strands; their alpha (strands, not clumps) leaves skin between them. ?nowisps to compare.
 */
export function hairlineWispsMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number) { return runToEnd(hairlineWispsMeshSteps(h, fit, app, skeleton, bindMatrix, lift)); }
/** hairlineWispsMesh sliced for the staged build (slice.ts) */
export function* hairlineWispsMeshSteps(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number): Generator<void, THREE.SkinnedMesh | null> {
  let t0 = performance.now();
  if (!h.hair || (typeof location !== 'undefined' && location.search.includes('nowisps'))) return null;
  const n = h.pos.length / 3, w = h.hair;
  // weight gradient per vertex from its triangle neighbours (toward more hair)
  const g = new Float32Array(n * 3), cnt = new Uint16Array(n);
  for (let t = 0; t < h.meta.skinIdx; t += 3) {
    if ((t & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    const vs = [h.idx[t], h.idx[t + 1], h.idx[t + 2]];
    if (vs.some((v) => h.kind[v])) continue;
    for (const a of vs) for (const b of vs) {
      if (a === b) continue;
      const dw = (w[b] - w[a]) / 255;
      for (let c = 0; c < 3; c++) g[a * 3 + c] += dw * (h.pos[b * 3 + c] - h.pos[a * 3 + c]);
      cnt[a]++;
    }
  }
  const lm = h.meta.landmarks, eyeY = (lm.LEye[1] + lm.REye[1]) / 2;
  let seed = 1974;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grey0 = [0.72, 0.7, 0.67].map((c) => c ** 2.2 / 0.72 ** 1.2);
  const col = lin(app.hair.color).map((c, i) => (c + (grey0[i] - c) * app.hair.grey) * 0.7);
  const tip = col.map((c) => Math.min(1, c * 1.05));
  const out = { P: [] as number[], N: [] as number[], UV: [] as number[], SJ: [] as number[], SW: [] as number[], CA: [] as number[], CB: [] as number[], M0: [] as number[], M1: [] as number[], I: [] as number[] };
  let id = 0;
  for (let v = 0; v < n; v++) {
    if ((v & 255) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    if (h.kind[v]) continue;
    const wv = w[v] / 255;
    if (wv < 0.2 || wv > 0.6 || !cnt[v]) continue;
    if (h.pos[v * 3 + 1] < eyeY - 0.01) continue; // not the nape / behind the ears' lower line (hidden by the hair there)
    if (rnd() > WISP_DENSITY) continue;
    const N = [h.nrm[v * 3], h.nrm[v * 3 + 1], h.nrm[v * 3 + 2]];
    // down the slope (out over the skin), in the scalp's tangent plane
    let d = [-g[v * 3], -g[v * 3 + 1], -g[v * 3 + 2]];
    const dn = d[0] * N[0] + d[1] * N[1] + d[2] * N[2];
    d = [d[0] - N[0] * dn, d[1] - N[1] * dn, d[2] - N[2] * dn];
    const dl = Math.hypot(d[0], d[1], d[2]); if (dl < 1e-6) continue;
    d = d.map((x) => x / dl);
    // across the card: N x d
    const a = [N[1] * d[2] - N[2] * d[1], N[2] * d[0] - N[0] * d[2], N[0] * d[1] - N[1] * d[0]];
    for (let rep = 0; rep < WISP_PER; rep++) {
    const len = 0.004 + rnd() * 0.01, wid = 0.0006 + rnd() * 0.0004, back = 0.003 + rnd() * 0.005, turn = (rnd() - 0.5) * 1.2;
    const base = out.P.length / 3;
    const SEG = 3;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, along = -back + (len + back) * t;
      // a slight sideways sweep and a lift that grows to the tip (hairs stand a hair's breadth off the skin)
      const sx = turn * along, lf = 0.0006 + 0.0012 * t;
      for (const side of [-0.5, 0.5]) {
        const q = [0, 1, 2].map((c) => h.pos[v * 3 + c] + d[c] * along + a[c] * (side * wid * (1 - 0.5 * t) + sx) + N[c] * lf);
        const p = fit.map(q[0], q[1], q[2]);
        out.P.push(p[0], p[1] + lift, p[2]);
        for (let c = 0; c < 3; c++) { out.N.push(N[c]); out.CA.push(col[c]); out.CB.push(tip[c]); }
        for (let c = 0; c < 4; c++) { out.SJ.push(h.sj[v * 4 + c]); out.SW.push(h.sw[v * 4 + c]); }
        // one strand per ribbon (the hair material's strand LOD, m1.w = 3: a soft round profile across, a tapering tip); a
        // slice of the card texture mip-averaged into solid grey tabs at a few pixels across
        out.UV.push(id + side + 0.5, t);
        out.M0.push(0.9, 1, t, app.hair.texture);
        out.M1.push(KIND.hair, 4, app.hair.grey, 3);
      }
      if (i) { const r0 = base + (i - 1) * 2, r1 = base + i * 2; out.I.push(r0, r1, r1 + 1, r0, r1 + 1, r0 + 1); }
    }
    id++;
    }
  }
  if (!out.I.length) return null;
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } 
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(out.P), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(out.N), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(out.UV), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(out.SJ), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(out.SW), 4));
  geo.setAttribute('cA', new THREE.BufferAttribute(Float32Array.from(out.CA), 3));
  geo.setAttribute('cB', new THREE.BufferAttribute(Float32Array.from(out.CB), 3));
  geo.setAttribute('m0', new THREE.BufferAttribute(Float32Array.from(out.M0), 4));
  geo.setAttribute('m1', new THREE.BufferAttribute(Float32Array.from(out.M1), 4));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(out.I), 1));
  if (performance.now() - t0 > 2) { yield; t0 = performance.now(); }
  geo.setAttribute('tangent', new THREE.BufferAttribute(strandTangents(geo.attributes.position.array, geo.attributes.uv.array, out.I, out.P.length / 3), 4));
  geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, hairMaterial());
  m.bind(skeleton, bindMatrix);
  m.frustumCulled = false; m.castShadow = false;
  return m;
}
const WISP_DENSITY = typeof location !== 'undefined' && location.search.includes('wisps=') ? +new URLSearchParams(location.search).get('wisps')! : 1;
const WISP_PER = typeof location !== 'undefined' && location.search.includes('wispper=') ? +new URLSearchParams(location.search).get('wispper')! : 4;
