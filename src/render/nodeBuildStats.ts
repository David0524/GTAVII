import type * as THREE from 'three/webgpu';

/**
 * A meter for three's node builds (TSL graph -> shader source), which run on the main thread the first time a render
 * object with a new graph is drawn (oversight 2026-12-17: ~21 s of getNodeBuilderState on the New Game route on
 * SwiftShader). Counts cache misses of NodeManager.getForRender and their time, per material name (top list).
 * Read from __T74.nodeBuilds: { builds, ms, top() }.
 */
export interface NodeBuildStats { builds: number; ms: number; dupBuilds: number; dupMs: number; dupWhy: Map<string, number>; maxMs: number; byMaterial: Map<string, { n: number; ms: number }>; top(n?: number): [string, number, number][] }

export function installNodeBuildStats(renderer: THREE.WebGPURenderer): NodeBuildStats {
  const stats: NodeBuildStats = {
    builds: 0, ms: 0, maxMs: 0, byMaterial: new Map(), dupBuilds: 0, dupMs: 0, dupWhy: new Map(),
    top: (n = 20) => [...stats.byMaterial].sort((a, b) => b[1].ms - a[1].ms).slice(0, n).map(([k, v]) => [k, v.n, Math.round(v.ms)]),
  };
  const nodes = (renderer as unknown as { _nodes?: { getForRender(ro: unknown, y?: unknown): unknown; nodeBuilderCache: Map<unknown, unknown> } })._nodes;
  if (!nodes || typeof nodes.getForRender !== 'function') return stats;
  const firstByCode = new Map<string, Record<string, unknown>>();
  const orig = nodes.getForRender;
  nodes.getForRender = function (ro: unknown, y?: unknown) {
    const before = this.nodeBuilderCache.size, t0 = performance.now();
    const r = orig.call(this, ro, y);
    if (this.nodeBuilderCache.size !== before && y == null) {
      const ms = performance.now() - t0, m = (ro as { material?: { name?: string; type?: string } }).material;
      const shadow = (ro as { context?: { isShadow?: boolean }; material?: { isShadowPassMaterial?: boolean } }).material?.isShadowPassMaterial;
      const k = `${shadow ? '[shadow] ' : ''}${m?.name || m?.type || '?'}`;
      // a build whose shader source an earlier build already produced: the builder cache key split on something the
      // code does not depend on. Record which render-object facts differ from that first build
      const st = r as { vertexShader?: string; fragmentShader?: string; computeShader?: string };
      const code = (st.vertexShader ?? '') + '\u0000' + (st.fragmentShader ?? '');
      const o = (ro as { object?: { uuid?: string; count?: number; isInstancedMesh?: boolean; receiveShadow?: boolean; type?: string }; geometry?: { attributes?: Record<string, unknown> } }).object;
      const facts = { mat: k, obj: o?.type, inst: !!o?.isInstancedMesh, count: o?.count ?? 1, rs: !!o?.receiveShadow, attrs: Object.keys((ro as { geometry?: { attributes?: object } }).geometry?.attributes ?? {}).sort().join('+') };
      const prev = firstByCode.get(code);
      if (prev) {
        stats.dupBuilds++; stats.dupMs += ms;
        const why = (Object.keys(facts) as (keyof typeof facts)[]).filter((f) => prev[f] !== facts[f]).join(',') || 'same facts (material uniforms/graph ids)';
        const w = `${k} :: ${why}`; stats.dupWhy.set(w, (stats.dupWhy.get(w) ?? 0) + 1);
      } else firstByCode.set(code, facts);
      stats.builds++; stats.ms += ms; stats.maxMs = Math.max(stats.maxMs, ms);
      const e = stats.byMaterial.get(k) ?? { n: 0, ms: 0 }; e.n++; e.ms += ms; stats.byMaterial.set(k, e);
    }
    return r;
  };
  return stats;
}
