/**
 * Art cards draw unlit (one shared atlas material), so paper in a dark room read as glowing white (oversight, Corwin v2).
 * shadeArtCards sets ArtSlotOut.shade for cards from index `from` inside a box: the lamps that reach each card, inverse
 * square with a facing term; uplighters ('neon') count at a third; lit signs keep 1. The runtime card material and the
 * gallery multiply by it (default 1, so rooms that never call this are unchanged).
 * It also sets ArtSlotOut.sky, the daylight through the street windows (inverse square from each pane, facing), which the
 * card material adds by day in the window's colour.
 */
import type { Kit } from './Kit';

export function shadeArtCards(k: Kit, from: number, box: [number, number, number, number, number, number], floor = 0.16, gain = 0.55) {
  const [x0, y0, z0, x1, y1, z1] = box;
  const panes = k.portals.filter((p) => p.b === -1).map((p) => { const [a, b, , d] = p.pts, c = [0, 1, 2].map((q) => (b[q] + d[q]) / 2), area = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); return { c, area }; });
  for (let i = from; i < k.art.length; i++) {
    const a = k.art[i]; if (/litsign/.test(a.art ?? '')) continue;
    if (a.x < x0 || a.x > x1 || a.z < z0 || a.z > z1 || a.y < y0 || a.y > y1) continue;
    const nx = a.ny ? 0 : a.nx, ny = a.ny ? 1 : 0, nz = a.ny ? 0 : a.nz; let E = 0;
    for (const L of k.lights) {
      if (L.x < x0 - 0.5 || L.x > x1 + 0.5 || L.z < z0 - 0.5 || L.z > z1 + 0.5 || L.y < y0 - 0.5 || L.y > y1 + 0.5) continue;
      const dx = L.x - a.x, dy = L.y - a.y, dz = L.z - a.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1;
      const facing = Math.max(0.1, (dx * nx + dy * ny + dz * nz) / d), lum = L.color[0] * 0.3 + L.color[1] * 0.59 + L.color[2] * 0.11;
      E += (L.kind === 'neon' ? 0.33 : 1) * L.intensity * lum * facing / (d2 + 0.3);
    }
    let sky = 0; for (const p of panes) { const dx = p.c[0] - a.x, dy = p.c[1] - a.y, dz = p.c[2] - a.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1; sky += p.area * Math.max(0.12, (dx * nx + dy * ny + dz * nz) / d) * Math.abs(dz) / d / (Math.PI * (d2 + 0.5)); }
    a.sky = Math.min(0.13, sky * 0.3);   // (the slice shops' window tint carries a gain of ~4)
    a.shade = Math.max(floor, Math.min(1.05, floor + gain * E));
  }
}
