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

/** Wall-clock limits: a stalled download or decode must never hold a line, a mission start or a loading screen. */
const FETCH_S = 20, DECODE_S = 15, PRELOAD_S = 10;
const within = <T,>(p: Promise<T>, s: number, v: T): Promise<T> => Promise.race([p, new Promise<T>((res) => setTimeout(() => res(v), s * 1000))]);

interface Entry { dur: number; bank?: string; off?: number; speaker?: string }
interface Bank { opus: string; aac: string; dur: number; onset: number }
/** A decoded bank, kept as 16-bit samples (half the memory of float; lines are converted when sliced). */
interface Loaded { pcm: Int16Array; sr: number; shift: number; bytes: number }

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
  private codec: 'opus' | 'aac' = 'aac';
  stats = { lines: 0, banks: 0, hits: 0, misses: 0, fetched: 0, banksLoaded: 0, downloadedBytes: 0, cachedBytes: 0, bankBytes: 0, failures: 0, maxShiftMs: 0 };

  /** `budget`: decoded lines (bytes); `bankBudget`: resident banks (16-bit at 16 kHz: 32 MB is ~17 minutes of speech). */
  constructor(private ctx: BaseAudioContext, private baseUrl: string, private budget = 6 * 1024 * 1024, private bankBudget = 32 * 1024 * 1024, private dir = 'audio/voice/') {}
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
  async get(speaker: string, emotion: string | undefined, text: string, timeoutS = 2): Promise<AudioBuffer | null> {
    const k = this.key(speaker, emotion, text), e = this.files[k];
    if (!e) { this.stats.misses++; return null; }
    const c = this.cache.get(k); if (c) { this.cache.delete(k); this.cache.set(k, c); this.stats.hits++; return c; }
    let p = this.loading.get(k);
    if (!p) {
      p = (async () => {
        try {
          const buf = e.bank ? await this.slice(e) : await this.fetchLine(k);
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
  prefetch(lines: { speaker?: string; emotion?: string; text?: string }[]) { for (const l of lines) if (l.text && l.speaker) void this.get(l.speaker, l.emotion, l.text, 30); }
  /** Load the banks these lines are in (a mission or scene starting), without slicing anything yet. */
  preload(lines: { speaker?: string; emotion?: string; text?: string }[]): Promise<unknown> {
    const names = new Set<string>(); for (const l of lines) if (l.text && l.speaker) { const b = this.bankOf(l.speaker, l.emotion, l.text); if (b) names.add(b); }
    return within(Promise.all([...names].map((n) => this.loadBank(n))), PRELOAD_S, []);
  }

  /** Load every bank holding lines by these speakers (a loading screen: the bark pools the player will hear first). */
  preloadSpeakers(speakers: string[]): Promise<unknown> {
    const want = new Set(speakers), names = new Set<string>(); for (const e of Object.values(this.files)) if (e.bank && e.speaker && want.has(e.speaker)) names.add(e.bank);
    return within(Promise.all([...names].map((n) => this.loadBank(n))), PRELOAD_S, []);
  }

  private async slice(e: Entry): Promise<AudioBuffer | null> {
    const b = await this.loadBank(e.bank!); if (!b) return null;
    const sr = b.sr, a = Math.max(0, Math.round((e.off! + b.shift) * sr)), n = Math.min(b.pcm.length - a, Math.round(e.dur * sr)); if (n <= 0) return null;
    const out = this.ctx.createBuffer(1, n, sr), x = out.getChannelData(0), g = this.trim / 32767; for (let i = 0; i < n; i++) x[i] = b.pcm[a + i] * g; return out;
  }

  /** Fetch, decode, resample to 16 kHz and align one bank; LRU-evicts others past the bank budget. */
  loadBank(name: string): Promise<Loaded | null> {
    const hit = this.bankCache.get(name); if (hit) { this.bankCache.delete(name); this.bankCache.set(name, hit); return Promise.resolve(hit); }
    let p = this.bankLoading.get(name); if (p) return p;
    const meta = this.banks[name]; if (!meta) return Promise.resolve(null);
    p = (async () => {
      try {
        const r = await fetchWithTimeout(this.baseUrl + (this.codec === 'opus' ? meta.opus : meta.aac), FETCH_S); if (!r.ok) throw new Error(String(r.status));
        const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength; this.stats.fetched++;
        const dec = await within(this.ctx.decodeAudioData(ab).catch(() => null), DECODE_S, null); if (!dec) throw new Error('decode failed or timed out');
        let buf = dec;
        if (buf.sampleRate > BANK_SR && typeof OfflineAudioContext !== 'undefined') {
          const oc = new OfflineAudioContext(1, Math.max(1, Math.floor(buf.length * BANK_SR / buf.sampleRate)), BANK_SR), s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start(); buf = await oc.startRendering(); s.disconnect();
        }
        // Measured lead-in: where the first line actually starts in this decode vs where the index says it does.
        const x = buf.getChannelData(0), mk = findMarker(x, buf.sampleRate);
        const shift = mk !== null ? mk - meta.onset : 0; this.stats.maxShiftMs = Math.max(this.stats.maxShiftMs, Math.abs(shift) * 1000);
        const pcm = new Int16Array(x.length); for (let i = 0; i < x.length; i++) pcm[i] = Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767)));
        const L: Loaded = { pcm, sr: buf.sampleRate, shift, bytes: pcm.byteLength };
        this.bankCache.set(name, L); this.bankBytes += L.bytes; this.stats.banksLoaded++;
        for (const [n, b] of this.bankCache) { if (this.bankBytes <= this.bankBudget) break; if (n === name) continue; this.bankCache.delete(n); this.bankBytes -= b.bytes; }
        this.stats.bankBytes = this.bankBytes;
        return L;
      } catch {
        if (this.codec === 'opus') { this.codec = 'aac'; this.bankLoading.delete(name); return this.loadBank(name); }
        this.stats.failures++; return null;
      } finally { this.bankLoading.delete(name); }
    })();
    this.bankLoading.set(name, p);
    return p;
  }

  /** Older manifests: one file per line. */
  private async fetchLine(k: string): Promise<AudioBuffer | null> {
    const r = await fetchWithTimeout(`${this.baseUrl}${this.dir}${k}.${this.codec === 'opus' ? 'webm' : 'm4a'}`, FETCH_S); if (!r.ok) throw new Error(String(r.status));
    const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength; this.stats.fetched++;
    return this.ctx.decodeAudioData(ab);
  }
}
