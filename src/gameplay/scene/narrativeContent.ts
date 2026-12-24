/**
 * `?gameplay=1&content=narrative`: run the scene on narrative's systems content (via the adapter).
 * Prefers the real files under /content (present once narrative's branch is merged), else the snapshot
 * gameplay keeps for its tests. Both are lazy chunks, so the default scene doesn't pay for them.
 */
import { adaptNarrative, type NarrativeFiles } from '../data/narrativeAdapter';
import type { GameplayContent } from '../data/schema';

const NAMES = ['ammo', 'consumables', 'weapons', 'keys', 'evidence', 'quest', 'precincts', 'shops', 'luxury', 'brands'] as const; // luxury/brands: engine request 19
const real = import.meta.glob(['/content/items/{ammo,consumables,weapons,keys,evidence,quest}.json', '/content/police/precincts.json', '/content/shops.json', '/content/vendors.json', '/content/luxury.json', '/content/brands.json', '/content/ui/pocketbook.json', '/content/ui/phone.json', '/content/dialogue/call_*.json', '/content/cast/*.json'], { import: 'default' });
const snapshot = import.meta.glob('../tests/fixtures/narrative/*.json', { import: 'default' });
/** narrative's archetypes (their `combat` blocks feed mission fights: missions/combat.ts) */
const archetypeFiles = import.meta.glob('/content/npc_archetypes/*.json', { import: 'default' });

export async function loadNarrativeContent(): Promise<{ content: GameplayContent & { vendors?: unknown }; source: 'content' | 'snapshot'; warnings: string[] }> {
  const useReal = Object.keys(real).length > 0;
  const src = useReal ? real : snapshot;
  const files: NarrativeFiles = {};
  // in parallel: one await per file costs a frame each on a slow device (84 s headless at 1.5 s/frame)
  const nameOf = (path: string) => path.split('/').pop()!.replace('.json', '');
  // only the files the adapter reads (the snapshot folder also holds missions and side content for the tests)
  await Promise.all(Object.entries(src).filter(([path]) => (NAMES as readonly string[]).includes(nameOf(path))).map(async ([path, load]) => {
    (files as Record<string, unknown>)[nameOf(path)] = await load();
  }));
  const warnings: string[] = [];
  const content: GameplayContent & { vendors?: unknown } = adaptNarrative(files, (m) => warnings.push(m));
  // vendor menus and prices are narrative's (content/vendors.json); gameplay reads them as they are
  const vend = Object.entries(src).find(([p]) => p.endsWith('/vendors.json'));
  if (vend) content.vendors = await vend[1]();
  // the pocket notebook's lines (narrative content/ui/pocketbook.json): gameplay runs it from story events
  { const pb = Object.entries(src).find(([p]) => p.endsWith('/pocketbook.json')); if (pb) (content as unknown as { pocketbook?: unknown }).pocketbook = await pb[1](); }
  // the 1974 phone (narrative content/ui/phone.json): contacts, calls and their effects, slips
  { const ph = Object.entries(src).find(([p]) => p.endsWith('/phone.json')); if (ph) (content as unknown as { phone?: unknown }).phone = await ph[1](); }
  // cast names (content/cast/*.json): the phone book's names for character contacts (UI: Carl showed as his id)
  { const cf = Object.entries(src).filter(([p]) => /\/cast\/[^/]+\.json$/.test(p)); if (cf.length) { const names: Record<string, string> = {}; for (const [, f] of cf) { const d = await f(); for (const c of (Array.isArray(d) ? d : []) as { id?: string; name?: string }[]) if (c?.id && c.name) names[c.id] = c.name; } (content as unknown as { castNames?: Record<string, string> }).castNames = names; } }
  // the info calls' pick-one scripts (content/dialogue/call_<who>.json): gameplay picks the line
  { const cs = Object.entries(src).filter(([p]) => /\/dialogue\/call_[^/]+\.json$/.test(p)); if (cs.length) (content as unknown as { callScripts?: unknown[] }).callScripts = await Promise.all(cs.map(([, f]) => f())); }
  // archetype combat blocks, by archetype id
  { const arch: Record<string, unknown> = {};
    await Promise.all(Object.values(archetypeFiles).map(async (load) => { const d = (await load()) as { id?: string; combat?: unknown }; if (d?.id && d.combat) arch[d.id] = d.combat; }));
    if (Object.keys(arch).length) (content as unknown as { archetypes?: unknown }).archetypes = arch; }
  // the city's street furniture (request 6): the pipeline's data file, the one the engine's StreetFurniture draws.
  // Gameplay binds it on its first update (call boxes and payphones for witnesses, props and cover around the player).
  try {
    const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
    const r = await fetch(`${base}data/furniture.json`);
    if (r.ok) (content as unknown as { furniture?: unknown }).furniture = ((await r.json()) as { items?: unknown }).items;
    else warnings.push(`furniture.json: HTTP ${r.status}`);
  } catch (e) { warnings.push(`furniture.json: ${String(e).slice(0, 80)}`); }
  return { content, source: useReal ? 'content' : 'snapshot', warnings };
}
