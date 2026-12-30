/** The shop storeys of Chelsea's fronts, for interiors' fitBays.ts, in the format of docs/exteriors/row_bays.json: npx tsx tools/exteriors/chelsea/bays.ts > docs/exteriors/chelsea_bays.json
 *  s = metres from the face's a end; the glass stands 0.35 m behind the wall face; heights are metres above the base (kerb top). Fronts with a builder of their own
 *  (hotel, synagogue, library, La Perla, Penn South) are not in it: their doors are fixed one by one */
import { AREA_BUILDINGS } from '../../../src/world/exteriors/chelsea'; import { shopEdges } from '../../../src/world/exteriors/facade';
const out = Object.values(AREA_BUILDINGS).filter((b) => !b.build && b.floors[0]?.kind === 'shop').map((b) => { const h = b.floors[0].h;
  return { id: b.id, building: b.gameId, address: b.address, settled: true, shopHeight: +h.toFixed(3), glass: { setback: 0.35, sill: 0.55, transomBottom: +(h - 1.75).toFixed(3), head: +(h - 1.05).toFixed(3) }, pier: 0.55,
    faces: b.faces.map((q) => { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); return { a: q.a, b: q.b, length: +L.toFixed(2), pierCentres: q.kind === 'street' ? shopEdges(q, L).map((v) => +v.toFixed(3)) : [], ...(q.shopKind ? { shopKind: q.shopKind } : {}), doors: (q.doors ?? []).map((d) => ({ s: d.s, w: d.w, h: 2.25, kindId: d.kindId ?? 0 })) }; }) }; });
console.log(JSON.stringify(out, null, 1));
