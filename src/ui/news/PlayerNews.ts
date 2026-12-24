/**
 * News the player made (narrative's Bulldog Edition and SIDE_AUDIT: "weekly front pages that include news the player
 * made"). The UI listens for the week's notable acts: a man shot dead on a street, shots fired, a police chase that
 * ended without an arrest, an arrest, a trip to the hospital. It writes each up in the paper's 1974 voice from
 * src/ui/data/news_templates.json and puts the week's strongest one or two on the front page beside narrative's
 * stories. Events persist in the 'ui' save section (v3) so a week's paper still knows what happened in it.
 */
import type { UiHost, NewsIssue, HeatView } from '../../shared/uiHost';

export type NewsKind = 'killing' | 'shooting' | 'chase' | 'arrest' | 'hospital' | 'officer' | 'shop_wrecked' | 'shop_robbed' | 'hero' | 'fire' | 'crash';
export interface NewsEvent { kind: NewsKind; date: string; minutes: number; place: string; street: string; n?: number; who?: string; at?: string }
type Template = { head: string; body: string };
export type NewsTemplates = Partial<Record<NewsKind, Template[]>>;

/** How a story ranks for the front page: a death leads, a brush with the law next. */
const WEIGHT: Record<NewsKind, number> = { killing: 5, arrest: 4, chase: 3, shooting: 2, hospital: 1, officer: 6, fire: 4, hero: 4, shop_wrecked: 3, shop_robbed: 3, crash: 2 };
/** a deed is news from five the next morning, for three days (content/next_day.json) */
const KEEP_DAYS = 3;
/** The end of an issue's day: an ISO date, or the paper's display date ("Saturday, June 22, 1974"). */
function issueEnd(d: string): number {
  const iso = /\d{4}-\d{2}-\d{2}/.exec(d)?.[0];
  return iso ? Date.parse(`${iso}T23:59:59Z`) : Date.parse(`${d.replace(/^[A-Za-z]+,\s*/, '')} 23:59:59 UTC`);
}
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export class PlayerNews {
  events: NewsEvent[] = [];
  private heatPhase: HeatView['phase'] = 'none';
  private chased = false;
  private arrestedDuringChase = false;
  /** jobs done, and the day each ended */
  readonly done = new Map<string, string>(); private job = '';
  constructor(private host: UiHost, private templates: () => NewsTemplates) {
    host.on('hit', (e) => {
      if (!e.byPlayer || e.onPlayer) return;
      if (e.killed) this.record('killing');
      else if (e.damage > 0) this.record('shooting', true);
    });
    host.on('arrested', (e) => { this.arrestedDuringChase = this.chased; this.record('arrest', false, { at: e.station?.name, who: this.who(e.lead) }); });
    host.on('wasted', (e) => this.record('hospital', false, { at: e.hospital?.name, who: this.who(e.lead) }));
    host.on('heat', (e) => this.onHeat(e.phase));
    host.on('deed', (e) => this.record(e.kind, true));
    host.on('objective', (o) => { if (o?.mission) this.job = o.mission; });
    host.on('missionEnd', (e) => { if (e.result === 'passed' && this.job) this.done.set(this.job, host.clock().date); });
  }

  private who(lead: string) { const l = this.host.party().find((p) => p.id === lead); return l?.name ?? l?.short; }

  /** A chase is news when the police were on him and it ended without an arrest. */
  private onHeat(phase: HeatView['phase']) {
    if (phase === 'pursuit') this.chased = true;
    if (phase === 'none' && this.heatPhase !== 'none') {
      if (this.chased && !this.arrestedDuringChase) this.record('chase');
      this.chased = false; this.arrestedDuringChase = false;
    }
    this.heatPhase = phase;
  }

  record(kind: NewsKind, merge = false, extra: { at?: string; who?: string } = {}) {
    const c = this.host.clock(), loc = this.host.location();
    const ev: NewsEvent = { kind, date: c.date, minutes: c.minutes, place: loc.district || 'Midtown', street: loc.crossing || '', ...extra };
    // shots fired on the same corner the same night are one story, not ten
    const last = this.events[this.events.length - 1];
    if (merge && last && last.kind === kind && last.date === ev.date && last.street === ev.street && ev.minutes - last.minutes < 120) { last.n = (last.n ?? 1) + 1; return; }
    this.events.push(ev);
    if (this.events.length > 200) this.events.splice(0, this.events.length - 200);
  }

  /** The player's stories for the paper of `date`: what he did before five that morning, up to three days back, strongest first, at most `max`. */
  stories(date: string, max = 2): { head: string; body: string }[] {
    const end = issueEnd(date) - (19 * 3600 - 1) * 1000, start = end - KEEP_DAYS * 86400000;
    if (!Number.isFinite(end)) return [];
    const week = this.events.filter((e) => { const t = Date.parse(`${e.date}T00:00:00Z`) + e.minutes * 60000; return t > start && t <= end; });
    week.sort((a, b) => WEIGHT[b.kind] - WEIGHT[a.kind] || (b.date + b.minutes).localeCompare(a.date + a.minutes));
    const out: { head: string; body: string }[] = [];
    const used = new Set<NewsKind>();
    for (const e of week) {
      if (out.length >= max) break;
      if (used.has(e.kind)) continue; // one of each kind: the strongest
      const t = this.pick(e); if (!t) continue;
      used.add(e.kind); out.push(t);
    }
    return out;
  }

  /** The issue with the week's player stories: his strongest leads the columns (it's the story he'll look for), the rest after narrative's. */
  merge(issue: NewsIssue | null): NewsIssue | null {
    if (!issue) return issue;
    const mine = this.stories(/\d{4}-\d{2}-\d{2}/.exec(issue.id)?.[0] ?? issue.date);
    const job = issue.stories[0]?.body ? 1 : 0; // the morning after a job, the job's own story comes before his deeds
    return mine.length ? { ...issue, stories: [...issue.stories.slice(0, job), mine[0], ...issue.stories.slice(job), ...mine.slice(1)] } : issue;
  }

  private pick(e: NewsEvent): { head: string; body: string } | null {
    const list = this.templates()[e.kind]; if (!list?.length) return null;
    let h = 7; for (const ch of `${e.date}${e.minutes}${e.street}`) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const t = list[Math.abs(h) % list.length];
    const d = new Date(`${e.date}T12:00:00Z`), hr = Math.floor(e.minutes / 60);
    const when = hr < 5 ? 'early ' + DAY[d.getUTCDay()] : hr < 12 ? DAY[d.getUTCDay()] + ' morning' : hr < 18 ? DAY[d.getUTCDay()] + ' afternoon' : DAY[d.getUTCDay()] + ' night';
    const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => ({ place: e.place, street: e.street || e.place, when, n: String(e.n ?? 1), at: e.at ?? 'a Midtown precinct', who: e.who ?? 'a Midtown man' } as Record<string, string>)[k] ?? '');
    return { head: fill(t.head), body: fill(t.body) };
  }

  serialize(): NewsEvent[] { return this.events.map((e) => ({ ...e })); }
  restore(list: NewsEvent[] | undefined) { this.events = (list ?? []).map((e) => ({ ...e })); this.heatPhase = 'none'; this.chased = false; }
}
