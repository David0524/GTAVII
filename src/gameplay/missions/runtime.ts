/**
 * Pure helpers for the side-mission runtime (the engine's MissionRuntime calls them; SIDE_AUDIT's "choice-gated
 * side objectives" and "dialogue rotation per weekly visit", routed here by oversight 2026-12-02).
 */
export type When =
  | { choice: string }          // "dlg.side_permit_fight_1/l_permit": that line was picked in that dialogue
  | { flag: string } | { notFlag: string }
  | { any: When[] } | { all: When[] };
export interface RuntimeCtx { flags: ReadonlySet<string> | readonly string[]; choices: ReadonlyMap<string, string> | Readonly<Record<string, string>> }

/** Should this objective run? No `when` means always. */
export function objectiveActive(obj: { when?: When | null; [k: string]: unknown }, ctx: RuntimeCtx): boolean {
  return !obj.when || test(obj.when, ctx);
}
function test(w: When, ctx: RuntimeCtx): boolean {
  const flags = ctx.flags instanceof Set ? ctx.flags : new Set(ctx.flags as readonly string[]);
  const choice = (d: string) => (ctx.choices instanceof Map ? ctx.choices.get(d) : (ctx.choices as Record<string, string>)[d]);
  if ('choice' in w) { const [d, line] = w.choice.split('/'); return choice(d) === line; }
  if ('flag' in w) return flags.has(w.flag);
  if ('notFlag' in w) return !flags.has(w.notFlag);
  if ('any' in w) return w.any.some((x) => test(x, ctx));
  return w.all.every((x) => test(x, ctx));
}

/**
 * A weekly rotation: visit 0 gets pool[0], visit 1 pool[1], ... then the last entry for good (`repeat` true from
 * then on, so the runtime plays only its repeat line, e.g. Sully's tip). `visit` is how many visits came before.
 */
export function rotate<T>(pool: readonly T[], visit: number): { item: T; index: number; repeat: boolean } | null {
  if (!pool.length) return null;
  const index = Math.min(Math.max(0, Math.floor(visit)), pool.length - 1);
  return { item: pool[index], index, repeat: visit >= pool.length };
}
