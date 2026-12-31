/**
 * The help cards: one short card at the moment a thing is first needed (words and moments: narrative's content/ui/lessons.json).
 * This is the judge: which card, when, and when it goes. The HUD (hud/Onboarding.ts) tells it what is going on and shows what it says;
 * the pause menu (screens/HelpTab.ts) keeps the ones the player has met.
 *  - one at a time, the next no sooner than 20 s after the last has gone, unless it is about danger;
 *  - never while anybody speaks, a choice is open or the radio is up;
 *  - never for something the player has already done, and doing it closes the card;
 *  - each once; one whose control he never used may come back, ten minutes later at the soonest, three times at most;
 *  - a card whose moment has passed is dropped, not kept.
 */
import FILE from '../../content/ui/lessons.json';

export interface Lesson { verb: string; minute: number | null; when: string; from: string; keys: string; pad: string; touch: string; second?: string; off?: string }
export const LESSONS = (FILE as unknown as { lessons: Lesson[] }).lessons;
export const LESSON = new Map(LESSONS.map((l) => [l.verb, l]));
/** Earlier names for the same things. */
const ALIAS: Record<string, string> = { mouthOff: 'alt_talk', armed: 'lock_on', lock: 'lock_on' };
export const nameOf = (verb: string) => ALIAS[verb] ?? verb;
const DANGER = new Set(['witness', 'heat', 'wound', 'bribe', 'surrender', 'disarm', 'guard']);
/** in a car nothing about feet, on foot nothing about pedals; the rest go anywhere */
const CAR_ONLY = new Set(['drive', 'exit']), ANYWHERE = new Set(['look', 'map', 'save', 'heat', 'witness', 'wound', 'lead', 'follow', 'bribe', 'surrender', 'wait']);
export const GAP_S = 20, HOLD_S = 9, FRESH_S = 12, AGAIN_S = 600, MAX_TIMES = 3;

/** What is going on, asked a few times a second. */
export interface Sense {
  /** somebody speaks, a choice or a card is up: say nothing now */ busy: boolean;
  inCar: boolean; driver?: boolean;
  /** s the player has had control */ inHand: number; /** s since the view last turned */ stillView: number; hasMoved: boolean;
  /** what the use key does here (context verb and its words) */ verb?: string; label?: string; alt?: string;
  /** a step of a job is close: shops, phones and the subway can wait */ jobNear: boolean;
  bleeding: boolean; /** s since anybody hit or shot */ calm: number;
  weapons: number; /** gun in hand */ gun: boolean; empty: boolean; cash: number;
  /** the first job is over and its card gone */ jobDone: boolean; otherLead: boolean; canTravel: boolean;
  /** m and s since the goal last came nearer */ lost: number;
}
export interface Met { n: number; /** play time it was last shown */ at: number; done?: boolean }

/** What the moment asks for, besides what gameplay and the missions ask for by name. */
export function needs(s: Sense): string[] {
  const out: string[] = [], v = s.verb ?? '', l = s.label ?? '';
  if (s.bleeding && s.calm > 3) out.push('wound');
  if (v === 'payOff') out.push('bribe'); if (v === 'surrender') out.push('surrender');
  if (s.inHand > 4 && !s.hasMoved && !s.inCar) out.push('move');
  if (s.hasMoved && s.stillView > 4 && !s.inCar) out.push('look');
  if (v === 'talk') out.push('talk'); if (v === 'answerPhone' || v === 'usePhone') { if (!s.jobNear && s.cash >= 0.1) out.push('phone'); }
  if (v === 'use' && /^(sleep|rest|lie down|go to bed)/i.test(l)) out.push('sleep');
  else if (v === 'use' && /elevator/i.test(l)) out.push('elevator');
  else if (v === 'use' && /^(shop|go in)/i.test(l) && s.cash > 0 && !s.jobNear) out.push('shop');
  if (v === 'subway' && !s.jobNear) out.push('subway'); if (v === 'cabIn') out.push('cab');
  if (v === 'photo') out.push('photo');
  if (s.weapons >= 2) out.push('weapons'); if (s.gun && s.empty) out.push('reload'); else if (s.gun) out.push('lock_on');
  if (s.lost > 30) out.push('map');
  if (s.jobDone) out.push('save'); if (s.otherLead) out.push('lead');
  return out;
}

export class Judge {
  t = 0; cur: { verb: string; t: number; said?: string; hold: number } | null = null;
  private queue: { verb: string; at: number; said?: string; hold?: number }[] = [];
  private gone = -1e9; private last = ''; private live = new Set<string>();
  constructor(readonly met: Record<string, Met> = {}, private save: (m: Record<string, Met>) => void = () => undefined) {}

  /** Asked for by name: gameplay's first need, an objective's `teach`. */
  need(verb: string) {
    verb = nameOf(verb); const l = LESSON.get(verb), m = this.met[verb]; if (!l || m?.done || this.cur?.verb === verb || this.queue.some((q) => q.verb === verb)) return;
    if (m && (m.n >= MAX_TIMES || this.t - m.at < AGAIN_S)) return;
    this.queue.push({ verb, at: this.t });
  }
  /** A plain line in the same box: an objective's own hint. */
  say(text: string, hold = HOLD_S) { if (this.cur?.said !== text && !this.queue.some((q) => q.said === text)) this.queue.push({ verb: '', at: this.t, said: text, hold }); }
  /** He has done it: no card for it any more. */
  did(verb: string) {
    verb = nameOf(verb); this.queue = this.queue.filter((q) => q.verb !== verb); if (!LESSON.has(verb) || this.met[verb]?.done) return;
    this.met[verb] = { ...(this.met[verb] ?? { n: 0, at: 0 }), done: true }; this.save(this.met); if (this.cur?.verb === verb) this.close();
  }
  /** The job's step has changed: a card the last one asked for goes, unless this one or the moment itself wants it too. */
  step(next: readonly string[]) {
    const names = next.map(nameOf), old = (v: string) => this.asked.has(v) && !names.includes(v) && !this.live.has(v);
    this.queue = this.queue.filter((q) => !old(q.verb)); if (this.cur && old(this.cur.verb)) this.close(); this.asked = new Set(names);
  }
  private asked = new Set<string>();
  private close() { this.cur = null; this.gone = this.t; }

  /** One look at the moment; returns whether a card belongs on screen now. */
  tick(dt: number, s: Sense): boolean {
    this.t += dt; const now = needs(s); this.live = new Set(now); for (const v of now) this.need(v);
    if (s.busy) { for (const q of this.queue) q.at += dt; return false; } // the clock of a card stops with it
    if (this.cur) { this.cur.t += dt; if (this.cur.t > this.cur.hold || !this.fits(this.cur.verb, s)) this.close(); }
    this.queue = this.queue.filter((q) => this.live.has(q.verb) || this.t - q.at < (q.said ? 30 : FRESH_S));
    if (this.cur) return true;
    const waited = this.t - this.gone >= GAP_S, ready = this.queue.filter((q) => (q.said || this.fits(q.verb, s)) && (!LESSON.get(q.verb)?.off || (s.canTravel && (q.verb === 'cab' || q.verb === 'subway'))));
    const next = ready.find((q) => DANGER.has(q.verb)) ?? (waited || this.gone < 0 ? ready.find((q) => q.said) ?? ready.find((q) => q.verb !== this.last) : undefined); if (!next) return false;
    this.queue = this.queue.filter((q) => q !== next); this.cur = { verb: next.verb, t: 0, said: next.said, hold: next.hold ?? HOLD_S };
    if (next.verb) { this.last = next.verb; const m = this.met[next.verb]; this.met[next.verb] = { ...m, n: (m?.n ?? 0) + 1, at: this.t }; this.save(this.met); }
    return true;
  }
  private fits(verb: string, s: Sense) { return !verb || ANYWHERE.has(verb) || CAR_ONLY.has(verb) === s.inCar; }
}

/** Its words for the hands he plays with; a key it names that he has not got leaves the touch line, never a control he does not have. */
export function wordsOf(l: Lesson, on: 'keys' | 'pad' | 'touch', glyph: (action: string) => string | null): [string, string?] {
  let missing = false; const line = l[on].replace(/\{(\w+)\}/g, (_m, a: string) => { const g = a === 'move' && on === 'keys' ? 'W A S D' : a === 'move' ? 'Left stick' : a === 'look' ? 'Right stick' : glyph(a); if (!g) missing = true; return g ?? ''; });
  const second = l.second?.replace(/\{(\w+)\}/g, (_m, a: string) => glyph(a) ?? ''); return [missing ? l.touch : line, second];
}
/** A key as it is printed on the keyboard. */
export const keyName = (g: string | null): string | null => (g === null ? null : g.replace(/^(Shift|Control|Alt)(Left|Right)$/, (_m, k: string) => (k === 'Control' ? 'Ctrl' : k)).replace(/^LMB$/, 'left mouse button').replace(/^RMB$/, 'right mouse button').replace(/^Space$/, 'Space').replace(/^Arrow/, ''));
