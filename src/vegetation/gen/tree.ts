/**
 * Procedural tree generator (vegetation stream). Pure TypeScript (no three.js), deterministic per seed, so the
 * same code bakes public/vegetation/*.bin offline (tools/vegetation/bake.ts), runs in tests, and can run in a worker.
 *
 *  1. Skeleton: space colonisation (Runions et al. 2007) inside a species crown envelope, grown from a trunk
 *     (and forced leaders for the plane, elm and locust), with tropism and a little noise.
 *  2. Radii: pipe model from the twigs down (r^p = sum of children r^p), remapped so the trunk meets the
 *     species' breast-height radius, plus a root flare.
 *  3. Bark: the skeleton splits into chains (follow the thickest child); each chain becomes a swept tube with
 *     parallel-transport frames. Radial segments follow radius and LOD.
 *  4. Leaves: alpha-tested cluster cards on twig nodes, normals bent toward the crown's outward direction so the
 *     canopy shades as a volume, not as a pile of planes.
 *
 * Every vertex carries wind data: windA = (pivot of its primary limb xyz, phase), windB = (pivot of its own chain
 * or twig xyz, phase). The shader bends the whole tree by height, each limb around windA, each twig/card around
 * windB. Trunk vertices have pivots at their own position (no limb sway).
 */
import type { Species } from './species';
import { LEAF_HULLS } from './hulls';

export interface MeshData {
  position: Float32Array; normal: Float32Array; uv: Float32Array;
  windA: Float32Array; windB: Float32Array; index: Uint32Array;
}
export const SPRAY = 17, TWIG = 11;
export interface TreeMesh {
  bark: MeshData; leaves: MeshData;
  /** SPRAY numbers a leaf card: foot, size · the way it grows, its limb's phase · face, its twig's phase · twig, foot to twig, foot to limb (NearLeaves.ts) */
  sprays: number[];
  /** TWIG numbers a stretch of wood too thin for this mesh: from, radius · to, radius · its limb's phase, how far each end is from the limb's foot */
  twigs: number[];
  /** bounds: crown centre (for impostors/sphere normals), radius and height */
  bounds: { cx: number; cy: number; cz: number; r: number; h: number; w: number };
  stats: { nodes: number; tips: number; chains: number; barkTris: number; leafTris: number; cards: number };
}
export interface LodOpts {
  /** chains whose base radius is below this are dropped (m) */
  minR: number;
  /** radial segments per metre of radius, clamped to [minSeg, maxSeg] */
  segPerM: number; minSeg: number; maxSeg: number;
  /** keep every n-th skeleton node along chains (1 = all) */
  stride: number;
  /** leaf cards: keep this fraction, scaled up by 1/sqrt(fraction) to hold coverage */
  leafKeep: number;
  /** leaf-card hull vertices (src/vegetation/gen/hulls.ts): 6 for LOD0, 4 for LOD1 (a quad's triangle count) */
  hullK?: 0 | 4 | 6; // 0 = the full quad
}
// LOD0 bark: twigs under 2.5 cm radius are left to the leaf cards, 32 segments/m (was 1.2 cm, 55/m: -30% bark tris,
// 15x directive; ?vegbark=full restores the old tubes for A/B)
export const LOD0: LodOpts = { minR: 0.025, segPerM: 32, minSeg: 3, maxSeg: 9, stride: 1, leafKeep: 1, hullK: 6 };
export const LOD0_FULL_BARK: Partial<LodOpts> = { minR: 0.012, segPerM: 55, maxSeg: 12 };
export const LOD1: LodOpts = { minR: 0.05, segPerM: 20, minSeg: 3, maxSeg: 6, stride: 2, leafKeep: 0.36, hullK: 4 };

/** mulberry32: small, fast, good enough for geometry */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

interface Node { p: V3; parent: number; children: number[]; r: number; depth: number }

/** Crown envelope test: is (x, y, z) inside the species' crown? Lumpy via a few sines keyed on the seed. */
function makeEnvelope(sp: Species, rand: () => number) {
  const H = sp.H, yb = sp.crownBase * H, W = sp.crownWidth * H;
  const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28], lob = 2 + Math.floor(rand() * 3);
  const lump = (x: number, y: number, z: number) => {
    const a = Math.atan2(z, x);
    return 1 + 0.13 * Math.sin(a * lob + ph[0]) + 0.08 * Math.sin(a * (lob + 3) + ph[1] + y * 0.3) + 0.06 * Math.sin(y * 0.7 + ph[2]);
  };
  const inside = (x: number, y: number, z: number): boolean => {
    const r = Math.hypot(x, z), k = lump(x, y, z);
    if (sp.envelope === 'plane') {
      // broad, slightly flat-bottomed dome, widest a little above the middle
      const cy = yb + (H - yb) * 0.52, ry = (H - yb) * 0.55;
      const t = (y - cy) / ry; if (y < yb + 0.6) return false;
      return (r / (W * k)) ** 2 + (t < 0 ? (t * 1.15) ** 2 : t ** 2) <= 1;
    }
    if (sp.envelope === 'vase') {
      // American elm: long bare ascending limbs from a low fork, foliage in a broad arching umbrella over the top,
      // the rim drooping; hollow underneath
      const t = (y - yb) / (H - yb); if (t < 0.3 || t > 1) return false;
      const u = (t - 0.3) / 0.7; // 0 at the umbrella's lowest rim, 1 at the top
      const R = W * k * (u < 0.55 ? 0.55 + 0.45 * Math.sin((u / 0.55) * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2)));
      const inner = u < 0.45 ? R * 0.72 * (1 - u / 0.45) : 0;
      return r <= R && r >= inner;
    }
    if (sp.envelope === 'open') {
      // honey locust: open, irregular, flat-topped spread
      const cy = yb + (H - yb) * 0.55, ry = (H - yb) * 0.52; const t = (y - cy) / ry;
      if (y < yb + 0.4) return false;
      return (r / (W * k)) ** 2 + Math.abs(t) ** 2.6 <= 1;
    }
    // pin oak: pyramidal, lower limbs reaching down and out
    const yb2 = yb * 0.75, t = (y - yb2) / (H - yb2); if (t < 0 || t > 1) return false;
    const R = W * k * (t < 0.18 ? 0.7 + 0.3 * (t / 0.18) : Math.pow((1 - t) / 0.82, 0.85));
    return r <= R;
  };
  const box = { minY: sp.envelope === 'cone' ? yb * 0.75 : yb, maxY: H, W: W * 1.3 };
  return { inside, box };
}

export function generateSkeleton(sp: Species, seed: number): Node[] {
  const rand = rng(seed * 7919 + sp.kind * 104729 + 1);
  const H = sp.H, yb = sp.crownBase * H;
  const env = makeEnvelope(sp, rand);
  // attractors: clumped foliage masses (a plane's crown reads as lumps with sky between, not a ball), plus a
  // sparse uniform fill so limbs still reach between masses
  const att: V3[] = [];
  const sample = (): V3 => [(rand() * 2 - 1) * env.box.W, env.box.minY + rand() * (env.box.maxY - env.box.minY), (rand() * 2 - 1) * env.box.W];
  const centres: V3[] = [];
  for (let tries = 0; centres.length < sp.clumps && tries < sp.clumps * 400; tries++) { const c = sample(); if (env.inside(c[0], c[1], c[2])) centres.push(c); }
  const fill = sp.clumps ? 0.18 : 1;
  for (let tries = 0; att.length < sp.attractors && tries < sp.attractors * 60; tries++) {
    let q: V3;
    if (!centres.length || rand() < fill) q = sample();
    else {
      const c = centres[Math.floor(rand() * centres.length)], R = sp.clumpR * (0.7 + rand() * 0.6);
      const d = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]), r = R * Math.cbrt(rand());
      q = [c[0] + d[0] * r, c[1] + d[1] * r * 0.8, c[2] + d[2] * r];
    }
    if (env.inside(q[0], q[1], q[2])) att.push(q);
  }
  const nodes: Node[] = [];
  const addNode = (p: V3, parent: number) => { nodes.push({ p, parent, children: [], r: 0, depth: parent >= 0 ? nodes[parent].depth + 1 : 0 }); if (parent >= 0) nodes[parent].children.push(nodes.length - 1); return nodes.length - 1; };
  // trunk: gentle lean and wander up to the crown base (pin oak: a central leader most of the way up)
  const lean: V3 = [(rand() - 0.5) * 0.08, 1, (rand() - 0.5) * 0.08];
  const trunkTop = sp.leaders === 0 ? H * 0.82 : yb;
  let cur = addNode([0, 0, 0], -1), p: V3 = [0, 0, 0];
  const tStep = sp.step * 1.2;
  while (p[1] < trunkTop) {
    const d = norm(add(lean, [(rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12]));
    p = add(p, mul(d, tStep)); cur = addNode(p, cur);
  }
  // forced leaders: scaffold limbs fanning out from the crown base
  if (sp.leaders > 0) {
    const a0 = rand() * 6.283;
    for (let k = 0; k < sp.leaders; k++) {
      const a = a0 + (k / sp.leaders) * 6.283 + (rand() - 0.5) * 0.6;
      const tilt = sp.envelope === 'vase' ? 0.42 : sp.envelope === 'open' ? 0.75 : 0.6 + rand() * 0.25;
      let q = nodes[cur].p, from = cur;
      const dir = norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt]);
      const n = Math.max(1, sp.leaderSteps - 1 + Math.floor(rand() * 3));
      for (let s = 0; s < n; s++) { q = add(q, mul(norm(add(dir, [(rand() - 0.5) * 0.15, 0, (rand() - 0.5) * 0.15])), sp.step * 1.4)); from = addNode(q, from); }
    }
  }
  // spatial hash of nodes
  const cell = sp.influence, grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  const insert = (i: number) => { const k = key(...nodes[i].p); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); };
  nodes.forEach((_, i) => insert(i));
  const near = (q: V3, rad: number, fn: (i: number, d: number) => void) => {
    const cx = Math.floor(q[0] / cell), cy = Math.floor(q[1] / cell), cz = Math.floor(q[2] / cell), span = Math.ceil(rad / cell);
    for (let x = cx - span; x <= cx + span; x++) for (let y = cy - span; y <= cy + span; y++) for (let z = cz - span; z <= cz + span; z++) {
      const list = grid.get(`${x},${y},${z}`); if (!list) continue;
      for (const i of list) { const d = len(sub(nodes[i].p, q)); if (d < rad) fn(i, d); }
    }
  };
  const alive = att.map(() => true);
  const maxNodes = Math.round(sp.attractors * 2.4);
  for (let iter = 0; iter < 400 && nodes.length < maxNodes; iter++) {
    const pull = new Map<number, V3>();
    let any = false;
    for (let a = 0; a < att.length; a++) {
      if (!alive[a]) continue;
      let best = -1, bd = Infinity;
      near(att[a], sp.influence, (i, d) => { if (d < bd) { bd = d; best = i; } });
      if (best < 0) continue;
      if (bd < sp.kill) { alive[a] = false; continue; }
      any = true;
      const v = norm(sub(att[a], nodes[best].p));
      pull.set(best, add(pull.get(best) ?? [0, 0, 0], v));
    }
    if (!any) break;
    let grown = 0;
    for (const [i, v] of pull) {
      const n = nodes[i];
      let d = norm(v);
      const rr = Math.hypot(n.p[0], n.p[2]) / (sp.crownWidth * H);
      const trop = sp.tropism + sp.tropismGrad * (n.p[1] / H - 0.5) - sp.droop * rr * rr;
      d = norm(add(d, [(rand() - 0.5) * 0.25, trop + (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.25]));
      const q = add(n.p, mul(d, sp.step));
      // skip if a sibling already grew to (almost) the same place
      if (n.children.some((c) => len(sub(nodes[c].p, q)) < sp.step * 0.4)) continue;
      if (q[1] < 0.5) continue;
      const k = addNode(q, i); insert(k); grown++;
      for (let a = 0; a < att.length; a++) if (alive[a] && Math.abs(att[a][1] - q[1]) < sp.kill && len(sub(att[a], q)) < sp.kill) alive[a] = false;
    }
    if (!grown) break;
  }
  // radii: pipe model from tips down
  const tipR = 0.005, order = nodes.map((_, i) => i).sort((a, b) => nodes[b].depth - nodes[a].depth);
  for (const i of order) {
    const n = nodes[i];
    n.r = n.children.length ? Math.pow(n.children.reduce((s, c) => s + Math.pow(nodes[c].r, sp.pipe), 0), 1 / sp.pipe) : tipR;
  }
  const rb = nodes[0].r, k = (sp.trunkR - tipR) / Math.max(1e-6, rb - tipR);
  for (const n of nodes) n.r = tipR + (n.r - tipR) * k;
  // smooth positions (not the root, not the trunk base)
  for (let it = 0; it < 2; it++) {
    const np = nodes.map((n) => n.p);
    nodes.forEach((n, i) => {
      if (n.parent < 0 || n.p[1] < 1.5 || !n.children.length) return;
      const par = nodes[n.parent].p, ch = nodes[n.children.reduce((m, c) => (nodes[c].r > nodes[m].r ? c : m), n.children[0])].p;
      np[i] = add(mul(n.p, 0.5), mul(add(par, ch), 0.25));
    });
    nodes.forEach((n, i) => (n.p = np[i]));
  }
  return nodes;
}

class Builder {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; wa: number[] = []; wb: number[] = []; idx: number[] = [];
  v(p: V3, n: V3, u: number, w: number, a: number[], b: number[]) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(u, w); this.wa.push(...a); this.wb.push(...b);
    return this.pos.length / 3 - 1;
  }
  done(): MeshData {
    return { position: new Float32Array(this.pos), normal: new Float32Array(this.nor), uv: new Float32Array(this.uv), windA: new Float32Array(this.wa), windB: new Float32Array(this.wb), index: new Uint32Array(this.idx) };
  }
}

/** Build the bark and leaf meshes for one skeleton at a level of detail. */
export function buildTree(sp: Species, nodes: Node[], seed: number, lod: LodOpts = LOD0): TreeMesh {
  const rand = rng(seed * 31337 + sp.kind * 7 + Math.round(lod.minR * 1e4));
  // chains: follow the thickest child
  const cont = nodes.map((n) => (n.children.length ? n.children.reduce((m, c) => (nodes[c].r > nodes[m].r ? c : m), n.children[0]) : -1));
  interface Chain { ids: number[]; level: number; primary: number; phase: number }
  const chains: Chain[] = [];
  const chainOf = new Int32Array(nodes.length).fill(-1);
  const stack: { start: number; level: number; primary: number }[] = [{ start: 0, level: 0, primary: -1 }];
  while (stack.length) {
    const { start, level, primary } = stack.pop()!;
    const ids: number[] = []; const ci = chains.length;
    if (nodes[start].parent >= 0) ids.push(nodes[start].parent);
    for (let i = start; i >= 0; i = cont[i]) { ids.push(i); chainOf[i] = ci; }
    // primary limb: level-1 chains are their own; deeper chains inherit; the trunk has none
    const ch: Chain = { ids, level, primary: level === 0 ? -1 : level === 1 ? ci : primary, phase: rand() * 6.283 };
    chains.push(ch);
    for (const i of ids) for (const c of nodes[i].children) if (c !== cont[i] && chainOf[c] < 0) stack.push({ start: c, level: level + 1, primary: ch.primary });
  }
  const pivotOf = (c: number): V3 => nodes[chains[c].ids[0]].p;

  // crown centre and size (for card normals and impostors)
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = 0, crownLo = Infinity;
  for (const n of nodes) { minX = Math.min(minX, n.p[0]); maxX = Math.max(maxX, n.p[0]); minZ = Math.min(minZ, n.p[2]); maxZ = Math.max(maxZ, n.p[2]); maxY = Math.max(maxY, n.p[1]); if (n.r < sp.leafR) crownLo = Math.min(crownLo, n.p[1]); }
  const cc: V3 = [(minX + maxX) / 2, (crownLo + maxY) / 2, (minZ + maxZ) / 2];

  // ---- bark
  const bark = new Builder();
  let barkTris = 0; const twigs: number[] = [];
  for (let c = 0; c < chains.length; c++) {
    const ch = chains[c];
    let ids = ch.ids;
    const r0 = nodes[ids[Math.min(1, ids.length - 1)]].r;
    const thin = (from: number) => { if (lod.hullK !== 6) return; const q = ch.primary >= 0 ? pivotOf(ch.primary) : nodes[ch.ids[0]].p, ph = ch.primary >= 0 ? chains[ch.primary].phase : 0; for (let k = Math.max(1, from); k < ch.ids.length; k++) { const a = nodes[ch.ids[k - 1]], b = nodes[ch.ids[k]]; // (the pipe model leaves them all 1 cm thick; a real twig thickens by the year toward its limb)
      const n = ch.ids.length, ga = 0.004 + 0.0024 * (n - k), gb = 0.004 + 0.0024 * (n - 1 - k); twigs.push(...a.p, Math.max(k === 1 ? Math.min(a.r, b.r * 1.3) : a.r, ga), ...b.p, k + 1 < n ? Math.max(b.r, gb) : b.r * 0.5, ph, len(sub(a.p, q)), len(sub(b.p, q))); } };
    if (r0 < lod.minR || ids.length < 2) { thin(1); continue; }
    if (lod.stride > 1) ids = ids.filter((_, k) => k === 0 || k === ids.length - 1 || k % lod.stride === 0);
    // chain trimmed where it gets thinner than half the LOD's floor (twigs vanish into the leaves)
    let end = ids.length; while (end > 2 && nodes[ids[end - 1]].r < lod.minR * 0.5) end--;
    if (lod.stride === 1) thin(end); ids = ids.slice(0, end);
    // trunk and scaffold limbs are seen from 1-2 m at eye level: rounder than the thin limbs (LOD0 only)
    const seg = Math.max(lod.minSeg, Math.min(lod.hullK === 6 && r0 > 0.16 ? 16 : lod.maxSeg, Math.ceil(r0 * lod.segPerM)));
    // radii along the chain, smoothed where a limb leaves it (the pipe model drops the radius in one step at a fork, which
    // read as a capped pipe), plus a branch collar: a limb swells into its parent over about one parent radius
    const rad = ids.map((i, k) => (k === 0 && ids.length > 1 && ch.level > 0 ? nodes[ids[1]].r * 1.05 : nodes[i].r));
    for (let pass = 0; pass < 2; pass++) for (let k = 1, prev = rad[0]; k + 1 < rad.length; k++) { const c = rad[k]; rad[k] = Math.max(c, (prev + 2 * c + rad[k + 1]) / 4); prev = c; } // only ever thicker: the parent keeps its girth at the fork
    if (ch.level > 0) {
      const R = nodes[ids[0]].r, room = Math.max(0, Math.min(R * 0.78, rad[0] * 1.7) - rad[0]);
      for (let k = 0, d = 0; k < rad.length; k++) { if (k > 0) d += len(sub(nodes[ids[k]].p, nodes[ids[k - 1]].p)); rad[k] += room * Math.exp(-d / Math.max(0.12, R * 1.1)); }
    }
    const pa = ch.primary >= 0 ? pivotOf(ch.primary) : null, pb = ch.level >= 2 ? pivotOf(c) : pa;
    // parallel transport frames
    let t0 = norm(sub(nodes[ids[1]].p, nodes[ids[0]].p));
    let nrm = norm(cross(t0, Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    // one repeat count per limb: recounting it at every ring sheared the bark wherever the girth changed (the root flare)
    const uRep = Math.max(1, Math.round(2 * Math.PI * r0 * sp.barkU * 2)) / 2;
    const ringStart: number[] = [];
    let vAcc = 0;
    // thick limbs rise out of their parent from below: two rings inside it, along ITS axis, then the limb curves away (the
    // first ring sat at the fork, and its open end showed through)
    const par = nodes[ids[0]], nose = ch.level > 0 && par.parent >= 0 && lod.hullK === 6 && r0 > 0.06 ? 2 : 0;
    const axis = nose ? norm(sub(par.p, nodes[par.parent].p)) : t0;
    if (nose) { t0 = axis; nrm = norm(sub(nrm, mul(axis, dot(nrm, axis)))); }
    for (let k = -nose; k < ids.length; k++) {
      const n = k < 0 ? { ...par, p: sub(par.p, mul(axis, Math.min(par.r * 1.5, len(sub(par.p, nodes[par.parent].p))) * (k === -2 ? 1 : 0.5))) } : nodes[ids[k]];
      const t = k < 0 ? axis : k < ids.length - 1 ? norm(sub(nodes[ids[k + 1]].p, n.p)) : t0;
      const tt = norm(add(t0, t));
      // rotate the normal into the new tangent's plane
      nrm = norm(sub(nrm, mul(tt, dot(nrm, tt))));
      const bin = cross(tt, nrm);
      let r = k < 0 ? Math.min(rad[0], par.r * 0.7) * (k === -2 ? 0.5 : 0.9) : rad[k];
      if (ch.level === 0) r *= 1 + 0.8 * Math.exp(-n.p[1] / 0.4); // root flare (eye-level pass: stronger)
      // a limb cut short by the LOD tapers to a point instead of ending in a flat stub
      if (k === ids.length - 1 && n.children.length && ch.level > 0) r *= 0.15;
      if (k > 0) vAcc += len(sub(n.p, nodes[ids[k - 1]].p));
      ringStart.push(bark.pos.length / 3);
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        // trunk buttress lobes near the base and gentle bark lumpiness
        const lob = ch.level === 0 ? 1 + 0.28 * Math.exp(-n.p[1] / 0.5) * (Math.pow(Math.max(0, Math.sin(a * 5 + 1.3)), 3) - 0.2) + 0.03 * Math.sin(a * 11) : 1; // buttress roots
        const dir: V3 = add(mul(nrm, Math.cos(a)), mul(bin, Math.sin(a)));
        const p = add(n.p, mul(dir, r * lob));
        const wA = pa ? [pa[0], pa[1], pa[2], chains[ch.primary].phase] : [p[0], p[1], p[2], 0];
        const wB = pb ? [pb[0], pb[1], pb[2], ch.phase] : [p[0], p[1], p[2], 0];
        bark.v(p, dir, (s / seg) * uRep, vAcc * sp.barkV, wA, wB);
      }
      t0 = t;
    }
    for (let k = 0; k + 1 < ringStart.length; k++) for (let s = 0; s < seg; s++) {
      const a = ringStart[k] + s, b = ringStart[k + 1] + s;
      // counter-clockwise from outside: rings run nrm -> bin = tt x nrm, so (along, around) points inward (it was wound that
      // way until 2026-12-23: the GPU culled the near wall and drew the far wall's inside, lit from the wrong side)
      bark.idx.push(a, a + 1, b, a + 1, b + 1, b); barkTris += 2;
    }
  }

  // ---- crown holes: real gaps between foliage masses (sky and limbs show through at 20-60 m). A seeded,
  // low-frequency 3D value noise over the twig nodes, biased to open the core and the underside of the crown so the
  // trunk and scaffold limbs read through the gaps. Decided per skeleton node, so LOD0, LOD1 and the impostor bake
  // (built from LOD0) all have the same holes: no pop at the switch.
  const hole = crownHoles(sp, seed, cc);
  // ---- leaves: cluster cards on twig nodes
  const leaves = new Builder(), rand1 = rand, rand2 = rng(seed * 131 + 7);
  const sprays: number[] = [], hypot3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let cards = 0;
  const scale = 1 / Math.sqrt(lod.leafKeep);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]; if (n.parent < 0) continue;
    // limbs inside the crown carry side twigs too: without them they stood bare below the leaves like antlers (2026-12-24). Their
    // own random stream, so the outer crown keeps its layout
    const limb = n.r >= sp.leafR; if (limb && (n.r > sp.leafR * 5 || n.p[1] < sp.crownBase * sp.H * 1.12)) continue;
    const isTip = n.children.length === 0;
    if (!limb && !(sp.small && isTip) && hole(n.p)) continue; // (a street tree is few limbs: none ends bare)
    const rand = limb ? rand2 : rand1;
    const count = limb ? 0.62 * lod.leafKeep : sp.cardsPerNode * (isTip ? 1.3 : 0.7) * lod.leafKeep;
    let m = Math.floor(count) + (rand() < count - Math.floor(count) ? 1 : 0);
    const dir = norm(sub(n.p, nodes[n.parent].p));
    const ch = chainOf[i] >= 0 ? chains[chainOf[i]] : null;
    const pa = ch && ch.primary >= 0 ? pivotOf(ch.primary) : n.p;
    const phA = ch && ch.primary >= 0 ? chains[ch.primary].phase : 0;
    const twig = nodes[n.parent].p;
    while (m-- > 0) {
      const out = norm(sub(n.p, cc));
      // card plane normal: mostly outward and up (leaves face the light), randomised
      const rnd: V3 = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]);
      const cn = norm(add(add(mul(out, 0.7), mul(rnd, 0.9)), [0, 0.45, 0]));
      // a spray grows on along its twig, a little to the side and out to the light, its foot on the wood; it starts anywhere along the
      // twig. (Turned at random about the joints, sprays made round bouquets with bare twig between: oversight, 2026-12-25)
      const side = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]), tv = norm(add(add(mul(dir, limb ? 0.25 : 0.75), mul(side, limb ? 0.8 : 0.62)), mul(out, 0.38)));
      const tu = norm(cross(norm(sub(cn, mul(tv, dot(cn, tv)))), tv)), foot = add(twig, mul(sub(n.p, twig), rand()));
      const s = sp.card * (0.75 + rand() * 0.5) * scale * (limb ? 0.8 : 1);
      const hw = s * 0.5 * sp.cardAspect, hh = s * 0.5;
      const c0 = add(foot, mul(tv, hh * 0.94 + (limb ? n.r * 0.6 : 0)));
      const tile = Math.floor(rand() * 4), tu0 = (tile % 2) * 0.5, tv0 = Math.floor(tile / 2) * 0.5;
      const wA = [pa[0], pa[1], pa[2], phA], wB = [twig[0], twig[1], twig[2], rand() * 6.283];
      sprays.push(foot[0], foot[1], foot[2], s, tv[0], tv[1], tv[2], phA, cn[0], cn[1], cn[2], wB[3], twig[0], twig[1], twig[2], hypot3(foot, twig), hypot3(foot, pa));
      const base = leaves.pos.length / 3;
      // the card is the cluster's hull (a 6-gon fitted to the atlas tile, tools/vegetation/hulls.py), not the full quad:
      // ~half the fragments rasterised and discarded (leaf overdraw was the top vegetation cost, profile 2026-12-17)
      const hull = (lod.hullK ? LEAF_HULLS[sp.key]?.[lod.hullK]?.[tile] : null) ?? [0, 0, 1, 0, 1, 1, 0, 1];
      for (let k = 0; k < hull.length; k += 2) {
        const u = hull[k], v = hull[k + 1];
        const p = add(c0, add(mul(tu, (u * 2 - 1) * hw), mul(tv, (v * 2 - 1) * hh)));
        // bent normal: blend the card normal with the crown's outward direction (volume shading)
        const vn = norm(add(mul(cn, 0.35), mul(norm(sub(p, cc)), 0.65)));
        leaves.v(p, vn, tu0 + u * 0.5, tv0 + v * 0.5, wA, wB);
      }
      for (let k = 1; k + 1 < hull.length / 2; k++) leaves.idx.push(base, base + k, base + k + 1);
      cards++;
    }
  }
  const tips = nodes.filter((n) => !n.children.length).length;
  const w = Math.max(maxX - minX, maxZ - minZ);
  return {
    bark: bark.done(), leaves: leaves.done(), sprays, twigs,
    bounds: { cx: cc[0], cy: cc[1], cz: cc[2], r: Math.hypot(w / 2, maxY / 2) + sp.card, h: maxY + sp.card * 0.5, w: w + sp.card },
    stats: { nodes: nodes.length, tips, chains: chains.length, barkTris, leafTris: leaves.idx.length / 3, cards },
  };
}

/** detail for a form: a street tree's limbs are thinner, and its few sprays are all needed */
export const lodFor = (sp: Species, o: LodOpts): LodOpts => (sp.small ? { ...o, minR: o.leafKeep < 1 ? o.minR * sp.small * 0.72 : 0.0045, segPerM: o.segPerM / sp.small, leafKeep: o.leafKeep < 1 ? 0.5 : 1 } : o);

export function generateTree(sp: Species, seed: number, lod: LodOpts = LOD0): TreeMesh {
  return buildTree(sp, generateSkeleton(sp, seed), seed, lod);
}

/** Smooth 3D value noise in [0, 1] (trilinear over hashed lattice values, smoothstep fade). */
function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const h = (i: number, j: number, k: number) => { let t = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(seed, 1274126177); t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const f = (t: number) => t * t * (3 - 2 * t), u = f(xf), v = f(yf), w = f(zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}

/** Crown-hole test for a twig node position: ~25-35% of nodes, in irregular clumps ~3-6 m across, more in the core. */
export function crownHoles(sp: Species, seed: number, cc: [number, number, number]) {
  const s = seed * 131 + sp.kind * 977 + 7, W = sp.crownWidth * sp.H;
  const g = sp.small ?? 1;
  return (q: [number, number, number]) => {
    const p = q, n = valueNoise3(p[0] / (3.4 * g), p[1] / (2.6 * g), p[2] / (3.4 * g), s) * 0.7 + valueNoise3(p[0] / (1.5 * g), p[1] / (1.5 * g), p[2] / (1.5 * g), s + 1) * 0.3;
    const rr = Math.hypot(p[0], p[2]) / W, inner = 1 - Math.min(1, Math.max(0, (rr - 0.15) / 0.55));
    const low = p[1] < cc[1] ? Math.min(1, (cc[1] - p[1]) / (sp.H * 0.25)) : 0;
    // the pin oak's dense pyramid keeps its mass (cone: most nodes sit near the axis and low)
    const cone = sp.envelope === 'cone';
    return n > (cone ? 0.7 : 0.69) - (cone ? 0.06 : 0.18) * inner - (cone ? 0 : 0.08) * low;
  };
}

/** Skeleton wire format: 5 floats per node (x, y, z, radius, parent index; -1 for the root), parents before children. */
export function packSkeleton(nodes: Node[]): Float32Array {
  const out = new Float32Array(nodes.length * 5);
  nodes.forEach((n, i) => out.set([n.p[0], n.p[1], n.p[2], n.r, n.parent], i * 5));
  return out;
}
export function unpackSkeleton(a: Float32Array): Node[] {
  const nodes: Node[] = [];
  for (let i = 0; i < a.length / 5; i++) {
    const parent = a[i * 5 + 4];
    nodes.push({ p: [a[i * 5], a[i * 5 + 1], a[i * 5 + 2]], r: a[i * 5 + 3], parent, children: [], depth: parent >= 0 ? nodes[parent].depth + 1 : 0 });
    if (parent >= 0) nodes[parent].children.push(i);
  }
  return nodes;
}
export type { Node as SkeletonNode };
