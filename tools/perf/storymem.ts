/**
 * Mission play's bot with a breakdown of the page's memory by allocator (Chromium's memory-infra) before and during a climb.
 * Runs a copy of the checkout's tools/gameplay/storyRun.cjs with one hook added; the bot itself is unchanged.
 *   npx tsx tools/perf/storymem.ts --dist=<worktree>/dist-perf --out=perf-out/<name> [--mission=3] [--minutes=25]
 */
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '../..'), arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const DIST = path.resolve(ROOT, arg('dist', 'dist-perf')), WT = path.dirname(DIST), OUT = path.resolve(ROOT, arg('out', 'perf-out/storymem')), M = arg('mission', '3'); fs.mkdirSync(OUT, { recursive: true });
if (!fs.existsSync(path.join(WT, 'dist'))) fs.symlinkSync(DIST, path.join(WT, 'dist'));
const src = fs.readFileSync(path.join(WT, 'tools/gameplay/storyRun.cjs'), 'utf8'), at = '  const t0 = Date.now(), el = ', i = src.indexOf(at); if (i < 0) throw new Error('storyRun.cjs has changed: no place for the hook');
const hook = `  { const B = await browser.newBrowserCDPSession(), T0 = Date.now(), sec = () => Math.round((Date.now() - T0) / 1000), rss = () => { let r = 0; for (const l of execSync('ps -eo rss,args', { maxBuffer: 1 << 26 }).toString().split('\\n')) if (/--type=renderer/.test(l)) r += +l.trim().split(/\\s+/)[0]; return Math.round(r / 1024); };
    let base = false, top = 0, open = false, busy = false, low = 0; const start = async () => { await B.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { recordMode: 'recordUntilFull', includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } }); open = true; };
    const dump = async (tag) => { if (busy) return; busy = true; try { if (!open) await start(); const a = rss(), d = await Promise.race([B.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed' }), new Promise((r) => setTimeout(() => r({ success: 'no answer in 60 s' }), 60000))]); const f = path.join(OUT, 'mem_' + tag + '_' + a + 'MB.json'); const done = new Promise((r) => B.once('Tracing.tracingComplete', r)); await B.send('Tracing.end'); open = false; const e = await done, w = fs.createWriteStream(f); for (;;) { const c = await B.send('IO.read', { handle: e.stream }); w.write(c.base64Encoded ? Buffer.from(c.data, 'base64') : c.data); if (c.eof) break; } await B.send('IO.close', { handle: e.stream }); w.end(); console.log('  DUMP [' + sec() + 's] ' + tag + ' page ' + a + ' MB -> ' + rss() + ', ' + JSON.stringify(d)); } catch (x) { console.log('  DUMP failed ' + x.message.slice(0, 160)); open = false; } busy = false; };
    let log = 0; setInterval(() => { const r = rss(); if (++log % 2 === 0) console.log('  rss [' + sec() + 's] ' + r); if (!base && sec() > 200) { base = true; low = r; dump('base'); } else if (base && r > 2200 && r > top + 700) { top = r; dump('high'); } else if (top && r < top / 2) top = 0; }, 2500); }
`;
const copy = path.join(WT, 'tools/gameplay/storyRun.mem.cjs'); fs.writeFileSync(copy, src.slice(0, i) + hook + src.slice(i));
const r = spawnSync('node', [copy, WT, OUT, M, M, arg('minutes', '25')], { cwd: WT, stdio: 'inherit', env: { ...process.env, BOT_PLAY: '1', BOT_FAIR: '1', BOT_MEM: '1' }, timeout: (+arg('minutes', '25') + 5) * 60000 });
fs.rmSync(copy, { force: true }); console.log('bot ended', r.status, r.signal);
