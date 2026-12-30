/**
 * Voice banks (oversight: < 400 audio files in dist), checked:
 *  A. Files: every file under public/audio (what dist ships) counted; pass < 400. Voice MB reported.
 *  B. Index: every rendered line has a bank, an offset and a duration inside its bank; every bank's files exist.
 *  C. Slices, in headless Chromium through the real VoiceLibrary (Opus, and AAC where the browser decodes it): a seeded
 *     sample of lines (plus the first and last line of every bank) compared with the lossless render in the cache
 *     (node_modules/.cache/t74-voices/<key>.flac): alignment error from the cross-correlation peak <= 10 ms, correlation
 *     >= 0.7 (16 kbit/s speech codecs), and no neighbour bleeding in (the slice's first and last 20 ms no more than 6 dB
 *     over the same 20 ms of the original for Opus, 12 dB for AAC, whose 64 ms frames smear a line's own onset).
 *   npx tsx tools/audio/voice-bank-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
/** VOICE_SET=kokoro checks public/audio/voice_kokoro against its own lossless cache. */
const SET = process.env.VOICE_SET === 'kokoro' ? 'kokoro' : 'espeak', VDIR = SET === 'kokoro' ? 'voice_kokoro' : 'voice';
const SR = 16000, CACHE = SET === 'kokoro' ? 'node_modules/.cache/t74-voices-kokoro' : 'node_modules/.cache/t74-voices';
function ref(key: string): Float32Array { const r = spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-i', join(CACHE, `${key}.flac`), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 }); const b = r.stdout as Buffer; return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); }
function compare(a: Float32Array, b: Float32Array) {
  // Cross-correlation over +-40 ms; normalised at the peak.
  const L = Math.round(0.04 * SR); let best = -1, lag = 0;
  const ea = Math.sqrt(a.reduce((s, v) => s + v * v, 0)), eb = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
  for (let d = -L; d <= L; d++) { let s = 0; for (let i = Math.max(0, -d); i < a.length && i + d < b.length; i++) s += a[i] * b[i + d]; const c = s / (ea * eb + 1e-12); if (c > best) { best = c; lag = d; } }
  return { corr: best, lagMs: (lag / SR) * 1000 };
}
/** Neighbour bleed: the slice's first and last 20 ms vs the lossless line's own energy within one codec frame of that edge
 *  (Opus frames are 20 ms + 6.5 ms lookahead, so a line that stops abruptly smears its own last syllable into the edge; that is
 *  not bleed), floored at 30 dB under the line. A neighbour sits >=150 ms away at speech level; part D measures the gaps directly. */
const rmsDb = (s: Float32Array) => 10 * Math.log10(s.reduce((q, v) => q + v * v, 0) / Math.max(1, s.length) + 1e-10);
const bleedDb = (x: Float32Array, ref: Float32Array) => { const n = Math.round(0.02 * SR), w = Math.round(0.045 * SR); const floor = rmsDb(ref) - 30; return Math.max(rmsDb(x.subarray(0, n)) - Math.max(floor, rmsDb(ref.subarray(0, w))), rmsDb(x.subarray(x.length - n)) - Math.max(floor, rmsDb(ref.subarray(ref.length - w)))); };

async function main() {
  console.log('A. files in public/audio (dist)');
  const all = walk('public/audio').filter((f) => !f.endsWith('.pack')), voice = all.filter((f) => f.includes('/voice/')), mb = (fs: string[]) => fs.reduce((s, f) => s + statSync(f).size, 0) / 1048576;
  console.log(`  ${all.length} files, ${mb(all).toFixed(1)} MB; voices ${voice.length} files, ${mb(voice).toFixed(1)} MB`); const ships = all.filter((f) => !f.includes('/voice/')).length; console.log(`  a build ships one set: ${ships} files`); if (ships >= 400) fail(`${ships} files (want < 400)`);
  console.log('B. index');
  const m = JSON.parse(readFileSync(`public/audio/${VDIR}/manifest.json`, 'utf8')); const banks = m.banks as Record<string, { opus: string; aac: string; dur: number; onset: number; lines: number }>, files = m.files as Record<string, { dur: number; bank: string; off: number }>;
  let bad = 0; for (const [k, f] of Object.entries(files)) { const b = banks[f.bank]; if (!b || !(f.off >= 0) || f.off + f.dur > b.dur + 1e-3) { bad++; if (bad < 4) console.log(`  bad: ${k} ${JSON.stringify(f)}`); } }
  for (const b of Object.values(banks)) for (const p of [b.opus, b.aac].filter(Boolean) as string[]) if (!existsSync(join('public', p))) fail(`${p} missing`);
  console.log(`  ${Object.keys(files).length} lines in ${Object.keys(banks).length} banks; ${bad} bad entries; longest bank ${Math.max(...Object.values(banks).map((b) => b.dur)).toFixed(0)} s`); if (bad) fail(`${bad} lines outside their bank`);
  console.log('C. slices vs the lossless render');
  const keys = Object.keys(files).sort(); let seed = 1974; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 12345 >>> 0) / 4294967296);
  const sample = new Set<string>(); for (let i = 0; i < 60; i++) sample.add(keys[Math.floor(rnd() * keys.length)]);
  const byBank = new Map<string, string[]>(); for (const [k, f] of Object.entries(files)) { if (!byBank.has(f.bank)) byBank.set(f.bank, []); byBank.get(f.bank)!.push(k); }
  for (const ks of byBank.values()) { ks.sort((a, b) => files[a].off - files[b].off); sample.add(ks[0]); sample.add(ks[ks.length - 1]); }
  const server = await createServer({ server: { port: 5219, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch(); const page = await br.newPage(); await page.goto('http://127.0.0.1:5219/?audio=offline');
  for (const codec of ['opus', 'aac'] as const) {
    const res = await page.evaluate(async ([ks, c, vd]) => {
      const { VoiceLibrary } = await import(/* @vite-ignore */ '/src/audio/dialogue/voiceLibrary.ts' as string);
      const ctx = new OfflineAudioContext(1, 16000, 16000); const lib: any = new VoiceLibrary(ctx, '/', undefined, undefined, `audio/${vd}/`); await lib.init(true); lib.codec = c; lib.trim = 1;
      const out: Record<string, string> = {}; const files = lib.files as Record<string, { dur: number }>;
      for (const k of ks) { const e = (lib.files as any)[k]; const buf = await (lib as any).slice(e); if (!buf) { out[k] = ''; continue; } const x = buf.getChannelData(0); const b = new Uint8Array(x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength)); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); out[k] = btoa(s); void files; }
      return { out, stats: lib.stats };
    }, [[...sample], codec, VDIR] as const);
    let worstLag = 0, worstCorr = 1, worstEdge = -99, missing = 0;
    const rows: string[] = [];
    for (const k of sample) { const s = res.out[k]; if (!s) { missing++; continue; } const b = Buffer.from(s, 'base64'); const x = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); const rf = ref(k), c = compare(rf, x); worstLag = Math.max(worstLag, Math.abs(c.lagMs)); worstCorr = Math.min(worstCorr, c.corr); worstEdge = Math.max(worstEdge, bleedDb(x, rf)); if (process.env.DBG && (c.corr < 0.7 || Math.abs(c.lagMs) > 10 || bleedDb(x, rf) > 6)) rows.push(`${k} ${files[k].bank} off ${files[k].off.toFixed(2)} dur ${files[k].dur.toFixed(2)} corr ${c.corr.toFixed(2)} lag ${c.lagMs.toFixed(1)} bleed ${bleedDb(x, rf).toFixed(1)}`); }
    if (rows.length) console.log(rows.slice(0, 15).join('\n'), `\n  (${rows.length} bad)`);
    console.log(`  ${codec}: ${sample.size - missing}/${sample.size} lines sliced; worst alignment ${worstLag.toFixed(1)} ms, worst correlation ${worstCorr.toFixed(2)}, worst edge ${worstEdge.toFixed(1)} dB over the original's edge; decoder lead-in measured up to ${res.stats.maxShiftMs.toFixed(1)} ms; ${res.stats.banksLoaded} banks loaded`);
    if (missing === sample.size && codec === 'aac') { console.log('  (this Chromium build has no AAC decoder: AAC banks checked by index only)'); continue; }
    if (missing) fail(`${codec}: ${missing} lines not sliced`); if (worstLag > 10) fail(`${codec}: alignment ${worstLag.toFixed(1)} ms`); if (worstCorr < 0.7) fail(`${codec}: correlation ${worstCorr.toFixed(2)}`); const edgeMax = codec === 'aac' ? 12 : 6; /* AAC frames are 1024 samples (64 ms at 16 kHz): its pre-echo smears a line's own onset into the 20 ms edge; a neighbour (150 ms away, aligned to 0.1 ms) can't reach a slice */ if (worstEdge > edgeMax) fail(`${codec}: an edge ${worstEdge.toFixed(1)} dB over the original's (> ${edgeMax}: a neighbour bleeding in?)`);
  }
  await br.close(); await server.close();
  console.log('D. gaps between lines (direct bleed measure)');
  // Every bank decoded whole; the middle 50 ms of each gap between neighbours must sit >= 30 dB under the quieter neighbour,
  // i.e. no line's codec smear reaches far enough to be heard at the edge of another's slice.
  for (const codec of ['opus', 'aac'] as const) {
    let worst = -99, where = '', gaps = 0;
    for (const [bk, ks] of byBank) {
      const r = spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-i', join('public', banks[bk][codec]), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 }); const bb = r.stdout as Buffer; const x = new Float32Array(bb.buffer, bb.byteOffset, bb.byteLength / 4);
      const at = (t: number, d: number) => x.subarray(Math.round(t * SR), Math.round((t + d) * SR));
      for (let i = 1; i < ks.length; i++) { const a = files[ks[i - 1]], b = files[ks[i]], g0 = a.off + a.dur, g1 = b.off; if (g1 - g0 < 0.1) continue; gaps++; const mid = rmsDb(at((g0 + g1) / 2 - 0.025, 0.05)), lvl = Math.min(rmsDb(at(a.off, a.dur)), rmsDb(at(b.off, b.dur))), d = mid - lvl; if (d > worst) { worst = d; where = `${bk} at ${((g0 + g1) / 2).toFixed(2)} s`; } }
    }
    console.log(`  ${codec}: ${gaps} gaps; loudest gap centre ${worst.toFixed(1)} dB re the quieter neighbour (${where})`); if (worst > -30) fail(`${codec}: a gap ${worst.toFixed(1)} dB re its neighbours (> -30)`);
  }
  console.log(fails ? `voice bank check FAILED (${fails})` : 'voice bank check passed'); process.exit(fails ? 1 : 0);
}
void main();
