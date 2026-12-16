/**
 * Screenshot helper for the ?characters=1 scenes (headless Chromium, SwiftShader WebGL2).
 *   npx tsx tools/characters/shot.ts --url "/?characters=1&scene=lineup" --out shots/characters/x.png [--w 1600 --h 900] [--wait 4000]
 * Starts a Vite dev server on a free port unless --base is given.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(import.meta.dirname, '../..');
const urls = arg('url', '/?characters=1').split('|');
const outs = arg('out', 'shots/characters/test.png').split('|');
const W = +arg('w', '1600'), H = +arg('h', '900');
let base = arg('base', '');
let server: ReturnType<typeof spawn> | null = null;
if (!base) {
  const port = 5600 + Math.floor(Math.random() * 300);
  // its own server, in its own process group: --bypass-lock (vite keeps one dev server per project; an orphan from a
  // killed run held the lock and every later run failed to start one: engine's container, a seamcheck vite 1.5 h old),
  // and the whole group is killed on any exit (engine report: orphaned shot.ts + vite after a test timeout)
  server = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
  const killServer = () => { try { if (server?.pid) process.kill(-server.pid, 'SIGKILL'); } catch { /* gone */ } };
  process.on('exit', killServer);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sig, () => { killServer(); process.exit(1); });
  process.on('uncaughtException', (e) => { console.error(e); killServer(); process.exit(1); });
  base = `http://localhost:${port}`;
  await new Promise<void>((res, rej) => {
    let log = '';
    const t = setTimeout(() => rej(new Error('vite did not start: ' + log.slice(-400))), 180000);
    const on = (d: Buffer) => { log += d.toString(); if (/Local:/.test(log.replace(/\x1b\[[0-9;]*m/g, ""))) { clearTimeout(t); res(); } };
    server!.stdout!.on('data', on); server!.stderr!.on('data', on);
  });
}
// watchdogs: exit (killing the server) if the parent that started us dies (a test runner's timeout kills npx, not us),
// or after a hard limit
const ppid0 = process.ppid;
setInterval(() => { if (process.ppid !== ppid0 || process.ppid === 1) { console.error('shot: parent gone'); process.exit(1); } }, 2000).unref();
setTimeout(() => { console.error('shot: hard time limit'); process.exit(1); }, +arg('limit', '1800000')).unref();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.SHOT_GC ? ['--js-flags=--expose-gc'] : []), ...(process.env.SHOT_MEM ? ['--enable-precise-memory-info'] : [])] });
try {
  for (let i = 0; i < urls.length; i++) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const logs: string[] = [];
    page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
    page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
    const u = urls[i].includes('webgl') ? urls[i] : urls[i] + (urls[i].includes('?') ? '&' : '?') + 'webgl=1';
    await page.goto(base + u, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => (window as any).__CHAR?.ready, null, { timeout: +arg('timeout', '240000') }).catch((e) => { console.log('timeout; logs:', logs.join('\n')); throw e; });
    await page.waitForTimeout(+arg('wait', '1500'));
    const out = path.resolve(ROOT, outs[i] ?? outs[0]);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out, timeout: 180000 });
    const report = await page.evaluate(() => (window as any).__CHAR?.report ?? null);
    if (report) fs.writeFileSync(out.replace(/\.(png|jpe?g)$/, '.json'), JSON.stringify(report, null, 2));
    console.log('shot', out, report ? JSON.stringify(report).slice(0, 400) : '');
    for (const l of logs.filter((l) => !/\[(debug|log)\]/.test(l) || /CHAR/.test(l)).slice(0, +arg('logs', '30'))) console.log('  ', l);
    await page.close();
  }
} finally {
  await browser.close();
  try { if (server?.pid) process.kill(-server.pid, 'SIGKILL'); } catch { /* gone */ }
}
