/** The shop storey of Herald Square's fronts, for interiors: npx tsx tools/exteriors/heraldbays.ts > docs/exteriors/herald_bays.json; with an id pattern, any other area: heraldbays.ts '^tl' > docs/exteriors/tenderloin_bays.json
 *  Same fields as row_bays.json (tools/exteriors/rowbays.ts). `noShops`: department stores, a hotel and an office block whose fronts have no
 *  separate shops; only their story doors stay. */
import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings'; import { shopEdges } from '../../src/world/exteriors/facade'; import { W34 } from '../../src/world/exteriors/herald/w34';
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const fronts = (only ? Object.keys(HERO_BUILDINGS).filter((id) => only.test(id) && HERO_BUILDINGS[id].floors[0].kind === 'shop') : ['mcalpin_base', 'marbridge', 'corner2519', ...Object.keys(W34).filter((id) => W34[id].floors[0].kind === 'shop')]).map((id) => {
  const s = HERO_BUILDINGS[id], h = s.floors[0].h;
  return { id, building: s.gameId, address: s.address, shopHeight: +h.toFixed(3), glass: { setback: 0.35, sill: 0.55, transomBottom: +(h - 1.75).toFixed(3), head: +(h - 1.05).toFixed(3) }, pier: 0.55,
    faces: s.faces.map((q) => { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); return { a: q.a, b: q.b, length: +L.toFixed(2), pierCentres: shopEdges(q, L).map((v) => +v.toFixed(3)), doors: [...(q.doors ?? []).map((d) => ({ s: +d.s.toFixed(3), w: d.w, h: 2.25, kindId: d.kindId ?? 0 })), ...(q.freight ?? []).map((i) => { const e = shopEdges(q, L); return { s: +((e[i] + e[i + 1]) / 2).toFixed(3), w: +(e[i + 1] - e[i] - 0.6).toFixed(2), h: 3, kindId: 0, freight: true }; })] }; }) };
});
console.log(JSON.stringify({ noShops: only ? [] : [1948, 4380, 4138, 4199, 4200, 4201, 4202], fronts }, null, 1));
