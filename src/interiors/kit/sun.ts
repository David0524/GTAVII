/**
 * Sun patches (VISUAL_BAR "light through windows"): for every glazed street opening, a floor decal in its cell's glass
 * pass that the material lights only where a ray from the floor toward the sun passes through the opening (Pat.SunPatch,
 * runtime/material.ts). The sun direction is an interior-local runtime uniform, so the patch slides across the floor
 * with the time of day; mullion and transom shadows and a penumbra that widens with distance come from the shader.
 *
 * Per-vertex encoding: uv = (s, d) metres along the wall from the opening's centre and in from the wall; normal = the
 * wall's inward normal (the lateral axis is (-n.z, 0, n.x)); pat.p = the opening's half-width; pat.e = floor(top * 100)
 * * 10 + sill (heights above the cell floor, sill < 10 m).
 */
import { type Kit } from './Kit';
import { Pat, type Mat } from './materials';

export function sunPatches(k: Kit) {
  const pv = k.cur;
  for (const p of k.portals) {
    if (p.b !== -1 || p.a < 0) continue;
    const cell = k.cells[p.a]; if (!cell || cell.variant || cell.outdoor) continue;
    const ys = p.pts.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), floorY = cell.box[1];
    const sill = y0 - floorY, top = y1 - floorY;
    if (sill < 0.25 || top - sill < 0.5 || sill > 3) continue;   // doors (they start at the floor) and clerestories are skipped
    // the bottom edge: the two lowest corners
    const bot = [...p.pts].sort((a, b) => a[1] - b[1]).slice(0, 2);
    let ux = bot[1][0] - bot[0][0], uz = bot[1][2] - bot[0][2]; const W = Math.hypot(ux, uz); if (W < 0.4) continue;
    ux /= W; uz /= W;
    const cx = (bot[0][0] + bot[1][0]) / 2, cz = (bot[0][2] + bot[1][2]) / 2;
    let nx = uz, nz = -ux;   // perpendicular; point it into the cell
    const bx = (cell.box[0] + cell.box[3]) / 2, bz = (cell.box[2] + cell.box[5]) / 2;
    if ((bx - cx) * nx + (bz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    const lx = -nz, lz = nx;   // the lateral axis the shader uses
    // extent: in from the wall to the far side of the cell box (at most 5 m), along the wall to the box (at most 3 m past
    // each jamb); boxes are axis-aligned and so are nearly all walls
    const reach = (ox: number, oz: number, dx: number, dz: number) => {
      let t = Infinity;
      if (Math.abs(dx) > 1e-6) t = Math.min(t, ((dx > 0 ? cell.box[3] : cell.box[0]) - ox) / dx);
      if (Math.abs(dz) > 1e-6) t = Math.min(t, ((dz > 0 ? cell.box[5] : cell.box[2]) - oz) / dz);
      return Math.max(0, t);
    };
    const D = Math.min(5, reach(cx, cz, nx, nz) - 0.02), sP = Math.min(W / 2 + 3, reach(cx, cz, lx, lz) - 0.02), sN = Math.min(W / 2 + 3, reach(cx, cz, -lx, -lz) - 0.02);
    if (D < 0.3 || sP + sN < 0.4) continue;
    const mat = { c: [1, 1, 1], pat: Pat.SunPatch, p: W / 2, wear: 0, e: Math.floor(top * 100) * 10 + sill } as unknown as Mat;
    k.use(p.a);
    k.quad([cx - lx * sN + nx * 0.02, floorY + 0.024, cz - lz * sN + nz * 0.02], [lx * (sN + sP), 0, lz * (sN + sP)], [nx * D, 0, nz * D], [nx, 0, nz], mat, { glass: true, tess: 99, uv0: [-sN, 0.02] });
  }
  k.use(pv);
}
