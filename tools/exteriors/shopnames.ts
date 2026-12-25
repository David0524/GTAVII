/** Does each shop window show what the sign above it sells? Every seated sign's own kind against the kind the bay under it is built with.
 *    [INDEX=file] npx tsx tools/exteriors/shopnames.ts [id filter]   (the last line counts them) */
import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import { setTerrainData } from '../../src/shared/terrain'; import { planStorefrontSigns, type WireIndexLike } from '../../src/world/storefrontText'; import { heroSlots, seatHeroSigns } from '../../src/world/heroSigns';
import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings'; import { bayKinds } from '../../src/world/exteriors/facade'; import { SHOP_KIND_ID } from '../../src/interiors/windowRooms';
export function shopNames() {
  const idx = JSON.parse(fs.readFileSync(process.env.INDEX ?? 'public/data/interiors/index.json', 'utf8')) as WireIndexLike & { kinds: string[] }, plan: (ReturnType<typeof planStorefrontSigns>[number] & { shop: string })[] = [];
  for (const b of idx.b) for (const u of b[14] as number[][]) { const c = [...b]; c[14] = [u]; for (const s of planStorefrontSigns({ ...idx, b: [c] })) plan.push({ ...s, shop: idx.kinds[u[0]] }); }
  const slots = heroSlots(), signs = seatHeroSigns(plan, slots).signs as typeof plan, bad: string[] = []; let n = 0;
  const at = new Map(signs.map((s) => [`${s.x.toFixed(2)},${s.z.toFixed(2)}`, s]));
  for (const h of slots) for (const q of h.slots as (typeof h.slots[number] & { face: number; bay: number })[]) { const s = at.get(`${q.x.toFixed(2)},${q.z.toFixed(2)}`); if (!s || !SHOP_KIND_ID[s.shop]) continue; n++;
    const kind = bayKinds(HERO_BUILDINGS[h.id], q.face)[q.bay]; if (kind !== SHOP_KIND_ID[s.shop]) bad.push(`${h.id} face ${q.face} bay ${q.bay}: "${s.text}" (${s.shop}) over a room of ${Object.keys(SHOP_KIND_ID).find((k) => SHOP_KIND_ID[k] === kind) ?? kind}`); }
  return { n, bad };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { setTerrainData(new Uint8Array(fs.readFileSync('public/data/terrain.bin')).buffer as ArrayBuffer); const { n, bad } = shopNames(), only = process.argv[2]; for (const b of bad) if (!only || b.includes(only)) console.log(b); console.log(`${bad.length} of ${n} signs over another shop's window`); }
