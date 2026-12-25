/// <reference lib="webworker" />
/**
 * Exteriors hero-block hook, the build side (a worker: the Flatiron's LOD0 is ~163k triangles of pure-data kit work).
 * Builds a hero group (exteriors' HERO_GROUPS: e.g. the Flatiron tower + its 1905 penthouse) at the tier's LOD with
 * interiors' sliceBays (door leaves, clear glass where a unit sits behind) and merges the parts per material; or the
 * slice's road dressing. Arrays come back transferred; the main thread makes meshes and materials (ExteriorHeroes).
 */
import { buildHeroBuilding, type BayEntry } from './exteriors/facade';
import { HERO_BUILDINGS, HERO_GROUPS } from './exteriors/buildings';
import { buildFar } from './exteriors/far';
import { buildRoadDressing, type Street } from './exteriors/road';
import type { Arrays, MatKey } from './exteriors/kit';
import { sliceBays } from '../interiors/slice';
import { loadTerrain, heightAt } from '../shared/terrain';
import { heroBaseY } from './heroBase';

export type HeroJob =
  | { kind: 'hero'; id: string; lod: 0 | 1 | 2; terrainUrl: string; seed: number; /** only a landmark's version for any distance, or its floodlit layer (BuildingSpec.distant, flood) */ part?: 'distant' | 'flood'; /** Ultra's close-up build of a hero already standing at LOD1 */ detail?: boolean; /** also build the LOD2 drawn past ExteriorHeroes' FAR_ON */ far?: boolean; /** and the few quads drawn past MILE_ON (exteriors far.ts) */ mile?: boolean; /** and the light shadow casters */ cast?: boolean }
  | { kind: 'road'; lod: 0 | 1 | 2; terrainUrl: string; streetsUrl: string; bbox: [number, number, number, number] };
/** a caster: positions only. stand = the closed shell, always; iron = simplified fire escapes and the awnings, for houses farther off (not past CAST_FINE); near = window reliefs, the real ironwork and the awnings */
export interface CastArrays { position: Float32Array; index: Uint32Array; /** six numbers a part: index start, index count, x0, x1, z0, z1 */ parts?: Float32Array }
export interface HeroCast { stand?: CastArrays; iron?: CastArrays; near?: CastArrays }
export type HeroResult =
  | { ok: true; kind: 'hero' | 'road'; id: string; detail?: boolean; part?: 'distant' | 'flood'; arrays: Partial<Record<MatKey, Arrays>>; far?: Partial<Record<MatKey, Arrays>>; mile?: Partial<Record<MatKey, Arrays>>; cast?: HeroCast; stats: { tris: number; ms: number; oy?: number } }
  | { ok: false; kind: 'hero' | 'road'; id: string; detail?: boolean; part?: 'distant' | 'flood'; error: string };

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
    let arrays: Partial<Record<MatKey, Arrays>>, far: Partial<Record<MatKey, Arrays>> | undefined, mile: Partial<Record<MatKey, Arrays>> | undefined, cast: HeroCast | undefined, oy: number | undefined;
    if (job.kind === 'hero') {
      const ids = HERO_GROUPS[job.id] ?? [job.id];
      oy = heroBaseY(HERO_BUILDINGS[ids[0]]); // a group shares one base (the penthouse sits on the tower's roof via spec.base)
      const build = (lod: 0 | 1 | 2, cast = false) => ids.map((pid) => buildHeroBuilding(HERO_BUILDINGS[pid], HERO_BUILDINGS[pid].base ? oy! : heroBaseY(HERO_BUILDINGS[pid]), { // (houses in a row stand on their own ground)
        night: true, seed: job.seed, lod, clearGlass: true, part: job.part, shadowProxy: cast, relief: cast,
        bays: (f: number) => { try { return (sliceBays(pid, f) as BayEntry[] | undefined) ?? null; } catch { return null; } },
      }).kit.finish());
      const parts = build(job.lod, !!job.cast);
      if (job.cast) { // three light casters in place of every wall (exteriors facade.ts): a part that has no stand-in casts from its very-far walls
        const pos = (l: (Arrays | undefined)[][]): CastArrays | undefined => { // one list a house
          const q = l.flat().filter((a): a is Arrays => !!a?.index.length); if (!q.length) return undefined;
          const p = new Float32Array(q.reduce((n, a) => n + a.position.length, 0)), x = new Uint32Array(q.reduce((n, a) => n + a.index.length, 0)), runs: number[] = []; let v = 0, k = 0;
          for (const house of l) {
            const k0 = k; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
            for (const a of house) if (a?.index.length) { p.set(a.position, v * 3); for (const t of a.index) x[k++] = t + v; v += a.position.length / 3; for (let i = 0; i < a.position.length; i += 3) { x0 = Math.min(x0, a.position[i]); x1 = Math.max(x1, a.position[i]); z0 = Math.min(z0, a.position[i + 2]); z1 = Math.max(z1, a.position[i + 2]); } }
            if (k > k0) runs.push(k0, k - k0, x0, x1, z0, z1);
          }
          return { position: p, index: x, parts: new Float32Array(runs) };
        };
        const stand = parts.map((p, i) => { const s = HERO_BUILDINGS[ids[i]]; return s.lot ? Object.entries(p).filter(([k]) => /brick|stone|plaster|paint|shopfront/.test(k)).map(([, a]) => a) : [p.shadow ?? buildFar(s, s.base ? oy! : heroBaseY(s)).farwall]; });
        cast = { stand: pos(stand), iron: pos(parts.map((p) => [p.shadowiron, p.awning])), near: pos(parts.map((p) => [p.relief, p.iron, p.awning])) }; // (an awning shades its own shopfront: it goes with the ironwork, not with the walls that cast from any distance)
        for (const p of parts) { delete p.shadow; delete p.shadowiron; delete p.relief; }
      }
      arrays = merge(parts); if (job.far) far = merge(build(2));
      if (job.mile) { mile = merge(ids.map((pid) => buildFar(HERO_BUILDINGS[pid], HERO_BUILDINGS[pid].base ? oy! : heroBaseY(HERO_BUILDINGS[pid])))); if (!Object.keys(mile).length) mile = undefined; }
    } else {
      const streets = (await (await fetch(job.streetsUrl)).json()) as Street[];
      arrays = buildRoadDressing(streets, heightAt, job.bbox).finish();
      if (job.lod === 2) delete arrays.roadgrime; // exteriors: gutters skipped at Low
    }
    let tris = 0; const bufs: ArrayBuffer[] = [];
    for (const a of Object.values(arrays) as Arrays[]) tris += a.index.length / 3;
    for (const a of [...Object.values(arrays), ...Object.values(far ?? {}), ...Object.values(mile ?? {})] as Arrays[]) { bufs.push(a.position.buffer as ArrayBuffer, a.normal.buffer as ArrayBuffer, a.uv.buffer as ArrayBuffer, a.color.buffer as ArrayBuffer, a.index.buffer as ArrayBuffer); }
    for (const c of Object.values(cast ?? {}) as (CastArrays | undefined)[]) if (c) bufs.push(c.position.buffer as ArrayBuffer, c.index.buffer as ArrayBuffer);
    const msg: HeroResult = { ok: true, kind: job.kind, id, part: job.kind === 'hero' ? job.part : undefined, detail: job.kind === 'hero' && job.detail, arrays, far, mile, cast, stats: { tris, ms: Math.round(performance.now() - t0), oy } };
    (self as unknown as Worker).postMessage(msg, bufs);
  } catch (e) {
    (self as unknown as Worker).postMessage({ ok: false, kind: job.kind, id, detail: job.kind === 'hero' && job.detail, part: job.kind === 'hero' ? job.part : undefined, error: String(e) } satisfies HeroResult);
  }
};
