/**
 * Today's paper. Narrative writes one front page a week (content/newspapers.json) and an item for the morning after each job
 * (content/next_day.json); this puts them together by the date, what the player has done and how the story went. The deeds of the
 * day are PlayerNews's. Nothing is printed before it has happened: a week's page that tells of a job still to be played waits,
 * and the newest page that gives nothing away runs instead.
 */
import type { NewsIssue } from '../../shared/uiHost';

export interface Page { id: string; dateRange: [string, string]; requires?: { all?: string[]; none?: string[] }; masthead: string; headline: string; subhead: string; items: string[]; missionRefs?: string[];
  economy?: { trackHandle?: string; streetNumber?: string; raceResults?: string; fightCard?: string; prices?: { paper?: string } } }
export interface NextDay { missions: { mission: string; item: { head: string; body: string }; requires?: string }[] }
export interface Now { date: string; minutes: number; /** jobs done, with the day each ended ('' = before the paper kept count) */ done: ReadonlyMap<string, string>; flag(name: string): unknown; weather?: string; tempF?: number }

const DAY = 86_400_000, ms = (d: string) => Date.parse(`${d}T00:00:00Z`), iso = (t: number) => new Date(t).toISOString().slice(0, 10), OPEN = 5 * 60, KEEP_DAYS = 3;
/** The day printed on the paper in his hand: the new one is out at five in the morning. */
export const paperDay = (date: string, minutes: number) => (minutes >= OPEN ? date : iso(ms(date) - DAY));
const ORD: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };

export function edition(pages: Page[], next: NextDay, numberOf: ReadonlyMap<string, string>, names: Record<string, string>, now: Now): NewsIssue | null {
  const day = paperDay(now.date, now.minutes), t = ms(day), told = (p: Page) => (p.missionRefs ?? []).every((m) => { const id = numberOf.get(m); return !id || now.done.has(id); });
  const ok = (p: Page) => (p.requires?.all ?? []).every((f) => !!now.flag(f)) && !(p.requires?.none ?? []).some((f) => !!now.flag(f));
  // before the first job is over: the first week's page without the one item that is the job
  const first = (): Page | null => { const p = pages[0]; return p && ms(p.dateRange[0]) <= t ? { ...p, items: p.items.slice(1) } : null; };
  const page = pages.filter((p) => ms(p.dateRange[0]) <= t && ok(p) && told(p)).sort((a, b) => ms(b.dateRange[0]) - ms(a.dateRange[0]))[0] ?? first(); if (!page) return null;
  const after = next.missions.filter((m) => { const d = now.done.get(m.mission); return !!d && (!m.requires || !!now.flag(m.requires)) && t - ms(d) >= DAY && t - ms(d) < DAY * (1 + KEEP_DAYS); }).sort((a, b) => ms(now.done.get(b.mission)!) - ms(now.done.get(a.mission)!));
  const e = page.economy ?? {}, track = /^(.*?) handle/.exec(e.trackHandle ?? '')?.[1] ?? 'track', race = /^(.*?)(?: \([^)]*\))?: (.+?) wins the (\w+) at (.+)$/.exec(e.raceResults ?? ''), eve = new Date(t - DAY);
  return {
    id: `news.${day}`, date: new Date(t).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    masthead: names[page.masthead] ?? page.masthead, price: e.prices?.paper ?? '15¢', edition: 'Late City Final', headline: page.headline, deck: page.subhead,
    stories: [...after.slice(0, 1).map((m) => m.item), ...page.items.map((head) => ({ head, body: '' }))],
    number: { date: eve.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric', timeZone: 'UTC' }), digits: (e.streetNumber ?? '').split('').join(' '), source: `last three digits of the ${track} handle` },
    races: race ? [{ track: race[1], race: ORD[race[3]] ?? 1, winner: race[2], odds: race[4] }] : [], fight: e.fightCard, weather: now.tempF === undefined ? undefined : `${{ clear: 'FAIR', overcast: 'CLOUDY', rain: 'RAIN' }[now.weather ?? 'clear'] ?? 'FAIR'} · HIGH ${Math.round(Math.max(now.tempF, 60))}`,
    chopList: [], ads: [],
  };
}
