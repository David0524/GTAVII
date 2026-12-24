/**
 * A light file in memory, small: only probes some lookup can reach (shut-in ones hold nothing), and of the sun's hours only
 * the two in use; the others are unpacked from their compressed sections when the clock gets there. Pure; runs in the worker.
 */
import { decodeChannel } from './codec';
import { fromDiff, GI_FLAT, groundCode, LAYER_BYTES, probeCount, QUANT, quantOf, readHeader, SKY_BYTES, sunBlend, unpackGround, type GiHeader } from './format';
import type { GiRecords } from './relight';

const inflate = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

export class LightFile {
  readonly rec: GiRecords = []; ground: Uint8Array = new Uint8Array(0);
  /** the sections as they are in the file; for the formats before, one inflated body and where each section starts in it */
  private parts: Uint8Array[] = []; private whole: Uint8Array | null = null; private starts: number[] = [];
  private constructor(readonly header: GiHeader) {}
  static async open(file: ArrayBuffer, minutes: number): Promise<LightFile> {
    const { header, body } = readHeader(file), f = new LightFile(header), street = (header.fine ?? header.grids)[0], cols = street.dims[0] * street.dims[2];
    if (header.sections) { let o = 0; for (const n of header.sections) f.parts.push(body.slice(o, (o += n))); f.ground = unpackGround(await inflate(f.parts[0])); }
    else { f.whole = await inflate(body); const flat = header.magic === GI_FLAT; f.ground = flat ? new Uint8Array(cols).fill(groundCode(0)) : unpackGround(f.whole.subarray(0, cols)); f.starts = [0, flat ? 0 : cols]; }
    const keep = f.wanted(minutes); let at = 1;
    for (const g of header.grids) {
      const n = probeCount(g), mb = Math.ceil(n / 8), first = await f.section(at), mask = first.b.slice(first.o, first.o + mb), sky = f.take(first.b, first.o + mb, g, SKY_BYTES, QUANT.sky, mask, at++), layers: (Uint8Array | null)[] = [];
      for (let i = 0; i < header.layers.length; i++, at++) {
        if (header.sections && !keep.has(i)) { layers.push(null); continue; }
        const s = await f.section(at), r = f.take(s.b, s.o, g, LAYER_BYTES, quantOf(header.layers[i]), mask, at); layers.push(keep.has(i) ? fromDiff(r) : null);
      }
      f.rec.push({ mask, sky, layers });
    }
    if (f.whole && f.starts[at] !== f.whole.length) throw new Error(`light volume: ${f.whole.length} bytes, expected ${f.starts[at]}`);
    return f;
  }
  private async section(i: number): Promise<{ b: Uint8Array; o: number }> { return this.whole ? { b: this.whole, o: this.starts[i] } : { b: await inflate(this.parts[i]), o: 0 }; }
  private take(b: Uint8Array, o: number, g: GiHeader['grids'][0], st: number, q: number[], mask: Uint8Array, i: number): Uint8Array {
    const full = new Uint8Array(probeCount(g) * st); q.forEach((s, c) => { o = decodeChannel(g.dims, b, o, s, full, st, c); }); if (this.whole) this.starts[i + 1] = o;
    return gather(full, mask, st, count(mask));
  }
  /** every layer that isn't a sun hour, and the two hours round `minutes` */
  private wanted(minutes: number): Set<number> {
    const h = this.header, b = sunBlend(h.sunKeys, minutes), names = new Set([`sun${b.i}`, `sun${b.j}`]);
    return new Set(h.layers.map((l, i) => (!l.name.startsWith('sun') || names.has(l.name) ? i : -1)).filter((i) => i >= 0));
  }
  /** make sure the sun's hours round `minutes` are unpacked, and let the rest go */
  async need(minutes: number): Promise<void> {
    const keep = this.wanted(minutes), nl = this.header.layers.length;
    for (let v = 0; v < this.rec.length; v++) for (let i = 0; i < nl; i++) {
      const r = this.rec[v], at = 1 + v * (nl + 1) + 1 + i; if (!keep.has(i)) { r.layers[i] = null; continue; } if (r.layers[i]) continue;
      const s = await this.section(at); r.layers[i] = fromDiff(this.take(s.b, s.o, this.header.grids[v], LAYER_BYTES, quantOf(this.header.layers[i]), r.mask, at));
    }
  }
  /** bytes held */
  get bytes(): number { return (this.whole?.length ?? 0) + this.parts.reduce((t, p) => t + p.length, 0) + this.ground.length + this.rec.reduce((s, r) => s + r.mask.length + r.sky.length + r.layers.reduce((t, l) => t + (l?.length ?? 0), 0), 0); }
}
const count = (m: Uint8Array) => { let n = 0; for (let b of m) while (b) { n += b & 1; b >>= 1; } return n; };
/** the records of the set probes only, in probe order */
function gather(full: Uint8Array, mask: Uint8Array, st: number, n: number): Uint8Array {
  const o = new Uint8Array(n * st); let w = 0;
  for (let p = 0, e = full.length / st; p < e; p++) if ((mask[p >> 3] >> (p & 7)) & 1) for (let c = 0, q = p * st; c < st; c++) o[w++] = full[q + c];
  return o;
}
