/**
 * Where the shops are, for the one context button (board 16): narrative's shops (content/shops.json) located through
 * their business (content/businesses.json `where`: a place id or a street corner) or their own `at`, resolved with the
 * mission runtime's place resolver. Standing within reach of one, on foot, the context prompt says "Go in" and the
 * press opens UI's counter for it (ui.show('shop', {shop})). A shop whose address doesn't resolve is listed in
 * `missing` (and has no door) rather than guessed.
 */
export interface ShopDef { id: string; biz?: string; at?: string; name?: string }
export interface BizDef { id: string; name?: string; where?: string }
export interface ShopDoor { id: string; name: string; x: number; z: number }

/** A street corner's centre is in the crossing; the shop's door is on one of its four sidewalk corners, so reach is wide. */
export const SHOP_REACH = 14;
/** Shops that have no door on the street: their counter stands inside a building that can be entered (`built`), and is found there. The Herald Square
 *  station's newsstand, down on the mezzanine, opened at the station's own door, and nobody got down to the trains (M23). One that stands for every shop
 *  of its kind (`everywhere`) has no address at all. */
export const onStreet = <S extends { at?: string }>(shops: S[], built: (room: string) => boolean) => shops.filter((s) => !(s as { everywhere?: boolean }).everywhere && !(s.at?.startsWith('interior.') && built(s.at)));

export function shopDoors(shops: ShopDef[], biz: BizDef[], resolve: (ref: string) => { x: number; z: number } | null) {
  const byId = new Map(biz.map((b) => [b.id, b]));
  const doors: ShopDoor[] = [], missing: string[] = [];
  for (const s of shops) {
    const b = s.biz ? byId.get(s.biz) : undefined;
    const ref = s.at ?? b?.where;
    let p: { x: number; z: number } | null = null;
    try { p = ref ? resolve(ref) : null; } catch { p = null; }
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) { missing.push(s.id); continue; }
    doors.push({ id: s.id, name: s.name ?? b?.name ?? s.id, x: p.x, z: p.z });
  }
  return { doors, missing };
}

export function nearestDoor(doors: ShopDoor[], x: number, z: number, reach = SHOP_REACH) {
  let best: ShopDoor | null = null, bd = reach;
  for (const d of doors) { const r = Math.hypot(d.x - x, d.z - z); if (r < bd) { bd = r; best = d; } }
  return best;
}

/** Interiors' counter markers (type 'shop' / 'service' with a `shop` id, interiors 96a3dd62): the customer's standing
 *  spot facing the counter, world coordinates as Interiors.markers() gives them. Within `reach` on the same floor. */
export interface CounterMarker { type: string; x: number; y: number; z: number; shop?: string; name?: string }
export const COUNTER_REACH = 2;
/** What a neighborhood adds to the ordinary counter (shops.json `local`): the goods of the first area whose streets and avenues the counter stands
 *  between, both sides of the bounding streets with it (`rim`). An area with a corner this map lacks adds nothing. */
export interface LocalGoods { area: string; streets: [number, number]; avenues: [string, string]; adds: string[] }
export function localArea(local: readonly LocalGoods[], x: number, z: number, corner: (ref: string) => { x: number; z: number } | null, rim = 22): LocalGoods | null {
  const th = (n: number) => `W ${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'} St`;
  for (const l of local) {
    const q = ([[0, 0], [0, 1], [1, 1], [1, 0]] as const).map(([s, a]) => corner(`${th(l.streets[s])} & ${l.avenues[a]}`)); if (q.some((c) => !c)) continue;
    let inside = false, near = Infinity;
    for (let i = 0, j = 3; i < 4; j = i++) {
      const a = q[i]!, b = q[j]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      if (a.z > z !== b.z > z && x < (dx * (z - a.z)) / dz + a.x) inside = !inside; near = Math.min(near, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
    }
    if (inside || near <= rim) return l;
  }
  return null;
}
/** One of a shop's greetings, never the one said last; the same one while the visit lasts (2 min at the same counter). */
export class Greeter {
  private last = new Map<string, { at: string; t: number; i: number }>();
  /** `fresh`: a new visit, to be spoken */
  draw(shop: string, at: string, lines: readonly string[], now: number, rnd: () => number = Math.random): { text: string; fresh: boolean } {
    const l = this.last.get(shop); if (l && l.at === at && now - l.t <= 120_000) return { text: lines[l.i] ?? '', fresh: false };
    const n = lines.length, i = n < 2 ? 0 : l ? (l.i + 1 + Math.floor(rnd() * (n - 1))) % n : Math.floor(rnd() * n);
    this.last.set(shop, { at, t: now, i }); return { text: lines[i] ?? '', fresh: true };
  }
}
export function nearestCounter(markers: readonly CounterMarker[], p: { x: number; y: number; z: number }, reach = COUNTER_REACH) {
  let best: CounterMarker | null = null, bd = reach * reach;
  for (const m of markers) {
    if (!m.shop || (m.type !== 'shop' && m.type !== 'service') || Math.abs(m.y - p.y) > 1.6) continue;
    const d = (m.x - p.x) ** 2 + (m.z - p.z) ** 2;
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
/** What the keeper says when the shop's rules refuse (gameplay/items/shop.ts names its reasons in code: the counterman said "no_money"). */
const REFUSED: Record<string, string> = {
  no_money: 'Not enough on you.', closed: "We're closed.", no_stock: 'All out.', not_stocked: "Don't carry it.", full: "You can't carry any more of that.",
  locked: 'Not to a stranger.', unknown: "Don't carry it.", bad_qty: "Can't sell you that.", not_possible: "Can't be done.", not_here: 'Not here.', owned_already: 'You have one already.', doesnt_fit: 'Nothing in your size.', no_colour: 'Not in that color.', pending: "It's on its way.",
  no_permit: 'Not without a permit.', not_buying: "I don't buy those.", not_owned: "You haven't got one.",
};
/** "Closed. Opens at 6 AM" for a shut door */
export function closedSign(opens: string): string { const [h, m] = opens.split(':').map(Number); return `Closed. Opens at ${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`; }
export const refusal = (reason?: string) => REFUSED[reason ?? ''] ?? 'Not today.';
