/**
 * What stands behind a truck being unloaded in the Garment District (sim.tailgates()): bales of piece goods in burlap under steel bands, or cartons, stacked
 * two high on a pallet at the tailgate, one set down crooked. Within the truck's width; in the fronts' own plain material. Local space: the tailgate's
 * middle on the ground, +z the way the truck faces, so the load lies toward -z.
 */
import { Kit, frame, type Arrays } from '../kit';

type V3 = [number, number, number];
export function buildLoad(lod: 0 | 1, variant: number, kind: 'bales' | 'cartons'): Arrays {
  const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); k.resetState(); const M = 'roofkit' as const, rnd = (i: number) => { const v = Math.sin((variant + 3) * 12.9898 + i * 78.233 + (kind === 'bales' ? 0 : 5)) * 43758.5453; return v - Math.floor(v); };
  const WOOD: V3 = [0.24, 0.17, 0.1]; k.col = WOOD; for (const z of [-1.24, -0.8, -0.36]) k.box(M, -0.75, 0.75, 0, 0.09, z, z + 0.1, ['bottom'], 0.7, 0.5); if (lod) k.box(M, -0.75, 0.75, 0.09, 0.115, -1.26, -0.24, ['bottom']); else for (let i = 0; i < 6; i++) k.box(M, -0.75, 0.75, 0.09, 0.115, -1.26 + i * 0.178, -1.13 + i * 0.178, ['bottom'], 1, 0.7);
  /** a soft-edged block: the bale's sides bulge a little, the bands bite in */
  const bale = (x: number, y: number, z: number, w: number, h: number, d: number, i: number) => { const v = 0.8 + rnd(i) * 0.35, c: V3 = rnd(i + 9) < 0.6 ? [0.36 * v, 0.28 * v, 0.17 * v] : [0.42 * v, 0.4 * v, 0.35 * v], b = 0.05; k.col = c; k.box(M, x - w / 2 + b, x + w / 2 - b, y, y + h, z - d / 2 + b, z + d / 2 - b, ['bottom'], 1, 0.7); k.box(M, x - w / 2, x + w / 2, y + b, y + h - b, z - d / 2 + b * 0.6, z + d / 2 - b * 0.6, ['bottom'], 0.95, 0.65); k.box(M, x - w / 2 + b * 0.6, x + w / 2 - b * 0.6, y + b, y + h - b, z - d / 2, z + d / 2, ['bottom'], 0.95, 0.65);
    if (lod) return; k.col = [0.09, 0.085, 0.08]; for (const s of [-0.25, 0.25]) k.box(M, x + s * w - 0.012, x + s * w + 0.012, y, y + h + 0.004, z - d / 2 - 0.004, z + d / 2 + 0.004, ['bottom', 'left', 'right']); k.col = [0.05, 0.05, 0.055]; k.wall(M, x - 0.12, x + 0.1, y + h * 0.35, y + h * 0.62, z + d / 2 + 0.006); };
  const carton = (x: number, y: number, z: number, w: number, h: number, d: number, i: number) => { const v = 0.8 + rnd(i) * 0.35; k.col = [0.4 * v, 0.29 * v, 0.17 * v]; k.box(M, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, ['bottom'], 1, 0.7); if (lod) return; k.col = [0.52, 0.42, 0.27]; k.box(M, x - w / 2 - 0.002, x + w / 2 + 0.002, y + h - 0.09, y + h + 0.003, z - 0.03, z + 0.03, ['bottom']); if (rnd(i + 3) < 0.6) { k.col = [0.62, 0.6, 0.53]; k.wall(M, x - w * 0.34, x - w * 0.05, y + h * 0.3, y + h * 0.7, z + d / 2 + 0.003); } };
  const y0 = 0.115;
  if (kind === 'bales') { bale(-0.37, y0, -0.74, 0.7, 0.52, 0.92, 1); bale(0.37, y0, -0.76, 0.7, 0.5, 0.9, 2); bale(-0.08 + rnd(20) * 0.14, y0 + 0.51, -0.76, 0.72, 0.5, 0.9, 3); }
  else for (let row = 0, i = 0; row < 3; row++) for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++, i++) if (row < 2 || rnd(i) < 0.45) carton(-0.49 + a * 0.49 + (rnd(i + 30) - 0.5) * 0.04, y0 + row * 0.385, -0.99 + b * 0.49 + (rnd(i + 40) - 0.5) * 0.04, 0.45, 0.38, 0.45, i);
  k.resetState(); return k.finish()[M]!;
}
