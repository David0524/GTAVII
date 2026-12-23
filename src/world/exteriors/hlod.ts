/**
 * Hero HLOD (PERF 15× plan, lever 1; post-9.4): past ~150 m the hero buildings are drawn as ONE merged chunk per material
 * across every far hero (about 6–10 draws for the lot, against ~20–30 material groups per hero), built from LOD2
 * (flat glass with the lit flag, no reveals, no sashes). Tiny detail that is sub-pixel at that range is dropped (soot
 * decals, glass lettering, neon, spikes, window AC, awnings, blades, posters); the chunk casts no shadow.
 *
 * Pure: no three, no DOM. Engine swaps it in by distance (ExteriorHeroes; kill switch ?herohlod=0) and passes the base
 * height per hero group that its streamed-shell collapse found (inject.ts / ExteriorHeroes: `oy` per group).
 */
import { buildHeroBuilding, type BayEntry } from './facade';
import { HERO_BUILDINGS, HERO_GROUPS } from './buildings';
import type { Arrays, MatKey } from './kit';

/** materials not drawn in the far chunk: sub-pixel past 150 m, or overlays whose loss is below ΔE00 1 at that range */
export const HLOD_DROP: ReadonlySet<MatKey> = new Set<MatKey>(['streak', 'lettering', 'neon', 'spikes', 'acunit', 'awning', 'gate', 'signs', 'ghostad', 'upperletters', 'winsigns', 'propsigns', 'papers', 'halo', 'spill', 'pavespill', 'shadow', 'wire', 'globe']);

export interface HLODResult { arrays: Partial<Record<MatKey, Arrays>>; tris: number; draws: number; heroes: string[] }

function cat(x: Float32Array, y: Float32Array) { const o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return o; }
function append(into: Partial<Record<MatKey, Arrays>>, key: MatKey, a: Arrays) {
  const b = into[key]; if (!b) { into[key] = a; return; }
  const vc = b.position.length / 3, idx = new Uint32Array(b.index.length + a.index.length);
  idx.set(b.index); for (let i = 0; i < a.index.length; i++) idx[b.index.length + i] = a.index[i] + vc;
  into[key] = { position: cat(b.position, a.position), normal: cat(b.normal, a.normal), uv: cat(b.uv, a.uv), color: cat(b.color, a.color), index: idx };
}

/**
 * Build the far chunk for the given hero groups (HERO_GROUPS ids, e.g. ['flatiron', 'f200']). `oy[id]` is the group's
 * sidewalk height as engine's collapse found it (the same value the near build uses), `bays` interiors' sliceBays.
 */
export function buildHeroHLOD(ids: string[], oy: Record<string, number>, opts: { seed?: number; bays?: (part: string, face: number) => BayEntry[] | null } = {}): HLODResult {
  const arrays: Partial<Record<MatKey, Arrays>> = {}; const heroes: string[] = [];
  for (const id of ids) {
    if (!(id in oy)) continue;
    heroes.push(id);
    for (const pid of HERO_GROUPS[id] ?? [id]) {
      const spec = HERO_BUILDINGS[pid]; if (!spec) continue;
      const r = buildHeroBuilding(spec, oy[id], { night: true, seed: opts.seed ?? 7, lod: 2, bays: opts.bays ? (f) => opts.bays!(pid, f) : undefined, clearGlass: false });
      for (const [key, a] of Object.entries(r.kit.finish()) as [MatKey, Arrays][]) if (!HLOD_DROP.has(key)) append(arrays, key, a);
    }
  }
  const tris = Object.values(arrays).reduce((n, a) => n + (a ? a.index.length / 3 : 0), 0);
  return { arrays, tris, draws: Object.keys(arrays).length, heroes };
}
