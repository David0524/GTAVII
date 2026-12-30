/**
 * Bar and lunchroom furniture. The bentwood chair is the common No. 18 pattern: a round seat 41 cm across at 46 cm, two hoops for
 * a back to 87 cm, a ring tying the legs. Frame: the sitter faces local -z, as every chair here.
 */
import type { Kit } from './Kit';
import { M, type Mat, tint } from './materials';
import { toWorld, type Frame } from './props';
export function bentwoodChair(k: Kit, f: Frame, mat: Mat = tint(M.woodDark, '#4a2a18', { wear: 0.7 })) {
  const n = k.low ? 4 : 7, P = (lx: number, y: number, lz: number): [number, number, number] => { const [x, z] = toWorld(f, lx, lz); return [x, y, z]; };
  const [sx, sz] = toWorld(f, 0, 0), run = (pts: [number, number, number][], r: number) => { for (let q = 1; q < pts.length; q++) k.tube(pts[q - 1], pts[q], r, mat, n); };
  k.cyl(sx, 0.435, sz, 0.205, 0.028, mat, k.low ? 10 : 20);
  if (!k.low) k.cyl(sx, 0.463, sz, 0.178, 0.004, tint(mat, '#8a6038', { wear: 0.9 }), 20);   // the seat worn pale
  for (const s of [-1, 1]) run([P(s * 0.15, 0.44, -0.13), P(s * 0.165, 0.22, -0.15), P(s * 0.19, 0, -0.185)], 0.014);   // front legs
  // the back legs and the outer hoop are one bent rod
  const hoop = (w: number, y0: number, top: number, z0: number, lean: number, seg: number) => Array.from({ length: seg + 1 }, (_, q) => { const a = Math.PI * (1 - q / seg), c = Math.cos(a), h = Math.sin(a); return P(c * w, y0 + h * (top - y0), z0 + h * lean); });
  const S = k.low ? 5 : 10;
  for (const s of [-1, 1]) run([P(s * 0.195, 0, 0.225), P(s * 0.18, 0.24, 0.19), P(s * 0.175, 0.46, 0.165), P(s * 0.19, 0.62, 0.185)], 0.015);
  run(hoop(0.19, 0.62, 0.87, 0.185, 0.05, S), 0.015); run([P(-0.105, 0.46, 0.17), P(-0.12, 0.6, 0.185)], 0.01); run([P(0.105, 0.46, 0.17), P(0.12, 0.6, 0.185)], 0.01); run(hoop(0.12, 0.6, 0.79, 0.185, 0.035, S), 0.01);
  if (!k.low) run(Array.from({ length: 13 }, (_, q) => { const a = (q / 12) * Math.PI * 2; return P(Math.cos(a) * 0.155, 0.23, Math.sin(a) * 0.155 + 0.01); }), 0.008);   // the leg ring
  k.collider({ c: [f.x, 0.25, f.z], h: [0.22, 0.25, 0.22], yaw: f.yaw, breakable: 'chair' });
}
