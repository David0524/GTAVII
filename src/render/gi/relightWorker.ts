/// <reference lib="webworker" />
/** Holds the unpacked bake (off the main heap) and mixes the current light on request. */
import { decodeChannel } from './codec';
import { fromDiff, GI_FLAT, groundCode, LAYER_BYTES, probeCount, QUANT, quantOf, readHeader, SKY_BYTES, unpackGround, type GiGrid, type GiHeader } from './format';
import { atlasOf, relight, spread, writeGround, type GiAtlas, type GiLight, type GiRecords } from './relight';

/** 'load' twice: the coarse boot file, then the fine one. `mix`: how far the light has gone from coarse to fine (1: fine alone; the coarse data is dropped) */
export type GiRequest = { kind: 'load'; file: ArrayBuffer } | { kind: 'light'; light: GiLight; buffer?: ArrayBuffer; mix?: number };
export type GiReply = { kind: 'ready'; header: GiHeader; atlas: GiAtlas; masks: Uint8Array[]; ground: Uint8Array; ms: number } | { kind: 'lit'; buffer: ArrayBuffer; ms: number; sunShare: number } | { kind: 'error'; error: string };
let ground: Uint8Array, street: GiGrid; let atlas: GiAtlas; // the texture's layout: the fine file's, from the start
type Bake = { head: GiHeader; at: GiAtlas; rec: GiRecords };
let fine: Bake | null = null, coarse: Bake | null = null;
const post = (m: GiReply, t: Transferable[] = []) => (self as unknown as Worker).postMessage(m, t);

self.onmessage = async (ev: MessageEvent<GiRequest>) => {
  const t0 = performance.now();
  try {
    if (ev.data.kind === 'load') {
      const { header, body } = readHeader(ev.data.file); atlas = atlasOf(header.fine ?? header.grids);
      const raw = new Uint8Array(await new Response(new Blob([body as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      street = (header.fine ?? header.grids)[0]; const flat = header.magic === GI_FLAT, cols = street.dims[0] * street.dims[2]; let o = flat ? 0 : cols; ground = flat ? new Uint8Array(cols).fill(groundCode(0)) : unpackGround(raw.subarray(0, o));
      const rec: GiRecords = header.grids.map((g) => {
        const n = probeCount(g), take = (stride: number, q: number[]) => { const r = new Uint8Array(n * stride); q.forEach((s, c) => { o = decodeChannel(g.dims, raw, o, s, r, stride, c); }); return r; }, mask = raw.slice(o, o += Math.ceil(n / 8));
        return { mask, sky: take(SKY_BYTES, QUANT.sky), layers: header.layers.map((l) => fromDiff(take(LAYER_BYTES, quantOf(l)))) };
      });
      if (o !== raw.length) throw new Error(`light volume: ${raw.length} bytes, expected ${o}`);
      const b: Bake = { head: header, at: atlasOf(header.grids), rec }; let masks = rec.map((r) => r.mask);
      if (header.fine) { coarse = b; masks = spread(header.grids, b.at, new Uint8Array(0), masks, header.fine, atlas, null); } else fine = b;
      post({ kind: 'ready', header: { ...header, grids: header.fine ?? header.grids }, atlas, masks, ground, ms: performance.now() - t0 });
    } else {
      const buf = ev.data.buffer ?? new ArrayBuffer(atlas.width * atlas.height * atlas.depth * 4);
      const out = new Uint8Array(buf), k = fine ? (coarse ? ev.data.mix ?? 1 : 1) : 0;
      let sunShare = 0; if (fine && k > 0) sunShare = relight(fine.head, fine.rec, atlas, ev.data.light, out);
      if (coarse && k < 1) {
        const c = coarse, t = new Uint8Array(c.at.width * c.at.height * c.at.depth * 4), far = k > 0 ? new Uint8Array(out.length) : out;
        const s = relight(c.head, c.rec, c.at, ev.data.light, t); spread(c.head.grids, c.at, t, c.rec.map((r) => r.mask), c.head.fine!, atlas, far); if (k === 0) sunShare = s;
        if (k > 0) for (let i = 0; i < out.length; i++) out[i] = far[i] + (out[i] - far[i]) * k + 0.5;
      } else coarse = null;
      writeGround(street, atlas, ground, out);
      post({ kind: 'lit', buffer: buf, ms: performance.now() - t0, sunShare }, [buf]);
    }
  } catch (e) { post({ kind: 'error', error: String(e) }); }
};
