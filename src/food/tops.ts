/**
 * What a table top itself is lit with. A room's light points stand 0.25 to 0.5 m apart and take the lamps' direct light only every fourth
 * point, so the cone of a lamp pulled down over a table falls between them: a plate stood gray on a cloth six times as bright (Ma's, 19:00).
 * The tops carry their own baked light, corner by corner. It is noted here once when the room is built (the room lets its arrays go after
 * that), averaged over 8 cm, and a dish gets at least what the top under it shows, from the side where the top is brightest.
 */
import type { CellOut } from '../interiors/spec';
import { type LightLook, type PersonLight, lightInVolume, personLight, softLimit } from '../interiors/runtime/peopleLight';
import { pickCell } from '../interiors/runtime/locate';

const G = 0.08, H = 0.03, REACH = 4;
const lum = (c: readonly number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], key = (i: number, j: number, k: number) => (i + 8192) + (k + 8192) * 16384 + (j + 512) * 268435456;
/** middle x, y, z, lamp light r, g, b, window light, how many corners */
type Top = Float64Array;
export class Tops {
  private at = new Map<number, Top>(); private known = new Map<string, Float64Array | null>(); private raw = personLight();
  constructor(private cells: CellOut[]) {
    for (const c of cells) {
      if (c.variant) continue; const m = c.opaque, P = m.position, N = m.normal, L = m.light, n = P.length / 3, lo = c.box[1] + 0.3, hi = c.box[1] + 1.7; if (L.length < n * 4) continue;
      for (let v = 0; v < n; v++) {
        const y = P[3 * v + 1]; if (y < lo || y > hi || N[3 * v + 1] < 0.9 || m.pat[4 * v + 3] > 0) continue;   // not what glows by itself
        const x = P[3 * v], z = P[3 * v + 2], k = key(Math.floor(x / G), Math.floor(y / H), Math.floor(z / G)); let t = this.at.get(k); if (!t) this.at.set(k, t = new Float64Array(8));
        t[0] += x; t[1] += y; t[2] += z; for (let q = 0; q < 4; q++) t[3 + q] += L[4 * v + q]; t[7]++;
      }
    }
    for (const t of this.at.values()) for (let q = 0; q < 7; q++) t[q] /= t[7];
  }
  get size() { return this.at.size; }
  /** lamp r, g, b and window light of the top at a point, then the way to where the lamps strike it hardest (x, z); null: no top with corners near */
  private under(x: number, y: number, z: number): Float64Array | null {
    const id = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`, had = this.known.get(id); if (had !== undefined) return had;
    const i = Math.floor(x / G), j = Math.floor(y / H), k = Math.floor(z / G), out = new Float64Array(6); let sum = 0, bright = 0, bx = 0, bz = 0;
    for (let a = -REACH * 2; a <= REACH * 2; a++) for (let c = -REACH * 2; c <= REACH * 2; c++) for (let b = -1; b <= 1; b++) {
      const t = this.at.get(key(i + a, j + b, k + c)); if (!t || Math.abs(t[1] - y) > H) continue; const dx = t[0] - x, dz = t[2] - z, d2 = dx * dx + dz * dz, l = lum([t[3], t[4], t[5]]), B = l * l * l;
      bright += B; bx += dx * B; bz += dz * B; if (d2 > (REACH * G) ** 2) continue; const g = Math.exp(-d2 / 0.014) + 1e-6; sum += g; for (let q = 0; q < 4; q++) out[q] += t[3 + q] * g;
    }
    if (sum) { for (let q = 0; q < 4; q++) out[q] /= sum; if (bright > 0) { out[4] = bx / bright; out[5] = bz / bright; } }
    const r = sum ? out : null; this.known.set(id, r); return r;
  }
  /** lifts the light `l` (the room's own answer 12 cm over a dish at x, y, z, `dir` in the room's frame) to that of the top it stands on */
  lift(x: number, y: number, z: number, look: LightLook, l: PersonLight): PersonLight {
    const t = this.under(x, y - 0.12, z); if (!t) return l; const cell = pickCell(this.cells, [x, y, z])?.cell as CellOut | undefined; if (!cell?.irradiance) return l;
    const p = softLimit(lightInVolume(cell.irradiance, x, y, z, look, this.raw)), up = Math.max(0, p.dir[1]), W = [look.window.r, look.window.g, look.window.b], T = [look.lampTint.r, look.lampTint.g, look.lampTint.b], S = [0, 1, 2].map((q) => t[q] * look.lampPower * T[q] + t[3] * W[q] + look.ambient);
    const most = lum(S), over = most - 0.6, soft = over > 0 ? (0.6 + over / (1 + over / 0.9)) / most : 1, had = p.fillUp.map((v, q) => v + p.key[q] * up), hl = lum(had), more = S.map((v, q) => Math.max(0, v * soft - had[q])), ml = lum(more); if (hl < 1e-4 || ml < 0.08 * hl) return l;
    // `l` may stand at another level (the eye's adaptation): the same share more of it
    const k = lum(l.fillUp.map((v, q) => v + l.key[q] * Math.max(0, l.dir[1]))) / hl, h = Math.hypot(t[4], t[5]), lean = Math.max(0.24, Math.min(0.5, h)), dx = h > 0.03 ? t[4] / h * lean : 0.17, dz = h > 0.03 ? t[5] / h * lean : -0.17, n = Math.hypot(dx, 0.5, dz), dy = 0.5 / n;
    const a = lum(l.key), b = 0.78 * ml * k / dy, vx = l.dir[0] * a + dx / n * b, vy = l.dir[1] * a + dy * b, vz = l.dir[2] * a + dz / n * b, v = Math.hypot(vx, vy, vz) || 1, want = Math.max(0, l.dir[1]) * a + 0.78 * ml * k, fit = want / Math.max(1e-4, vy / v * (a + b));
    for (let q = 0; q < 3; q++) { const e = more[q] * k; l.key[q] = (l.key[q] + 0.78 * e / dy) * fit; l.fillUp[q] += 0.22 * e; l.fillDown[q] += 0.34 * e; }   // the lit top throws a third back up
    l.dir[0] = vx / v; l.dir[1] = vy / v; l.dir[2] = vz / v; return l;
  }
}
