/**
 * Dialogue line order, as narrative's files mean it (request 28): a choice jumps to its `goto`, a line with
 * `goto` jumps there after it plays, a line whose `if` is false is skipped (and its `goto` with it).
 * `if` takes a flag key ("flag.x"), a negation ("!flag.x") or several joined by "&&"; flags are keyed with
 * their "flag." prefix, as the runtime stores them. Pure; MissionRuntime.runDialogue uses lineIf and the same goto rule (gameplay request 28).
 */
export interface WalkLine { id: string; text?: string; if?: string; requires?: Requires; ifRelationship?: Record<string, string>; ifGrade?: string; repeatOnly?: boolean; goto?: string; choices?: { goto?: string }[] }
/** A condition on a line or a choice. `relationship`: "char.a/char.b" (how a feels about b) → ">=2". money: cents in the lead's pocket. */
export interface Requires { all?: string[]; any?: string[]; none?: string[]; atLeast?: { n: number; of: string[] }; relationship?: Record<string, string>; money?: number }
/** what conditions read. money or grade left out: unknown (money then never closes a choice; a grade line plays for 'B') */
export interface WalkState { flags: Record<string, unknown>; relationships?: Record<string, number>; money?: number; grade?: string; /** the player has done this repeatable piece before */ repeat?: boolean }

const compare = (v: number, expr: string) => {
  const m = /^\s*(>=|<=|>|<|==?)\s*(-?\d+)\s*$/.exec(expr); if (!m) return false;
  const n = +m[2]; return m[1] === '>=' ? v >= n : m[1] === '<=' ? v <= n : m[1] === '>' ? v > n : m[1] === '<' ? v < n : v === n;
};
const related = (r: Record<string, string> | undefined, s: WalkState) => Object.entries(r ?? {}).every(([k, e]) => compare(s.relationships?.[k] ?? 0, e));
export function meets(r: Requires | undefined, s: WalkState): boolean {
  if (!r) return true;
  const on = (f: string) => !!s.flags[f];
  return (r.all ?? []).every(on) && (!r.any?.length || r.any.some(on)) && !(r.none ?? []).some(on)
    && (!r.atLeast || r.atLeast.of.filter(on).length >= r.atLeast.n) && related(r.relationship, s) && (r.money === undefined || s.money === undefined || s.money >= r.money);
}
/** Does this line play? Every condition narrative writes on a line. */
export function linePlays(l: WalkLine, s: WalkState): boolean {
  return lineIf(l.if, s.flags) && meets(l.requires, s) && related(l.ifRelationship, s) && (!l.ifGrade || l.ifGrade === (s.grade ?? 'B')) && (!l.repeatOnly || !!s.repeat);
}

export function lineIf(expr: string | undefined, flags: Record<string, unknown>): boolean {
  if (!expr) return true;
  return expr.split('&&').every((raw) => {
    let t = raw.trim(), neg = false;
    while (t.startsWith('!')) { neg = !neg; t = t.slice(1).trim(); }
    const v = !!flags[t];
    return neg ? !v : v;
  });
}

/** Index of the line to run after line `i` (a choice line: pass the picked option's index). -1 past the end. */
export function nextLine(lines: readonly WalkLine[], i: number, picked?: number, byId?: Map<string, number>): number {
  const ids = byId ?? new Map(lines.map((l, k) => [l.id, k]));
  const l = lines[i];
  const to = l?.choices?.length ? l.choices[picked ?? 0]?.goto ?? l.choices[0]?.goto : l?.goto;
  if (to && ids.has(to)) return ids.get(to)!;
  return i + 1 < lines.length ? i + 1 : -1;
}

/** The whole walk (tests, the bot's expected-lines check): ids of the lines that play, choices included. */
export function walkDialogue(lines: readonly WalkLine[], flags: Record<string, unknown>, pick: (choiceLineId: string) => number = () => 0, state: Omit<WalkState, 'flags'> = {}): string[] {
  const byId = new Map(lines.map((l, k) => [l.id, k])), out: string[] = [];
  let guard = lines.length * 4;
  for (let i = lines.length ? 0 : -1; i >= 0 && guard-- > 0;) {
    const l = lines[i];
    if (!linePlays(l, { flags, ...state })) { i = i + 1 < lines.length ? i + 1 : -1; continue; }
    out.push(l.id);
    i = nextLine(lines, i, l.choices?.length ? pick(l.id) : undefined, byId);
  }
  return out;
}
