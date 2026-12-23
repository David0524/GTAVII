/**
 * Clothing by the piece (the shop flow, economy depth pass follow-up, 2026-12-02).
 *
 * Outfits used to be bought whole (11 sets, $16–68). A clothing store now sells PIECES: a garment (slot, noun,
 * style) in a choice of colours at a price and tier. You buy pieces, try them on in the store, and wear a LOOK you
 * compose from pieces you own (one per slot; a suit or dress takes the place of trousers, a shirt goes under it). A look becomes an outfit like
 * any other, so the witness description, concealment (a coat hides a handgun), the description on file and saves
 * all keep working.
 *
 * Meshes: until characters' garment pipeline lands, a look is drawn with the nearest existing wardrobe set (the
 * lead's set that shares the most garments, the outer layer first). `meshNeeds()` lists every garment in the
 * catalogue that no wardrobe set yet shows, for the characters stream.
 *
 * The catalogue absorbs content three ways:
 *  - gameplay's garments at default prices (the placeholder range);
 *  - narrative's shop strings ("suit $65", "hat $12"), parsed by noun (unknown nouns become new garments, flagged as
 *    mesh needs);
 *  - narrative's goods list when it lands (`addGoods`): full piece records with ids, tiers, colours and shops.
 * Tailored pieces are ordered: paid up front, ready `days` later, collected at the shop.
 * Pure and deterministic; the facade owns the money.
 */
import { us } from '../core/usText';
import type { GarmentDef, OutfitDef } from '../data/schema';

export type Slot = GarmentDef['slot'];
export type Tier = 'street' | 'good' | 'tailored' | 'luxury';
export interface Piece {
  id: string; name: string; garment: string; slot: Slot;
  colours: string[]; price: number; tier: Tier;
  /** shops that sell it (empty = every clothing store) */
  shops: string[];
  /** who it's cut for (empty = anyone) */
  leads?: string[];
  /** tailored: days from the order to the fitting */
  days?: number;
}
/** what narrative's goods list may send (cents or a "$12" string; colours optional) */
export interface GoodsRecord { id: string; name: string; garment?: string; noun?: string; slot?: Slot; style?: string; price: number | string; tier?: Tier; colours?: string[]; shops?: string[]; leads?: string[]; days?: number }

export const TIER_COLOURS: Record<Tier, string[]> = {
  street: ['navy', 'brown', 'grey', 'tan', 'black', 'white'],
  good: ['charcoal', 'navy', 'camel', 'brown', 'grey', 'cream'],
  tailored: ['charcoal', 'navy', 'midnight blue', 'pinstripe grey', 'camel'],
  luxury: ['black', 'camel', 'chocolate', 'ivory'],
};
/** placeholder prices by slot (cents, 1974 street prices) until narrative's list lands */
export const SLOT_PRICE: Record<Slot, number> = { full: 4500, outer: 3000, top: 800, bottom: 1400, shoes: 2500, hat: 1200, hair: 1500, eyes: 500 };
/** a wig comes in hair colours, glasses in frames; everything else in its tier's cloth colours */
const SLOT_COLOURS: Partial<Record<Slot, string[]>> = { hair: ['blond', 'red', 'black', 'brown', 'grey'], eyes: ['dark', 'tinted', 'gold-rimmed'] };
/** noun → slot for narrative strings; anything else is a top */
const NOUN_SLOT: [RegExp, Slot][] = [
  [/suit|dress|jumpsuit/, 'full'], [/coat|jacket|blazer|windbreaker|parka|cardigan/, 'outer'],
  [/slacks|trousers|pants|jeans|dungarees|skirt|flares/, 'bottom'], [/shoes|boots|wingtips|loafers|sneakers|platforms|oxfords/, 'shoes'],
  [/hat|cap|fedora|scarf|beret/, 'hat'], [/wig|hairpiece/, 'hair'], [/glasses|shades|spectacles/, 'eyes'],
];
/** narrative's words for gameplay's garments */
const SYNONYM: Record<string, string> = { jeans: 'dungarees', denims: 'dungarees', trousers: 'slacks', 'tee shirt': 't-shirt' };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const toCents = (p: number | string) => (typeof p === 'number' ? p : Math.round(parseFloat(p.replace(/[$,]/g, '')) * 100));
const tierFor = (cents: number, slot: Slot): Tier => { const r = cents / SLOT_PRICE[slot]; return r >= 4 ? 'luxury' : r >= 2.2 ? 'tailored' : r >= 1.2 ? 'good' : 'street'; };

export class Closet {
  readonly pieces = new Map<string, Piece>();
  readonly garments = new Map<string, GarmentDef>();
  /** lead → owned "piece|colour" */
  readonly owned = new Map<string, Set<string>>();
  /** tailoring orders */
  readonly orders: { lead: string; piece: string; colour: string; shop: string; ready: number }[] = [];
  /** garments added by content that no wardrobe set shows yet */
  private added = new Set<string>();
  private looks = 0;

  constructor(garments: GarmentDef[]) { for (const g of garments) this.garments.set(g.id, g); }

  /** gameplay's garments, every colour of the street tier, at placeholder prices: the default stock */
  seedDefaults(shops: string[] = []) {
    for (const g of this.garments.values()) {
      const id = `piece.${g.id.replace(/^g\./, '')}`;
      if (!this.pieces.has(id)) this.pieces.set(id, { id, name: cap(g.noun), garment: g.id, slot: g.slot, colours: TIER_COLOURS.street, price: SLOT_PRICE[g.slot], tier: 'street', shops });
    }
  }
  /** narrative's shop strings: "suit $65" → a piece at that shop; unknown nouns become new garments */
  addShopStrings(shop: string, sells: string[], warn: (m: string) => void = () => {}) {
    for (const x of sells) {
      const m = typeof x === 'string' ? x.match(/^(.*?)\s+\$?([\d.,]+)$/) : null;
      if (!m) { warn(`clothing ${shop}: can't read "${x}"`); continue; }
      const noun = m[1].trim().toLowerCase(), cents = toCents(m[2]);
      const g = this.garmentFor(noun);
      const id = `piece.${slug(shop.replace(/^shop\./, ''))}.${slug(noun)}`;
      const tier = tierFor(cents, g.slot);
      this.pieces.set(id, { id, name: cap(noun), garment: g.id, slot: g.slot, colours: SLOT_COLOURS[g.slot] ?? TIER_COLOURS[tier], price: cents, tier, shops: [shop] });
    }
  }
  /** narrative's goods list (aspirational pieces with ids). Returns how many were added. */
  addGoods(list: GoodsRecord[], warn: (m: string) => void = () => {}) {
    let n = 0;
    for (const r of list) {
      const cents = toCents(r.price); if (!Number.isFinite(cents) || cents <= 0) { warn(`goods ${r.id}: bad price ${r.price}`); continue; }
      const g = r.garment && this.garments.get(r.garment) ? this.garments.get(r.garment)! : this.garmentFor((r.noun ?? r.name).toLowerCase(), r.slot, r.style);
      const tier = r.tier ?? tierFor(cents, g.slot);
      this.pieces.set(r.id, { id: r.id, name: r.name, garment: g.id, slot: g.slot, colours: r.colours?.length ? r.colours : SLOT_COLOURS[g.slot] ?? TIER_COLOURS[tier], price: cents, tier, shops: r.shops ?? [], leads: r.leads, days: r.days ?? (tier === 'tailored' ? 3 : undefined) });
      n++;
    }
    return n;
  }
  private garmentFor(noun: string, slot?: Slot, style?: string): GarmentDef {
    noun = SYNONYM[noun] ?? noun;
    for (const g of this.garments.values()) if (g.noun === noun || noun === g.noun + 's' || g.noun === noun.replace(/s$/, '')) return g;
    const s = slot ?? NOUN_SLOT.find(([re]) => re.test(noun))?.[1] ?? 'top';
    const id = `g.${slug(noun)}`;
    const g: GarmentDef = { id, slot: s, noun: noun.replace(/s$/, '') === 'shoe' ? 'shoes' : noun, style: style ?? (s === 'full' || s === 'outer' ? 'dressy' : 'casual') };
    this.garments.set(id, g); this.added.add(id);
    return g;
  }

  /** What a store shows a lead: each piece it sells, the colours, the price, and whether it fits / is owned. */
  view(shop: string, lead: string) {
    const own = this.owned.get(lead) ?? new Set();
    return [...this.pieces.values()].filter((p) => !p.shops.length || p.shops.includes(shop)).map((p) => ({
      id: p.id, name: p.name, slot: p.slot, tier: p.tier, price: p.price, days: p.days ?? 0,
      fits: !p.leads?.length || p.leads.includes(lead),
      colours: p.colours.map((c) => ({ colour: c, label: us(c), owned: own.has(`${p.id}|${c}`) })), // colour: the id (renderer, saves); label: what the shop shows, in US spelling
    })).sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot) || a.price - b.price);
  }
  /** Can this lead buy it here? Returns the price, or a reason. */
  check(shop: string, lead: string, piece: string, colour: string): { cents: number } | { reason: 'unknown' | 'not_here' | 'no_colour' | 'doesnt_fit' | 'owned' } {
    const p = this.pieces.get(piece); if (!p) return { reason: 'unknown' };
    if (p.shops.length && !p.shops.includes(shop)) return { reason: 'not_here' };
    if (!p.colours.includes(colour)) return { reason: 'no_colour' };
    if (p.leads?.length && !p.leads.includes(lead)) return { reason: 'doesnt_fit' };
    if (this.owned.get(lead)?.has(`${piece}|${colour}`) || this.orders.some((o) => o.lead === lead && o.piece === piece && o.colour === colour)) return { reason: 'owned' };
    return { cents: p.price };
  }
  /** After payment: off the rack, or a tailoring order ready on `day + days`. */
  give(shop: string, lead: string, piece: string, colour: string, day: number): 'owned' | 'ordered' {
    const p = this.pieces.get(piece)!;
    if (p.days) { this.orders.push({ lead, piece, colour, shop, ready: day + p.days }); return 'ordered'; }
    this.own(lead, piece, colour); return 'owned';
  }
  /** Collect finished tailoring at this shop. */
  collect(shop: string, lead: string, day: number) {
    const done = this.orders.filter((o) => o.lead === lead && o.shop === shop && o.ready <= day);
    for (const o of done) { this.orders.splice(this.orders.indexOf(o), 1); this.own(lead, o.piece, o.colour); }
    return done.map((o) => ({ piece: o.piece, colour: o.colour }));
  }
  own(lead: string, piece: string, colour: string) { const s = this.owned.get(lead) ?? new Set(); s.add(`${piece}|${colour}`); this.owned.set(lead, s); }

  /**
   * Compose a look from owned pieces (one per slot; a suit or dress takes the place of trousers, a shirt goes under it). Returns an OutfitDef
   * to register, with the nearest existing wardrobe set for the mesh. Null if a piece isn't owned or two share a slot.
   */
  compose(lead: string, choice: { piece: string; colour: string }[], sets: OutfitDef[], name = 'Your own look'): OutfitDef | null {
    const own = this.owned.get(lead) ?? new Set();
    const slots = new Set<string>();
    const pieces: { garment: string; colour: string }[] = [];
    for (const c of choice) {
      const p = this.pieces.get(c.piece);
      if (!p || !own.has(`${c.piece}|${c.colour}`)) return null;
      // a suit or dress is the outer two-piece: a shirt goes under it, trousers don't
      const clash = p.slot === 'full' ? ['full', 'bottom'] : p.slot === 'bottom' ? ['bottom', 'full'] : [p.slot];
      if (clash.some((s) => slots.has(s))) return null;
      slots.add(p.slot);
      pieces.push({ garment: p.garment, colour: c.colour });
    }
    if (!pieces.length) return null;
    const set = nearestSet(pieces.map((p) => p.garment), sets, lead, (g) => this.garments.get(g)?.slot);
    return { id: `outfit.look.${slug(lead.replace(/^char\./, ''))}.${++this.looks}`, name, price: 0, pieces, wardrobeSet: set, leads: [lead] };
  }
  /** Garments the catalogue sells that no wardrobe set draws yet (for the characters stream). */
  meshNeeds(sets: OutfitDef[]) {
    const drawn = new Set(sets.flatMap((o) => o.pieces.map((p) => p.garment)));
    const need = new Map<string, { garment: string; slot: Slot; noun: string; colours: Set<string>; pieces: string[] }>();
    for (const p of this.pieces.values()) {
      if (drawn.has(p.garment) && !this.added.has(p.garment)) continue;
      const g = this.garments.get(p.garment)!;
      const n = need.get(g.id) ?? { garment: g.id, slot: g.slot, noun: g.noun, colours: new Set(), pieces: [] };
      p.colours.forEach((c) => n.colours.add(c)); n.pieces.push(p.id); need.set(g.id, n);
    }
    return [...need.values()].map((n) => ({ ...n, colours: [...n.colours] }));
  }

  serialize() { return { owned: Object.fromEntries([...this.owned].map(([l, s]) => [l, [...s]])), orders: this.orders.map((o) => ({ ...o })), looks: this.looks }; }
  restore(d: Partial<ReturnType<Closet['serialize']>> | undefined) {
    if (!d) return;
    this.owned.clear(); for (const [l, a] of Object.entries(d.owned ?? {})) this.owned.set(l, new Set(a));
    this.orders.length = 0; this.orders.push(...(d.orders ?? []));
    this.looks = d.looks ?? 0;
  }
}
const SLOT_ORDER: Slot[] = ['full', 'outer', 'top', 'bottom', 'shoes', 'hat', 'hair', 'eyes'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** the lead's wardrobe set sharing the most garments with the look; the outer layer and a full piece count double */
function nearestSet(garments: string[], sets: OutfitDef[], lead: string, slotOf: (g: string) => Slot | undefined) {
  const mine = sets.filter((o) => !o.leads?.length || o.leads.includes(lead));
  let best = mine[0]?.wardrobeSet ?? sets[0]?.wardrobeSet ?? 'default', score = -1;
  for (const o of mine) {
    const s = o.pieces.reduce((a, p) => a + (garments.includes(p.garment) ? (['outer', 'full'].includes(slotOf(p.garment) ?? '') ? 2 : 1) : 0), 0);
    if (s > score) { score = s; best = o.wardrobeSet; }
  }
  return best;
}
