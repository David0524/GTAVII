/** The shop storey of Herald Square's fronts, for interiors: npx tsx tools/exteriors/heraldbays.ts > docs/exteriors/herald_bays.json
 *  Same fields as row_bays.json (tools/exteriors/rowbays.ts). `noShops`: department stores, a hotel and an office block whose fronts have no
 *  separate shops; only their story doors stay. */
import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings'; import { shopEdges } from '../../src/world/exteriors/facade'; import { W34 } from '../../src/world/exteriors/herald/w34'; import { N35 } from '../../src/world/exteriors/herald/north35'; import { WEST } from '../../src/world/exteriors/herald/west'; import { BACK_112, NELSON, NEW_YORKER, W33_130 } from '../../src/world/exteriors/herald/towerParts';
const fronts = ['mcalpin_base', 'marbridge', 'corner2519', ...Object.keys(W34).filter((id) => W34[id].floors[0].kind === 'shop'), ...Object.keys(WEST).filter((id) => WEST[id].floors[0].kind === 'shop'), ...Object.keys(N35).filter((id) => N35[id].floors[0]?.kind === 'shop')].map((id) => {
  const s = HERO_BUILDINGS[id], h = s.floors[0].h;
  return { id, building: s.gameId, address: s.address, shopHeight: +h.toFixed(3), glass: { setback: 0.35, sill: 0.55, transomBottom: +(h - 1.75).toFixed(3), head: +(h - 1.05).toFixed(3) }, pier: 0.55,
    faces: s.faces.map((q) => { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); return { a: q.a, b: q.b, length: +L.toFixed(2), pierCentres: shopEdges(q, L).map((v) => +v.toFixed(3)), doors: (q.doors ?? []).map((d) => ({ s: +d.s.toFixed(3), w: d.w, h: 2.25, kindId: d.kindId ?? 0 })) }; }) };
});
console.log(JSON.stringify({ noShops: [402, 1948, 4380, 4138, 4199, 4200, 4201, 4202, 5588, 5589], /* the stepped towers' shops lie in several records */ towerParts: { nelson_street: NELSON.map((p) => p[0]), newyorker_street: NEW_YORKER.map((p) => p[0]), back112_street: BACK_112.map((p) => p[0]), w33_130_street: W33_130.map((p) => p[0]) }, fronts }, null, 1));
