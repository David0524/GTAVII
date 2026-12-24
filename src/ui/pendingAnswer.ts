/**
 * One caller waiting on one answer (a choice menu, a prompt). Replacing or dropping it answers the old caller with null,
 * so nobody waits forever: engine found a choice menu superseded by a newer one, or hidden under a screen opening over
 * it, never resolved its caller (gameplay fh24's elevator soft-lock). Each caller is answered exactly once.
 */
export class PendingAnswer<T> {
  private r: ((v: T | null) => void) | null = null;
  get pending() { return !!this.r; }
  /** A new caller; the one before it (if still waiting) hears null. */
  set(r: (v: T | null) => void) { this.settle(null); this.r = r; }
  /** Answer the waiting caller (once); a no-op when nobody waits. */
  settle(v: T | null) { const r = this.r; this.r = null; r?.(v); }
}
