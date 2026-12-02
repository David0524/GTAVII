/**
 * Brand names for liveries and badges come only from Narrative's content/brands.json
 * (docs/briefs/NAMING.md: GTA-style parodies, about 75% similar). Read at build time; until the
 * file is on this branch a built-in copy of the entries vehicles use stands in (same ids/names).
 */
interface BrandEntry { id: string; name: string; category: string; art?: string }
interface BrandsJson { brands: BrandEntry[] }

let content: BrandsJson | null = null;
try {
  const files = import.meta.glob('/content/brands.json', { eager: true, import: 'default' }) as Record<string, BrandsJson>;
  content = Object.values(files)[0] ?? null;
} catch { content = null; }

const FALLBACK: BrandEntry[] = [
  { id: 'brand.checkmate_cab', name: 'Checkmate Cab', category: 'taxi maker' },
  { id: 'brand.ostrander', name: 'Ostrander Motor Car Co.', category: 'carmaker' },
  { id: 'brand.delacorte', name: 'Delacorte', category: 'carmaker' },
  { id: 'brand.whitcomb', name: 'Whitcomb', category: 'carmaker' },
  { id: 'brand.chrysalis', name: 'Chrysalis', category: 'carmaker / building' },
  { id: 'brand.mercys', name: "Mercy's", category: 'department store' },
  { id: 'brand.confused_edison', name: 'Confused Edison', category: 'power and gas utility' },
  { id: 'brand.moribund', name: 'Moribund Oil', category: 'gasoline' },
  { id: 'brand.ex_oh', name: 'Ex-Oh Gas', category: 'gasoline' },
  { id: 'brand.seventh_avenue_carriers_association', name: "Seventh Avenue Carriers' Association", category: 'Garment trucking combine' },
  { id: 'brand.moretti_sons_wholesale_florists', name: 'Moretti & Sons Wholesale Florists', category: 'Wholesale florist' },
  { id: 'brand.zissis_cold_storage', name: 'Zissis Cold Storage', category: 'Fur storage' },
  { id: 'brand.kaplowitz_hangers', name: 'Kaplowitz Hangers', category: 'Hanger supply' },
  { id: 'brand.pinsky_bros_notions', name: 'Pinsky Bros. Notions', category: 'Notions wholesaler' },
  { id: 'brand.dorfman_dye_works', name: 'Dorfman Dye Works', category: 'Dye house' },
  { id: 'brand.cola_coma', name: 'Cola-Coma', category: 'soda' },
  { id: 'brand.shafter', name: 'Shafter Beer', category: 'beer' },
  { id: 'brand.daily_ticker', name: 'The Daily Ticker', category: 'morning tabloid' },
  { id: 'brand.komodo_color', name: 'Komodo Color', category: 'film and cameras' },
  { id: 'brand.western_reunion', name: 'Western Reunion', category: 'telegrams and money orders' },
];
const ALL = content?.brands ?? FALLBACK;
const BY_ID = new Map(ALL.map((b) => [b.id, b]));

/** A brand's display name by id (falls back to the built-in copy, then to the id). */
export function brandName(id: string): string { return BY_ID.get(id)?.name ?? FALLBACK.find((b) => b.id === id)?.name ?? id; }

/** Box-truck and step-van fleet liveries (business trucks you'd see in Midtown, 1974). */
export const FLEET_LIVERIES = [
  'brand.mercys', 'brand.seventh_avenue_carriers_association', 'brand.confused_edison', 'brand.moretti_sons_wholesale_florists',
  'brand.zissis_cold_storage', 'brand.kaplowitz_hangers', 'brand.pinsky_bros_notions', 'brand.dorfman_dye_works',
  'brand.cola_coma', 'brand.shafter', 'brand.daily_ticker', 'brand.komodo_color', 'brand.western_reunion',
] as const;
/** Gas tankers. */
export const TANKER_LIVERIES = ['brand.moribund', 'brand.ex_oh'] as const;
export const brandSource = () => (content ? 'narrative' : 'fallback');
