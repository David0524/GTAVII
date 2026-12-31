/** npx tsx tools/engine/shopGrid.mts [area]: content/lights/<area>.json -> public/data/lights/<area>.bin, the lists by cell that src/render/own/shopLight.ts reads. Houses standing between count */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat'; import { CHUNK_SIZE as C } from '../../src/shared/geo'; import { heightAt, setTerrainData } from '../../src/shared/terrain';
import { buildRectLists, luminance, type Rect, type V3 } from '../../src/render/own/areaLight'; import { packShops } from '../../src/render/own/shopFile';
const t = fs.readFileSync('public/data/terrain.bin'); setTerrainData(t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer);
const BEHIND_GLASS = new Set(['shop_window', 'window_neon']);
/** a neon word in a window is some 3 m of tube, about 750 lm; the list gives nearly 2,000. An estimate against an estimate */
const NEON = 0.4;
/** the night's white balance, about 5000 K (what the street lamps' color in lampLight.ts already has in it): the inverse of a 5000 K black body, red 1. Signs keep the color they are drawn in */
const WHITE = [1, 1.22, 1.54];
interface Light { id: string; kind: string; shape: string; on: string; closes?: string | null; after_closing?: number; position: V3; half_width: V3; half_height: V3; normal: V3; rgb: V3; luminance_cd_m2: number }
for (const area of process.argv[2] ? [process.argv[2]] : ['blocks_south', 'blocks_north', 'w42nd', 'times_square']) {
  const t0 = Date.now(), d = JSON.parse(fs.readFileSync(`content/lights/${area}.json`, 'utf8')) as { lights: Light[]; box_x0_x1_z0_z1: number[] };
  const rects: Rect[] = d.lights.filter((l) => l.shape === 'rectangle' && l.luminance_cd_m2 > 0).map((l) => ({ id: l.id, p: l.position, u: l.half_width, v: l.half_height, n: l.normal, on: l.on, ...(l.closes ? { closes: (+l.closes.slice(0, 2) * 60 + +l.closes.slice(3) + 720) % 1440, after: l.after_closing ?? 0 } : {}), hood: BEHIND_GLASS.has(l.kind) ? 0.95 : 0.4 /* a box or tube on a wall under a cornice: an estimate */, rgb: ((c) => c.map((v) => (v * l.luminance_cd_m2 * (l.kind === 'window_neon' ? NEON : 1)) / luminance(c)) as unknown as V3)(BEHIND_GLASS.has(l.kind) && l.kind === 'shop_window' ? (l.rgb.map((v, k) => v * WHITE[k]) as unknown as V3) : l.rgb) }));
  // the houses' outlines as walls with a height, sorted into 8 m squares; a ray walks the squares it crosses
  const W: number[][] = [], squares = new Map<string, number[]>(), S = 8, [x0, x1, z0, z1] = d.box_x0_x1_z0_z1;
  for (let i = Math.floor((x0 - 100) / C); i <= Math.floor((x1 + 100) / C); i++) for (let j = Math.floor((z0 - 100) / C); j <= Math.floor((z1 + 100) / C); j++) { const f = `public/data/chunks/${i}_${j}.bin`; if (!fs.existsSync(f)) continue; const q = fs.readFileSync(f), c = readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer);
    for (const h of c.buildings) { if (h.minHeight) continue; const r = h.rings[0], n = r.length / 2, p = Array.from({ length: n }, (_, k) => [r[2 * k] + (i + 0.5) * C, r[2 * k + 1] + (j + 0.5) * C]), top = Math.min(...p.map(([x, z]) => heightAt(x, z))) + h.height;
      p.forEach((a, k) => { const b = p[(k + 1) % n], id = W.push([a[0], a[1], b[0], b[1], top]) - 1, steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) + 1, seen = new Set<string>(); for (let s = 0; s <= steps; s++) { const x = a[0] + ((b[0] - a[0]) * s) / steps, z = a[1] + ((b[1] - a[1]) * s) / steps; seen.add(`${Math.floor(x / S)},${Math.floor(z / S)}`); } for (const key of seen) (squares.get(key) ?? squares.set(key, []).get(key)!).push(id); }); } }
  const byLight = new Map(rects.map((r) => [r.p, r.n]));
  const sees = (from: V3, to: V3) => { // from half a metre before the light: drawn fronts stand up to that far before the outline or behind it
    const n = byLight.get(from)!, ax = from[0] + n[0] * 0.5, ay = from[1], az = from[2] + n[2] * 0.5, dx = to[0] - ax, dz = to[2] - az, steps = Math.ceil(Math.hypot(dx, dz) / 2); let last = '';
    for (let s = 0; s <= steps; s++) { const key = `${Math.floor((ax + (dx * s) / steps) / S)},${Math.floor((az + (dz * s) / steps) / S)}`; if (key === last) continue; last = key;
      for (const id of squares.get(key) ?? []) { const [bx, bz, cx, cz, top] = W[id], ex = cx - bx, ez = cz - bz, q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const k = ((bx - ax) * ez - (bz - az) * ex) / q, m = ((bx - ax) * dz - (bz - az) * dx) / q; if (k > 0 && k < 1 && m >= 0 && m <= 1 && ay + (to[1] - ay) * k < top) return false; } }
    return true; };
  const g = buildRectLists(rects, { ground: heightAt, least: 0.05, sees }), out = packShops(g, rects);
  fs.mkdirSync('public/data/lights', { recursive: true }); fs.writeFileSync(`public/data/lights/${area}.bin`, new Uint8Array(out));
  let lit = 0, full = 0; for (let c = 0; c < g.nx * g.nz; c++) { const n = g.start[c + 1] - g.start[c]; if (n) lit++; if (n > 6) full++; }
  console.log(area, rects.length, 'rectangles,', W.length, 'walls,', g.nx * g.nz, 'cells,', lit, 'lit,', full, 'with more than six,', rects.filter((r) => r.closes !== undefined).length, 'lights close,', (out.byteLength / 1024).toFixed(0), 'KB,', Date.now() - t0, 'ms');
}
