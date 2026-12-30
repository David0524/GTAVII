/// <reference lib="webworker" />
import { loadSlot, type SlotJob } from './surfacePack';
self.onmessage = async (ev: MessageEvent<SlotJob & { late: boolean }>) => {
  const r = await loadSlot(ev.data, ev.data.late).catch(() => null);
  (self as unknown as Worker).postMessage({ id: ev.data.id, r }, !r ? [] : 'blocks' in r ? Object.values(r.blocks).flat().map((b) => b.buffer) : [r.detail.buffer, ...(r.albedo ? [r.albedo.buffer] : [])]);
};
