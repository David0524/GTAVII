/**
 * What a shop or a vendor has to say about the day (content/barks/daily_change.json, contexts "<kind>.<part>"): the block's
 * lights are out, it rains, it is the first hour. `openedAt`: game minutes since midnight when it opened, if known. Pure.
 */
export type DayPart = 'morning' | 'sold_out' | 'rain' | 'blackout';
export function dayPart(e: { power: string; rain: number; minutes: number; openedAt: number | null }): DayPart | null {
  if (e.power === 'off') return 'blackout';
  if (e.rain > 0.15) return 'rain';
  if (e.openedAt !== null && (e.minutes - e.openedAt + 1440) % 1440 < 60) return 'morning';
  return null;
}
