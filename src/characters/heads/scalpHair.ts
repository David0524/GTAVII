/**
 * Hair grown from a baked head's own scalp (ICT heads carry a per-vertex hair weight): shell layers
 * offset along the scalp normal, drawn with the shared hair material, so the hair always sits on
 * the head it belongs to (our helper-mesh hair is shaped for our skull, not ICT's).
 * Close crops and teeny-weeny afros: an even layer that tapers to nothing at the hairline, with the
 * hair material's coily clumps (m1.w = 2) breaking it into tufts. Volume grows it outward.
 * Brows: short shells on the brow arcs (baked per-vertex brow weight), in the same draw.
 */
import * as THREE from 'three/webgpu';
import type { HeadAsset, fitHead } from './rocketbox';
import { hairMaterial } from '../render/materials';
import { strandTangents } from '../render/meshes';
import { KIND } from '../build/MeshBuilder';
import type { Appearance } from '../body/appearance';

const lin = (h: string) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

const OLD_CAP = typeof location !== 'undefined' && location.search.includes('oldcap');
interface ShellSpec { w: Uint8Array; layers: number; thick: (up: number, w: number) => number; density: (w: number) => number; freq: number; clump: 0 | 2; brow: boolean }

/**
 * The opaque hair cap under our own hair on a baked head: one layer 1.2 mm off the head's own scalp (its baked hair
 * weight), the hair's colour in shadow, solid except for a soft edge at the hairline. Strands and cards on top carry
 * the look; the cap makes sure no scalp shows between them from any angle (oversight, board 89).
 */
export function scalpCapMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number) {
  return scalpHairMesh(h, fit, app, skeleton, bindMatrix, lift, 0, true);
}
export function scalpHairMesh(h: HeadAsset, fit: ReturnType<typeof fitHead>, app: Appearance, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4, lift: number, lod = 0, cap = false) {
  if (!h.hair) return null;
  const coily = /afro|curly/.test(app.hair.style) || app.hair.texture > 0.7;
  const lm = h.meta.landmarks, eyeY = (lm.LEye[1] + lm.REye[1]) / 2;
  const specs: ShellSpec[] = [{
    w: h.hair, layers: [6, 4, 3, 2][Math.min(lod, 3)],
    // ~1 cm for a close crop, growing with volume (an afro's crown rises most)
    thick: (up, w) => ((0.008 + 0.004 * up) + app.hair.volume * 0.05 * (0.5 + 0.5 * up)) * w,
    density: (w) => Math.min(1, w ** 1.3) * (coily ? 1.1 : 1), freq: coily ? 3000 : 1800, clump: coily ? 2 : 0, brow: false,
  }];
  // straight short styles lie on the scalp (slicked back, side part): a slim shell, no afro volume
  if (!coily && /slick|sidePart|short|combOver/.test(app.hair.style)) specs.forEach((sp) => { if (sp.brow) return; const t = app.hair.style === 'slick' ? 0.007 : 0.012; sp.thick = (up, w) => (t * (0.7 + 0.3 * up)) * w; });
  // close crops (and bald: the head's weights hold only a fringe, see ict_tex.py 'horseshoe')
  if (app.hair.style === 'buzz' || app.hair.style === 'bald') specs.forEach((sp) => { sp.thick = (_u, w) => 0.004 * w; sp.layers = Math.min(sp.layers, 3); });
  // brows: ~1 mm of short straight strands
  // (both: triangles touching the mask are kept, density tapers to 0 at its edge: no hard cut) lying along the arc (LOD 0-1 only)
  if (h.brow && lod <= 1) specs.push({ w: h.brow, layers: 2, thick: (_u, w) => 0.0012 * w, density: (w) => w ** 1.5 * 0.85, freq: 5200, clump: 0, brow: true });
  // the cap's density ramps over the whole hairline weight (it saturated at a third of it: a hard edge), and the shell's
  // strand noise breaks that ramp up: a soft, ragged hairline instead of a drawn line (oversight, board 111b) (?oldcap)
  if (cap) specs.splice(0, specs.length, { w: h.hair, layers: 1, thick: () => 0.0024, density: OLD_CAP ? (w) => Math.min(1.2, w * 3) : (w) => 1.15 * Math.min(1, Math.max(0, (w - 0.08) / 0.85)) ** 1.4, freq: 1800, clump: 0, brow: false });
  const grey0 = [0.72, 0.7, 0.67].map((c) => c ** 2.2 / 0.72 ** 1.2);
  const col = cap ? lin(app.hair.color).map((c, i) => (c + (grey0[i] - c) * app.hair.grey) * (OLD_CAP ? 0.45 : 0.8)) : lin(app.hair.color), tip = cap ? col : col.map((c) => Math.min(1, c * 1.25 + 0.02));
  const hc = lm.Head;
  const out = { P: [] as number[], N: [] as number[], UV: [] as number[], SJ: [] as number[], SW: [] as number[], CA: [] as number[], CB: [] as number[], M0: [] as number[], M1: [] as number[], I: [] as number[] };
  for (const sp of specs) {
    const hw = sp.w;
    const tri: number[] = [];
    for (let t = 0; t < h.meta.skinIdx; t += 3) { const a = h.idx[t], b = h.idx[t + 1], c = h.idx[t + 2]; if (!h.kind[a] && (hw[a] || hw[b] || hw[c])) tri.push(a, b, c); }
    if (!tri.length) continue;
    const used = [...new Set(tri)], at = new Map(used.map((v, i) => [v, i]));
    for (let L = 0; L < sp.layers; L++) {
      const hl = sp.layers === 1 ? 0.5 : L / (sp.layers - 1);
      const base = out.P.length / 3;
      for (const v of used) {
        const w = hw[v] / 255;
        const x = h.pos[v * 3], y = h.pos[v * 3 + 1], z = h.pos[v * 3 + 2];
        const up = Math.min(1, Math.max(0, (y - eyeY) / 0.11));
        const off = cap ? sp.thick(up, w) : sp.thick(up, w) * (0.12 + 0.88 * hl);
        const p = fit.map(x + h.nrm[v * 3] * off, y + h.nrm[v * 3 + 1] * off, z + h.nrm[v * 3 + 2] * off);
        out.P.push(p[0], p[1] + lift, p[2]);
        for (let c = 0; c < 3; c++) { out.N.push(h.nrm[v * 3 + c]); out.CA.push(col[c]); out.CB.push(tip[c]); }
        for (let c = 0; c < 4; c++) { out.SJ.push(h.sj[v * 4 + c]); out.SW.push(h.sw[v * 4 + c]); }
        // strand coordinates in metres. Scalp: around the head (u), down from the crown (v).
        // Brows: strands run along the arc, so v (the long axis of the strand noise) follows x
        if (sp.brow) out.UV.push((y - eyeY) * fit.s * 3, Math.abs(x - hc[0]) * fit.s);
        else out.UV.push(Math.atan2(x - hc[0], z - hc[2]) * 0.09 * fit.s, (hc[1] + 0.09 - y) * fit.s);
        // the cap at layer 0.03: out of the root-shell darkening (another ×0.55: at 0.45 × 0.55 the cap was a dark helmet
        // band under grey hair, and showed as dark blotches through the gaps of the hair on top)
        out.M0.push(cap ? (OLD_CAP ? 0 : 0.03) : hl, sp.density(w), sp.freq, sp.brow ? 0.1 : app.hair.texture);
        out.M1.push(KIND.hair, 0, cap ? 0 : app.hair.grey, sp.clump);
      }
      for (const k of tri) out.I.push(base + at.get(k)!);
    }
  }
  if (!out.I.length) return null;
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
  geo.setAttribute('tangent', new THREE.BufferAttribute(strandTangents(geo.attributes.position.array, geo.attributes.uv.array, out.I, out.P.length / 3), 4));
  geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, hairMaterial());
  m.bind(skeleton, bindMatrix);
  m.frustumCulled = false; m.castShadow = true;
  return m;
}
