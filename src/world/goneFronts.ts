/**
 * A front is made for one house. When the city data loses that house (torn down, or replaced by several under new ids), the front would stand
 * inside its successor: a wall through a shop, a door into nothing. Such a front is left out, and the plain house stands there until its maker
 * has fitted it (oversight, 25 Dec). Called once where the fronts are listed (exteriors/buildings.ts), so page, workers, cuts and doors agree.
 */
import ids from './houseIds.json';

interface Ids { last: number; gone: number[][]; added: number[] }
export function houseExists(id: number, h: Ids = ids): boolean {
  return id > h.last ? h.added.includes(id) : id > 0 && !h.gone.some(([a, b]) => id >= a && id <= b);
}
/** Takes the fronts without a house out of both lists; returns them as `front (house)`. A group keeps the parts that still have theirs. */
export function dropGoneFronts(specs: Record<string, { gameId?: number }>, groups: Record<string, string[]>, h: Ids = ids, warn: (m: string) => void = (m) => console.warn(m)): string[] {
  const out: string[] = [];
  for (const [id, s] of Object.entries(specs)) if (s.gameId && !houseExists(s.gameId, h)) { delete specs[id]; out.push(`${id} (${s.gameId})`); }
  if (!out.length) return out;
  for (const [g, parts] of Object.entries(groups)) { const left = parts.filter((p) => specs[p]); if (!left.length) delete groups[g]; else if (left.length < parts.length) groups[g] = left; }
  if (typeof document !== 'undefined') warn(`[fronts] ${out.length} left out, their house is no longer in the city data: ${out.join(', ')}`); // (once: not from each worker)
  return out;
}
