/**
 * The period card's rule (New Game, a load): what the solid bar shows. Engine's castReady progress can sit just under 1
 * for a long time (live 3a883d02: 0.9999 for minutes while warm passes ran), and a bar parked at the end reads as frozen.
 * Until the cast is ready the bar stops at 96 %; ready fills it. Under it a compositor-only creep (gta.css .vl-rule b)
 * keeps the rule moving even when the main thread is busy, so the card never looks hung.
 */
export const CARD_BAR_MAX = 0.96;
export function cardBar(progress: number | undefined, ready: boolean): number {
  if (ready) return 1;
  const p = Number.isFinite(progress) ? (progress as number) : 0;
  return Math.max(0.04, Math.min(CARD_BAR_MAX, p));
}

export interface VeilCard { day: string; hour: string; place: () => string }
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** the clock's hands, in degrees, for "8:15 P.M." */
export function clockHands(hour: string) { const m = /(\d+):(\d+)/.exec(hour), h = m ? +m[1] % 12 : 0, min = m ? +m[2] : 0; return { hour: h * 30 + min / 2, minute: min * 6 }; }
/** lines on the card, one after another: how many, and how long each stands (gta.css .vl-lines has the same numbers) */
export const LINES = 6, LINE_S = 4;
/** The card on the black: the day, a wall clock at the scene's hour, the corner, the rule, and what the city is up to meanwhile. The clock's
 *  second hand and the changing lines are animations the browser runs by itself: the page is busy for seconds at a time here, and a still card was once
 *  reported as a freeze. */
export function cardHtml(c: VeilCard, lines: readonly string[] = [], from = Math.floor(Math.random() * 97)) {
  const a = clockHands(c.hour), said = lines.length ? Array.from({ length: Math.min(LINES, lines.length) }, (_, i) => lines[(from + i * 7) % lines.length]) : [];
  const ticks = Array.from({ length: 12 }, (_, i) => `<u style="transform:rotate(${i * 30}deg)"${i % 3 ? '' : ' class="q"'}></u>`).join('');
  return `<div class="vl-card"><span class="vl-day">${esc(c.day)}</span><span class="vl-clock" aria-hidden="true">${ticks}<i class="h" style="transform:rotate(${a.hour}deg)"></i><i class="m" style="transform:rotate(${a.minute}deg)"></i><i class="s"></i></span><b class="vl-hour">${esc(c.hour)}</b><span class="vl-place">${esc(c.place())}</span><i class="vl-rule"><b></b><i></i></i><span class="vl-lines">${said.map((t, i) => `<em style="animation-delay:${i * LINE_S + 0.7}s">${esc(t)}</em>`).join('')}</span><span class="vl-go"></span></div>`;
}
/** nothing known yet: the clock stands at twelve and its hands swing round once the hour is known (gta.css) */
export const BLANK_CARD: VeilCard = { day: '', hour: '', place: () => '' };
/** the words and the hour onto a card that already stands: nothing is built anew, so nothing fades in twice */
export function fillCard(el: ParentNode, c: VeilCard) {
  const set = (q: string, t: string) => { const e = el.querySelector<HTMLElement>(q); if (e && e.textContent !== t) e.textContent = t; }, a = clockHands(c.hour);
  set('.vl-day', c.day); set('.vl-hour', c.hour); set('.vl-place', c.place());
  for (const [q, d] of [['.vl-clock .h', a.hour], ['.vl-clock .m', a.minute]] as const) { const e = el.querySelector<HTMLElement>(q); if (e) e.style.transform = `rotate(${d}deg)`; }
}
