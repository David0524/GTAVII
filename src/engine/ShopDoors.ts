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
 *  station's newsstand, down on the mezzanine, opened at the station's own door, and nobody got down to the trains (M23). */
export const onStreet = <S extends { at?: string }>(shops: S[], built: (room: string) => boolean) => shops.filter((s) => !(s as { for?: string[] }).for && !(s.at?.startsWith('interior.') && built(s.at)));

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
/** the counters of ordinary shops, which have no shop of their own in shops.json, sell what their kind does (shops.json `for`; playtest: the first shop that sold anything was 725 m from the start) */
export function stocked<M extends CounterMarker>(markers: readonly M[], roomKind: string | undefined, byKind: ReadonlyMap<string, string>): readonly M[] {
  const shop = roomKind ? byKind.get(roomKind) : undefined; return !shop || markers.some((m) => m.shop) ? markers : markers.map((m) => (m.type === 'shop' ? { ...m, shop } : m));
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
