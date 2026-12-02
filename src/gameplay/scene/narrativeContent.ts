/**
 * `?gameplay=1&content=narrative`: run the scene on narrative's systems content (via the adapter).
 * Prefers the real files under /content (present once narrative's branch is merged), else the snapshot
 * gameplay keeps for its tests. Both are lazy chunks, so the default scene doesn't pay for them.
 */
import { adaptNarrative, type NarrativeFiles } from '../data/narrativeAdapter';
import type { GameplayContent } from '../data/schema';

const NAMES = ['ammo', 'consumables', 'weapons', 'keys', 'evidence', 'precincts', 'shops', 'luxury', 'brands'] as const; // luxury/brands: engine request 19
const real = import.meta.glob(['/content/items/{ammo,consumables,weapons,keys,evidence}.json', '/content/police/precincts.json', '/content/shops.json', '/content/vendors.json', '/content/luxury.json', '/content/brands.json'], { import: 'default' });
const snapshot = import.meta.glob('../tests/fixtures/narrative/*.json', { import: 'default' });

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
  return { content, source: useReal ? 'content' : 'snapshot', warnings };
}
