/**
 * Rendered speech (eSpeak NG, offline: tools/audio/voices.ts). Lines are looked up by
 * voiceKey(speaker, emotion, text). They ship packed in banks (one Opus/WebM or AAC file per bank, Opus where the
 * browser says "probably"): a bank is fetched and decoded on demand (mission or scene start through prefetch, the first
 * bark of a pool, the first dispatch call), kept in an LRU, and lines are sliced out of it. A line with no rendering,
 * or whose bank is still loading when it's needed, falls back to the placeholder formant voice, so content can change
 * ahead of a re-render without breaking.
 *
 * Alignment: decoders add different lead-ins (AAC priming, Opus pre-skip handling varies by browser), so each bank
 * starts with a sync marker (bankMarker.ts); after decoding, where it's found gives the shift applied to every offset.
 */
import { voiceKey } from './voiceKey';
import { findMarker } from './bankMarker';
import { fetchWithTimeout } from './dialogue';
import BankWorker from './bankWorker.ts?worker';

/** Wall-clock limits: a stalled download or decode must never hold a line, a mission start or a loading screen. */
const FETCH_S = 20, DECODE_S = 15, PRELOAD_S = 10;
/** Main-thread work per slice while streaming a decoded bank to the worker (ms), then yield a frame. */
const SLICE_MS = 0.5, CHUNK = 65536;
const yieldFrame = () => new Promise<void>((res) => setTimeout(res, 0));
const within = <T,>(p: Promise<T>, s: number, v: T): Promise<T> => Promise.race([p, new Promise<T>((res) => setTimeout(() => res(v), s * 1000))]);

interface Entry { dur: number; bank?: string; off?: number; speaker?: string }
interface Bank { opus: string; aac: string; dur: number; onset: number }
/** A decoded bank, kept as 16-bit samples (half the memory of float; lines are converted when sliced). */
/** `tier` 1: a scene/mission bank (preload, a scene line, its look-ahead); 0: barks, dispatch, overheard, loading-screen pools. */
interface Loaded { pcm: Int16Array; sr: number; shift: number; bytes: number; tier: 0 | 1 }

/** Banks are kept at this rate after decoding (the voices are rendered at 16 kHz: no loss, a third of 48 kHz memory). */
const BANK_SR = 16000;

export class VoiceLibrary {
  private files: Record<string, Entry> = {};
  private banks: Record<string, Bank> = {};
  private cache = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private bankCache = new Map<string, Loaded>();
  private bankLoading = new Map<string, Promise<Loaded | null>>();
  private bytes = 0; private bankBytes = 0;
  /** Banks a slice is reading right now: never evicted, even past the budget (released as soon as the slice is copied). */
  private inUse = new Map<string, number>(); private wantTier = new Set<string>();
  /** Decodes run in a 16 kHz context: a 360 s bank decodes to 23 MB of float instead of 69 MB at 48 kHz, with no resample pass. */
  private decodeCtx: BaseAudioContext | null = null;
  private worker: Worker | null | undefined; private jobId = 0; private pool: Float32Array<ArrayBuffer>[] = []; private jobs = new Map<number, (r: { pcm: Int16Array; mk: number | null }) => void>();
  private codec: 'opus' | 'aac' = 'aac';
  stats = { lines: 0, banks: 0, hits: 0, misses: 0, fetched: 0, banksLoaded: 0, banksEvicted: 0, sceneBanksEvicted: 0, downloadedBytes: 0, cachedBytes: 0, bankBytes: 0, peakBankBytes: 0, failures: 0, lastError: '', maxShiftMs: 0, maxMainMs: 0, mainSlices: 0, mainSlicesOver1ms: 0 };

  /** `budget`: decoded lines (float AudioBuffers, bytes); `bankBudget`: resident banks, by bytes (16-bit at 16 kHz: 16 MB is
   *  ~8.7 minutes of speech, one 360 s bank plus change). The newest bank and any bank a slice is reading are never evicted. */
  constructor(private ctx: BaseAudioContext, private baseUrl: string, private budget = 6 * 1024 * 1024, private bankBudget = 16 * 1024 * 1024, private dir = 'audio/voice/') {}
  /** Level trim so every voice set sits where the mix was tuned (-20 LUFS lines): Kokoro lines are rendered at -18. */
  private trim = 1;

  async init(enabled = true) {
    if (!enabled) return;
    try { const a = document.createElement('audio'); this.codec = a.canPlayType('audio/webm; codecs="opus"') === 'probably' ? 'opus' : 'aac'; } catch { /* aac */ }
    try {
      const r = await fetch(this.baseUrl + this.dir + 'manifest.json');
      if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) { const m = await r.json(); this.files = m.files ?? {}; this.banks = m.banks ?? {}; if (typeof m.targetLufs === 'number') this.trim = 10 ** ((-20 - m.targetLufs) / 20); this.stats.lines = Object.keys(this.files).length; this.stats.banks = Object.keys(this.banks).length; }
    } catch { /* no rendered voices */ }
  }

  key(speaker: string, emotion: string | undefined, text: string) { return voiceKey(speaker, emotion ?? 'neutral', text); }
  /** Duration in seconds if this exact line is rendered. */
  duration(speaker: string, emotion: string | undefined, text: string): number | undefined { return this.files[this.key(speaker, emotion, text)]?.dur; }
  /** The bank a line is in (tests, preloading). */
  bankOf(speaker: string, emotion: string | undefined, text: string): string | undefined { return this.files[this.key(speaker, emotion, text)]?.bank; }

  /** Decoded buffer, or null (not rendered, failed, or slower than `timeoutS`). */
  async get(speaker: string, emotion: string | undefined, text: string, timeoutS = 2, tier: 0 | 1 = 0): Promise<AudioBuffer | null> {
    const k = this.key(speaker, emotion, text), e = this.files[k];
    if (!e) { this.stats.misses++; return null; }
    const c = this.cache.get(k); if (c) { this.cache.delete(k); this.cache.set(k, c); this.stats.hits++; return c; }
    let p = this.loading.get(k);
    if (!p) {
      p = (async () => {
        try {
          const buf = e.bank ? await this.slice(e, tier) : await this.fetchLine(k);
          if (!buf) return null;
          this.cache.set(k, buf); this.bytes += buf.length * 4;
          for (const [kk, b] of this.cache) { if (this.bytes <= this.budget) break; if (kk === k) continue; this.cache.delete(kk); this.bytes -= b.length * 4; }
          this.stats.cachedBytes = this.bytes;
          return buf;
        } catch { this.stats.failures++; return null; } finally { this.loading.delete(k); }
      })();
      this.loading.set(k, p);
    }
    return Promise.race([p, new Promise<null>((res) => setTimeout(() => res(null), timeoutS * 1000))]);
  }

  /** Warm the next lines of a scene (their banks load if they aren't resident). */
  prefetch(lines: { speaker?: string; emotion?: string; text?: string }[], tier: 0 | 1 = 1) { for (const l of lines) if (l.text && l.speaker) void this.get(l.speaker, l.emotion, l.text, 30, tier); }
  /** Load the banks these lines are in (a mission or scene starting), without slicing anything yet. */
  preload(lines: { speaker?: string; emotion?: string; text?: string }[]): Promise<unknown> {
    const names = new Set<string>(); for (const l of lines) if (l.text && l.speaker) { const b = this.bankOf(l.speaker, l.emotion, l.text); if (b) names.add(b); }
    return within(Promise.all([...names].map((n) => this.loadBank(n, 1))), PRELOAD_S, []);
  }

  /** Load every bank holding lines by these speakers (a loading screen: the bark pools the player will hear first). */
  preloadSpeakers(speakers: string[]): Promise<unknown> {
    const want = new Set(speakers), names = new Set<string>(); for (const e of Object.values(this.files)) if (e.bank && e.speaker && want.has(e.speaker)) names.add(e.bank);
    return within(Promise.all([...names].map((n) => this.loadBank(n))), PRELOAD_S, []);
  }

  private async slice(e: Entry, tier: 0 | 1 = 0): Promise<AudioBuffer | null> {
    const name = e.bank!; this.inUse.set(name, (this.inUse.get(name) ?? 0) + 1);
    try {
      const b = await this.loadBank(name, tier); if (!b) return null;
      const sr = b.sr, a = Math.max(0, Math.round((e.off! + b.shift) * sr)), n = Math.min(b.pcm.length - a, Math.round(e.dur * sr)); if (n <= 0) return null;
      const out = this.ctx.createBuffer(1, n, sr), x = out.getChannelData(0), g = this.trim / 32767; for (let i = 0; i < n; i++) x[i] = b.pcm[a + i] * g; return out;
    } finally { const c = (this.inUse.get(name) ?? 1) - 1; if (c > 0) this.inUse.set(name, c); else this.inUse.delete(name); this.evict(); }
  }

  /** Drop least-recently-used banks until resident PCM fits the budget; the most recent bank and banks in use stay. The
   *  evicted Int16Array has no other reference (slices are copies), so it is released to the GC here. */
  private evict() {
    // Tier 0 first, oldest first (the newest too: a bark's bank is sliced under an in-use pin, then may go); then tier 1,
    // oldest first, never the most recent scene bank. With 11 MB banks and a 16 MB budget that's one scene bank resident.
    const keys = [...this.bankCache.keys()], newest1 = keys.filter((k) => this.bankCache.get(k)!.tier === 1).pop() ?? keys[keys.length - 1];
    for (const tier of [0, 1] as const) for (const n of keys) {
      if (this.bankBytes <= this.bankBudget) break; const b = this.bankCache.get(n); if (!b /* evicted in the tier-0 pass */ || b.tier !== tier || n === newest1 || this.inUse.has(n)) continue;
      this.bankCache.delete(n); this.bankBytes -= b.bytes; this.stats.banksEvicted++; if (tier === 1) this.stats.sceneBanksEvicted++;
    }
    this.stats.bankBytes = this.bankBytes;
  }
  /** Resident banks (tests, debug overlay). */
  residentBanks(): { name: string; bytes: number; tier: 0 | 1 }[] { return [...this.bankCache].map(([name, b]) => ({ name, bytes: b.bytes, tier: b.tier })); }

  /** Fetch, decode, resample to 16 kHz and align one bank; LRU-evicts others past the bank budget. */
  loadBank(name: string, tier: 0 | 1 = 0): Promise<Loaded | null> {
    const hit = this.bankCache.get(name); if (hit) { if (tier > hit.tier) hit.tier = tier; this.bankCache.delete(name); this.bankCache.set(name, hit); return Promise.resolve(hit); }
    if (tier) this.wantTier.add(name);
    let p = this.bankLoading.get(name); if (p) return p;
    const meta = this.banks[name]; if (!meta) return Promise.resolve(null);
    p = (async () => {
      try {
        const r = await fetchWithTimeout(this.baseUrl + (this.codec === 'opus' ? meta.opus : meta.aac), FETCH_S); if (!r.ok) throw new Error(String(r.status));
        const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength; this.stats.fetched++;
        if (!this.decodeCtx) { try { this.decodeCtx = new OfflineAudioContext(1, 1, BANK_SR); } catch { this.decodeCtx = this.ctx; } }
        // decodeAudioData detaches its input: keep a copy (one compressed bank, ~1 MB) for the main-context retry.
        const dc = this.decodeCtx, spare = dc === this.ctx ? null : ab.slice(0);
        const dec = await within(dc.decodeAudioData(ab).catch(() => (spare ? this.ctx.decodeAudioData(spare).catch(() => null) : null)), DECODE_S, null); if (!dec) throw new Error('decode failed or timed out');
        let buf = dec;
        if (buf.sampleRate > BANK_SR && typeof OfflineAudioContext !== 'undefined') {
          const oc = new OfflineAudioContext(1, Math.max(1, Math.floor(buf.length * BANK_SR / buf.sampleRate)), BANK_SR), s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start(); buf = await oc.startRendering(); s.disconnect();
        }
        // Measured lead-in: where the first line actually starts in this decode vs where the index says it does.
        const { pcm, mk } = await this.pack(buf);
        const shift = mk !== null ? mk - meta.onset : 0; this.stats.maxShiftMs = Math.max(this.stats.maxShiftMs, Math.abs(shift) * 1000);
        const L: Loaded = { pcm, sr: buf.sampleRate, shift, bytes: pcm.byteLength, tier: this.wantTier.delete(name) ? 1 : 0 };
        this.bankCache.set(name, L); this.bankBytes += L.bytes; this.stats.banksLoaded++;
        this.evict(); this.stats.peakBankBytes = Math.max(this.stats.peakBankBytes, this.bankBytes);
        return L;
      } catch (err) {
        this.stats.lastError = `${name}: ${err instanceof Error ? err.message : String(err)}`;
        if (this.codec === 'opus') { this.codec = 'aac'; this.bankLoading.delete(name); return this.loadBank(name, this.wantTier.has(name) ? 1 : 0); }
        this.stats.failures++; return null;
      } finally { this.bankLoading.delete(name); }
    })();
    this.bankLoading.set(name, p);
    return p;
  }

  /** Marker search + 16-bit packing. In the worker, fed in chunks with the main thread yielding every SLICE_MS; without
   *  workers, the same work inline, time-sliced the same way. `maxMainMs`: the longest main-thread stretch, measured. */
  private async pack(buf: AudioBuffer): Promise<{ pcm: Int16Array; mk: number | null }> {
    const n = buf.length, sr = buf.sampleRate;
    if (this.worker === undefined) { try { this.worker = new BankWorker(); this.worker.onmessage = (e) => { if (e.data.free) { if (this.pool.length < 16) this.pool.push(e.data.free); return; } const f = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); f?.(e.data); }; } catch { this.worker = null; } }
    const w = this.worker, id = ++this.jobId; let t = performance.now();
    const lap = async () => { const d = performance.now() - t; this.stats.maxMainMs = Math.max(this.stats.maxMainMs, d); if (d >= SLICE_MS) { this.stats.mainSlices++; if (d > 1) this.stats.mainSlicesOver1ms++; await yieldFrame(); t = performance.now(); } };
    if (w) {
      const done = new Promise<{ pcm: Int16Array; mk: number | null }>((res) => this.jobs.set(id, res));
      w.postMessage({ id, op: 'begin', n, sr });
      for (let o = 0; o < n; o += CHUNK) { const k = Math.min(CHUNK, n - o), c = this.pool.pop() ?? new Float32Array(CHUNK); buf.copyFromChannel(c, 0, o); w.postMessage({ id, op: 'chunk', off: o, n: k, data: c }, [c.buffer]); await lap(); }
      w.postMessage({ id, op: 'end' }); this.stats.maxMainMs = Math.max(this.stats.maxMainMs, performance.now() - t);
      return done;
    }
    const pcm = new Int16Array(n), c = new Float32Array(CHUNK);
    for (let o = 0; o < n; o += CHUNK) { const k = Math.min(CHUNK, n - o); buf.copyFromChannel(c, 0, o); for (let i = 0; i < k; i++) { const v = Math.round(c[i] * 32767); pcm[o + i] = v > 32767 ? 32767 : v < -32767 ? -32767 : v; } await lap(); }
    const head = new Float32Array(Math.min(n, Math.round(0.65 * sr))); buf.copyFromChannel(head, 0, 0); await lap(); const mk = findMarker(head, sr); await lap();
    return { pcm, mk };
  }

  /** Older manifests: one file per line. */
  private async fetchLine(k: string): Promise<AudioBuffer | null> {
    const r = await fetchWithTimeout(`${this.baseUrl}${this.dir}${k}.${this.codec === 'opus' ? 'webm' : 'm4a'}`, FETCH_S); if (!r.ok) throw new Error(String(r.status));
    const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength; this.stats.fetched++;
    return this.ctx.decodeAudioData(ab);
  }
}
