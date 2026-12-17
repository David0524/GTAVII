/**
 * The real New Game route as a player takes it: title menu → "New game" → the period card ("8:15 P.M.") → the opening.
 * P0 2026-12-17: the live build froze on that card (warm passes held it past UI's 300 s ceiling on a slow GPU); this bot
 * clicks the real button (no ?title=0, no ?cam) and fails if the card is still up past the budget, if castReady never
 * says ready, if the page throws, or if WebGL reports an invalid upload.
 *
 *   npm run test:newgame                       (vite build first; WebGL fallback through SwiftShader)
 *   NG_GPU=1 npm run test:newgame              (WebGPU; SwiftShader's WebGPU loses the device here, a real GPU does not)
 *   NG_Q=low NG_BUDGET_S=600 npm run test:newgame
 *   NG_EMU=1 npm run test:newgame             (stand-in parallel-compile extension: the non-blocking link path)
 * Prints the castReady load marks (what the card waited on, and when) whatever the outcome.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const PORT = Number(process.env.NG_PORT ?? 4821), GPU = process.env.NG_GPU === '1', Q = process.env.NG_Q ?? '';
/** seconds from the click to the opening (cutscene or play); SwiftShader needs ~260 s on High, a desktop GPU a few */
const BUDGET = Number(process.env.NG_BUDGET_S ?? 330) * 1000;

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', ...(process.env.NG_DIST ? ['--outDir', process.env.NG_DIST, '--bypass-lock'] : [])], { stdio: 'ignore', detached: true });
const fail: string[] = [];
let errN: number | undefined;
const args = GPU
  ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan,WebGPU', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist']
  : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await (async () => {
  for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)); }
  return chromium.launch({ args });
})();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => fail.push(`page error: ${String(e).slice(0, 300)}`));
  page.on('console', (m) => {
    const t = m.text();
    if (/GL_INVALID|WebGPU Device Lost|castReady did not resolve/.test(t)) fail.push(`console: ${t.slice(0, 200)}`);
    if (/\[characters\]|characters:/.test(t)) console.log(`  console: ${t.slice(0, 300)}`);
    else if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver|GPU stall/.test(t) && (errN = (errN ?? 0) + 1) <= 25) console.log(`  ${m.type()}: ${t.slice(0, 300)}`);
  });
  // NG_EMU=1: a stand-in KHR_parallel_shader_compile (SwiftShader has none, every hardware Chrome does) so the bot runs
  // the non-blocking link path (src/render/asyncLinks.ts); COMPLETION_STATUS reads true 3 frames after the link
  if (process.env.NG_EMU === '1') await page.addInitScript({ content: `(() => {
    const P = WebGL2RenderingContext.prototype, gx = P.getExtension, gp = P.getProgramParameter, lp = P.linkProgram;
    const t = new WeakMap(); let frame = 0; const tick = () => { frame++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1, MAX_SHADER_COMPILER_THREADS_KHR: 0x91B0, maxShaderCompilerThreadsKHR() {} } : gx.call(this, n); };
    P.linkProgram = function (pr) { t.set(pr, frame); return lp.call(this, pr); };
    P.getProgramParameter = function (pr, q) { if (q === 0x91B1) return frame - (t.get(pr) ?? 0) >= 3; return gp.call(this, pr, q); };
  })()` });
  // long tasks (PerformanceObserver 'longtask'): the card's worst, reported after the opening
  await page.addInitScript({ content: `(() => { window.__longTasks = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longTasks.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} })()` });
  await page.goto(`http://localhost:${PORT}/?seed=1974${Q ? `&quality=${Q}` : ''}${GPU ? '' : '&webgl=1'}${process.env.NG_QS ? '&' + process.env.NG_QS : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { timeout: 900_000, polling: 1000 });
  // the menu's own button, as soon as the title offers it (the title warm can keep the main thread busy: click from inside)
  await page.getByText(/^new game$/i).first().waitFor({ timeout: 600_000 });
  await page.evaluate(`[...document.querySelectorAll('button')].find((b) => /^new game$/i.test(b.textContent.trim())).click()`);
  const t0 = Date.now();
  console.log('clicked New game');
  let opened = false;
  while (Date.now() - t0 < BUDGET) {
    await page.waitForTimeout(5000);
    // a main thread blocked for 20 s is reported, not fatal (SwiftShader links a pipeline in seconds)
    const s = await Promise.race([
      page.evaluate(`(() => { const m = window.__T74.load.marks.map((x) => x[0]); return { ready: m.includes('castReady:ready'), opening: m.includes('cutscene') || m.includes('ui:play') || m.includes('playable') }; })()`),
      new Promise((r) => setTimeout(() => r(null), 20_000)),
    ]) as { ready: boolean; opening: boolean } | null;
    if (!s) { console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s: main thread busy`); continue; }
    if (s.ready && s.opening) { opened = true; break; }
  }
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  // the longest tasks between New Game and the card lifting (ms)
  const lt = await Promise.race([page.evaluate(`(() => { const m = window.__T74.load.marks; const a = (m.find((x) => x[0] === 'new-game') || [0, 0])[1], b = (m.find((x) => x[0] === 'castReady:ready') || [0, Infinity])[1]; const l = window.__longTasks.filter((x) => x[0] >= a && x[0] <= b); return { n: l.length, over1s: l.filter((x) => x[1] > 1000).length, top: l.sort((p, q) => q[1] - p[1]).slice(0, 10).map((x) => (x[0] / 1000).toFixed(1) + 's:' + x[1] + 'ms') }; })()`), new Promise((r) => setTimeout(() => r(null), 30_000))]);
  console.log('long tasks under the card', JSON.stringify(lt));
  console.log('staged builds (worst stage)', JSON.stringify(await Promise.race([page.evaluate(`(window.__charBuilds || []).map((b) => b.name.replace('character:', '') + ' @' + (b.at / 1000).toFixed(1) + 's ' + b.maxMs + 'ms ' + b.maxTag + ' (' + b.stages + ' stages, ' + b.totalMs + 'ms)')`), new Promise((r) => setTimeout(() => r(null), 30_000))])));
  const marks = await Promise.race([page.evaluate(`window.__T74.load.marks.filter((x) => /castReady|warm-arrival|new-game|cutscene|ui:|playable/.test(x[0])).map((x) => x[0] + ' @' + (x[1] / 1000).toFixed(1) + 's')`), new Promise((r) => setTimeout(() => r(['(marks unavailable: main thread busy)']), 60_000))]) as string[];
  console.log(marks.join('\n'));
  console.log('links', JSON.stringify(await Promise.race([page.evaluate('window.__T74.links?.stats'), new Promise((r) => setTimeout(() => r(null), 30_000))])));
  if (!opened) fail.push(`the card was still up ${secs} s after New game (budget ${BUDGET / 1000} s)`);
  else console.log(`opening reached ${secs} s after New game`);
  // NG_CAST=1 (P0 2026-12-17, Mayhew absent at play): skip the opening to play, then the mission's named companion must be
  // in the scene within NG_CAST_S seconds (default 30) of being asked for. Every tier: NG_Q=low|medium|high|ultra
  if (opened && process.env.NG_CAST === '1') {
    const want = process.env.NG_CAST_ID ?? 'char.carl_mayhew', castBudget = Number(process.env.NG_CAST_S ?? 30) * 1000, tc = Date.now();
    const probe = () => Promise.race([page.evaluate(`(() => { const T = window.__T74; const named = [], detail = {}; T.scene?.traverse((o) => { const m = /^character:(char\\.[\\w.-]+)/.exec(o.name || ''); if (m) { let g = o.parent; while (g && g.parent && g.parent !== T.scene) g = g.parent; let tris = 0; o.traverse((q) => { if (q.isMesh && q.geometry) tris += (q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count) / 3; }); named.push((g && g !== T.scene && g.name ? m[1] + '@' + g.name : m[1]) + (o.visible ? '' : '(hidden)')); detail[m[1]] = Math.round(tris); } });
      if (T.screen === 'cutscene') { try { T.ui.cinema.seek(T.ui.cinema.tl.duration - 0.05); } catch {} window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' })); }
      return { screen: T.screen, named, detail, log: T.companionLog ?? null, now: performance.now(), fps: T.prof?.fps ?? null }; })()`), new Promise((r) => setTimeout(() => r(null), 20_000))]) as Promise<{ screen: string; named: string[]; detail: Record<string, number>; log: { id: string; asked: number; shown?: number; error?: string }[] | null; now: number } | null>;
    let s: Awaited<ReturnType<typeof probe>> = null, seen = false;
    // the play screen first (the cutscene is skipped), then the companion budget from its request
    for (let deadline = Date.now() + 300_000; Date.now() < deadline; ) {
      await page.waitForTimeout(2000); s = await probe(); if (!s) continue;
      // the cutscene's own actor carries the same name: only the play screen's companion (asked for by the mission) counts
      const req = s.log?.find((x) => x.id === want);
      if (s.screen !== 'cutscene' && req && s.named.includes(want)) { seen = true; break; }
      if (req && s.now - req.asked > castBudget) break;
      if (req?.error) break;
    }
    const req = s?.log?.find((x) => x.id === want);
    console.log(`fps ${JSON.stringify((s as { fps?: unknown } | null)?.fps ?? null)}`);
    console.log(`cast check ${want}: ${seen ? 'in scene' : 'ABSENT'}; screen ${s?.screen}; named ${JSON.stringify(s?.named)}; request ${req ? (req.shown ? `shown ${((req.shown - req.asked) / 1000).toFixed(1)} s after asked` : req.error ? `error ${req.error}` : `pending ${(((s!.now) - req.asked) / 1000).toFixed(1)} s`) : 'never asked'} (${((Date.now() - tc) / 1000).toFixed(0)} s after opening)`);
    console.log(`cast tris ${JSON.stringify(s?.detail ?? {})}`);
    // NG_SHOT=<png>: the play frame with the companion in it
    if (process.env.NG_SHOT && seen) { await page.waitForTimeout(3000); await page.screenshot({ path: process.env.NG_SHOT }).catch(() => undefined); }
    if (process.env.NG_SHOT2 && seen) { for (const w of [15, 30, 45]) { await page.waitForTimeout(15000); console.log(`+${w} s links`, JSON.stringify(await page.evaluate('window.__T74.links?.stats').catch(() => null))); } await page.screenshot({ path: process.env.NG_SHOT2 }).catch(() => undefined); }
    if (!seen) fail.push(`${want} not in the scene ${castBudget / 1000} s after the companion request (${req ? (req.error ?? 'pending') : 'never asked'})`);
  }
} finally {
  await browser.close();
  try { process.kill(-server.pid!); } catch { /* gone */ }
}
if (fail.length) { console.error('FAIL\n' + fail.join('\n')); process.exit(1); }
console.log('PASS');
