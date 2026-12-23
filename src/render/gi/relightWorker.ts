/// <reference lib="webworker" />
/** Holds the unpacked bake (off the main heap) and mixes the current light on request. */
import { decodeChannel } from './codec';
import { LAYER_BYTES, probeCount, QUANT, quantOf, readHeader, SKY_BYTES, type GiHeader } from './format';
import { atlasOf, relight, type GiAtlas, type GiLight, type GiRecords } from './relight';

export type GiRequest = { kind: 'load'; file: ArrayBuffer } | { kind: 'light'; light: GiLight; buffer?: ArrayBuffer };
export type GiReply = { kind: 'ready'; header: GiHeader; atlas: GiAtlas; masks: Uint8Array[]; ms: number } | { kind: 'lit'; buffer: ArrayBuffer; ms: number } | { kind: 'error'; error: string };
let head: GiHeader, atlas: GiAtlas, rec: GiRecords;
const post = (m: GiReply, t: Transferable[] = []) => (self as unknown as Worker).postMessage(m, t);

self.onmessage = async (ev: MessageEvent<GiRequest>) => {
  const t0 = performance.now();
  try {
    if (ev.data.kind === 'load') {
      const { header, body } = readHeader(ev.data.file); head = header; atlas = atlasOf(header.grids);
      const raw = new Uint8Array(await new Response(new Blob([body as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      let o = 0;
      rec = header.grids.map((g) => {
        const n = probeCount(g), take = (stride: number, q: number[]) => { const r = new Uint8Array(n * stride); q.forEach((s, c) => { o = decodeChannel(g.dims, raw, o, s, r, stride, c); }); return r; }, mask = raw.slice(o, o += Math.ceil(n / 8));
        return { mask, sky: take(SKY_BYTES, QUANT.sky), layers: header.layers.map((l) => take(LAYER_BYTES, quantOf(l))) };
      });
      if (o !== raw.length) throw new Error(`light volume: ${raw.length} bytes, expected ${o}`);
      post({ kind: 'ready', header, atlas, masks: rec.map((r) => r.mask), ms: performance.now() - t0 });
    } else {
      const buf = ev.data.buffer ?? new ArrayBuffer(atlas.width * atlas.height * atlas.depth * 4);
      relight(head, rec, atlas, ev.data.light, new Uint8Array(buf)); post({ kind: 'lit', buffer: buf, ms: performance.now() - t0 }, [buf]);
    }
  } catch (e) { post({ kind: 'error', error: String(e) }); }
};
