/**
 * Light from glowing rectangles: shop windows and signs (docs/engine/STEP2.md). Pure, no three; tests/areaLight.test.ts.
 *
 * What a matt surface gets from an evenly glowing polygon has an exact formula, one term an edge (Lambert, 1760; clipped at the surface's own horizon).
 * A rectangle shines on its normal's side only, which also keeps it out of the house behind it.
 */
export type V3 = readonly [number, number, number];
export interface Rect { /** middle, half sides, unit normal (the side it shines to) */ p: V3; u: V3; v: V3; n: V3; /** cd/m2, linear color */ rgb: V3; /** 0..1: how much less it gives steeply upward. A shop window is an opening: from above one sees the floor and the awning, not the lit wall */ hood?: number; /** when it is on */ on?: string; id?: string; /** minutes after noon when the shop turns its lights down (none: it does not), and the share that burns on */ closes?: number; after?: number }
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V3) => Math.sqrt(dot(a, a));
export const luminance = (c: V3) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** what is left of a hooded light toward a point `up` over its middle, `far` away: all at eye level and below, 1 - hood from about 20 degrees up on: awnings, and the wall the window sits back in */
export const hooded = (hood: number, up: number, far: number) => { const t = Math.min(1, Math.max(0, up / Math.max(far, 1e-3) / 0.35)); return 1 - hood * t * t * (3 - 2 * t); };
/** lux at `p` on a surface with unit normal `n` for a rectangle of 1 cd/m2 */
export function rectLux(r: Rect, p: V3, n: V3): number {
  if (dot(sub(p, r.p), r.n) <= 1e-4) return 0; // beside or behind it
  const corner = (a: number, b: number): V3 => [0, 1, 2].map((k) => r.p[k] + a * r.u[k] + b * r.v[k] - p[k]) as unknown as V3;
  // what lies below the surface's horizon is cut away
  const all = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], q: V3[] = [];
  for (let k = 0; k < 4; k++) { const a = all[k], b = all[(k + 1) % 4], da = dot(a, n), db = dot(b, n); if (da > 0) q.push(a); if (da > 0 !== db > 0) { const t = da / (da - db); q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
  if (q.length < 3) return 0; let sum = 0;
  for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length], c = cross(a, b), s = len(c); if (s > 1e-12) sum += (Math.atan2(s, dot(a, b)) * dot(c, n)) / s; }
  return (Math.abs(sum) / 2) * (r.hood ? hooded(r.hood, p[1] - r.p[1], len(sub(p, r.p))) : 1);
}

/** the same from afar, where the rectangle is as good as a point (under 1% off from eight times its half size on): only to fill the lists quickly */
function quickLux(r: Rect, area: number, size2: number, p: V3, n: V3): number {
  const x = r.p[0] - p[0], y = r.p[1] - p[1], z = r.p[2] - p[2], d2 = x * x + y * y + z * z, a = x * n[0] + y * n[1] + z * n[2];
  if (d2 < 64 * size2 || a * a < 4 * size2) return rectLux(r, p, n); // near, or cut by the horizon
  const b = -(x * r.n[0] + y * r.n[1] + z * r.n[2]); return a > 0 && b > 0 ? ((a * b * area) / (d2 * d2)) * (r.hood ? hooded(r.hood, -y, Math.sqrt(d2)) : 1) : 0;
}

export const RECT_CELL = 4, RECT_SLOTS = 6;
/** The rest's directions: a surface takes from the three it faces, weighted by the square of its normal */
export const REST_AXES: readonly V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const HEAD = 1.6;
/** the rest is kept at two heights over the ground, and falls off between and above them: with one, the twelfth floor was as bright as the first */
export const REST_HIGH = 24, REST_SIZE = 144;
export interface RectGrid {
  ox: number; oz: number; nx: number; nz: number;
  /** RECT_SLOTS indices a cell, strongest first, -1 empty */ cells: Int16Array;
  /** rgb lux of what found no slot: a cell, low then high, one of its four corners (x then z), one of six directions. Every cell keeps its own corners: its slots differ from its neighbor's, so its rest does too, and only the sum is the same on the border */
  rest: Float32Array;
  /** height of the ground in the cell's middle */ y: Float32Array;
}
/** Per cell every rectangle that reaches it and can be seen there, with the most it gives (lux, as bright as it gets). Worked out beforehand: this is where the houses come in */
export interface RectLists { ox: number; oz: number; nx: number; nz: number; /** nx x nz + 1 places in the two below */ start: Uint32Array; ids: Uint16Array; most: Float32Array }
export interface GridOptions { ground?: (x: number, z: number) => number; /** no light is followed further than this, m */ reach?: number; /** lux below which a light is dropped */ least?: number; /** false when houses stand between */ sees?: (from: V3, to: V3) => boolean }

/** For every 4 m cell the rectangles that really give it light, judged at nine points on the ground and at head height */
export function buildRectLists(rects: readonly Rect[], { ground = () => 0, reach = 80, least = 0.01, sees }: GridOptions = {}): RectLists {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const r of rects) { x0 = Math.min(x0, r.p[0]); x1 = Math.max(x1, r.p[0]); z0 = Math.min(z0, r.p[2]); z1 = Math.max(z1, r.p[2]); }
  if (!rects.length) x0 = z0 = x1 = z1 = 0;
  const C = RECT_CELL, ox = Math.floor((x0 - reach) / C) * C, oz = Math.floor((z0 - reach) / C) * C, nx = Math.ceil((x1 + reach - ox) / C), nz = Math.ceil((z1 + reach - oz) / C);
  const UP = REST_AXES[2], found: { i: number; s: number }[][] = Array.from({ length: nx * nz }, () => []);
  const areas = rects.map((r) => 4 * len(r.u) * len(r.v)), sizes = rects.map((r) => dot(r.u, r.u) + dot(r.v, r.v));
  rects.forEach((r, i) => {
    const L = luminance(r.rgb), area = areas[i], size2 = sizes[i], far = Math.min(reach, Math.sqrt((L * area) / least)); // from afar: cd over distance squared
    const i0 = Math.max(0, Math.floor((r.p[0] - far - ox) / C)), i1 = Math.min(nx - 1, Math.floor((r.p[0] + far - ox) / C)), j0 = Math.max(0, Math.floor((r.p[2] - far - oz) / C)), j1 = Math.min(nz - 1, Math.floor((r.p[2] + far - oz) / C));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      let s = 0;
      for (const a of [0.05, 0.5, 0.95]) for (const b of [0.05, 0.5, 0.95]) {
        const x = ox + (k + a) * C, z = oz + (j + b) * C, y = ground(x, z), head: V3 = [x, y + HEAD, z], to = sub(r.p, head), l = Math.hypot(to[0], to[2]) || 1;
        const here = Math.max(quickLux(r, area, size2, [x, y + 0.02, z], UP), quickLux(r, area, size2, head, [to[0] / l, 0, to[2] / l])) * L;
        if (here > s && here > least && (!sees || sees(r.p, head))) s = here;
      }
      if (s > least) found[j * nx + k].push({ i, s });
    }
  });
  const start = new Uint32Array(nx * nz + 1), all = found.flatMap((l, c) => { start[c + 1] = start[c] + l.length; return l; });
  return { ox, oz, nx, nz, start, ids: Uint16Array.from(all, (q) => q.i), most: Float32Array.from(all, (q) => q.s) };
}

/** Fills one cell for the lights as they burn now: `level` 0..1 a rectangle, `rects` at full. `slots`: RECT_SLOTS ids, -1 none; `rest`: REST_SIZE numbers. False when nothing is left over for `rest` */
export function cellFiller(L: RectLists, rects: readonly Rect[], ground: (x: number, z: number) => number) {
  const areas = rects.map((r) => 4 * len(r.u) * len(r.v)), sizes = rects.map((r) => dot(r.u, r.u) + dot(r.v, r.v)), C = RECT_CELL, ids: number[] = [], s: number[] = [];
  return (c: number, level: ArrayLike<number>, slots: Int16Array, rest: Float32Array): boolean => {
    slots.fill(-1); ids.length = s.length = 0;
    for (let k = L.start[c]; k < L.start[c + 1]; k++) { const v = L.most[k] * level[L.ids[k]]; if (v > 1e-3) { let at = ids.length; while (at > 0 && s[at - 1] < v) at--; ids.splice(at, 0, L.ids[k]); s.splice(at, 0, v); } }
    for (let k = 0; k < Math.min(RECT_SLOTS, ids.length); k++) slots[k] = ids[k];
    if (ids.length <= RECT_SLOTS) return false; rest.fill(0); let any = false;
    for (let high = 0; high < 2; high++) for (let corner = 0; corner < 4; corner++) { const x = L.ox + ((c % L.nx) + (corner & 1)) * C, z = L.oz + (Math.floor(c / L.nx) + (corner >> 1)) * C, y = ground(x, z);
      for (let d = 0; d < 6; d++) { const at: V3 = [x, y + (high ? REST_HIGH : d === 2 ? 0.02 : HEAD), z], o = high * 72 + corner * 18 + d * 3;
        for (let k = RECT_SLOTS; k < ids.length; k++) { const q = ids[k], r = rects[q], f = quickLux(r, areas[q], sizes[q], at, REST_AXES[d]) * level[q]; if (f > 0) { any = true; for (let e = 0; e < 3; e++) rest[o + e] += f * r.rgb[e]; } } } }
    return any;
  };
}

/** all cells at once, everything lit: for tests and tools */
export function buildRectGrid(rects: readonly Rect[], o: GridOptions = {}): RectGrid {
  const L = buildRectLists(rects, o), n = L.nx * L.nz, cells = new Int16Array(n * RECT_SLOTS), rest = new Float32Array(n * REST_SIZE), y = new Float32Array(n), G = o.ground ?? (() => 0), fill = cellFiller(L, rects, o.ground ?? (() => 0)), on = new Float32Array(rects.length).fill(1);
  for (let c = 0; c < n; c++) fill(c, on, cells.subarray(c * RECT_SLOTS, (c + 1) * RECT_SLOTS), rest.subarray(c * REST_SIZE, (c + 1) * REST_SIZE)); for (let c = 0; c < n; c++) y[c] = G(L.ox + ((c % L.nx) + 0.5) * RECT_CELL, L.oz + (Math.floor(c / L.nx) + 0.5) * RECT_CELL);
  return { ox: L.ox, oz: L.oz, nx: L.nx, nz: L.nz, cells, rest, y };
}

/** where a height stands between the two the rest is kept at: 0 low, 1 high, more above */
export const restRise = (h: number) => Math.max(0, Math.log((Math.max(h, 0) + 4) / (HEAD + 4)) / Math.log((REST_HIGH + 4) / (HEAD + 4)));
/** rgb lux at a point, the way the shader adds it up */
export function gridLux(g: RectGrid, rects: readonly Rect[], p: V3, n: V3, /** how much of a strong light people and cars leave: blockGrid.ts */ open?: (r: Rect) => number): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0], fx = (p[0] - g.ox) / RECT_CELL, fz = (p[2] - g.oz) / RECT_CELL, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) return out;
  const c = j * g.nx + i, a = fx - i, b = fz - j;
  for (let k = 0; k < RECT_SLOTS; k++) { const q = g.cells[c * RECT_SLOTS + k]; if (q < 0) break; const f = rectLux(rects[q], p, n) * (open ? open(rects[q]) : 1); for (let e = 0; e < 3; e++) out[e] += f * rects[q].rgb[e]; }
  const rise = restRise(p[1] - g.y[c]);
  for (let axis = 0; axis < 3; axis++) for (let e = 0; e < 3; e++) { const v = [0, 0]; for (let high = 0; high < 2; high++) for (let corner = 0; corner < 4; corner++) v[high] += (corner & 1 ? a : 1 - a) * (corner >> 1 ? b : 1 - b) * g.rest[c * REST_SIZE + high * 72 + corner * 18 + (axis * 2 + (n[axis] < 0 ? 1 : 0)) * 3 + e];
    out[e] += n[axis] * n[axis] * (rise < 1 ? v[0] + (v[1] - v[0]) * rise : v[1] * Math.min(1, v[1] / Math.max(v[0], 1e-6)) ** (rise - 1)); }
  return out;
}
