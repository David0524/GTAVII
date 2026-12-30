/**
 * Two rules for the shaders three builds.
 *
 * 1. Nothing is built only to be thrown away. When a geometry is disposed, three asks each mesh that used it for its
 *    attributes, and a mesh without a shader builds one to answer. The build budget puts builds off, so tiles that left again
 *    had many such meshes. Besides the 20-60 ms each, those builds run outside any render: on Ultra without the pass's second
 *    target (velocity), but kept under the pass's own key. The next house with that material got a shader with one output for
 *    two targets, WebGPU refused the whole pass, and the picture was black (exteriors 7, 25 Dec).
 *    A mesh that never had a shader never uploaded an attribute of its own, so there is nothing to release.
 * 2. Every shader built in play is checked against the pass it is for: as many outputs as targets. This covers every
 *    material of every tier as it comes up; `wrong` names those that fail (also in __T74.shaderOutputs, and in the log).
 */
import type * as THREE from 'three/webgpu';

interface RO { material: { name?: string; type?: string; colorWrite?: boolean }; object?: { name?: string }; context?: { textures?: unknown[] | null; mrt?: unknown }; _nodeBuilderState?: unknown }
interface Internals {
  _nodes?: { get(ro: RO): { nodeBuilderState?: unknown }; getForRender(ro: RO, y?: unknown): unknown };
  _geometries?: { deleteNodeAttributes(ro: RO): void };
  getMRT(): unknown;
}
export interface ShaderOutputs { /** builds saved by rule 1 */ spared: number; checked: number; wrong: { material: string; object: string; outputs: number; targets: number; mrt: 'ok' | 'other' }[] }

/** color outputs of a fragment shader (WGSL or GLSL ES 3) */
export function outputsOf(fragment: string): number {
  // WGSL: the locations in the struct that main returns; the varyings' struct has locations too
  const name = /fn main\s*\([\s\S]*?\)\s*->\s*(\w+)\s*\{/.exec(fragment)?.[1], s = name && new RegExp(`struct ${name}\\s*\\{([^}]*)\\}`).exec(fragment);
  if (name) return s ? (s[1].match(/@location\s*\(/g) ?? []).length : 0;
  return (fragment.match(/layout\s*\(\s*location\s*=\s*\d+\s*\)\s*out\b/g) ?? []).length;
}

export function guardShaderOutputs(renderer: THREE.WebGPURenderer, log: (m: string) => void = (m) => console.error(m)): ShaderOutputs {
  const r = renderer as unknown as Internals, n = r._nodes, g = r._geometries, api: ShaderOutputs = { spared: 0, checked: 0, wrong: [] };
  if (!n) return api;
  if (g) {
    const del = g.deleteNodeAttributes;
    g.deleteNodeAttributes = function (ro) {
      if (!ro._nodeBuilderState && n.get(ro).nodeBuilderState === undefined) { api.spared++; return; }
      del.call(g, ro);
    };
  }
  const seen = new WeakSet<object>(), build = n.getForRender;
  const check = (ro: RO, state: { fragmentShader?: string } | undefined, mrt: unknown) => {
    if (!state || seen.has(state)) return; seen.add(state);
    const targets = ro.context?.textures?.length ?? 0;
    if (!targets || ro.material.colorWrite === false || typeof state.fragmentShader !== 'string') return;
    api.checked++;
    const outputs = outputsOf(state.fragmentShader); if (outputs >= targets) return;
    const w = { material: ro.material.name || ro.material.type || '?', object: ro.object?.name ?? '', outputs, targets, mrt: mrt === (ro.context!.mrt ?? null) ? 'ok' as const : 'other' as const };
    api.wrong.push(w); if (api.wrong.length <= 8) log(`[render] shader of ${w.material} @ ${w.object} writes ${outputs} of ${targets} targets${w.mrt === 'other' ? ' (built outside its pass)' : ''}`);
  };
  n.getForRender = function (ro, y) {
    const mrt = r.getMRT(), out = build.call(n, ro, y) as { then?: (f: (s: object) => object) => unknown };
    if (typeof out?.then === 'function') return out.then((s) => { check(ro, s, mrt); return s; });
    check(ro, out as object, mrt); return out;
  };
  return api;
}
