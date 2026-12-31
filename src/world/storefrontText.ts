/**
 * Storefront signs, planned from the interiors index (public/data/interiors/index.json): every shop unit gets a fascia
 * board above its storefront with 1974 trade wording. Generic trade words and common surnames only: no brands
 * (docs/briefs/NAMING.md). Story businesses and hero interiors keep their own signage (not placed here).
 *
 * Pure (no DOM, no three): tests/storefrontSigns.test.ts checks every sign has text, fits its unit and sits above the
 * storefront glass.
 */
import { groundCeiling } from '../interiors/facade';
import { GONE } from '../interiors/indexFormat';

/** 0 painted board (unlit), 1 neon letters on a dark backing (letters glow at night), 2 lightbox (panel glows, dark letters) */
export type SignMode = 0 | 1 | 2;
interface KindSign { words: string[]; modes: SignMode[]; /** a proprietor's name before the trade word, chance 0..1 */ owner: number }

/** per interior kind: trade wording seen on 1970s Manhattan storefronts, and how the sign was made */
export const KIND_SIGNS: Record<string, KindSign> = {
  bar: { words: ['BAR & GRILL', 'COCKTAILS', 'TAVERN', 'BAR'], modes: [1, 1, 1, 0], owner: 0.55 },
  liquor: { words: ['LIQUORS', 'WINES & LIQUORS', 'LIQUOR STORE'], modes: [1, 2, 0], owner: 0.35 },
  diner: { words: ['LUNCHEONETTE', 'DINER', 'COFFEE SHOP', 'RESTAURANT'], modes: [1, 2, 0, 1], owner: 0.5 },
  coffee_shop: { words: ['COFFEE SHOP', 'LUNCHEONETTE', 'COFFEE · DONUTS', 'SANDWICHES'], modes: [2, 1, 2, 0], owner: 0.45 },
  deli: { words: ['DELICATESSEN', 'APPETIZING', 'DELI · HEROS', 'KOSHER DELICATESSEN'], modes: [0, 2, 0, 0], owner: 0.6 },
  bodega: { words: ['GROCERY', 'BODEGA', 'GROCERY · DELI', 'FRUITS & VEGETABLES'], modes: [0, 2, 0, 0], owner: 0.4 },
  barber: { words: ['BARBER SHOP', 'BARBER', 'HAIRCUTS'], modes: [0, 0, 2], owner: 0.6 },
  beauty: { words: ['BEAUTY SALON', 'HAIR STYLIST', 'BEAUTY PARLOR'], modes: [2, 0, 1], owner: 0.6 },
  tailor: { words: ['TAILOR', 'CLEANERS & TAILORS', 'ALTERATIONS'], modes: [0, 0, 0], owner: 0.5 },
  laundromat: { words: ['LAUNDROMAT', 'SELF SERVICE LAUNDRY', 'WASH & DRY'], modes: [2, 0, 2], owner: 0.1 },
  shoe_repair: { words: ['SHOE REPAIR', 'SHOE REPAIR · SHINE', 'HATS CLEANED · SHOES'], modes: [0, 0, 0], owner: 0.35 },
  hardware: { words: ['HARDWARE', 'HARDWARE · PAINTS', 'LOCKSMITH · KEYS'], modes: [0, 2, 0], owner: 0.45 },
  pawn: { words: ['LOANS', 'PAWN BROKER', 'LOANS · WE BUY GOLD'], modes: [1, 0, 2], owner: 0.4 },
  clothing: { words: ["MEN'S WEAR", 'DRESSES', 'BOYS & MEN', 'SPORTSWEAR'], modes: [0, 2, 0, 0], owner: 0.5 },
  florist: { words: ['FLORIST', 'FLOWERS', 'FLOWERS FOR ALL OCCASIONS'], modes: [0, 0, 0], owner: 0.5 },
  newsstand: { words: ['NEWS · CIGARS', 'STATIONERY · NEWS', 'CANDY · CIGARS'], modes: [2, 0, 2], owner: 0.2 },
  pool_hall: { words: ['BILLIARDS', 'POOL', 'BILLIARD ACADEMY'], modes: [1, 1, 0], owner: 0.2 },
  sro: { words: ['HOTEL', 'ROOMS', 'HOTEL · TRANSIENTS'], modes: [1, 0, 1], owner: 0.3 },
  hotel_lobby: { words: ['HOTEL', 'HOTEL · ROOMS'], modes: [1, 1], owner: 0.5 },
  gym: { words: ['GYM', 'BOXING · GYM', 'HEALTH CLUB'], modes: [0, 0, 2], owner: 0.3 },
  garage: { words: ['GARAGE · PARKING', 'PARKING', 'AUTO REPAIRS'], modes: [2, 0, 0], owner: 0.15 },
  union_hall: { words: ['UNION HALL', 'MEMBERS ONLY'], modes: [0, 0], owner: 0 },
  garment_showroom: { words: ['SAMPLES · WHOLESALE ONLY', 'DRESSES · WHOLESALE', 'TRIMMINGS'], modes: [0, 0, 0], owner: 0.45 },
  fur_showroom: { words: ['FURS', 'FURS · WHOLESALE', 'FUR STORAGE'], modes: [0, 0, 2], owner: 0.5 },
};

/** common surnames and first names on 1970s storefronts (generic; no real business) */
/** at most this many distinct sign texts (atlas cells) */
export const MAX_SIGN_TEXTS = 256;
export const OWNERS = ["SAL'S", "TONY'S", 'MORRIS', 'KAPLAN', "ROSA'S", "LEE'S", "DUFFY'S", "NICK'S", 'ESPOSITO', 'SANTOS', "O'NEILL'S",
  'FINKEL', "MARTY'S", "CARMEN'S", 'WONG', 'VITALE', "HERMAN'S", "GUS'S", 'RIVERA', 'KOVACS', "MAX'S", 'DIAMOND', "LOU'S", 'PAPPAS'];

/** the same owner's name over the same trade not twice within this (m) */
export const OWNER_FAR = 300;

/** sign colour schemes, sRGB hex [board, letters], per mode */
const SCHEMES: Record<SignMode, [number, number][]> = {
  0: [[0x1f3a2a, 0xe8d9a8], [0x5a1a18, 0xf0e2c0], [0x141414, 0xd9b24a], [0xe9e1cc, 0x7a1a14], [0x1b2a48, 0xf2ecd8], [0x2b2622, 0xe6c46a]],
  1: [[0x0c0b0b, 0xff3b2e], [0x0c0b0b, 0x3fa8ff], [0x101010, 0xff5fb0], [0x0f0d0c, 0x4cff7a], [0x0d0c0c, 0xffb43a]],
  2: [[0xf1ead6, 0xb3241c], [0xf3f0e6, 0x161616], [0xf2dd6a, 0x1c1c1c], [0xe9f0f2, 0x1a3c8a]],
};

export interface PlannedSign {
  /** centre on the wall face, sign's outward normal and along-frontage unit vector */
  x: number; y: number; z: number; ox: number; oz: number; ax: number; az: number;
  w: number; h: number; text: string; mode: SignMode; board: number; letters: number;
}

function hash(seed: number, k: number) { let x = Math.imul(seed ^ (k * 0x9e3779b9), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }
function strHash(t: string) { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
const pick = <T,>(a: T[], r: number) => a[Math.min(a.length - 1, Math.floor(r * a.length))];

/** the wire index (indexFormat.ts: b = [id, i, j, use, style, year, floors, fh, top, gAvg, district, roof, address, frontage, units]) */
export interface WireIndexLike { kinds: string[]; b: unknown[][] }

export function planStorefrontSigns(idx: WireIndexLike): PlannedSign[] {
  const out: PlannedSign[] = [], owners = new Map<string, [number, number][]>(); // where each owner's name hangs: one Rosa has one bar in walking distance
  for (const b of idx.b) {
    const fh = b[7] as number, units = b[14] as number[][], hung = new Set<string>(); // no name twice on one house
    for (const u of units) {
      const kind = idx.kinds[u[0]], spec = KIND_SIGNS[kind];
      if (!spec) continue;            // homes, offices, lofts, churches, heroes: no shop sign
      const [, ox, oz, ang, w, , , , , y, , flags, seed] = u as number[];
      if (flags & GONE) continue;      // a story room fills this unit: no shop, no sign
      if (w < 2.6) continue;           // a doorway-wide shop gets its name on the glass, not a board
      const ux = Math.cos(ang), uz = Math.sin(ang);
      const left = (flags & 4) !== 0;
      const nx = left ? -uz : uz, nz = left ? ux : -ux;   // inward normal
      const k0 = Math.floor(hash(seed, 11) * spec.words.length), n = spec.words.length, own = hash(seed, 12) < spec.owner, half = hash(seed, 13) < 0.5 ? 0 : 7;
      // the wording drawn for this shop, else the trade's next one, else the same with an owner's name (or the other owner's)
      const at = (t: number) => { const k = (k0 + t) % n, word = spec.words[k], owner = t < n ? own : true, oi = (strHash(word) + (t < 2 * n ? half : 7 - half)) % OWNERS.length, long = `${OWNERS[oi]} ${word}`, named = owner && long.length <= 24; return { word, named, text: named ? long : word, mode: spec.modes[k] ?? 0 as SignMode }; };
      const all = Array.from({ length: n * 3 }, (_, t) => at(t)), far = (q: string) => !owners.get(q)?.some(([x, z]) => Math.hypot(x - ox, z - oz) < OWNER_FAR);
      // else the trade's bare word, which may hang on any house; at the least nothing twice on this one
      const best = all.find((q) => !hung.has(q.text) && (!q.named || far(q.text))) ?? all.map((q) => ({ ...q, named: false, text: q.word })).find((q) => !hung.has(q.text)) ?? all.find((q) => !hung.has(q.text)) ?? all[0], { text, mode } = best;
      hung.add(text); if (best.named) { const seen = owners.get(text); if (seen) seen.push([ox, oz]); else owners.set(text, [[ox, oz]]); }
      // (two owner names per wording, fixed by the wording: enough variety on a block, and the atlas stays ≤ 256 cells)
      const [board, letters] = pick(SCHEMES[mode], hash(seed, 14));
      // above the storefront glass (interiors' window top) on the fascia band, below the second-floor sills
      const H = groundCeiling(fh), winTop = Math.min(H - 0.35, 2.9);
      const y0 = winTop + 0.1, h = Math.max(0.45, Math.min(0.85, 1.15 * fh + 0.2 - y0));
      const bw = Math.min(w - 0.5, 7.5 + hash(seed, 15) * 1.5);
      const along = w / 2 + (hash(seed, 16) - 0.5) * Math.max(0, w - 0.5 - bw);
      out.push({ x: ox + ux * along - nx * 0.07, y: y + y0 + h / 2, z: oz + uz * along - nz * 0.07, ox: -nx, oz: -nz, ax: ux, az: uz, w: bw, h, text, mode, board, letters });
    }
  }
  return out;
}
