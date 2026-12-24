/** Light stand-ins that cast the shadows of this area's hand-built fronts (docs/exteriors/KIT.md, Shadows): boxes in the 'shadow' material. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { buildHeroBuilding } from '../facade';
import { earclip } from '../mass';
import { collectPlans, type P2, type V3 } from './theater';

type Draw = NonNullable<BuildingSpec['proxy']>;
const S = 'shadow' as const;
/** walls half a metre behind their faces, a lip at the top; `lip` = how far the cornice stands out */
export const walls = (k: Kit, oy: number, t: FacadeTools, faces: { a: P2; b: P2 }[], y0: number, y1: number, lip = 0.4, back = 0.5) => { for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); if (L < 0.4) continue; k.f = fr; k.wall(S, 0.06, L - 0.06, y0, y1 - 0.1, -back); k.box(S, 0, L, y1 - Math.max(0.5, lip * 0.8), y1, -back, lip, ['back']); } };
export const roof = (k: Kit, oy: number, ring: P2[], y: number) => { for (const t of earclip(ring)) k.worldPoly(S, t.map((i) => [ring[i][0], oy + y, ring[i][1]] as V3), [0, 1, 0]); };
/** the usual front: its street walls, and whatever marquees its own drawing reports */
export function standIn(spec: BuildingSpec, lip = 0.4): Draw {
  return (k, oy, t) => { const seen: BuildingSpec = { ...spec, proxy: undefined }; walls(k, oy, t, spec.faces.filter((f) => f.kind !== 'party'), -1.5, spec.roofH, lip);
    for (const p of collectPlans(() => buildHeroBuilding(seen, 0, { night: true, lod: 2 }))) if (p.marquee) { const { fr, L } = t.frameFor(p.marquee.a, p.marquee.b, oy); k.f = fr; k.box(S, 0, L, 4.0, 6.4, 0.1, p.marquee.out, []); } };
}
/** a board on a roof, seen from both sides */
export const board = (a: P2, b: P2, y0: number, y1: number): Draw => (k, oy, t) => { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.box(S, 0, L, y0, y1, -0.3, 0, []); };
