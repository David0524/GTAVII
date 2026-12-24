/**
 * three throws a finished shader graph away with its last user, and builds it again (20-60 ms on the main thread, the same
 * text letter for letter) when the next one comes: people and cars near the player come and go all the time, and 186 of 200
 * builds in two minutes of play were such repeats (9.4.2, High at 14:00). Here the last `max` unused ones stay in three's own cache.
 * `?keepshaders=0` turns it off.
 */
import type * as THREE from 'three/webgpu';

interface State { usedTimes: number }
interface Nodes { nodeBuilderCache: Map<unknown, State>; get(o: object): { nodeBuilderState?: State }; delete(o: object): unknown; getForRenderCacheKey(o: object): unknown }

export interface KeptShaders { /** unused graphs held now */ readonly size: number; /** graphs that were used again instead of built */ reused: number; clear(): void }

export function keepShaders(renderer: THREE.WebGPURenderer, max = 96): KeptShaders {
  const n = (renderer as unknown as { _nodes?: Nodes })._nodes, idle = new Map<unknown, State>();
  const api = { get size() { return idle.size; }, reused: 0, clear: () => trim(0) };
  const trim = (to: number) => {
    for (const [key, s] of idle) {
      const used = s.usedTimes > 0;
      if (!used && idle.size <= to) break; // (the oldest first)
      idle.delete(key);
      if (used) api.reused++; else if (n!.nodeBuilderCache.get(key) === s) n!.nodeBuilderCache.delete(key);
    }
  };
  if (!n?.nodeBuilderCache || max <= 0) return api;
  const del = n.delete;
  n.delete = function (o) {
    const ro = o as { isRenderObject?: boolean };
    if (!ro.isRenderObject) return del.call(n, o);
    const s = n.get(o).nodeBuilderState, key = n.getForRenderCacheKey(o), cached = !!s && n.nodeBuilderCache.get(key) === s;
    const out = del.call(n, o);
    if (cached && s.usedTimes === 0) {
      if (idle.delete(key)) api.reused++; // it was taken up again since it was put aside
      idle.set(key, s); n.nodeBuilderCache.set(key, s); trim(max);
    }
    return out;
  };
  return api;
}
