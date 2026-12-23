import * as THREE from 'three/webgpu';
import { SLOTS } from './builder';

/**
 * Cavity field for grime packed into a car's recesses and joints, and a soft occlusion there.
 * The LOD0 surfaces (body, hood, doors, deck lid, bumpers: all in body space) are voxelized at
 * ~2 cm into a two-channel 3D texture:
 *
 * - R, "front": box-blurred (radius ~6 cm) and sampled by the paint `offset` metres out along
 *   its normal, so it counts only what stands in front of a panel: a bumper ahead of the lamp
 *   panel, the grille surround around its slots. Never what's behind (trunk floor, inner skins,
 *   door cards). Glass is left out of this channel: a raked backlight or windscreen over a deck or
 *   cowl would otherwise lay a broad stripe out across the open panel.
 * - G, "joint": a tight symmetric blur (±1 cell, ~3 cm) of everything, glass included, divided by
 *   a flat panel's value. It rises only where two surfaces meet within a few centimetres: the
 *   deck-to-backlight and cowl-to-windscreen joints, drip rails, moulding steps.
 *
 * Only outward-facing triangles are voxelized (inner skins, bumper backs and liners face the
 * centre line). Stored as plane-equivalents / 2 (R) and ratio-to-flat / 2 (G). Cabin slots are left out.
 */
export interface CavityField { tex: THREE.Data3DTexture; min: THREE.Vector3; size: THREE.Vector3; offset: number }

const SKIP = new Set(['interior', 'seat', 'wood', 'gauge', 'needle', 'dome'].map((s) => SLOTS.indexOf(s as (typeof SLOTS)[number])));
const GLASS = new Set(['glass', 'glassF', 'glassB', 'glassL', 'glassR'].map((s) => SLOTS.indexOf(s as (typeof SLOTS)[number])));

export function buildCavityField(geos: (THREE.BufferGeometry | null | undefined)[], opts: { blur?: number; maxCells?: number; minCell?: number } = {}): CavityField | null {
  const it = cavitySteps(geos, opts);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

/** The same build as a generator: yields every few thousand triangles / blur lines (time slicing). */
/** Most cells in a field's grid (each Float32 pass: 4 bytes a cell). */
const MAX_GRID = 1_500_000;
export function* cavitySteps(geos: (THREE.BufferGeometry | null | undefined)[], opts: { blur?: number; maxCells?: number; minCell?: number } = {}): Generator<void, CavityField | null> {
  const list = geos.filter((g): g is THREE.BufferGeometry => !!g && !!g.index);
  if (!list.length) return null;
  const blur = opts.blur ?? 0.06;
  const bb = new THREE.Box3();
  for (const g of list) { g.computeBoundingBox(); bb.union(g.boundingBox!); }
  bb.expandByScalar(2 * blur + 0.06);
  const size = bb.getSize(new THREE.Vector3());
  // cell: 1/300 of the longest side, at least 2 cm, and coarse enough that the grid stays under MAX_GRID cells (a
  // bus or tanker at 1/300 reached ~6M: each Float32 grid 25 MB, two alive at once mid-blur; PERF High heap)
  const cell = Math.max(opts.minCell ?? 0.02, Math.max(size.x, size.y, size.z) / (opts.maxCells ?? 300), Math.cbrt((size.x * size.y * size.z) / MAX_GRID));
  const nx = Math.ceil(size.x / cell), ny = Math.ceil(size.y / cell), nz = Math.ceil(size.z / cell);
  const N = nx * ny * nz;
  const flags = new Uint8Array(N); // 1 = solid (not glass), 2 = glass
  const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  // only outward-facing triangles count: inner skins (a lid is a 3 cm shell), bumper backs and
  // liners face the car's centre line and would read as a second surface behind every panel
  // the centre line's height: the body's mean vertex height (the bounding box is skewed by aerials)
  let ym = 0;
  { const p0 = list[0].getAttribute('position'); for (let i = 0; i < p0.count; i++) ym += p0.getY(i); ym /= Math.max(1, p0.count); }
  const zA = bb.min.z + 1, zB = bb.max.z - 1;
  for (const g of list) {
    const pos = g.getAttribute('position'), idx = g.index!;
    const groups = g.groups.length ? g.groups : [{ start: 0, count: idx.count, materialIndex: 0 }];
    for (const grp of groups) {
      const mi = grp.materialIndex ?? 0;
      if (SKIP.has(mi)) continue;
      const bit = GLASS.has(mi) ? 2 : 1;
      for (let k = grp.start; k < grp.start + grp.count; k += 3) {
        a.fromBufferAttribute(pos, idx.getX(k)); b.fromBufferAttribute(pos, idx.getX(k + 1)); c.fromBufferAttribute(pos, idx.getX(k + 2));
        e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2);
        const mx = (a.x + b.x + c.x) / 3, my = (a.y + b.y + c.y) / 3, mz = (a.z + b.z + c.z) / 3;
        if (e1.x * mx + e1.y * (my - ym) + e1.z * (mz - Math.min(zB, Math.max(zA, mz))) < 0) continue;
        const e = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
        const n = Math.max(1, Math.ceil(e / (cell * 0.5)));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const u = i / n, v = j / n, w = 1 - u - v;
          const ix = Math.floor((a.x * w + b.x * u + c.x * v - bb.min.x) / cell), iy = Math.floor((a.y * w + b.y * u + c.y * v - bb.min.y) / cell), iz = Math.floor((a.z * w + b.z * u + c.z * v - bb.min.z) / cell);
          if (ix >= 0 && iy >= 0 && iz >= 0 && ix < nx && iy < ny && iz < nz) flags[at(ix, iy, iz)] |= bit;
        }
        if ((k % 3000) === 0) yield;
      }
    }
  }
  // separable box blur (running sums) of `src` into a new array, radius r cells on each axis
  const bx: number[] = [], by: number[] = [], bz: number[] = [];
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) bx.push(at(0, y, z));
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) by.push(at(x, 0, z));
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) bz.push(at(x, y, 0));
  function* blur3(src: Float32Array, r: number): Generator<void, Float32Array> {
    let s: Float32Array = src, d: Float32Array = new Float32Array(N);
    for (const [len, stride, bases] of [[nx, 1, bx], [ny, nx, by], [nz, nx * ny, bz]] as const) {
      for (let li = 0; li < bases.length; li++) {
        const base = bases[li];
        if ((li & 1023) === 1023) yield;
        let sum = 0;
        for (let i = 0; i < Math.min(r, len); i++) sum += s[base + i * stride];
        for (let i = 0; i < len; i++) {
          if (i + r < len) sum += s[base + (i + r) * stride];
          if (i - r - 1 >= 0) sum -= s[base + (i - r - 1) * stride];
          d[base + i * stride] = sum;
        }
      }
      const t = s === src ? new Float32Array(N) : s; s = d; d = t;
    }
    return s;
  }
  const solid = new Float32Array(N), any = new Float32Array(N);
  for (let i = 0; i < N; i++) { solid[i] = flags[i] & 1; any[i] = flags[i] ? 1 : 0; }
  yield;
  const rF = Math.max(1, Math.round(blur / cell));
  const front = yield* blur3(solid, rF);
  const joint = yield* blur3(any, 1);
  // a flat panel's joint value: the median over occupied cells
  const samples: number[] = [];
  const stepS = Math.max(1, Math.floor(N / 400000));
  for (let i = 0; i < N; i += stepS) if (flags[i]) samples.push(joint[i]);
  if (!samples.length) return null;
  samples.sort((p, q) => p - q);
  const flat = samples[samples.length >> 1] || 1;
  yield;
  const plane = (2 * rF + 1) ** 2;
  const data = new Uint8Array(N * 2);
  for (let i = 0; i < N; i++) {
    data[i * 2] = Math.min(255, Math.round((front[i] / plane) * 0.5 * 255));
    data[i * 2 + 1] = Math.min(255, Math.round((joint[i] / flat) * 0.5 * 255));
  }
  const tex = new THREE.Data3DTexture(data, nx, ny, nz);
  tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping;
  tex.unpackAlignment = 1; tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return { tex, min: bb.min.clone(), size: new THREE.Vector3(nx * cell, ny * cell, nz * cell), offset: (rF + 1.6) * cell };
}

/** A neutral 1-cell field (open flat panel everywhere): the placeholder until the real one is built. */
export function neutralCavity(): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(new Uint8Array([0, 128]), 1, 1, 1);
  t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

/**
 * Fields are built per model (shared by every car of it) for hero cars only, a few ms at a time
 * so a burst of requests doesn't hitch a frame. At most MAX_MODELS are kept (~2–5 MB each); the
 * least recently requested is dropped and its cars fall back to no cavity until they ask again.
 */
type Cb = (f: CavityField | null) => void;
const MAX_MODELS = 6;
const CACHE = new Map<object, { f: CavityField | null; subs: Set<Cb> }>();
const WAIT = new Map<object, { geos: () => (THREE.BufferGeometry | null | undefined)[]; subs: Set<Cb> }>();
let pumping = false;
let cur: { key: object; it: Generator<void, CavityField | null>; subs: Set<Cb> } | null = null;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function store(key: object, f: CavityField | null, subs: Set<Cb>) {
  CACHE.set(key, { f, subs });
  while (CACHE.size > MAX_MODELS) {
    const [k, e] = CACHE.entries().next().value!;
    CACHE.delete(k);
    for (const cb of e.subs) cb(null);
    e.f?.tex.dispose();
  }
  for (const cb of subs) cb(f);
}
function pump() {
  const t0 = now();
  while (now() - t0 < 4) {
    // a bake nobody waits for any more (its cars despawned or left the hero ring) is abandoned: its grids go
    if (cur && !cur.subs.size) { cur.it.return(null); cur = null; }
    if (!cur) {
      const next = WAIT.entries().next();
      if (next.done) { pumping = false; return; }
      const [key, job] = next.value;
      WAIT.delete(key);
      if (!job.subs.size) continue;
      cur = { key, it: cavitySteps(job.geos()), subs: job.subs };
    }
    let r: IteratorResult<void, CavityField | null>;
    try { r = cur.it.next(); } catch { r = { done: true, value: null }; }
    if (r.done) { const c = cur; cur = null; store(c.key, r.value, c.subs); } // the generator (and its grids) is dropped here
  }
  setTimeout(pump, 0);
}
/** Ask for a model's field; `cb` gets it (or null when dropped). Returns an unsubscribe. */
export function requestCavity(key: object, geos: () => (THREE.BufferGeometry | null | undefined)[], cb: Cb): () => void {
  const hit = CACHE.get(key);
  if (hit) { CACHE.delete(key); CACHE.set(key, hit); hit.subs.add(cb); cb(hit.f); return () => hit.subs.delete(cb); }
  let subs: Set<Cb>;
  if (cur?.key === key) subs = cur.subs;
  else { const j = WAIT.get(key); if (j) subs = j.subs; else { subs = new Set(); WAIT.set(key, { geos, subs }); } }
  subs.add(cb);
  if (!pumping) { pumping = true; setTimeout(pump, 0); }
  return () => { subs.delete(cb); const e = CACHE.get(key); e?.subs.delete(cb); };
}
