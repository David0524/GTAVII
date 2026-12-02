/**
 * What does a long load frame do? Chrome trace (timeline + GPU categories) from New Game until `until` mark + 15 s;
 * prints the longest complete events per thread, so a stall is attributed (shader link, texture upload, draw...).
 *   npx vite build && npx tsx tools/dev/frameTrace.ts [untilMark=characters] [out.json]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
const until = process.argv[2] ?? 'characters';
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const has = (n: string) => `(window.__T74?.load.marks ?? []).some(([m]) => m === '${n}')`;
try {
  const page = await browser.newPage({ viewport: { width: 932, height: 430 } });
  page.setDefaultTimeout(300_000);
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=low&fresh=1`);
  await page.waitForFunction(has('title-ready'));
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'gpu', 'disabled-by-default-gpu.service', 'blink', 'v8', 'toplevel'] });
  await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim().startsWith('New game'))!.click());
  await page.waitForFunction(has(until));
  await page.waitForTimeout(15_000);
  const buf = await browser.stopTracing();
  if (process.argv[3]) fs.writeFileSync(process.argv[3], buf);
  const ev = (JSON.parse(buf.toString()).traceEvents ?? JSON.parse(buf.toString())) as { name: string; ph: string; dur?: number; tid: number; pid: number; cat: string; args?: { name?: string } }[];
  const tname = new Map<string, string>();
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') tname.set(`${e.pid}:${e.tid}`, e.args?.name ?? '?');
  const X = ev.filter((e) => e.ph === 'X' && (e.dur ?? 0) > 300_000).sort((a, b) => b.dur! - a.dur!).slice(0, 40);
  for (const e of X) console.log(`${(e.dur! / 1e6).toFixed(2).padStart(6)} s  ${(tname.get(`${e.pid}:${e.tid}`) ?? e.tid).toString().padEnd(22)} ${e.cat.padEnd(34)} ${e.name}`);
} finally { await browser.close(); stop(); }
