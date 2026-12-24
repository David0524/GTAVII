/** The end: after the third October visit, what became of everybody, one card at a time, then the credits rolling. Any key moves on, holding skips. */
import type { UiHost } from '../../shared/uiHost';
import type { Input } from '../../input/Input';
import { CREDITS, LAST_VISITS, closingFor } from '../data/credits';
import { Modal } from './Modal';
import { esc } from '../util';

const readS = (t: string) => Math.max(3.5, t.split(/\s+/).length * 0.36 + 1.4);
export class EndRoll extends Modal {
  private cards: { who: string; text: string }[] = []; private at = -1; private t = 0; private held = 0; private roll: HTMLElement | null = null; private y = 0; private wait = 0;
  onDone?: () => void;
  constructor(input: Input, private host: UiHost, private seen: Set<string>) { super(input, 'u-endroll'); }
  /** The story has just ended and nobody is speaking: a few seconds later the page comes up, once. */
  watch(dt: number, quiet: boolean) {
    if (this.open || this.seen.has('end.roll') || !this.host.flag || !LAST_VISITS.every((f) => !!this.host.flag!(f))) { this.wait = 0; return; }
    if (quiet && (this.wait += dt) > 4) { this.seen.add('end.roll'); this.start(); }
  }
  start() { this.cards = closingFor((n) => this.host.flag?.(n)); this.at = -1; this.roll = null; this.held = 0; this.host.freezePlayer?.(true); this.show(); this.next(); }
  private next() {
    this.at++; this.t = 0; const c = this.cards[this.at];
    if (c) { this.root.innerHTML = `<div class="er-card"><b>${esc(c.who)}</b><p>${esc(c.text)}</p></div>`; return; }
    this.root.innerHTML = `<div class="er-roll cr-a"><img src="${this.host.baseUrl}ui/wordmark.svg" alt="Tenderloin ’74">${CREDITS.map((q) => `<section><h3>${esc(q.title)}</h3>${q.lines.map((l) => `<p>${l.role ? `<b>${esc(l.role)}</b>` : ''}${esc(l.text)}</p>`).join('')}</section>`).join('')}</div>`;
    this.roll = this.root.querySelector('.er-roll'); this.y = innerHeight;
  }
  override update(dt: number) {
    if (!this.open) return; this.t += dt; const inp = this.input;
    this.held = inp.isHeld('skip') || inp.isHeld('confirm') ? this.held + dt : 0; if (this.held > 1 || inp.pressed('back')) { if (this.roll) { this.hide(); return; } this.at = this.cards.length - 1; this.held = -1e9; this.next(); return; }
    if (this.roll) { this.y -= dt * innerHeight / (inp.isHeld('navDown') ? 4 : 14); this.roll.style.transform = `translateY(${this.y.toFixed(1)}px)`; if (this.y < -this.roll.offsetHeight) this.hide(); return; }
    if ((inp.pressed('confirm') && this.t > 0.6) || this.t > readS(this.cards[this.at]?.text ?? '')) this.next();
  }
  override hide(silent = false) { const was = this.open; super.hide(silent); if (was) { this.host.freezePlayer?.(false); this.onDone?.(); } }
}
