/**
 * The mission's opening title (board 15): when a job starts, its name comes up low and centred like a 1974 picture's
 * main title over a moving street (a small "Act One · No. 1" line, the name big in the house voice, a short rule),
 * holds, and fades; only then does the first objective line come in under it. Our own card: no coloured title, no
 * banner. A Retry doesn't repeat it; starting the job afresh does.
 */
import { esc } from '../util';

interface Def { id: string; title?: string; number?: number; act?: number; kind?: string }
// the same eager glob the engine's mission glue makes, so the bundle holds the files once
const FILES = import.meta.glob('/content/missions/*.json', { eager: true, import: 'default' }) as Record<string, Def>;
const DEFS = new Map(Object.values(FILES).filter((d) => d?.id).map((d) => [d.id, d]));
const ACT = ['', 'Act One', 'Act Two', 'Act Three', 'Epilogue']; // three acts and an epilogue (narrative)

export const HOLD = 3.6;

export class MissionTitle {
  readonly el = document.createElement('div');
  private t = 0;
  private last: string | null = null;
  private retried: string | null = null;
  constructor(private markers: () => { id: string; title: string }[] = () => []) { this.el.className = 'u-mtitle'; }

  /** A job ended; `retry` is the one the player chose Retry on (it starts again without the title). */
  ended() { this.last = null; }
  retry(id: string | null) { this.retried = id; }

  /** Feed the current objective's mission id; true while the title holds the screen (the objective waits). */
  feed(mission: string | undefined | null) {
    if (mission && mission !== this.last) {
      this.last = mission;
      const again = this.retried === mission; this.retried = null;
      if (!again) this.show(mission);
    }
    return this.t > 0;
  }
  private show(id: string) {
    const d = DEFS.get(id), title = d?.title ?? this.markers().find((m) => m.id === id)?.title;
    if (!title) return;
    const label = [d?.act ? ACT[d.act] : '', d?.number ? `No. ${d.number}` : ''].filter(Boolean).join(' · ');
    this.el.innerHTML = `${label ? `<span class="mt-lbl">${esc(label)}</span>` : ''}<h2>${esc(title)}</h2><i class="mt-rule"></i>`;
    this.el.classList.remove('on', 'off'); void this.el.offsetWidth;
    this.el.classList.add('on');
    this.t = HOLD; this.at = 0;
  }
  // on the wall clock: the card is read in seconds, whatever the frame rate (a slow device's clamped dt would hold it)
  private at = 0;
  update(_dt: number) {
    if (this.t <= 0) return;
    const now = performance.now(); this.t -= Math.min(0.25, (now - (this.at || now)) / 1000); this.at = now;
    if (this.t <= 0.5 && !this.el.classList.contains('off')) this.el.classList.add('off');
    if (this.t <= 0) this.el.classList.remove('on', 'off');
  }
  get showing() { return this.t > 0; }
}
