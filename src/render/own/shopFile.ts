/** The file of glowing rectangles and their lists by cell: written by tools/engine/shopGrid.mts, read by shopLight.ts. Pure. */
import { RECT_SLOTS, type Rect, type RectGrid } from './areaLight';
export interface ShopFile { ox: number; oz: number; nx: number; nz: number; ids: string[]; on: string[]; /** 1 or -1: half width x half height points the way it shines, or against it */ facing: number[]; /** 16 numbers a rectangle: middle 0, half width 0, half height 0, rgb cd/m2 0 */ table: Float32Array; /** RECT_SLOTS rectangles a cell, then its block of rest light; -1 none */ cells: Int16Array; /** rgb lux as half floats: a block is 4 corners x 6 directions */ rest: Uint16Array }
const STRIDE = RECT_SLOTS + 1;
export function packShopGrid(g: RectGrid, rects: readonly Rect[], half: (v: number) => number): ArrayBuffer {
  const n = g.nx * g.nz, cells = new Int16Array(n * STRIDE), blocks: number[] = [];
  for (let c = 0; c < n; c++) { for (let k = 0; k < RECT_SLOTS; k++) cells[c * STRIDE + k] = g.cells[c * RECT_SLOTS + k]; let any = false; for (let k = 0; k < 72 && !any; k++) any = g.rest[c * 72 + k] > 0.01; cells[c * STRIDE + RECT_SLOTS] = any ? blocks.push(c) - 1 : -1; }
  const table = new Float32Array(rects.length * 16); rects.forEach((r, i) => { table.set(r.p, i * 16); table.set(r.u, i * 16 + 4); table.set(r.v, i * 16 + 8); table.set(r.rgb, i * 16 + 12); });
  const rest = new Uint16Array(blocks.length * 72); blocks.forEach((c, b) => { for (let k = 0; k < 72; k++) rest[b * 72 + k] = half(g.rest[c * 72 + k]); });
  let head = JSON.stringify({ ox: g.ox, oz: g.oz, nx: g.nx, nz: g.nz, blocks: blocks.length, ids: rects.map((r) => r.id ?? ''), on: rects.map((r) => r.on ?? ''), facing: rects.map((r) => (r.n[0] * (r.u[1] * r.v[2] - r.u[2] * r.v[1]) + r.n[1] * (r.u[2] * r.v[0] - r.u[0] * r.v[2]) + r.n[2] * (r.u[0] * r.v[1] - r.u[1] * r.v[0]) < 0 ? -1 : 1)) }); const enc = new TextEncoder(); while ((enc.encode(head).length + 4) % 4) head += ' ';
  const h = enc.encode(head), out = new Uint8Array(4 + h.length + table.byteLength + cells.byteLength + rest.byteLength); new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4);
  let o = 4 + h.length; for (const a of [table, cells, rest]) { out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o); o += a.byteLength; } return out.buffer;
}
export function readShopFile(b: ArrayBuffer): ShopFile {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { ox: number; oz: number; nx: number; nz: number; blocks: number; ids: string[]; on: string[]; facing: number[] };
  let o = 4 + n; const table = new Float32Array(b, o, h.ids.length * 16); o += table.byteLength; const cells = new Int16Array(b, o, h.nx * h.nz * STRIDE); o += cells.byteLength;
  return { ox: h.ox, oz: h.oz, nx: h.nx, nz: h.nz, ids: h.ids, on: h.on, facing: h.facing, table, cells, rest: new Uint16Array(b, o, h.blocks * 72) };
}
