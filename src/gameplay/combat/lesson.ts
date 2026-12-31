/**
 * The fights in which the player learns to fight (M1's stick-up, M2's movers): short rounds instead of one blow and a man who runs (playtest, three times).
 * open: his hands are down, two clean blows (or one heavy) count and end the round. back: he covers up and steps out of reach. swing: he comes with one blow
 * that can be seen coming, to be blocked or stepped away from; then he is open again. In the last round two clean blows put him out. Until then he does not run.
 */
export const OPEN_S = 3.2, BACK_S = 1.4, SWING_CAP_S = 6, CLEAN = 2;
export class Lesson {
  round = 1; phase: 'open' | 'back' | 'swing' = 'open'; t = 0; clean = 0; swung = false; swings = 0; /** his swings since the pupil last struck: who only stands there is not spared for ever */ unanswered = 0;
  get patient() { return this.unanswered < 3; }
  constructor(readonly rounds: number) {}
  private to(p: Lesson['phase']) { this.phase = p; this.t = 0; this.swung = false; }
  /** a blow of the player's has met him. `share`: of his whole health; `turned`: it ended the round; `out`: it ended the fight */
  blow(heavy: boolean, blocked: boolean, striking = false): { share: number; turned: boolean; out: boolean } {
    this.unanswered = 0;
    // right after his own blow he is as open as he gets; while it is still coming he is not
    if (blocked || !(this.phase === 'open' || (this.phase === 'swing' && this.swung && !striking))) return { share: 0.01, turned: false, out: false };
    const n = heavy || this.phase === 'swing' ? 2 : 1 /* (an answer to his blow is worth two) */, share = (n / CLEAN) * (0.88 / this.rounds); this.clean += n;
    if (this.clean < CLEAN) return { share, turned: false, out: false };
    this.clean = 0; if (this.round >= this.rounds) return { share: 1, turned: true, out: true };
    this.round++; this.to('back'); return { share, turned: true, out: false };
  }
  /** `idle`: neither striking nor rocked by a blow. `swing`: he throws it now */
  step(dt: number, near: boolean, idle: boolean): { swing: boolean } {
    this.t += dt;
    if (this.phase === 'open' && this.t > (this.patient ? OPEN_S : OPEN_S / 2) && idle) this.to('swing');
    else if (this.phase === 'back' && this.t > BACK_S && idle) this.to('swing');
    else if (this.phase === 'swing') {
      if (this.swung) { if (idle && this.t > 0.2) this.to('open'); }
      else if (near && idle) { this.swung = true; this.t = 0; this.swings++; this.unanswered++; return { swing: true }; }
      else if (this.t > SWING_CAP_S) this.to('open'); // (he cannot get at him)
    }
    return { swing: false };
  }
}
/** four rounds in all for one man, three for each of several who come one after the other */
export const roundsFor = (men: number) => (men > 1 ? 3 : 5);
/** a man with a name, alone, who fights for himself and teaches nothing (Lonnie, M8) */
export const ROUNDS_NAMED = 5;
/** what his blows do to the pupil: who never raises a hand still gets through on the first try */
export const LESSON_HURT = 0.6;
