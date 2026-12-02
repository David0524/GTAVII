/**
 * Brands (docs/briefs/NAMING.md, user decision 2026-12-02): places keep their real names; every company, product or
 * trade name is a GTA-style parody (~75% similar) from narrative's content/brands.json. Gameplay never invents a
 * brand string of its own: shop names, item and weapon names, sellers and receipts read from this table, keyed by
 * gameplay's stable ids.
 *
 * The reader is tolerant until the file's shape is final: an array or `{ brands: [...] }`, each entry with a
 * `parody` (or `name`), an optional `id`, `real`, `kind`, `joke`, `similarity`, and `ids`/`appliesTo`: the gameplay
 * ids that show this name (`shop.gun_shop_38`, `item.revolver_service`, `brand.mama_lucchese`, `shop.lux.ludwick_opticians`).
 * Entries with no gameplay ids still resolve by their own `id` (`brand.*`).
 */
export interface Brand { id?: string; parody: string; real?: string; kind?: string; joke?: string; similarity?: number; ids: string[] }

export class Brands {
  private byId = new Map<string, Brand>();
  readonly all: Brand[] = [];
  load(json: unknown, warn: (m: string) => void = () => {}) {
    const list = Array.isArray(json) ? json : (json as { brands?: unknown[] })?.brands ?? [];
    let n = 0;
    for (const raw of list as Record<string, unknown>[]) {
      const parody = (raw.parody ?? raw.name) as string | undefined;
      if (!parody || typeof parody !== 'string') { warn(`brand ${raw.id ?? raw.real ?? '?'}: no parody name`); continue; }
      const ids = [...((raw.ids ?? raw.appliesTo ?? raw.applies ?? []) as string[])];
      const b: Brand = { id: raw.id as string | undefined, parody, real: raw.real as string | undefined, kind: raw.kind as string | undefined, joke: raw.joke as string | undefined, similarity: raw.similarity as number | undefined, ids };
      if (typeof b.similarity === 'number' && (b.similarity > 0.85 || b.similarity < 0.6)) warn(`brand ${b.id ?? parody}: similarity ${b.similarity} is outside 0.6–0.85 (NAMING.md targets ~0.75)`);
      this.all.push(b);
      for (const id of [...ids, ...(b.id ? [b.id] : [])]) this.byId.set(id, b);
      n++;
    }
    return n;
  }
  /** the brand shown for a gameplay id, or null */
  of(id: string) { return this.byId.get(id) ?? null; }
  /** the display name for a gameplay id: the parody if the table names it, else the fallback */
  name(id: string, fallback: string) { return this.byId.get(id)?.parody ?? fallback; }
}

/** `shop` is the name printed at the top (the brand, what the UI shows); `shopId` the gameplay id; `shopName` kept as an alias of `shop`. */
export interface Receipt { shop: string; shopId: string; shopName: string; lines: { name: string; qty: number; cents: number }[]; total: number; day: number; minutes: number }
/** a receipt the UI can print: the shop's brand name, the lines and the total (cents) */
export function receipt(shopName: string, shop: string, lines: Receipt['lines'], day: number, minutes: number): Receipt {
  return { shop: shopName, shopId: shop, shopName, lines, total: lines.reduce((a, l) => a + l.cents, 0), day, minutes };
}
