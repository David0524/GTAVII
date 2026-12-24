/**
 * Traced room light (tools/interiors/bakeRooms.ts), shipped as public/data/interiors/light/<unit id>.bin.gz and put on a story room in the
 * build worker in place of the quick bake (bake.ts). Same two channels as that one: lamps in RGB, windows and the street door in A, so
 * power cuts, dimmed lamps and the time of day keep working. The file holds:
 *   - the lightmap atlas: every flat face of at least CHART_MIN gets texels (layout from packCharts, the same code on both sides),
 *     Beside the window light it keeps where the light comes from along the face (u and v, -1..1), so plaster and carpet can show relief,
 *   - light per vertex for all the rest (turned, curved and tiny pieces, door leaves in their closed pose),
 *   - one volume of probes per cell, for prop models and for people, with the direction of lamp and window light.
 * A file made for other geometry (hash) is ignored: the room falls back to the quick bake.
 */
import type { BuiltInterior, CellOut, MeshArrays } from './spec';
import { LM_W, LM_H, LM_RANGE, LM_WIN, type Lightmap } from './bake';
import list from './roomLight.json';

/** unit id -> texel size (m) of the rooms that have a file */
export const ROOM_LIGHT = list as Record<string, { texel: number; hash: string }>;
export const hasRoomLight = (id: string, quality: string) => (quality === 'high' || quality === 'ultra') && id in ROOM_LIGHT;

/** a face is worth texels from this size (m2) and this short side (m) */
const CHART_MIN = 0.03, SIDE_MIN = 0.05, C = 15;
/** back-of-house cells, passed through and dim: texels 4 times as large (2.5 in older files), like decor that only shows in one scene, so the rooms people stand in get the sharp ones */
const BACK = /stair|bulkhead|shaft|machine|boiler|basement|passage|rear_hall/;
export interface Chart { cell: number; k: number; tw: number; th: number; x: number; y: number }
/** texels a chart takes with its rim of edge color: at least one all round, in new files filled up to whole blocks of 4, so block compression never mixes two charts */
export const rimmed = (t: number, thin: boolean) => (thin ? Math.ceil((t + 2) / 4) * 4 : t + 2);
export interface Atlas { W: number; H: number; texel: number; charts: Chart[] }

/** Lay the charts out, tallest first, in shelves; grows the texel until they fit one layer. Writes mesh.uv2 (normalised to the layer). */
export function packCharts(cells: CellOut[], texel0: number, /** moldings, rails and door trim too: faces at least 40 cm long and 8 mm wide (files from 24 Dec evening on) */ thin = false): Atlas | null {
  const all: { cell: number; k: number; la: number; lb: number }[] = [];
  cells.forEach((c, cell) => { const ch = c.opaque?.charts; if (!ch || c.outdoor) return; const back = BACK.test(c.name) || (thin && !!c.variant), f = back ? (thin ? 4 : 2.5) : 1;
    for (let k = 0; k < ch.length; k += C) { const la = Math.hypot(ch[k + 3], ch[k + 4], ch[k + 5]), lb = Math.hypot(ch[k + 6], ch[k + 7], ch[k + 8]); if ((la * lb >= CHART_MIN && Math.min(la, lb) >= SIDE_MIN) || (thin && !back && Math.max(la, lb) >= 0.4 && Math.min(la, lb) >= 0.008)) all.push({ cell, k, la: la / f, lb: lb / f }); } });
  if (!all.length) return null;
  for (let texel = texel0, t = 0; t < 24; t++, texel *= 1.08) {
    const charts = all.map((q): Chart => ({ cell: q.cell, k: q.k, tw: Math.min(1024, Math.max(3, Math.ceil(q.la / texel) + 1)), th: Math.min(1000, Math.max(3, Math.ceil(q.lb / texel) + 1)), x: 0, y: 0 }));
    let x = 0, y = 0, row = 0;
    for (const q of charts.map((c, i) => [c, i] as const).sort((a, b) => b[0].th - a[0].th || a[1] - b[1]).map((e) => e[0])) {
      const w = rimmed(q.tw, thin), h = rimmed(q.th, thin); if (x + w > LM_W) { x = 0; y += row; row = 0; }
      q.x = x + 1; q.y = y + 1; x += w; row = Math.max(row, h);
    }
    const H = Math.ceil((y + row) / 4) * 4; if (H > LM_H) continue;
    for (const c of cells) if (c.opaque) c.opaque.uv2 = new Float32Array((c.opaque.position.length / 3) * 2).fill(-1);
    for (const q of charts) {
      const m = cells[q.cell].opaque, ch = m.charts!, v0 = ch[q.k + 12], na = ch[q.k + 13], nb = ch[q.k + 14], u = m.uv2!;
      for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const v = v0 + j * (na + 1) + i; u[2 * v] = (q.x + 0.5 + (i / na) * (q.tw - 1)) / LM_W; u[2 * v + 1] = (q.y + 0.5 + (j / nb) * (q.th - 1)) / LM_H; }
    }
    return { W: LM_W, H, texel, charts };
  }
  return null;
}

/** the meshes that carry light per vertex, in file order */
export function litMeshes(b: { cells: CellOut[]; doors: { mesh: MeshArrays }[] }): MeshArrays[] {
  return [...b.cells.flatMap((c) => [c.opaque, c.glass].filter((m): m is MeshArrays => !!m)), ...b.doors.map((d) => d.mesh)];
}
/** FNV-1a over every position to the millimetre: a moved piece makes the file stale */
export function lightHash(b: { cells: CellOut[]; doors: { mesh: MeshArrays }[]; art: unknown[] }): string {
  let h = 0x811c9dc5; const put = (v: number) => { h = Math.imul(h ^ (v & 0xffff), 0x01000193); h = Math.imul(h ^ (v >>> 16), 0x01000193); };
  put(b.art.length); for (const m of litMeshes(b)) { put(m.position.length); for (let i = 0; i < m.position.length; i++) put(Math.round(m.position[i] * 1000)); }
  return (h >>> 0).toString(16);
}

export const VOL_RANGE = 8;
export interface RoomLightHead { /** packCharts' thin */ thin?: boolean; id: string; hash: string; w: number; h: number; texel: number; /** per art card: lamp light and window light at its middle */ cards: [number, number][]; vols: { cell: number; origin: [number, number, number]; step: number; dims: [number, number, number] }[] }
export function encodeRgbm(r: number, g: number, b: number, w: number, out: Uint8Array, o: number, range = LM_RANGE) {
  let m = Math.min(1, Math.max(r, g, b, 1e-6) / range); m = Math.ceil(m * 255) / 255; const s = 255 / (m * range);
  out[o] = Math.min(255, Math.round(r * s)); out[o + 1] = Math.min(255, Math.round(g * s)); out[o + 2] = Math.min(255, Math.round(b * s)); out[o + 3] = Math.round(m * 255);
  out[o + 4] = Math.round(Math.sqrt(Math.min(1, Math.max(0, w / LM_WIN))) * 255);
}
const decode = (d: Uint8Array, o: number, out: Float32Array, q: number) => { const m = d[o + 3] / 255 * LM_RANGE / 255, w = d[o + 4] / 255; out[q] = d[o] * m; out[q + 1] = d[o + 1] * m; out[q + 2] = d[o + 2] * m; out[q + 3] = w * w * LM_WIN; };

/** Put a file on a room just built with its charts recorded. False (nothing touched but uv2) when it does not fit. */
export function applyRoomLight(b: BuiltInterior, buf: ArrayBuffer): boolean {
  const dv = new DataView(buf), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as RoomLightHead;
  if (head.hash !== lightHash(b)) return false;
  const at = packCharts(b.cells, ROOM_LIGHT[b.id]?.texel ?? head.texel, !!head.thin); if (!at || at.H !== head.h) return false;
  const d = new Uint8Array(buf, 4 + n); let o = 0;
  const T = head.w * head.h, lm: Lightmap = { w: head.w, h: head.h, texel: head.texel, rgbm: d.slice(0, T * 4), win: d.slice(T * 4, T * 8) }; o = T * 8;
  for (const m of litMeshes(b)) for (let v = 0; v < m.light.length; v += 4, o += 5) decode(d, o, m.light, v);
  for (const q of head.vols) {
    const N = q.dims[0] * q.dims[1] * q.dims[2], data = new Float32Array(N * 4); for (let i = 0; i < N; i++, o += 5) decode(d, o, data, i * 4);
    b.cells[q.cell].irradiance = { origin: q.origin, cell: q.step, dims: q.dims, data, traced: true };
  }
  if (o + head.vols.reduce((s, q) => s + q.dims[0] * q.dims[1] * q.dims[2] * 8, 0) <= d.length) for (const q of head.vols) { const n8 = q.dims[0] * q.dims[1] * q.dims[2] * 8; b.cells[q.cell].irradiance!.dirs = new Int8Array(d.slice(o, o + n8).buffer); o += n8; }
  head.cards.forEach(([shade, sky], i) => { const a = b.art[i]; if (a && !/litsign/.test(a.art ?? '')) { a.shade = Math.min(1.3, Math.max(0.03, shade)); a.sky = sky; } });
  b.lightmap = lm; return true;
}

/** Lamp colors as the eye (or a film balanced for the room) sees them. The kit's authored bulb colors are the raw 2700 K hue; on cream
 *  walls that is one orange wash. A camera set for the room keeps about half of it, so white paper reads white and a shade still glows. */
export function balanced(c: [number, number, number]): [number, number, number] {
  const [r, g, b] = c; if (!(r >= g && g >= b) || g < 0.55) return c;   // neon, signs and tubes keep their color
  return [r, r - (r - g) * 0.5, r - (r - b) * 0.5];
}
