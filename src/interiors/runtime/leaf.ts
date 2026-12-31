/** Where a ray meets a door leaf that stands open. An open leaf has no collider (nobody is to be caught on it), so whoever asks "is his face to be seen from
 *  there" looked straight through it (M7: four lines of Ma's dinner were a picture of the kitchen door). In the room's own frame; `angle` as the leaf's
 *  rotation.y stands now; null: not within `len`. */
export function leafRay(hinge: readonly [number, number, number], w: number, h: number, angle: number, o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, len: number): number | null {
  const ux = Math.cos(angle), uz = -Math.sin(angle), nx = -uz, nz = ux, dn = d.x * nx + d.z * nz; if (Math.abs(dn) < 1e-6) return null;
  const t = ((hinge[0] - o.x) * nx + (hinge[2] - o.z) * nz) / dn; if (t < 0 || t > len) return null;
  const s = (o.x + d.x * t - hinge[0]) * ux + (o.z + d.z * t - hinge[2]) * uz, y = o.y + d.y * t - hinge[1];
  return s >= 0 && s <= w && y >= 0 && y <= h ? t : null;
}
