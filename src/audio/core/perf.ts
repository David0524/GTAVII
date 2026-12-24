/**
 * Audio CPU switches (docs/perf/x15-plans/audio.md). Shared by every AudioSystem on the page.
 *  cull: sub-chains whose level is 0 (an AI car's cabin and wet-spray paths, a grating with no train) are unhooked from
 *        the graph, so the browser doesn't render them. AudioSystem.setCulling(false) restores the always-on graph.
 */
export const AUDIO_PERF = { cull: true };

/** A branch that ends in a gain node driven to 0 when idle: unhooked once it has been at 0 for `hold` seconds. */
export class Branch {
  private on = false; private offAt = -1;
  constructor(private ctx: BaseAudioContext, private tail: AudioNode, private to: AudioNode, private hold = 1) { if (!AUDIO_PERF.cull) this.link(true); }
  get off() { return !this.on; }
  private link(on: boolean) { if (on === this.on) return; this.on = on; if (on) this.tail.connect(this.to); else try { this.tail.disconnect(this.to); } catch { /* disposed */ } }
  /** Call whenever the level is set, and every frame while it's 0. The gain must already be gliding to 0 (tau <= hold / 8). */
  want(active: boolean) {
    if (active || !AUDIO_PERF.cull) { this.offAt = -1; this.link(true); return; }
    if (!this.on) return;
    const t = this.ctx.currentTime; if (this.offAt < 0) this.offAt = t + this.hold; else if (t >= this.offAt) { this.link(false); this.offAt = -1; }
  }
}

/** Filter sweeps here glide over 50 ms or more: coefficients once per render block, not per sample (4x cheaper while anything moves). */
export function kRate(f: BiquadFilterNode) { if (AUDIO_PERF.cull) for (const p of [f.frequency, f.Q, f.gain, f.detune]) try { p.automationRate = 'k-rate'; } catch { /* old WebKit: fixed a-rate */ } }
