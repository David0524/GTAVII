/**
 * Dialogue and bark playback with subtitle timing.
 *
 *  play(script, line, at?, opts?)  scene dialogue: keys the duckers (radio -11 dB, ambience -5 dB),
 *                                  'scene' subtitle channel, resolves when the line has been heard
 *                                  and is readable (never sooner than the reading time).
 *  overhear({script, at, radius})  narrative N3: positional, 'ambient' channel, does not duck,
 *                                  fades with distance, and is cut cleanly with a trailing "…"
 *                                  (subtitleEnd {cut:true}) when the listener walks out of range.
 *  bark(text, at, speaker)         short positional lines from NPCs (optional subtitle).
 *  filter 'phone' | 'radio'        1974 telephone (carbon mic, 300-3400 Hz, a little hum and grit)
 *                                  and radio-speaker treatment for calls and broadcasts.
 *
 * Voice source: recorded files from audio/manifest.json `voice` entries when present, otherwise the
 * PLACEHOLDER formant voice (dialogue/voice.ts). Lines come from registered scripts or are fetched
 * from content/dialogue/<id>.json (the narrative format: {id, lines:[{id, speaker, emotion, text}]}).
 */
import { leadSpeaker, doorSpeaker, fearSpeaker, roleSpeaker } from './voiceKey';
import { ShuffleBags } from './shuffleBag';
import type { Env } from '../env';
import type { Voice } from '../core/voices';
import type { Vec3 } from '../config';
import { syllableScript, speakerVoice, readingTime, type SpeakerVoice } from './voice';
import type { VoiceLibrary } from './voiceLibrary';
import { hyp } from '../core/hyp';
import { Hush, smallTalk } from '../world/hush';

/** A street pool's contexts heard most (the harvest takes the next pick of each while the pool's bank is loaded). */
const HARVEST_CONTEXTS = ['idle', 'greet', 'player_running', 'collision', 'horn'];
/** `voiced: false` (a script or one line): subtitle only, by design (narrative's phone calls): no voice, not even the placeholder. */
export interface Line { id: string; speaker?: string; emotion?: string; text?: string; if?: string; choices?: unknown[]; voiced?: boolean }
export interface Script { id: string; lines: Line[]; voiced?: boolean }
export type Channel = 'scene' | 'ambient' | 'radio' | 'phone';
export interface SubtitleEvent { id: string; speaker: string; text: string; duration: number; channel: Channel; overheard?: boolean; at?: Vec3 }
export interface SubtitleEndEvent { id: string; cut: boolean; text?: string }

let lineSerial = 0;
/** Does a line that names a time of day fit the clock? `hours`: [from, to] "HH:MM", may pass midnight; none: any time. */
export function inHours(hours: readonly string[] | undefined, minutes: number): boolean {
  if (!hours || hours.length < 2) return true; const [a, b] = hours.map((h) => { const [x, y] = h.split(':').map(Number); return x * 60 + (y || 0); }), m = ((minutes % 1440) + 1440) % 1440; return a <= b ? m >= a && m < b : m >= a || m < b;
}

export class DialogueSystem {
  private scripts = new Map<string, Script>();
  private handlers: { subtitle: ((e: SubtitleEvent) => void)[]; subtitleEnd: ((e: SubtitleEndEvent) => void)[] } = { subtitle: [], subtitleEnd: [] };
  private overheard: { at: Vec3; radius: number; cancel: () => void; voice: Voice | null; cutReq: boolean; ducked: boolean; showing: boolean }[] = [];
  speakers: Record<string, Partial<SpeakerVoice>> = {};
  stats = { /** lines that crossed the whispering arches */ archCarried: 0, lines: 0, cut: 0, placeholder: 0, rendered: 0, subtitleOnly: 0, barks: 0, settledBy: {} as Record<string, number>, overheardHeld: 0, overheardDucked: 0, overheardCut: 0 };
  /** Rendered speech; null = placeholder voice only. */
  lib: VoiceLibrary | null = null;
  /** false = never fetch content/ (hermetic tests); registered scripts still work. */
  contentEnabled = true;

  constructor(private env: Env, private baseUrl: string) {}

  registerScript(s: Script) { this.scripts.set(s.id, s); }
  on(type: 'subtitle' | 'subtitleEnd', cb: (e: any) => void) { (this.handlers[type] as ((e: unknown) => void)[]).push(cb); }
  private fire<K extends keyof DialogueSystem['handlers']>(type: K, e: Parameters<DialogueSystem['handlers'][K][number]>[0]) { for (const h of this.handlers[type]) (h as (x: unknown) => void)(e); }

  private async script(id: string): Promise<Script | null> {
    if (this.scripts.has(id)) return this.scripts.get(id)!;
    if (!this.contentEnabled) return null;
    // Narrative files are named without the 'dlg.' namespace (dlg.m01_lobby -> m01_lobby.json).
    const deadline = performance.now() + 6000; // one budget for the whole lookup
    for (const name of [id.replace(/^dlg\./, ''), id]) {
      const left = (deadline - performance.now()) / 1000; if (left <= 0.05) break;
      try { const r = await fetchWithTimeout(`${this.baseUrl}content/dialogue/${name}.json`, left); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) { const s = await r.json(); this.scripts.set(id, s); void this.lib?.preload(s.lines ?? []); return s; } } catch { /* offline */ }
    }
    return null;
  }

  /**
   * Build the voice for one line. Returns the voice, its duration and a way to cut it. Without its clip (missing, or late)
   * a line has no voice: its subtitle runs for the clip's length and nothing is heard. (A synthetic mumble used to stand
   * in; beside real voices it sounded like a fault.)
   */
  private speak(line: Line, o: { at?: Vec3 | (() => Vec3); unkeyed: boolean; filter?: 'phone' | 'radio' | 'pa' | 'pa_far'; gain?: number; onDone: () => void }, buf: AudioBuffer | null = null): { voice: Voice | null; duration: number } {
    const speaker = line.speaker ?? 'unknown';
    // A line whose clip is missing or late keeps the length its clip has, so the scene and its subtitles keep their time.
    const duration = buf ? buf.duration : this.lib?.duration(speaker, line.emotion, line.text ?? '') ?? syllableScript(line.text ?? '', line.emotion, speakerVoice(speaker, this.speakers)).duration;
    if (!buf) { this.stats.placeholder++; return { voice: null, duration }; }
    this.stats.rendered++;
    const env = this.env;
    // Narrative marks how a line is heard in front of it: a payphone, a radio.
    if (!o.filter) { const m = /^\s*\((Payphone|Phone|Radio)\)/.exec(line.text ?? ''); if (m) o = { ...o, filter: m[1] === 'Radio' ? 'radio' : 'phone' }; }
    // Under the whispering arches a voice from the far corner runs along the tile and arrives at yours: heard close, in
    // front of the face you have to the wall, thin and bright, with the vault's comb on it, however softly it was said.
    const far = o.at && !o.filter && env.whisperingArch?.() ? (typeof o.at === 'function' ? o.at() : o.at) : null, L = env.vm.listener;
    const arch = !!far && hyp(far[0] - L.position[0], far[2] - L.position[2]) > ARCH_NEAR; if (arch) { this.stats.archCarried++; o = { ...o, at: () => { const l = env.vm.listener; return [l.position[0] + l.forward[0] * 0.9, l.position[1] + 0.5, l.position[2] + l.forward[2] * 0.9]; } }; }
    const filter = arch ? 'arch' as const : o.filter;
    // Inner thoughts (Teddy's) are dry and in the head: no room, no position.
    const dry = line.emotion === 'inner';
    const voice = env.vm.play({ name: `dlg.${line.id}`, bus: 'dialogue', category: 'voice', priority: o.unkeyed ? 6 : 9, duration: duration + 0.3, gain: o.gain ?? 1, at: dry ? undefined : o.at, occlude: !dry && !!o.at, ...(dry ? { wet: 0 } : {}), unkeyed: o.unkeyed, pinned: !o.at,
      onEnd: o.onDone,
      build: (ctx) => {
        // Rendered speech (eSpeak NG, normalised to -20 LUFS offline).
        const src = ctx.createBufferSource(); src.buffer = buf; const out = ctx.createGain(); out.gain.value = 1.4; const nodes: AudioNode[] = [src, out];
        let n: AudioNode = src; for (const x of speakerChain(ctx, filter, nodes)) { n.connect(x); n = x; } n.connect(out);
        return { output: out, start: (w, off) => src.start(w, Math.min(off, buf.duration)), stop: (w) => { try { src.stop(w); } catch { /* */ } }, dispose: () => { try { src.stop(); } catch { /* */ } for (const x of nodes) try { x.disconnect(); } catch { /* */ } }, setPitch: (p) => { src.playbackRate.value = p; } };
      }, resumable: true });
    return { voice, duration };
  }

  /** Load a script and its voice banks ahead of time (a mission or scene about to start). */
  async preload(scriptId: string): Promise<void> { const s = await this.script(scriptId); if (s && this.lib) await this.lib.preload(s.lines); }

  /** Scene dialogue. Resolves when the line is done and has been on screen long enough to read. */
  async play(scriptId: string, lineId: string, at?: Vec3, opts: { filter?: 'phone' | 'radio'; channel?: Channel } = {}): Promise<void> {
    // Registered from the first moment, so a cut() while the script or the bank is still loading cancels this line too.
    // A cut while the script or the bank is loading settles at once: the loads race this (they finish in the background).
    let cancelled = false, wake = () => {}; const cut = new Promise<null>((r) => { wake = () => r(null); }); const early = () => { cancelled = true; wake(); }; this.loadingLines.add(early); this.sceneStarted();
    try { return await this.playLine(scriptId, lineId, at, opts, () => cancelled, cut); } finally { this.loadingLines.delete(early); this.sceneMaybeEnded(); }
  }
  /** A scene or phone line is playing or loading (overheard conversations hold their next line). */
  private sceneBusy() { return this.pending.size + this.loadingLines.size > 0; }
  /** A scene, mission or phone line is loading, speaking or being read, or ended less than `tailS` ago (wall clock, so a
   *  frozen audio clock can't hold it open). Horns near the player wait for this (oversight P0: no horn onset under a line). */
  sceneHold(tailS = 0.5) { return this.sceneBusy() || performance.now() - this.sceneEndedAt < tailS * 1000; }
  private sceneEndedAt = -1e9;
  /** A scene line starting: an overheard line already speaking ducks 12 dB, or is cut (trailing ellipsis) when the listener is further than half its radius away. */
  private sceneStarted() {
    for (const e of this.overheard) { const v = e.voice; if (!v && e.showing) { e.cutReq = true; this.stats.overheardCut++; continue; } if (!v || v.stopped) continue; if (this.dist(e.at) > e.radius / 2) { e.cutReq = true; this.stats.overheardCut++; } else if (!e.ducked) { e.ducked = true; v.setGain(v.gain * 0.25); this.stats.overheardDucked++; } }
  }
  /** The scene went quiet: ducked overheard lines come back up. */
  private sceneMaybeEnded() { if (this.sceneBusy()) return; this.sceneEndedAt = performance.now(); for (const e of this.overheard) { if (e.ducked && e.voice && !e.voice.stopped) e.voice.setGain(e.voice.gain * 4); e.ducked = false; } }
  private loadingLines = new Set<() => void>();
  /** Sounds a line answers ("Hear that knock?"): the clip starts with the silence they fall into (tools/audio/voices.ts BEATS). Who makes them: the nearest person of that trade. */
  private static RAPS: Record<string, { family: string; at: number[]; by: RegExp }> = { 'dlg.m07_yes/l1b': { family: 'knuckle.wood', at: [0.12, 0.4], by: /bartender/ } };
  /** Where the nearest person of a trade stands in this room (AudioSystem binds it to sim's occupants). */
  worker: (role: RegExp) => Vec3 | null = () => null;
  private async playLine(scriptId: string, lineId: string, at: Vec3 | undefined, opts: { filter?: 'phone' | 'radio'; channel?: Channel }, cancelled: () => boolean, cut: Promise<null> = new Promise(() => {})): Promise<void> {
    const s = await Promise.race([this.script(scriptId), cut]); if (cancelled()) { this.stats.settledBy.cut = (this.stats.settledBy.cut ?? 0) + 1; return; }
    const line = s?.lines.find((l) => l.id === lineId) ?? { id: lineId, speaker: 'unknown', text: `[missing line ${scriptId}/${lineId}]` };
    if (!line.text) return;
    this.stats.lines++;
    const id = `${scriptId}/${lineId}#${++lineSerial}`;
    if (s?.voiced === false || line.voiced === false) {
      // Subtitle only: held for its reading time on the wall clock; cut() ends it like any other line.
      this.stats.subtitleOnly++;
      return this.subtitleOnly(line, id, 0, at, opts);
    }
    const buf = this.lib ? await Promise.race([this.lib.get(line.speaker ?? '', line.emotion, line.text, 2, 1), cut]) : null; // tier 1: a scene's bank outranks barks
    if (cancelled()) { this.stats.settledBy.cut = (this.stats.settledBy.cut ?? 0) + 1; return; }
    if (s && this.lib) { const i = s.lines.indexOf(line as Line); if (i >= 0) this.lib.prefetch(s.lines.slice(i + 1, i + 4)); }
    if (!buf) return this.subtitleOnly(line, id, this.speak(line, { at, unkeyed: false, onDone: () => {} }).duration, at, opts);
    // Every line settles, whatever happens to the audio: the voice ending (plus reading time), a wall-clock watchdog
    // (a suspended or interrupted context or a stopped frame loop freezes the audio clock the voice end and sleepAudio
    // run on), or cut() (skip, preempt, dispose). A missing or late clip never gets here: it is a subtitle alone (above).
    return new Promise((resolve) => {
      const t0 = this.env.ctx.currentTime; let settled = false; let voice: Voice | null = null;
      const finish = (cut: boolean, why: string) => { if (settled) return; settled = true; clearTimeout(wd); this.pending.delete(finish); this.sceneMaybeEnded(); if (why !== 'ended') this.stats.settledBy[why] = (this.stats.settledBy[why] ?? 0) + 1; if (cut) voice?.stop(0.08); this.fire('subtitleEnd', { id, cut }); resolve(); };
      const spoken = this.speak(line, { at, unkeyed: false, filter: opts.filter, onDone: () => {
        const remain = readingTime(line.text!) - (this.env.ctx.currentTime - t0);
        if (remain <= 0) return finish(false, 'ended');
        void Promise.race([sleepAudio(this.env, remain), new Promise((res) => setTimeout(res, (remain + 0.5) * 1000))]).then(() => finish(false, 'ended'));
      } }, buf);
      const raps = DialogueSystem.RAPS[`${scriptId}/${lineId}`]; if (raps) { const l = this.env.vm.listener, w = this.worker(raps.by), p: Vec3 = w ? [w[0], w[1] + 1.1, w[2]] : at ? [at[0] + 1.2, at[1] - 0.4, at[2] + 0.6] : [l.position[0] + l.forward[0] * 2.5 - l.forward[2], l.position[1] - 0.5, l.position[2] + l.forward[2] * 2.5 + l.forward[0]]; for (const d of raps.at) this.env.oneShot(raps.family, { category: 'emitter', at: p, gain: 0.8, room: true, priority: 8, delay: d }); }
      voice = spoken.voice; const hold = Math.max(spoken.duration, readingTime(line.text!));
      const wd = setTimeout(() => finish(false, 'watchdog'), (hold + LINE_GRACE_S) * 1000);
      this.pending.add(finish);
      this.fire('subtitle', { id, speaker: line.speaker ?? '', text: line.text!, duration: hold, channel: opts.channel ?? (opts.filter === 'phone' ? 'phone' : 'scene'), at });
    });
  }

  /** A line with nothing to hear: on screen for `dur` or its reading time, whichever is longer, on the wall clock; cut() ends it like any other. */
  private subtitleOnly(line: Line, id: string, dur: number, at: Vec3 | undefined, opts: { filter?: 'phone' | 'radio'; channel?: Channel }): Promise<void> {
    return new Promise((resolve) => {
      let settled = false; const hold = Math.max(dur, readingTime(line.text!));
      const finish = (cut: boolean, why: string) => { if (settled) return; settled = true; clearTimeout(t); this.pending.delete(finish); this.sceneMaybeEnded(); if (why !== 'ended') this.stats.settledBy[why] = (this.stats.settledBy[why] ?? 0) + 1; this.fire('subtitleEnd', { id, cut }); resolve(); };
      const t = setTimeout(() => finish(false, 'ended'), hold * 1000); this.pending.add(finish);
      this.fire('subtitle', { id, speaker: line.speaker ?? '', text: line.text!, duration: hold, channel: opts.channel ?? (opts.filter === 'phone' ? 'phone' : 'scene'), at });
    });
  }

  /** N3: overheard conversation. Returns a handle; lines play in order while the listener is in range. */
  overhear(o: { script: string; at: Vec3; radius: number; loop?: boolean; falloff?: 'soft' | 'hard' }) {
    const env = this.env; let cancelled = false; let current: Voice | null = null; let currentId = '';
    const entry = { at: o.at, radius: o.radius, cancel: () => { cancelled = true; }, voice: null as Voice | null, /** a line is on screen */ showing: false, cutReq: false, ducked: false };
    this.overheard.push(entry);
    const run = async () => {
      const s = await this.script(o.script); if (!s) return;
      this.lib?.prefetch(s.lines, 0); // overheard: street chatter, tier 0
      do {
        for (const line of s.lines) {
          if (cancelled) return; if (!line.text) continue;
          // Wait until the listener is in range before starting the next line.
          // ...and (priority tier, narrative 649c5a2c) never start over mission dialogue: wait while a scene or phone line
          // is playing or loading.
          while (!cancelled && (this.dist(o.at) > o.radius || this.sceneBusy() || (/^(dlg\.)?amb_/.test(o.script) && this.hush.quiet(o.at[0], o.at[2])))) { if (this.sceneBusy()) this.stats.overheardHeld++; await sleepAudio(env, 0.25); }
          if (cancelled) return;
          const id = `${o.script}/${line.id}#${++lineSerial}`; currentId = id;
          const buf = this.lib ? await this.lib.get(line.speaker ?? '', line.emotion, line.text, 1.5) : null;
          while (!cancelled && this.sceneBusy()) await sleepAudio(env, 0.25); // a scene may have started while the line loaded
          if (cancelled) return;
          entry.cutReq = false; entry.ducked = false;
          let over = false, settleNow = () => {};
          const done = new Promise<void>((res) => {
            const settle = () => { if (!over) { over = true; res(); } }; settleNow = settle;
            const { voice, duration } = this.speak(line, { at: o.at, unkeyed: true, gain: o.falloff === 'hard' ? 1.2 : 1, onDone: settle }, buf);
            setTimeout(settle, (Math.max(duration, readingTime(line.text!)) + (voice ? LINE_GRACE_S : 0)) * 1000); // a frozen audio clock can't stall the conversation
            current = voice; entry.voice = voice; entry.showing = true;
            this.fire('subtitle', { id, speaker: line.speaker ?? '', text: line.text!, duration: Math.max(duration, readingTime(line.text!)), channel: 'ambient', overheard: true, at: o.at });
          });
          // Watch for the listener leaving: cut cleanly with a trailing ellipsis.
          let cut = false;
          const watch = (async () => { while (!cancelled && (current ? !current.stopped && env.vm.voices.includes(current) : !over)) { if (entry.cutReq || this.dist(o.at) > o.radius * 1.12) { cut = true; if (current) current.stop(0.25); else settleNow(); this.stats.cut++; break; } await sleepAudio(env, 0.1); } })();
          await done; await watch;
          this.fire('subtitleEnd', { id, cut, text: cut ? `${line.text!.slice(0, Math.max(8, Math.round(line.text!.length * 0.6)))}…` : undefined });
          current = null; entry.voice = null; entry.showing = false;
          if (!cut) await sleepAudio(env, 0.35);
        }
      } while (o.loop && !cancelled);
    };
    void run();
    return { stop: () => { cancelled = true; current?.stop(0.25); if (currentId) this.fire('subtitleEnd', { id: currentId, cut: true }); this.overheard = this.overheard.filter((e) => e !== entry); } };
  }

  /** Bark pools from content/barks/<pool>.json ({ id, lines: [{ context, emotion, text }] }). */
  private bags = new ShuffleBags();
  private pools = new Map<string, Promise<{ lines: { context?: string; emotion?: string; text: string; who?: string; /** door_calls: the kind of house he stands at */ house?: string; /** lead_traffic: teddy | delphine | nick */ lead?: string; hours?: [string, string] }[] } | null>>();
  private poolFetch(pool: string) {
    const name = pool.replace(/^barks\./, '');
    let p = this.pools.get(name);
    if (!p && !this.contentEnabled) p = Promise.resolve(null);
    if (!p) { p = fetch(`${this.baseUrl}content/barks/${name}.json`).then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() : null)).catch(() => null); this.pools.set(name, p); }
    return p;
  }
  /** A random line of `context` from a bark pool, spoken at `at` (no-op if the pool or context is missing). */
  /** Tests: false silences ambient barks (vendors, crowd, horns' opinions...) so a measurement has a clean baseline. */
  ambientBarks = true;
  /** How long the bark begun last takes. */ lastBarkS = 0;
  hush = new Hush(() => this.env.ctx.currentTime);
  async barkFrom(pool: string, context: string, at: Vec3 | (() => Vec3), speaker = `npc.${pool.replace(/^barks\./, '')}`, subtitle = true, emotions?: readonly string[], filter?: 'pa' | 'pa_far', who?: string): Promise<boolean> {
    if (!this.ambientBarks) return false;
    if (smallTalk(pool, context)) { const q = typeof at === 'function' ? at() : at; if (this.hush.quiet(q[0], q[2])) { this.hush.held++; return false; } }
    const p = await this.poolFetch(pool); const lines = p?.lines.filter((l) => l.context === context && (!emotions || emotions.includes(l.emotion ?? "")) && (!who || l.who === who || l.house === who || l.lead === who)) ?? [];
    // A shop role with nothing for the moment: staff fall back to the service pool, customers to the passers-by.
    if (!lines.length && /^(barks\.)?shops$/.test(pool) && context.includes('.')) { const [role, ev] = context.split('.'); return this.barkFrom(/^customer|^(parishioner|moviegoer|pool_player|member|guest_lounge|boxer|lobby_wait)$/.test(role) ? 'passerby' : 'service', ev, at, undefined, subtitle, emotions, filter); }
    if (!lines.length) return false;
    // No-repeat shuffle bag per (pool, context, emotion filter): every line once before any repeats (narrative's BARK_PASS).
    const bagKey = (c: string) => `${pool}|${c}|${emotions?.join(',') ?? ''}${who ? `|${who}` : ''}`, sigOf = (ls: typeof lines) => ls.map((x) => x.text).join('\u0001');
    // "Afternoon." is not said at half past one at night. Drawn from the whole bag and drawn again, so the bag doesn't start afresh with the hour.
    const now = this.env.clock.minutes; let l = lines[this.bags.draw(bagKey(context), lines.length, sigOf(lines), this.env.rng)];
    for (let k = 0; k < lines.length * 2 && !inHours(l.hours, now); k++) l = lines[this.bags.draw(bagKey(context), lines.length, sigOf(lines), this.env.rng)];
    if (!inHours(l.hours, now)) return false;
    // Who says it: a lead's line in a shared pool is marked "(Teddy)"; a shop's belongs to the role in its context.
    const mark = LEAD_MARK[/^\((\w+)\)/.exec(l.text)?.[1] ?? ''] ?? leadSpeaker(l.lead); if (mark) speaker = mark; else if (/^(barks\.)?(shops|daily_change)$/.test(pool) && !speaker.startsWith('npc.occupant.')) speaker = roleSpeaker(context); else if (/^(barks\.)?indoor_fear$/.test(pool)) speaker = fearSpeaker(context, l.who); else if (/^(barks\.)?door_calls$/.test(pool)) { const q = typeof at === 'function' ? at() : at; speaker = doorSpeaker(q[0], q[2]); }
    // While this bark's bank is loaded: the next picks this pool will make (this context's next 3; the next of its other
    // common contexts), both voices of the archetype, go into the line cache, so they don't load the bank again.
    const also: { speaker: string; emotion?: string; text?: string }[] = []; const base = speaker.replace(/\.b$/, '');
    const take = (c: string, k: number) => { const ls = p!.lines.filter((x) => x.context === c && (!emotions || emotions.includes(x.emotion ?? ''))); if (!ls.length) return; for (const i of this.bags.peek(bagKey(c), ls.length, sigOf(ls), this.env.rng, k)) if (inHours(ls[i].hours, now)) for (const sp of [base, `${base}.b`]) also.push({ speaker: sp, emotion: ls[i].emotion, text: ls[i].text }); };
    if (this.lib) { take(context, 3); for (const c of HARVEST_CONTEXTS) if (c !== context) take(c, 1); }
    const buf = this.lib ? await this.lib.get(speaker, l.emotion, l.text, 0.8, 0, also) : null; // a bark that comes late is worse than a placeholder
    this.bark(l.text, at, speaker, subtitle, l.emotion, buf, filter); this.stats.barks++;
    return true;
  }

  /** NPC bark: short positional line (archetype barks come from the narrative's barks files). */
  bark(text: string, at: Vec3 | (() => Vec3), speaker = 'npc', subtitle = false, emotion = 'neutral', buf: AudioBuffer | null = null, filter?: 'pa' | 'pa_far') {
    const line: Line = { id: `bark${++lineSerial}`, speaker, text, emotion };
    const { duration } = this.speak(line, { at, unkeyed: true, gain: 0.9, filter, onDone: () => {} }, buf); this.lastBarkS = duration;
    if (subtitle) this.fire('subtitle', { id: line.id, speaker, text, duration: Math.max(duration, readingTime(text)), channel: 'ambient', overheard: true, at: typeof at === 'function' ? at() : at });
  }

  private dist(p: Vec3) { const l = this.env.vm.listener.position; return hyp(p[0] - l[0], p[2] - l[2]); }
  /** Stop every scene line now (skip, preempt, a cutscene ending): each pending play() resolves, subtitles end as cut. */
  cut() { for (const c of [...this.loadingLines]) c(); for (const f of [...this.pending]) f(true, 'cut'); }
  private pending = new Set<(cut: boolean, why: string) => void>();
  dispose() { this.cut(); for (const o of this.overheard) o.cancel(); this.overheard = []; }
}

/** Sleep in audio time (pauses with the context; works offline). */
/** Seconds past a line's own length (or reading time) before the wall-clock watchdog settles it. */
export const LINE_GRACE_S = 1.5;
/** fetch with a wall-clock timeout (a stalled request must not hold a line or a mission start). */
export async function fetchWithTimeout(url: string, seconds: number): Promise<Response> {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null; const t = setTimeout(() => ac?.abort(), seconds * 1000);
  try { return await fetch(url, ac ? { signal: ac.signal } : undefined); } finally { clearTimeout(t); }
}
export function sleepAudio(env: Env, s: number): Promise<void> {
  return new Promise((res) => { const until = env.ctx.currentTime + s; const tick = () => { if (env.ctx.currentTime >= until || !env.live && env.ctx.currentTime >= until) res(); else waiters.push({ until, res, ctx: env.ctx }); }; tick(); });
}
const waiters: { until: number; res: () => void; ctx: BaseAudioContext }[] = [];
export function runAudioSleepers(ctx: BaseAudioContext) { for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].ctx === ctx && ctx.currentTime >= waiters[i].until) { const w = waiters[i]; waiters.splice(i, 1); w.res(); } }

/** Speaker treatment: none, a 1974 telephone (carbon mic, 300-3400 Hz, grit) or a radio speaker. */
const LEAD_MARK: Record<string, string> = { Teddy: 'char.teddy_arce', Delphine: 'char.delphine_moore', Nick: 'char.nick_varelas' };
/** Beyond this (m) a line under the whispering arches came across the vault, not from beside you. */
const ARCH_NEAR = 4;
function speakerChain(ctx: BaseAudioContext, filter: 'phone' | 'radio' | 'pa' | 'pa_far' | 'arch' | undefined, nodes: AudioNode[]): AudioNode[] {
  if (!filter) return [];
  if (filter === 'arch') {
    // Sound hugging a tiled vault: the low end radiates away, the presence band carries; three grazing paths 3-8 ms late.
    const g = (v: number) => { const x = ctx.createGain(); x.gain.value = v; nodes.push(x); return x; }; const b = (type: BiquadFilterType, hz: number, q = 0.7, gain = 0) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = hz; x.Q.value = q; x.gain.value = gain; nodes.push(x); return x; };
    const hp = b('highpass', 260, 0.7), pk = b('peaking', 2800, 0.8, 5), out = g(1), into = g(1); into.connect(out); for (const [d, v] of [[0.0031, 0.45], [0.0053, 0.35], [0.0082, 0.28]]) { const dl = ctx.createDelay(0.02); dl.delayTime.value = d; nodes.push(dl); const k = g(v); into.connect(dl).connect(k).connect(out); }
    return [hp, pk, into, out];
  }
  const f = (type: BiquadFilterType, hz: number, q = 0.7, g = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.Q.value = q; b.gain.value = g; nodes.push(b); return b; };
  const sh = ctx.createWaveShaper(); const c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 3) / Math.tanh(3); } sh.curve = c; nodes.push(sh);
  // 'pa': a 1970s re-entrant horn loudspeaker high in a hall (narrow band, a 2 kHz horn peak, driven a little hard);
  // 'pa_far': the same heard through a passage from the next room.
  if (filter === 'pa' || filter === 'pa_far') return [f('highpass', 380, 0.9), f('lowpass', filter === 'pa' ? 4200 : 1600, 0.9), f('peaking', 2100, 1.6, 6), sh];
  return filter === 'phone' ? [f('highpass', 320, 0.9), f('lowpass', 3300, 1.1), f('peaking', 1800, 1.4, 7), sh] : [f('highpass', 180), f('lowpass', 4500), f('peaking', 1200, 1, 4), sh];
}
