/**
 * New York roof water tanks for the per-chunk props mesh (pure data: runs in the chunk worker).
 *
 * Sizes: the ordinary domestic tank is 10 to 12 ft (3.0 to 3.7 m) in both diameter and height and holds about
 * 10,000 gallons, cedar banded with steel under a conical plywood roof (JLC, "Watering Manhattan", with Andrew
 * Rosenwach: https://www.jlconline.com/how-to/watering-manhattan_o/). A 12 x 12 ft cylinder is 10,150 US gallons.
 * We use 9 to 14 ft (2.7 to 4.3 m). Hoops sit closer together toward the bottom, where the water pressure is highest.
 */
type RGB = [number, number, number];
/** Where triangles go (props.ts's Geo): position, normal and linear color per vertex, plus the index. */
export interface TankSink { p: number[]; n: number[]; c: number[]; idx: number[] }
/** 0: roofs under NEAR_ROOF m, looked at from the street; 1: the usual roof; 2: roofs over FAR_ROOF m. */
export type TankDetail = 0 | 1 | 2;
export interface TankSpec { x: number; z: number; r: number; h: number; leg: number; ux: number; uz: number; seed: number; detail: TankDetail }
/** The stair bulkhead: an axis-aligned box, half size h. */
export interface Bulkhead { x: number; z: number; h: number }
export interface TankSite {
  id: number; floors: number; height: number; area: number;
  /** the roof outline, then its courtyards (x, z pairs) */
  rings: ArrayLike<number>[];
  /** where the first tank would like to stand */
  x: number; z: number;
  bulkhead: Bulkhead | null;
  /** outlines of building parts that rise above this roof */
  taller: ArrayLike<number>[];
}
export const NEAR_ROOF = 22, FAR_ROOF = 45;
/** Clear space in m from the tank's stand to the roof edge, to the bulkhead or a taller part, and between tanks. */
export const EDGE_CLEAR = 0.6, BODY_CLEAR = 0.7, TANK_CLEAR = 0.6;
/** Farthest reach of a tank from its axis, in tank radii: the corners of the steel platform. */
export const REACH = 1.24;
const FT = 0.3048, PLATFORM = REACH / Math.SQRT2, LEG = 0.74, EAVE = 1.07;
const DIAMETERS = [9, 10, 11, 12, 13, 14]; // ft

const rand = (seed: number, k: number) => { let h = Math.imul(seed ^ (k * 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/** Signed distance from a point to a ring: positive inside. */
export function ringDepth(x: number, z: number, r: ArrayLike<number>) {
  let inside = false, d2 = Infinity;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const ax = r[j], az = r[j + 1], bx = r[i], bz = r[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if ((az > z) !== (bz > z) && x < (dx * (z - az)) / dz + ax) inside = !inside;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, ex = x - ax - dx * t, ez = z - az - dz * t;
    d2 = Math.min(d2, ex * ex + ez * ez);
  }
  return inside ? Math.sqrt(d2) : -Math.sqrt(d2);
}

/** Room round a point in m (the radius of the largest stand that fits there); negative where none can stand. */
function room(s: TankSite, x: number, z: number, placed: TankSpec[]) {
  let m = ringDepth(x, z, s.rings[0]) - EDGE_CLEAR;
  for (let i = 1; i < s.rings.length && m > 0; i++) m = Math.min(m, -ringDepth(x, z, s.rings[i]) - EDGE_CLEAR);
  for (const t of s.taller) if (m > 0) m = Math.min(m, -ringDepth(x, z, t) - BODY_CLEAR);
  if (s.bulkhead) { const b = s.bulkhead; m = Math.min(m, Math.hypot(Math.max(0, Math.abs(x - b.x) - b.h), Math.max(0, Math.abs(z - b.z) - b.h)) - BODY_CLEAR); }
  for (const t of placed) m = Math.min(m, Math.hypot(x - t.x, z - t.z) - t.r * REACH - TANK_CLEAR);
  return m;
}

/** The tanks of one roof: size by the floor area they serve, each at the nearest clear spot; a roof with no room for the smallest gets none. */
export function placeTanks(s: TankSite): TankSpec[] {
  const o = s.rings[0], out: TankSpec[] = [];
  let best = 0, ux = 1, uz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) { // the stand squares up with the longest wall
    const dx = o[i] - o[j], dz = o[i + 1] - o[j + 1], l = Math.hypot(dx, dz);
    if (l > best) { best = l; ux = dx / l; uz = dz / l; }
    x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); z0 = Math.min(z0, o[i + 1]); z1 = Math.max(z1, o[i + 1]);
  }
  const count = s.area > 2600 ? 3 : s.area > 1200 || (s.area > 800 && rand(s.id, 11) < 0.35) ? 2 : 1;
  const gross = (s.area * s.floors) / count;
  const want = Math.max(0, Math.min(5, (gross < 1600 ? 0 : gross < 3000 ? 1 : gross < 5500 ? 2 : gross < 10000 ? 3 : gross < 16000 ? 4 : 5) + (rand(s.id, 7) < 0.25 ? -1 : 0)));
  const ratio = 0.92 + rand(s.id, 9) * 0.13, leg = 2.3 + rand(s.id, 8) * 1.7, detail: TankDetail = s.height < NEAR_ROOF ? 0 : s.height > FAR_ROOF ? 2 : 1;
  for (let k = 0; k < count; k++) {
    const first = out[0], step = first ? 2 * first.r * REACH + TANK_CLEAR + 0.3 : 0, side = k === 2 ? -1 : 1;
    const wx = first ? first.x + ux * step * side : s.x, wz = first ? first.z + uz * step * side : s.z; // later tanks stand in line with the first
    for (let size = want; size >= 0; size--) {
      const r = (DIAMETERS[size] * FT) / 2, need = r * REACH;
      let bx = wx, bz = wz, bd = room(s, wx, wz, out) >= need ? 0 : Infinity;
      if (bd > 0) {
        const g = Math.max(0.5, Math.sqrt((x1 - x0) * (z1 - z0)) / 48);
        for (let x = x0 + need; x <= x1 - need; x += g) for (let z = z0 + need; z <= z1 - need; z += g) {
          const d = Math.hypot(x - wx, z - wz);
          if (d < bd && (!first || d < step * 2) && room(s, x, z, out) >= need) { bd = d; bx = x; bz = z; }
        }
      }
      if (bd === Infinity) continue;
      out.push({ x: bx, z: bz, r, h: 2 * r * ratio, leg, ux, uz, seed: s.id * 4 + k, detail });
      break;
    }
  }
  return out;
}

const STEEL: RGB = [0.075, 0.066, 0.058], HOOP: RGB = [0.055, 0.042, 0.034], PIPE: RGB = [0.17, 0.165, 0.155];
/** Cedar by age: brown, weathered, silver-grey, and dark and wet. */
const CEDAR: RGB[] = [[0.18, 0.132, 0.095], [0.215, 0.178, 0.14], [0.25, 0.235, 0.212], [0.135, 0.103, 0.08]];
/** Roofs: weathered plywood, tar paper, old shingle. */
const LID: RGB[] = [[0.2, 0.175, 0.145], [0.085, 0.08, 0.077], [0.13, 0.105, 0.085]];

/** Adds one tank standing on a roof at height y0. */
export function addTank(g: TankSink, s: TankSpec, y0: number) {
  const { r, ux, uz } = s, wx = -uz, wz = ux, seg = s.detail === 0 ? 12 : 10, TAU = Math.PI * 2;
  const yb = y0 + s.leg, yt = yb + s.h, wood = CEDAR[Math.min(3, Math.floor(rand(s.seed, 1) * 3.6))], lid = LID[Math.floor(rand(s.seed, 2) * 3)];
  // local axes: a along the longest wall, b square to it, y up from the roof
  const v = (a: number, y: number, b: number, na: number, ny: number, nb: number, c: RGB, k = 1) => {
    g.p.push(s.x + ux * a + wx * b, y, s.z + uz * a + wz * b); g.n.push(ux * na + wx * nb, ny, uz * na + wz * nb); g.c.push(c[0] * k, c[1] * k, c[2] * k);
    return g.p.length / 3 - 1;
  };
  const quad = (a: number, b: number, c: number, d: number) => { g.idx.push(a, b, c, a, c, d); };
  const cos = (i: number) => Math.cos((i / seg) * TAU), sin = (i: number) => Math.sin((i / seg) * TAU);

  // the stand: four legs (three-sided), cross bracing on each side, the platform's edge beams
  const post = (a: number, b: number, w: number, y1: number, c: RGB) => {
    for (let i = 0; i < 3; i++) {
      const t0 = (i / 3) * TAU + 0.5, t1 = ((i + 1) / 3) * TAU + 0.5, tm = (t0 + t1) / 2, na = Math.cos(tm), nb = Math.sin(tm);
      const P = (t: number, y: number) => v(a + Math.cos(t) * w, y, b + Math.sin(t) * w, na, 0, nb, c);
      quad(P(t1, y0 - 0.05), P(t0, y0 - 0.05), P(t0, y1), P(t1, y1));
    }
  };
  const L = r * LEG, E = r * PLATFORM, beam = 0.24, yp = yb - beam;
  for (const [a, b] of [[L, L], [L, -L], [-L, L], [-L, -L]]) post(a, b, 0.12, yp, STEEL);
  if (s.detail < 2) post(r * 0.2, 0, 0.15, yp, PIPE); // the boxed riser
  for (const [na, nb] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const ta = -nb, tb = na; // along this side
    const P = (t: number, y: number, o: number) => v(na * o + ta * t, y, nb * o + tb * t, na, 0, nb, STEEL);
    quad(P(E, yp, E), P(-E, yp, E), P(-E, yb, E), P(E, yb, E));
    const lo = y0 + 0.25, hi = yp - 0.1, h = 0.05, o = L + 0.06;
    quad(P(L, lo - h, o), P(-L, hi - h, o), P(-L, hi + h, o), P(L, lo + h, o));
    if (s.detail < 2) quad(P(L, hi - h, o), P(-L, lo - h, o), P(-L, lo + h, o), P(L, hi + h, o));
  }

  // staves: normals are smooth round the side, the tone changes at every facet; damp and darker at the foot, bleached at the top
  for (let i = 0; i < seg; i++) {
    const tone = 0.8 + rand(s.seed, 20 + i) * 0.4, warm = 0.96 + rand(s.seed, 40 + i) * 0.08, k0 = tone * (0.95 + rand(s.seed, 60 + i) * 0.1), k1 = tone * (0.95 + rand(s.seed, 80 + i) * 0.1);
    const col: RGB = [wood[0] * warm, wood[1], wood[2] / warm], P = (j: number, y: number, k: number) => v(cos(j) * r, y, sin(j) * r, cos(j), 0, sin(j), col, k);
    quad(P(i + 1, yb, k1 * 0.78), P(i, yb, k0 * 0.78), P(i, yt, k0 * 1.1), P(i + 1, yt, k1 * 1.1));
  }
  // the undersides of the tank and of the roof's overhang
  const under = (y: number, rad: number) => {
    const e = g.p.length / 3;
    for (let i = 0; i < seg; i++) v(cos(i) * rad, y, sin(i) * rad, 0, -1, 0, wood, 0.5);
    for (let i = 2; i < seg; i++) g.idx.push(e, e + i - 1, e + i);
  };
  under(yb, r);

  // steel hoops: whole bands on the near tanks; elsewhere one triangle per facet, thick at every other corner
  // (where the lugs are) and thin between them, which reads as the same line from the distances these are seen at
  const hoops = s.detail === 0 ? 6 : s.detail === 1 ? 5 : 4, rh = r + 0.025, hw = s.detail === 0 ? 0.035 : 0.04;
  for (let q = 0; q < hoops; q++) {
    const y = yb + 0.16 + (q / (hoops - 1)) ** 1.45 * (s.h - 0.45);
    for (let i = s.detail === 0 ? 0 : q & 1; i < seg; i += s.detail === 0 ? 1 : 2) {
      const P = (j: number, dy: number) => v(cos(j) * rh, y + dy, sin(j) * rh, cos(j), 0, sin(j), HOOP);
      if (s.detail === 0) { quad(P(i + 1, -hw), P(i, -hw), P(i, hw), P(i + 1, hw)); continue; }
      const lo = P(i, -hw), hi = P(i, hw), next = P(i + 1, -hw), last = P(i - 1, -hw);
      g.idx.push(lo, hi, next, hi, lo, last);
    }
  }

  // the roof: a low cone with a small overhang, closed underneath
  const re = r * EAVE, hc = r * 0.5, nl = Math.hypot(hc, re), nr = hc / nl, ny = re / nl, ye = yt - 0.04;
  for (let i = 0; i < seg; i++) {
    const k = 0.86 + rand(s.seed, 100 + i) * 0.28, m = i + 0.5, P = (j: number) => v(cos(j) * re, ye, sin(j) * re, cos(j) * nr, ny, sin(j) * nr, lid, k);
    g.idx.push(P(i), v(0, ye + hc, 0, cos(m) * nr, ny, sin(m) * nr, lid, k), P(i + 1));
  }
  under(ye, re);

  // the ladder on one side, from the roof to the eave (its rungs are too fine for this mesh)
  if (s.detail < 2) {
    const o = r * EAVE + 0.06, sd = rand(s.seed, 3) < 0.5 ? 1 : -1, P = (t: number, y: number) => v(-t * sd, y, o * sd, 0, 0, sd, STEEL);
    for (const t of [-0.2, 0.2]) quad(P(t + 0.03, y0), P(t - 0.03, y0), P(t - 0.03, yt + 0.25), P(t + 0.03, yt + 0.25));
  }
}
