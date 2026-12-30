/**
 * Storefront signs, planned from the interiors index (public/data/interiors/index.json): every shop unit gets a fascia
 * board above its storefront with 1974 trade wording. Generic trade words and common surnames only: no brands
 * (docs/briefs/NAMING.md). Story businesses and hero interiors keep their own signage (not placed here).
 *
 * Pure (no DOM, no three): tests/storefrontSigns.test.ts checks every sign has text, fits its unit and sits above the
 * storefront glass.
 */
import { groundCeiling } from '../interiors/facade';
import { GONE, unitId } from '../interiors/indexFormat';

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
/** this many distinct sign texts at once, the nearest ones: a layer each, and 256 layers is what every WebGL2 device has */
export const MAX_SIGN_TEXTS = 256;
export const OWNERS = ["SAL'S", "TONY'S", 'MORRIS', 'KAPLAN', "ROSA'S", "LEE'S", "DUFFY'S", "NICK'S", 'ESPOSITO', 'SANTOS', "O'NEILL'S",
  'FINKEL', "MARTY'S", "CARMEN'S", 'WONG', 'VITALE', "HERMAN'S", "GUS'S", 'RIVERA', 'KOVACS', "MAX'S", 'DIAMOND', "LOU'S", 'PAPPAS'];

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

/** Which text lies in which layer of the lettering: the texts wanted now keep theirs, a new one takes a free layer or the one unused longest. */
export class TextCells {
  private readonly at = new Map<string, number>(); private readonly held: (string | undefined)[]; private readonly used: number[]; private tick = 0;
  constructor(readonly size: number) { this.held = new Array(size).fill(undefined); this.used = new Array(size).fill(-1); }
  get(text: string) { return this.at.get(text); }
  /** `texts` nearest first; at most `most` new ones a call. Returns the layers to write */
  want(texts: Iterable<string>, most = Infinity): { text: string; layer: number }[] {
    this.tick++; const fresh: string[] = [], out: { text: string; layer: number }[] = []; let n = 0;
    for (const t of new Set(texts)) { if (n++ >= this.size) break; const i = this.at.get(t); if (i === undefined) fresh.push(t); else this.used[i] = this.tick; }
    for (const t of fresh) {
      if (out.length >= most) break;
      let i = 0; for (let k = 1; k < this.size; k++) if (this.used[k] < this.used[i]) i = k;
      if (this.used[i] === this.tick) break;
      const old = this.held[i]; if (old !== undefined) this.at.delete(old); this.held[i] = t; this.at.set(t, i); this.used[i] = this.tick; out.push({ text: t, layer: i });
    }
    return out;
  }
}

/** the wire index (indexFormat.ts: b = [id, i, j, use, style, year, floors, fh, top, gAvg, district, roof, address, frontage, units]) */
export interface WireIndexLike { kinds: string[]; b: unknown[][] }

/** `named`: the board's text for a room (interiors' shop list: board, room and prompt agree); without it, or for a room it does not know, trade words */
export function planStorefrontSigns(idx: WireIndexLike, named?: (unit: string) => string | undefined): PlannedSign[] {
  const out: PlannedSign[] = [];
  for (const b of idx.b) {
    const fh = b[7] as number, units = b[14] as number[][];
    for (let n = 0; n < units.length; n++) {
      const u = units[n];
      const kind = idx.kinds[u[0]], spec = KIND_SIGNS[kind];
      if (!spec) continue;            // homes, offices, lofts, churches, heroes: no shop sign
      const [, ox, oz, ang, w, , , , , y, , flags, seed] = u as number[];
      if (flags & GONE) continue;      // a story room fills this unit: no shop, no sign
      if (w < 2.6) continue;           // a doorway-wide shop gets its name on the glass, not a board
      const ux = Math.cos(ang), uz = Math.sin(ang);
      const left = (flags & 4) !== 0;
      const nx = left ? -uz : uz, nz = left ? ux : -ux;   // inward normal
      const k = Math.floor(hash(seed, 11) * spec.words.length);
      const word = spec.words[k], mode = spec.modes[k] ?? 0;
      // two owner names per wording (fixed by the wording): enough variety on a block, and the atlas stays ≤ 256 cells
      const oi = (strHash(word) + (hash(seed, 13) < 0.5 ? 0 : 7)) % OWNERS.length;
      const owner = hash(seed, 12) < spec.owner ? OWNERS[oi] : '';
      const text = named?.(unitId(b[0] as number, u, idx.kinds, n)) || (owner && (owner + ' ' + word).length <= 24 ? `${owner} ${word}` : word);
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
