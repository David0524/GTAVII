/**
 * Named cast built ahead of need (main.ts: the opening mission's giver and escort behind the castReady card), handed to the
 * first request for that id, and never leaked:
 *  - a request aborted after the build landed disposes the body (the prebuild's own abort is a no-op by then);
 *  - a body nobody claims (a save loaded instead, a mission that never asks) is disposed after `unclaimedMs` of play time
 *    (sweep(), counted only while playing: the card and the opening cutscene don't age it), or at once by disposeAll().
 * Structural types only: the engine passes characters' spawnAsync.
 */
export interface PrebuildBody { object: { visible: boolean; removeFromParent(): unknown }; dispose(): void }

interface Entry<B> { p: Promise<B>; ac: AbortController; body: B | null; settled: boolean; released: boolean; ageMs: number; tag?: unknown }

export class PrebuildPool<B extends PrebuildBody> {
  private entries = new Map<string, Entry<B>>();
  private started = 0;
  constructor(private build: (id: string, signal: AbortSignal) => Promise<B>, private opts: { unclaimedMs?: number } = {}) {}

  /** starts a hidden build of `id` (no-op if one is already pooled); `tag` rides along (e.g. a LOD slot) */
  start(id: string, tag?: unknown) {
    if (this.entries.has(id)) return;
    const ac = new AbortController(), e: Entry<B> = { p: null as unknown as Promise<B>, ac, body: null, settled: false, released: false, ageMs: 0, tag };
    e.p = this.build(id, ac.signal).then((b) => {
      b.object.visible = false;
      // released while it built (a build that didn't see its abort): a body that landed for nobody goes at once
      if (e.released) { b.object.removeFromParent(); b.dispose(); throw new DOMException('prebuild released', 'AbortError'); }
      e.body = b; return b;
    }).finally(() => { e.settled = true; });
    e.p.catch(() => undefined);
    this.entries.set(id, e);
    if (!this.started) this.started = Date.now();
  }
  has(id: string) { return this.entries.has(id); }
  tag(id: string) { return this.entries.get(id)?.tag; }
  get size() { return this.entries.size; }
  /** the bodies that have landed and are still nobody's */
  bodies(): B[] { return [...this.entries.values()].flatMap((e) => (e.body ? [e.body] : [])); }
  /** every pooled build has landed or failed */
  get settled() { return [...this.entries.values()].every((e) => e.settled); }
  /** ms since the first start() (the card's wall-clock cap reads this) */
  get sinceStart() { return this.started ? Date.now() - this.started : 0; }

  /**
   * The pooled body for `id`, shown, or null if none is pooled. The entry leaves the pool at once. If `signal` aborts before
   * the body lands, the build is aborted; if it aborts after (or the body lands into an aborted request), the body is
   * disposed and the promise rejects with an AbortError.
   */
  take(id: string, signal: AbortSignal): Promise<B> | null {
    const e = this.entries.get(id);
    if (!e) return null;
    this.entries.delete(id);
    const drop = (b: B) => { b.object.removeFromParent(); b.dispose(); };
    signal.addEventListener('abort', () => { if (!e.settled) e.ac.abort(); }, { once: true });
    return e.p.then((b) => {
      if (signal.aborted) { drop(b); throw new DOMException('aborted', 'AbortError'); }
      b.object.visible = true; return b;
    });
  }

  /** ages unclaimed, landed bodies by `dtMs` while `playing`, disposing those past unclaimedMs (default 120 s) */
  sweep(dtMs: number, playing: boolean) {
    if (!playing) return;
    const max = this.opts.unclaimedMs ?? 120_000;
    for (const [id, e] of this.entries) {
      if (!e.settled) continue;
      e.ageMs += dtMs;
      if (e.ageMs >= max) this.release(id);
    }
  }
  /** disposes (or aborts) every pooled body: a loaded save, a mission change */
  disposeAll() { for (const id of [...this.entries.keys()]) this.release(id); this.started = 0; }
  private release(id: string) {
    const e = this.entries.get(id); if (!e) return;
    this.entries.delete(id); e.released = true;
    if (e.body) { e.body.object.removeFromParent(); e.body.dispose(); } else e.ac.abort();
  }
}
