/**
 * Sound bank: procedural one-shots baked in a worker, plus streamed compressed assets
 * (Opus-in-WebM where the browser says "probably", AAC-in-MP4 otherwise; Safari decodes the
 * AAC path on every version we target). Everything decoded is counted against the preset's
 * memory budget and loaded by group ("boot", "garment", "park", "rain"...) as the listener
 * moves; least-recently-used groups are evicted when the budget is exceeded.
 */
import BakeWorker from './bakeWorker.ts?worker';
import { BAKERS } from '../synth/bake';
import { Rng } from '../worklets/dsp';

export const GROUPS: Record<string, string[]> = {
  boot: ['ui.move', 'ui.select', 'ui.back', 'ui.map', 'ui.switch', 'ui.pickup', 'ui.coins', 'step.concrete', 'step.asphalt', 'step.grating', 'step.park', 'door.slam', 'impact.light', 'signal.click', 'whistle.hail', 'brake.squeal', 'manhole.clank', 'drip'],
  traffic: ['crash.thud', 'crash.crumple', 'crash.debris', 'crash.scrape', 'crash.lamp', 'crash.crack', 'tyre.burst', 'tyre.flap', 'engine.crank', 'engine.stall', 'impact.heavy', 'glass', 'bus.door', 'impact.fender', 'exhaust.pop', 'gear.clunk', 'air.hiss', 'flasher.on', 'flasher.off', 'dash.tick', 'cabin.rattle', 'splash.foot', 'step.wet', 'splash.tyre', 'tin.bird'],
  vendors: ['vendor.steam', 'vendor.sizzle', 'vendor.roaster', 'vendor.bell', 'vendor.chime', 'vendor.change', 'vendor.spill', 'vendor.rag', 'cart.rattle'],
  combat: ['voice.scream.woman', 'voice.scream.man', 'voice.gasp.woman', 'voice.gasp.man', 'gun.snub', 'gun.pistol', 'gun.sawnoff', 'gun.rifle', 'gun.smg', 'gun.far.handgun', 'gun.far.shotgun', 'gun.far.rifle', 'gun.tail', 'bullet.crack', 'impact.flesh', 'impact.water', 'shell.brass', 'shell.hull', 'gun.cheap', 'gun.service', 'gun.magnum', 'gun.shotgun', 'gun.pump', 'gun.dry', 'gun.reload', 'bullet.whiz', 'bullet.ricochet', 'impact.brick', 'impact.metal', 'impact.wood', 'impact.dirt', 'glass', 'test.click'],
  movement: ['door.latch', 'door.creak', 'door.shut', 'door.glass', 'door.metal', 'door.locked', 'fight.body', 'fight.head', 'fight.block', 'fight.swing', 'fight.grab', 'step.granite', 'step.subwaytile', 'step.stoop', 'step.iron', 'step.rung', 'step.gravel', 'fence.rattle', 'foley.cloth', 'foley.vault', 'foley.climb', 'foley.land', 'foley.roll', 'foley.ragdoll', 'foley.tackle', 'foley.sprawl', 'foley.breath.in', 'foley.breath.out', 'camera.shutter', 'camera.wind', 'camera.instant', 'paper.crumple'],
  interior: ['food.plate', 'food.egg', 'food.scrape', 'food.passbell', 'food.spoon', 'food.pour', 'knuckle.wood', 'phone.hook', 'step.carpet', 'step.lino', 'monitor.beep', 'radiator.knock', 'flap.clack', 'pa.chime', 'billiard.click', 'register.ring', 'teleprinter', 'air.ratchet', 'clipper.buzz', 'keycut', 'step.wood', 'step.tile', 'phone.ring', 'elevator.call', 'elevator.doors', 'elevator.gate', 'elevator.ding', 'elevator.ride'],
  /** Racks and hand trucks, theatre fronts, the flower market: wanted when one is near (world/trade.ts). */
  trade: ['trade.roll', 'trade.rack', 'trade.truck', 'trade.marquee', 'trade.neon', 'trade.pail', 'trade.pour', 'trade.snip'],
  /** Small wonders that are only heard (world/wonders.ts): wanted near one. */
  /** Hands on the beat (world/march.ts): wanted while a march is on. */
  march: ['clap.hands'],
  wonders: ['wonder.bell', 'wonder.handbell', 'wonder.buttons', 'wonder.sewing', 'wonder.fan', 'wonder.sax.wrong', 'wonder.sax.right'],
  garment: ['cart.rattle', 'dock.bang', 'jackhammer', 'truck.compactor'],
  district: ['bed.idle', 'bed.arcade', 'bed.leaves'],
  /** Horses (hansom cabs, mounted police): wanted while one is bound to audio. */
  horse: ['hoof.hard', 'hoof.cobble', 'hoof.soft', 'hoof.wood', 'hoof.metal'],
  park: ['bird.sparrow', 'bird.starling', 'bird.pigeon', 'bird.robin', 'bird.dove', 'chess.clack', 'pigeon.flutter'],
  night: ['ship.horn', 'train.distant'],
  power: ['power.down', 'power.up'],
  calendar: ['bell', 'firework.far', 'firecracker'],
  rain: ['thunder.near', 'thunder.far', 'drain.gurgle', 'foley.umbrella.open', 'foley.umbrella.close'],
};
/** Families whose content needs the full band; the rest bake at the lower rate to save memory. Distant reports and
 *  canyon tails are low-passed by the air already, so they don't need it. */
/**
 * Field recordings are decoded at what they carry, not at the context's rate: loops (traffic wash, room air, rain on
 * an umbrella) have nothing above 12 kHz and keep 24 kHz; bird calls sit under 10 kHz and keep 32 kHz. Saves ~3.8 MB
 * of decoded audio (the train and the thunder were being evicted for it; tools/audio/weather-check.ts H).
 */
const recRate = (family: string, kind?: string) => !family.startsWith('rec.') ? 0 : kind === 'loop' ? 24000 : 32000;
async function downsample(b: AudioBuffer, sr: number): Promise<AudioBuffer> {
  if (!sr || sr >= b.sampleRate || typeof OfflineAudioContext === 'undefined') return b;
  const oc = new OfflineAudioContext(b.numberOfChannels, Math.max(1, Math.floor(b.length * sr / b.sampleRate)), sr); const s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start();
  const out = await oc.startRendering(); s.disconnect(); return out;
}
/** Families loading at once (fetch + decode or bake). */
const LOAD_CONCURRENCY = 3;
const HI_RATE = /^(ui\.|glass|whistle|bird\.|signal|step\.|fence\.|foley\.|paper\.|gun\.(?!far\.|tail)|bullet\.|shell\.)/;
/** Groups loaded before play starts and never evicted: what can happen anywhere, any second (traffic, steps, guns). */
export const RESIDENT_GROUPS = ['boot', 'power', 'traffic', 'movement', 'combat', 'district'];
const RESIDENT = new Set(RESIDENT_GROUPS.flatMap((g) => GROUPS[g] ?? []));
const LONG = 2.5;

interface Entry { buffers: AudioBuffer[]; bytes: number; lastUse: number; group: string; streamed: boolean }
interface ManifestItem { variants: { opus: string; aac: string; bytesOpus: number; bytesAac: number }[] }

export class AssetBank {
  private entries = new Map<string, Entry>();
  private loading = new Map<string, Promise<void>>();
  private worker: Worker | null = null; private nextId = 1; private workerFailed = false; private idleT: ReturnType<typeof setTimeout> | null = null;
  private pending = new Map<number, (r: { data?: Float32Array; ms?: number; error?: string }) => void>();
  private manifest: Record<string, ManifestItem> = {};
  private rng = new Rng(97);
  private codec: 'opus' | 'aac' = 'aac';
  groupsLoaded = new Set<string>();
  /** Recorded families listed in audio/rec/rec.json (loaded with their groups like any other family). */
  recFamilies: string[] = [];
  /** Groups the scene wants right now (set by AudioSystem): never evicted, so wanted groups can't thrash each other. */
  wanted = new Set<string>();
  stats = { residentBytes: 0, overBudgetBytes: 0, decodedBytes: 0, downloadedBytes: 0, bakeMs: 0, streamed: 0, baked: 0, evicted: 0, workerRetired: 0, bakesInline: 0, bakesWorker: 0, evictedList: [] as string[], codec: 'aac' as string, failures: [] as string[] };

  /** `rates`: bake rates [full band, the rest] (Low bakes at 32/24 kHz). */
  constructor(private ctx: BaseAudioContext, private budget: number, private baseUrl: string, private variants: number, private rates: [number, number] = [44100, 32000]) {}

  async init() {
    if (!this.worker) this.spawnWorker();
    try {
      const a = document.createElement('audio');
      this.codec = a.canPlayType('audio/webm; codecs="opus"') === 'probably' ? 'opus' : 'aac';
    } catch { this.codec = 'aac'; }
    this.stats.codec = this.codec;
    try { const r = await fetch(this.baseUrl + 'audio/manifest.json'); if (r.ok) this.manifest = await r.json(); } catch { /* no streamed assets: bake everything */ }
    // CC0 field recordings (tools/audio/field-recordings.ts; licence rows in docs/licenses/ASSETS.md): families 'rec.*'.
    try { const r = await fetch(this.baseUrl + 'audio/rec/rec.json'); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) { const idx = await r.json(); for (const [f, e] of Object.entries(idx as Record<string, ManifestItem & { group?: string }>)) { this.manifest[f] = e; const g = e.group ?? 'rec'; if (!(GROUPS[g] ??= []).includes(f)) GROUPS[g].push(f); } this.recFamilies = Object.keys(idx); } } catch { /* synthesis only */ }
  }

  /** The bake worker is a V8 isolate of its own (~6-8 MB, more after a run of bakes): it goes after 15 s idle and comes
   *  back on the next bake (audio-memory-check). */
  private spawnWorker(): Worker | null {
    try { const w = new BakeWorker(); w.onmessage = (e) => { const cb = this.pending.get(e.data.id); this.pending.delete(e.data.id); cb?.(e.data); if (!this.pending.size) this.idleLater(); }; this.worker = w; return w; } catch { this.worker = null; this.workerFailed = true; return null; }
  }
  private idleLater() { if (this.idleT) clearTimeout(this.idleT); this.idleT = setTimeout(() => { if (!this.pending.size && this.worker) { this.worker.terminate(); this.worker = null; this.stats.workerRetired++; } }, 15000); }
  private bake(family: string, seed: number, sr: number): Promise<Float32Array> {
    // Always in the worker (spawned on demand: before init, or after an idle retirement); inline on the main thread only
    // where a worker can't be made at all. PERF found modal() and the DSP filters on the main thread under engine's
    // fixed physics step: bakes asked for before init() had run inline.
    if (!this.worker && !this.workerFailed) this.spawnWorker();
    if (this.idleT) { clearTimeout(this.idleT); this.idleT = null; }
    if (!this.worker) { this.stats.bakesInline++; const t0 = performance.now(); const d = BAKERS[family].bake(seed, sr); this.stats.bakeMs += performance.now() - t0; return Promise.resolve(d); }
    this.stats.bakesWorker++;
    const id = this.nextId++;
    return new Promise((res, rej) => { this.pending.set(id, (r) => { if (r.data) { this.stats.bakeMs += r.ms ?? 0; res(r.data); } else rej(new Error(r.error)); }); this.worker!.postMessage({ id, family, seed, sr }); });
  }

  /** At most LOAD_CONCURRENCY families fetching/decoding/baking at once: their transients don't pile up. */
  private slots = 0; private waiters: (() => void)[] = [];
  private async loadFamily(family: string, group: string): Promise<void> {
    if (this.slots >= LOAD_CONCURRENCY) await new Promise<void>((r) => this.waiters.push(r));
    this.slots++;
    try { return await this.loadFamilyNow(family, group); } finally { this.slots--; this.waiters.shift()?.(); }
  }
  private async loadFamilyNow(family: string, group: string): Promise<void> {
    const m = this.manifest[family];
    const buffers: AudioBuffer[] = []; let streamed = false;
    if (m) {
      for (const v of m.variants) {
        try {
          const url = this.baseUrl + (this.codec === 'opus' ? v.opus : v.aac);
          const r = await fetch(url); if (!r.ok) throw new Error(`${r.status}`);
          const ab = await r.arrayBuffer(); this.stats.downloadedBytes += ab.byteLength;
          // Decoded at the context's rate, then resampled. (Decoding straight at the kept rate in a 24/32 kHz context
          // saved ~11 MB of warm-up transients but changed the level of some recordings: puddle -1.8 dB re its
          // synthesis match, realism-check H. Not worth it.)
          const dec = await this.ctx.decodeAudioData(ab); buffers.push(await downsample(dec, recRate(family, (m as { kind?: string }).kind))); streamed = true;
        } catch (e) {
          // Opus decode can fail on older Safari even when canPlayType is optimistic: fall back to AAC once.
          if (this.codec === 'opus') { this.codec = 'aac'; this.stats.codec = 'aac (fallback)'; this.stats.failures.push(`${family}: opus ${e}`); return this.loadFamilyNow(family, group); }
          this.stats.failures.push(`${family}: ${e}`);
        }
      }
    }
    if (!buffers.length) {
      const b = BAKERS[family]; if (!b) return;
      const sr = b.sr ?? (HI_RATE.test(family) ? this.rates[0] : this.rates[1]);
      const n = Math.min(b.variants ?? Infinity, b.dur > LONG ? Math.min(2, this.variants) : this.variants);
      const datas = await Promise.all(Array.from({ length: n }, (_, k) => this.bake(family, 1000 + k * 7919 + family.length, sr)));
      for (const d of datas) { const ab = this.ctx.createBuffer(1, d.length, sr); ab.copyToChannel(d as Float32Array<ArrayBuffer>, 0); buffers.push(ab); }
      this.stats.baked += n;
    } else this.stats.streamed += buffers.length;
    const bytes = buffers.reduce((s, b) => s + b.length * b.numberOfChannels * 4, 0);
    this.entries.set(family, { buffers, bytes, lastUse: performance.now(), group, streamed });
    this.stats.decodedBytes += bytes; if (RESIDENT.has(family)) this.stats.residentBytes += bytes;
    this.enforceBudget(group);
  }

  /** These before anything still waiting (New Game's card can't wait for the guns). */
  first(families: string[]): Promise<void> {
    return Promise.all(families.map((f) => { if (this.entries.has(f)) return; const p = this.loading.get(f); if (p) return p; const np = this.loadFamilyNow(f, 'boot').finally(() => this.loading.delete(f)); this.loading.set(f, np); return np; })).then(() => undefined);
  }

  /** Make sure every family in a group is resident (idempotent, concurrent-safe). */
  loadGroup(group: string): Promise<void> {
    const fams = GROUPS[group] ?? [];
    this.groupsLoaded.add(group);
    return Promise.all(fams.map((f) => {
      if (this.entries.has(f)) { this.entries.get(f)!.lastUse = performance.now(); return Promise.resolve(); }
      let p = this.loading.get(f);
      if (!p) { const np = this.loadFamily(f, group).finally(() => this.loading.delete(f)); this.loading.set(f, np); p = np; }
      return p;
    })).then(() => undefined);
  }

  private enforceBudget(keep: string) {
    if (this.stats.decodedBytes <= this.budget) return;
    // Resident families are never evicted (a gunshot or a horn can't wait for a bake); neither is the group loading now.
    const victims = [...this.entries.entries()].filter(([f, e]) => !RESIDENT.has(f) && e.group !== keep && !this.wanted.has(e.group)).sort((a, b) => a[1].lastUse - b[1].lastUse);
    for (const [f, e] of victims) {
      if (this.stats.decodedBytes <= this.budget) break;
      this.entries.delete(f); this.stats.decodedBytes -= e.bytes; this.stats.evicted++; this.groupsLoaded.delete(e.group); if (this.stats.evictedList.length < 40) this.stats.evictedList.push(`${f} (${e.group}, for ${keep})`);
    }
    this.stats.overBudgetBytes = Math.max(this.stats.overBudgetBytes, this.stats.decodedBytes - this.budget);
  }

  /** A random variant, or variant `k` (mod the count) when given: echoes must repeat the same take. */
  get(family: string, k?: number): AudioBuffer | null {
    const e = this.entries.get(family); if (!e || !e.buffers.length) return null;
    e.lastUse = performance.now();
    return e.buffers[k !== undefined ? k % e.buffers.length : (this.rng.next() * e.buffers.length) | 0];
  }
  has(family: string) { return this.entries.has(family); }
  /** Every decoded variant of a family (level matching; empty when not resident). */
  buffersOf(family: string): AudioBuffer[] { return this.entries.get(family)?.buffers ?? []; }
  gainOf(family: string) { return BAKERS[family]?.gain ?? 1; }
  get budgetBytes() { return this.budget; }

  dispose() { this.worker?.terminate(); this.worker = null; this.entries.clear(); this.stats.decodedBytes = 0; }
}
