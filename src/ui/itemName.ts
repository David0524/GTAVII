/**
 * Item names as the player reads them (oversight, board 16): the registry disambiguates one shop's stock from
 * another's with a bracket ("Pie (Royal Cafeteria)", "First-aid kit (drugstore)"). On screen the bracket goes when it
 * names a shop or business (any of its words in narrative's shop or business names), and stays when it says something
 * about the thing itself ("Hartwell .38 (blued)"). At a counter the shop's own name counts too.
 */
// Vite rewrites these literal glob calls into the files; under node (tests) the call throws and the built-in trade
// words below stand alone
const tryGlob = (f: () => Record<string, unknown>) => { try { return Object.values(f())[0]; } catch { return undefined; } };
const SHOPS = tryGlob(() => import.meta.glob('/content/shops.json', { eager: true, import: 'default' })) as { shops?: { name?: string }[] } | undefined;
const BIZ = tryGlob(() => import.meta.glob('/content/businesses.json', { eager: true, import: 'default' })) as { businesses?: { name?: string; trade?: string }[] } | { name?: string; trade?: string }[] | undefined;
const words = (s: string) => (s.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w.length > 3);
const PLACE_WORDS = new Set<string>([
  ...(SHOPS?.shops ?? []).flatMap((s) => words(s.name ?? '')),
  ...((Array.isArray(BIZ) ? BIZ : BIZ?.businesses) ?? []).flatMap((b) => [...words(b.name ?? ''), ...words(b.trade ?? '')]),
  'drugstore', 'cafeteria', 'diner', 'luncheonette', 'newsstand', 'hardware', 'pharmacy',
]);

export function itemName(name: string, shop?: string) {
  const m = /^(.*?)\s*\(([^)]+)\)$/.exec(name ?? ''); if (!m) return name;
  const extra = new Set(shop ? words(shop) : []);
  return words(m[2]).some((w) => PLACE_WORDS.has(w) || extra.has(w)) ? m[1] : name;
}
