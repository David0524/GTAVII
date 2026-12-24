/**
 * The Practice Chair (SIDE_AUDIT: "a gentle rhythm minigame (cut, wash, set)"; narrative: tap rhythm, no fail).
 * Thirty seconds in Tina's chair to a 96 BPM song off the shop radio, in three phases:
 *  - cut (10 s): scissor snips, a tap on every beat;
 *  - wash (10 s): hold through the rinse, release on the beat (holds of two beats);
 *  - set (10 s): rollers, taps on the off-beats too (syncopation).
 * Every input is judged perfect / good / miss against the chart; there is no fail: the session always ends, and the
 * grade (A/B/C) is what the customer thinks of the haircut, for the dialogue that follows. Touch gets wider windows
 * (screen latency) and the UI can pass a calibrated input offset. Pure and deterministic.
 */
export type NoteKind = 'tap' | 'hold';
export interface Note { i: number; t: number; kind: NoteKind; end?: number; phase: 'cut' | 'wash' | 'set'; judged: null | 'perfect' | 'good' | 'miss'; holding?: boolean }
export const RHYTHM = {
  bpm: 96, phaseSeconds: 10,
  windows: { pad: { perfect: 0.05, good: 0.11 }, touch: { perfect: 0.07, good: 0.14 } },
  points: { perfect: 100, good: 60, miss: 0 },
  grades: { A: 0.85, B: 0.6 },
} as const;

export function chart(bpm: number = RHYTHM.bpm): Note[] {
  const beat = 60 / (bpm >= 20 && bpm <= 400 ? bpm : RHYTHM.bpm), P = RHYTHM.phaseSeconds, out: Note[] = [];
  let i = 0;
  for (let t = beat; t < P - 0.2; t += beat) out.push({ i: i++, t, kind: 'tap', phase: 'cut', judged: null });
  for (let t = P + beat; t + 2 * beat < 2 * P - 0.2; t += 3 * beat) out.push({ i: i++, t, kind: 'hold', end: t + 2 * beat, phase: 'wash', judged: null });
  for (let k = 0, t = 2 * P + beat; t < 3 * P - 0.2; k++, t = 2 * P + beat + k * beat / 2) if (k % 4 !== 3) out.push({ i: i++, t, kind: 'tap', phase: 'set', judged: null }); // and-a-one-and, a breath every fourth half-beat
  return out;
}

export class Rhythm {
  readonly notes: Note[];
  score = 0; combo = 0; best = 0; over = false;
  constructor(readonly device: 'pad' | 'touch' = 'touch', public offset = 0, bpm: number = RHYTHM.bpm) { this.notes = chart(bpm); }
  get length() { return RHYTHM.phaseSeconds * 3; }
  private win() { return RHYTHM.windows[this.device]; }
  private grade(dt: number): 'perfect' | 'good' | 'miss' { const w = this.win(), a = Math.abs(dt); return a <= w.perfect ? 'perfect' : a <= w.good ? 'good' : 'miss'; }
  private mark(n: Note, j: 'perfect' | 'good' | 'miss') { n.judged = j; this.score += RHYTHM.points[j]; this.combo = j === 'miss' ? 0 : this.combo + 1; this.best = Math.max(this.best, this.combo); return j; }
  /** A press at song time `t` (s): judges the nearest unjudged tap, or starts a hold. */
  press(t: number) {
    t -= this.offset;
    const n = this.notes.find((x) => x.judged === null && !x.holding && Math.abs(x.t - t) <= this.win().good);
    if (!n) return null;
    if (n.kind === 'hold') { const j = this.grade(t - n.t); if (j === 'miss') return this.mark(n, 'miss'); n.holding = true; return j; }
    return this.mark(n, this.grade(t - n.t));
  }
  /** A release at `t`: ends a hold, judged on the release beat. */
  release(t: number) {
    t -= this.offset;
    const n = this.notes.find((x) => x.holding && x.judged === null); if (!n) return null;
    n.holding = false;
    return this.mark(n, this.grade(t - (n.end ?? n.t)));
  }
  /** Advance the song: notes that went by unplayed are misses; the end of the song ends it (no fail). */
  tick(t: number) {
    t -= this.offset;
    for (const n of this.notes) if (n.judged === null && (n.kind === 'hold' ? (n.end ?? n.t) : n.t) + this.win().good < t && !(n.holding && t < (n.end ?? n.t) + this.win().good)) this.mark(n, 'miss');
    if (t >= this.length) this.over = true;
  }
  result() {
    const max = this.notes.length * RHYTHM.points.perfect, frac = max ? this.score / max : 0;
    const counts = { perfect: 0, good: 0, miss: 0 }; for (const n of this.notes) if (n.judged) counts[n.judged]++;
    return { grade: frac >= RHYTHM.grades.A ? 'A' as const : frac >= RHYTHM.grades.B ? 'B' as const : 'C' as const, score: this.score, accuracy: +frac.toFixed(3), bestCombo: this.best, ...counts, notes: this.notes.length };
  }
}
