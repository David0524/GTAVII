/**
 * Narrative's luxury content (content/luxury.json, 2026-12-02): aspirational goods ($100–$1,500) and a home ladder
 * per lead. Pure parsing and the home ledger; the facade owns money, flags and the clothing hand-off.
 *
 *  - Goods: `outfit` goods are clothing pieces (sold at their seller, tailoring days, colours); every other slot
 *    (accessory, home, tool, gift, experience) is owned per lead. Owning sets the flag `<id>.<lead>` (lux.watch_steel.char.teddy_arce) so narrative's
 *    runtime, the UI and audio can read the perk ("the HUD clock shows minutes", "a line from Eleni"). The perks that
 *    land on gameplay's own systems are wired in the facade (see GAMEPLAY_PROGRESS.md "Luxury goods").
 *  - Homes: rent (per week or month) or buy; the stash holds `stash` kinds of thing; an optional garage at a monthly
 *    price. Rent is charged when each period starts, from cash, then savings; two missed periods and you're out.
 */
export type LuxSlot = 'outfit' | 'accessory' | 'home' | 'tool' | 'gift' | 'experience';
export interface LuxGood { id: string; name: string; price: number; seller: string; sellerId: string; slot: LuxSlot; tier?: string; days?: number; colours?: string[]; leads?: string[]; hook: string; noun?: string;
  /** the same gift as another good (the fur, wholesale from Nick): owning either counts as both */
  giftOf?: string;
  /** a flag the lead needs before the seller deals (the wholesale fur: met:char.nick_varelas) */
  requires?: string }
/** a landlord's lines per notice (narrative luxury.json landlordLines) */
export interface LandlordLines { speaker: string; lines: Partial<Record<'movedIn' | 'rentPaid' | 'rentMissed' | 'evicted', string>> }
/** narrative's gate for the wholesale fur: the lead knows Nick */
export const WHOLESALE_GATE: Record<string, string> = { 'lux.fur_partner_wholesale': 'met:char.nick_varelas' };
export interface Money { cents: number; per: 'week' | 'month' | null }
export interface HomeDef {
  id: string; lead: string; step: number; name: string; address: string;
  rent: Money | null; buy: number | null; stash: number; garage: number | null; garageIncluded: boolean;
  requires: { missionsDone?: string[]; act?: number; flags?: string[] };
}

/** "$310 a month", "$45 a week", "$2,100 equity share", "… garage, $40 a month" → cents and period */
export function parseMoney(s: string | number | null | undefined): Money | null {
  if (s === null || s === undefined) return null;
  if (typeof s === 'number') return { cents: Math.round(s * 100), per: null };
  const m = s.match(/\$\s*([\d,]+(?:\.\d+)?)/); if (!m) return null;
  return { cents: Math.round(parseFloat(m[1].replace(/,/g, '')) * 100), per: /\bweek\b/i.test(s) ? 'week' : /\bmonth\b/i.test(s) ? 'month' : null };
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
/** the seller's own name (before the first comma or bracket) as a shop id */
export const sellerId = (seller: string) => {
  let name = seller.split(/[,(]/)[0];
  name = name.replace(/['’]s?\s+[\w\s]*?(counter|case|desk|window)\b.*$/i, ''); // Ludwick Opticians' watch counter → Ludwick Opticians
  name = name.replace(/\s+(takes|sells|above|on the|behind)\b.*$/i, ''); // prose: "Krause Hardware takes the order", "Rivkin Buttons & Trims sells…"
  name = name.replace(/['’]$/, '');
  return `shop.lux.${slug(name).slice(0, 40)}`;
};
const NOUNS = ['overcoat', 'raincoat', 'coat', 'suit', 'shoes', 'boots', 'hat', 'panama', 'jacket'];

export function loadLuxury(json: any, warn: (m: string) => void = () => {}): { goods: LuxGood[]; homes: HomeDef[]; landlord: Record<string, LandlordLines> } {
  const goods: LuxGood[] = [];
  for (const g of json?.goods ?? []) {
    const price = parseMoney(g.price)?.cents;
    if (!g.id || !price || !g.slot) { warn(`luxury ${g.id}: missing id, price or slot`); continue; }
    const lower = String(g.name).toLowerCase();
    const noun = g.slot === 'outfit' ? (NOUNS.find((n) => lower.includes(n)) ?? undefined) : undefined;
    goods.push({ id: g.id, name: g.name, price, seller: g.seller ?? '', sellerId: g.sellerId ?? sellerId(g.seller ?? g.id), slot: g.slot, tier: g.tier, days: g.days, colours: g.colours, leads: g.leads, hook: g.hook ?? '', noun: noun === 'panama' ? 'hat' : noun === 'coat' ? 'overcoat' : noun, giftOf: g.giftOf, requires: g.requires ?? WHOLESALE_GATE[g.id] });
  }
  const homes: HomeDef[] = [];
  for (const [lead, list] of Object.entries(json?.homes ?? {}) as [string, any[]][]) for (const h of list) {
    const g = typeof h.garage === 'string' ? parseMoney(h.garage) : null;
    homes.push({ id: h.id, lead, step: h.step ?? 1, name: h.name, address: h.address ?? '', rent: parseMoney(h.rent), buy: parseMoney(h.buy)?.cents ?? null,
      stash: h.stash ?? 10, garage: g?.cents ?? null, garageIncluded: typeof h.garage === 'string' && !g, requires: h.requires ?? {} });
  }
  return { goods, homes, landlord: (json?.landlordLines ?? {}) as Record<string, LandlordLines> };
}

export interface Tenancy { home: string; how: 'rent' | 'buy'; garage: boolean; since: number; paidThrough: number; missed: number }
/** game days in a rent period */
export const PERIOD_DAYS = { week: 7, month: 30 } as const;
export const EVICT_AFTER = 2;
/** What a period costs: the rent (if renting) plus the garage (if taken and not included). */
export function periodCost(h: HomeDef, t: Pick<Tenancy, 'how' | 'garage'>) {
  return (t.how === 'rent' ? h.rent?.cents ?? 0 : 0) + (t.garage && !h.garageIncluded ? h.garage ?? 0 : 0);
}
export function periodDays(h: HomeDef) { return PERIOD_DAYS[h.rent?.per ?? 'month']; }
