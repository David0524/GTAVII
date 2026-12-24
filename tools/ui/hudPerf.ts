/**
 * The UI's own cost, per second of play (the 15x directive: "15x less computer intensive, no loss of quality"). The lab
 * HUD with the mock lead walking and turning (no 3D engine, so only the UI is measured), at 1080p and iPhone landscape:
 * Chrome's counters over an 8 s window (layouts, style recalcs, their time, script time, all main-thread task time) and
 * ui.update() per frame (p50/p95). Cases: quiet, a route up, pursuit with radio, everything known with a help box.
 *   npx tsx tools/ui/hudPerf.ts --tag before [--port 5240]   → shots/perf/hud_<tag>.json
 */
import { chromium, devices } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
import { withServer } from './shots';
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TAG = arg('--tag', 'now'), OUT = path.join(process.cwd(), 'shots/perf'); fs.mkdirSync(OUT, { recursive: true });
const CASES = [
  { name: 'quiet walk', q: 'screen=hud&bg=frame&walk=1&spin=1&discover=some&waypoint=0' },
  { name: 'route up', q: 'screen=hud&bg=frame&walk=1&spin=1&discover=some' },
  { name: 'pursuit + radio', q: 'screen=hud&bg=frame&walk=1&spin=1&discover=some&heat=pursuit' },
  { name: 'all known + help', q: 'screen=hud&bg=frame&walk=1&spin=1&discover=all&hint=1&teach=talk' },
];
const SIZES = [['hd', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }, ''], ['phone', { ...devices['iPhone 13'], viewport: { width: 844, height: 390 } }, '&touch=1']] as const;
const pct = (a: number[], p: number) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : 0; };
const rows: Record<string, unknown>[] = [];
await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [size, opt, extra] of SIZES) for (const c of CASES) {
    const ctx = await browser.newContext(opt as object); const page = await ctx.newPage();
    await page.goto(`${base}/uilab.html?${c.q}${extra}`);
    await page.waitForFunction(() => (window as any).__UI, null, { timeout: 120_000 });
    const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable');
    await page.waitForTimeout(2500);
    const m = async () => Object.fromEntries(((await cdp.send('Performance.getMetrics')) as { metrics: { name: string; value: number }[] }).metrics.map((x) => [x.name, x.value]));
    await page.evaluate(() => { (window as any).__UI.samples.length = 0; });
    const a = await m(); const W = 8; await page.waitForTimeout(W * 1000); const z = await m();
    const s: number[] = await page.evaluate(() => [...(window as any).__UI.samples]);
    const d = (k: string) => (z[k] ?? 0) - (a[k] ?? 0);
    const row = { size, case: c.name, frames: s.length, updP50: +pct(s, 0.5).toFixed(3), updP95: +pct(s, 0.95).toFixed(3),
      layoutsPerS: +(d('LayoutCount') / W).toFixed(1), stylePerS: +(d('RecalcStyleCount') / W).toFixed(1),
      layoutMsPerS: +(d('LayoutDuration') * 1000 / W).toFixed(2), styleMsPerS: +(d('RecalcStyleDuration') * 1000 / W).toFixed(2),
      scriptMsPerS: +(d('ScriptDuration') * 1000 / W).toFixed(2), taskMsPerS: +(d('TaskDuration') * 1000 / W).toFixed(2) };
    rows.push(row); console.log(JSON.stringify(row));
    await ctx.close();
  }
  await browser.close();
});
fs.writeFileSync(path.join(OUT, `hud_${TAG}.json`), JSON.stringify(rows, null, 1));
process.exit(0);
