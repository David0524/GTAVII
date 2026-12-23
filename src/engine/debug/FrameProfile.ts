/**
 * Per-section CPU time of the main loop (playtest perf pass, 2026-12-03). `mark(name)` charges the time since the previous
 * mark to `name`; averages over windows of 30 frames. Cheap: one performance.now() per mark.
 * Read via __T74.prof.top() or the ?hud=1 perf report.
 */
export class FrameProfile {
  private last = 0;
  private acc = new Map<string, number>();
  private avg = new Map<string, number>();
  private n = 0;
  constructor(private window = 30) {}
  begin() { this.last = performance.now(); }
  mark(name: string) {
    const t = performance.now();
    this.acc.set(name, (this.acc.get(name) ?? 0) + (t - this.last));
    this.last = t;
  }
  end() {
    if (++this.n < this.window) return;
    this.avg = new Map([...this.acc].map(([k, v]) => [k, v / this.n]));
    this.acc.clear(); this.n = 0;
  }
  /** Sections by mean ms per frame, largest first. */
  top(k = 8): [string, number][] { return [...this.avg].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => [n, +v.toFixed(2)]); }
  text(k = 6) { const t = this.top(k); return t.length ? 'cpu/frame: ' + t.map(([n, v]) => `${n} ${v.toFixed(1)}`).join(' · ') + ' ms' : 'cpu/frame: (measuring)'; }
}
