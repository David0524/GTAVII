/**
 * "Later that week", "later this morning": when nothing of the story is open yet, the player hears where and when it goes on and may go straight there. Asked once
 * the job's end card has gone, and on waking; never automatic, never twice for the same hour unless he sleeps on it.
 */
export interface Gap { date: string; minutes: number; mission: string; where?: string }
const DAY = 86_400_000, at = (d: string) => Date.parse(`${d}T00:00:00Z`);
/** the Monday of a day's week */
const monday = (t: number) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
/** The card's words: how far off the day is, the way a caption would say it, and the day itself. */
export function gapWords(today: string, g: Gap): { when: string; day: string; date: string } {
  const n = Math.round((at(g.date) - at(today)) / DAY), d = new Date(at(g.date));
  // the same day: only the hour is new
  const part = g.minutes < 720 ? 'morning' : g.minutes < 1020 ? 'afternoon' : 'evening', name = (o: { weekday?: 'long'; month?: 'long'; day?: 'numeric' }) => d.toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
  if (n <= 0) return { when: g.minutes >= 1260 ? 'Tonight' : `This ${part}`, day: name({ weekday: 'long' }), date: name({ month: 'long', day: 'numeric' }) };
  return { when: n <= 1 ? 'The next day' : n <= 6 ? (monday(at(today)) === monday(at(g.date)) ? 'Later that week' : 'A few days later') : n <= 13 ? 'The following week' : n <= 27 ? 'A few weeks later' : 'Later that summer',
    day: d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }), date: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }) };
}
const key = (g: Gap) => `${g.mission} ${g.date} ${g.minutes}`;
export class GapOffer {
  private wait = -1; private turnedDown = '';
  constructor(private gap: () => Gap | null) {}
  /** a job was passed (the card is still up): look once it has gone */
  jobDone() { this.wait = 2.5; }
  /** he slept: the same day may be offered again */
  woke() { this.wait = 1.5; this.turnedDown = ''; }
  notNow(g: Gap) { this.turnedDown = key(g); }
  /** Each frame; `free`: in play with nothing on screen and nobody after him. The gap to ask about, once. */
  update(dt: number, free: boolean): Gap | null {
    if (this.wait < 0 || !free) return null;
    if ((this.wait -= dt) > 0) return null;
    this.wait = -1; const g = this.gap();
    return g && key(g) !== this.turnedDown ? g : null;
  }
}
