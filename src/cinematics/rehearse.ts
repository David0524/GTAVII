/**
 * Before a scene's first picture, still behind black or the card, its own camera goes through the first seconds and waits at each stop until
 * all it sees there is really drawn (oversight 24 Dec: New game opened from above Madison Square on plain boxes, with cars as dark plates on
 * the road). Being there is what makes the city come: blocks and fronts stream by the camera, and shaders are built for what is in the picture.
 * Counted in drawn pictures as well as seconds: on a slow machine 20 s are a handful of pictures, in which nothing can be ready.
 */
export interface RehearsalHost {
  /** what this view still lacks, by name; empty: all drawn */ missing(): string[];
  /** pictures drawn so far */ frames(): number;
  now?(): number;
}
/** seconds between stops; pictures at one stop at most; the same for all stops together; seconds at most */
export const STOP_EVERY = 1.5, STOP_FRAMES = 120, ALL_FRAMES = 480, MAX_MS = 90_000;
/** nobody sits before black for longer than this (oversight, 25 Dec), on a machine that draws at all: by then it has drawn this many pictures. One that draws one a second gets its pictures first */
export const HOLD_MS = 8_000, HOLD_FRAMES = 60;
/** is the wait over, whatever is still missing? */
export const heldLongEnough = (ms: number, frames: number, maxMs: number) => ms >= maxMs || (ms >= HOLD_MS && frames >= HOLD_FRAMES);
/** from then on a key press goes on with what is ready (oversight 24 Dec: nobody is to sit before a card he cannot leave) */
export const MAY_GO_MS = 10_000;
/** scenes worth it, with the seconds to go through; the others stop at the player's own view, if they start from it, and at their first framing (CinematicPlayer) */
export const REHEARSED: Record<string, number> = { m01_opening: 9 };

export class Rehearsal {
  /** the stops in scene time: through the seconds, then the first picture again */ readonly stops: number[];
  /** what was still missing where it had to go on, by stop */ readonly left: { at: number; missing: string[] }[] = [];
  private i = 0; private from: number; private first: number; private t0: number;
  /** `card`: a card with something to look at stands over it (the opening): it may take its full time */
  constructor(seconds: number, private h: RehearsalHost, private maxMs = MAX_MS, private card = true) {
    this.stops = []; for (let t = 0; t < seconds; t += STOP_EVERY) this.stops.push(t); this.stops.push(Math.max(0, seconds - 0.05), 0);
    this.first = this.from = h.frames(); this.t0 = this.now();
  }
  private now() { return this.h.now?.() ?? performance.now(); }
  /** may the player go on now? The card says so (UI) */
  get mayGo() { return this.i < this.stops.length && this.now() - this.t0 >= MAY_GO_MS; }
  /** he pressed a key: on with what there is, from the first picture. False while it is too early */
  go(): boolean { if (!this.mayGo) return false; const missing = this.h.missing(); if (missing.length) this.left.push({ at: this.stops[this.i], missing }); this.i = this.stops.length; return true; }
  get progress() { return this.i / this.stops.length; }
  get frames() { return this.h.frames() - this.first; }
  get seconds() { return (this.now() - this.t0) / 1000; }
  /** the scene time to show now; null: it may begin. Call it as often as you like, it counts drawn pictures */
  next(): number | null {
    if (this.i >= this.stops.length) return null;
    const n = this.h.frames() - this.from;
    // the picture before the last one may still be from the stop before
    if (n >= 2) {
      const missing = this.h.missing(), over = this.frames >= ALL_FRAMES || (this.card ? this.now() - this.t0 >= this.maxMs : heldLongEnough(this.now() - this.t0, this.frames, this.maxMs));
      if (!missing.length || n >= STOP_FRAMES || over) {
        if (missing.length) this.left.push({ at: this.stops[this.i], missing });
        this.i = over ? this.stops.length : this.i + 1; this.from = this.h.frames();
        if (this.i >= this.stops.length) return null;
      }
    }
    return this.stops[this.i];
  }
}
