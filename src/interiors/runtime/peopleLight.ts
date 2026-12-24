/**
 * The room's light on a person: soft light from all round plus the share with one clear direction, at a point of a cell's probe volume.
 * Unit as everywhere in the rooms: a white matte surface shows exactly this value (irradiance / pi). A probe averages over all facings,
 * so light from one side stands in it at a quarter of what a surface turned toward it gets: `key` is given at full strength.
 * Interiors.lightAt() calls it with the person's place in the interior's own frame; allocation-free, once per person and frame.
 */
import type { CellOut } from '../spec';
export interface PersonLight { /** soft light on what faces up, and on what faces down (a side gets the mean). The key is not in it: add the two */ fillUp: [number, number, number]; fillDown: [number, number, number]; key: [number, number, number]; /** toward the main light, unit length, in the volume's frame (Interiors turns it into the world's) */ dir: [number, number, number] }
export interface LightLook { lampPower: number; lampTint: { r: number; g: number; b: number }; window: { r: number; g: number; b: number }; ambient: number }
export const personLight = (): PersonLight => ({ fillUp: [0, 0, 0], fillDown: [0, 0, 0], key: [0, 0, 0], dir: [0, 1, 0] });
const P = new Float64Array(12), cl = (v: number, n: number) => (v < 0 ? 0 : v > n ? n : v);

export function lightInVolume(v: NonNullable<CellOut['irradiance']>, x: number, y: number, z: number, look: LightLook, out: PersonLight): PersonLight {
  const [nx, ny, nz] = v.dims, fx = cl((x - v.origin[0]) / v.cell, nx - 1), fy = cl((y - v.origin[1]) / v.cell, ny - 1), fz = cl((z - v.origin[2]) / v.cell, nz - 1);
  const i = Math.min(nx - 2, Math.floor(fx)), j = Math.min(ny - 2, Math.floor(fy)), k = Math.min(nz - 2, Math.floor(fz)), u = fx - i, w = fy - j, t = fz - k; P.fill(0);
  for (let c = 0; c < 8; c++) {
    const a = c & 1, b = (c >> 1) & 1, d = c >> 2, g = (a ? u : 1 - u) * (b ? w : 1 - w) * (d ? t : 1 - t); if (g === 0) continue; const q = ((k + d) * ny + j + b) * nx + i + a;
    for (let n = 0; n < 4; n++) P[n] += v.data[4 * q + n] * g;
    if (v.dirs) { const L = (v.data[4 * q] * 0.3 + v.data[4 * q + 1] * 0.59 + v.data[4 * q + 2] * 0.11) * g / 127, W = v.data[4 * q + 3] * g / 127; for (let n = 0; n < 3; n++) { P[4 + n] += v.dirs[8 * q + n] * L; P[7 + n] += v.dirs[8 * q + 3 + n] * W; } P[10] += v.dirs[8 * q + 6] * L; P[11] += v.dirs[8 * q + 7] * W; }
  }
  const lum = P[0] * 0.3 + P[1] * 0.59 + P[2] * 0.11, sl = lum > 1e-5 ? Math.min(1, Math.hypot(P[4], P[5], P[6]) / lum) : 0, sw = P[3] > 1e-5 ? Math.min(1, Math.hypot(P[7], P[8], P[9]) / P[3]) : 0;
  const lp = look.lampPower, r = P[0] * lp * look.lampTint.r, gg = P[1] * lp * look.lampTint.g, bb = P[2] * lp * look.lampTint.b, wr = P[3] * look.window.r, wg = P[3] * look.window.g, wb = P[3] * look.window.b;
  // lamps and windows each have their direction; the sum leans toward the stronger at this hour. Where they pull apart, the rest is fill
  const wl = wr * 0.3 + wg * 0.59 + wb * 0.11, kx = P[4] * lp + (P[3] > 1e-5 ? P[7] / P[3] * wl : 0), ky = P[5] * lp + (P[3] > 1e-5 ? P[8] / P[3] * wl : 0), kz = P[6] * lp + (P[3] > 1e-5 ? P[9] / P[3] * wl : 0), kl = Math.hypot(kx, ky, kz), full = lum * lp * sl + wl * sw, one = full > 1e-6 ? Math.min(1, kl / full) : 0;
  const a = sl * one, b = sw * one, amb = look.ambient;
  // up and down: never below nothing, and their mean stays the soft light that was there. Rooms on the quick bake have no measure: a mild 15% from above
  const la = 1 - a, wa = 1 - b, vl = v.dirs ? cl(lum > 1e-5 ? P[10] / lum : 0, la) + Math.min(0, Math.max(-la, lum > 1e-5 ? P[10] / lum : 0)) : 0.15 * la, vw = v.dirs ? cl(P[3] > 1e-5 ? P[11] / P[3] : 0, wa) + Math.min(0, Math.max(-wa, P[3] > 1e-5 ? P[11] / P[3] : 0)) : 0.15 * wa;
  for (let s = 0; s < 2; s++) { const o = s ? out.fillDown : out.fillUp, f = la + (s ? -vl : vl), h = wa + (s ? -vw : vw); o[0] = r * f + wr * h + amb; o[1] = gg * f + wg * h + amb; o[2] = bb * f + wb * h + amb; }
  out.key[0] = 4 * (r * a + wr * b); out.key[1] = 4 * (gg * a + wg * b); out.key[2] = 4 * (bb * a + wb * b);
  if (kl > 1e-6) { out.dir[0] = kx / kl; out.dir[1] = ky / kl; out.dir[2] = kz / kl; } else { out.dir[0] = 0; out.dir[1] = 1; out.dir[2] = 0; }
  return out;
}

/** The rooms' soft limit for strong light (material.ts: above 0.6 it is pressed toward 1.5), for a person: beside a window a white shirt is as
 *  bright as the white wall next to it and no brighter. Hue and the balance of key and fill stay. */
export function softLimit(o: PersonLight): PersonLight {
  const lum = (c: readonly number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], most = Math.max(lum(o.fillUp), lum(o.fillDown), (lum(o.fillUp) + lum(o.fillDown)) / 2 + lum(o.key)), over = most - 0.6; if (over <= 0) return o;
  const k = (0.6 + over / (1 + over / 0.9)) / most; for (const c of [o.fillUp, o.fillDown, o.key]) for (let i = 0; i < 3; i++) c[i] *= k; return o;
}
