/**
 * The days the calendar waits for (content/calendar.json; oversight, 25 Dec): the hour always runs, the date stays on the evening before a dated job until that job
 * begins, and beginning it brings its own day along. So nobody lives through the Fourth of July twice, and nobody is told of a resignation that is still to come.
 */
export interface Wait { date: string; mission: string }
export type Standing = 'done' | 'open' | 'active' | 'shut';
const before = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
/** the evening a job of the list waits on; null: it has no day of that kind */
export const eveFor = (waits: readonly Wait[], mission: string): string | null => { const w = waits.find((q) => q.mission === mission); return w ? before(w.date) : null; };
/** may the date go on from `today` at midnight? (On the day itself, as an old save may have it, it waits too.) */
export function dayPasses(waits: readonly Wait[], today: string, state: (mission: string) => Standing): boolean {
  return !waits.some((w) => (today === before(w.date) || today === w.date) && !['done', 'active'].includes(state(w.mission)));
}
