/**
 * Instance data that did not change is not sent again. three uploads every attribute marked DynamicDrawUsage at every draw,
 * whatever its version: lamps, signals, poles, benches and plants stand still, and on Low they were most of the 814 KB a
 * frame that went up (12-24). Here an attribute goes up when its version moved, which is what `needsUpdate = true` says.
 * Whoever writes into an attribute's array must set it, as three asks anyway. ?stilltables=0 sends everything again.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const DYNAMIC = 35048;
export interface StillTables { on: boolean; stats: { kept: number }; off(): void }

export function installStillTables(renderer: Any): StillTables {
  const at = renderer._attributes, S: StillTables = { on: true, stats: { kept: 0 }, off: () => undefined };
  if (typeof at?.update !== 'function' || typeof at.has !== 'function') return { ...S, on: false };
  const send = at.update;
  at.update = function (a: Any, type: Any) {
    if (S.on && a.usage === DYNAMIC) { const q = a.isInterleavedBufferAttribute ? a.data : a, d = this.has(q) ? this.get(q) : undefined; if (d !== undefined && d.version !== undefined && d.version >= q.version) { S.stats.kept++; return; } }
    return send.call(this, a, type);
  };
  S.off = () => { at.update = send; };
  return S;
}
