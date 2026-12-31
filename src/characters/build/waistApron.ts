/**
 * A counterman's or cook's waist apron: one white sheet tied over the trousers, round the front and the hips, down to just above the knee, open
 * behind; a folded band and its two strings in a bow at the back. It hangs from the widest point above it (belly, hip, thigh) and goes with the
 * thighs, so it lies over the lap of a man who sits.
 */
import { JOINT_INDEX as JI } from '../rig';
import { PART } from './fields';
import type { AccCtx } from './accessories';
import { fabricMat } from './garments';
import type { MeshBuilder } from './MeshBuilder';

const WRAP = 1.95, LONG = 0.50, CLEAR = 0.017, NA = 72;

export function waistApron(ctx: AccCtx, mb: MeshBuilder) {
  const { shape, F, lod } = ctx, P = shape.pos, J = shape.joints, up = J[JI.pelvis * 3 + 1] + 0.10, cx = J[JI.pelvis * 3], cz = J[JI.pelvis * 3 + 2];
  const rows = lod === 0 ? 14 : lod === 1 ? 9 : 5, cols = lod === 0 ? 56 : lod === 1 ? 32 : 14, ys = Array.from({ length: rows + 1 }, (_, i) => up - LONG * (i / rows));
  // how far the body reaches in every direction at each height (a sheet over it: its support, not its hollows)
  const reach = ys.map(() => new Float32Array(NA));
  for (let v = 0; v < F.n; v++) {
    const part = F.part[v]; if (part === PART.armL || part === PART.armR || part === PART.head) continue; const y = P[v * 3 + 1]; if (y > up + 0.03 || y < up - LONG - 0.03) continue;
    const x = P[v * 3] - cx, z = P[v * 3 + 2] - cz;
    for (let i = 0; i <= rows; i++) if (Math.abs(ys[i] - y) < Math.max(0.02, LONG / rows)) for (let a = 0; a < NA; a++) { const t = (a / NA) * 2 * Math.PI, d = x * Math.sin(t) + z * Math.cos(t); if (d > reach[i][a]) reach[i][a] = d; }
  }
  for (let i = 1; i <= rows; i++) for (let a = 0; a < NA; a++) reach[i][a] = Math.max(reach[i][a], reach[i - 1][a] - 0.004);
  /** the point where the sheet's own direction meets the outline (the envelope of the supports) */
  const at = (i: number, t: number, out: number): [number, number, number] => {
    let r = 9; for (let a = 0; a < NA; a++) { const c = Math.cos((a / NA) * 2 * Math.PI - t); if (c > 0.2) r = Math.min(r, (reach[i][a] + CLEAR) / c); } r += out; return [cx + Math.sin(t) * r, ys[i], cz + Math.cos(t) * r];
  };
  const m = fabricMat({ ...ctx.outfit.top.fabric, color: '#e6e2d8', color2: '#d8d2c4', pattern: 'solid', rough: 0.9, sheen: 0.05, dirt: 0.25 }), thighY = J[JI.thigh_l * 3 + 1];
  const skin = (p: number[]): [number[], number[]] => { const k = Math.min(1, Math.max(0, (thighY - p[1] + 0.02) / 0.14)), s = Math.min(1, Math.max(0, 0.5 + (p[0] - cx) / 0.16)), left = J[JI.thigh_l * 3] > cx ? s : 1 - s; return [[JI.pelvis, JI.thigh_l, JI.thigh_r, 0], [1 - k, k * left, k * (1 - left), 0]]; };
  const sheet = (out: (i: number, u: number) => number, r0: number, r1: number, flip: boolean, wrap = WRAP) => {
    const b = mb.count, i0 = mb.indexCount, n = r1 - r0 + 1; for (let i = r0; i <= r1; i++) for (let k = 0; k <= cols; k++) { const u = (k / cols) * 2 - 1, p = at(i, u * wrap, out(i, u)), [j, w] = skin(p); mb.vertex(p, null, j, w, m, [u * 0.45, p[1]]); }
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < cols; k++) { const a = b + i * (cols + 1) + k, c = a + cols + 1; if (flip) { mb.tri(a, a + 1, c); mb.tri(a + 1, c + 1, c); } else { mb.tri(a, c, a + 1); mb.tri(a + 1, c, c + 1); } }
    mb.computeNormals(b, mb.count, i0);
  };
  const fold = (i: number, u: number) => { const d = i / rows; return d * d * (0.012 * Math.sin(u * 9.5 + 0.7) + 0.007 * Math.sin(u * 17 + 2)) + d * 0.012; }; // (loose cloth: slow waves towards the hem)
  sheet(fold, 0, rows, false); sheet((i, u) => fold(i, u) - 0.0018, 0, rows, true);
  // the band, 32 mm, and the strings that run on round the back
  const band = (wrap: number, from: number, y0: number, y1: number, o: number) => {
    const b = mb.count, i0 = mb.indexCount, N = lod === 0 ? 60 : 28; for (let k = 0; k <= N; k++) { const t = from + (wrap * k) / N; for (const [y, e] of [[y0, 0], [y0, o], [y1, o], [y1, 0]] as const) { const p = at(0, t, e); p[1] = up + y; mb.vertex(p, null, [JI.pelvis, 0, 0, 0], [1, 0, 0, 0], m, [t * 0.2, y]); } }
    for (let k = 0; k < N; k++) for (let r = 0; r < 3; r++) { const a = b + k * 4 + r; mb.tri(a, a + 4, a + 1); mb.tri(a + 1, a + 4, a + 5); } mb.computeNormals(b, mb.count, i0);
  };
  band(WRAP * 2, -WRAP, -0.016, 0.016, 0.003); band(2 * Math.PI - 2 * WRAP, WRAP, -0.007, 0.007, 0.0025);
  // the bow
  if (lod <= 1) for (const s of [-1, 1]) for (const [len, drop] of [[0.055, 0.018], [0.03, 0.15]]) {
    const o = at(0, Math.PI, 0.006), b = mb.count, i0 = mb.indexCount; for (let k = 0; k <= 5; k++) { const t = k / 5, x = o[0] + s * len * t, y = up - drop * t * (drop > 0.1 ? 1 : t) + (drop > 0.1 ? 0 : 0.012 * Math.sin(t * Math.PI)), z = o[2] - 0.006 * Math.sin(t * Math.PI); mb.vertex([x, y + 0.007, z], null, [JI.pelvis, 0, 0, 0], [1, 0, 0, 0], m, [t, 0]); mb.vertex([x, y - 0.007, z], null, [JI.pelvis, 0, 0, 0], [1, 0, 0, 0], m, [t, 1]); }
    for (let k = 0; k < 5; k++) { const a = b + k * 2; if (s < 0) { mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); } else { mb.tri(a, a + 1, a + 2); mb.tri(a + 1, a + 3, a + 2); } } mb.computeNormals(b, mb.count, i0);
  }
}
