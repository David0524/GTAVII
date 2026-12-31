import RAPIER from '../shared/rapier';
import { loadReport } from '../engine/debug/LoadReport';
import type * as THREE from 'three/webgpu';
import { GROUPS } from '../shared/physicsGroups';

/**
 * Physics world (Rapier, WASM). Fixed 60 Hz step with an accumulator.
 *
 * City collision = static triangle meshes built from each chunk's LOD0 render geometry (buildings +
 * terrain-following ground with curbs), so collision always matches what is drawn. Colliders only exist
 * for chunks within `radius` of the focus (player); far chunks cost nothing.
 */
export type { RAPIER };

export interface ChunkGeometry { key: string; ox: number; oz: number; parts: THREE.BufferGeometry[] }

/** A trimesh piece, compacted for keeps: welded vertices (world coordinates) and 16-bit indices. */
export interface PhysicsPiece { v: Float32Array; i: Uint16Array }
/** `geo` until the chunk's collision is compacted (then the render arrays are free to go: World.releaseUploaded),
 *  `pieces` after */
type ChunkRec = { geo: ChunkGeometry | null; ox: number; oz: number; pieces: PhysicsPiece[] | null; colliders: RAPIER.Collider[] | null; queued?: boolean };

/**
 * Split a part into trimesh pieces of at most `perTris` triangles, welding vertices that share a position (1 cm grid:
 * the render mesh splits them for normals and uvs, three or four copies per box corner) and dropping triangles the weld
 * collapses. Positions come out in world coordinates (chunk origin added). Memory (perf P0, 2026-12-10): the render
 * geometry's position and index arrays were kept for the chunk's lifetime only for this; the pieces are ~35-45 % of them.
 */
// compactPieces scratch, reused across calls (perf: 111 MB sampled per Low route came from per-vertex Map entries with
// 49-bit double keys, which box, and growable number[]s). Sized for one piece: <= perTris * 3 distinct vertices.
let wKeys = new Float64Array(0), wVals = new Int32Array(0), wStamp = new Uint32Array(0), wGen = 0;
let sV = new Float32Array(0), sI = new Uint16Array(0), sByIdx = new Int32Array(0), sByGen = new Uint32Array(0), sGen = 0;
export function compactPieces(pos: ArrayLike<number>, idx: ArrayLike<number>, ox: number, oz: number, perTris: number): PhysicsPiece[] {
  const out: PhysicsPiece[] = [], per = perTris * 3;
  const maxV = Math.min(per, 65535);
  let cap = 1; while (cap < maxV * 2) cap <<= 1;
  if (wKeys.length < cap) { wKeys = new Float64Array(cap); wVals = new Int32Array(cap); wStamp = new Uint32Array(cap); }
  if (sV.length < maxV * 3) sV = new Float32Array(maxV * 3);
  if (sI.length < per) sI = new Uint16Array(per);
  const nv = Math.floor(pos.length / 3);
  if (sByIdx.length < nv) { sByIdx = new Int32Array(nv); sByGen = new Uint32Array(nv); sGen = 0; }
  const mask = cap - 1;
  for (let s0 = 0; s0 < idx.length; s0 += per) {
    const s1 = Math.min(idx.length, s0 + per);
    // new generation: stale table slots read as empty without clearing
    if (++wGen === 0xffffffff) { wStamp.fill(0); wGen = 1; }
    if (++sGen === 0xffffffff) { sByGen.fill(0); sGen = 1; }
    let n = 0, m = 0;
    const vert = (o: number) => {
      if (sByGen[o] === sGen) return sByIdx[o];
      const x = pos[o * 3], y = pos[o * 3 + 1], z = pos[o * 3 + 2];
      // 1 cm grid: x, z within +-327 m of the chunk origin (16 bits), y -655..655 m (17 bits); 49 bits in all (exact in a double)
      const key = (Math.round(x * 100) + 32768) * 8589934592 + (Math.round(y * 100) + 65536) * 65536 + (Math.round(z * 100) + 32768);
      let h = (Math.imul((key % 4294967296) | 0, 0x9e3779b1) ^ Math.imul((key / 4294967296) | 0, 0x85ebca6b)) & mask, r = -1;
      while (wStamp[h] === wGen) { if (wKeys[h] === key) { r = wVals[h]; break; } h = (h + 1) & mask; }
      if (r < 0) { r = n++; wStamp[h] = wGen; wKeys[h] = key; wVals[h] = r; sV[r * 3] = x + ox; sV[r * 3 + 1] = y; sV[r * 3 + 2] = z + oz; }
      sByGen[o] = sGen; sByIdx[o] = r; return r;
    };
    for (let k = s0; k + 2 < s1; k += 3) {
      const a = vert(idx[k]), b = vert(idx[k + 1]), c = vert(idx[k + 2]);
      if (a !== b && b !== c && a !== c) { sI[m++] = a; sI[m++] = b; sI[m++] = c; }
    }
    if (m) out.push({ v: sV.slice(0, n * 3), i: sI.slice(0, m) });
  }
  return out;
}

/** a box that never moves: center, half sizes, turn about y, then tilt about its own x (a ramp) */
export interface FixedBox { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch?: number }
const turned = (yaw: number, pitch: number) => { const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2); return { w: cy * cp, x: cy * sp, y: sy * cp, z: -sy * sp }; }; // yaw(about y) * pitch(about x)

export class Physics {
  static async create(): Promise<Physics> { await RAPIER.init(); return new Physics(); }

  readonly world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  readonly step = 1 / 60;
  private acc = 0;
  private chunks = new Map<string, ChunkRec>();
  /** Collider builds waiting for pump(): one entry per chunk, consumed piece by piece (perf baseline #5). */
  private queue: { c: ChunkRec; pieces: (() => RAPIER.Collider)[] | null; done: RAPIER.Collider[] }[] = [];
  /** Triangles per trimesh piece: small enough that one Rapier BVH build stays well under the frame budget. */
  static PIECE_TRIS = 6000;
  /** pump()'s budget while a chunk within sync's nowR still waits for colliders */
  static URGENT_MS = 8;
  private urgent = false;
  /** recent piece build times (ms), for the perf report */
  readonly pieceMs: number[] = [];
  radius = 320;
  stats = { colliders: 0, chunksWithColliders: 0, buildMs: 0, queued: 0, maxPieceMs: 0 };

  private constructor() { this.world.timestep = this.step; }

  // ---- street posts (vehicles request 18): fixed thin cylinders, streamed in 100 m cells with the chunk radius
  private postCells = new Map<string, { posts: { x: number; y: number; z: number; r: number; h: number }[]; boxes: FixedBox[]; colliders: RAPIER.Collider[] | null; cx: number; cz: number }>();
  /** Register solid posts (lamp poles, sign posts): radius r, height h from the base y. Colliders exist near the focus only. */
  addPosts(posts: { x: number; y: number; z: number; r: number; h: number }[]) {
    for (const p of posts) this.cellAt(p.x, p.z).posts.push(p);
  }
  /** Register solid boxes (house stoops). Streamed in the same cells as the posts. */
  addFixedBoxes(boxes: FixedBox[]) { for (const b of boxes) this.cellAt(b.x, b.z).boxes.push(b); }
  private cellAt(x: number, z: number) {
    const cx = Math.floor(x / 100), cz = Math.floor(z / 100), k = `${cx},${cz}`;
    let c = this.postCells.get(k); if (!c) this.postCells.set(k, c = { posts: [], boxes: [], colliders: null, cx: (cx + 0.5) * 100, cz: (cz + 0.5) * 100 });
    return c;
  }
  private syncPosts(x: number, z: number) {
    for (const c of this.postCells.values()) {
      const d = Math.hypot(Math.max(Math.abs(x - c.cx) - 50, 0), Math.max(Math.abs(z - c.cz) - 50, 0));
      if (d <= this.radius && !c.colliders) {
        c.colliders = c.posts.map((p) => this.world.createCollider(RAPIER.ColliderDesc.cylinder(p.h / 2, p.r).setTranslation(p.x, p.y + p.h / 2, p.z).setFriction(0.6).setCollisionGroups(GROUPS.world)));
        for (const b of c.boxes) c.colliders.push(this.world.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation(turned(b.yaw, b.pitch ?? 0)).setFriction(0.8).setCollisionGroups(GROUPS.world)));
      } else if (d > this.radius + 120 && c.colliders) { this.drop(c.colliders); c.colliders = null; }
    }
  }

  /** Permanent fixed boxes (the BMT stair wells: a handful city-wide, so they are not streamed). */
  addStatic(boxes: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch: number }[]) {
    for (const b of boxes) {
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation(turned(b.yaw, b.pitch)).setFriction(0.8).setCollisionGroups(GROUPS.world));
    }
  }

  /** Fixed boxes that come and go (fire escapes near the player): returns what takes them away again. */
  addBoxes(boxes: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; roll?: number }[]): () => void {
    const made = boxes.map((b) => { const cy = Math.cos(b.yaw / 2), sy = Math.sin(b.yaw / 2), cr = Math.cos((b.roll ?? 0) / 2), sr = Math.sin((b.roll ?? 0) / 2); // yaw (about y) * roll (about its own length's horizontal normal)
      return this.world.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation({ w: cy * cr, x: sy * sr, y: sy * cr, z: cy * sr }).setFriction(0.8).setCollisionGroups(GROUPS.world)); });
    return () => this.drop(made);
  }

  /** Advance physics; `fixed` runs once per fixed step (before world.step) for kinematic controllers. */
  update(dt: number, fixed: (h: number) => void) {
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= this.step) { fixed(this.step); this.stepWorld(); this.acc -= this.step; }
  }
  private stepsSinceMap = 0;
  /**
   * world.step() without Rapier's per-step JS map resync (perf, PERF 2026-12-16: 180-240 MB per Low route). World.step
   * runs the pipeline and then mapNewSoftBodies(): forEachRigidBodyHandle / forEachColliderHandle call a JS closure per
   * body and per collider from wasm, and unmapRemoved* build getAll() arrays, every step, for thousands of static
   * colliders. Everything here is created and removed through the JS API, which keeps those maps in sync itself
   * (createCollider/createRigidBody map.set, remove unmaps, body removal unmaps its colliders), so the resync finds
   * nothing. It still runs every 2 s as a safety net. ?rapiermap restores the per-step resync.
   */
  private stepWorld() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = this.world as any;
    if (Physics.fullMap || !w.physicsPipeline || ++this.stepsSinceMap >= 120) { this.stepsSinceMap = 0; this.world.step(); return; }
    w.physicsPipeline.step(w.gravity, w.integrationParameters, w.islands, w.broadPhase, w.narrowPhase, w.bodies, w.colliders, w.softBodies, w.impulseJoints, w.multibodyJoints, w.ccdSolver, undefined, undefined);
  }
  static fullMap = typeof location !== 'undefined' && location.search.includes('rapiermap');
  /** 0..1 interpolation factor between the last two fixed steps (for smooth rendering). */
  get alpha() { return this.acc / this.step; }

  addChunk(g: ChunkGeometry) { const c: ChunkRec = { geo: g, ox: g.ox, oz: g.oz, pieces: null, colliders: null }; this.chunks.set(g.key, c); this.compactQ.push(c); }
  /** chunks whose collision copy is still to be made (pump() works through them inside its budget) */
  private compactQ: ChunkRec[] = [];
  /** Make the chunk's compact collision copy and let go of the render geometry (marked physicsCopied for World). */
  private compact(c: ChunkRec) {
    if (c.pieces || !c.geo) return;
    const pieces: PhysicsPiece[] = [];
    for (const geo of c.geo.parts) {
      const pos = geo.attributes.position.array, idx = geo.index?.array;
      if (idx && idx.length >= 3 && pos.length) pieces.push(...compactPieces(pos, idx, c.ox, c.oz, Physics.PIECE_TRIS));
      geo.userData.physicsCopied = true;
    }
    c.pieces = pieces; c.geo = null;
    const k = this.compactQ.indexOf(c); if (k >= 0) this.compactQ.splice(k, 1);
  }
  removeChunk(key: string) {
    const c = this.chunks.get(key); if (!c) return;
    const k = this.compactQ.indexOf(c); if (k >= 0) this.compactQ.splice(k, 1);
    if (c.colliders) this.drop(c.colliders);
    this.unqueue(c);
    this.chunks.delete(key);
  }
  private unqueue(c: ChunkRec) {
    const i = this.queue.findIndex((j) => j.c === c); if (i < 0) return;
    this.drop(this.queue[i].done); this.queue.splice(i, 1); c.queued = false;
  }

  /** Queue colliders for chunks in range (nearest first) and drop far ones. Call a few times per second; the builds
   *  themselves run in pump(). Chunks within `nowR` of the focus are built at once, whatever the budget, so the
   *  player can never stand on ground whose collider is still queued (nowR 0: nothing at once; the caller's readyAround
   *  gate holds the player instead, as while a spawn waits). */
  sync(x: number, z: number, chunkSize: number, nowR = 40) {
    const list = [...this.chunks.values()].map((c) => {
      const dx = Math.max(Math.abs(x - c.ox) - chunkSize / 2, 0), dz = Math.max(Math.abs(z - c.oz) - chunkSize / 2, 0);
      return { c, d: Math.hypot(dx, dz) };
    }).sort((a, b) => a.d - b.d);
    for (const { c, d } of list) {
      if (d <= this.radius && !c.colliders && !c.queued) { this.queue.push({ c, pieces: null, done: [] }); c.queued = true; }   // compacted and split in finish(), inside the budget
      else if (d > this.radius + 120) { if (c.colliders) { this.drop(c.colliders); c.colliders = null; } if (c.queued) this.unqueue(c); }
    }
    // nearest first
    const dist = new Map(list.map((e) => [e.c, e.d]));
    this.queue.sort((a, b) => (dist.get(a.c) ?? 1e9) - (dist.get(b.c) ?? 1e9));
    // PERF 9.4 gate (car-enter teleport, Low): building every chunk within nowR at once was a 99 ms task. Now only the
    // chunk the focus stands in builds at once (the ground under the player/car); the rest of nowR is urgent: first in
    // the queue (it is sorted nearest first) and pump() spends 8 ms a frame on it instead of the caller's budget
    this.urgent = false;
    if (nowR > 0) for (const j of [...this.queue]) {
      const d = dist.get(j.c) ?? 1e9;
      if (d === 0) this.finish(j, Infinity); else if (d <= nowR) this.urgent = true;
    }
    this.syncPosts(x, z);
    this.count();
  }

  /** Build queued collider pieces until `budgetMs` is spent (at least one piece per call while work remains). */
  pump(budgetMs = 4) {
    const t0 = performance.now();
    if (this.urgent) budgetMs = Math.max(budgetMs, Physics.URGENT_MS);
    // compact one waiting chunk per call (a few ms on a full chunk) when no collider build is waiting
    if (!this.queue.length && this.compactQ.length) { this.compact(this.compactQ[0]); return; }
    if (!this.queue.length) return;
    while (this.queue.length && performance.now() - t0 < budgetMs) this.finish(this.queue[0], budgetMs - (performance.now() - t0));
    const ms = performance.now() - t0; this.stats.buildMs = ms; loadReport.colliders(ms);
    this.count();
  }
  /** Work through one queued chunk for up to `ms`; installs its colliders when the last piece is built. */
  private finish(j: { c: ChunkRec; pieces: (() => RAPIER.Collider)[] | null; done: RAPIER.Collider[] }, ms: number) {
    const t0 = performance.now();
    if (!j.pieces) { this.compact(j.c); j.pieces = this.pieces(j.c); if (performance.now() - t0 >= ms && j.pieces.length) return; }
    do { const f = j.pieces!.shift(); if (f) { const p0 = performance.now(); j.done.push(f()); const pm = performance.now() - p0; this.stats.maxPieceMs = Math.max(this.stats.maxPieceMs, pm); this.pieceMs.push(pm); if (this.pieceMs.length > 400) this.pieceMs.shift(); } } while (j.pieces!.length && performance.now() - t0 < ms);
    if (j.pieces!.length) return;
    j.c.colliders = j.done; j.c.queued = false;
    const i = this.queue.indexOf(j); if (i >= 0) this.queue.splice(i, 1);
  }
  private count() {
    let n = 0, k = 0; for (const c of this.chunks.values()) if (c.colliders) { n += c.colliders.length; k++; }
    for (const c of this.postCells.values()) if (c.colliders) n += c.colliders.length;
    this.stats.colliders = n; this.stats.chunksWithColliders = k; this.stats.queued = this.queue.length;
  }

  private expected: readonly { i: number; j: number; key: string }[] = [];
  /** every chunk the map has, loaded or not (the world's manifest) */
  expect(chunks: readonly { i: number; j: number; key: string }[]) { this.expected = chunks; }
  /** True when every chunk within `r` of (x,z) has colliders (e.g. before dropping the player in). */
  readyAround(x: number, z: number, chunkSize: number, r = 60) {
    // a chunk the map has and that is still on its way is not ready either. Only the loaded ones were asked: put down in a street nobody had been
    // near (a change of lead, a loaded save), the player was let go over nothing, fell a metre and stood in the pavement for good
    for (const { i, j, key } of this.expected) if (!this.chunks.has(key) && Math.hypot(Math.max(Math.abs(x - (i + 0.5) * chunkSize) - chunkSize / 2, 0), Math.max(Math.abs(z - (j + 0.5) * chunkSize) - chunkSize / 2, 0)) <= r) return false;
    for (const c of this.chunks.values()) {
      const dx = Math.max(Math.abs(x - c.ox) - chunkSize / 2, 0), dz = Math.max(Math.abs(z - c.oz) - chunkSize / 2, 0);
      if (Math.hypot(dx, dz) <= r && !c.colliders) return false;
    }
    return true;
  }

  /** A chunk's collision as deferred trimesh builds, one per compact piece (at most PIECE_TRIS triangles each). The
   *  collider's cached JS shape (it holds the input arrays) is cleared: Rapier rebuilds it from WASM if anyone asks. */
  private pieces(c: ChunkRec): (() => RAPIER.Collider)[] {
    return (c.pieces ?? []).map((p) => () => {
      const col = this.world.createCollider(RAPIER.ColliderDesc.trimesh(p.v, Uint32Array.from(p.i)).setFriction(0.8).setCollisionGroups(GROUPS.world));
      (col as unknown as { _shape: unknown })._shape = null;
      return col;
    });
  }
  private drop(cs: RAPIER.Collider[]) { for (const c of cs) this.world.removeCollider(c, false); }

  private rayObj = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  /** Ray cast against the static city; returns distance or null. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, exclude?: RAPIER.Collider): number | null {
    const r = this.rayObj; r.origin.x = ox; r.origin.y = oy; r.origin.z = oz; r.dir.x = dx; r.dir.y = dy; r.dir.z = dz;   // reused (per-frame rays: perf P0 churn)
    const hit = this.world.castRay(r, max, true, undefined, undefined, exclude);
    return hit ? hit.timeOfImpact : null;
  }
  /** Straight-down ray: distance and the surface normal's y (1 on flat ground), or null. */
  rayDownNormal(ox: number, oy: number, oz: number, max: number, exclude?: RAPIER.Collider): { d: number; ny: number } | null {
    const r = this.rayObj; r.origin.x = ox; r.origin.y = oy; r.origin.z = oz; r.dir.x = 0; r.dir.y = -1; r.dir.z = 0;
    const hit = this.world.castRayAndGetNormal(r, max, true, undefined, undefined, exclude);
    return hit ? { d: hit.timeOfImpact, ny: hit.normal.y } : null;
  }
}
