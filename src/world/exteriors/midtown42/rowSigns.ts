/** Neon and lit boxes on the block's ordinary fronts (the row kit's houses on 42nd Street): one sign to a shop bay, a small blade to a house. A part of
 *  its own beside the house, in the same group, so the kit stays as it is. Names: narrative's (bills.ts, content/businesses.json) or a plain trade. */
import { pasted } from './deuce';
import { LOD, shopEdges, type BuildingSpec } from '../facade';
import { goodsOf, stock } from './stock';
import { begin } from '../herald/mercys';
import { SHOP_SIGNS as SS } from './bills';
import { blade, bulbs, hung, say, shopSign, INK, RED_LETTER, TUBE, type Hung, type Lod, type P2, type V3 } from './theater';
import type { Kit } from '../kit';
import { paint, rnd } from '../herald/mercys';
import { strokeWidth } from '../herald/strokes';
import { runs } from './terminal';

type Sign = [text: readonly [string, string], look: 'neon' | 'opal', letters: V3, field: V3];
const DARK: V3 = [0.02, 0.02, 0.024], WINE: V3 = [0.1, 0.012, 0.014], NAVY: V3 = [0.012, 0.02, 0.06], PINE: V3 = [0.015, 0.05, 0.03], CREAM: V3 = [0.3, 0.27, 0.2];
/** game id → its signs in order along 42nd St, and its blade */
const ROW_SIGNS: Record<number, { signs: Sign[]; blade?: [string, V3, V3]; bulbs?: boolean; hung?: Hung[]; painted?: { a: P2; b: P2; y0: number; y1: number; lines: string[] } }> = {
  281: { signs: [[['PAWN', 'LOANS  WE BUY GOLD'], 'neon', TUBE.gold, DARK], [['HATS', '$2 AND UP'], 'opal', INK, CREAM], [['BAR', 'BEER  WINE'], 'neon', TUBE.red, WINE], [['CAMERAS', 'RADIOS  FILM'], 'opal', RED_LETTER, CREAM]], blade: ['LOANS', TUBE.gold, DARK] },
  280: { signs: [[['RE-ENTRY LOUNGE', 'COCKTAILS'], 'neon', TUBE.blue, NAVY], [['LIQUORS', 'WINES'], 'neon', TUBE.red, DARK], [['BILLIARDS', 'UPSTAIRS'], 'neon', TUBE.green, PINE], [['SHOES', 'FACTORY PRICES'], 'opal', INK, CREAM]], blade: ['BAR', TUBE.red, DARK] },
  279: { signs: [[SS.scratch_n_save, 'opal', RED_LETTER, CREAM], [['SOUVENIRS', 'POSTCARDS  GIFTS'], 'neon', TUBE.pink, NAVY], [SS.chop_suey_loft, 'neon', TUBE.gold, WINE], [["GRISTLOCK'S", 'STEAKS  SIRLOIN $2.95'], 'neon', TUBE.red, DARK], [['LUGGAGE', 'SALE'], 'opal', INK, CREAM], [['JEWELRY', 'WATCHES  REPAIRS'], 'neon', TUBE.white, NAVY]], blade: ['GRILL', TUBE.gold, WINE] },
  278: { signs: [[['DELI', 'SANDWICHES  BEER'], 'opal', RED_LETTER, CREAM], [['MEN\'S WEAR', 'SLACKS $6'], 'neon', TUBE.blue, DARK], [['BAR', 'OPEN TILL 4'], 'neon', TUBE.green, PINE], [['CIGARS', 'NEWS  CANDY'], 'opal', INK, [0.3, 0.2, 0.03]], [['COFFEE SHOP', 'DAY AND NIGHT'], 'neon', TUBE.pink, WINE], [['RADIOS', 'TAPE DECKS'], 'opal', RED_LETTER, CREAM], [['ELECTRONICS', 'CASH TALKS'], 'neon', TUBE.gold, NAVY], [['HOTEL FENNIMONT', 'WEEKLY RATES  HOURLY REGRETS'], 'neon', TUBE.red, DARK]], blade: ['HOTEL FENNIMONT', TUBE.red, DARK],
  },
  794: { signs: [[['BAR', 'COCKTAILS'], 'neon', TUBE.pink, DARK], [['SHOE REPAIR', 'WHILE U WAIT'], 'opal', INK, CREAM], [['LIQUORS', 'OPEN LATE'], 'neon', TUBE.red, WINE], [['SOUVENIRS', 'T SHIRTS'], 'neon', TUBE.blue, NAVY], [['PIZZA', 'HEROS'], 'neon', TUBE.green, PINE], [['PAWN', 'GUITARS  WATCHES'], 'neon', TUBE.gold, DARK], [['CAMERAS', 'LENSES  FILM'], 'opal', RED_LETTER, CREAM], [['HATS', 'CLEANED  BLOCKED'], 'opal', INK, CREAM]], blade: ['ROOMS', TUBE.blue, NAVY] },
  3964: { signs: [[['BARBER', '4 CHAIRS'], 'neon', TUBE.white, NAVY], [['NOVELTIES', 'TRICKS  MASKS'], 'neon', TUBE.gold, WINE]] },
  // the white tower's shops: gilt and glass in 1914, by 1974 a sign to a bay like everyone else's
  5126: { signs: [[SS.grandee_cafeteria, 'neon', TUBE.gold, PINE], [SS.back_issue, 'opal', RED_LETTER, CREAM], [['TAILOR', 'PRESSING WHILE U WAIT'], 'opal', INK, CREAM], [SS.wax_drawer, 'neon', TUBE.pink, NAVY], [['LIQUORS', 'WINES'], 'neon', TUBE.red, DARK], [['HATS', 'CLEANED  BLOCKED'], 'opal', INK, CREAM]],
    hung: [{ s: 8.6, y: 5.6, h: 1.7, w: 2.1, l: ['EAT', 'DAY OR NIGHT'], ink: TUBE.green, field: PINE, neon: true }, { s: 19.2, y: 5.6, h: 1.9, w: 1.9, l: ['BOOKS', 'BOUGHT', 'SOLD'], ink: RED_LETTER, field: [0.8, 0.56, 0.06] }] },
  // Bauer's arcade, by the corner of Eighth Avenue
  3963: { signs: [[['LUCKY QUARTER', 'AMUSEMENTS  PINBALL'], 'neon', TUBE.red, DARK], [['SKILL GAMES', 'OPEN 24 HOURS'], 'neon', TUBE.gold, WINE]], bulbs: true, blade: ['ARCADE', TUBE.gold, WINE] },
};
/** lettering of the 1950s straight on the brick, over the neighbor's roof: cream and red by turns, flaked and streaked (content/signs_deuce.json) */
export function painted(k: Kit, L: number, y0: number, y1: number, lines: string[], lod: Lod, inks: [V3, V3] = [[0.46, 0.41, 0.31], [0.3, 0.045, 0.03]]) {
  const H = y1 - y0, part = lines.map((_, i) => (i ? 1 : 1.5)), sum = part.reduce((n, v) => n + v, 0); let y = y1;
  lines.forEach((t, i) => { const h = (H * part[i]) / sum, lh = h * 0.72; y -= h; paint(inks[i % 2], 0.9 + rnd() * 0.12); say(k, 'roofkit', t, L / 2, y + (h - lh) / 2, 0.085, lh, lh * 0.17, Math.min(1.15, (L - 2) / strokeWidth(t, lh))); });
  if (lod < 2) for (let i = 0; i < 9; i++) { const a = 1 + rnd() * (L - 5); runs(k, a, a + 1.5 + rnd() * 2.5, y1 + 1 - rnd() * 6, 6 + rnd() * 14, 0.5, 0.1); }
}
export function rowSigns(row: BuildingSpec): BuildingSpec | null {
  const R = ROW_SIGNS[row.gameId]; if (!R) return null; row.ownSigns = true; row.stocked = (k, a, b, h, bay, door, salt) => { begin(k, LOD as Lod, null as never, row.gameId + bay); pasted(k, a - 0.275, row.gameId + bay * 5, 1); stock(k, a, b, h, goodsOf(R.signs[bay % R.signs.length][0].join(' ')), door, (salt + bay * 0.317) % 1, LOD as Lod); };
  const faces = row.faces.filter((f) => f.a[1] < -1524 && f.a[1] > -1570 && Math.abs(f.b[0] - f.a[0]) > 4 && Math.abs(f.b[1] - f.a[1]) < 4), sh = row.floors[0].h, pts = row.faces.flatMap((f) => [f.a, f.b]);
  const all = R.painted ? [...faces, R.painted] : faces, xs = all.flatMap((f) => [f.a[0], f.b[0]]), zs = all.flatMap((f) => [f.a[1], f.b[1]]);
  return { id: `signs${row.gameId}`, name: `${row.name}, signs`, address: row.address, gameId: row.gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: sh, reveal: 0, seat: pts, faces: [],
    build: (k, oy, lod, t) => { let n = 0; begin(k, lod, t, row.gameId); faces.forEach((f, fi) => {
      const { fr, L } = t.frameFor(f.a, f.b, oy), e = shopEdges(f, L); k.f = fr;
      for (let i = 0; i + 1 < e.length; i++) { const a = e[i] + 0.3, b = e[i + 1] - 0.3; if (b - a < 1.6) continue; const S = R.signs[n++ % R.signs.length]; shopSign(k, a, b, sh, S[0], S[1], S[2], S[3], lod); if (R.bulbs) for (const y of [sh - 1.06, sh + 0.02]) bulbs(k, a, b, y, 0.42, lod ? 0.3 : 0.22, 0.05, lod); }
      if (R.blade && !fi && L > 6) { const c = e[Math.min(1, e.length - 2)] as number; blade(k, { s: c, y0: sh + 0.5, y1: Math.min(row.roofH - 0.4, sh + 0.9 + R.blade[0].length * 0.95), d0: 0.35, d1: 1.5, text: R.blade[0], tube: R.blade[1], enamel: R.blade[2], trim: [0.36, 0.35, 0.32] }, lod); }
      if (!fi) for (const q of R.hung ?? []) hung(k, q, lod);
      k.resetState(); }); if (R.painted) { const P = R.painted, { fr, L } = t.frameFor(P.a, P.b, oy); k.f = fr; painted(k, L, P.y0, P.y1, P.lines, lod); k.resetState(); } } };
}

