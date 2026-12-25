/** Row houses whose 1974 front is on record (docs/exteriors, building research): what the record says goes over what the kit drew by lot. Keyed by the map's id. */
import type { BuildingSpec, FloorSpec } from './facade';
import type { MatKey } from './kit';
const LIME: MatKey = 'limestone_smooth';
export const RECORDED: Record<number, (s: BuildingSpec) => BuildingSpec> = {
  /** Brunswick Building, 225 Fifth Avenue (Kimball & Donnell, 1907), all of E 26th to E 27th: three floors of light stone with tall piers, a close grid of single
   *  windows in dark red-brown brick, small balconies near the top, a very deep cornice, 13 storeys (confidence C: the city's photograph of the 1980s, block 856) */
  3990: (s) => ({ ...s,
    name: 'Brunswick Building', heads: 'lintel', crown: 'corbel', reveal: 0.24, tint: { ...s.tint, brick: [0.52, 0.5, 0.52], limestone_smooth: [0.86, 0.85, 0.83], stone: [0.86, 0.85, 0.83] },
    floors: [
      { kind: 'shop', h: 5.2, mat: LIME, trim: LIME, courseAbove: 0.36 },
      ...[0, 1].map((i): FloorSpec => ({ kind: 'single', h: 4.0, mat: LIME, trim: LIME, surround: false, w: 1.35, sill: 0.7, head: 3.2, courseAbove: i ? 0.5 : undefined })),
      ...Array.from({ length: 9 }, (_, i): FloorSpec => ({ kind: 'single', h: 3.4, mat: 'brick', trim: 'stone', w: 1.1, sill: 0.7, head: 2.75, surround: i === 8 ? undefined : false, balcony: i === 8, courseAbove: i === 7 ? 0.32 : undefined })),
      { kind: 'single', h: 3.2, mat: 'brick', trim: 'stone', w: 1.1, sill: 0.7, head: 2.5, surround: false },
    ],
    cornice: { h: 3.0, proj: 1.7, frieze: LIME, corbel: LIME, cap: LIME, deep: { pitch: 1.2 } },
    piers: { fromFloor: 1, toFloor: 2, mat: LIME, w: 0.8, proj: 0.28, order: true, every: 2 },
    faces: s.faces.map((f) => ({ ...f, bay: 2.4, margin: 0.9, fireEscape: undefined })),
  }),
};
