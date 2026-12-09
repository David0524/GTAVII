/**
 * Frame-loop isolation (oversight P0 after UI's iPhone black screen: one throw in gameplay's describeText stopped
 * the world drawing while the HUD kept going). Every other stream's per-frame update runs through `guard.run(name, fn)`:
 * a throw is caught, logged at most once per `every` ms per system (with a running count), and the frame carries on
 * to the next system and to the render. The last error per system is kept for the report button and smoke probes.
 */
export type GuardError = { count: number; first: number; last: number; message: string };

export class FrameGuard {
  readonly errors = new Map<string, GuardError>();
  private logged = new Map<string, number>();
  constructor(
    private log: (msg: string, err: unknown) => void = (m, e) => console.error(m, e),
    private now: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    private every = 5000,
  ) {}

  /** Run one system's step; returns its value, or undefined when it threw. */
  run<T>(name: string, fn: () => T): T | undefined {
    try { return fn(); } catch (e) { this.report(name, e); return undefined; }
  }

  report(name: string, e: unknown) {
    const t = this.now(), message = e instanceof Error ? e.message : String(e);
    const r = this.errors.get(name);
    if (r) { r.count++; r.last = t; r.message = message; } else this.errors.set(name, { count: 1, first: t, last: t, message });
    const lastLog = this.logged.get(name);
    if (lastLog === undefined || t - lastLog >= this.every) {
      this.logged.set(name, t);
      this.log(`[frame] ${name} threw (${this.errors.get(name)!.count}×, the frame carries on): ${message}`, e);
    }
  }

  /** Total throws so far (all systems). */
  get total() { let n = 0; for (const r of this.errors.values()) n += r.count; return n; }
}
