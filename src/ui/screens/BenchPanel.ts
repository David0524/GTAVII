/**
 * The benchmark, as the player sees it (oversight 9.3): engine's on-device bench (engine/debug/Bench.ts) run from
 * Settings → Graphics, drawn as a period panel instead of the developer's monospace strip. While it runs: hold still,
 * which step of how many, a rule that fills. When it's done: the table (each case's frame time and what it saves
 * against the baseline) and one button that copies the report to paste back to us. Plain DOM over the game, so the
 * measured frames include it the same way every run.
 */
import type { BenchView, UiHost } from '../../shared/uiHost';
import { esc } from '../util';

export class BenchPanel {
  private el: HTMLElement | null = null;
  private timer = 0;
  private copied = false;
  constructor(private host: UiHost, private toast: (t: string) => void = () => {}) {}

  get open() { return !!this.el; }

  /** Start a run (or show the one already running) and keep the panel up to date until it's closed. */
  start() {
    const b = this.host.benchmark;
    if (!b) return false;
    if (!b.state()?.running) b.start();
    this.show();
    return true;
  }

  show() {
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.className = 't74-benchp';
      this.el.setAttribute('role', 'dialog');
      this.el.setAttribute('aria-label', 'Benchmark');
      document.body.appendChild(this.el);
      document.body.classList.add('benchp-on');
    }
    this.copied = false;
    this.paint();
    clearInterval(this.timer);
    this.timer = window.setInterval(() => this.paint(), 250);
  }

  close() {
    clearInterval(this.timer);
    this.el?.remove(); this.el = null;
    document.body.classList.remove('benchp-on');
  }

  private paint() {
    const el = this.el; if (!el) return;
    const s: BenchView | null = this.host.benchmark?.state() ?? null;
    if (!s) { el.innerHTML = this.frame('Benchmark', '<p class="bp-line">The benchmark isn’t available in this build.</p>', true); this.wire(); return; }
    if (!s.done) {
      const f = s.n ? Math.min(1, (s.i + (s.running ? 0.5 : 0)) / s.n) : 0;
      const body = `<p class="bp-line">Hold still. Leave the controls alone until it finishes.</p>
        <p class="bp-step"><b class="a-num">${s.i + 1}</b> of <b class="a-num">${s.n}</b>${s.step ? ` · ${esc(s.i === 0 ? 'as you play' : s.step)}` : ''}</p>
        <i class="bp-rule"><i style="transform:scaleX(${Math.max(0.03, f).toFixed(3)})"></i></i>`;
      el.innerHTML = this.frame('Benchmark', body, false);
      this.wire(); return;
    }
    clearInterval(this.timer);
    const rows = s.rows ?? [], base = rows[0]?.p50 ?? 0;
    const table = rows.length ? `<table class="bp-table"><thead><tr><th>What changed</th><th>Frame</th><th>Worst 5%</th><th>Saves</th></tr></thead><tbody>${rows.map((r, i) => {
      const d = base - r.p50, save = i === 0 ? '' : Math.abs(d) < 0.05 ? 0 : d; // under a twentieth of a ms is no change, not "costs 0.0"
      return `<tr${i === 0 ? ' class="base"' : ''}><td>${esc(i === 0 ? 'As you play' : r.name[0].toUpperCase() + r.name.slice(1))}</td><td class="a-num">${r.p50.toFixed(1)} ms</td><td class="a-num">${r.p95.toFixed(1)} ms</td><td class="a-num${save !== '' && save < 0 ? ' cost' : ''}">${save === '' ? '' : save >= 0 ? `${save.toFixed(1)} ms` : `costs ${Math.abs(save).toFixed(1)} ms`}</td></tr>`;
    }).join('')}</tbody></table>` : '';
    const body = `<p class="bp-line">Done. Copy the results and paste them back to us.</p>${table}
      <div class="bp-btns"><button class="bp-copy u-btn">${this.copied ? 'Copied' : 'Copy results'}</button><button class="bp-close u-btn ghost">Close</button></div>`;
    el.innerHTML = this.frame('Benchmark', body, false);
    this.wire(s.report ?? '');
  }

  private frame(title: string, body: string, closeOnly: boolean) {
    return `<div class="bp-card"><i class="bp-key"></i><span class="a-label">Settings · Graphics</span><h3 class="a-voice">${esc(title)}</h3>${body}${closeOnly ? '<div class="bp-btns"><button class="bp-close u-btn ghost">Close</button></div>' : ''}</div>`;
  }

  private wire(report = '') {
    const el = this.el!;
    el.querySelector('.bp-close')?.addEventListener('click', () => this.close());
    el.querySelector('.bp-copy')?.addEventListener('click', () => void this.copy(report));
  }

  private async copy(text: string) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      // older iOS / no permission: a selected textarea and execCommand
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }
    this.copied = ok; this.toast(ok ? 'Benchmark results copied' : 'Couldn’t copy. Select the table and copy it by hand.');
    const b = this.el?.querySelector('.bp-copy'); if (b) b.textContent = ok ? 'Copied' : 'Copy results';
  }
}
