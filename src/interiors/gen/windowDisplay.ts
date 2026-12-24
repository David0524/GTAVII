/** Age and light at shop scale for the detailed shops. (Their windows are dressed by gen/tradeWindows.ts.) */
import { M, tint } from '../kit/materials';
import { WALL_T, PARTY, type GenCtx } from './common';
import { smokeStain } from '../kit/wear';
import { wornLane } from './heroes/pennDress';

/**
 * The Corwin/Arden lessons at shop scale (oversight, slice sidewalk v1: "flat cream walls with even light, a hospital"):
 * the fill cut so the tubes fall off and the corners go dark, a nicotine gradient high on the long walls, a dirt band at
 * the skirting, a worn lane from the door to the back counter. Slice units only, after the generator; local, no rolls.
 */
export function shopAge(c: GenCtx) {
  const { k, unit: u } = c;
  const ci = k.cells.findIndex((cc) => cc.name === 'shop'); if (ci < 0) return;
  const [x0, , z0, x1, H, z1] = k.cells[ci].box as number[];
  k.fillOf(ci, 0.3);
  // the tubes a little dimmer (aged diffusers; no color shift, the lamps keep their own white): falloff and dark corners instead of an even wash
  const own = k.cells[ci].win !== undefined;   // the W 23rd St row sets its own light (rowShops.ts rowLight) and floor wear
  if (!own) for (const L of k.lights) if (L.cell === ci) { L.intensity *= 0.76; }
  const pv = k.cur; k.use(ci);
  const DIRT = tint(M.concrete, '#3e362c');
  for (const [wx, nx] of [[PARTY, 1], [u.w - PARTY, -1]] as [number, number][]) {
    smokeStain(k, wx, z0 + 0.3, wx, z1 - 0.2, nx, 0, H - 1.3, H - 0.02);
    const a = wx + nx * 0.003, b = wx + nx * 0.005; k.box(Math.min(a, b), 0, z0 + 0.3, Math.max(a, b), 0.12, z1 - 0.2, DIRT, { occlude: false });
  }
  if (!own) wornLane(k, u.door.t, WALL_T + 0.4, (x0 + x1) / 2, z1 - 1.4, 0.9, 0, u.kind === 'bar' ? [0.3, 0.24, 0.19] : u.kind === 'diner' ? [0.5, 0.48, 0.44] : undefined);
  k.use(pv);
}
