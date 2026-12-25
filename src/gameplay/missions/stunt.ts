/**
 * Night Rate: Stunt Driver (SIDE_AUDIT: "director's shot-list judging: marks, skids on cue, camera car").
 * A take is a shot list of beats in order; the judge watches the picture car and calls "Print it!" or "Again!".
 *  - mark:  pass within `r` of a point (optionally under `maxSpeed`): hitting your mark.
 *  - skid:  slide on cue near a point: heading at least `minSlipDeg` off the direction of travel, moving.
 *  - speed: hold a speed band (m/s) for `seconds`, any time after the previous beat.
 *  - stop:  come to rest within `r` (the final mark).
 * Throughout: a crash spoils the take, and the camera car must keep you in frame (distance in its band) for at
 * least `inFrame` of the take. Marks are generous for phones (narrative: retakes free, no precision at walking pace).
 * Pure: the facade feeds positions, speed and heading per frame; slip is measured from the movement itself.
 */
export type Beat =
  | { kind: 'mark'; at: [number, number]; r?: number; maxSpeed?: number; label?: string }
  | { kind: 'skid'; at: [number, number]; r?: number; minSlipDeg?: number; label?: string }
  | { kind: 'speed'; min: number; max: number; seconds: number; label?: string }
  | { kind: 'stop'; at: [number, number]; r?: number; label?: string };
export interface ShotList { beats: Beat[]; camera?: { min: number; max: number; inFrame: number }; timeLimit?: number }
export interface TakeResult { printed: boolean; beats: { kind: Beat['kind']; label?: string; ok: boolean }[]; crashed: boolean; inFrame: number | null; seconds: number }

export const STUNT = { markR: 6, skidR: 10, stopR: 6, minSlipDeg: 25, stopSpeed: 0.5, timeLimit: 120 } as const;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // (taking turns off one by one never ended for an endless angle)

export class Take {
  private i = 0; private t = 0; private hold = 0; private crashed = false;
  private framed = 0; private framedSamples = 0;
  private last: [number, number] | null = null;
  readonly results: { kind: Beat['kind']; label?: string; ok: boolean }[] = [];
  done: TakeResult | null = null;
  constructor(readonly list: ShotList) {}
  get beat() { return this.list.beats[this.i] ?? null; }
  crash() { this.crashed = true; }
  /** One frame: car position, speed (m/s), heading (yaw, 0 = -z), and the camera car's distance if there is one. */
  update(dt: number, at: [number, number], speed: number, yaw: number, cameraDist: number | null = null) {
    if (this.done) return this.done;
    this.t += dt;
    // slip: heading vs the direction actually travelled
    let slipDeg = 0;
    if (this.last && speed > 2) { const dx = at[0] - this.last[0], dz = at[1] - this.last[1]; if (Math.hypot(dx, dz) > 1e-3) slipDeg = Math.abs(wrap(Math.atan2(-dx, -dz) - yaw)) * 180 / Math.PI; }
    this.last = at;
    const cam = this.list.camera;
    if (cam && cameraDist !== null) { this.framedSamples++; if (cameraDist >= cam.min && cameraDist <= cam.max) this.framed++; }
    const b = this.beat;
    if (b) {
      const near = (p: [number, number], r: number) => Math.hypot(at[0] - p[0], at[1] - p[1]) <= r;
      switch (b.kind) {
        case 'mark': if (near(b.at, b.r ?? STUNT.markR) && (b.maxSpeed === undefined || speed <= b.maxSpeed)) this.pass(b); break;
        case 'skid': if (near(b.at, b.r ?? STUNT.skidR) && slipDeg >= (b.minSlipDeg ?? STUNT.minSlipDeg)) this.pass(b); break;
        case 'speed': this.hold = speed >= b.min && speed <= b.max ? this.hold + dt : 0; if (this.hold >= b.seconds) this.pass(b); break;
        case 'stop': if (near(b.at, b.r ?? STUNT.stopR) && speed <= STUNT.stopSpeed) this.pass(b); break;
      }
    }
    if (this.crashed || !this.beat || this.t >= (this.list.timeLimit ?? STUNT.timeLimit)) this.finish();
    return this.done;
  }
  private pass(b: Beat) { this.results.push({ kind: b.kind, label: b.label, ok: true }); this.i++; this.hold = 0; }
  private finish() {
    for (let k = this.i; k < this.list.beats.length; k++) { const b = this.list.beats[k]; this.results.push({ kind: b.kind, label: b.label, ok: false }); }
    const inFrame = this.framedSamples ? this.framed / this.framedSamples : null;
    const framedOk = !this.list.camera || inFrame === null || inFrame >= this.list.camera.inFrame;
    this.done = { printed: !this.crashed && this.results.every((r) => r.ok) && framedOk, beats: this.results, crashed: this.crashed, inFrame: inFrame === null ? null : +inFrame.toFixed(2), seconds: +this.t.toFixed(1) };
  }
}
