/** The file of glowing rectangles and their lists by cell: written by tools/engine/shopGrid.mts, read by shopLight.ts. Pure. */
import { RECT_SLOTS, type Rect, type RectGrid } from './areaLight';
export interface ShopFile { ox: number; oz: number; nx: number; nz: number; ids: string[]; on: string[]; /** 1 or -1: half width x half height points the way it shines, or against it */ facing: number[]; /** 16 numbers a rectangle: middle 0, half width 0, half height 0, rgb cd/m2 0 */ table: Float32Array; /** RECT_SLOTS rectangles a cell, then its block of rest light; -1 none */ cells: Int16Array; /** rgb lux, three colors in one number (rgb9e5): a block is 6 directions x 4 corners */ rest: Uint32Array }
const STRIDE = RECT_SLOTS + 1;
/** three colors with one common exponent in 32 bits; under half a percent off for the strongest */
export function rgb9e5(r: number, g: number, b: number): number { const m = Math.min(65408, Math.max(r, g, b, 0)); if (m < 2 ** -24) return 0; let e = Math.max(0, Math.floor(Math.log2(m)) + 16); if (Math.round(m / 2 ** (e - 24)) > 511) e++; const s = 2 ** (24 - e), q = (v: number) => Math.min(511, Math.max(0, Math.round(v * s))); return (q(r) | (q(g) << 9) | (q(b) << 18) | (e << 27)) >>> 0; }
export function fromRgb9e5(v: number): [number, number, number] { const s = 2 ** ((v >>> 27) - 24); return [(v & 511) * s, ((v >>> 9) & 511) * s, ((v >>> 18) & 511) * s]; }
export function packShopGrid(g: RectGrid, rects: readonly Rect[]): ArrayBuffer {
  const n = g.nx * g.nz, cells = new Int16Array(n * STRIDE), blocks: number[] = [];
  for (let c = 0; c < n; c++) { for (let k = 0; k < RECT_SLOTS; k++) cells[c * STRIDE + k] = g.cells[c * RECT_SLOTS + k]; let any = false; for (let k = 0; k < 72 && !any; k++) any = g.rest[c * 72 + k] > 0.01; cells[c * STRIDE + RECT_SLOTS] = any ? blocks.push(c) - 1 : -1; }
  const table = new Float32Array(rects.length * 16); rects.forEach((r, i) => { table.set(r.p, i * 16); table.set(r.u, i * 16 + 4); table.set(r.v, i * 16 + 8); table.set(r.rgb, i * 16 + 12); });
  const rest = new Uint32Array(blocks.length * 24); blocks.forEach((c, b) => { for (let d = 0; d < 6; d++) for (let k = 0; k < 4; k++) { const o = c * 72 + k * 18 + d * 3; rest[b * 24 + d * 4 + k] = rgb9e5(g.rest[o], g.rest[o + 1], g.rest[o + 2]); } });
  let head = JSON.stringify({ ox: g.ox, oz: g.oz, nx: g.nx, nz: g.nz, blocks: blocks.length, ids: rects.map((r) => r.id ?? ''), on: rects.map((r) => r.on ?? ''), facing: rects.map((r) => (r.n[0] * (r.u[1] * r.v[2] - r.u[2] * r.v[1]) + r.n[1] * (r.u[2] * r.v[0] - r.u[0] * r.v[2]) + r.n[2] * (r.u[0] * r.v[1] - r.u[1] * r.v[0]) < 0 ? -1 : 1)) }); const enc = new TextEncoder(); while ((enc.encode(head).length + 4) % 4) head += ' ';
  const h = enc.encode(head), out = new Uint8Array(4 + h.length + table.byteLength + rest.byteLength + cells.byteLength); new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4);
  let o = 4 + h.length; for (const a of [table, rest, cells]) { out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o); o += a.byteLength; } return out.buffer;
}
export function readShopFile(b: ArrayBuffer): ShopFile {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { ox: number; oz: number; nx: number; nz: number; blocks: number; ids: string[]; on: string[]; facing: number[] };
  let o = 4 + n; const table = new Float32Array(b, o, h.ids.length * 16); o += table.byteLength; const rest = new Uint32Array(b, o, h.blocks * 24); o += rest.byteLength;
  return { ox: h.ox, oz: h.oz, nx: h.nx, nz: h.nz, ids: h.ids, on: h.on, facing: h.facing, table, cells: new Int16Array(b, o, h.nx * h.nz * STRIDE), rest };
}

/** the shader's texture: 4 texels a rectangle, one a cell, 6 a block of rest light. Null when it does not fit */
export const SHOP_W = 256, SHOP_H = 256;
export function fillShops(f: ShopFile, data: Uint32Array): { cells: number; rest: number } | null {
  const n = f.ids.length, cells = n * 4, rest = cells + f.nx * f.nz; if (rest + f.rest.length / 4 > SHOP_W * SHOP_H) return null;
  const table = new Float32Array(f.table); for (let i = 0; i < n; i++) table[i * 16 + 11] = f.facing[i];
  data.fill(0); data.set(new Uint32Array(table.buffer)); data.set(f.rest, rest * 4);
  for (let c = 0; c < f.nx * f.nz; c++) { const q = f.cells.subarray(c * 7, c * 7 + 7), o = (cells + c) * 4; for (let k = 0; k < 3; k++) data[o + k] = ((q[2 * k] & 0xffff) | (q[2 * k + 1] << 16)) >>> 0; data[o + 3] = q[6] < 0 ? 0xffffffff : q[6]; }
  return { cells, rest };
}
