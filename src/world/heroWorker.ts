/// <reference lib="webworker" />
/**
 * Exteriors hero-block hook, the build side (a worker: the Flatiron's LOD0 is ~163k triangles of pure-data kit work).
 * Builds a hero group (exteriors' HERO_GROUPS: e.g. the Flatiron tower + its 1905 penthouse) at the tier's LOD with
 * interiors' sliceBays (door leaves, clear glass where a unit sits behind) and merges the parts per material; or the
 * slice's road dressing. Arrays come back transferred; the main thread makes meshes and materials (ExteriorHeroes).
 */
import { buildHeroBuilding, type BayEntry } from './exteriors/facade';
import { HERO_BUILDINGS, HERO_GROUPS } from './exteriors/buildings';
import { buildRoadDressing, type Street } from './exteriors/road';
import type { Arrays, MatKey } from './exteriors/kit';
import { sliceBays } from '../interiors/slice';
import { loadTerrain, heightAt } from '../shared/terrain';
import { heroBaseY } from './heroBase';

export type HeroJob =
  | { kind: 'hero'; id: string; lod: 0 | 1 | 2; terrainUrl: string; seed: number; /** Ultra's close-up build of a hero already standing at LOD1 */ detail?: boolean; /** also build the LOD2 drawn past ExteriorHeroes' FAR_ON */ far?: boolean }
  | { kind: 'road'; lod: 0 | 1 | 2; terrainUrl: string; streetsUrl: string; bbox: [number, number, number, number] };
export type HeroResult =
  | { ok: true; kind: 'hero' | 'road'; id: string; detail?: boolean; arrays: Partial<Record<MatKey, Arrays>>; far?: Partial<Record<MatKey, Arrays>>; stats: { tris: number; ms: number; oy?: number } }
  | { ok: false; kind: 'hero' | 'road'; id: string; detail?: boolean; error: string };

function merge(parts: Partial<Record<MatKey, Arrays>>[]): Partial<Record<MatKey, Arrays>> {
  const out: Partial<Record<MatKey, Arrays>> = {};
  const cat = (x: Float32Array, y: Float32Array) => { const o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return o; };
  for (const p of parts) for (const [key, a] of Object.entries(p) as [MatKey, Arrays][]) {
    const b = out[key]; if (!b) { out[key] = a; continue; }
    const vc = b.position.length / 3, idx = new Uint32Array(b.index.length + a.index.length);
    idx.set(b.index); for (let i = 0; i < a.index.length; i++) idx[b.index.length + i] = a.index[i] + vc;
    out[key] = { position: cat(b.position, a.position), normal: cat(b.normal, a.normal), uv: cat(b.uv, a.uv), color: cat(b.color, a.color), index: idx };
  }
  return out;
}

self.onmessage = async (ev: MessageEvent<HeroJob>) => {
  const job = ev.data, id = job.kind === 'hero' ? job.id : 'road', t0 = performance.now();
  try {
    await loadTerrain(job.terrainUrl);
    let arrays: Partial<Record<MatKey, Arrays>>, far: Partial<Record<MatKey, Arrays>> | undefined, oy: number | undefined;
    if (job.kind === 'hero') {
      const ids = HERO_GROUPS[job.id] ?? [job.id];
      oy = heroBaseY(HERO_BUILDINGS[ids[0]]); // a group shares one base (the penthouse sits on the tower's roof via spec.base)
      const build = (lod: 0 | 1 | 2) => merge(ids.map((pid) => buildHeroBuilding(HERO_BUILDINGS[pid], HERO_BUILDINGS[pid].base ? oy! : heroBaseY(HERO_BUILDINGS[pid]), { // (houses in a row stand on their own ground)
        night: true, seed: job.seed, lod, clearGlass: true,
        bays: (f: number) => { try { return (sliceBays(pid, f) as BayEntry[] | undefined) ?? null; } catch { return null; } },
      }).kit.finish()));
      arrays = build(job.lod); if (job.far) far = build(2);
    } else {
      const streets = (await (await fetch(job.streetsUrl)).json()) as Street[];
      arrays = buildRoadDressing(streets, heightAt, job.bbox).finish();
      if (job.lod === 2) delete arrays.roadgrime; // exteriors: gutters skipped at Low
    }
    let tris = 0; const bufs: ArrayBuffer[] = [];
    for (const a of Object.values(arrays) as Arrays[]) tris += a.index.length / 3;
    for (const a of [...Object.values(arrays), ...Object.values(far ?? {})] as Arrays[]) { bufs.push(a.position.buffer as ArrayBuffer, a.normal.buffer as ArrayBuffer, a.uv.buffer as ArrayBuffer, a.color.buffer as ArrayBuffer, a.index.buffer as ArrayBuffer); }
    const msg: HeroResult = { ok: true, kind: job.kind, id, detail: job.kind === 'hero' && job.detail, arrays, far, stats: { tris, ms: Math.round(performance.now() - t0), oy } };
    (self as unknown as Worker).postMessage(msg, bufs);
  } catch (e) {
    (self as unknown as Worker).postMessage({ ok: false, kind: job.kind, id, detail: job.kind === 'hero' && job.detail, error: String(e) } satisfies HeroResult);
  }
};
