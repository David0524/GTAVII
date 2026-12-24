/**
 * Black over the picture while a jump across the city is not drawn yet (oversight 2026-12-24; exteriors 2 saw buildings with parts
 * missing right after one). A save loaded in play, a retry, the hospital, the precinct and the subway all move the lead in one
 * frame to streets whose shaders may never have been built. engine/nearStreet.ts holds him there; this hides the street meanwhile.
 * New game and Continue have UI's own card for it. It borrows UI's veil (.t74-veil), so the warm passes run behind it too.
 */
/** farther than this between two frames is no walking, driving or lift; and how long the black may stay (the near street's own cap, under it) */
export const JUMP_M = 40, COVER_MS = 20_000;
type Veil = { classList: { add(c: string): void; remove(c: string): void; contains(c: string): boolean }; style: { transition: string } };

export class JumpCover {
  private last: { x: number; z: number } | null = null; private mine = false;
  constructor(private veil: () => Veil | null, private enabled = true) {}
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
    v.style.transition = 'none'; v.classList.add('on'); return this.mine = true; // at once: a fade would show the street it hides
  }
  lift() { if (!this.mine) return; this.mine = false; const v = this.veil(); if (v) { v.style.transition = ''; v.classList.remove('on'); } }
}
