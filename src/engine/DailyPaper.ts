/**
 * The newspaper on the pause menu: narrative's front page for the week (content/newspapers.json) with the day's own date and
 * yesterday's number, the same one gameplay's economy pays its bets by. The morning edition is on the stands at 5; before that
 * it is still yesterday's.
 */
import type { NewsIssue } from '../shared/uiHost';

export interface NewsPage {
  id: string; dateRange: string[]; masthead: string; headline: string; subhead?: string; items?: string[]; requires?: { all?: string[] };
  economy?: { trackHandle?: string; raceResults?: string; prices?: { paper?: string } };
}
export interface PaperDeps {
  pages: readonly NewsPage[];
  /** a masthead's printed name (content/businesses.json) */
  nameOf(biz: string): string;
  flag(id: string): boolean;
  /** the number drawn for a day, counted from today (yesterday: -1) */
  number(day: number): number;
}
const NTH: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
const shift = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

/** The page of the day: the last one printed by then whose flags stand. */
export function pageFor(pages: readonly NewsPage[], date: string, flag: (id: string) => boolean): NewsPage | null {
  let best: NewsPage | null = null;
  for (const p of pages) if (p.dateRange[0] <= date && (p.requires?.all ?? []).every(flag) && (!best || p.dateRange[0] >= best.dateRange[0])) best = p;
  return best;
}

/** "Belmar Downs (invented): Tar Beach wins the third at 4-1" */
export function raceOf(line: string | undefined): NewsIssue['races'] {
  const m = /^(.*?)\s*(?:\([^)]*\))?:\s*(.*?) wins the (\w+) at (\d+)-(\d+)/.exec(line ?? '');
  return m ? [{ track: m[1], race: NTH[m[3]] ?? 1, winner: m[2], odds: `${m[4]}–${m[5]}` }] : [];
}

export function paperFor(clock: { date: string; minutes: number }, d: PaperDeps): NewsIssue | null {
  const early = clock.minutes < 5 * 60, date = early ? shift(clock.date, -1) : clock.date;
  const p = pageFor(d.pages, date, d.flag);
  if (!p) return null;
  const day = new Date(`${date}T12:00:00Z`), before = new Date(`${shift(date, -1)}T12:00:00Z`);
  const track = /^(.*?) handle/.exec(p.economy?.trackHandle ?? '')?.[1] ?? 'track';
  return {
    id: `news.${date}`,
    date: day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    masthead: d.nameOf(p.masthead), price: p.economy?.prices?.paper ?? '15¢', edition: 'City Final',
    headline: p.headline, deck: p.subhead ?? '',
    stories: (p.items ?? []).map((head) => ({ head, body: '' })),
    number: {
      date: before.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric', timeZone: 'UTC' }).replace(',', ''),
      digits: String(d.number(early ? -2 : -1)).padStart(3, '0').split('').join(' '),
      source: `last three digits of the ${track} handle`,
    },
    races: raceOf(p.economy?.raceResults), chopList: [], ads: [],
  };
}
