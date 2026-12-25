/** The days the calendar waits for (content/calendar.json; oversight, 25 Dec): the hour always runs, the date never leaves the story behind. */
export interface Wait { date: string; mission: string }
const before = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
/** may the date go on from `today` at midnight? `state`: done, open (it could be begun, but for its day), active, or shut (something else comes first) */
export function dayPasses(waits: readonly Wait[], today: string, state: (mission: string) => 'done' | 'open' | 'active' | 'shut'): boolean {
  return waits.every((w) => { const s = state(w.mission); return s === 'done' || s === 'active' || today !== (s === 'open' ? w.date : before(w.date)) && (s === 'open' || today !== w.date); });
}
