/**
 * Mission end cards (DESIGN_A §6, board 15): large white type low left over the graded street. Passed: narrative's
 * head ("That's a wrap"), the job's name, the takings counting up, the stats; it goes by itself. Failed: the job's name
 * over the head ("Back to one"), why in a plain sentence, the stats, and the choice GTA gives at that moment in our
 * words: Retry, or Carry on. The card waits for it (it carries on by itself after a while). Our own wording and
 * layout: no "mission passed" banner, no "wasted". A death or an arrest inside a job is the hospital or custody
 * card's business (they carry the job's name and the Retry); this card stays out of their way.
 */
import { cardWords } from '../cardWords';
import { gradeWorld } from '../worldGrade';
import { esc, money } from '../util';
import type { Input } from '../../input/Input';
import { glyph } from '../Prompts';

export interface MissionEnd { result: 'passed' | 'failed'; /** a side job (the card says so in its own words) */ side?: boolean; title: string; reason?: string; canSkip?: boolean; cash?: number; lines?: { label: string; value: string }[] }

/** The runtime's fail codes in a sentence (anything else is narrative's own line, kept). */
const WHY: Record<string, string> = {
  caught: 'They caught up with you.',
  wasted: 'You went down.', died: 'You went down.', arrested: 'They took you in.', spotted: 'You were seen.', failed: 'It came apart.',
  timeout: 'You ran out of time.', time: 'You ran out of time.', lost: 'You lost them.', abandoned: 'You walked away from it.', left: 'You walked away from it.',
};
export function failWhy(reason?: string) {
  const r = (reason ?? '').trim(); if (!r) return '';
  const k = WHY[r.toLowerCase()]; if (k) return k;
  const s = r[0].toUpperCase() + r.slice(1);
  return /[.!?]$/.test(s) ? s : `${s}.`;
}
/** A fail the hospital or custody card tells instead of this one. */
export const handedOff = (reason?: string) => /^(wasted|died|arrested)$/i.test(reason ?? '');

export class MissionCard {
  readonly el = document.createElement('div');
  private t = 0; private dur = 0; private cash = 0; private shown = 0;
  private retry: (() => void) | null = null;
  /** three fails in a row at one objective: go on past it (gameplay skipObjective) */
  private skip: (() => void) | null = null;
  private sel = 0; private going = 0;
  constructor(private ctx: () => { input: Input; retry?: () => void; skip?: () => void } | null = () => null) {
    this.el.className = 'u-mcard'; this.el.style.display = 'none';
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b?.classList.contains('mc-retry')) this.doRetry(); else if (b?.classList.contains('mc-skip')) this.doSkip(); else if (!this.retry || b) this.close();
    });
    document.body.appendChild(this.el);
  }

  show(e: MissionEnd) {
    const ok = e.result === 'passed';
    if (!ok && handedOff(e.reason)) return;
    clearTimeout(this.going); // the last card's farewell must not take this one away: nothing would lift the gray it lays over the game
    const c = this.ctx();
    this.retry = !ok && c?.retry ? c.retry : null; this.skip = this.retry && e.canSkip && c?.skip ? c.skip : null; this.sel = 0;
    this.cash = ok ? e.cash ?? 0 : 0; this.shown = 0; this.t = 0; this.dur = ok ? 6 : this.retry ? (e.side ? 14 : Infinity) : 5; // a story job's Retry waits for him, as the hospital's card does: the pad put down for fourteen seconds, and the whole job was gone (M28)
    this.el.className = `u-mcard ${ok ? 'pass' : 'fail'}`;
    // narrative's words (content/ui/ui_cards.json): the head big; passed: the job under it; failed: the job over it, why under it
    const w = cardWords(ok ? (e.side ? 'side_passed' : 'mission_passed') : 'mission_failed', { mission: e.title, reason: failWhy(e.reason) });
    const st = c?.input.promptStyle ?? 'keyboard', touch = st === 'touch';
    this.el.innerHTML = `<div class="band"><div class="in">
        ${ok ? '' : `<span class="lbl">${esc(e.title)} · Failed</span>`}
        <h2>${esc(w.head)}</h2>
        ${ok ? (w.sub ? `<p class="why">${esc(w.sub)}</p>` : '') : e.reason ? `<p class="why">${esc(failWhy(e.reason))}</p>` : ''}
        <div class="rows">${ok && e.cash ? '<div class="row money"><span>Your cut</span><b class="cash">$0.00</b></div>' : ''}${(e.lines ?? []).map((l) => `<div class="row"><span>${esc(l.label)}</span><b>${esc(l.value)}</b></div>`).join('')}</div>
        ${this.retry ? `<div class="mc-btns"><button class="u-btn primary mc-retry">${touch ? '' : `${glyph('confirm' as never, st)} `}Retry</button>${this.skip ? '<button class="u-btn mc-skip">Skip this part</button>' : ''}<button class="u-btn mc-go">${touch ? '' : `${glyph('back' as never, st)} `}Leave it for now</button></div>` : ''}
      </div></div>`;
    this.el.style.display = '';
    gradeWorld(ok ? 'done' : 'failed');
    requestAnimationFrame(() => this.el.classList.add('on'));
  }
  private doSkip() { const s = this.skip; this.close(); s?.(); }
  private doRetry() { const r = this.retry; this.retry = null; this.close(); r?.(); }
  /** (already on its way out: once. Called every frame after its time it put its own end off each time, stayed 'open' for good, and the card for the next job never came) */
  close() { if (this.el.style.display === 'none' || this.el.classList.contains('off')) return; this.retry = null; this.skip = null; gradeWorld(null); this.el.classList.remove('on'); this.el.classList.add('off'); clearTimeout(this.going); this.going = window.setTimeout(() => { this.el.style.display = 'none'; this.el.classList.remove('off'); }, 380); }
  get open() { return this.el.style.display !== 'none'; }
  /** waiting on Retry / Carry on (the HUD keeps the confirm and back presses for it) */
  get asking() { return this.open && !!this.retry; }

  update(dt: number) {
    if (!this.open) return;
    this.t += dt;
    if (this.cash && this.t > 0.7 && this.shown < this.cash) {
      this.shown = Math.min(this.cash, this.shown + this.cash * dt / 1.1);
      const c = this.el.querySelector('.cash'); if (c) c.textContent = money(this.shown);
    }
    const inp = this.ctx()?.input;
    if (this.retry && inp && this.t > 0.9) {
      // left / right move between the buttons; confirm takes the one in focus (Retry unless moved)
      const btns = [...this.el.querySelectorAll<HTMLElement>('.mc-btns button')], d = (inp.pressed('navRight') ? 1 : 0) - (inp.pressed('navLeft') ? 1 : 0);
      if (d) { this.sel = Math.max(0, Math.min(btns.length - 1, this.sel + d)); this.t = Math.min(this.t, 1); btns.forEach((b, i) => b.classList.toggle('is-focus', i === this.sel)); }
      if (inp.pressed('confirm')) { const b = btns[this.sel]; if (b?.classList.contains('mc-skip')) this.doSkip(); else if (b?.classList.contains('mc-go')) this.close(); else this.doRetry(); return; }
      if (inp.pressed('back')) { this.close(); return; }
    }
    if (this.t > this.dur) this.close();
  }
}
