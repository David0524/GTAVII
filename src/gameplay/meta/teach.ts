/**
 * First-need teaching (the onboarding audit): gameplay knows the moment a verb is first needed and the moment the
 * player first does it. `teach {verb}` fires once at the first need; `taught {verb}` once at the first use (UI holds
 * its help card until then, as GTA V's and RDR2's help boxes do). Narrative may also name verbs on objectives
 * (`teach: [verb]`); UI de-duplicates by verb. Persisted in the save so a verb is taught once per save.
 */
export type Verb =
  | 'sprint' | 'alt_talk' | 'melee' | 'heavy' | 'disarm' | 'lock_on' | 'cover' | 'drive' | 'witness' | 'heat' | 'crouch' | 'pick_up' | 'wound' | 'reload' | 'guard';
export const VERBS: readonly Verb[] = ['sprint', 'alt_talk', 'melee', 'heavy', 'disarm', 'lock_on', 'cover', 'drive', 'witness', 'heat', 'crouch', 'pick_up', 'wound', 'reload', 'guard'];
/** metres walked without sprinting before "push to the rim to run" */
export const SPRINT_TEACH_M = 20;

export class Teach {
  readonly shown = new Set<Verb>();
  readonly done = new Set<Verb>();
  walked = 0;
  constructor(private emit: (type: 'teach' | 'taught', e: Record<string, unknown>) => void) {}
  /** first need: once per save, and never for a verb already done */
  need(verb: Verb, extra: Record<string, unknown> = {}) {
    if (this.shown.has(verb) || this.done.has(verb)) return false;
    this.shown.add(verb); this.emit('teach', { verb, ...extra }); return true;
  }
  /** first use: once per save */
  did(verb: Verb) {
    if (this.done.has(verb)) return false;
    this.done.add(verb); this.emit('taught', { verb }); return true;
  }
  serialize() { return { shown: [...this.shown], done: [...this.done] }; }
  restore(d: unknown) {
    const x = d as { shown?: string[]; done?: string[] } | undefined;
    this.shown.clear(); this.done.clear(); this.walked = 0;
    for (const v of x?.shown ?? []) if ((VERBS as readonly string[]).includes(v)) this.shown.add(v as Verb);
    for (const v of x?.done ?? []) if ((VERBS as readonly string[]).includes(v)) this.done.add(v as Verb);
  }
}
