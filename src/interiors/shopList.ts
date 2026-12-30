/**
 * The shops' names in the running game and in the tools: public/data/interiors/shopfronts.json, planned by shopNames.ts. Ask it for a door (the room's
 * id, as in the prompt and on the map) or for a bay of one of exteriors' fronts; what it sells is the room's kind in the interiors index.
 * The full list with places, trades and sources is docs/interiors/shopfronts.json (not shipped).
 */
export interface ShopName { unit: string; name: string; window?: string }
export interface ShopListFile { v: 1; /** [room id, name on the board, line on the glass] */ shops: ([string, string] | [string, string, string])[]; /** 'front:face:bay' -> place in shops */ bays: Record<string, number> }
const byUnit = new Map<string, ShopName>(); let bays: Record<string, number> = {}, list: ShopName[] = [], loading: Promise<void> | null = null;
export function setShopList(f: ShopListFile) { byUnit.clear(); list = f.shops.map(([unit, name, window]) => ({ unit, name, ...(window ? { window } : {}) })); for (const s of list) byUnit.set(s.unit, s); bays = f.bays; }
/** base: the data folder's address, with its slash; a build without the file has no names */
export const loadShopList = (base: string): Promise<void> => (loading ??= fetch(`${base}interiors/shopfronts.json`).then((r) => (r.ok ? r.json() : null)).then((f: ShopListFile | null) => { if (f) setShopList(f); }).catch(() => undefined));
export const shopBehind = (unit: string): ShopName | undefined => byUnit.get(unit);
export const shopAtBay = (front: string, face: number, bay: number): ShopName | undefined => list[bays[`${front}:${face}:${bay}`]];
