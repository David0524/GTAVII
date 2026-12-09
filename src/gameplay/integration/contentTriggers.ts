/**
 * Narrative's trigger files in the live game (engine request 25): 24 encounters and 8 overheard conversations that
 * nothing loaded. One call wires them. The engine passes the parsed files (import.meta.glob of
 * /content/triggers/*.json), a place resolver, the story flags and weather, audio's overhear, and its encounter starter.
 * Gameplay decides when each fires (conditions, cooldowns, the 20-minute real-time floor on overheard talk). This
 * routes each firing and frees its live slot when it's done.
 */
import type { Gameplay } from '../index';

export interface ContentTriggerHost {
  files: Record<string, unknown> | readonly unknown[];
  resolve(ref: string): [number, number] | null;
  flag?(f: string): boolean;
  weather?(): string;
  /** audio.dialogue.overhear: resolves (or the returned promise settles) when the line is done */
  overhear?(o: { script: string; at: [number, number]; radius: number; falloff?: string; trigger: string }): Promise<unknown> | void;
  /** start an encounter spec at a spot; call `done` when it ends (done, ignored, walked away) */
  encounter?(spec: string, spot: [number, number], done: () => void, action: Record<string, unknown>): void;
}

/** Longest an overhear may hold its live slot if audio never settles (s). */
export const OVERHEAR_SLOT_MAX_S = 60;

export function wireContentTriggers(g: Gameplay, h: ContentTriggerHost) {
  const list = Array.isArray(h.files) ? h.files : Object.values(h.files as Record<string, unknown>).flatMap((v) => (Array.isArray(v) ? v : [v]));
  const n = g.loadContentTriggers(list, h.resolve);
  g.bindTriggerState({ flag: h.flag, weather: h.weather });
  g.on('notice', (e: { kind: string; id?: string; spot?: [number, number]; do?: Record<string, any>[] }) => {
    if (e.kind !== 'randomEvent' || !e.id || !e.do?.length) return;
    const id = e.id, spot = e.spot ?? [0, 0];
    let pending = 0, ended = false;
    const end = () => { if (ended) return; if (--pending <= 0) { ended = true; g.randomEventEnded(id); } };
    for (const a of e.do) {
      if (a.type === 'overhear' && h.overhear) {
        pending++;
        let settled = false; const once = () => { if (!settled) { settled = true; end(); } };
        try { const r = h.overhear({ script: String(a.script), at: spot, radius: Number(a.radius ?? 10), falloff: a.falloff, trigger: id }); if (r && typeof (r as Promise<unknown>).then === 'function') (r as Promise<unknown>).then(once, once); else once(); } catch { once(); }
        setTimeout(once, OVERHEAR_SLOT_MAX_S * 1000); // never hold the slot on a voice that doesn't settle
      } else if (a.type === 'encounter' && h.encounter) {
        pending++;
        let settled = false; const once = () => { if (!settled) { settled = true; end(); } };
        try { h.encounter(String(a.spec ?? a.id ?? ''), spot, once, a); } catch { once(); }
      }
    }
    if (pending === 0) { ended = true; g.randomEventEnded(id); } // nothing this build can play: free it
  });
  return n;
}
