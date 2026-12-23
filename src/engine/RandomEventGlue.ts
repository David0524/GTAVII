/**
 * Narrative's trigger files in the live game (gameplay request 25): content/triggers/*.json are random street
 * encounters and overheard conversations. Gameplay decides when one fires (conditions, cooldowns, the real-time floor
 * on repeatable overhears, one live at a time) and raises notice {kind:'randomEvent', id, spot, do}; this routes it:
 *  - `encounter`: the side piece (content/side, `spec`) begins at the spot the trigger fired at. If the player walks
 *    `abandonM` away before reaching its first objective, it is dropped quietly.
 *  - `overhear`: audio's dialogue.overhear at the spot. It ends when its lines have run out (no new line for `quietS`
 *    with the listener in range) or the listener stays `walkAwayM` off for `walkAwayS`.
 * Either way gameplay hears `randomEventEnded(id)`, which frees its live slot. Everything is logged to `log` for the
 * bot and the probe (__T74.randomEvents).
 */

type XZ = { x: number; z: number };
type Act = { type: string; spec?: string; script?: string; at?: string; radius?: number; falloff?: 'soft' | 'hard' };
export type RandomEventNotice = { kind: string; id?: string; spot?: [number, number]; do?: Act[] };

export interface RandomEventDeps {
  g: {
    loadContentTriggers(list: readonly unknown[], resolve: (ref: string) => [number, number] | null): number;
    bindTriggerState(o: { flag?: (f: string) => boolean; weather?: () => string }): void;
    randomEventEnded(id: string): unknown;
  };
  files: readonly unknown[];
  resolve: (ref: string) => XZ | null;
  flag: (f: string) => boolean;
  weather: () => string;
  listener: () => XZ;
  groundY: (x: number, z: number) => number;
  /** begin the side piece at `spot`; false if it can't run now (another mission running, unknown spec) */
  beginEncounter: (spec: string, spot: XZ) => boolean;
  /** is that encounter still running, and has the player reached its first objective? */
  encounterState: (spec: string) => { running: boolean; started: boolean };
  abandonEncounter: () => void;
  overhear?: (o: { script: string; at: { x: number; y: number; z: number }; radius: number; falloff?: 'soft' | 'hard' }) => { stop(): void } | undefined;
  /** audio dialogue events: subtitle / subtitleEnd with ids `${script}/${line}#n` */
  onDialogue?: (t: 'subtitle' | 'subtitleEnd', cb: (e: { id: string }) => void) => unknown;
  now?: () => number;
}

export type RandomEventLog = { t: number; id: string; what: string; detail?: string };

export function bindRandomEvents(d: RandomEventDeps, opt: { quietS?: number; walkAwayM?: number; walkAwayS?: number; abandonM?: number } = {}) {
  const quietS = opt.quietS ?? 6, walkAwayM = opt.walkAwayM ?? 60, walkAwayS = opt.walkAwayS ?? 45, abandonM = opt.abandonM ?? 300;
  const now = d.now ?? (() => performance.now() / 1000);
  const log: RandomEventLog[] = [];
  const note = (id: string, what: string, detail?: string) => { log.push({ t: +now().toFixed(1), id, what, detail }); if (log.length > 200) log.shift(); };
  const loaded = d.g.loadContentTriggers(d.files, (ref) => { const p = d.resolve(ref); return p ? [p.x, p.z] : null; });
  d.g.bindTriggerState({ flag: d.flag, weather: d.weather });
  note('*', 'loaded', `${loaded} of ${d.files.length} trigger files`);

  type Live = { id: string; kind: 'encounter' | 'overhear'; spot: XZ; spec?: string; script?: string; stop?: () => void; lastLine: number; lines: number; awayT: number; open: boolean };
  const live = new Map<string, Live>();
  const end = (l: Live, why: string) => {
    if (!live.delete(l.id)) return;
    l.stop?.();
    d.g.randomEventEnded(l.id);
    note(l.id, 'ended', why);
  };

  d.onDialogue?.('subtitle', (e) => { for (const l of live.values()) if (l.script && e.id.startsWith(`${l.script}/`)) { l.open = true; l.lines++; l.lastLine = now(); } });
  d.onDialogue?.('subtitleEnd', (e) => { for (const l of live.values()) if (l.script && e.id.startsWith(`${l.script}/`)) { l.open = false; l.lastLine = now(); } });

  function onNotice(e: RandomEventNotice) {
    if (e.kind !== 'randomEvent' || !e.id) return;
    const spot = { x: e.spot?.[0] ?? d.listener().x, z: e.spot?.[1] ?? d.listener().z };
    const acts = e.do ?? [];
    const enc = acts.find((a) => a.type === 'encounter' && a.spec), ov = acts.find((a) => a.type === 'overhear' && a.script);
    if (enc) {
      if (!d.beginEncounter(enc.spec!, spot)) { note(e.id, 'skipped', `encounter ${enc.spec} could not begin`); d.g.randomEventEnded(e.id); return; }
      live.set(e.id, { id: e.id, kind: 'encounter', spot, spec: enc.spec, lastLine: now(), lines: 0, awayT: 0, open: false });
      note(e.id, 'encounter', `${enc.spec} at ${spot.x.toFixed(0)},${spot.z.toFixed(0)}`);
    } else if (ov && d.overhear) {
      const at = ov.at ? d.resolve(ov.at) ?? spot : spot, r = ov.radius ?? 10;
      const h = d.overhear({ script: ov.script!, at: { x: at.x, y: d.groundY(at.x, at.z) + 1.6, z: at.z }, radius: r, falloff: ov.falloff });
      if (!h) { note(e.id, 'skipped', `overhear ${ov.script}: no audio`); d.g.randomEventEnded(e.id); return; }
      live.set(e.id, { id: e.id, kind: 'overhear', spot: at, script: ov.script, stop: () => h.stop(), lastLine: now(), lines: 0, awayT: 0, open: false });
      note(e.id, 'overhear', `${ov.script} at ${at.x.toFixed(0)},${at.z.toFixed(0)} r ${r}`);
    } else { note(e.id, 'skipped', `nothing to run (${acts.map((a) => a.type).join(',') || 'empty'})`); d.g.randomEventEnded(e.id); }
  }

  /** once a second is plenty */
  function update(dt: number) {
    const p = d.listener(), t = now();
    for (const l of [...live.values()]) {
      const dist = Math.hypot(p.x - l.spot.x, p.z - l.spot.z);
      if (l.kind === 'encounter') {
        const s = d.encounterState(l.spec!);
        if (!s.running) { end(l, 'encounter over'); continue; }
        if (!s.started && dist > abandonM) { d.abandonEncounter(); end(l, `walked away (${dist.toFixed(0)} m)`); }
        continue;
      }
      l.awayT = dist > walkAwayM ? l.awayT + dt : 0;
      if (l.awayT > walkAwayS) { end(l, `walked away (${dist.toFixed(0)} m)`); continue; }
      if (l.lines > 0 && !l.open && t - l.lastLine > quietS) end(l, `${l.lines} lines`);
    }
  }

  return { onNotice, update, log, live, loaded };
}
