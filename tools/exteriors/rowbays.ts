/** The shop storey of every row front, for interiors' slice.ts: npx tsx tools/exteriors/rowbays.ts > docs/exteriors/row_bays.json
 *  s = metres from the face's a end; the glass stands 0.35 m behind the wall face; heights are metres above the base (kerb top). */
import { ROW_FRONTS } from '../../src/world/exteriors/rowFronts'; import { ROWS } from '../../src/world/exteriors/buildings'; import { rowSpec, type RowPrev } from '../../src/world/exteriors/rowKit'; import { shopEdges } from '../../src/world/exteriors/facade';
const rows = Object.values(ROWS), SETTLED = ROWS.w23s; let prev: RowPrev | undefined; // (each row starts fresh, as buildings.ts does)
const out = rows.flatMap((ids) => ids.map((id, i) => ({ f: ROW_FRONTS.find((q) => q.id === id)!, i }))).map(({ f, i }) => {
  if (!i) prev = undefined;
  const r = rowSpec(f, prev); prev = r; const h = r.spec.floors[0].h;
  return { id: r.spec.id, building: f.id, address: f.address, settled: SETTLED.includes(f.id), shopHeight: +h.toFixed(3), glass: { setback: 0.35, sill: 0.55, transomBottom: +(h - 1.75).toFixed(3), head: +(h - 1.05).toFixed(3) }, pier: 0.55,
    faces: r.spec.faces.map((q) => { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); return { a: q.a, b: q.b, length: +L.toFixed(2), pierCentres: shopEdges(q, L).map((v) => +v.toFixed(3)), doors: (q.doors ?? []).map((d) => ({ s: d.s, w: d.w, h: 2.25, kindId: d.kindId ?? 0 })) }; }) };
});
console.log(JSON.stringify(out, null, 1));
