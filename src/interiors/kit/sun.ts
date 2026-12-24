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
import { type Kit, MeshB } from './Kit';
import { Pat, type Mat } from './materials';

export function sunPatches(k: Kit) {
  const pv = k.cur;
  const regions: { y: number; pts: [number, number][] }[] = [];
  for (const p of k.portals) {
    if (p.b !== -1 || p.a < 0) continue;
    const cell = k.cells[p.a]; if (!cell || cell.variant || cell.outdoor) continue;
    const ys = p.pts.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), floorY = cell.box[1];
    let sill = y0 - floorY, top = y1 - floorY, side = 0;
    // a glazed street door lets the sun in through its upper panel (Kit.door: glass from 42% of the leaf up), inside its stiles
    if (sill < 0.25) { const m = [0, 2].map((a) => (Math.min(...p.pts.map((q) => q[a])) + Math.max(...p.pts.map((q) => q[a]))) / 2), d = k.doors.find((q) => q.street && q.glazed && Math.abs(q.hinge[1] - y0) < 0.3 && Math.hypot(q.hinge[0] - m[0], q.hinge[2] - m[1]) < q.w + 0.4); if (d) { sill = d.h * 0.42 + 0.1; top = Math.min(top, d.h - 0.12); side = 0.1; } }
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
    const mat = { c: [1, 1, 1], pat: Pat.SunPatch, p: W / 2 - side, wear: 0, e: Math.floor(top * 100) * 10 + sill } as unknown as Mat;
    const mb = (cell.sun ??= new MeshB());
    const o: [number, number, number] = [cx - lx * sN + nx * 0.02, floorY + 0.024, cz - lz * sN + nz * 0.02];
    mb.quad(o, [lx * (sN + sP), 0, lz * (sN + sP)], [nx * D, 0, nz * D], [nx, 0, nz], mat, 99, [-sN, 0.02]);
    regions.push({ y: floorY, pts: [[o[0], o[2]], [o[0] + lx * (sN + sP), o[2] + lz * (sN + sP)], [o[0] + nx * D, o[2] + nz * D], [o[0] + lx * (sN + sP) + nx * D, o[2] + lz * (sN + sP) + nz * D]] });
  }
  // occluders (oversight v2: "tables cast a shadow block"): furniture-sized prop boxes standing on a patch floor inside a
  // patch's footprint, biggest footprint first, at most 12 (the material unrolls 12 slab tests)
  const cand: { b: number[]; a: number }[] = [];
  for (const c of k.contacts) {
    const dx = c[3] - c[0], dz = c[5] - c[2], dy = c[4] - c[1], area = dx * dz;
    if (area < 0.06 || dx > 3.2 || dz > 3.2 || dy < 0.25) continue;
    const r = regions.find((g) => c[1] >= g.y - 0.05 && c[1] <= g.y + 1.3 && c[4] >= g.y + 0.3 && c[4] <= g.y + 2.4 &&
      Math.max(...g.pts.map((q) => q[0])) + 0.3 > c[0] && Math.min(...g.pts.map((q) => q[0])) - 0.3 < c[3] && Math.max(...g.pts.map((q) => q[1])) + 0.3 > c[2] && Math.min(...g.pts.map((q) => q[1])) - 0.3 < c[5]);
    if (r) cand.push({ b: [c[0], c[1], c[2], c[3], c[4], c[5]], a: area });
  }
  cand.sort((a, b) => b.a - a.a);
  k.sunBoxes = cand.slice(0, 12).flatMap((c) => c.b);
  k.use(pv);
}
