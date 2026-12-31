/**
 * What stands in a neck: the two cords from behind the ears to the pit of the throat, the hollow in front of each, a man's
 * Adam's apple, and with age two slack bands under the chin and a few lines across. Ours was a smooth tube as wide as the
 * jaw (Nick, boards 1 to 3). Moved into the built vertices once, in the body's skin and in the head's strip of neck by the
 * same rule, so the two stay welded; nothing is paid per frame. ?plainneck: as before
 */
import * as THREE from 'three/webgpu';

export const PLAIN_NECK = typeof location !== 'undefined' && location.search.includes('plainneck');
export interface NeckForm { /** the jaw's underside, height */ y: number; /** the neck's middle, depth */ z: number; man: number; /** 0 at 30, 1 at 65 and over */ old: number; /** 0 heavy .. 1 lean */ lean: number; /** left and right cords differ */ uneven: number }

/** how dark a shaved beard shows on a man's throat (0..1): little after a morning's shave, more on those whose faces wear a shadow by noon */
const SHADOW: Record<string, number> = { nick_varelas: 1, teddy_arce: 0.7 };
export function beardOf(hero: string | undefined, a: { sex: number; facialHair: string }): number { return a.sex < 0.5 || PLAIN_NECK ? 0 : SHADOW[(hero ?? '').replace(/^char\./, '')] ?? (a.facialHair === 'stubble' || a.facialHair === 'beard' ? 0.8 : 0.3); }

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x: number, s: number) => Math.exp(-(x * x) / (s * s));

/** how far the skin stands out from the smooth neck at a point (m) */
export function neckRise(f: NeckForm, x: number, y: number, z: number): number {
  const d = f.y - y, on = sm(0.002, 0.02, d) * (1 - sm(0.1, 0.14, d)); if (on <= 0) return 0;
  const dz = z - f.z, r = Math.hypot(x, dz); if (r > 0.1 || r < 0.02) return 0;
  const a = Math.atan2(Math.abs(x), dz), side = 1 + (x > 0 ? 1 : -1) * f.uneven * 0.18;
  // the cord: under the ear at the jaw, at the pit of the throat a hand's breadth lower
  const t = Math.min(1, Math.max(0, (d + 0.02) / 0.13)), s = (a - (1.5 + (0.2 - 1.5) * t ** 0.85)) * r, k = (0.55 + 0.75 * f.lean) * (0.5 + 0.6 * f.man) * side;
  let h = k * (0.0021 * bell(s, 0.0075) - 0.0027 * bell(s + 0.018, 0.0105));
  // between jaw and collar a neck draws in at the sides
  h -= (0.0015 + 0.0013 * f.man) * (0.5 + 0.5 * f.lean) * bell(d - 0.035, 0.03) * sm(0.7, 1.3, a) * (1 - sm(2, 2.5, a));
  if (f.man > 0) { const v = d - 0.036; h += f.man * ((0.0036 + 0.0012 * f.lean) * bell(x, 0.0105) * bell(v, v < 0 ? 0.008 : 0.015) - 0.001 * bell(Math.abs(x) - 0.021, 0.011) * bell(v, 0.02)) * sm(1.2, 0.6, a); }
  h += f.old * 0.0013 * bell(Math.abs(x) - 0.014, 0.0085) * (1 - sm(0.05, 0.085, d)) * sm(1, 0.5, a);
  return h * on;
}
/** where lines lie across a neck: two or three, lower in front than at the sides (0..1; the skin's own line relief is drawn there) */
export function neckLines(f: NeckForm, x: number, y: number, z: number): number {
  const d = f.y - y, a = Math.atan2(Math.abs(x), z - f.z), dip = 0.006 * Math.cos(a); if (a > 1.9) return 0;
  return Math.min(1, (0.35 + 0.65 * f.old) * (bell(d - 0.044 - dip, 0.006) + 0.8 * bell(d - 0.071 - dip, 0.006) + 0.5 * f.old * bell(d - 0.094 - dip, 0.005)));
}

type At = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** moves a mesh's skin by the form; `skin` says which vertices are skin, `limit` how far out a point may stand (a collar); `rim`: the head's lower edge; `lines`: draw lines, well below it */
export function carveNeck(g: THREE.BufferGeometry, f: NeckForm, skin: (v: number) => boolean, limit?: (x: number, y: number, z: number) => number, lines = false, rim?: (x: number, z: number) => number): number {
  const P = g.attributes.position as At, N = g.attributes.normal as At, U = g.attributes.uv as At, e = 0.0015; let n = 0;
  for (let v = 0; v < P.count; v++) {
    const y = P.getY(v); if (y > f.y || y < f.y - 0.14 || !skin(v)) continue;
    const x = P.getX(v), z = P.getZ(v), dz = z - f.z, r = Math.hypot(x, dz); if (r > 0.1 || r < 0.02) continue;
    const join = rim ? rim(x, z) - y : 1; if (lines && U) U.setX(v, neckLines(f, x, y, z) * sm(0.01, 0.026, join)); // (only well under the head's edge: the strip above it has its own relief, and the skin must match across)
    const calm = 1 - 0.55 * bell(join, 0.012); /* (flatter where head and body meet: across a cord the two edges parted, Marjorie) */
    const h = neckRise(f, x, y, z) * calm, gx = (neckRise(f, x + e, y, z) - neckRise(f, x - e, y, z)) / (2 * e) * calm, gy = (neckRise(f, x, y + e, z) - neckRise(f, x, y - e, z)) / (2 * e) * calm, gz = (neckRise(f, x, y, z + e) - neckRise(f, x, y, z - e)) / (2 * e) * calm;
    if (!h && !gx && !gy && !gz) continue;
    let q = r + h; if (limit && h > 0) { const m = limit(x, y, z); if (m > 0) q = Math.max(r, Math.min(q, m)); }
    P.setXYZ(v, (x / r) * q, y, f.z + (dz / r) * q);
    const nx = N.getX(v), ny = N.getY(v), nz = N.getZ(v), dn = gx * nx + gy * ny + gz * nz, ax = nx - gx + dn * nx, ay = ny - gy + dn * ny, az = nz - gz + dn * nz, l = Math.hypot(ax, ay, az) || 1;
    N.setXYZ(v, ax / l, ay / l, az / l); n++;
  }
  if (n) { P.needsUpdate = true; N.needsUpdate = true; if (lines && U) U.needsUpdate = true; }
  return n;
}
