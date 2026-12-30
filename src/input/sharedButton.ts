/**
 * Two things on offer and one button for both (a controller's Y is "use" and "get in"): a tap takes the first, holding it takes the second.
 * Keys have E and F; there this is never asked.
 */
export const HOLD_S = 0.45;
export class SharedButton {
  private t = 0; private on = false; /** the finger that made the choice is still down: nothing else may take this press */ spent = false;
  update(held: boolean, pressed: boolean, dt: number): 'tap' | 'hold' | null {
    if (pressed && !this.spent) { this.on = true; this.t = 0; }
    if (!held) this.spent = false;
    if (!this.on) return null;
    if (!held) { this.on = false; return 'tap'; } // (also a tap shorter than a frame: down and up between two looks)
    if ((this.t += dt) < HOLD_S) return null;
    this.on = false; this.spent = true; return 'hold';
  }
  /** nothing is shared any more (he walked on while he held it) */
  drop() { this.on = false; }
  /** 0..1 of the hold, for the ring round the button */
  get progress() { return this.on ? Math.min(1, this.t / HOLD_S) : 0; }
}
/** With both a car and something else in reach: which is the tap? The car, as everybody's thumb expects; but not while a policeman waits for his answer. */
export const carFirst = (kind: string | undefined) => kind !== 'payOff' && kind !== 'surrender';
