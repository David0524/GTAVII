/**
 * What is said when a job goes wrong and when it is tried again (narrative's content/fails.json). A step's own lines come
 * first, one for the first fail and one for the second; then the lead's pool for that kind of fail. No line of a pool is
 * heard twice until all of it has been: what has been heard is kept with the story state, so in the save. Pure.
 */
import type { DialogueLine } from './MissionRuntime';

type Line = DialogueLine;
export interface FailsFile {
  reasons?: Record<string, string>;
  /** `hurt`: said in place of `fail` when the one he protects went down */
  own?: Record<string, { kind?: string; fail?: Line[]; retry?: Line[]; hurt?: Line[] }>;
  pools?: Record<string, { fail?: Record<string, Line[]>; retry?: Record<string, Line[]> }>;
  street?: { down?: Line[]; arrested?: Line[] };
}
/** what has been said out of each pool since it was last full */
export type Heard = Record<string, string[]>;

const DOWN = /^(wasted|died)$/i, ARRESTED = /^arrested$/i, HURT = / got hurt$/i;

/** the next line of a pool: any not heard yet; once all are, a new round that does not begin with the last one heard */
export function draw(pool: readonly Line[] | undefined, key: string, heard: Heard, rnd: () => number): Line | null {
  if (!pool?.length) return null;
  let left = pool.filter((l) => !heard[key]?.includes(l.id));
  if (!left.length) { const last = heard[key].at(-1); heard[key] = []; left = pool.length > 1 ? pool.filter((l) => l.id !== last) : [...pool]; }
  const l = left[Math.min(left.length - 1, Math.floor(rnd() * left.length))]; (heard[key] ??= []).push(l.id); return l;
}

/** `n`: fails in a row at this step (1: the first). `at`: '<mission id>#<objective id>', null: no job was on. */
export function failLine(f: FailsFile, o: { at: string | null; type?: string; reason: string; lead: string; n: number }, heard: Heard, rnd: () => number = Math.random): Line | null {
  const down = DOWN.test(o.reason), taken = ARRESTED.test(o.reason);
  if ((down || taken) && o.type !== 'combat') return draw(f.street?.[down ? 'down' : 'arrested'], down ? 'street.down' : 'street.arrested', heard, rnd);
  const step = o.at ? f.own?.[o.at] : undefined, own = (HURT.test(o.reason) ? step?.hurt : undefined)?.[o.n - 1] ?? step?.fail?.[o.n - 1]; if (own) return own;
  if (down || taken) return draw(f.street?.[down ? 'down' : 'arrested'], down ? 'street.down' : 'street.arrested', heard, rnd);
  const kind = o.reason === 'timeout' ? 'late' : o.type === 'photo' ? 'photo' : /^spotted$/i.test(o.reason) ? 'spotted' : o.reason === 'lost' ? 'lost' : null;
  return kind ? draw(f.pools?.[o.lead]?.fail?.[kind], `${o.lead}.${kind}`, heard, rnd) : null; // somebody died, a car is wrecked: nothing funny to say
}
export function retryLine(f: FailsFile, o: { at: string; type?: string; lead: string; n: number }, heard: Heard, rnd: () => number = Math.random): Line | null {
  const own = f.own?.[o.at]?.retry?.[o.n - 1]; if (own) return own;
  const k = o.type === 'combat' ? 'combat' : 'any'; return draw(f.pools?.[o.lead]?.retry?.[k], `${o.lead}.retry.${k}`, heard, rnd);
}
/** The reason in narrative's words. Down and arrested stay as they are: the hospital and custody cards tell those. */
export function failReason(f: FailsFile | null, reason: string): string {
  if (DOWN.test(reason) || ARRESTED.test(reason)) return reason;
  const r = f?.reasons ?? {}; if (r[reason]) return r[reason];
  for (const [k, v] of Object.entries(r)) { const tail = k.startsWith('{who}') ? k.slice(5) : null; if (tail && reason.endsWith(tail)) return v.replace('{who}', reason.slice(0, -tail.length)); }
  return reason;
}
