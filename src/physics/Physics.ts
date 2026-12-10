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

type ChunkRec = { geo: ChunkGeometry; colliders: RAPIER.Collider[] | null; queued?: boolean };

export class Physics {
  static async create(): Promise<Physics> { await RAPIER.init(); return new Physics(); }

  readonly world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  readonly step = 1 / 60;
  private acc = 0;
  private chunks = new Map<string, ChunkRec>();
  /** Collider builds waiting for pump(): one entry per chunk, consumed piece by piece (perf baseline #5). */
  private queue: { c: ChunkRec; pieces: (() => RAPIER.Collider)[]; done: RAPIER.Collider[] }[] = [];
  /** Triangles per trimesh piece: small enough that one Rapier BVH build stays well under the frame budget. */
  static PIECE_TRIS = 6000;
  /** recent piece build times (ms), for the perf report */
  readonly pieceMs: number[] = [];
  radius = 320;
  stats = { colliders: 0, chunksWithColliders: 0, buildMs: 0, queued: 0, maxPieceMs: 0 };

  private constructor() { this.world.timestep = this.step; }

  // ---- street posts (vehicles request 18): fixed thin cylinders, streamed in 100 m cells with the chunk radius
  private postCells = new Map<string, { posts: { x: number; y: number; z: number; r: number; h: number }[]; colliders: RAPIER.Collider[] | null; cx: number; cz: number }>();
  /** Register solid posts (lamp poles, sign posts): radius r, height h from the base y. Colliders exist near the focus only. */
  addPosts(posts: { x: number; y: number; z: number; r: number; h: number }[]) {
    for (const p of posts) {
      const cx = Math.floor(p.x / 100), cz = Math.floor(p.z / 100), k = `${cx},${cz}`;
      let c = this.postCells.get(k); if (!c) this.postCells.set(k, c = { posts: [], colliders: null, cx: (cx + 0.5) * 100, cz: (cz + 0.5) * 100 });
      c.posts.push(p);
    }
  }
  private syncPosts(x: number, z: number) {
    for (const c of this.postCells.values()) {
      const d = Math.hypot(Math.max(Math.abs(x - c.cx) - 50, 0), Math.max(Math.abs(z - c.cz) - 50, 0));
      if (d <= this.radius && !c.colliders) {
        c.colliders = c.posts.map((p) => this.world.createCollider(RAPIER.ColliderDesc.cylinder(p.h / 2, p.r).setTranslation(p.x, p.y + p.h / 2, p.z).setFriction(0.6).setCollisionGroups(GROUPS.world)));
      } else if (d > this.radius + 120 && c.colliders) { this.drop(c.colliders); c.colliders = null; }
    }
  }

  /** Advance physics; `fixed` runs once per fixed step (before world.step) for kinematic controllers. */
  update(dt: number, fixed: (h: number) => void) {
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= this.step) { fixed(this.step); this.world.step(); this.acc -= this.step; }
  }
  /** 0..1 interpolation factor between the last two fixed steps (for smooth rendering). */
  get alpha() { return this.acc / this.step; }

  addChunk(g: ChunkGeometry) { this.chunks.set(g.key, { geo: g, colliders: null }); }
  removeChunk(key: string) {
    const c = this.chunks.get(key); if (!c) return;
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
   *  player can never stand on ground whose collider is still queued. */
  sync(x: number, z: number, chunkSize: number, nowR = 40) {
    const list = [...this.chunks.values()].map((c) => {
      const dx = Math.max(Math.abs(x - c.geo.ox) - chunkSize / 2, 0), dz = Math.max(Math.abs(z - c.geo.oz) - chunkSize / 2, 0);
      return { c, d: Math.hypot(dx, dz) };
    }).sort((a, b) => a.d - b.d);
    for (const { c, d } of list) {
      if (d <= this.radius && !c.colliders && !c.queued) { this.queue.push({ c, pieces: this.pieces(c.geo), done: [] }); c.queued = true; }
      else if (d > this.radius + 120) { if (c.colliders) { this.drop(c.colliders); c.colliders = null; } if (c.queued) this.unqueue(c); }
    }
    // nearest first
    const dist = new Map(list.map((e) => [e.c, e.d]));
    this.queue.sort((a, b) => (dist.get(a.c) ?? 1e9) - (dist.get(b.c) ?? 1e9));
    for (const j of [...this.queue]) if ((dist.get(j.c) ?? 1e9) <= nowR) this.finish(j, Infinity);
    this.syncPosts(x, z);
    this.count();
  }

  /** Build queued collider pieces until `budgetMs` is spent (at least one piece per call while work remains). */
  pump(budgetMs = 4) {
    if (!this.queue.length) return;
    const t0 = performance.now();
    while (this.queue.length && performance.now() - t0 < budgetMs) this.finish(this.queue[0], budgetMs - (performance.now() - t0));
    const ms = performance.now() - t0; this.stats.buildMs = ms; loadReport.colliders(ms);
    this.count();
  }
  /** Work through one queued chunk for up to `ms`; installs its colliders when the last piece is built. */
  private finish(j: { c: ChunkRec; pieces: (() => RAPIER.Collider)[]; done: RAPIER.Collider[] }, ms: number) {
    const t0 = performance.now();
    do { const f = j.pieces.shift(); if (f) { const p0 = performance.now(); j.done.push(f()); const pm = performance.now() - p0; this.stats.maxPieceMs = Math.max(this.stats.maxPieceMs, pm); this.pieceMs.push(pm); if (this.pieceMs.length > 400) this.pieceMs.shift(); } } while (j.pieces.length && performance.now() - t0 < ms);
    if (j.pieces.length) return;
    j.c.colliders = j.done; j.c.queued = false;
    const i = this.queue.indexOf(j); if (i >= 0) this.queue.splice(i, 1);
  }
  private count() {
    let n = 0, k = 0; for (const c of this.chunks.values()) if (c.colliders) { n += c.colliders.length; k++; }
    for (const c of this.postCells.values()) if (c.colliders) n += c.colliders.length;
    this.stats.colliders = n; this.stats.chunksWithColliders = k; this.stats.queued = this.queue.length;
  }

  /** True when every chunk within `r` of (x,z) has colliders (e.g. before dropping the player in). */
  readyAround(x: number, z: number, chunkSize: number, r = 60) {
    for (const c of this.chunks.values()) {
      const dx = Math.max(Math.abs(x - c.geo.ox) - chunkSize / 2, 0), dz = Math.max(Math.abs(z - c.geo.oz) - chunkSize / 2, 0);
      if (Math.hypot(dx, dz) <= r && !c.colliders) return false;
    }
    return true;
  }

  /** A chunk's collision as deferred trimesh builds of at most PIECE_TRIS triangles each, with each piece's
   *  vertices compacted (so a split part doesn't copy its whole vertex array into every piece). */
  private pieces(g: ChunkGeometry): (() => RAPIER.Collider)[] {
    const out: (() => RAPIER.Collider)[] = [];
    for (const geo of g.parts) {
      const pos = geo.attributes.position.array as Float32Array;
      const idx = geo.index?.array as Uint32Array | undefined;
      if (!idx || idx.length < 3) continue;
      const per = Physics.PIECE_TRIS * 3;
      for (let s0 = 0; s0 < idx.length; s0 += per) {
        const s1 = Math.min(idx.length, s0 + per);
        out.push(() => {
          const remap = new Map<number, number>(), ix = new Uint32Array(s1 - s0), vs: number[] = [];
          for (let k = s0; k < s1; k++) {
            const o = idx[k]; let n = remap.get(o);
            if (n === undefined) { n = remap.size; remap.set(o, n); vs.push(pos[o * 3] + g.ox, pos[o * 3 + 1], pos[o * 3 + 2] + g.oz); }
            ix[k - s0] = n;
          }
          return this.world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(vs), ix).setFriction(0.8).setCollisionGroups(GROUPS.world));
        });
      }
    }
    return out;
  }
  private drop(cs: RAPIER.Collider[]) { for (const c of cs) this.world.removeCollider(c, false); }

  /** Ray cast against the static city; returns distance or null. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, exclude?: RAPIER.Collider): number | null {
    const hit = this.world.castRay(new RAPIER.Ray({ x: ox, y: oy, z: oz }, { x: dx, y: dy, z: dz }), max, true, undefined, undefined, exclude);
    return hit ? hit.timeOfImpact : null;
  }
}
