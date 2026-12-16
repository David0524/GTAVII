/// <reference lib="webworker" />
/**
 * Hero-mesh generation off the main thread (70–200 ms of CPU per model). Receives a model id and
 * trim options, posts back the packed geometry with its buffers transferred.
 */
import { MODEL_BY_ID } from './models';
import { generate } from './gen/body';
import { addDamageMorphs } from './gen/morphs';
import { packModel } from './geoTransfer';
import { strHash } from './gen/rng';

declare const self: DedicatedWorkerGlobalScope;
self.onmessage = (e: MessageEvent<{ key: string; specId: string; v: { vinyl: 'none' | 'full' | 'landau'; whitewall: boolean; wheelStyle: never }; heroSub?: number; asset?: boolean }>) => {
  const { key, specId, v } = e.data;
  try {
    const spec = MODEL_BY_ID.get(specId)!;
    const t0 = performance.now();
    if (e.data.asset) {
      // a physics car's asset (assets.ts requestAsset): LOD0 with its damage morphs baked (the same steps, the same
      // order as damageMorphBake), and LOD1
      const l0 = generate(spec, { lod: 0, ...v }), seed = strHash(spec.id) % 97;
      for (const g of [l0.body, l0.hood, l0.bumperF, l0.bumperR, ...l0.doors.map((d) => d.geo), l0.trunkLid?.geo ?? null]) if (g) addDamageMorphs(g, l0, seed);
      const l1 = generate(spec, { lod: 1, ...v });
      const a = packModel(l0), b = packModel(l1);
      self.postMessage({ key, packed: a.packed, packed1: b.packed, ms: performance.now() - t0 }, [...a.transfer, ...b.transfer] as Transferable[]);
      return;
    }
    const g = generate(spec, { lod: 0, hero: true, heroSub: e.data.heroSub ?? 1, ...v });
    addDamageMorphs(g.body, g, strHash(spec.id) % 97);
    if (g.hood) addDamageMorphs(g.hood, g, strHash(spec.id) % 97);
  for (const bg of [g.bumperF, g.bumperR, ...g.doors.map((d) => d.geo), g.trunkLid?.geo ?? null]) if (bg) addDamageMorphs(bg, g, strHash(spec.id) % 97);
    const { packed, transfer } = packModel(g);
    self.postMessage({ key, packed, ms: performance.now() - t0 }, transfer as Transferable[]);
  } catch (err) {
    self.postMessage({ key, error: String(err) });
  }
};
