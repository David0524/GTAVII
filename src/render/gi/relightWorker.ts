/// <reference lib="webworker" />
/** Holds the unpacked blocks (off the main heap) and mixes the current light into the boxes round the player on request. */
import type { GiHeader } from './format';
import type { GiLight } from './relight';
import { LightFile } from './unpack';
import { blend, fillBoxes, refineWalls, TEX, type Block, type BoxName, type Place } from './window';

export type GiRequest =
  /** a block's file: `low` its boot file (far street box, walls until the full one is there), else the full one */
  | { kind: 'load'; id: string; low: boolean; file: ArrayBuffer; /** the clock now: which hours of the sun to unpack */ minutes: number }
  | { kind: 'drop'; id: string; /** the full file only */ keepLow: boolean }
  /** `start`: blend towards everything loaded by now; `mix`: how far that has gone (1: arrived) */
  | { kind: 'light'; light: GiLight; place: Place; mix: number; start?: boolean; buffer?: ArrayBuffer };
export type GiReply = { kind: 'ready'; id: string; low: boolean; header: GiHeader; ms: number; /** held by all blocks */ bytes: number } | { kind: 'lit'; buffer: ArrayBuffer; place: Place; open: Uint8Array; sunShare: number; ms: number } | { kind: 'error'; id?: string; error: string };

interface Entry { id: string; low: boolean; file: LightFile; /** the block as the boxes take it (a boot file's walls refined to 4 m), and the hours it was made for */ block?: Block; hours?: string }
type Set3 = Entry[];
let loaded: Set3 = [], active: Set3 = [], target: Set3 = [];
const post = (m: GiReply, t: Transferable[] = []) => (self as unknown as Worker).postMessage(m, t);

async function sources(set: Set3, minutes: number): Promise<Record<BoxName, Block[]>> {
  for (const e of set) {
    await e.file.need(minutes); const b: Block = { header: e.file.header, rec: e.file.rec, ground: e.file.ground }, hours = e.file.rec[1].layers.map((l) => (l ? 1 : 0)).join('');
    if (!e.low) e.block = b; else if (e.hours !== hours) { e.block = refineWalls(b); e.hours = hours; }
  }
  const raw = set.filter((e) => e.low).map((e): Block => ({ header: e.file.header, rec: e.file.rec, ground: e.file.ground })), full = set.filter((e) => !e.low).map((e) => e.block!), low = set.filter((e) => e.low).map((e) => e.block!); return { near: full, far: low, walls: [...full, ...low], high: raw };
}
// one message at a time: a load must not change the set while a mix is under way
let queue: Promise<void> = Promise.resolve();
self.onmessage = (ev: MessageEvent<GiRequest>) => { queue = queue.then(() => handle(ev.data)); };
async function handle(m: GiRequest) {
  const t0 = performance.now();
  try {
    if (m.kind === 'load') {
      const file = await LightFile.open(m.file, m.minutes); loaded = [...loaded.filter((e) => e.id !== m.id || e.low !== m.low), { id: m.id, low: m.low, file }];
      post({ kind: 'ready', id: m.id, low: m.low, header: file.header, ms: performance.now() - t0, bytes: loaded.reduce((s, e) => s + e.file.bytes, 0) });
    } else if (m.kind === 'drop') { const keep = (e: Entry) => e.id !== m.id || (m.keepLow && e.low); loaded = loaded.filter(keep); active = active.filter(keep); target = target.filter(keep); }
    else {
      if (m.start) target = loaded;
      const n = TEX.w * TEX.h * TEX.d * 4, out = new Uint8Array(m.buffer ?? new ArrayBuffer(n)), r = fillBoxes(await sources(target, m.light.minutes), m.place, m.light, out);
      if (m.mix < 1) { const from = new Uint8Array(n); fillBoxes(await sources(active, m.light.minutes), m.place, m.light, from); blend(from, out, m.mix); } else active = target;
      post({ kind: 'lit', buffer: out.buffer as ArrayBuffer, place: m.place, open: r.open, sunShare: r.sunShare, ms: performance.now() - t0 }, [out.buffer as ArrayBuffer]);
    }
  } catch (e) { post({ kind: 'error', id: m.kind === 'load' ? m.id : undefined, error: String(e) }); }
}
