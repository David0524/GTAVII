/** The file of glowing rectangles and who can be seen from which cell (written by tools/engine/shopGrid.mts), and the texture shopLight.ts makes of it. Pure. */
import { RECT_CELL, RECT_SLOTS, REST_SIZE, cellFiller, type Rect, type RectLists, type V3 } from './areaLight';
export interface ShopFile { lists: RectLists; rects: Rect[] }
/** three colors with one common exponent in 32 bits; under half a percent off for the strongest */
export function rgb9e5(r: number, g: number, b: number): number { const m = Math.min(65408, Math.max(r, g, b, 0)); if (m < 2 ** -24) return 0; let e = Math.max(0, Math.floor(Math.log2(m)) + 16); if (Math.round(m / 2 ** (e - 24)) > 511) e++; const s = 2 ** (24 - e), q = (v: number) => Math.min(511, Math.max(0, Math.round(v * s))); return (q(r) | (q(g) << 9) | (q(b) << 18) | (e << 27)) >>> 0; }
export function fromRgb9e5(v: number): [number, number, number] { const s = 2 ** ((v >>> 27) - 24); return [(v & 511) * s, ((v >>> 9) & 511) * s, ((v >>> 18) & 511) * s]; }
interface Head { ox: number; oz: number; nx: number; nz: number; found: number; ids: string[]; on: string[]; closes: (number | null)[]; after: number[]; hood: number[] }
export function packShops(L: RectLists, rects: readonly Rect[]): ArrayBuffer {
  const table = new Float32Array(rects.length * 15); rects.forEach((r, i) => [r.p, r.u, r.v, r.n, r.rgb].forEach((v, k) => table.set(v, i * 15 + k * 3)));
  const count = new Uint16Array(L.nx * L.nz); for (let c = 0; c < count.length; c++) count[c] = L.start[c + 1] - L.start[c];
  const most = Uint16Array.from(L.most, (v) => Math.round((Math.log2(Math.max(v, 1e-4)) + 16) * 2048)); // 0.03% steps
  const h: Head = { ox: L.ox, oz: L.oz, nx: L.nx, nz: L.nz, found: L.ids.length, ids: rects.map((r) => r.id ?? ''), on: rects.map((r) => r.on ?? ''), closes: rects.map((r) => r.closes ?? null), after: rects.map((r) => r.after ?? 1), hood: rects.map((r) => r.hood ?? 0) };
  const enc = new TextEncoder(); let head = JSON.stringify(h); while (enc.encode(head).length % 4) head += ' ';
  const b = enc.encode(head), parts = [table, count, L.ids, most], out = new Uint8Array(4 + b.length + parts.reduce((s, a) => s + a.byteLength, 0)); new DataView(out.buffer).setUint32(0, b.length, true); out.set(b, 4);
  let o = 4 + b.length; for (const a of parts) { out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o); o += a.byteLength; } return out.buffer;
}
export function readShops(b: ArrayBuffer): ShopFile {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Head, cells = h.nx * h.nz; let o = 4 + n;
  const table = new Float32Array(b, o, h.ids.length * 15); o += table.byteLength; const count = new Uint16Array(b, o, cells); o += count.byteLength; const ids = new Uint16Array(b, o, h.found); o += ids.byteLength; const most = Float32Array.from(new Uint16Array(b, o, h.found), (v) => 2 ** (v / 2048 - 16));
  const start = new Uint32Array(cells + 1); for (let c = 0; c < cells; c++) start[c + 1] = start[c] + count[c]; const V = (i: number, k: number): V3 => [table[i * 15 + k * 3], table[i * 15 + k * 3 + 1], table[i * 15 + k * 3 + 2]];
  return { lists: { ox: h.ox, oz: h.oz, nx: h.nx, nz: h.nz, start, ids, most }, rects: h.ids.map((id, i) => ({ id, on: h.on[i], p: V(i, 0), u: V(i, 1), v: V(i, 2), n: V(i, 3), rgb: V(i, 4), hood: h.hood[i], ...(h.closes[i] === null ? {} : { closes: h.closes[i]!, after: h.after[i] }) })) };
}
/** how far each light burns at `minutes` of the day: shops turn theirs down when they close, and stay so until the next noon */
export function levelsAt(rects: readonly Rect[], minutes: number, out: Float32Array): Float32Array { const m = (minutes + 720) % 1440; rects.forEach((r, i) => { out[i] = r.closes !== undefined && m >= r.closes ? r.after ?? 0 : 1; }); return out; }

/** The shader's texture: 4 texels a rectangle, one a cell (six rectangles of 16 bits, then its block and the ground's height, 16 bits each), 12 a block of rest light. Filled a few cells at a time into `data`; it holds nothing whole before `step` says done */
export const SHOP_W = 256, SHOP_H = 512;
export class ShopFiller {
  readonly cells: number; readonly rest: number; private c = 0; private blocks = 0; private slots = new Int16Array(RECT_SLOTS); private left = new Float32Array(REST_SIZE); private one: ReturnType<typeof cellFiller>;
  constructor(readonly f: ShopFile, private ground: (x: number, z: number) => number, readonly level: Float32Array, readonly data: Uint32Array) {
    const { lists: L, rects } = f; this.cells = rects.length * 4; this.rest = this.cells + L.nx * L.nz; this.one = cellFiller(L, rects, ground); const table = new Float32Array(rects.length * 16);
    rects.forEach((r, i) => { const { u, v, n } = r, faces = n[0] * (u[1] * v[2] - u[2] * v[1]) + n[1] * (u[2] * v[0] - u[0] * v[2]) + n[2] * (u[0] * v[1] - u[1] * v[0]); table.set([...r.p, 0, ...u, r.hood ?? 0, ...v, faces < 0 ? -1 : 1, ...r.rgb.map((c) => c * level[i]), 0], i * 16); });
    data.set(new Uint32Array(table.buffer));
  }
  /** true when all cells are in; stops early when `enough` says so */
  step(enough: () => boolean = () => false): boolean {
    const { lists: L } = this.f, n = L.nx * L.nz, room = Math.min(0xffff, Math.floor((SHOP_W * SHOP_H - this.rest) / 12));
    while (this.c < n) { this.cell(this.c++, room); if (!(this.c & 15) && enough()) break; }
    return this.c >= n;
  }
  private cell(c: number, room: number) {
    const o = (this.cells + c) * 4, d = this.data, q = this.slots; let block = 0xffff;
    if (this.f.lists.start[c] === this.f.lists.start[c + 1]) { d.fill(0xffffffff, o, o + 4); return; }
    if (this.one(c, this.level, q, this.left) && this.blocks < room) { block = this.blocks++; const at = (this.rest + block * 12) * 4, l = this.left; for (let a = 0; a < 12; a++) for (let k = 0; k < 4; k++) { const s = (a > 5 ? 72 : 0) + k * 18 + (a % 6) * 3; d[at + a * 4 + k] = rgb9e5(l[s], l[s + 1], l[s + 2]); } }
    for (let k = 0; k < 3; k++) d[o + k] = ((q[2 * k] & 0xffff) | (q[2 * k + 1] << 16)) >>> 0; const L = this.f.lists, y = this.ground(L.ox + ((c % L.nx) + 0.5) * RECT_CELL, L.oz + (Math.floor(c / L.nx) + 0.5) * RECT_CELL); d[o + 3] = (block | (Math.round((y + 100) * 50) << 16)) >>> 0;
  }
}
