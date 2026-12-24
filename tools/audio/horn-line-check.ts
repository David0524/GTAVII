/**
 * Horns vs scene lines (oversight P0, 2026-12-10: gameplay's batch 8 capture had 11 of 62 lines overlapping a horn).
 * Headless Chromium, a real AudioContext and the real AudioSystem: 12 scene lines played back to back with 1.5-5 s
 * between them, while traffic asks for a horn every ~0.7 s (85 a minute, ~40x the capture's rate) at 10-80 m in every
 * direction, through the same vehicles.horn() path the sim's honks take. Gameplay's metric, on horns that sounded
 * (horn() returned true; gameplay's wrapper counts every call, gated or not; reported too):
 *  A. Horn onsets at any distance during a line (from play() until it settles, + 0.5 s): must be 0. Scripted horns
 *     (force: the mission's own timing) are exempt and counted separately.
 *  B. Held horns are released after the line (not dropped wholesale): released > 0.
 *  C. Outside lines, horns within 40 m start at least 20 s apart.
 *  D. The street duck under a line: -12 dB with a 150 ms attack: time from the line's voice starting (its subtitle event)
 *     to -10.8 dB (90% of the duck), polled every 10 ms; pass <= 150 ms.
 *  E. Far horns (> 60 m) are the soft variant (counted).
 *  G. No honk on cue (gameplay fh6: 7 of 39 lines got one at the line's end + 0.5 s): held horns go out 0.5-2.5 s after
 *     the hold lifts (end + 1.0-3.0 s), spread, and only if asked for within the last 3 s.
 *   npx tsx tools/audio/horn-line-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function main() {
  const server = await createServer({ server: { port: 5223, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const page = await br.newPage();
  await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5223/?audio=offline');
  const r = await page.evaluate(async () => {
    const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
    const ctx = new AudioContext(); await ctx.resume().catch(() => {});
    const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady();
    const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
    const listener = { position: [0, 1.7, 0], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] };
    const iv = setInterval(() => sys.update(0.016, listener), 16);
    const now = () => performance.now() / 1000; const T0 = now();
    // gameplay's wrapper, plus the return value and where the horn was
    const calls: { t: number; ok: boolean; d: number; rel: boolean }[] = []; const V = sys.vehicles ?? sys['vehicles']; const hn = V.horn.bind(V);
    V.horn = (vc: string, at: number[], dur: number, id?: unknown, o?: unknown) => { const ok = hn(vc, at, dur, id, o); calls.push({ t: now() - T0, ok, d: Math.hypot(at[0], at[2]), rel: !!(o as any)?.released }); return ok; };
    let seed = 11; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 12345 >>> 0) / 4294967296);
    let stop = false; let id = 0;
    (async () => { while (!stop) { await new Promise((res) => setTimeout(res, 400 + rnd() * 600)); const a = rnd() * Math.PI * 2, d = 10 + rnd() * 70; V.horn(['sedan', 'taxi', 'bus'][id % 3], [Math.cos(a) * d, 1, Math.sin(a) * d], 0.3 + rnd() * 0.9, `car${id++ % 40}`); } })();
    const texts = [["warm", "Look at you. Same corner. You stood there so long the dogs knew you by name."], ["dry", "Beat to Herald Square by a man eating a sandwich."], ["wry", "Eleven. Behind glass, minding a hotel full of old men. Some career."], ["dry", "Five a.m. Empty avenue. No excuses but the coffee."], ["warm", "Kid. Sit. Knew you'd come. Nobody says no in July."], ["dry", "Subtle, Arce. Like a marching band."]]; // rendered game lines: a line without its clip has no voice to duck for
    sys.dialogue.registerScript({ id: 'dlg.hornline', lines: texts.map(([emotion, text], i) => ({ id: `l${i}`, speaker: i % 2 ? 'char.teddy_arce' : 'char.carl_mayhew', emotion, text })) });
    const mix: any = sys.mixer;
    // Chrome doesn't process a GainNode with nothing flowing through it, so its gain param reads stale while the street
    // is silent: a -80 dBFS constant keeps the street chain processing so the duck can be read at any moment.
    const dc = ctx.createConstantSource(); dc.offset.value = 1e-4; dc.connect(mix.streetIn); dc.start(); const duckG = () => 20 * Math.log10(Math.max(1e-6, mix?.streetLine?.gain?.value ?? 1));
    const lines: { a: number; b: number; reach: number; min: number }[] = [];
    let subT = -1; sys.dialogue.on('subtitle', (e: any) => { if (String(e.id).startsWith('dlg.hornline')) subT = now(); });
    const trace: [number, number][] = []; const poll = setInterval(() => trace.push([now(), duckG()]), 10);
    await new Promise((res) => setTimeout(res, 3000));
    for (let i = 0; i < 12; i++) {
      const a = now() - T0; subT = -1; trace.length = 0; const p = sys.dialogue.play('dlg.hornline', `l${i % texts.length}`, [2, 1.7, -2]);
      await p; const b = now() - T0; const after = trace.filter(([t]) => subT > 0 && t >= subT);
      const hit = after.find(([, g]) => g <= -10.8); lines.push({ a, b, reach: hit ? (hit[0] - subT) * 1000 : 1e9, min: Math.min(...after.map(([, g]) => g)) });
      await new Promise((res) => setTimeout(res, 1500 + rnd() * 3500));
    }
    await new Promise((res) => setTimeout(res, 8000)); stop = true; clearInterval(iv); clearInterval(poll);
    return { calls, lines, st: { ...V.stats } };
  });
  const { calls, lines, st } = r as any;
  const inLine = (t: number) => lines.some((l: any) => t >= l.a && t <= l.b + 0.5);
  const sounded = calls.filter((c: any) => c.ok), near = sounded.filter((c: any) => c.d < 40);
  const gameplayRaw = lines.filter((l: any) => calls.some((c: any) => c.t >= l.a && c.t <= l.b)).length;
  const gameplayTrue = lines.filter((l: any) => sounded.some((c: any) => c.t >= l.a && c.t <= l.b)).length;
  const nearInLine = sounded.filter((c: any) => inLine(c.t)), farInLine = sounded.filter((c: any) => c.d >= 40 && inLine(c.t));
  console.log(`${lines.length} lines (${lines.reduce((s: number, l: any) => s + l.b - l.a, 0).toFixed(0)} s of dialogue) over ${(lines[lines.length - 1].b + 8).toFixed(0)} s; ${calls.length} horn requests, ${sounded.length} sounded (${near.length} within 40 m)`);
  console.log(`  gameplay's metric as captured (every horn() call): ${gameplayRaw} of ${lines.length} lines; on horns that sounded: ${gameplayTrue} (${farInLine.length} of them farther than 40 m)`);
  console.log(`A. horn onsets during a line (+0.5 s), any distance: ${nearInLine.length}`); if (nearInLine.length) fail(`${nearInLine.length} near horns under lines at ${nearInLine.map((c: any) => c.t.toFixed(1)).join(', ')} s`);
  console.log(`B. deferred ${st.hornsDeferred}, released ${st.hornsReleased}, dropped (asked for > 3 s before release, or past the newest 3) ${st.hornsDeferDropped}`); if (!st.hornsReleased) fail('no held horn was released');
  const outs = near.filter((c: any) => !inLine(c.t)).map((c: any) => c.t); let minGap = Infinity; for (let i = 1; i < outs.length; i++) minGap = Math.min(minGap, outs[i] - outs[i - 1]);
  console.log(`C. near horns outside lines: ${outs.length}, closest two ${isFinite(minGap) ? minGap.toFixed(1) + ' s' : '-'} apart (cap: 20 s); near-capped ${st.hornsNearCapped}`); if (minGap < 19.9) fail(`near horns ${minGap.toFixed(1)} s apart`);
  const reach = lines.map((l: any) => l.reach).sort((a: number, b: number) => a - b), deepest = Math.max(...lines.map((l: any) => l.min));
  console.log(`D. street duck from the line's voice starting to -10.8 dB (90% of -12): median ${reach[reach.length >> 1].toFixed(0)} ms, worst ${reach[reach.length - 1].toFixed(0)} ms; depth reached in every line: ${deepest.toFixed(1)} dB or lower`);
  if (reach[reach.length - 1] > 150) fail(`duck took ${reach[reach.length - 1].toFixed(0)} ms`); if (deepest > -11.5) fail(`duck only ${deepest.toFixed(1)} dB`);
  // G. No honk on cue: gameplay fh6 heard 7 of 39 lines followed by a honk exactly at the line's end + 0.5 s (the release).
  const rel = sounded.filter((c: any) => c.rel).map((c: any) => { const l = [...lines].reverse().find((x: any) => x.b <= c.t); return l ? c.t - l.b : NaN; }).filter((g: number) => isFinite(g));
  const early = rel.filter((g: number) => g < 0.95).length, fresh = lines.filter((l: any) => sounded.some((c: any) => !c.rel && c.t > l.b + 0.4 && c.t < l.b + 0.8)).length;
  console.log(`G. held horns released ${rel.length}, at ${rel.map((g: number) => g.toFixed(1)).join(' ')} s after their line ended (hold +0.5, then 0.5-2.5 s); before 0.95 s: ${early}. (New requests that happened to land 0.4-0.8 s after a line: ${fresh} of ${lines.length}, chance at 85 requests/min.)`);
  if (early) fail(`${early} held horns released on cue`); if (new Set(rel.map((g: number) => g.toFixed(1))).size < Math.min(3, rel.length)) fail('releases bunched at one delay');
  console.log(`E. soft distant variant: ${st.hornsSoft} of ${sounded.length} sounded horns`);
  await br.close(); await server.close(); console.log(fails ? `horn line check FAILED (${fails})` : 'horn line check passed'); process.exit(fails ? 1 : 0);
}
void main();
