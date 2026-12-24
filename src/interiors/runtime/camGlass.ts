/**
 * A room's window glass as triangles for the camera alone (G.GLASS): the panes have no collider, so the camera's arm went
 * through the shop front and looked at him from the sidewalk while he stood at the counter (playtest). People, bullets and
 * lines of sight do not meet it. Only upright panes `TALL` high or more: a counter's or a case's glass may stay between.
 */
import type { MeshArrays } from '../spec';

const TALL = 0.9;
/** Upright panes of these glass meshes, 9 numbers a triangle, in the room's own space. */
export function camPanes(meshes: Iterable<Pick<MeshArrays, 'position' | 'index'> | null | undefined>): Float32Array {
  const out: number[] = [];
  for (const m of meshes) {
    if (!m) continue; const p = m.position, ix = m.index;
    for (let i = 0; i + 2 < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
      if (Math.max(p[a + 1], p[b + 1], p[c + 1]) - Math.min(p[a + 1], p[b + 1], p[c + 1]) < TALL) continue;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n = Math.hypot(nx, ny, nz);
      if (n < 1e-6 || Math.abs(ny) > 0.5 * n) continue;
      out.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
    }
  }
  return new Float32Array(out);
}

/**
 * The street side of a shop as panes, open at its street doors: an ordinary shop's window is the facade's, drawn there and
 * nowhere solid. The front is the room's own plane z = 0 (spec.ts `frame`), `box` the room's, a door [x0, x1, height].
 */
export function frontPanes(box: readonly number[], doors: readonly (readonly [number, number, number])[], top = 3.2): Float32Array {
  const out: number[] = [], y0 = box[1], y1 = Math.min(box[4], box[1] + top), z = 0.05;
  const quad = (a: number, b: number, lo: number) => { if (b - a > 0.02 && y1 - lo > 0.02) out.push(a, lo, z, b, lo, z, b, y1, z, a, lo, z, b, y1, z, a, y1, z); };
  let x = box[0]; for (const [a, b, h] of [...doors].sort((p, q) => p[0] - q[0])) { quad(x, Math.max(x, a), y0); quad(Math.max(x, a), b, y0 + h); x = Math.max(x, b); }
  quad(x, box[3], y0);
  return new Float32Array(out);
}
