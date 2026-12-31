/**
 * The street around a point as a reflection panorama, from rays into the city's collision: the real skyline, wall
 * distances, sunlit and shaded sides and the open street ends. What cars reflect is then the street they stand in.
 * No rendering: some 7,000 rays and one 1024x512 float image, both made a slice at a time (generators), so a frame
 * never spends more than about a millisecond on it. Wall colours and windows are made up (rays carry no colour).
 */
export interface StreetHit { d: number; nx: number; ny: number; nz: number }
/** Distance and surface normal along a unit direction, or null for open sky. */
export type StreetRay = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number) => StreetHit | null;
export interface Vec { x: number; y: number; z: number }

export const COLS = 384;
/** Elevations (degrees) sampled per column, bottom up; the skyline is then found between two of them. */
export const ELEV = [2, 7, 13, 20, 28, 37, 47, 58, 70, 81];
const NE = ELEV.length, MAX = 420, SKIP = 4.5, BISECT = 4;
const TAU = Math.PI * 2, RAD = Math.PI / 180;

export interface StreetScan {
  center: Vec;
  /** Skyline elevation per column (radians; 0 = open to the horizon). */
  top: Float32Array;
  /** Horizontal wall distance per column and elevation sample (0 = sky), and the wall's horizontal normal azimuth. */
  dist: Float32Array; norm: Float32Array;
  /** Sunlight on the wall at a third and at four fifths of its height, and on the ground in front of it (0 or 1). */
  sun: Uint8Array;
  /** Building number per column. */
  id: Uint16Array;
  /** The azimuth with the longest open view: along the street. */
  along: number;
}

/** Azimuth of a column's middle. three's equirect: u = atan2(z, x) / 2pi + 0.5. */
export const azimuth = (u: number) => (u - 0.5) * TAU;

export function* scanStreet(ray: StreetRay, center: Vec, sunDir: Vec | null): Generator<void, StreetScan> {
  const top = new Float32Array(COLS), dist = new Float32Array(COLS * NE), norm = new Float32Array(COLS * NE), sun = new Uint8Array(COLS * 3), id = new Uint16Array(COLS);
  const { x: cx, y: cy, z: cz } = center;
  const sees = (x: number, y: number, z: number) => (sunDir && sunDir.y > 0.02 && !ray(x, y, z, sunDir.x, sunDir.y, sunDir.z, MAX) ? 1 : 0);
  for (let c = 0; c < COLS; c++) {
    const a = azimuth((c + 0.5) / COLS), ax = Math.cos(a), az = Math.sin(a);
    // from SKIP metres out: lamp posts and awnings by the car would stand as towers
    const at = (el: number) => {
      const ce = Math.cos(el), se = Math.sin(el), s = SKIP / ce;
      const h = ray(cx + ax * SKIP, cy + se * s, cz + az * SKIP, ax * ce, se, az * ce, MAX);
      return h ? { d: SKIP + h.d * ce, n: Math.atan2(h.nz, h.nx) } : null;
    };
    let hi = -1;
    for (let e = 0; e < NE; e++) { const h = at(ELEV[e] * RAD); if (h) { dist[c * NE + e] = h.d; norm[c * NE + e] = h.n; hi = e; } }
    if (hi >= 0) {
      let lo = ELEV[hi] * RAD, up = (ELEV[hi + 1] ?? 90) * RAD;
      for (let k = 0; k < BISECT; k++) { const m = (lo + up) / 2; if (at(m)) lo = m; else up = m; }
      top[c] = (lo + up) / 2;
      const d = dist[c * NE + hi], n = norm[c * NE + hi], H = d * Math.tan(top[c]), bx = cx + ax * d + Math.cos(n) * 0.3, bz = cz + az * d + Math.sin(n) * 0.3;
      sun[c * 3] = sees(bx, cy + H * 0.33, bz); sun[c * 3 + 1] = sees(bx, cy + H * 0.8, bz);
    }
    const g = Math.min(7, (dist[c * NE] || 60) * 0.6);
    sun[c * 3 + 2] = sees(cx + ax * g, cy, cz + az * g);
    if (c % 8 === 7) yield;
  }
  dropPosts(top, dist, norm);
  // a sign far off is one or two columns wide: the median of five drops it
  const t = Float32Array.from(top);
  for (let c = 0; c < COLS; c++) { const w = [-2, -1, 0, 1, 2].map((k) => t[(c + k + COLS) % COLS]).sort((p, q) => p - q); top[c] = w[2]; }
  // a new building where the roof line or the wall plane steps
  let b = 1, ph = 0, pp = 0, along = 0, far = -1;
  for (let c = 0; c < COLS; c++) {
    let e = NE - 1; while (e > 0 && !dist[c * NE + e]) e--;
    const d = dist[c * NE + e], a = azimuth((c + 0.5) / COLS), h = d * Math.tan(top[c]), p = d * Math.cos(a - norm[c * NE + e]);
    if (Math.abs(h - ph) > Math.max(1.5, h * 0.06) || Math.abs(p - pp) > 1.5) b++;
    id[c] = b; ph = h; pp = p;
    let open = 0; for (let k = -3; k <= 3; k++) open += Math.min(MAX, dist[((c + k + COLS) % COLS) * NE] || MAX);
    if (open > far) { far = open; along = a; }
  }
  return { center: { ...center }, top, dist, norm, sun, id, along };
}

/** A lamp post, a booth or a sign near the car stood in its mirror as a tower: what is narrow and much nearer than both sides of it gives way to them. */
export function dropPosts(top: Float32Array, dist: Float32Array, norm: Float32Array) {
  const WIDE = 12, at = (c: number) => ((c % COLS) + COLS) % COLS;
  for (let e = 0; e < NE; e++) {
    const d = Float32Array.from({ length: COLS }, (_, c) => dist[c * NE + e] || MAX), n = Float32Array.from({ length: COLS }, (_, c) => norm[c * NE + e]), was = Float32Array.from({ length: COLS }, (_, c) => dist[c * NE + e]);
    for (let c = 0; c < COLS; c++) {
      if (d[c] > 22) continue;
      let l = 1, r = 1; while (l <= WIDE && d[at(c - l)] < d[c] * 1.5) l++; while (r <= WIDE && d[at(c + r)] < d[c] * 1.5) r++;
      if (l + r - 1 > WIDE) continue;
      const from = l <= r ? at(c - l) : at(c + r), i = c * NE + e; dist[i] = was[from]; norm[i] = n[from];
    }
  }
  // the skyline over a column whose nearest wall gave way: from the sides, where theirs is lower
  const t = Float32Array.from(top);
  for (let c = 0; c < COLS; c++) { let hi = NE - 1; while (hi >= 0 && !dist[c * NE + hi]) hi--; const cap = hi < 0 ? 0 : ((ELEV[hi] + (ELEV[hi + 1] ?? 90)) / 2) * RAD; if (t[c] > (hi < 0 ? 0 : (ELEV[hi + 1] ?? 90) * RAD)) top[c] = cap; }
}
const hash = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Wall albedos, linear: soot-dark red brick, brown brick, buff brick, limestone, grey stone, white glazed brick. */
const WALLS = [[0.13, 0.05, 0.035], [0.1, 0.065, 0.045], [0.27, 0.2, 0.125], [0.33, 0.29, 0.23], [0.17, 0.165, 0.155], [0.42, 0.41, 0.37]];
const CARS = [[0.24, 0.13, 0.015], [0.02, 0.022, 0.026], [0.1, 0.02, 0.016], [0.03, 0.05, 0.09], [0.26, 0.24, 0.19], [0.05, 0.07, 0.04]];
const FLOOR = 3.6;
/** Eye height of the panorama over the road (m). */
export const EYE = 1;

/** 0 outside, 1 inside, over a band `w` wide around the edge. */
const soft = (d: number, w: number) => { const t = Math.min(1, Math.max(0, d / w + 0.5)); return t * t * (3 - 2 * t); };
/** The day's sky at the horizon in the scene's own hue (gold before sunset), always as bright: how bright the day is comes from the car's `lacquerK`. */
export function dayHaze(haze: readonly [number, number, number] | null): [number, number, number] {
  const l = haze ? 0.2126 * haze[0] + 0.7152 * haze[1] + 0.0722 * haze[2] : 0;
  return l > 1e-3 ? [0.855 * haze![0] / l, 0.855 * haze![1] / l, 0.855 * haze![2] / l] : [0.86, 0.86, 0.82];
}
/**
 * Rows are stored bottom-up, as a DataTexture is. `sunK`: how strong the sun is (0 overcast or night, 1 clear). `haze`: the
 * scene's own sky at the horizon; by night the sky and the walls it lights are painted at that level. A fixed night
 * sky was all but black at 21:30 under a violet one, and so were the hoods and windshields that mirror it.
 */
export function* paintStreet(s: StreetScan, night: number, sunK: number, W = 1024, H = 512, haze: readonly [number, number, number] | null = null): Generator<void, Float32Array> {
  const f = new Float32Array(W * H * 4), col = new Uint16Array(W), ca = new Float32Array(W);
  for (let x = 0; x < W; x++) { col[x] = Math.min(COLS - 1, Math.floor(((x + 0.5) / W) * COLS)); ca[x] = azimuth((x + 0.5) / W); }
  const real = night > 0.5 && haze ? haze : null, realL = real ? real[0] * 0.2126 + real[1] * 0.7152 + real[2] * 0.0722 : 0;
  const skyA = real ?? (night > 0.5 ? [0.84, 0.39, 0.14] : dayHaze(haze)), skyB = real ? [real[0] * 0.5, real[1] * 0.55, real[2] * 0.7] : night > 0.5 ? [0.021, 0.034, 0.117] : [0.3, 0.45, 0.67], skyK = real ? 1 : night > 0.5 ? 0.25 : 1;
  // a sky is dimmer towards the horizon (CIE overcast: a third of the zenith), and the more of it shows the less of it
  // counts, so a car in an open square is lit like one in a street (the scene's own fill doesn't know the difference)
  let open = 0; for (const t of s.top) open += Math.cos(t) ** 2 / COLS;
  const skyE = Math.min(1.15, Math.max(0.6, 0.7 / Math.max(0.1, open)));
  // under a clear sun the sky low over the roofs is the bright one, some 2.5 times a wall (measured in the scene on W 23rd, 13:00): it is what a hood mirrors
  const low = night > 0.5 ? 0.42 : 0.42 + 0.98 * sunK;
  const amb = night > 0.5 ? Math.max(0.1, realL * 0.7) : 0.62, key = night > 0.5 ? 0 : 1.6 * sunK;
  // a wall in the shade on a clear day is nearly black beside the sky (0.1 to its 1.1, same place)
  const shade = night > 0.5 ? amb : amb * (1 - 0.5 * sunK);
  for (let y = 0; y < H; y++) {
    const el = (0.5 - (y + 0.5) / H) * Math.PI, te = Math.tan(el), row = (H - 1 - y) * W;
    let e0 = 0; while (e0 < NE - 1 && el > (ELEV[e0] + ELEV[e0 + 1]) * 0.5 * RAD) e0++;
    for (let x = 0; x < W; x++) {
      const c = col[x], a = ca[x], o = (row + x) * 4;
      let r: number, g: number, b: number;
      if (el > s.top[c] && el > 0) {
        // the sky: haze at the horizon, bluer up; a hot strip overhead carries the highlight along roof and hood
        const t = Math.min(1, el / (Math.PI / 2)), q = Math.min(1, t * 1.7), zen = Math.max(0, (t - 0.8) / 0.2), k = (low + (1.25 - low) * Math.sin(Math.min(1, el / 0.9) * (Math.PI / 2)) + 3.2 * zen * zen) * skyK * skyE;
        r = mix(skyA[0], skyB[0], q) * k; g = mix(skyA[1], skyB[1], q) * k; b = mix(skyA[2], skyB[2], q) * k;
      } else {
        let e = e0; while (e > 0 && !s.dist[c * NE + e]) e--;
        const i = c * NE + e, near = s.dist[c * NE], d = s.dist[i] || MAX, h = EYE + d * te;
        const carD = near > 7 && near < 40 ? near - 4.6 : 0, carH = carD ? EYE + carD * te : 9;
        if (carH > 0.25 && carH < 1.45) {
          // the parked row along the kerb: roofs catch the sky, sides are dark, gaps between the cars
          const u = carD * Math.tan(a - s.norm[c * NE]) + 400, k = Math.floor(u / 5.8), v = u / 5.8 - k;
          if (v > 0.1 && carH < (v > 0.36 && v < 0.82 ? 1.45 : 1.0)) {
            const p = CARS[Math.floor(hash(k * 7 + s.id[c]) * CARS.length)], glass = carH > 1 && carH < 1.36, m = (glass ? 0.05 : carH > 1.36 || (carH > 0.94 && carH < 1.02) ? 1.5 : 0.8) * (amb + key * 0.3 * s.sun[c * 3 + 2]);
            f[o] = glass ? m : p[0] * m; f[o + 1] = glass ? m : p[1] * m; f[o + 2] = glass ? m * 1.1 : p[2] * m; f[o + 3] = 1;
            continue;
          }
        }
        if (h > 0 && s.dist[i]) {
          const B = s.id[c], w = WALLS[Math.floor(hash(B) * WALLS.length)], rel = (a - s.norm[i]), top = EYE + d * Math.tan(s.top[c]);
          const u = d * Math.sin(rel) + 900, H1 = 4.6; // metres along the wall; the shop floor's height
          const lit = key * (h / top > 0.55 ? s.sun[c * 3 + 1] : s.sun[c * 3]) + shade;
          let kr = w[0] * lit, kg = w[1] * lit, kb = w[2] * lit;
          if (night > 0.5) { const p = 0.55 * Math.exp(-h / 7); kr += w[0] * p * 1.5; kg += w[1] * p; kb += w[2] * p * 0.55; } // the street lamps on the lower floors
          const px = (d * TAU) / W; // a pixel's width on the wall
          if (h < H1) {
            const n = Math.floor(u / 6.5), v = u / 6.5 - n, z = hash(n * 31 + B);
            if (h > 3.3 && h < 4.2 && v > 0.06 && v < 0.94) { const sg = night > 0.5 ? 1.6 : 0.5 * lit; kr = sg * (z < 0.5 ? 0.6 : 0.12); kg = sg * (z < 0.25 ? 0.5 : z < 0.7 ? 0.1 : 0.32); kb = sg * (z < 0.5 ? 0.06 : 0.2); } // fascia signs
            else if (h > 0.6 && h < 3.1 && v > 0.08 && v < 0.92) { const g0 = night > 0.5 ? (z < 0.7 ? 1.3 : 0.02) : 0.07; kr = g0; kg = g0 * 0.82; kb = g0 * (night > 0.5 ? 0.5 : 0.85); }
          } else if (h > top - 0.9) { kr *= 1.7; kg *= 1.7; kb *= 1.7; } // the cornice
          else {
            const gw = 2 + hash(B * 3) * 1.4, fx = Math.floor(u / gw), fy = Math.floor((h - H1) / FLOOR), ux = u / gw - fx, uy = (h - H1) / FLOOR - fy;
            const z = hash(fx * 131 + fy * 7919 + B * 17), on = night > 0.5 ? (z < 0.24 ? [0.6, 0.38, 0.16] : [0.012, 0.013, 0.017]) : [0.085 + 0.05 * z, 0.1 + 0.055 * z, 0.125 + 0.06 * z];
            // By day the panes are nearly alike: a few bright ones at random read, on a flat door or a roof, as squares stuck
            // on the paint. Soft edges too: a flat panel magnifies this picture until the pixels show.
            const ex = 0.09 + (1.5 * px) / gw, ey = 0.09 + (1.5 * px) / FLOOR;
            // far windows are smaller than a pixel: their mean, so the wall doesn't crawl
            const blur = Math.min(1, Math.max(0, (px / gw - 0.1) / 0.2)), inWin = soft(0.28 - Math.abs(ux - 0.5), ex) * soft(0.29 - Math.abs(uy - 0.51), ey), m = mix(inWin, 0.32, blur);
            const mean = night > 0.5 ? [0.15, 0.1, 0.05] : [0.11, 0.13, 0.155];
            kr = mix(kr, mix(on[0], mean[0], blur), m); kg = mix(kg, mix(on[1], mean[1], blur), m); kb = mix(kb, mix(on[2], mean[2], blur), m);
          }
          // haze with distance, towards the horizon's colour
          const hz = 1 - Math.exp(-d / 900); r = mix(kr, skyA[0] * skyK * 0.42, hz); g = mix(kg, skyA[1] * skyK * 0.42, hz); b = mix(kb, skyA[2] * skyK * 0.42, hz);
        } else {
          // the ground: asphalt, a lighter sidewalk by the walls, darker under the car
          const gd = Math.min(MAX, EYE / Math.max(1e-3, -te)), walk = near && gd > near - 4 ? 1 : 0, alb = walk ? 0.2 : 0.06;
          const lit = amb * (1 - 0.75 * Math.exp(-gd / 1.6)) + key * 0.8 * s.sun[c * 3 + 2] * (gd > 1.6 ? 1 : 0.25) + (night > 0.5 ? 0.18 : 0);
          r = alb * lit * 1.03; g = alb * lit; b = alb * lit * 0.95;
        }
      }
      f[o] = r; f[o + 1] = g; f[o + 2] = b; f[o + 3] = 1;
    }
    if (y % 4 === 3) yield;
  }
  return f;
}
