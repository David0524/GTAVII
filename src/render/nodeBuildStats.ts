import type * as THREE from 'three/webgpu';

/**
 * A meter for three's node builds (TSL graph -> shader source), which run on the main thread the first time a render
 * object with a new graph is drawn (oversight 2026-12-17: ~21 s of getNodeBuilderState on the New Game route on
 * SwiftShader). Counts cache misses of NodeManager.getForRender and their time, per material name (top list).
 * Read from __T74.nodeBuilds: { builds, ms, top() }.
 */
export interface NodeBuildStats { builds: number; ms: number; dupBuilds: number; dupMs: number; dupWhy: Map<string, number>; keySamples: [string, string, string][]; maxMs: number; byMaterial: Map<string, { n: number; ms: number }>; byOwner: Map<string, { n: number; ms: number }>; top(n?: number): [string, number, number][]; topOwners(n?: number): [string, number, number][] }

export function installNodeBuildStats(renderer: THREE.WebGPURenderer): NodeBuildStats {
  const stats: NodeBuildStats = {
    builds: 0, ms: 0, maxMs: 0, byMaterial: new Map(), byOwner: new Map(), dupBuilds: 0, dupMs: 0, dupWhy: new Map(), keySamples: [],
    topOwners: (n = 30) => [...stats.byOwner].sort((a, b) => b[1].ms - a[1].ms).slice(0, n).map(([k, v]) => [k, v.n, Math.round(v.ms)]),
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
      const sm = shadow ? (renderer as unknown as { _currentSourceMaterial?: { name?: string; type?: string; alphaTest?: number; transparent?: boolean } })._currentSourceMaterial : undefined;
      const k = shadow ? `[shadow] ${sm?.name || sm?.type || '?'}${sm && (sm.alphaTest! > 0 || sm.transparent) ? ' (alpha)' : ''}` : `${m?.name || m?.type || '?'}`;
      // a build whose shader source an earlier build already produced: the builder cache key split on something the
      // code does not depend on. Record which render-object facts differ from that first build
      const st = r as { vertexShader?: string; fragmentShader?: string; computeShader?: string };
      const code = (st.vertexShader ?? '') + '\u0000' + (st.fragmentShader ?? '');
      const o = (ro as { object?: { uuid?: string; count?: number; isInstancedMesh?: boolean; receiveShadow?: boolean; type?: string }; geometry?: { attributes?: Record<string, unknown> } }).object;
      const facts = { mat: k, obj: o?.type, inst: !!o?.isInstancedMesh, count: o?.count ?? 1, rs: !!o?.receiveShadow, attrs: Object.keys((ro as { geometry?: { attributes?: object } }).geometry?.attributes ?? {}).sort().join('+') };
      const prev = firstByCode.get(code) as (typeof facts & { key?: string }) | undefined;
      const rx = ro as { getMaterialCacheKey?(): unknown; getDynamicCacheKey?(): unknown; material?: { positionNode?: { id?: number }; depthNode?: { id?: number }; colorNode?: { id?: number }; side?: number; customProgramCacheKey?(): string } };
      const mm = rx.material, src = sm;
      const key = shadow ? `rk=${String((this as unknown as { getForRenderCacheKey(r: unknown): unknown }).getForRenderCacheKey(ro))} os=${!!(ro as { object?: { isMesh?: boolean } }).object} mk=${String(rx.getMaterialCacheKey?.())} dk=${String(rx.getDynamicCacheKey?.())} cp=${mm?.customProgramCacheKey?.()} pos=${mm?.positionNode?.id ?? '-'} dep=${mm?.depthNode?.id ?? '-'} col=${mm?.colorNode?.id ?? '-'} side=${mm?.side} src=${src?.name || src?.type}` : '';
      if (prev) {
        stats.dupBuilds++; stats.dupMs += ms;
        if (stats.keySamples.length < 12 && shadow) stats.keySamples.push([k, String(prev.key), key]);
        const why = (Object.keys(facts) as (keyof typeof facts)[]).filter((f) => prev[f] !== facts[f]).join(',') || 'same facts (material uniforms/graph ids)';
        const w = `${k} :: ${why}`; stats.dupWhy.set(w, (stats.dupWhy.get(w) ?? 0) + 1);
      } else firstByCode.set(code, { ...facts, key });
      stats.builds++; stats.ms += ms; stats.maxMs = Math.max(stats.maxMs, ms);
      const e = stats.byMaterial.get(k) ?? { n: 0, ms: 0 }; e.n++; e.ms += ms; stats.byMaterial.set(k, e);
      // owner: the object's own name or its nearest named ancestor (two levels kept), so unnamed materials can be
      // traced to the module that made them
      const names: string[] = [];
      for (let p = o as { name?: string; parent?: unknown } | undefined; p && names.length < 2; p = p.parent as typeof p) if (p.name) names.push(p.name);
      const ok = `${k} @ ${names.reverse().join('/') || '?'}`;
      const eo = stats.byOwner.get(ok) ?? { n: 0, ms: 0 }; eo.n++; eo.ms += ms; stats.byOwner.set(ok, eo);
    }
    return r;
  };
  return stats;
}
