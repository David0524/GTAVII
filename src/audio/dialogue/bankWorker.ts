/// <reference lib="webworker" />
/**
 * Voice-bank post-decode work, off the main thread: VoiceLibrary streams a decoded bank here in float chunks (each copy is
 * ~0.05 ms on the main thread, time-sliced), and this finds the sync marker and packs the samples to 16-bit. Done on the
 * main thread this was ~100 ms per 360 s bank (voice-cache-check part D), a visible hitch on every bank load.
 */
import { findMarker } from './bankMarker';

type Msg = { id: number; op: 'begin'; n: number; sr: number } | { id: number; op: 'chunk'; off: number; n: number; data: Float32Array } | { id: number; op: 'end' };
const jobs = new Map<number, { pcm: Int16Array; sr: number; head: Float32Array; headN: number }>();
self.onmessage = (e: MessageEvent<Msg>) => {
  const m = e.data;
  if (m.op === 'begin') { const head = new Float32Array(Math.min(m.n, Math.round(0.65 * m.sr))); jobs.set(m.id, { pcm: new Int16Array(m.n), sr: m.sr, head, headN: 0 }); return; }
  const j = jobs.get(m.id); if (!j) return;
  if (m.op === 'chunk') {
    const x = m.data.subarray(0, m.n), o = m.off, p = j.pcm;
    for (let i = 0; i < x.length; i++) { const v = Math.round(x[i] * 32767); p[o + i] = v > 32767 ? 32767 : v < -32767 ? -32767 : v; }
    if (o < j.head.length) { const k = Math.min(x.length, j.head.length - o); j.head.set(x.subarray(0, k), o); j.headN = Math.max(j.headN, o + k); }
    (self as unknown as Worker).postMessage({ free: m.data }, [m.data.buffer]); // back to the main thread's pool: no 256 KB allocation per chunk
    return;
  }
  jobs.delete(m.id);
  const mk = findMarker(j.head.subarray(0, j.headN), j.sr);
  (self as unknown as Worker).postMessage({ id: m.id, pcm: j.pcm, mk }, [j.pcm.buffer]);
};
