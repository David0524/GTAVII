/**
 * The mouse is the game's again as soon as no screen of ours has it: one rule for every card, the map, the title, a film and the change from a controller
 * to the keyboard. (First-hour playthrough: after "Wait until 9:00 PM" he could not turn until he clicked; the map closed with its key did the same.)
 * A browser may refuse for a second after Esc, so it is asked a few times; after that the next click does it, as ever.
 */
export class MouseBack {
  private owed = true; private left = 0; private wait = 0;
  /** `free`: in play or in a film, with no screen over it; `held`: the game has the mouse now */
  update(dt: number, o: { free: boolean; held: boolean; kbm: boolean }, take: () => void) {
    if (!o.kbm || !o.free) { if (!o.held) this.owed = true; this.left = 0; return; }
    if (o.held) { this.owed = false; this.left = 0; return; }
    if (this.owed) { this.owed = false; this.left = 5; this.wait = 0; }
    if (this.left > 0 && (this.wait -= dt) <= 0) { this.left--; this.wait = 0.5; take(); }
  }
}
