/**
 * How long the skip key has been held, by the wall clock, from the picture that first saw it down. Adding up the time between pictures made a tap a
 * second long wherever pictures are a second apart, and in the first picture of a scene all the time since the last scene: one key press on New
 * game's card threw the whole opening away (tested in the game, 25 Dec).
 */
export class SkipHold {
  /** seconds held; runs back twice as fast once let go */ held = 0;
  private last = 0; private was = false;
  /** a new scene: a key that is down already counts from its first picture on */
  reset() { this.held = 0; this.was = false; }
  /** once a picture: is the key down, and the time in seconds. True when it has been down for `full` seconds */
  update(down: boolean, now: number, full = 1): boolean {
    const gone = now - this.last; this.last = now;
    if (down) { if (this.was) this.held += gone; } else this.held = Math.max(0, this.held - gone * 2);
    this.was = down; return this.held >= full;
  }
}
