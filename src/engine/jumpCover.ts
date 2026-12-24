/**
 * Black over the picture while a jump across the city is not drawn yet (oversight 2026-12-24; exteriors 2 saw buildings with parts
 * missing right after one). A save loaded in play, a retry, the hospital, the precinct and the subway all move the lead in one
 * frame to streets whose shaders may never have been built. engine/nearStreet.ts holds him there, 5 s at most once the ground stands; this
 * hides the street meanwhile. Longer than a beat (0.7 s) and UI's card comes up on the black: hour, place and the thin rule that moves.
 * Its movement is CSS, so it goes on while the page is busy.
 * New game and Continue have UI's own card for it. It borrows UI's veil (.t74-veil), so the warm passes run behind it too.
 */
/** farther than this between two frames is no walking, driving or lift */
export const JUMP_M = 40;
type Veil = { classList: { add(c: string): void; remove(c: string): void; contains(c: string): boolean }; style: { transition: string }; innerHTML: string; querySelector?(q: string): { style: { transform: string }; textContent: string | null } | null };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export class JumpCover {
  private last: { x: number; z: number } | null = null; private mine = false;
  constructor(private veil: () => Veil | null, private enabled = true, private words: () => { hour: string; place: string } = () => ({ hour: '', place: '' })) {}
  get on() { return this.mine; }
  /** Once a frame, before it is drawn. True on the frame he turns up somewhere else in play: from there on it is black. A cutscene
   *  covers its own cuts. Out of the title counts as a jump however near, unless UI's card is up (New game, Continue): a save loaded
   *  from the title's list has none. */
  frame(p: { x: number; z: number }, state: string): boolean {
    if (state === 'title') { this.last = { x: Infinity, z: 0 }; return false; }
    if (state === 'cutscene') { this.last = { x: p.x, z: p.z }; return false; }
    if (state !== 'play') return false; // a menu: judged when play goes on
    const was = this.last; this.last = { x: p.x, z: p.z };
    if (!this.enabled || !was || Math.hypot(p.x - was.x, p.z - was.z) < JUMP_M) return false;
    const v = this.veil(); if (!v || v.classList.contains('on')) return false;
    const w = this.words();
    v.innerHTML = `<div class="vl-card"><b class="vl-hour">${esc(w.hour)}</b><span class="vl-place">${esc(w.place)}</span><i class="vl-rule"><b></b><i></i></i></div>`;
    v.style.transition = 'none'; v.classList.add('on'); v.classList.add('card'); return this.mine = true; // at once: a fade would show the street it hides
  }
  /** how much of the street is there, 0..1: the rule fills with it. Hour and corner are read again: they settle a moment after the jump */
  progress(p: number) {
    const v = this.mine ? this.veil() : null; if (!v?.querySelector) return; const w = this.words();
    for (const [q, t] of [['.vl-hour', w.hour], ['.vl-place', w.place]]) { const e = v.querySelector(q); if (e && e.textContent !== t) e.textContent = t; }
    const bar = v.querySelector('.vl-rule i'); if (bar) bar.style.transform = `scaleX(${Math.max(0.04, Math.min(1, p)).toFixed(3)})`;
  }
  lift() { if (!this.mine) return; this.mine = false; const v = this.veil(); if (v) { v.style.transition = ''; v.classList.remove('card'); v.classList.remove('on'); } }
}
