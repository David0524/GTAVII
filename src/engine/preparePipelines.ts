/**
 * Shaders ahead of need: every pipeline of a recorded list (tools/load/pipelines.ts) is made on the game's own graphics device, with no scene and nothing drawn,
 * and **held**. A device that still has a pipeline gives it out at once when the same is asked for again: 187 in 0.3 s instead of 34 (software, 30 Dec); let
 * go of, they were made anew. What the desktop shell keeps on disk between starts helps besides, here little (37 s, then 32); a real driver may keep more.
 * It works because the words of a shader are the same in every start (310 of 310 texts in two starts).
 */
type Stage = { text: number; entryPoint?: string; [k: string]: unknown };
export interface ListedPipeline { layout: 'auto' | ({ entries: unknown[] } | null)[]; vertex?: Stage; fragment?: Stage; compute?: Stage; [k: string]: unknown }
export interface PipelineList { texts: string[]; pipes: ListedPipeline[] }
/** what is used of a GPUDevice (tests bring their own) */
export interface PipelineDevice {
  createShaderModule(d: { code: string }): unknown; createBindGroupLayout(d: { entries: unknown[] }): unknown; createPipelineLayout(d: { bindGroupLayouts: unknown[] }): unknown;
  createRenderPipelineAsync(d: never): Promise<unknown>; createComputePipelineAsync(d: never): Promise<unknown>;
}
export interface Prepared { done: number; failed: number; all: number }
/** the pipelines, as long as somebody has this in hand */
export interface Held extends Prepared { held: unknown[] }

/** @param at how many are on their way at once: enough for every core, few enough that `onProgress` keeps coming
 *  @param signal the player goes on: what is under way still lands, nothing new is begun */
export async function preparePipelines(device: PipelineDevice, list: PipelineList, o: { at?: number; signal?: AbortSignal; onProgress?(p: Prepared): void } = {}): Promise<Held> {
  const p: Prepared = { done: 0, failed: 0, all: list.pipes.length }, held: unknown[] = [], modules = new Map<number, unknown>(), groups = new Map<string, unknown>(), layouts = new Map<string, unknown>();
  const once = <K>(m: Map<K, unknown>, k: K, make: () => unknown) => { let v = m.get(k); if (v === undefined) m.set(k, v = make()); return v; };
  const stage = (s: Stage | undefined) => { if (!s) return undefined; const { text, ...rest } = s; return { ...rest, module: once(modules, text, () => device.createShaderModule({ code: list.texts[text] })) }; };
  const layout = (l: ListedPipeline['layout']) => (l === 'auto' ? l : once(layouts, JSON.stringify(l), () => device.createPipelineLayout({ bindGroupLayouts: l.map((g) => (g ? once(groups, JSON.stringify(g), () => device.createBindGroupLayout(g)) : null)) })));
  let next = 0;
  const worker = async () => {
    while (next < list.pipes.length && !o.signal?.aborted) {
      const { layout: l, vertex, fragment, compute, ...state } = list.pipes[next++];
      try {
        const d = { ...state, layout: layout(l), ...(vertex ? { vertex: stage(vertex) } : {}), ...(fragment ? { fragment: stage(fragment) } : {}), ...(compute ? { compute: stage(compute) } : {}) } as never;
        held.push(await (compute ? device.createComputePipelineAsync(d) : device.createRenderPipelineAsync(d))); p.done++;
      } catch { p.failed++; } // (a list from another version, a feature this card lacks: the game makes its own as ever)
      o.onProgress?.({ ...p });
    }
  };
  await Promise.all(Array.from({ length: Math.min(o.at ?? 8, list.pipes.length) }, worker));
  return { ...p, held };
}
