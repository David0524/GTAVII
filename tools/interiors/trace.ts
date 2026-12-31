/**
 * The room light tracer's core (bakeRooms.ts): a triangle BVH and the gather loops, run in worker threads over shared arrays.
 * Light is stored as irradiance / pi, the unit of bake.ts: a surface shows albedo * light.
 */
export interface Lamp { x: number; y: number; z: number; r: number; g: number; b: number; kind: 0 | 1 | 2 | 3; /** half length along x or z for tubes */ hx: number; hz: number; rad: number; screen: boolean }
export interface Pane { a: number[]; ex: number[]; ey: number[]; n: number[]; area: number; k: number }
export interface Scene { pos: Float32Array; tri: Uint32Array; /** per triangle: albedo rgb */ alb: Float32Array; /** per triangle vertex: where its light is read from: index into sites, -1 none */ site: Int32Array; nodes: Float32Array; meta: Int32Array; /** per triangle: chart texel coordinates of its corners */ uvs: Float32Array; order: Uint32Array; lamps: Lamp[]; panes: Pane[] }

/** binned SAH over triangle boxes. nodes: 6 floats a node; meta: [left or first, count (0 = inner; the right child is left + 1)] */
export function buildBvh(pos: Float32Array, tri: Uint32Array) {
  const n = tri.length / 3, bb = new Float32Array(n * 6), cen = new Float32Array(n * 3), order = new Uint32Array(new SharedArrayBuffer(n * 4));
  for (let t = 0; t < n; t++) { order[t] = t; for (let a = 0; a < 3; a++) { const p = pos[tri[3 * t] * 3 + a], q = pos[tri[3 * t + 1] * 3 + a], r = pos[tri[3 * t + 2] * 3 + a]; bb[6 * t + a] = Math.min(p, q, r) - 1e-5; bb[6 * t + 3 + a] = Math.max(p, q, r) + 1e-5; cen[3 * t + a] = (bb[6 * t + a] + bb[6 * t + 3 + a]) / 2; } }
  const nodes = new Float32Array(new SharedArrayBuffer(n * 2 * 24)), meta = new Int32Array(new SharedArrayBuffer(n * 2 * 8)); let used = 1; const B = 16;
  const fit = (i: number, s: number, e: number) => { const o = i * 6; for (let a = 0; a < 3; a++) { nodes[o + a] = Infinity; nodes[o + 3 + a] = -Infinity; } for (let q = s; q < e; q++) { const t = order[q] * 6; for (let a = 0; a < 3; a++) { if (bb[t + a] < nodes[o + a]) nodes[o + a] = bb[t + a]; if (bb[t + 3 + a] > nodes[o + 3 + a]) nodes[o + 3 + a] = bb[t + 3 + a]; } } };
  const stack: [number, number, number][] = [[0, 0, n]]; fit(0, 0, n);
  while (stack.length) {
    const [i, s, e] = stack.pop()!; if (e - s <= 4) { meta[2 * i] = s; meta[2 * i + 1] = e - s; continue; }
    let best = Infinity, ba = 0, bp = 0; const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let q = s; q < e; q++) for (let a = 0; a < 3; a++) { const c = cen[order[q] * 3 + a]; if (c < lo[a]) lo[a] = c; if (c > hi[a]) hi[a] = c; }
    for (let a = 0; a < 3; a++) { const w = hi[a] - lo[a]; if (w < 1e-6) continue;
      const cnt = new Float64Array(B), bx = Array.from({ length: B }, () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
      for (let q = s; q < e; q++) { const t = order[q], k = Math.min(B - 1, Math.floor((cen[3 * t + a] - lo[a]) / w * B)); cnt[k]++; const b = bx[k]; for (let c = 0; c < 3; c++) { if (bb[6 * t + c] < b[c]) b[c] = bb[6 * t + c]; if (bb[6 * t + 3 + c] > b[3 + c]) b[3 + c] = bb[6 * t + 3 + c]; } }
      const sweep = (rev: boolean) => { const out = new Float64Array(B), b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; let c = 0; for (let k = 0; k < B; k++) { const q = rev ? B - 1 - k : k; c += cnt[q]; for (let z = 0; z < 3; z++) { b[z] = Math.min(b[z], bx[q][z]); b[z + 3] = Math.max(b[z + 3], bx[q][z + 3]); } const d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]; out[q] = c ? c * (d[0] * d[1] + d[1] * d[2] + d[2] * d[0]) : 0; } return out; };
      const L = sweep(false), R = sweep(true); for (let k = 0; k < B - 1; k++) { const c = L[k] + R[k + 1]; if (L[k] && R[k + 1] && c < best) { best = c; ba = a; bp = lo[a] + (k + 1) / B * w; } } }
    let m = s; if (best < Infinity) { let q = e - 1; while (m <= q) { if (cen[order[m] * 3 + ba] < bp) m++; else { const t = order[m]; order[m] = order[q]; order[q] = t; q--; } } }
    if (m === s || m === e) m = (s + e) >> 1;
    const l = used; used += 2; meta[2 * i] = l; meta[2 * i + 1] = 0; fit(l, s, m); fit(l + 1, m, e); stack.push([l, s, m], [l + 1, m, e]);
  }
  return { nodes, meta, order };
}

export interface Hit { t: number; tri: number; u: number; v: number; back: boolean }
export function makeTracer(S: Scene) {
  const { pos, tri, nodes, meta, order } = S, st = new Int32Array(96), hit: Hit = { t: 0, tri: -1, u: 0, v: 0, back: false };
  /** nearest hit within tmax (any = stop at the first one). True when something is there; `hit` holds it */
  const ray = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmax: number, any: boolean): boolean => {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = tmax, found = false; st[sp++] = 0;
    while (sp) {
      const i = st[--sp], o = i * 6; let a = (nodes[o] - ox) * ix, b = (nodes[o + 3] - ox) * ix, lo = a < b ? a : b, hi = a < b ? b : a;
      a = (nodes[o + 1] - oy) * iy; b = (nodes[o + 4] - oy) * iy; if (a > b) { const t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b;
      a = (nodes[o + 2] - oz) * iz; b = (nodes[o + 5] - oz) * iz; if (a > b) { const t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b;
      if (hi < 0 || lo > hi || lo > best) continue;
      const n = meta[2 * i + 1], f = meta[2 * i];
      if (!n) { const ax = Math.abs(dx) > Math.abs(dy) ? (Math.abs(dx) > Math.abs(dz) ? 0 : 2) : Math.abs(dy) > Math.abs(dz) ? 1 : 2, d = ax === 0 ? dx : ax === 1 ? dy : dz, near = (nodes[f * 6 + ax] < nodes[f * 6 + 6 + ax]) === (d > 0) ? f : f + 1; st[sp++] = near === f ? f + 1 : f; st[sp++] = near; continue; }
      for (let q = f; q < f + n; q++) {
        const T = order[q], A = tri[3 * T] * 3, Bq = tri[3 * T + 1] * 3, Cq = tri[3 * T + 2] * 3, e1x = pos[Bq] - pos[A], e1y = pos[Bq + 1] - pos[A + 1], e1z = pos[Bq + 2] - pos[A + 2], e2x = pos[Cq] - pos[A], e2y = pos[Cq + 1] - pos[A + 1], e2z = pos[Cq + 2] - pos[A + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue;
        const inv = 1 / det, tx = ox - pos[A], ty = oy - pos[A + 1], tz = oz - pos[A + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t < 1e-4 || t >= best) continue;
        best = t; found = true; hit.t = t; hit.tri = T; hit.u = u; hit.v = v; hit.back = det < 0; if (any) return true;
      }
    }
    return found;
  };
  return { ray, hit };
}

/** One worker's share of a pass. sites: position + normal of every light sample (6 floats). prev/next: rgb + window per site. */
export function gather(S: Scene, sites: Float32Array, list: Int32Array, from: number, to: number, mode: 'direct' | 'bounce', rays: number, prev: Float32Array, out: Float32Array, seed: number, /** bounce: share of rays that met a surface from behind (the site is inside something) */ bad?: Float32Array, /** direct: sums of the light's directions by strength, six a site: lamps, windows; bounce: two a probe, how much more comes from above than from below (brightness times the ray's height) */ dir?: Float32Array) {
  const { ray, hit } = makeTracer(S); let s = (seed * 7919 + 13) >>> 0; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const nL = S.lamps.length, near = 0.34;
  for (let li = from; li < to; li++) {
    const i = list[li], o = i * 6, nx = sites[o + 3], ny = sites[o + 4], nz = sites[o + 5], probe = nx === 0 && ny === 0 && nz === 0, eps = probe ? 0 : 0.004, x = sites[o] + nx * eps, y = sites[o + 1] + ny * eps, z = sites[o + 2] + nz * eps; let r = 0, g = 0, b = 0, w = 0, behind = 0, ax = 0, ay = 0, az = 0, wx = 0, wy = 0, wz = 0;
    if (mode === 'direct') {
      for (let l = 0; l < nL; l++) {
        const L = S.lamps[l], cx = L.x - x, cy = L.y - y, cz = L.z - z, d0 = cx * cx + cy * cy + cz * cz; if (d0 > 400 || (L.r + L.g + L.b) / (d0 + 0.1) < 0.006) continue;
        const N = d0 < 9 ? 12 : 8; let e = 0, n = 0, shut = 0, open = 0;
        for (let k = 0; k < N; k++) {
          if (k === 4 && (shut === 4 || open === 4)) break;   // all in shadow or all in light: no edge here
          const q = (k * 5) % N; n++;
          // a point on the lamp: along the tube, or in its ball
          const f = ((q + rnd()) / N) * 2 - 1, th = rnd() * 6.2832, rr = L.rad * Math.sqrt(rnd()), lx = cx + f * L.hx + Math.cos(th) * rr, ly = cy + (rnd() - 0.5) * L.rad * 0.6, lz = cz + f * L.hz + Math.sin(th) * rr;
          const d2 = lx * lx + ly * ly + lz * lz, d = Math.sqrt(d2); let c = probe ? 0.25 : (lx * nx + ly * ny + lz * nz) / d; if (c <= 0) continue;
          if (L.kind === 1) c *= ly > 0 ? 0.03 + 1.2 * Math.pow(Math.min(1, Math.max(0, (ly / d - 0.62) / 0.3)), 1.5) : 0.02; else if (L.kind === 0) c *= ly > 0 ? 1 : 0.55; else if (L.kind === 3) { const v = Math.abs(ly) / d, t = Math.min(1, Math.max(0, (v - 0.52) / 0.16)); c *= 0.3 + 0.85 * t * t * (3 - 2 * t); }
          if (d > near && ray(x, y, z, lx / d, ly / d, lz / d, d - near, true)) { shut++; continue; } open++;   // the lamp's own fixture never shades it
          e += c / (d2 + 0.08);
        }
        e *= 1.7 / n; if (L.screen) w += e * (L.r + L.g + L.b) / 3; else { r += e * L.r; g += e * L.g; b += e * L.b; } { const f = e * (0.3 * L.r + 0.59 * L.g + 0.11 * L.b) / Math.sqrt(d0 + 1e-4); ax += cx * f; ay += cy * f; az += cz * f; }
      }
      for (const P of S.panes) {
        let M = 6, e = 0; { const dx = P.a[0] + (P.ex[0] + P.ey[0]) / 2 - x, dy = P.a[1] + (P.ex[1] + P.ey[1]) / 2 - y, dz = P.a[2] + (P.ex[2] + P.ey[2]) / 2 - z; const far = dx * dx + dy * dy + dz * dz; if (Math.abs(dy) > 8 || far > 900) continue; const size = P.area / (far + 0.01); if (size < 0.15) M = size < 0.03 ? 3 : 4; } const N = M * M;   // a window that looks small from here needs fewer rays
        for (let q = 0; q < N; q++) { const su = ((q % M) + rnd()) / M, sv = (Math.floor(q / M) + rnd()) / M, lx = P.a[0] + P.ex[0] * su + P.ey[0] * sv - x, ly = P.a[1] + P.ex[1] * su + P.ey[1] * sv - y, lz = P.a[2] + P.ex[2] * su + P.ey[2] * sv - z, d2 = lx * lx + ly * ly + lz * lz, d = Math.sqrt(d2), c = probe ? 0.25 : (lx * nx + ly * ny + lz * nz) / d; if (c <= 0) continue; const cw = Math.abs(lx * P.n[0] + ly * P.n[1] + lz * P.n[2]) / d; if (cw < 0.01 || ray(x, y, z, lx / d, ly / d, lz / d, d - 0.03, true)) continue; e += c * cw * (0.6 + 0.6 * sv) / (d2 + 0.02); }   // brighter from the sky half
        const v = e / N * P.area / Math.PI * P.k * 1.5; w += v; { const dx = P.a[0] + (P.ex[0] + P.ey[0]) / 2 - x, dy = P.a[1] + (P.ex[1] + P.ey[1]) / 2 - y, dz = P.a[2] + (P.ex[2] + P.ey[2]) / 2 - z, f = v / Math.hypot(dx, dy, dz); wx += dx * f; wy += dy * f; wz += dz * f; }
      }
    } else {
      // cosine-weighted directions about the normal (the whole sphere for a probe), stratified
      const m = Math.round(Math.sqrt(rays)), up = Math.abs(ny) < 0.9; let tx = up ? nz : 1, ty = 0, tz = up ? -nx : 0; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; tz /= tl; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      for (let q = 0; q < m * m; q++) {
        const u1 = ((q % m) + rnd()) / m, ph = ((Math.floor(q / m) + rnd()) / m) * 6.2832; let dx: number, dy: number, dz: number;
        if (probe) { const h = 1 - 2 * u1, k = Math.sqrt(1 - h * h); dx = Math.cos(ph) * k; dy = h; dz = Math.sin(ph) * k; }
        else { const k = Math.sqrt(u1), h = Math.sqrt(1 - u1), c = Math.cos(ph) * k, d = Math.sin(ph) * k; dx = tx * c + bx * d + nx * h; dy = ty * c + by * d + ny * h; dz = tz * c + bz * d + nz * h; }
        if (!ray(x, y, z, dx, dy, dz, 60, false)) continue; if (hit.back) { behind++; continue; }
        const T = hit.tri, e = 1 - hit.u - hit.v, A = S.site[3 * T], B = S.site[3 * T + 1], C = S.site[3 * T + 2]; if (A < 0) continue;
        let a = S.alb[3 * T], gg = S.alb[3 * T + 1], bb = S.alb[3 * T + 2], hr: number, hg: number, hb: number, hw: number;
        if (B < 0) { // on a chart: B = -1 - row stride, the texel comes from the corner coordinates in S.uvs
          const c = S.uvs, k = 6 * T, U = Math.round(c[k] * e + c[k + 2] * hit.u + c[k + 4] * hit.v), V = Math.round(c[k + 1] * e + c[k + 3] * hit.u + c[k + 5] * hit.v), j = (A + V * -(B + 1) + U) * 4; hr = prev[j]; hg = prev[j + 1]; hb = prev[j + 2]; hw = prev[j + 3];
        } else { const p = A * 4, q2 = B * 4, t2 = C * 4; hr = prev[p] * e + prev[q2] * hit.u + prev[t2] * hit.v; hg = prev[p + 1] * e + prev[q2 + 1] * hit.u + prev[t2 + 1] * hit.v; hb = prev[p + 2] * e + prev[q2 + 2] * hit.u + prev[t2 + 2] * hit.v; hw = prev[p + 3] * e + prev[q2 + 3] * hit.u + prev[t2 + 3] * hit.v; }
        r += hr * a; g += hg * gg; b += hb * bb; w += hw * (0.3 * a + 0.59 * gg + 0.11 * bb); if (probe && dir) { ay += dy * (0.3 * hr * a + 0.59 * hg * gg + 0.11 * hb * bb); wy += dy * hw * (0.3 * a + 0.59 * gg + 0.11 * bb); }
      }
      if (bad) bad[i] = behind / (m * m); const k = 1 / (m * m); r *= k; g *= k; b *= k; w *= k; ay *= k; wy *= k;
    }
    if (dir && mode === 'bounce') { if (probe) { dir[2 * i] = ay; dir[2 * i + 1] = wy; } } else if (dir) { const q = 6 * i; dir[q] = ax; dir[q + 1] = ay; dir[q + 2] = az; dir[q + 3] = wx; dir[q + 4] = wy; dir[q + 5] = wz; }
    const q = i * 4; out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = w;
  }
}
