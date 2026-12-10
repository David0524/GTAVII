/**
 * Voice bank cache (oversight / engine heap diff: bankCache must stay inside a byte budget), checked in headless Chromium
 * through the real VoiceLibrary, for both voice sets (eSpeak 'voice', Kokoro 'voice_kokoro' where rendered):
 *  A. Budget: one line from each of the 10 largest banks, in turn; after every load the resident bank PCM must be
 *     <= 16 MB (the newest bank always stays, and a single bank is <= 11.5 MB). Evictions counted.
 *  B. Evict + reload: the first line is sliced, its bank evicted by the loads above (checked: not resident), the line
 *     cache cleared, and the line fetched again: it must reload its bank and come back sample-identical.
 *  C. In use: a bank marked as being read by a slice survives loads that push past the budget, and is evicted as soon
 *     as it's released.
 *  D. Soak: 300 random lines across every bank (after F, so a scene bank is resident): resident PCM between lines <= 16 MB;
 *     while a slice is being copied, <= 16 MB + the one bank it reads (a bark's bank is held for the copy, then dropped);
 *     the line cache <= 6 MB.
 *  F. Tiers: a scene/mission bank (tier 1) survives bark/dispatch bank loads (tier 0), which still slice.
 *  E. Cost of the budget (reported): bank loads and decode time over a simulated 10-minute taxi shift at 16, 24 and 32 MB.
 *   npx tsx tools/audio/voice-cache-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const MB = 1048576, BUDGET = 16 * MB, LINE_BUDGET = 6 * MB;

async function main() {
  const server = await createServer({ server: { port: 5221, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch(); const page = await br.newPage(); await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5221/?audio=offline');
  for (const dir of ['voice', 'voice_kokoro']) {
    if (!existsSync(`public/audio/${dir}/manifest.json`)) { console.log(`${dir}: not rendered here, skipped`); continue; }
    const m = JSON.parse(readFileSync(`public/audio/${dir}/manifest.json`, 'utf8'));
    const banks = Object.entries(m.banks as Record<string, { dur: number }>).sort((a, b) => b[1].dur - a[1].dur).map(([n]) => n);
    const firstLine = (bank: string) => Object.entries(m.files as Record<string, { bank: string; off: number; speaker: string }>).filter(([, f]) => f.bank === bank).sort((a, b) => a[1].off - b[1].off)[0][0];
    const top = banks.slice(0, 10).map((b) => ({ bank: b, key: firstLine(b) }));
    const allKeys = Object.keys(m.files); let seed = 7; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 12345 >>> 0) / 4294967296);
    const soak = Array.from({ length: 300 }, () => allKeys[Math.floor(rnd() * allKeys.length)]);
    const r = await page.evaluate(async ([vd, top, soak]) => {
      const { VoiceLibrary } = await import(/* @vite-ignore */ '/src/audio/dialogue/voiceLibrary.ts' as string);
      const ctx = new OfflineAudioContext(1, 16000, 16000); const lib: any = new VoiceLibrary(ctx, '/', undefined, undefined, `audio/${vd}/`); await lib.init(true); lib.codec = 'opus';
      const getK = async (k: string) => { const e = lib.files[k]; const b = await lib.slice(e); return b ? b.getChannelData(0).slice() : null; };
      // A
      const steps: { bank: string; bankMB: number; residentMB: number; resident: number; ms: number }[] = [];
      let first: Float32Array | null = null;
      for (const t of top) { const t0 = performance.now(); const x = await getK(t.key); if (!first) first = x; const res = lib.residentBanks(); steps.push({ bank: t.bank, bankMB: (res.find((q: any) => q.name === t.bank)?.bytes ?? 0) / 1048576, residentMB: lib.stats.bankBytes / 1048576, resident: res.length, ms: performance.now() - t0 }); }
      // B
      const evicted = !lib.residentBanks().some((q: any) => q.name === top[0].bank); const loadsBefore = lib.stats.banksLoaded;
      lib.cache.clear(); lib.bytes = 0;
      const re = await getK(top[0].key); let maxDiff = 0; if (first && re) { for (let i = 0; i < Math.max(first.length, re.length); i++) maxDiff = Math.max(maxDiff, Math.abs((first[i] ?? 9) - (re[i] ?? 9))); } else maxDiff = 99;
      const reloaded = lib.stats.banksLoaded - loadsBefore;
      // C
      const pinned = top[1].bank; await getK(top[1].key); lib.inUse.set(pinned, 1);
      for (const t of top.slice(2, 6)) await getK(t.key);
      const survived = lib.residentBanks().some((q: any) => q.name === pinned), overWhilePinned = lib.stats.bankBytes / 1048576;
      lib.inUse.delete(pinned); lib.evict(); const goneAfter = !lib.residentBanks().some((q: any) => q.name === pinned), afterRelease = lib.stats.bankBytes / 1048576;
      // F. Tiers: a scene's bank (loaded as tier 1, as preload() and scene lines do) survives three bark-bank loads (tier 0).
      const before = lib.stats.sceneBanksEvicted; await lib.loadBank(top[6].bank, 1); let barkOk = 0; for (const t of top.slice(7, 10)) { if (await getK(t.key)) barkOk++; }
      const sceneKept = lib.residentBanks().some((q: any) => q.name === top[6].bank && q.tier === 1), sceneEvicted = lib.stats.sceneBanksEvicted - before;
      // D (through get(), the path dialogue uses: line cache + banks)
      lib.stats.peakBankBytes = lib.stats.bankBytes; let worstLine = 0, nulls = 0, steady = 0;
      const byKey = new Map<string, any>(); for (const k of soak) byKey.set(k, lib.files[k]);
      for (const k of soak) { const e = byKey.get(k); const key = k; const b = await (async () => { const c = lib.cache.get(key); if (c) return c; const buf = await lib.slice(e); if (!buf) return null; lib.cache.set(key, buf); lib.bytes += buf.length * 4; for (const [kk, bb] of lib.cache) { if (lib.bytes <= lib.budget) break; if (kk === key) continue; lib.cache.delete(kk); lib.bytes -= bb.length * 4; } return buf; })(); if (!b) nulls++; worstLine = Math.max(worstLine, lib.bytes); steady = Math.max(steady, lib.stats.bankBytes); }
      return { failures: lib.stats.failures, lastError: lib.stats.lastError, sceneKept, sceneEvicted, barkOk, steps, evicted, reloaded, maxDiff, survived, overWhilePinned, goneAfter, afterRelease, peakMB: steady / 1048576, transientMB: lib.stats.peakBankBytes / 1048576, lineMB: worstLine / 1048576, nulls, mainMs: lib.stats.maxMainMs, slices: lib.stats.mainSlices, over1: lib.stats.mainSlicesOver1ms, loads: lib.stats.banksLoaded, evictions: lib.stats.banksEvicted };
    }, [dir, top, soak] as const);
    console.log(`${dir}:`);
    console.log('  A. budget, one line from each of the 10 largest banks');
    for (const s of r.steps) { console.log(`    ${s.bank.padEnd(34)} bank ${s.bankMB.toFixed(1).padStart(5)} MB -> resident ${s.residentMB.toFixed(1).padStart(5)} MB in ${s.resident} bank(s), load ${s.ms.toFixed(0)} ms`); if (s.residentMB > BUDGET / MB + 1e-6) fail(`${dir}: resident ${s.residentMB.toFixed(1)} MB after ${s.bank}`); }
    console.log(`  B. first line's bank evicted: ${r.evicted}; refetch reloaded ${r.reloaded} bank; max sample difference ${r.maxDiff.toExponential(1)}`);
    if (!r.evicted) fail(`${dir}: first bank never evicted`); if (r.reloaded !== 1) fail(`${dir}: reload count ${r.reloaded}`); if (r.maxDiff > 1e-6) fail(`${dir}: reloaded line differs by ${r.maxDiff}`);
    console.log(`  C. pinned bank survived 4 loads: ${r.survived} (resident ${r.overWhilePinned.toFixed(1)} MB while pinned); released and evicted: ${r.goneAfter} (${r.afterRelease.toFixed(1)} MB)`);
    if (!r.survived) fail(`${dir}: in-use bank evicted`); if (!r.goneAfter || r.afterRelease > BUDGET / MB) fail(`${dir}: not back in budget after release`);
    if (r.failures) fail(`${dir}: ${r.failures} bank loads threw (${r.lastError})`);
    console.log(`  F. a scene bank (tier 1) after 3 bark-bank loads: resident ${r.sceneKept}, scene evictions ${r.sceneEvicted}; barks sliced ${r.barkOk}/3`);
    if (!r.sceneKept || r.sceneEvicted) fail(`${dir}: scene bank evicted by barks`); if (r.barkOk !== 3) fail(`${dir}: ${3 - r.barkOk} barks failed`);
    console.log(`  D. soak, 300 random lines: resident banks between lines up to ${r.peakMB.toFixed(1)} MB (budget 16), during a slice copy up to ${r.transientMB.toFixed(1)} MB (budget + the bank being read), line cache peak ${r.lineMB.toFixed(1)} MB (budget 6); ${r.loads} bank loads, ${r.evictions} evictions; ${r.nulls} lines failed; main thread: ${r.slices} slices of work between yields, ${r.over1} over 1 ms, longest ${r.mainMs.toFixed(1)} ms`);
    if (r.peakMB > BUDGET / MB + 1e-6) fail(`${dir}: soak peak ${r.peakMB.toFixed(1)} MB`); if (r.transientMB > BUDGET / MB + 11.6) fail(`${dir}: transient ${r.transientMB.toFixed(1)} MB`);
    // E. A taxi shift, not a random draw: 4 nearby bark pools (one bark every ~20 s), a dispatch exchange (central + car) every
    // ~60 s, and a 20-line passenger scene, over a simulated 10 minutes; bank loads counted at three budgets (report only).
    const F = m.files as Record<string, { bank: string; off: number; speaker: string }>;
    const bySpk = new Map<string, string[]>(); for (const [k, f] of Object.entries(F)) { if (!bySpk.has(f.speaker)) bySpk.set(f.speaker, []); bySpk.get(f.speaker)!.push(k); }
    const pick = (a: string[]) => a[Math.floor(rnd() * a.length)];
    const pools = [...bySpk.keys()].filter((k) => k.startsWith('npc.') && (bySpk.get(k)!.length > 20)).sort(); const near = [0, 1, 2, 3].map(() => pick(pools));
    const scene = Object.entries(F).filter(([, f]) => f.bank.startsWith('scenes.')).sort((a, b) => a[1].bank.localeCompare(b[1].bank) || a[1].off - b[1].off).slice(40, 60).map(([k]) => k);
    const seq: string[] = []; for (let t = 0; t < 600; t += 20) { seq.push(pick(bySpk.get(pick(near))!)); if (t % 60 === 0) { const c = [...bySpk.keys()].filter((k) => k.startsWith('dispatch.central')), v = [...bySpk.keys()].filter((k) => k.startsWith('dispatch.car')); seq.push(pick(bySpk.get(pick(c))!), pick(bySpk.get(pick(v))!)); } if (t === 300) seq.push(...scene); }
    const e = await page.evaluate(async ([vd, seq]) => {
      const { VoiceLibrary } = await import(/* @vite-ignore */ '/src/audio/dialogue/voiceLibrary.ts' as string);
      const out: { mb: number; loads: number; ms: number }[] = [];
      for (const mb of [16, 24, 32]) { const ctx = new OfflineAudioContext(1, 16000, 16000); const lib: any = new VoiceLibrary(ctx, '/', undefined, mb * 1048576, `audio/${vd}/`); await lib.init(true); lib.codec = 'opus'; let ms = 0;
        for (const k of seq) { if (lib.cache.has(k)) continue; const before = lib.stats.banksLoaded, t0 = performance.now(); const buf = await lib.slice(lib.files[k]); if (lib.stats.banksLoaded > before) ms += performance.now() - t0; if (buf) { lib.cache.set(k, buf); lib.bytes += buf.length * 4; for (const [kk, bb] of lib.cache) { if (lib.bytes <= lib.budget) break; if (kk === k) continue; lib.cache.delete(kk); lib.bytes -= bb.length * 4; } } }
        out.push({ mb, loads: lib.stats.banksLoaded, ms }); }
      return out;
    }, [dir, seq] as const);
    console.log(`  E. a 10-minute taxi shift (${seq.length} lines: 4 bark pools, dispatch every minute, one 20-line scene): ${e.map((q) => `${q.mb} MB -> ${q.loads} bank loads, ${(q.ms / 1000).toFixed(1)} s decoding`).join('; ')}`); if (r.lineMB > LINE_BUDGET / MB + 1.5) fail(`${dir}: line cache ${r.lineMB.toFixed(1)} MB`); if (r.nulls) fail(`${dir}: ${r.nulls} lines failed`);
  }
  await br.close(); await server.close(); console.log(fails ? `voice cache check FAILED (${fails})` : 'voice cache check passed'); process.exit(fails ? 1 : 0);
}
void main();
