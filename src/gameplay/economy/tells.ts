/**
 * Read the Room (SIDE_AUDIT: Corner Pocket, Three-Card Monte, Buyers' Banquet; narrative's activity.read_the_room).
 * People in a scene carry tells, from obvious (a badge showing) to subtle (white sneakers in a bar, a newspaper
 * folded to the wrong page). Tap someone to see what you can make out: how subtle a tell you catch depends on who's
 * looking (the lead's perception; Delphine's special), how close you are and how long you've watched them.
 * One of them may be the truth the scene is about (the cop, the saboteur, the sandbagger); `guess` checks a pick.
 * Pure; the facade feeds distances and watch time.
 */
export interface Tell { text: string; /** 0 obvious .. 1 very subtle */ subtle: number }
export interface TellSubject { id: string; name?: string; actor?: string; at?: [number, number]; tells: Tell[]; /** true for the answer, or narrative's description of who they really are */ truth?: boolean | string }
export interface TellScene { id: string; subjects: TellSubject[]; watched: Map<string, number>; seen: Map<string, Set<number>>; guessed: string | null; /** the right pick(s); default: subjects with truth === true */ answer: string[] }

export const TELLS = {
  /** how much watching adds (up to), and over how many seconds */
  watchBonus: 0.4, watchFull: 4,
  /** reach falls off past `near` metres, `perMetre` per metre */
  near: 3, perMetre: 0.06,
  /** only people within this range build watch time */
  watchRange: 6,
} as const;

/** How subtle a tell this lead can make out on this person right now. */
export function reach(perception: number, dist: number, watchedSeconds: number) {
  return perception + TELLS.watchBonus * Math.min(1, watchedSeconds / TELLS.watchFull) - Math.max(0, dist - TELLS.near) * TELLS.perMetre;
}

export class Tells {
  readonly scenes = new Map<string, TellScene>();
  begin(id: string, subjects: TellSubject[], answer?: string[]) { const s: TellScene = { id, subjects, watched: new Map(), seen: new Map(), guessed: null, answer: answer ?? subjects.filter((x) => x.truth === true).map((x) => x.id) }; this.scenes.set(id, s); return s; }
  end(id: string) { this.scenes.delete(id); }
  /** accumulate watch time on people nearby (`dist(subject)` returns metres, or null if not placed) */
  watch(dt: number, dist: (s: TellSubject) => number | null) {
    for (const sc of this.scenes.values()) for (const s of sc.subjects) { const d = dist(s); if (d !== null && d <= TELLS.watchRange) sc.watched.set(s.id, (sc.watched.get(s.id) ?? 0) + dt); }
  }
  /** What you can make out on this person: the tells within reach (and anything you've already noticed). */
  inspect(scene: string, subject: string, perception: number, dist: number) {
    const sc = this.scenes.get(scene), s = sc?.subjects.find((x) => x.id === subject); if (!sc || !s) return null;
    const r = reach(perception, dist, sc.watched.get(subject) ?? 0);
    const seen = sc.seen.get(subject) ?? new Set<number>();
    s.tells.forEach((t, i) => { if (t.subtle <= r) seen.add(i); });
    sc.seen.set(subject, seen);
    return { id: s.id, name: s.name ?? s.id, tells: [...seen].sort().map((i) => s.tells[i].text), more: seen.size < s.tells.length, reach: +r.toFixed(2) };
  }
  /** Pick someone as the answer (the cop, the saboteur). Once per scene. */
  guess(scene: string, subject: string) {
    const sc = this.scenes.get(scene); if (!sc || sc.guessed) return null;
    sc.guessed = subject;
    return { correct: sc.answer.includes(subject), truth: sc.answer[0] ?? null, answer: [...sc.answer] };
  }
}
