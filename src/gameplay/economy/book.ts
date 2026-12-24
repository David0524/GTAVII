/**
 * The betting book (SIDE_AUDIT: Teletrack Tip, Fight Night, Murray Hill Wagers, Corner Pocket; the numbers keep
 * their own daily ledger in economy/index.ts). A market is something to bet on that you can watch settle:
 *  - otb: a horse race at the Teletrack window. Pari-mutuel (17% take), the board shows the crowd's odds; the
 *    payout is computed from the pool when it settles (gambling.ts otbReturn).
 *  - fight: a bout on the card, a bookmaker's fixed decimal odds (8% overround, gambling.ts fightOdds).
 *  - street: a side bet on something the player does (a street race, a game of pool): fixed odds set by the
 *    mission, settled by its result.
 * Blind, every market is negative EV for the player (asserted in the tests). A mission can `fix` a market (the tip
 * that's real, the fight that's in the bag): then it settles that way. Stakes are capped per market (OTB windows
 * $2–$100 a ticket, a ringside bookie $500), so missions stay the earner (ECONOMY.md: no exploits). Integer cents.
 */
import { Rng } from '../core/rng';
import * as G from './gambling';

export type MarketKind = 'otb' | 'fight' | 'street';
export interface Runner { id: string; name: string; /** decimal odds shown (total return per 1 staked) */ odds: number; p: number }
export interface Ticket { id: number; market: string; runner: string; stake: number; lead: string }
export interface Market {
  id: string; kind: MarketKind; title: string; runners: Runner[]; open: boolean;
  minStake: number; maxStake: number;
  /** a mission fixes the result (the tip, the fix); settles that way */
  fixed: string | null;
  result: string | null;
  race?: G.Race;
}
export const STAKES: Record<MarketKind, [number, number]> = { otb: [200, 10000], fight: [500, 50000], street: [100, 500000] };

export class Book {
  readonly markets = new Map<string, Market>();
  readonly tickets: Ticket[] = [];
  private seq = 1;
  constructor(private rng: Rng) {}

  /** A race at the Teletrack: names in, the crowd makes the board. */
  openRace(id: string, title: string, horses: string[]) {
    const race = G.makeRace(this.rng, horses.length);
    const total = race.pool.reduce((a, b) => a + b, 0);
    const runners = horses.map((name, i) => ({ id: `h${i + 1}`, name, odds: +((1 - G.OTB_TAKE) * total / race.pool[i]).toFixed(1), p: race.true[i] }));
    return this.add({ id, kind: 'otb', title, runners, race });
  }
  /** A bout: two fighters with ratings (60–90); the bookie prices it. */
  openFight(id: string, title: string, a: { name: string; rating: number }, b: { name: string; rating: number }) {
    const bout = { a: a.rating, b: b.rating }, pa = G.fightProbA(bout);
    return this.add({ id, kind: 'fight', title, runners: [
      { id: 'a', name: a.name, odds: +G.fightOdds(bout, 'a').toFixed(2), p: pa },
      { id: 'b', name: b.name, odds: +G.fightOdds(bout, 'b').toFixed(2), p: 1 - pa },
    ] });
  }
  /** A side bet on the player's own contest: odds from the mission (2 = even money); settled by `settle(result)`. */
  openStreet(id: string, title: string, runners: { id: string; name: string; odds: number }[], maxStake?: number) {
    const m = this.add({ id, kind: 'street', title, runners: runners.map((r) => ({ ...r, p: 1 / r.odds })) });
    if (maxStake) m.maxStake = maxStake;
    return m;
  }
  private add(o: Omit<Market, 'open' | 'fixed' | 'result' | 'minStake' | 'maxStake'> & { race?: G.Race }) {
    const [minStake, maxStake] = STAKES[o.kind];
    const m: Market = { ...o, open: true, fixed: null, result: null, minStake, maxStake };
    this.markets.set(m.id, m);
    return m;
  }
  fix(id: string, runner: string) { const m = this.markets.get(id); if (m && m.runners.some((r) => r.id === runner)) m.fixed = runner; }

  /** Place a ticket. The caller takes the stake from the lead's cash. Null if closed, unknown or outside the limits. */
  bet(id: string, runner: string, stake: number, lead: string): Ticket | null {
    const m = this.markets.get(id);
    if (!m || !m.open || !m.runners.some((r) => r.id === runner) || stake < m.minStake) return null;
    const already = this.tickets.filter((t) => t.market === id && t.lead === lead).reduce((s, t) => s + t.stake, 0);
    if (already + stake > m.maxStake) return null;
    const t: Ticket = { id: this.seq++, market: id, runner, stake, lead };
    this.tickets.push(t);
    if (m.race) { const i = m.runners.findIndex((r) => r.id === runner); m.race.pool[i] += stake; } // your money joins the pool
    return t;
  }
  /**
   * Settle: the result is `winner` (a street contest's outcome), else the fix, else the race or bout is run.
   * Returns the payouts (total return, stake included) per ticket; the caller pays them.
   */
  settle(id: string, winner?: string): { result: string; pays: { ticket: Ticket; returns: number }[] } | null {
    const m = this.markets.get(id); if (!m || !m.open) return null;
    m.open = false;
    let result = winner ?? m.fixed;
    if (!result) {
      if (m.race) result = m.runners[G.runRace(m.race, this.rng)].id;
      else { let u = this.rng.next(); result = m.runners[m.runners.length - 1].id; for (const r of m.runners) { u -= r.p / m.runners.reduce((s, x) => s + x.p, 0); if (u < 0) { result = r.id; break; } } }
    }
    m.result = result;
    const pays: { ticket: Ticket; returns: number }[] = [];
    for (const t of this.tickets.filter((x) => x.market === id)) {
      let returns = 0;
      if (t.runner === result) {
        if (m.race) { const i = m.runners.findIndex((r) => r.id === t.runner); const total = m.race.pool.reduce((a, b) => a + b, 0); returns = Math.round(t.stake * (1 - G.OTB_TAKE) * total / m.race.pool[i]); }
        else returns = Math.round(t.stake * (m.runners.find((r) => r.id === t.runner)!.odds));
      }
      pays.push({ ticket: t, returns });
    }
    for (let i = this.tickets.length - 1; i >= 0; i--) if (this.tickets[i].market === id) this.tickets.splice(i, 1);
    return { result, pays };
  }
  view(id: string) { const m = this.markets.get(id); return m ? { id: m.id, kind: m.kind, title: m.title, open: m.open, result: m.result, minStake: m.minStake, maxStake: m.maxStake, runners: m.runners.map((r) => ({ id: r.id, name: r.name, odds: r.odds })) } : null; }
  serialize() { return JSON.parse(JSON.stringify({ markets: [...this.markets.values()], tickets: this.tickets, seq: this.seq })) as { markets: Market[]; tickets: Ticket[]; seq: number }; }
  restore(d: ReturnType<Book['serialize']> | undefined) { if (!d) return; this.markets.clear(); for (const m of d.markets) this.markets.set(m.id, m); this.tickets.length = 0; this.tickets.push(...d.tickets); this.seq = d.seq; }
}
