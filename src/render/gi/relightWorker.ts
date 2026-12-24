/// <reference lib="webworker" />
/** Holds the unpacked bake (off the main heap) and mixes the current light on request. */
import type { GiGrid, GiHeader } from './format';
import { LightFile } from './unpack';
import { atlasOf, relight, spread, writeGround, type GiAtlas, type GiLight } from './relight';

/** 'load' twice: the coarse boot file, then the fine one. `mix`: how far the light has gone from coarse to fine (1: fine alone; the coarse data is dropped) */
export type GiRequest = { kind: 'load'; file: ArrayBuffer; /** the clock now: which hours of the sun to unpack */ minutes: number } | { kind: 'light'; light: GiLight; buffer?: ArrayBuffer; mix?: number };
export type GiReply = { kind: 'ready'; header: GiHeader; atlas: GiAtlas; masks: Uint8Array[]; ground: Uint8Array; ms: number; bytes: number } | { kind: 'lit'; buffer: ArrayBuffer; ms: number; sunShare: number } | { kind: 'error'; error: string };
let ground: Uint8Array, street: GiGrid; let atlas: GiAtlas; // the texture's layout: the fine file's, from the start
type Bake = { file: LightFile; at: GiAtlas };
let fine: Bake | null = null, coarse: Bake | null = null;
const post = (m: GiReply, t: Transferable[] = []) => (self as unknown as Worker).postMessage(m, t);

self.onmessage = async (ev: MessageEvent<GiRequest>) => {
  const t0 = performance.now();
  try {
    if (ev.data.kind === 'load') {
      const f = await LightFile.open(ev.data.file, ev.data.minutes), header = f.header; atlas = atlasOf(header.fine ?? header.grids); street = (header.fine ?? header.grids)[0]; ground = f.ground;
      const b: Bake = { file: f, at: atlasOf(header.grids) }; let masks = f.rec.map((r) => r.mask);
      if (header.fine) { coarse = b; masks = spread(header.grids, b.at, new Uint8Array(0), masks, header.fine, atlas, null); } else fine = b;
      post({ kind: 'ready', header: { ...header, grids: header.fine ?? header.grids }, atlas, masks, ground, ms: performance.now() - t0, bytes: f.bytes });
    } else {
      const buf = ev.data.buffer ?? new ArrayBuffer(atlas.width * atlas.height * atlas.depth * 4);
      const out = new Uint8Array(buf), k = fine ? (coarse ? ev.data.mix ?? 1 : 1) : 0;
      let sunShare = 0; const now = ev.data.light; if (fine && k > 0) { await fine.file.need(now.minutes); sunShare = relight(fine.file.header, fine.file.rec, atlas, now, out); }
      if (coarse && k < 1) {
        const c = coarse, t = new Uint8Array(c.at.width * c.at.height * c.at.depth * 4), far = k > 0 ? new Uint8Array(out.length) : out;
        const C = c.file; await C.need(now.minutes); const s = relight(C.header, C.rec, c.at, now, t); spread(C.header.grids, c.at, t, C.rec.map((r) => r.mask), C.header.fine!, atlas, far); if (k === 0) sunShare = s;
        if (k > 0) for (let i = 0; i < out.length; i++) out[i] = far[i] + (out[i] - far[i]) * k + 0.5;
      } else coarse = null;
      writeGround(street, atlas, ground, out);
      post({ kind: 'lit', buffer: buf, ms: performance.now() - t0, sunShare }, [buf]);
    }
  } catch (e) { post({ kind: 'error', error: String(e) }); }
};
