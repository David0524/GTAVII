/** The ground floors, shop by shop: enamel, piers, awnings, a gate stopped halfway, windows painted over, and the boards of small wholesalers over older names. Plain trades, no firm's
 *  name (names are narrative's). A bay with a door or a room of interiors' behind it keeps its own trade; only the others get a wholesaler. */
import { BAY_KINDS } from '../bayFloors';
import { shopEdges, type BuildingSpec, type FaceSpec, type ShopDress } from '../facade';

type V3 = [number, number, number];
export interface ShopBoard { s0: number; s1: number; /** absent: only the ghost is left */ text?: string[]; ground: V3; ink: V3; old?: string; oldInk: V3; /** what part of the bay the new sheet covers, from and to */ cover: [number, number] }
const fr = (v: number) => v - Math.floor(v), rnd = (...a: number[]) => fr(Math.sin(a.reduce((n, v, i) => n + v * [12.9898, 78.233, 37.719, 4.581][i % 4], 0.83)) * 43758.5453);
const on = (c: V3): V3 => [c[0] / 0.075, c[1] / 0.118, c[2] / 0.088]; // over the shopfront enamel as drawn (rowKit's ENAMEL)
/** old shop paint by drawn reflectance: bottle green, black, cream, oxblood, slate, brown, gray, mustard, dull blue, bare aluminum gray */
const PAINT: V3[] = ([[0.06, 0.1, 0.07], [0.05, 0.052, 0.055], [0.33, 0.3, 0.23], [0.16, 0.05, 0.042], [0.1, 0.12, 0.14], [0.13, 0.09, 0.06], [0.22, 0.22, 0.21], [0.3, 0.21, 0.08], [0.07, 0.11, 0.18], [0.3, 0.31, 0.31]] as V3[]).map(on);
/** shop piers: the old green-black paint, cream, gray, oxblood, whitewash gone gray, over the painted brick's own [0.095, 0.105, 0.08] */
const PIERS: V3[] = [[1, 1, 1], [3.2, 2.7, 2.6], [2.1, 1.9, 2.4], [1.5, 0.55, 0.62], [3.6, 3.3, 4.1], [1.3, 0.9, 0.85]];
const CANVAS: V3[] = [[0.28, 0.07, 0.05], [0.07, 0.16, 0.1], [0.08, 0.1, 0.18], [0.33, 0.25, 0.13], [0.2, 0.19, 0.17], [0.4, 0.36, 0.27], [0.3, 0.17, 0.05]];
const TRADES: string[][] = [['WIGS', 'HAIR GOODS - WHOLESALE'], ['BUTTONS', 'TRIMMINGS - ZIPPERS'], ['COSTUME JEWELRY', 'TO THE TRADE ONLY'], ['NOVELTIES', 'CARNIVAL - PREMIUMS'], ['REMNANTS'], ['HATS - CAPS', 'BY THE DOZEN'], ['HANDBAGS', 'IMPORTERS'], ['SCARVES - GLOVES'], ['RIBBONS - LACE', 'WHOLESALE ONLY'], ['LUGGAGE', 'JOB LOTS'], ['TOYS', 'IMPORT - EXPORT'], ['UMBRELLAS'], ['WOOLENS', 'CUT LENGTHS'], ['PERFUME', 'CLOSEOUTS'], ['BEADS', 'PEARLS - SEQUINS']];
const FURS: string[][] = [['FURS', 'REMODELING - STORAGE'], ['SKINS', 'MINK - MUSKRAT'], ['FUR TRIMMINGS'], ['LININGS', 'TO THE TRADE'], ['FURRIERS SUPPLIES']];
const FLORA: string[][] = [['CUT FLOWERS', 'WHOLESALE'], ['FERNS - PALMS'], ['FLORISTS SUPPLIES', 'WIRE - FOAM'], ['RIBBON', 'FOR FLORISTS'], ['PLANTS', 'POTS - BASKETS']];
/** the window behind each board, from the kinds interiors draws: 3 beauty (bottles, forms), 5 clothing, 9 florist, 17 tailor, 19 toys, 22 jewelry */
const kindOf = (t: string[]): number => { const w = t[0]; return FLORA.includes(t) ? 9 : FURS.includes(t) ? 5 : /WIGS|PERFUME/.test(w) ? 3 : /JEWEL|BEADS/.test(w) ? 22 : /TOYS|NOVEL/.test(w) ? 19 : /BUTTON|REMNANT|RIBBON|WOOLEN/.test(w) ? 17 : 5; };
const OLD = ['HATTERS', 'CLOAKS & SUITS', 'STRAW GOODS', 'MILLINERY', 'NOTIONS', 'CIGARS', 'FEATHERS', 'CORSETS', 'SHIRTINGS', 'DAIRY LUNCH'];
const SIGN: [V3, V3][] = [[[0.5, 0.47, 0.38], [0.06, 0.055, 0.05]], [[0.42, 0.3, 0.06], [0.05, 0.045, 0.04]], [[0.05, 0.07, 0.12], [0.55, 0.52, 0.45]], [[0.26, 0.045, 0.035], [0.55, 0.5, 0.4]], [[0.46, 0.46, 0.44], [0.33, 0.05, 0.04]], [[0.05, 0.1, 0.065], [0.52, 0.46, 0.28]], [[0.06, 0.055, 0.05], [0.5, 0.37, 0.1]]];

/** dresses one front in place; returns the boards that eyeLevel.ts draws. `key`: the face's name in bayFloors.ts */
export function dressShops(spec: BuildingSpec, f: FaceSpec, key: string, face: number): ShopBoard[] {
  const g = (spec.gameId ?? 0) + face * 31, L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L), kinds = BAY_KINDS[key] ?? [], z = (f.a[1] + f.b[1]) / 2, x = (f.a[0] + f.b[0]) / 2;
  if (spec.floors[0]?.kind !== 'shop' || spec.build) return [];
  if (!face) {
    const s0 = Math.floor(rnd(g, 1) * PAINT.length), step = [3, 7][Math.floor(rnd(g, 2) * 2)]; spec.enamels = [0, 1, 2, 3, 4].map((i) => PAINT[(s0 + i * step) % PAINT.length]);
    // piers: cut stone or bare brick on a third of the houses, else old paint of the house's own color (a painted brick wall above keeps its tint: the piers go with it)
    const wall = spec.floors[1]?.mat, q = rnd(g, 3); if (spec.floors[0].mat === 'brick_paint' && wall !== 'brick_paint') { if (q < 0.18) spec.floors[0] = { ...spec.floors[0], mat: 'limestone_smooth' }; else if (q < 0.34 && (wall === 'brick' || wall === 'brick_soot')) spec.floors[0] = { ...spec.floors[0], mat: wall }; else spec.tint = { ...spec.tint, brick_paint: PIERS[Math.floor(rnd(g, 4) * PIERS.length)] }; }
  }
  const market = z > -445 && z < -415 && x < -345, fur = !market && z < -440 && x < -345, list = market ? FLORA : fur && rnd(g, 5) < 0.7 ? FURS : TRADES, out: ShopBoard[] = [], named = new Set(f.named ?? []);
  f.dress = e.slice(0, -1).map((a, i): ShopDress => {
    const b = e[i + 1], free = !kinds[i] && !(f.doors ?? []).some((d) => d.s >= a && d.s < b) && !f.freight?.includes(i), q = rnd(g, i, 6), aw = rnd(g, i, 7), color = CANVAS[Math.floor(rnd(g, i, 8) * CANVAS.length)], D: ShopDress = { awning: aw < 0.42 ? 'none' : aw < 0.68 ? 'plain' : aw < 0.86 ? 'stripe' : 'metal', color: aw >= 0.86 ? [0.16, 0.16, 0.155] : color };
    if (f.freight?.includes(i) || (f.quiet && b > f.quiet[0] && a < f.quiet[1])) return D;
    if (free) { if (q < 0.035) D.gate = 0; else if (q < 0.13) { D.fold = true; D.awning = 'none'; } else if (q < 0.24) D.gate = 0.8 + rnd(g, i, 9) * 0.9; else if (q < 0.36) { D.painted = [[0.42, 0.41, 0.37], [0.1, 0.15, 0.11], [0.3, 0.28, 0.22]][Math.floor(rnd(g, i, 10) * 3)] as V3; D.awning = 'none'; } }
    if (free && b - a > 2.4) { const t = rnd(g, i, 11), ghost = rnd(g, i, 12) < 0.45, [ground, ink] = SIGN[Math.floor(rnd(g, i, 13) * SIGN.length)];
      named.add(i); const left = rnd(g, i, 14) < 0.5, what = list[Math.floor(rnd(g, i, 15) * list.length)]; D.kind = kindOf(what);
      // cloth, buttons and beads have no goods of their own yet (interiors'): most of those windows are whitewashed, as a wholesaler with no street trade kept them
      if ((D.kind === 17 || D.kind === 22) && D.gate === undefined && !D.painted && rnd(g, i, 18) < 0.75) { D.painted = [[0.42, 0.41, 0.37], [0.36, 0.33, 0.27], [0.3, 0.3, 0.28]][Math.floor(rnd(g, i, 19) * 3)] as V3; if (D.awning === 'stripe') D.awning = 'none'; } out.push({ s0: a + 0.1, s1: b - 0.1, text: t < 0.14 && ghost ? undefined : what, ground, ink, old: ghost ? OLD[Math.floor(rnd(g, i, 16) * OLD.length)] : undefined, oldInk: rnd(g, i, 17) < 0.5 ? [0.2, 0.19, 0.16] : [0.045, 0.045, 0.045], cover: left ? [0.02, 0.62] : [0.36, 0.98] }); }
    return D;
  });
  f.named = [...named]; return out;
}
