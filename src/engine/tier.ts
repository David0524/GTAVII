/**
 * Tier selection (docs/plans/ultra_tier.md section 2): which preset a desktop starts on, and the title-screen GPU
 * benchmark that confirms Ultra.
 *
 *   1. `?quality=` wins, then Settings > Picture quality when it isn't Automatic.
 *   2. Automatic: touch devices start Low. A desktop starts High, unless the Ultra hard gates pass (WebGPU, not touch,
 *      big-enough adapter limits, timestamp queries, deviceMemory >= 8 where reported).
 *   3. Gates passed: a cached verdict for this adapter and build decides. With none cached, the game starts on Ultra and
 *      the benchmark runs on the title (the real scene with the full Ultra pass list, ~60 GPU-timed frames, median
 *      normalised to 1080p). ≤ 11 ms keeps Ultra; 11–14 ms keeps Ultra at a 0.77 render scale; worse steps the live
 *      frame down to High's passes (AutoQuality's "High passes" rung) and the next start is High.
 * Pure functions here; main.ts gathers the adapter facts and feeds GPU ms in.
 */
export type TierName = 'low' | 'medium' | 'high' | 'ultra';
export type Verdict = 'ultra' | 'ultra-scaled' | 'high';

export interface AdapterFacts {
  webgpu: boolean;
  coarse: boolean;
  maxTextureDimension2D?: number;
  maxStorageBufferBindingSize?: number;
  maxColorAttachments?: number;
  timestamp: boolean;
  /** navigator.deviceMemory (GB) where the browser reports it */
  deviceMemory?: number;
  /** a software / fallback adapter (SwiftShader, llvmpipe): never auto-Ultra */
  software?: boolean;
  /** adapter info string (vendor, architecture, device, description): the cache key with the build */
  info: string;
}

/** Why Ultra can't be auto-chosen; empty when every hard gate passes. */
export function ultraGates(f: AdapterFacts): string[] {
  const no: string[] = [];
  if (!f.webgpu) return f.coarse ? ['no WebGPU', 'touch device'] : ['no WebGPU']; // the limits below are WebGPU's
  if (f.coarse) no.push('touch device');
  if (f.software) no.push('software adapter');
  if ((f.maxTextureDimension2D ?? 0) < 8192) no.push(`maxTextureDimension2D ${f.maxTextureDimension2D ?? '?'} < 8192`);
  if ((f.maxStorageBufferBindingSize ?? 0) < 256 * 2 ** 20) no.push(`maxStorageBufferBindingSize ${f.maxStorageBufferBindingSize != null ? Math.round(f.maxStorageBufferBindingSize / 2 ** 20) + ' MB' : '?'} < 256 MB`);
  if ((f.maxColorAttachments ?? 0) < 4) no.push(`maxColorAttachments ${f.maxColorAttachments ?? '?'} < 4`);
  if (!f.timestamp) no.push('no timestamp-query');
  if (f.deviceMemory != null && f.deviceMemory < 8) no.push(`deviceMemory ${f.deviceMemory} GB < 8`);
  return no;
}

export const BENCH_PASS_MS = 11;
export const BENCH_SCALED_MS = 14;
/** render scale for the 11–14 ms band (plan: behind the temporal upscaler; until that exists, TRAA resolves at this scale) */
export const SCALED_RES = 0.77;

export function benchVerdict(ms1080: number): Verdict {
  return ms1080 <= BENCH_PASS_MS ? 'ultra' : ms1080 <= BENCH_SCALED_MS ? 'ultra-scaled' : 'high';
}

/** GPU ms at the drawing-buffer size, normalised to 1920×1080 by pixel count (the passes that dominate are per pixel). */
export function to1080(ms: number, pixels: number) { return pixels > 0 ? ms * (1920 * 1080) / pixels : ms; }

export function median(xs: number[]) {
  if (!xs.length) return NaN;
  const a = [...xs].sort((x, y) => x - y), m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export interface TierPick {
  name: TierName;
  /** human-readable, for the perf report's tier line */
  why: string;
  /** run the title benchmark (auto Ultra with no cached verdict) */
  bench: boolean;
  /** the cached or forced verdict applied at start ('ultra-scaled' starts at SCALED_RES) */
  verdict?: Verdict;
}

export function pickTier(o: { url: string | null; preset: string; coarse: boolean; gatesFail: string[] | null; cached: Verdict | null }): TierPick {
  const valid = (q: string | null): q is TierName => q === 'low' || q === 'medium' || q === 'high' || q === 'ultra';
  if (valid(o.url)) return { name: o.url, why: `?quality=${o.url}`, bench: false };
  if (o.preset !== 'auto' && valid(o.preset)) return { name: o.preset, why: 'Settings', bench: false };
  if (o.coarse) return { name: 'low', why: 'auto: touch', bench: false };
  if (!o.gatesFail) return { name: 'high', why: 'auto: desktop (adapter not checked)', bench: false };
  if (o.gatesFail.length) return { name: 'high', why: `auto: desktop, Ultra gated (${o.gatesFail.join(', ')})`, bench: false };
  if (o.cached === 'high') return { name: 'high', why: 'auto: benchmark said High (cached)', bench: false, verdict: 'high' };
  if (o.cached) return { name: 'ultra', why: `auto: benchmark said ${o.cached === 'ultra' ? 'Ultra' : `Ultra at ${SCALED_RES} scale`} (cached)`, bench: false, verdict: o.cached };
  return { name: 'ultra', why: 'auto: Ultra gates passed, benchmarking on the title', bench: true };
}

const STORE = 't74.tier.v1';
export function cacheKey(info: string, build: string) { return `${info}|${build}`; }
export function loadVerdict(key: string): Verdict | null {
  try { const v = (JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Verdict>)[key]; return v === 'ultra' || v === 'ultra-scaled' || v === 'high' ? v : null; } catch { return null; }
}
export function saveVerdict(key: string, v: Verdict) {
  try { const all = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Verdict>; all[key] = v; localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* storage blocked */ }
}
/** Settings > "re-run the benchmark": forget every cached verdict. */
export function clearVerdicts() { try { localStorage.removeItem(STORE); } catch { /* storage blocked */ } }

/** Adapter facts without creating a device (a second requestAdapter is cheap). Null when WebGPU isn't there or is forced off. */
export async function adapterFacts(forceWebGL: boolean): Promise<AdapterFacts | null> {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const deviceMemory = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const gpu = (navigator as unknown as { gpu?: { requestAdapter(o?: object): Promise<GPUAdapterLike | null> } }).gpu;
  if (forceWebGL || !gpu) return { webgpu: false, coarse, timestamp: false, deviceMemory, info: 'webgl2' };
  let a: GPUAdapterLike | null = null;
  try { a = await gpu.requestAdapter({ powerPreference: 'high-performance' }); } catch { a = null; }
  if (!a) return { webgpu: false, coarse, timestamp: false, deviceMemory, info: 'no adapter' };
  const i = a.info ?? {};
  const info = [i.vendor, i.architecture, i.device, i.description].filter(Boolean).join(' ') || 'unknown adapter';
  return {
    webgpu: true, coarse, deviceMemory, software: !!(i.isFallbackAdapter || a.isFallbackAdapter) || /swiftshader|llvmpipe|software|basic render/i.test(info),
    maxTextureDimension2D: a.limits?.maxTextureDimension2D, maxStorageBufferBindingSize: a.limits?.maxStorageBufferBindingSize, maxColorAttachments: a.limits?.maxColorAttachments,
    timestamp: !!a.features?.has('timestamp-query'),
    info,
  };
}
interface GPUAdapterLike { limits?: Record<string, number>; features?: { has(f: string): boolean }; isFallbackAdapter?: boolean; info?: { vendor?: string; architecture?: string; device?: string; description?: string; isFallbackAdapter?: boolean } }
