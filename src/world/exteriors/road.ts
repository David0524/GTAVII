/**
 * Road dressing for the slice (pure data): the street surface stops being "one huge flat plane".
 *   gutter   a grime band along every kerb (dark at the kerb, fading out over 0.7 m), the 1974 gutter of litter and run-off
 *   patch    cold-patch asphalt: rectangles a shade off the road, some darker (new), some grey (old), ragged edges
 *   trench   long thin utility-cut patches (Con Ed steam, water mains)
 *   tram     the Broadway streetcar scars: the tracks went in the 1940s, the paved-over rail lines still show as two
 *            pairs of light grey strips with broken edges
 *   manhole  cast-iron covers (0.76 m), raised 1 cm, a waffle pattern in the shader, every ~25 m near the crown
 * Geometry is draped on the terrain with `hf` (road height), lifted 12 mm, subdivided every 2 m so it follows the
 * 15 m-smoothed relief. All decal kinds are one material each (roadgrime, roadpatch, manhole): ~3 draws for the slice.
 */
import { Kit, frame } from './kit';

export interface Street { n: string; w: number; p: number[] }
export type HeightFn = (x: number, z: number) => number;

export function buildRoadDressing(streets: Street[], hf: HeightFn, bbox: [number, number, number, number], seed = 23): Kit {
  const k = new Kit();
  let r = seed >>> 0;
  const rand = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return r / 4294967296; };
  const [bx0, bx1, bz0, bz1] = bbox;
  const inBox = (x: number, z: number) => x > bx0 && x < bx1 && z > bz0 && z < bz1;
  const LIFT = 0.012;
  /** a draped ribbon along a segment: from s0 to s1 (m along), across o0..o1 (m, + = left of travel); rgb per vertex */
  const ribbon = (mat: 'roadgrime' | 'roadpatch', ax: number, az: number, tx: number, tz: number, s0: number, s1: number, o0: number, o1: number, rgb: [number, number, number], uvAcross: [number, number] = [0, 1]) => {
    const nx = -tz, nz = tx, N = Math.max(1, Math.ceil((s1 - s0) / 2));
    const pt = (s: number, o: number): [number, number, number] => { const x = ax + tx * s + nx * o, z = az + tz * s + nz * o; return [x, hf(x, z) + LIFT, z]; };
    k.rgb = rgb;
    for (let i = 0; i < N; i++) {
      const sa = s0 + ((s1 - s0) * i) / N, sb = s0 + ((s1 - s0) * (i + 1)) / N;
      const P = [pt(sa, o0), pt(sb, o0), pt(sb, o1), pt(sa, o1)];
      k.uvMap = null;
      // worldPoly takes world points; uv = (metres along, 0..1 across) for the shaders
      k.worldPoly(mat, P, [0, 1, 0]);
      const b = (k as unknown as { bufs: Map<string, { uv: number[]; c: number[] }> }).bufs.get(mat)!;
      const uvs = b.uv; const n0 = uvs.length - 8;
      uvs[n0] = sa; uvs[n0 + 1] = uvAcross[0]; uvs[n0 + 2] = sb; uvs[n0 + 3] = uvAcross[0]; uvs[n0 + 4] = sb; uvs[n0 + 5] = uvAcross[1]; uvs[n0 + 6] = sa; uvs[n0 + 7] = uvAcross[1];
      const cs = b.c; for (let q = 0; q < 4; q++) cs.splice(cs.length - 12 + q * 3, 3, ...rgb);
    }
    k.rgb = null;
  };
  for (const st of streets) {
    const P = st.p, half = st.w / 2;
    for (let i = 2; i < P.length; i += 2) {
      const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1];
      if (!inBox(ax, az) && !inBox(bx, bz)) continue;
      const L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      // gutters both sides: uv.y 0 at the kerb → 1 out in the lane
      ribbon('roadgrime', ax, az, tx, tz, 0, L, half - 0.02, half - 0.75, [0.9, 0, 0], [0, 1]);
      ribbon('roadgrime', ax, az, tx, tz, 0, L, -half + 0.02, -half + 0.75, [0.9, 0, 0], [0, 1]);
      // cold patches: fewer, clustered in the wheel paths (lane centre ± 0.9 m), sizes from pothole fills to long repairs
      for (let s = rand() * 12; s < L - 2; s += 7 + rand() * 22) {
        const len = 0.5 + Math.pow(rand(), 2) * 4.5, wd = 0.4 + Math.pow(rand(), 1.5) * 1.6;
        const lane = (rand() < 0.5 ? -1 : 1) * half / 2, wheel = (rand() < 0.5 ? -1 : 1) * 0.9;
        const o = Math.max(-half + 0.8 + wd / 2, Math.min(half - 0.8 - wd / 2, lane + wheel + (rand() - 0.5) * 0.6));
        const tone = rand() < 0.6 ? [0.55 + rand() * 0.25, rand(), 0] : [1.05 + rand() * 0.3, rand(), 0]; // r = brightness vs road (fresh dark / old grey), g = seed
        ribbon('roadpatch', ax, az, tx, tz, s, Math.min(L, s + len), o - wd / 2, o + wd / 2, tone as [number, number, number]);
      }
      // a utility trench now and then, along the lane
      if (rand() < 0.5 && L > 20) { const s = rand() * (L - 15), o = (rand() * 2 - 1) * (half - 2); ribbon('roadpatch', ax, az, tx, tz, s, s + 8 + rand() * 12, o - 0.45, o + 0.45, [0.75, rand(), 0]); }
      // crack-seal lines: thin tar ribbons wandering along the lanes (random walk across, 1974 maintenance)
      for (let c = 0; c < Math.floor(L / 12); c++) {
        let o = (rand() * 2 - 1) * (half - 1.5), s = rand() * (L - 8); const end = Math.min(L, s + 4 + rand() * 10);
        while (s < end) { const step = 0.8 + rand() * 1.2, o2 = Math.max(-half + 1, Math.min(half - 1, o + (rand() * 2 - 1) * 0.35)); ribbon('roadgrime', ax, az, tx, tz, s, Math.min(end, s + step), (o + o2) / 2 - 0.03, (o + o2) / 2 + 0.03, [1.6, 0, 0], [0.5, 0.5]); s += step; o = o2; }
      }
      // oil-stain band down each lane centre (drips from idling cars and cabs): faint, ~1.1 m wide, both halves from the centre out
      for (const lc of [-half / 2, half / 2]) { ribbon('roadgrime', ax, az, tx, tz, 0, L, lc, lc + 0.55, [0.45, 0, 0], [0, 1]); ribbon('roadgrime', ax, az, tx, tz, 0, L, lc, lc - 0.55, [0.45, 0, 0], [0, 1]); }
      // litter in the gutters: paper scraps, a few per 10 m, bright patches (tone > 1)
      for (const sd of [1, -1]) for (let s = rand() * 4; s < L; s += 1.5 + rand() * 5) {
        const o = sd * (half - 0.15 - rand() * 0.5), w = 0.12 + rand() * 0.25;
        ribbon('roadpatch', ax, az, tx, tz, s, s + w, o - w / 2, o + w / 2, [5 + rand() * 3, rand(), 0]);
      }
      // manholes near the crown
      for (let s = 5 + rand() * 10; s < L - 1; s += 18 + rand() * 14) {
        const o = (rand() * 2 - 1) * 2.2, cx = ax + tx * s - tz * o, cz = az + tz * s + tx * o, R = 0.38, n = 14;
        const ring: [number, number, number][] = [];
        for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; const x = cx + Math.cos(a) * R, z = cz - Math.sin(a) * R; ring.push([x, hf(x, z) + LIFT + 0.008, z]); }
        k.rgb = [0.5 + rand() * 0.5, 0, 0]; k.worldPoly('manhole', ring, [0, 1, 0]); k.rgb = null;
        const b = (k as unknown as { bufs: Map<string, { uv: number[] }> }).bufs.get('manhole')!;
        for (let j = 0; j < n; j++) { b.uv[b.uv.length - 2 * n + 2 * j] = (ring[j][0] - cx) / R; b.uv[b.uv.length - 2 * n + 2 * j + 1] = (ring[j][2] - cz) / R; }
      }
      // Broadway: the paved-over streetcar tracks (two tracks, rails 1.435 m apart, track centres ±1.6 m)
      if (st.n === 'Broadway') for (const tc of [-1.6, 1.6]) for (const rail of [-0.72, 0.72]) {
        const o = tc + rail;
        for (let s = 0; s < L; ) { const len = 1.5 + rand() * 6; if (rand() < 0.55) ribbon('roadpatch', ax, az, tx, tz, s, Math.min(L, s + len), o - 0.08 - rand() * 0.06, o + 0.08 + rand() * 0.06, [1.12 + rand() * 0.12, rand(), 1]); s += len + 0.5 + rand() * 5; }
      }
    }
  }
  void frame;
  return k;
}

/**
 * Sidewalk dressing: one 'walkgrime' film over each sidewalk strip (5 ft flag joints, gum spots, blotchy stains, kerb
 * wear at the edge, all procedural in the shader from metre uvs) and diamond-plate cellar/vault doors near the building
 * line. Sidewalk top = road + kerb (0.15 m). Strip: from the kerb line out `walk` m (default 3.6).
 */
export function buildSidewalkDressing(streets: Street[], hf: HeightFn, bbox: [number, number, number, number], seed = 41, walk = 3.6, kerb = 0.15): Kit {
  const k = new Kit();
  let r = seed >>> 0;
  const rand = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return r / 4294967296; };
  const [bx0, bx1, bz0, bz1] = bbox, LIFT = kerb + 0.01;
  const inBox = (x: number, z: number) => x > bx0 && x < bx1 && z > bz0 && z < bz1;
  for (const st of streets) {
    const P = st.p, half = st.w / 2;
    for (let i = 2; i < P.length; i += 2) {
      const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1];
      if (!inBox(ax, az) && !inBox(bx, bz)) continue;
      const L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
      for (const side of [1, -1]) {
        const o0 = side * (half + 0.02), o1 = side * (half + walk), N = Math.max(1, Math.ceil(L / 2));
        const pt = (s: number, o: number): [number, number, number] => { const x = ax + tx * s + nx * o, z = az + tz * s + nz * o; return [x, hf(x, z) + LIFT, z]; };
        for (let j = 0; j < N; j++) {
          const sa = (L * j) / N, sb = (L * (j + 1)) / N;
          const Q = side > 0 ? [pt(sa, o0), pt(sb, o0), pt(sb, o1), pt(sa, o1)] : [pt(sb, o0), pt(sa, o0), pt(sa, o1), pt(sb, o1)];
          k.rgb = [1, rand(), 0]; k.worldPoly('walkgrime', Q, [0, 1, 0]); k.rgb = null;
          // uv: metres along (absolute, so joints line up), metres out from the kerb
          const b = (k as unknown as { bufs: Map<string, { uv: number[] }> }).bufs.get('walkgrime')!, u = b.uv, n0 = u.length - 8;
          const along = (s: number) => s + (Math.abs(ax) + Math.abs(az)) % 1.524;
          const pairs = side > 0 ? [[sa, 0], [sb, 0], [sb, walk], [sa, walk]] : [[sb, 0], [sa, 0], [sa, walk], [sb, walk]];
          pairs.forEach(([s0, o], q) => { u[n0 + 2 * q] = along(s0); u[n0 + 2 * q + 1] = o; });
        }
        // vault doors (diamond plate) near the building line, every ~20–35 m
        for (let s = 6 + rand() * 12; s < L - 3; s += 20 + rand() * 15) {
          const w = 1.1 + rand() * 0.5, d = 1.3 + rand() * 0.6, oc = side * (half + walk - d / 2 - 0.2);
          const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, o]) => pt(s + a, oc + o * side));
          k.rgb = [0.8, 1, 0]; k.worldPoly('vault', side > 0 ? c : [c[1], c[0], c[3], c[2]], [0, 1, 0]); k.rgb = null;
          const b = (k as unknown as { bufs: Map<string, { uv: number[] }> }).bufs.get('vault')!, u = b.uv, n0 = u.length - 8;
          [[0, 0], [w, 0], [w, d], [0, d]].forEach(([x, y], q) => { u[n0 + 2 * q] = x; u[n0 + 2 * q + 1] = y; });
        }
      }
    }
  }
  return k;
}
