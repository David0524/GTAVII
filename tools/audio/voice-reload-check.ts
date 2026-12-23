/**
 * Voice bank reloads in a realistic taxi shift, through the real selection paths (oversight: bank-aware variant choice
 * should get reloads down by about half; voice-cache-check part E draws random keys instead). Headless Chromium, the
 * real AudioSystem with narrative's content, both voice sets. A seeded 10-minute shift, compressed (bank loading is
 * waited for between events, playback isn't):
 *  - every ~20 s a bark from one of 4 street pools near the cab (commuter, garment, cab_driver, deuce) through
 *    DialogueSystem.barkFrom, context drawn like the street draws them (idle, greet, player_running, collision, horn);
 *  - every minute a police-radio call through Dispatch.sayPool + transmit (fragments stitched from the dispatch banks);
 *  - at minute 5 a mission scene: dlg.m01_offer preloaded and each line fetched as a scene line (tier 1).
 * Reported: bank loads; barks that missed their 0.8 s window (placeholder voice) and dispatch fragments that missed
 * their 1.5 s window (what the player hears go wrong); line-cache hits.
 *   npx tsx tools/audio/voice-reload-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';

async function main() {
  const server = await createServer({ server: { port: 5225, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const out: Record<string, any> = {};
  for (const set of ['espeak', 'kokoro'] as const) {
    const page = await br.newPage(); await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5225/?audio=offline');
    out[set] = await page.evaluate(async (vs) => {
      const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
      const ctx = new AudioContext(); await ctx.resume().catch(() => {});
      const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true, voiceSet: vs }); await sys.whenReady();
      const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
      const lib = sys.voiceLib, dlg = sys.dialogue.system, disp = sys.dispatch; await sys.settle?.();
      const idle = async () => { for (let i = 0; i < 400 && (lib.bankLoading.size || lib.loading.size); i++) await new Promise((r) => setTimeout(r, 25)); };
      const s0 = { ...lib.stats }, d0 = { ...dlg.stats }, f0 = { ...disp.stats };
      let seed = 74; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 12345 >>> 0) / 4294967296);
      const pools = ['commuter', 'garment', 'cab_driver', 'deuce'], ctxs = ['idle', 'idle', 'greet', 'player_running', 'collision', 'horn'];
      let fragsWanted = 0; const by = { bark: 0, dispatch: 0, scene: 0 }; const L = () => lib.stats.banksLoaded;
      for (let t = 0; t < 600; t += 20) {
        { const a = L(); await dlg.barkFrom(pools[(rnd() * 4) | 0], ctxs[(rnd() * ctxs.length) | 0], [5, 1.6, 5]); await idle(); by.bark += L() - a; }
        if (t % 60 === 0) {
          const a = L(); disp.queue.length = 0; disp.sayPool('police_radio', ['idle', 'report', 'search'][(rnd() * 3) | 0], [0, 0]) || disp.sayPool('police_radio', 'idle', null);
          const line = disp.queue.shift(); if (line) { const before = disp.stats.fragments; await disp.transmit(line); fragsWanted += 0; void before; } await idle(); by.dispatch += L() - a;
        }
        if (t === 300) { const a = L(); await sys.preloadDialogue(['dlg.m01_offer']); const s = await dlg.script('dlg.m01_offer'); for (const l of s?.lines ?? []) if (l.text) await lib.get(l.speaker, l.emotion, l.text, 5, 1); await idle(); by.scene += L() - a; }
      }
      return { by, loads: lib.stats.banksLoaded - s0.banksLoaded, hits: lib.stats.hits - s0.hits, barks: dlg.stats.barks - d0.barks, placeholder: dlg.stats.placeholder - d0.placeholder, rendered: dlg.stats.rendered - d0.rendered, transmissions: disp.stats.transmissions - f0.transmissions, fragments: disp.stats.fragments - f0.fragments, garbled: disp.stats.garbled - f0.garbled, failures: lib.stats.failures, harvested: lib.stats.harvested ?? 0 };
    }, set);
    await page.close();
  }
  for (const [set, r] of Object.entries(out)) console.log(`${set}: ${r.loads} bank loads (barks ${r.by.bark}, dispatch ${r.by.dispatch}, scene ${r.by.scene}); barks ${r.barks} (${r.placeholder} placeholder, ${r.rendered} rendered); dispatch ${r.transmissions} calls, ${r.fragments} fragments voiced; line-cache hits ${r.hits}; harvested ${r.harvested}; load failures ${r.failures}`);
  await br.close(); await server.close();
}
void main();
