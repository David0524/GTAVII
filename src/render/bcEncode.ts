/**
 * Block compression in the browser, for maps that travel as JPEG: the download stays small and the GPU copy is a quarter of
 * RGBA8. Straight from the decoded pixels, so it beats a detour over KTX2 on quality for these maps. Runs in a worker.
 *   BC5: two independent channels (normal x and y; AO and roughness). BC7 mode 6: colour.
 * No three import: tested in Node.
 */

/** One channel of a 4x4 block (values v, 16 of them) as 8 bytes: 8-value mode, ends fitted to the values by least squares. */
export function bc4Block(v: Uint8Array, out: Uint8Array, p: number) {
  let lo = 255, hi = 0; for (let i = 0; i < 16; i++) { const x = v[i]; if (x < lo) lo = x; if (x > hi) hi = x; }
  if (lo === hi) { out[p] = hi; out[p + 1] = lo; out.fill(0, p + 2, p + 8); return; }
  let bestE = Infinity, bA = hi, bB = lo; const best = IDX_BEST, idx = IDX;
  let a = hi, b = lo;
  for (let pass = 0; pass < 3; pass++) {
    // w: how far from a (0) to b (7)
    let e = 0, saa = 0, sab = 0, sbb = 0, sa = 0, sb = 0; const k = 7 / (a - b);
    for (let i = 0; i < 16; i++) {
      const x = v[i]; let w = ((a - x) * k + 0.5) | 0; if (w < 0) w = 0; else if (w > 7) w = 7; idx[i] = w;
      const t = w / 7, s = 1 - t, d = x - (a * s + b * t); e += d * d; saa += s * s; sab += s * t; sbb += t * t; sa += s * x; sb += t * x;
    }
    if (e < bestE) { bestE = e; bA = a; bB = b; best.set(idx); }
    if (e === 0) break;
    const det = saa * sbb - sab * sab; if (Math.abs(det) < 1e-6) break;
    const na = Math.max(0, Math.min(255, Math.round((sa * sbb - sb * sab) / det))), nb = Math.max(0, Math.min(255, Math.round((sb * saa - sa * sab) / det)));
    if (na <= nb || (na === a && nb === b)) break; a = na; b = nb;
  }
  out[p] = bA; out[p + 1] = bB;
  // stored order: 0 = a, 1 = b, 2..7 = from a to b
  let l = 0, h = 0; for (let i = 0; i < 8; i++) { const c = best[i], q = c === 0 ? 0 : c === 7 ? 1 : c + 1; l |= q << (3 * i); }
  for (let i = 0; i < 8; i++) { const c = best[i + 8], q = c === 0 ? 0 : c === 7 ? 1 : c + 1; h |= q << (3 * i); }
  out[p + 2] = l; out[p + 3] = l >> 8; out[p + 4] = l >> 16; out[p + 5] = h; out[p + 6] = h >> 8; out[p + 7] = h >> 16;
}
const IDX = new Uint8Array(16), IDX_BEST = new Uint8Array(16), CH = new Uint8Array(16);

/** channels c0 and c1 of RGBA pixels (w x h, multiples of 4, or a small mip) as BC5 */
export function encodeBC5(px: Uint8Array | Uint8ClampedArray, w: number, h: number, c0 = 0, c1 = 1): Uint8Array {
  const bw = Math.max(1, Math.ceil(w / 4)), bh = Math.max(1, Math.ceil(h / 4)), out = new Uint8Array(bw * bh * 16);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) for (let c = 0; c < 2; c++) {
    const ch = c ? c1 : c0;
    for (let i = 0; i < 16; i++) CH[i] = px[(Math.min(h - 1, y * 4 + (i >> 2)) * w + Math.min(w - 1, x * 4 + (i & 3))) * 4 + ch];
    bc4Block(CH, out, (y * bw + x) * 16 + c * 8);
  }
  return out;
}

const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64].map((x) => x / 64);
const P = new Float32Array(48), I6 = new Uint8Array(16), B6 = new Uint8Array(16), E = new Int32Array(8), BE = new Int32Array(8);
/** RGB of RGBA pixels as BC7, mode 6 (one line through the block's colours, 16 steps, ends of 7 bits and a shared low bit); opaque */
export function encodeBC7(px: Uint8Array | Uint8ClampedArray, w: number, h: number): Uint8Array {
  const bw = Math.max(1, Math.ceil(w / 4)), bh = Math.max(1, Math.ceil(h / 4)), out = new Uint8Array(bw * bh * 16);
  const a = [0, 0, 0], b = [0, 0, 0];
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    let mr = 0, mg = 0, mb = 0;
    for (let i = 0; i < 16; i++) { const o = (Math.min(h - 1, by * 4 + (i >> 2)) * w + Math.min(w - 1, bx * 4 + (i & 3))) * 4; mr += P[i * 3] = px[o]; mg += P[i * 3 + 1] = px[o + 1]; mb += P[i * 3 + 2] = px[o + 2]; }
    mr /= 16; mg /= 16; mb /= 16;
    let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0;
    for (let i = 0; i < 16; i++) { const r = P[i * 3] - mr, g = P[i * 3 + 1] - mg, l = P[i * 3 + 2] - mb; rr += r * r; rg += r * g; rb += r * l; gg += g * g; gb += g * l; bb += l * l; }
    // main direction of the colours (power iteration)
    let vx = rr + 1e-3, vy = gg + 1e-3, vz = bb + 1e-3; if (rg < 0 && rr > gg) vy = -vy; if (rb < 0 && rr > bb) vz = -vz;
    for (let k = 0; k < 6; k++) { const x = rr * vx + rg * vy + rb * vz, y = rg * vx + gg * vy + gb * vz, z = rb * vx + gb * vy + bb * vz, m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) || 1; vx = x / m; vy = y / m; vz = z / m; }
    const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < 16; i++) { const t = (P[i * 3] - mr) * vx + (P[i * 3 + 1] - mg) * vy + (P[i * 3 + 2] - mb) * vz; if (t < t0) t0 = t; if (t > t1) t1 = t; }
    a[0] = mr + vx * t0; a[1] = mg + vy * t0; a[2] = mb + vz * t0; b[0] = mr + vx * t1; b[1] = mg + vy * t1; b[2] = mb + vz * t1;
    let best = Infinity;
    for (let pass = 0; pass < 3; pass++) {
      // the low bit is shared by an end's channels, alpha included (alpha 255 needs it set): 7 bits a channel, low bit 1
      for (let c = 0; c < 3; c++) { E[c] = Math.max(0, Math.min(127, Math.round((a[c] - 1) / 2))); E[c + 4] = Math.max(0, Math.min(127, Math.round((b[c] - 1) / 2))); }
      const ar = E[0] * 2 + 1, ag = E[1] * 2 + 1, ab = E[2] * 2 + 1, dr = E[4] * 2 + 1 - ar, dg = E[5] * 2 + 1 - ag, db = E[6] * 2 + 1 - ab, len = dr * dr + dg * dg + db * db;
      let e = 0, ss = 0, st = 0, tt = 0; const sa = [0, 0, 0], sb = [0, 0, 0];
      for (let i = 0; i < 16; i++) {
        const r = P[i * 3], g = P[i * 3 + 1], l = P[i * 3 + 2]; let q = len ? Math.round((((r - ar) * dr + (g - ag) * dg + (l - ab) * db) / len) * 15) : 0; q = q < 0 ? 0 : q > 15 ? 15 : q; I6[i] = q;
        const t = W4[q], s = 1 - t, x = r - ar - dr * t, y = g - ag - dg * t, z = l - ab - db * t; e += x * x + y * y + z * z;
        ss += s * s; st += s * t; tt += t * t; sa[0] += s * r; sa[1] += s * g; sa[2] += s * l; sb[0] += t * r; sb[1] += t * g; sb[2] += t * l;
      }
      if (e < best) { best = e; BE.set(E); B6.set(I6); } else break;
      const det = ss * tt - st * st; if (Math.abs(det) < 1e-6) break;
      for (let c = 0; c < 3; c++) { a[c] = (sa[c] * tt - sb[c] * st) / det; b[c] = (sb[c] * ss - sa[c] * st) / det; }
    }
    // the first index's top bit is not stored: swap the ends when it is set
    if (B6[0] > 7) { for (let c = 0; c < 3; c++) { const x = BE[c]; BE[c] = BE[c + 4]; BE[c + 4] = x; } for (let i = 0; i < 16; i++) B6[i] = 15 - B6[i]; }
    let o = (by * bw + bx) * 16, acc = 0, n = 0; const put = (v: number, bits: number) => { acc |= v << n; n += bits; while (n >= 8) { out[o++] = acc & 255; acc >>>= 8; n -= 8; } };
    put(64, 7); for (let c = 0; c < 3; c++) { put(BE[c], 7); put(BE[c + 4], 7); } put(127, 7); put(127, 7); put(1, 1); put(1, 1);
    put(B6[0], 3); for (let i = 1; i < 16; i++) put(B6[i], 4);
  }
  return out;
}

const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const srgb = (l: number) => Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
/** the next mip, a 2x2 average; colours average as light, as the GPU does for sRGB textures */
export function halve(px: Uint8Array | Uint8ClampedArray, w: number, h: number, colour: boolean): Uint8Array {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), o = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) {
    const x1 = Math.min(w - 1, x * 2 + 1), y1 = Math.min(h - 1, y * 2 + 1), p = [px[(y * 2 * w + x * 2) * 4 + c], px[(y * 2 * w + x1) * 4 + c], px[(y1 * w + x * 2) * 4 + c], px[(y1 * w + x1) * 4 + c]];
    o[(y * W + x) * 4 + c] = colour && c < 3 ? srgb((LIN[p[0]] + LIN[p[1]] + LIN[p[2]] + LIN[p[3]]) / 4) : (p[0] + p[1] + p[2] + p[3] + 2) >> 2;
  }
  return o;
}
