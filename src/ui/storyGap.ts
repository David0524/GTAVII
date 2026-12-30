/**
 * "Later that week": when nothing of the story opens before some later day, the player may go straight there. Asked once
 * the job's end card has gone, and on waking; never automatic, never twice for the same day unless he sleeps on it.
 */
export interface Gap { date: string; minutes: number; mission: string }
const DAY = 86_400_000, at = (d: string) => Date.parse(`${d}T00:00:00Z`);
/** the Monday of a day's week */
const monday = (t: number) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
/** The card's words: how far off the day is, the way a caption would say it, and the day itself. */
export function gapWords(today: string, g: Gap): { when: string; day: string; date: string } {
  const n = Math.round((at(g.date) - at(today)) / DAY), d = new Date(at(g.date));
  return { when: n <= 1 ? 'The next day' : n <= 6 ? (monday(at(today)) === monday(at(g.date)) ? 'Later that week' : 'A few days later') : n <= 13 ? 'The following week' : n <= 27 ? 'A few weeks later' : 'Later that summer',
    day: d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }), date: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }) };
}
export class GapOffer {
  private wait = -1; private turnedDown = '';
  constructor(private gap: () => Gap | null) {}
  /** a job was passed (the card is still up): look once it has gone */
  jobDone() { this.wait = 2.5; }
  /** he slept: the same day may be offered again */
  woke() { this.wait = 1.5; this.turnedDown = ''; }
  notNow(g: Gap) { this.turnedDown = g.date; }
  /** Each frame; `free`: in play with nothing on screen and nobody after him. The gap to ask about, once. */
  update(dt: number, free: boolean): Gap | null {
    if (this.wait < 0 || !free) return null;
    if ((this.wait -= dt) > 0) return null;
    this.wait = -1; const g = this.gap();
    return g && g.date !== this.turnedDown ? g : null;
  }
}
