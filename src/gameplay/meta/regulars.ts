/**
 * Who comes back is known (narrative's content/food.json): each place that sells food counts the player's visits, one for a new day or for six hours since the
 * last. From the third the counter knows what he has, once at the tenth it is something more, and once after ten days away they have missed him. And one dish a
 * day, by the weekday; heat, rain and a brownout beat it. Nothing here is ever needed or announced. Pure; saved.
 */
export interface FoodFile {
  regulars?: { places?: { biz: string; third?: string; tenth?: string; away?: string }[] };
  specials?: { byDay?: Record<string, Special>; byWeather?: Partial<Record<'heat' | 'rain' | 'brownout', Special>>; whenBad?: string[] };
}
export interface Special { dish: string; say: string }
interface Visits { n: number; /** minutes since day 0 */ last: number; /** what he was told at this visit */ line?: string | null }
const APART = 6 * 60, DAY = 1440, AWAY = 10 * DAY, DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export class Regulars {
  readonly visits = new Map<string, Visits>(); private file: FoodFile = {};
  load(f: FoodFile) { this.file = f ?? {}; }
  /** he is at the counter: what he is greeted with as somebody they know, null for the shop's own words. The same visit gives the same answer */
  visit(biz: string, at: number): string | null {
    const v = this.visits.get(biz); if (v && Math.floor(v.last / DAY) === Math.floor(at / DAY) && at - v.last < APART) return v.line ?? null;
    const n = (v?.n ?? 0) + 1, P = this.file.regulars?.places?.find((p) => p.biz === biz), gone = v ? at - v.last : 0;
    const line = !P ? null : (gone >= AWAY && n > 3 ? P.away : n === 10 ? P.tenth : n >= 3 ? P.third : null) ?? null; this.visits.set(biz, { n, last: at, line }); return line;
  }
  days(biz: string, at: number) { const v = this.visits.get(biz); return v ? Math.floor((at - v.last) / DAY) : null; }
  special(date: string, w: { heat?: boolean; rain?: boolean; brownout?: boolean }): Special | null {
    const S = this.file.specials, k = w.brownout ? 'brownout' : w.rain ? 'rain' : w.heat ? 'heat' : null; return (k && S?.byWeather?.[k]) || S?.byDay?.[DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]] || null;
  }
  serialize() { return [...this.visits].map(([b, v]) => [b, v.n, v.last] as const); }
  restore(d: unknown) { this.visits.clear(); if (Array.isArray(d)) for (const [b, n, last] of d as [string, number, number][]) if (typeof b === 'string' && n > 0 && Number.isFinite(last)) this.visits.set(b, { n, last }); }
}
