/// <reference lib="webworker" />
/** Horse body meshing off the main thread (100-800 ms of CPU per build and LOD). */
import { computeBody } from './body';
import type { HorseBuild } from './rig';
import type { HorseLod } from './body';

declare const self: DedicatedWorkerGlobalScope;
self.onmessage = (e: MessageEvent<{ id: number; build: HorseBuild; lod: HorseLod }>) => {
  try {
    const a = computeBody(e.data.build, e.data.lod);
    self.postMessage({ id: e.data.id, arrays: a }, [a.pos.buffer, a.nrm.buffer, a.index.buffer, a.skinI.buffer, a.skinW.buffer, a.part.buffer, a.leg.buffer, a.ao.buffer]);
  } catch (err) {
    self.postMessage({ id: e.data.id, error: String(err) });
  }
};
