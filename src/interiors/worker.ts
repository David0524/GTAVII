/// <reference lib="webworker" />
/**
 * Interiors build worker: generation + baking off the main thread (like the engine's chunk worker).
 * Also caches chunk footprints so generators can fit upper floors to the real building outline.
 */
import { readChunk } from '../shared/chunkFormat';
import { buildInterior, buildInteriorDeferred, transferables, type BuildRequest, type LightmapJob } from './build';
import type { Lightmap } from './bake';
import { LM_RANGE } from './bake';
import { applyRoomLight, hasRoomLight } from './roomLight';
import { toBlocks } from './lightBlocks';

export interface WorkerReq { seq: number; req: Omit<BuildRequest, 'ring'>; chunkUrl: string | null }
export type WorkerRes = { seq: number; ok: true; built: ReturnType<typeof buildInterior>; ms: number } | { seq: number; ok: false; error: string }
  /** the deferred Ultra lightmap of an interior sent earlier (req.deferLightmap): its atlas and each cell's uv2 */
  | { seq: number; ok: true; lightmapFor: string; lightmap: Lightmap; uv2: (Float32Array | null)[]; ms: number };

const chunks = new Map<string, Promise<Map<number, number[]>>>();
function footprints(url: string, i: number, j: number) {
  let p = chunks.get(url);
  if (!p) {
    p = fetch(url).then((r) => r.arrayBuffer()).then((buf) => {
      const c = readChunk(buf); const ox = (i + 0.5) * 200, oz = (j + 0.5) * 200; const m = new Map<number, number[]>();
      for (const b of c.buildings) { const r = b.rings[0], a: number[] = []; for (let k = 0; k < r.length; k += 2) a.push(r[k] + ox, r[k + 1] + oz); m.set(b.id, a); }
      return m;
    });
    chunks.set(url, p);
    if (chunks.size > 24) chunks.delete(chunks.keys().next().value!);
  }
  return p;
}

/** the traced light of a story room (roomLight.ts), next to the chunks; null when it cannot be had */
async function roomLight(chunkUrl: string, id: string): Promise<ArrayBuffer | null> {
  try { const r = await fetch(new URL(`../interiors/light/${id}.bin.gz`, chunkUrl)); if (!r.ok || !r.body) return null; const a = await r.arrayBuffer(), h = new Uint8Array(a, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : a; } catch { return null; }   // (a server may have unpacked it already)
}

self.onmessage = async (ev: MessageEvent<WorkerReq>) => {
  const { seq, req, chunkUrl } = ev.data;
  try {
    const t0 = performance.now();
    let ring: number[] | null = null;
    if (chunkUrl) { const m = /(-?\d+)_(-?\d+)\.bin/.exec(chunkUrl)!; ring = (await footprints(chunkUrl, +m[1], +m[2])).get(req.building.id) ?? null; }
    if (chunkUrl && hasRoomLight(req.unit.id, req.quality)) {
      const file = await roomLight(chunkUrl, req.unit.id), built = file ? buildInterior({ ...req, quality: 'high', ring, noBake: true, charts: true }) : null;   // High's geometry on Ultra too: the file was traced for it, and Ultra's finer rounds and bevels would not fit
      if (built && applyRoomLight(built, file!)) { for (const c of built.cells) delete c.opaque.charts; if (req.lightBlocks) toBlocks(built.lightmap!, LM_RANGE); (self as unknown as Worker).postMessage({ seq, ok: true, built, ms: performance.now() - t0 } satisfies WorkerRes, transferables(built) as Transferable[]); return; }
      console.warn('interior light failed: stale or missing file for', req.unit.id);
    }
    const { built, job } = req.deferLightmap ? buildInteriorDeferred({ ...req, ring }) : { built: buildInterior({ ...req, ring }), job: null };
    if (req.lightBlocks && built.lightmap) toBlocks(built.lightmap, LM_RANGE);
    const msg: WorkerRes = { seq, ok: true, built, ms: performance.now() - t0 };
    (self as unknown as Worker).postMessage(msg, transferables(built) as Transferable[]);
    if (job) runJob(seq, req.unit.id, job, !!req.lightBlocks);
  } catch (e) {
    (self as unknown as Worker).postMessage({ seq, ok: false, error: String((e as Error)?.stack ?? e) } satisfies WorkerRes);
  }
};

/** Bake a deferred lightmap in ~10 ms slices: build requests that arrive meanwhile run between slices (they go first). */
function runJob(seq: number, id: string, job: LightmapJob, blocks: boolean) {
  let work = 0;
  const step = () => {
    const t = performance.now();
    try {
      for (;;) {
        const r = job.next();
        if (r.done) {
          work += performance.now() - t;
          if (r.value) { const v = r.value; if (blocks) toBlocks(v.lightmap, LM_RANGE); (self as unknown as Worker).postMessage({ seq, ok: true, lightmapFor: id, lightmap: v.lightmap, uv2: v.uv2, ms: work } satisfies WorkerRes, [v.lightmap.rgbm.buffer, v.lightmap.win.buffer, ...v.uv2.filter((u): u is Float32Array => !!u).map((u) => u.buffer)] as Transferable[]); }
          return;
        }
        if (performance.now() - t > 10) break;
      }
    } catch (e) { console.warn('interior lightmap failed', id, e); return; }
    work += performance.now() - t; setTimeout(step, 0);
  };
  setTimeout(step, 0);
}
