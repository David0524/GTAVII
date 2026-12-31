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
import { voiceIndex } from './voiceIndex';
import BankWorker from './bankWorker.ts?worker';

/** Wall-clock limits: a stalled download or decode must never hold a line, a mission start or a loading screen. */
const FETCH_S = 20, DECODE_S = 15, PRELOAD_S = 10, LATE_S = 0.1, RETRY_S = 15;
/** Main-thread work per slice while streaming a decoded bank to the worker (ms), then yield a frame. */
const SLICE_MS = 0.5, CHUNK = 65536;
const yieldFrame = () => new Promise<void>((res) => setTimeout(res, 0));
const within = <T,>(p: Promise<T>, s: number, v: T): Promise<T> => Promise.race([p, new Promise<T>((res) => setTimeout(() => res(v), s * 1000))]);

interface Entry { dur: number; bank?: string; off?: number; speaker?: string }
interface Bank { opus: string; /** Only the old 16 kHz banks have one. */ aac?: string; dur: number; onset: number; /** The rate it was recorded at (no entry: 16 kHz). */ sr?: number }
/** A decoded bank, kept as 16-bit samples (half the memory of float; lines are converted when sliced). */
/** `tier` 1: a scene/mission bank (preload, a scene line, its look-ahead); 0: barks, dispatch, overheard, loading-screen pools. */
interface Loaded { pcm: Int16Array; sr: number; shift: number; bytes: number; tier: 0 | 1 }

/** A cached line: 16-bit samples and the scale back to float (the voice set's level trim folded in). */
interface Cached { pcm: Int16Array; sr: number; scale: number }

/** Banks are kept at the rate they were recorded at (their `sr`; the older ones say nothing and are 16 kHz): no loss, and half or a third of 48 kHz memory. */
const BANK_SR = 16000;

export class VoiceLibrary {
  private files: Record<string, Entry> = {};
  private banks: Record<string, Bank> = {};
/* (lines cached as 16-bit: half the memory of float AudioBuffers; voice-reload-check found the line cache the limit) */
  private cache = new Map<string, Cached>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private bankCache = new Map<string, Loaded>();
  private bankLoading = new Map<string, Promise<Loaded | null>>();
  private bytes = 0; private bankBytes = 0;
  /** Banks a slice is reading right now: never evicted, even past the budget (released as soon as the slice is copied). */
  private inUse = new Map<string, number>(); private wantTier = new Set<string>();
  /** Requests per line (harvest: a line asked for twice is likely again: dispatch fragments, numbers, sign-offs). */
  private hot = new Map<string, number>(); private byBank = new Map<string, string[]>();
  /** Decodes run in a context of the bank's own rate: at 16 kHz a 360 s bank is 23 MB of float instead of 69 MB at 48 kHz, with no resample pass. */
  private decodeCtx = new Map<number, BaseAudioContext>();
  /** Banks that kept a line waiting past its limit and are still loading; banks that failed, and when (tried again after RETRY_S). */
  private late = new Set<string>(); private failed = new Map<string, number>();
  private worker: Worker | null | undefined; private idleT: ReturnType<typeof setTimeout> | null = null; private jobId = 0; private pool: Float32Array<ArrayBuffer>[] = []; private jobs = new Map<number, (r: { pcm: Int16Array; mk: number | null }) => void>();
  private codec: 'opus' | 'aac' = 'aac';
  stats = { lines: 0, banks: 0, hits: 0, misses: 0, fetched: 0, banksLoaded: 0, banksEvicted: 0, sceneBanksEvicted: 0, harvested: 0, downloadedBytes: 0, cachedBytes: 0, bankBytes: 0, peakBankBytes: 0, failures: 0, workerRetired: 0, lastError: '', maxShiftMs: 0, maxMainMs: 0, mainSlices: 0, mainSlicesOver1ms: 0 };

  /** `budget`: cached lines (16-bit, bytes: 6 MB is ~196 s of speech); `bankBudget`: resident banks, by bytes (16-bit: 16 MB is
   *  ~8.7 minutes of speech at 16 kHz, 5.8 at 24 kHz, where a bank is at most ~4 minutes). The newest bank and any bank a slice is reading are never evicted. */
  constructor(private ctx: BaseAudioContext, private baseUrl: string, private budget = 6 * 1024 * 1024, private bankBudget = 16 * 1024 * 1024, private dir = 'audio/voice/') {}
  /** Level trim so every voice set sits where the mix was tuned (-20 LUFS lines): Kokoro lines are rendered at -18. */
  private trim = 1;

  async init(enabled = true) {
    if (!enabled) return;
    try { const a = document.createElement('audio'); this.codec = a.canPlayType('audio/webm; codecs="opus"') === 'probably' ? 'opus' : 'aac'; } catch { /* aac */ }
    // A build carries one set (tools/audio/ship-voices.ts): where the wanted one isn't there, the other speaks.
    const got = await voiceIndex(this.baseUrl, [this.dir, ...this.others]); if (!got) return; const m = got.index; this.dir = got.dir;
    this.files = m.files ?? {}; this.banks = m.banks ?? {}; if (typeof m.targetLufs === 'number') this.trim = 10 ** ((-20 - m.targetLufs) / 20); this.stats.lines = Object.keys(this.files).length; this.stats.banks = Object.keys(this.banks).length; for (const [k, e] of Object.entries(this.files)) if (e.bank) { const a = this.byBank.get(e.bank) ?? []; a.push(k); this.byBank.set(e.bank, a); }
  }

  /** Which folder the voices came from. */ get from() { return this.dir; }
  /** Folders to look in when the wanted set isn't in this build. */ others: string[] = [];
  key(speaker: string, emotion: string | undefined, text: string) { return voiceKey(speaker, emotion ?? 'neutral', text); }
  /** Duration in seconds if this exact line is rendered. */
  duration(speaker: string, emotion: string | undefined, text: string): number | undefined { return this.files[this.key(speaker, emotion, text)]?.dur; }
  /** The bank a line is in (tests, preloading). */
  bankOf(speaker: string, emotion: string | undefined, text: string): string | undefined { return this.files[this.key(speaker, emotion, text)]?.bank; }

  /** Decoded buffer, or null (not rendered, failed, or slower than `timeoutS`). */
  /** `also`: lines likely needed next (a bark pool's next shuffle-bag picks): those in the same bank are copied into the
   *  line cache while the bank is loaded anyway, so they won't need it again. */
  async get(speaker: string, emotion: string | undefined, text: string, timeoutS = 2, tier: 0 | 1 = 0, also?: { speaker?: string; emotion?: string; text?: string }[]): Promise<AudioBuffer | null> {
    return this.getKey(this.key(speaker, emotion, text), timeoutS, tier, (also ?? []).filter((l) => l.text && l.speaker).map((l) => this.key(l.speaker!, l.emotion, l.text!)));
  }
  /** get() by voice key (tests). */
  async getKey(k: string, timeoutS = 2, tier: 0 | 1 = 0, also: string[] = []): Promise<AudioBuffer | null> {
    const e = this.files[k];
    if (!e) { this.stats.misses++; return null; }
    if (e.bank) this.hot.set(k, (this.hot.get(k) ?? 0) + 1);
    const c = this.cache.get(k); if (c) { this.cache.delete(k); this.cache.set(k, c); this.stats.hits++; return this.toBuf(c); }
    let p = this.loading.get(k);
    if (!p) {
      p = (async () => {
        try {
          const extra = also.filter((x) => x !== k && this.files[x]?.bank === e.bank && !this.cache.has(x));
          const c2 = e.bank ? await this.sliceRaw(e, tier, extra) : await this.fetchLine(k);
          if (!c2) return null;
          this.put(k, c2);
          return this.toBuf(c2);
        } catch { this.stats.failures++; return null; } finally { this.loading.delete(k); }
      })();
      this.loading.set(k, p);
    }
    // One line waits for a stalled bank; the lines after it don't each wait again (they use it as soon as it arrives).
    const wait = e.bank && this.late.has(e.bank) ? Math.min(timeoutS, LATE_S) : timeoutS;
    return Promise.race([p, new Promise<null>((res) => setTimeout(() => { if (e.bank && this.bankLoading.has(e.bank)) this.late.add(e.bank); res(null); }, wait * 1000))]);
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

  /** Into the line cache (LRU by bytes); `keep` is never the one evicted. */
  private put(k: string, c: Cached) {
    const old = this.cache.get(k); if (old) { this.cache.delete(k); this.bytes -= old.pcm.byteLength; }
    this.cache.set(k, c); this.bytes += c.pcm.byteLength;
    for (const [kk, b] of this.cache) { if (this.bytes <= this.budget) break; if (kk === k) continue; this.cache.delete(kk); this.bytes -= b.pcm.byteLength; }
    this.stats.cachedBytes = this.bytes;
  }
  /** A line's samples copied out of its bank (16-bit; the bank can go). */
  private cut(b: Loaded, e: Entry): Cached | null {
    const a = Math.max(0, Math.round((e.off! + b.shift) * b.sr)), n = Math.min(b.pcm.length - a, Math.round(e.dur * b.sr)); if (n <= 0) return null;
    return { pcm: b.pcm.slice(a, a + n), sr: b.sr, scale: this.trim / 32767 };
  }
  /** A fresh float AudioBuffer for playback (a 3 s line is 48k multiplies). */
  private toBuf(c: Cached): AudioBuffer {
    const out = this.ctx.createBuffer(1, c.pcm.length, c.sr), x = out.getChannelData(0), g = c.scale; for (let i = 0; i < c.pcm.length; i++) x[i] = c.pcm[i] * g; return out;
  }
  /** While a bank is loaded anyway: copy out the lines asked for (`keys`) and up to 40 hot ones (requested twice or more)
   *  that aren't cached, so the bank isn't needed for them again. Short lines only (<= 4 s): a harvest is cheap. */
  private harvest(name: string, b: Loaded, keys: string[]) {
    const hot = (this.byBank.get(name) ?? []).filter((k) => (this.hot.get(k) ?? 0) >= 2).sort((p, q) => this.hot.get(q)! - this.hot.get(p)!).slice(0, 40);
    for (const k of new Set([...keys, ...hot])) { const e = this.files[k]; if (!e || e.bank !== name || this.cache.has(k) || e.dur > 4) continue; const c = this.cut(b, e); if (c) { this.put(k, c); this.stats.harvested++; } }
  }

  /** A line as a float AudioBuffer, straight from its bank (tests; get() caches). */
  async slice(e: Entry, tier: 0 | 1 = 0, extra: string[] = []): Promise<AudioBuffer | null> { const c = await this.sliceRaw(e, tier, extra); return c ? this.toBuf(c) : null; }
  private async sliceRaw(e: Entry, tier: 0 | 1 = 0, extra: string[] = []): Promise<Cached | null> {
    const name = e.bank!; this.inUse.set(name, (this.inUse.get(name) ?? 0) + 1);
    try {
      const b = await this.loadBank(name, tier); if (!b) return null;
      const out = this.cut(b, e); if (extra.length) this.harvest(name, b, extra); return out;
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

  /** Fetch, decode at its own rate and align one bank; LRU-evicts others past the bank budget. */
  loadBank(name: string, tier: 0 | 1 = 0): Promise<Loaded | null> {
    const hit = this.bankCache.get(name); if (hit) { if (tier > hit.tier) hit.tier = tier; this.bankCache.delete(name); this.bankCache.set(name, hit); return Promise.resolve(hit); }
    if (tier) this.wantTier.add(name);
    let p = this.bankLoading.get(name); if (p) return p;
    const meta = this.banks[name]; if (!meta || performance.now() - (this.failed.get(name) ?? -1e9) < RETRY_S * 1000) return Promise.resolve(null);
    p = (async () => {
      try {
        const rate = meta.sr ?? BANK_SR, r = await fetchWithTimeout(this.baseUrl + (this.codec === 'opus' || !meta.aac ? meta.opus : meta.aac), FETCH_S); if (!r.ok) throw new Error(String(r.status));
        const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength; this.stats.fetched++;
        let dc = this.decodeCtx.get(rate); if (!dc) { try { dc = new OfflineAudioContext(1, 1, rate); } catch { dc = this.ctx; } this.decodeCtx.set(rate, dc); }
        // decodeAudioData detaches its input: keep a copy (one compressed bank, ~1 MB) for the main-context retry.
        const spare = dc === this.ctx ? null : ab.slice(0);
        const dec = await within(dc.decodeAudioData(ab).catch(() => (spare ? this.ctx.decodeAudioData(spare).catch(() => null) : null)), DECODE_S, null); if (!dec) throw new Error('decode failed or timed out');
        let buf = dec;
        if (buf.sampleRate > rate && typeof OfflineAudioContext !== 'undefined') {
          const oc = new OfflineAudioContext(1, Math.max(1, Math.floor(buf.length * rate / buf.sampleRate)), rate), s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start(); buf = await oc.startRendering(); s.disconnect();
        }
        // Measured lead-in: where the first line actually starts in this decode vs where the index says it does.
        const { pcm, mk } = await this.pack(buf);
        const shift = mk !== null ? mk - meta.onset : 0; this.stats.maxShiftMs = Math.max(this.stats.maxShiftMs, Math.abs(shift) * 1000);
        const L: Loaded = { pcm, sr: buf.sampleRate, shift, bytes: pcm.byteLength, tier: this.wantTier.delete(name) ? 1 : 0 };
        this.late.delete(name);
        this.bankCache.set(name, L); this.bankBytes += L.bytes; this.stats.banksLoaded++;
        this.harvest(name, L, []); // hot lines from this bank back into the line cache
        this.evict(); this.stats.peakBankBytes = Math.max(this.stats.peakBankBytes, this.bankBytes);
        return L;
      } catch (err) {
        this.stats.lastError = `${name}: ${err instanceof Error ? err.message : String(err)}`;
        if (this.codec === 'opus' && meta.aac) { this.codec = 'aac'; this.bankLoading.delete(name); return this.loadBank(name, this.wantTier.has(name) ? 1 : 0); }
        this.stats.failures++; this.failed.set(name, performance.now()); this.late.delete(name); return null;
      } finally { if (this.bankLoading.get(name) === p) this.bankLoading.delete(name); } // (not the second codec's load, started just above)
    })();
    this.bankLoading.set(name, p);
    return p;
  }

  /** Marker search + 16-bit packing. In the worker, fed in chunks with the main thread yielding every SLICE_MS; without
   *  workers, the same work inline, time-sliced the same way. `maxMainMs`: the longest main-thread stretch, measured. */
  private async pack(buf: AudioBuffer): Promise<{ pcm: Int16Array; mk: number | null }> {
    const n = buf.length, sr = buf.sampleRate;
    // The worker goes after 15 s without a bank to pack (its isolate is several MB) and comes back for the next one.
    if (this.idleT) { clearTimeout(this.idleT); this.idleT = null; }
    if (this.worker === undefined) { try { this.worker = new BankWorker(); this.worker.onmessage = (e) => { if (e.data.free) { if (this.pool.length < 16) this.pool.push(e.data.free); return; } const f = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); f?.(e.data);
      if (!this.jobs.size) { if (this.idleT) clearTimeout(this.idleT); this.idleT = setTimeout(() => { if (!this.jobs.size && this.worker) { this.worker.terminate(); this.worker = undefined; this.pool.length = 0; this.stats.workerRetired++; } }, 15000); } }; } catch { this.worker = null; } }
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
  private async fetchLine(k: string): Promise<Cached | null> {
    const r = await fetchWithTimeout(`${this.baseUrl}${this.dir}${k}.${this.codec === 'opus' ? 'webm' : 'm4a'}`, FETCH_S); if (!r.ok) throw new Error(String(r.status));
    const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength; this.stats.fetched++;
    const d = await this.ctx.decodeAudioData(ab), x = d.getChannelData(0), pcm = new Int16Array(x.length); for (let i = 0; i < x.length; i++) pcm[i] = Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767)));
    return { pcm, sr: d.sampleRate, scale: 1 / 32767 };
  }
}
