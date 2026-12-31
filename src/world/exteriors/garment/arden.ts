/**
 * Behind the Hotel Arden, for the chase over the roofs (mission M8, narrative's route of Dec 24): the hotel's five-floor rear wing with its fire
 * escape on W 39th, a 2 m shaft beside it, and on the 18 m roof across the shaft a water tank on a steel platform and a stair bulkhead. The wing
 * stands where the map had an invented house; heights and outline: docs/exteriors/garment_massing.json, building 522.
 */
import type { BuildingSpec } from '../facade';
import { rowSpec } from '../rowKit';
import { earclip } from '../mass';

type P2 = [number, number]; type V3 = [number, number, number];
export const WING_H = 19, LOW_ROOF = 18;
const WING: P2[] = [[-933, -1297.78], [-927.06, -1297.78], [-926.8, -1283.11], [-910.11, -1283.11], [-910.06, -1267.51], [-923.82, -1267.51], [-923.82, -1264.38], [-933, -1264.38]];
/** the invented house's own outline: the whole old shell goes */
const OLD = [-927.0, -1283.1, -926.8, -1283.1, -910.1, -1283.1, -910.1, -1267.5, -923.8, -1267.5, -923.8, -1264.4, -934.9, -1264.4, -934.9, -1278.0, -935.0, -1297.8, -927.1, -1297.8];
/** world x, z; heights over the street, m. For engine's collision and gameplay's markers too (docs/exteriors/ENGINE_REQUEST_GARMENT.md) */
export const CHASE = {
  shaft: { x: [-934.99, -933] as P2, z: [-1297.78, -1264.38] as P2 },
  bulkhead: { x: [-941.6, -939] as P2, z: [-1274.5, -1270.5] as P2, h: 2.7 },
  platform: { x: [-941.4, -937.4] as P2, z: [-1285.6, -1281.6] as P2, h: 2.6 },
  tank: { x: -939.4, z: -1283.6, r: 1.35, h: 3.1 },
};
const seatOf = (p: P2[]) => p;
function wing(): BuildingSpec[] {
  const r = rowSpec({ id: 522, address: 'HOTEL ARDEN, REAR WING', year: 1898, h: WING_H, style: 3, faces: [[-927.06, -1297.78, -933, -1297.78, [[1.1, 1.0, 13]]]], lots: [[-933, -1297.78, -933, -1264.38, 0]], fills: [] }).spec;
  r.id = 'arden_wing'; r.seat = seatOf(WING); r.cut = { ring: OLD, h: 25.7 }; r.faces[0].fireEscape = undefined; /* (interiors draw the one she climbs, gen/heroes/ardenRoofs.ts: two stood inside each other) */ r.tint = { ...r.tint, brick: [0.62, 0.66, 0.78] }; r.blades = [];
  const roof: BuildingSpec = { ...r, id: 'arden_wing_roof', cut: undefined, faces: [], lots: [], floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, piers: undefined, build: (k, oy) => { k.resetState(); k.grime = 0.8; for (const t of earclip(WING)) { const v = t.map((i): V3 => [WING[i][0], oy + WING_H, WING[i][1]]), up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0; k.worldPoly('roof', up ? v : [v[0], v[2], v[1]], [0, 1, 0]); } } };
  return [r, roof];
}
/** what stands on the low roof of the building across the shaft; `of`: that building's ground part, whose seat it shares */
export function roofThings(of: BuildingSpec): BuildingSpec {
  const { bulkhead: B, platform: P, tank: T } = CHASE;
  return { id: 'arden_roofthings', name: 'water tank and stair bulkhead', address: '', gameId: of.gameId, bbox: [P.x[0], P.x[1], P.z[0], B.z[1]], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: LOW_ROOF, reveal: 0, faces: [], blades: [], seat: of.seat,
    build: (k, oy, lod, t) => {
      const y = LOW_ROOF; // frames along +x: s = x - x0, outward -z ... (a → b westward looks north)
      { // the bulkhead: brick, a coping, a tin door on the side facing the tank
        const w = B.x[1] - B.x[0], l = B.z[1] - B.z[0]; k.f = t.frameFor([B.x[1], B.z[0]], [B.x[0], B.z[0]], oy).fr; k.resetState(); k.grime = 0.85; const e = 0.12, m = w / 2; // (a hand's breadth inside interiors' own brick stairhead, which stands here when one is near: in one plane the two flickered; the doorway stays open for their stair)
        k.col = [0.7, 0.75, 0.8]; k.box('brick', e, w - e, y - 0.05, y + B.h, -l + e, -e, ['bottom', 'front']); k.wall('brick', e, m - 0.5, y - 0.05, y + B.h, -e); k.wall('brick', m + 0.5, w - e, y - 0.05, y + B.h, -e); k.wall('brick', m - 0.5, m + 0.5, y + 2.12, y + B.h, -e); k.col = null; k.grime = 0.7; k.box('stone', 0.02, w - 0.02, y + B.h, y + B.h + 0.1, -l + 0.02, -0.02, ['bottom']);
      }
      { // the tank: cedar staves and hoops under a cone, on a steel platform a person can climb to
        const w = P.x[1] - P.x[0], l = P.z[1] - P.z[0]; k.f = t.frameFor([P.x[1], P.z[0]], [P.x[0], P.z[0]], oy).fr; k.resetState(); k.grime = 0.8; const top = y + P.h, cs = P.x[1] - T.x, cd = -(T.z - P.z[0]);
        k.box('iron', 0, w, top - 0.16, top, -l, 0, []); for (const s of [0.12, w - 0.12]) for (const d of [-0.12, -l + 0.12]) k.bar('iron', [s, y, d], [s, top - 0.1, d], 0.16);
        if (lod < 2) { k.bar('iron', [0.12, y, -0.12], [w - 0.12, top - 0.2, -0.12], 0.05); k.bar('iron', [w - 0.12, y, -0.12], [0.12, top - 0.2, -0.12], 0.05); const x = w - 0.7; for (const q of [-0.22, 0.22]) k.bar('iron', [x + q, y, 0.08], [x + q, top + 0.9, 0.08], 0.05); for (let v = y + 0.3; v < top; v += 0.32) k.bar('iron', [x - 0.22, v, 0.08], [x + 0.22, v, 0.08], 0.03); }
        const seg = lod === 2 ? 8 : 16; k.col = [0.17, 0.125, 0.09]; k.cyl('paint', cs, cd, top, top + T.h, T.r, T.r * 0.96, seg); k.col = [0.1, 0.1, 0.1]; k.lathe('paint', [cs, top + T.h, cd], [0, 1, 0], [[T.r * 1.08, 0], [0.05, 0.95]], seg, [true, false]);
        if (lod < 2) for (let i = 1; i < 6; i++) k.cyl('paint', cs, cd, top + (T.h * i) / 6, top + (T.h * i) / 6 + 0.05, T.r + 0.02, T.r + 0.02, seg, [false, false]); k.col = null;
      }
      k.resetState();
    },
    proxy: (k, oy, t) => { // plain shadow casters: the bulkhead, the platform and the tank as boxes and a drum
      const y = LOW_ROOF; k.f = t.frameFor([B.x[1], B.z[0]], [B.x[0], B.z[0]], oy).fr; k.box('shadow', 0, B.x[1] - B.x[0], y, y + B.h, -(B.z[1] - B.z[0]), 0, ['bottom']);
      const w = P.x[1] - P.x[0], l = P.z[1] - P.z[0], top = y + P.h; k.f = t.frameFor([P.x[1], P.z[0]], [P.x[0], P.z[0]], oy).fr; k.box('shadow', 0, w, top - 0.16, top, -l, 0, []); k.cyl('shadow', P.x[1] - T.x, -(T.z - P.z[0]), top, top + T.h + 0.5, T.r, T.r * 0.8, 8);
      for (const s of [0.12, w - 0.12]) for (const d of [-0.12, -l + 0.12]) k.bar('shadow', [s, y, d], [s, top, d], 0.16);
    } };
}
export const ARDEN = wing();
