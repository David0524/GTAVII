/**
 * Dialogue line order, as narrative's files mean it (request 28): a choice jumps to its `goto`, a line with
 * `goto` jumps there after it plays, a line whose `if` is false is skipped (and its `goto` with it).
 * `if` takes a flag key ("flag.x"), a negation ("!flag.x") or several joined by "&&"; flags are keyed with
 * their "flag." prefix, as the runtime stores them. Pure; MissionRuntime.runDialogue uses lineIf and the same goto rule (gameplay request 28).
 */
export interface WalkLine { id: string; text?: string; if?: string; goto?: string; choices?: { goto?: string }[] }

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
export function walkDialogue(lines: readonly WalkLine[], flags: Record<string, unknown>, pick: (choiceLineId: string) => number = () => 0): string[] {
  const byId = new Map(lines.map((l, k) => [l.id, k])), out: string[] = [];
  let guard = lines.length * 4;
  for (let i = lines.length ? 0 : -1; i >= 0 && guard-- > 0;) {
    const l = lines[i];
    if (!lineIf(l.if, flags)) { i = i + 1 < lines.length ? i + 1 : -1; continue; }
    out.push(l.id);
    i = nextLine(lines, i, l.choices?.length ? pick(l.id) : undefined, byId);
  }
  return out;
}
