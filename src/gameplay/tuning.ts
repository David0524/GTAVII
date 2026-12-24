/**
 * Playtest tuning: the handful of feel numbers a device session should settle, live-editable from the debug panel
 * (scene/TuningPanel.ts, `?tune=1`), and a session recorder that turns a play session into numbers to send back.
 *
 * TUNE is read at the point of use by stealth, aim, police and outcomes, so a slider move takes effect on the next
 * frame. Multipliers are 1 at the shipped values; absolute values default to the shipped constants (a test asserts
 * they match). Imports nothing, so any module can read it without cycles.
 */
export const TUNE_DEFAULTS = {
  // stealth (stealth.ts STEALTH.fill / drain)
  stealthFill: 1, stealthDrain: 1,
  // police: how fast a unit recognises you from a description, and the match needed to start looking (police.ts STOP_MATCH)
  copRecog: 1, stopMatch: 0.55,
  // witnesses: how far a civilian sees a crime (m, daylight; night scales with it) (witnesses.ts SIGHT_DAY)
  witnessSight: 1,
  // touch aim: the lock cone (deg), lock range multiplier, nudge drag (px) and the share of it where the head snaps
  lockCone: 70, lockRange: 1, nudgePx: 24, nudgeSnap: 0.7,
  // pad aim assist: snap angle and magnetism multipliers
  padSnap: 1, padMagnet: 1,
  // outcomes: the hospital bill before wear (cents)
  hospitalBill: 8500,
  // outcomes: the most of the cash on hand a death can take (bill + the attendants' cut)
  deathCap: 0.35,
  // vehicle theft: the hot-wire's time (× 5 s × the lead's lockwork)
  hotwire: 1,
};
export type TuneKey = keyof typeof TUNE_DEFAULTS;
export const TUNE: Record<TuneKey, number> = { ...TUNE_DEFAULTS };

export interface Knob { key: TuneKey; label: string; group: 'Stealth' | 'Police' | 'Touch aim' | 'Pad aim' | 'Outcomes'; min: number; max: number; step: number; unit?: string; help: string }
export const KNOBS: Knob[] = [
  { key: 'stealthFill', label: 'Suspicion fill', group: 'Stealth', min: 0.25, max: 3, step: 0.05, unit: '×', help: 'How fast a watcher\'s meter fills when he sees you. 1× ≈ 1.6 s to spotted walking 8 m off.' },
  { key: 'stealthDrain', label: 'Suspicion drain', group: 'Stealth', min: 0.25, max: 3, step: 0.05, unit: '×', help: 'How fast it empties once he loses sight of you (after 2.5 s of memory).' },
  { key: 'copRecog', label: 'Cop recognition', group: 'Police', min: 0.25, max: 3, step: 0.05, unit: '×', help: 'How fast a patrolman who matches you to a description decides to stop you.' },
  { key: 'stopMatch', label: 'Description match', group: 'Police', min: 0.3, max: 0.9, step: 0.01, help: 'How well you must fit a description before a cop starts looking at you. Lower = more stops.' },
  { key: 'witnessSight', label: 'Witness sight', group: 'Police', min: 0.5, max: 1.5, step: 0.05, unit: '×', help: 'How far civilians see a crime (48 m day / 24 m night at 1×).' },
  { key: 'lockCone', label: 'Lock cone', group: 'Touch aim', min: 20, max: 120, step: 1, unit: '°', help: 'How far off-center a tap-to-lock still finds a target.' },
  { key: 'lockRange', label: 'Lock range', group: 'Touch aim', min: 0.5, max: 1.5, step: 0.05, unit: '×', help: 'Multiplies the weapon\'s lock range (a service revolver 45 m at 1×).' },
  { key: 'nudgePx', label: 'Nudge drag', group: 'Touch aim', min: 8, max: 60, step: 1, unit: 'px', help: 'Drag needed to walk a lock up to the head or down to the legs.' },
  { key: 'nudgeSnap', label: 'Nudge snap', group: 'Touch aim', min: 0.3, max: 1, step: 0.05, help: 'Share of the drag at which the head or legs snaps on (aim magnetism on touch).' },
  { key: 'padSnap', label: 'Pad snap', group: 'Pad aim', min: 0, max: 2, step: 0.05, unit: '×', help: 'The pad soft-lock snap angle.' },
  { key: 'padMagnet', label: 'Pad magnetism', group: 'Pad aim', min: 0, max: 2, step: 0.05, unit: '×', help: 'How hard the aim drags along with a moving target.' },
  { key: 'hotwire', label: 'Hot-wire time', group: 'Outcomes', min: 0.4, max: 1.5, step: 0.05, unit: '×', help: 'Under the dash: 5 s at 1× for an average hand (Teddy 4.5 s, Nick 7 s). A stall\'s retry takes half.' },
  { key: 'deathCap', label: 'Death cost cap', group: 'Outcomes', min: 0.1, max: 1, step: 0.05, help: 'The most of your cash a death can take, bill and the attendants\' cut together. The hospital still bills a broke player $15.' },
  { key: 'hospitalBill', label: 'Hospital bill', group: 'Outcomes', min: 1000, max: 25000, step: 500, unit: '¢', help: 'The bill before injuries (capped at $250).' },
];

export function setTune(key: TuneKey, v: number) {
  const k = KNOBS.find((x) => x.key === key); if (!k || !Number.isFinite(v)) return TUNE[key];
  TUNE[key] = Math.max(k.min, Math.min(k.max, v));
  return TUNE[key];
}
export function resetTune() { Object.assign(TUNE, TUNE_DEFAULTS); }
export function changedTune() { return Object.fromEntries((Object.keys(TUNE) as TuneKey[]).filter((k) => TUNE[k] !== TUNE_DEFAULTS[k]).map((k) => [k, TUNE[k]])); }

/**
 * The session recorder: subscribes to the facade's events and keeps the numbers a tuning pass needs.
 *  - stealth: seconds from a watcher's first "curious" to "spotted"; how often curious watchers settle back to calm.
 *  - aim: player shots, hits, head/leg share, kills, and seconds from a lock to the first hit on that target.
 *  - police: stops, pursuits, times lost, arrests; witness reports filed.
 *  - outcomes: deaths, arrests, cash lost to each.
 * Every tuning change is logged with its time, so numbers can be split by the values in force.
 */
export interface SessionSample { t: number; kind: string; v?: number; info?: Record<string, unknown> }
type On = (type: string, fn: (e: any) => void) => unknown;

export class SessionRecorder {
  readonly samples: SessionSample[] = [];
  private curiousAt = new Map<string, number>();
  private lockAt = new Map<string, number>();
  private started = Date.now();
  constructor(private now: () => number, private device = 'unknown') {}
  private add(kind: string, v?: number, info?: Record<string, unknown>) { if (this.samples.length < 20000) this.samples.push({ t: +this.now().toFixed(2), kind, ...(v !== undefined ? { v: +v.toFixed(3) } : {}), ...(info ? { info } : {}) }); }

  attach(on: On, playerId: () => string | null) {
    on('stealth', (e) => {
      const w = e.watcher as string | undefined; if (!w) return;
      if (e.kind === 'curious' && !this.curiousAt.has(w)) this.curiousAt.set(w, this.now());
      if (e.kind === 'spotted') { const t0 = this.curiousAt.get(w); this.add('stealth.spotted', t0 === undefined ? 0 : this.now() - t0); this.curiousAt.delete(w); }
      if (e.kind === 'lostInterest') { if (this.curiousAt.delete(w)) this.add('stealth.evaded'); }
    });
    on('shot', (e) => { if (e.player) this.add('aim.shot'); });
    on('hit', (e) => {
      const me = playerId(); if (!me || e.shooter !== me || e.melee) return;
      this.add('aim.hit', undefined, { region: e.region, killed: !!e.killed });
      const t0 = this.lockAt.get(e.target); if (t0 !== undefined) { this.add('aim.lockToHit', this.now() - t0); this.lockAt.delete(e.target); }
    });
    on('police', (e) => { if (['stop', 'pursuit', 'lost', 'spotted'].includes(e.kind) && (e.suspect === undefined || e.suspect === playerId())) this.add(`police.${e.kind}`); });
    on('reportFiled', (e) => { if (!e.merged) this.add('police.report'); });
    on('wasted', (e) => this.add('outcome.wasted', e.paid + e.lostCash, { debt: e.debt }));
    on('arrested', (e) => this.add('outcome.arrested', e.cashTaken, { heat: e.heat, fine: e.fine }));
    on('released', (e) => this.add('outcome.released', e.cents, { how: e.how, hours: e.hoursLost }));
  }
  /** the facade's aim lock changed (it calls this; there's no lock event) */
  locked(target: string | null) { if (target && !this.lockAt.has(target)) { this.lockAt.set(target, this.now()); this.add('aim.lock'); } }
  tuned(key: string, v: number) { this.add('tune', v, { key }); }
  mark(label: string) { this.add('mark', undefined, { label }); }

  summary() {
    const of = (k: string) => this.samples.filter((s) => s.kind === k);
    const vals = (k: string) => of(k).map((s) => s.v ?? 0).sort((a, b) => a - b);
    const med = (a: number[]) => (a.length ? +a[Math.floor(a.length / 2)].toFixed(2) : null);
    const hits = of('aim.hit'), shots = of('aim.shot').length;
    const spotted = vals('stealth.spotted'), evaded = of('stealth.evaded').length;
    return {
      minutes: +((this.now()) / 60).toFixed(1),
      stealth: { spotted: spotted.length, evaded, medianSecsToSpotted: med(spotted), evadeRate: spotted.length + evaded ? +(evaded / (spotted.length + evaded)).toFixed(2) : null },
      aim: { shots, hits: hits.length, hitRate: shots ? +(hits.length / shots).toFixed(2) : null, headShare: hits.length ? +(hits.filter((h) => h.info?.region === 'head').length / hits.length).toFixed(2) : null, kills: hits.filter((h) => h.info?.killed).length, locks: of('aim.lock').length, medianLockToHit: med(vals('aim.lockToHit')) },
      police: { reports: of('police.report').length, spotted: of('police.spotted').length, stops: of('police.stop').length, pursuits: of('police.pursuit').length, lost: of('police.lost').length },
      outcomes: { wasted: of('outcome.wasted').length, arrested: of('outcome.arrested').length },
    };
  }
  export() {
    return { v: 1, device: this.device, startedAt: new Date(this.started).toISOString(), tune: { ...TUNE }, changed: changedTune(), summary: this.summary(), samples: this.samples };
  }
}
