import * as THREE from 'three/webgpu';
import { SLOTS } from './builder';

/**
 * Cavity field: how much of the car sits just in front of each point of its surface, for grime
 * packed into recesses (cowl under the windscreen, grille slots, lamp bezels, bumper-to-body
 * joins, the deck-to-backlight valley, drip rails, moulding steps) and a soft occlusion there.
 *
 * The LOD0 surfaces (body, hood, doors, deck lid, bumpers: all in body space) are voxelized at
 * ~3 cm and box-blurred (radius ~6 cm). The paint samples the field `offset` metres out along its
 * normal, so the box sees only what is in front of the panel: nothing for an open panel, a lot
 * in a recess, and never the structure behind it (trunk floor, door cards, inner skins). Stored
 * as plane-equivalents / 2 in an R8 3D texture (a whole wall in front reads ~0.5).
 * Cabin slots (seats, interior, wood) are left out.
 */
export interface CavityField { tex: THREE.Data3DTexture; min: THREE.Vector3; size: THREE.Vector3; offset: number }

const SKIP = new Set(['interior', 'seat', 'wood'].map((s) => SLOTS.indexOf(s as (typeof SLOTS)[number])));

export function buildCavityField(geos: (THREE.BufferGeometry | null | undefined)[], opts: { blur?: number; maxCells?: number } = {}): CavityField | null {
  const it = cavitySteps(geos, opts);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

/** The same build as a generator: yields every few thousand triangles / blur lines (time slicing). */
export function* cavitySteps(geos: (THREE.BufferGeometry | null | undefined)[], opts: { blur?: number; maxCells?: number } = {}): Generator<void, CavityField | null> {
  const list = geos.filter((g): g is THREE.BufferGeometry => !!g && !!g.index);
  if (!list.length) return null;
  const bb = new THREE.Box3();
  for (const g of list) { g.computeBoundingBox(); bb.union(g.boundingBox!); }
  const pad = 2 * (opts.blur ?? 0.06) + 0.06;
  bb.expandByScalar(pad);
  const size = bb.getSize(new THREE.Vector3());
  const cell = Math.max(0.03, Math.max(size.x, size.y, size.z) / (opts.maxCells ?? 200));
  const nx = Math.ceil(size.x / cell), ny = Math.ceil(size.y / cell), nz = Math.ceil(size.z / cell);
  const occ = new Float32Array(nx * ny * nz);
  const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const mark = (px: number, py: number, pz: number) => {
    const ix = Math.floor((px - bb.min.x) / cell), iy = Math.floor((py - bb.min.y) / cell), iz = Math.floor((pz - bb.min.z) / cell);
    if (ix >= 0 && iy >= 0 && iz >= 0 && ix < nx && iy < ny && iz < nz) occ[at(ix, iy, iz)] = 1;
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const g of list) {
    const pos = g.getAttribute('position'), idx = g.index!;
    const groups = g.groups.length ? g.groups : [{ start: 0, count: idx.count, materialIndex: 0 }];
    for (const grp of groups) {
      if (SKIP.has(grp.materialIndex ?? 0)) continue;
      for (let k = grp.start; k < grp.start + grp.count; k += 3) {
        a.fromBufferAttribute(pos, idx.getX(k)); b.fromBufferAttribute(pos, idx.getX(k + 1)); c.fromBufferAttribute(pos, idx.getX(k + 2));
        const e = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
        const n = Math.max(1, Math.ceil(e / (cell * 0.5)));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const u = i / n, v = j / n, w = 1 - u - v;
          mark(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v);
        }
        if ((k & 4095) === 0) yield;
      }
    }
  }
  // separable box blur (running sums), radius r cells on each axis
  const r = Math.max(1, Math.round((opts.blur ?? 0.06) / cell));
  let src = occ, dst = new Float32Array(occ.length);
  const pass = function* (len: number, stride: number, bases: number[]) {
    for (let li = 0; li < bases.length; li++) {
      const base = bases[li];
      if ((li & 1023) === 1023) yield;
      let sum = 0;
      for (let i = 0; i < Math.min(r, len); i++) sum += src[base + i * stride];
      for (let i = 0; i < len; i++) {
        if (i + r < len) sum += src[base + (i + r) * stride];
        if (i - r - 1 >= 0) sum -= src[base + (i - r - 1) * stride];
        dst[base + i * stride] = sum;
      }
    }
    [src, dst] = [dst, src];
  };
  const bx: number[] = [], by: number[] = [], bz: number[] = [];
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) bx.push(at(0, y, z));
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) by.push(at(x, 0, z));
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) bz.push(at(x, y, 0));
  yield* pass(nx, 1, bx);
  yield* pass(ny, nx, by);
  yield* pass(nz, nx * ny, bz);
  yield;
  const plane = (2 * r + 1) ** 2;
  const data = new Uint8Array(occ.length);
  for (let i = 0; i < occ.length; i++) data[i] = Math.min(255, Math.round((src[i] / plane) * 0.5 * 255));
  const tex = new THREE.Data3DTexture(data, nx, ny, nz);
  tex.format = THREE.RedFormat; tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping;
  tex.unpackAlignment = 1; tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return { tex, min: bb.min.clone(), size, offset: (r + 1.6) * cell };
}

/** A neutral 1-cell field (flat panel everywhere): the placeholder until the real one is built. */
export function neutralCavity(): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(new Uint8Array([0]), 1, 1, 1);
  t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

/**
 * Fields are built once per model (shared by every car of it), one per macrotask so a burst of
 * spawns doesn't hitch a frame; `ready` fires as soon as the model's field exists.
 */
const CACHE = new WeakMap<object, CavityField | null>();
const WAIT = new Map<object, { geos: () => (THREE.BufferGeometry | null | undefined)[]; cbs: ((f: CavityField | null) => void)[] }>();
let pumping = false;
let cur: { key: object; it: Generator<void, CavityField | null>; cbs: ((f: CavityField | null) => void)[] } | null = null;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function pump() {
  const t0 = now();
  while (now() - t0 < 4) {
    if (!cur) {
      const next = WAIT.entries().next();
      if (next.done) { pumping = false; return; }
      const [key, job] = next.value;
      WAIT.delete(key);
      cur = { key, it: cavitySteps(job.geos()), cbs: job.cbs };
    }
    let r: IteratorResult<void, CavityField | null>;
    try { r = cur.it.next(); } catch { r = { done: true, value: null }; }
    if (r.done) {
      CACHE.set(cur.key, r.value);
      for (const cb of cur.cbs) cb(r.value);
      cur = null;
    }
  }
  setTimeout(pump, 0);
}
export function requestCavity(key: object, geos: () => (THREE.BufferGeometry | null | undefined)[], ready: (f: CavityField | null) => void) {
  if (CACHE.has(key)) { ready(CACHE.get(key)!); return; }
  if (cur?.key === key) { cur.cbs.push(ready); return; }
  const j = WAIT.get(key);
  if (j) j.cbs.push(ready); else WAIT.set(key, { geos, cbs: [ready] });
  if (!pumping) { pumping = true; setTimeout(pump, 0); }
}
