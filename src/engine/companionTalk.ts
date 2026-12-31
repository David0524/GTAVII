/**
 * What somebody at the player's side says when they walk the wrong way or hit people who did nothing (narrative's content/companions.json, which also has the rules;
 * playtest, 25 Dec: Mayhew came 110 m the wrong way and saw two strangers beaten without a word). Pure; main.ts asks and lets them speak.
 */
interface Line { id: string; text: string; emotion?: string }
export interface CompanionFile { lines?: Record<string, { speaker?: string; wrong?: Line[]; hit?: Line[]; /** he goes into a shop or pays at a cart */ stop?: Line[]; /** and is back: the talk goes on */ resume?: Line[]; /** after midnight, after two, after four */ late?: Line[] }> }
/** m farther from where they are going than the closest they have been; m more, or s, before the next word of it */
export const WRONG = { off: 40, again: 40, every: 25 }, HIT = { every: 12, minute: 3 }, STOP_EVERY = 60, /** m: near enough for a word about the hour */ CLOSE = 12;
/** how late it is: 0 after midnight, 1 after two, 2 after four; -1 not yet */
export const lateness = (minutes: number) => (minutes >= 720 ? -1 : minutes >= 240 ? 2 : minutes >= 120 ? 1 : 0);
type Kind = 'wrong' | 'hit' | 'stop' | 'resume';
export interface CompanionSays { who: string; id: string; text: string; emotion?: string }
export class CompanionTalk {
  private key = ''; private near = Infinity; private last = Infinity; private saidAt = -1e9; private saidOff = 0; private hits: number[] = []; private bags = new Map<string, Line[]>(); private heard = new Map<string, string>(); private due: 'hit' | 'stop' | null = null; private stoppedAt = -1e9; private lateDone = new Map<string, number>(); private dueAt = 0;
  constructor(private file: CompanionFile, private rng: () => number = Math.random) {}
  private pick(kind: Kind): CompanionSays | null {
    const E = this.file.lines?.[this.key], all = E?.[kind]; if (!E?.speaker || !all?.length) return null; const k = `${this.key}/${kind}`; let bag = this.bags.get(k) ?? [];
    if (!bag.length) { bag = [...all]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.length > 1 && bag[0].id === this.heard.get(k)) bag.push(bag.shift()!); }
    const q = bag.shift()!; this.bags.set(k, bag); this.heard.set(k, q.id); return { who: E.speaker, id: q.id, text: q.text, emotion: q.emotion };
  }
  /** the player has struck, knocked down, robbed or run into somebody who did nothing, and he saw it */
  hit(t: number) { this.hits = this.hits.filter((q) => t - q < 60); if (this.due || t - (this.hits.at(-1) ?? -1e9) < HIT.every || this.hits.length >= HIT.minute) return; this.hits.push(t); this.due = 'hit'; this.dueAt = t; }
  /** a shop's door, or something paid for at a cart, with him at his side */
  stop(t: number) { if (this.due || t - this.stoppedAt < STOP_EVERY) return; this.stoppedAt = t; this.due = 'stop'; this.dueAt = t; }
  /** the talk of the walk had to wait, and goes on now */
  resume(): CompanionSays | null { return this.pick('resume'); }
  /** one word each time it has grown later; whichever could not be said while it was true is let go */
  private late(minutes: number | undefined, quiet: boolean): CompanionSays | null {
    const E = this.file.lines?.[this.key], n = minutes === undefined ? -1 : lateness(minutes); if (n < 0 || !E?.speaker || !E.late?.[n] || quiet || (this.lateDone.get(this.key) ?? -1) >= n) return null;
    this.lateDone.set(this.key, n); const q = E.late[n]; return { who: E.speaker, id: q.id, text: q.text, emotion: q.emotion };
  }
  /** `left`: m to the next point of the way (null: he has none); `quiet`: a line, a scene or a fight is on, or he is out of earshot; `chased`: a detour is the point */
  update(t: number, key: string, left: number | null, o: { quiet: boolean; chased?: boolean; /** the clock, and how far off he is */ minutes?: number; far?: number }): CompanionSays | null {
    if (key !== this.key) { this.key = key; this.near = this.last = Infinity; this.saidOff = 0; this.saidAt = -1e9; this.due = null; } if (!this.file.lines?.[key]) return null;
    if (this.due && t - this.dueAt > 6) this.due = null; if (this.due && !o.quiet && t - this.dueAt > 0.7) { const k = this.due; this.due = null; const w = this.pick(k); if (w) return w; }
    { const w = this.late(o.minutes, o.quiet || (o.far ?? 0) > CLOSE); if (w) return w; }
    if (left === null || o.chased) { this.near = this.last = Infinity; return null; }
    const away = left > this.last + 0.05; this.last = left; if (left < this.near) { this.near = left; this.saidOff = 0; } const off = left - this.near;
    if (!away || off < WRONG.off || o.quiet || (this.saidOff > 0 && off < this.saidOff + WRONG.again && t - this.saidAt < WRONG.every)) return null; this.saidOff = off; this.saidAt = t; return this.pick('wrong');
  }
  /** the way has a new next point: measured from here again */
  turned() { this.near = this.last = Infinity; this.saidOff = 0; }
}
