/**
 * Exteriors hero-block hook check (oversight 9.4): the same camera with the hook off (?heroes=0, the plain shells) and
 * on, at LOW | HIGH | ULTRA, WebGL2 on SwiftShader. Waits for every hero in view to install (world.heroes.heroIds),
 * prints the hook's load marks (LOD, tris, draws, worker ms), the frame's draws and triangles, page errors, and
 * composes one JPEG per camera (rows: off, on; columns: tiers).
 *   npx vite build && npx tsx tools/dev/heroCheck.ts [--board flatiron_wedge] [--time 15:00] [--tiers low,high,ultra]
 * Boards are exteriors' cameras (tools/exteriors/boards.ts). Output: shots/engine/heroes_<board>.jpg (+ .json).
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { BOARDS } from '../exteriors/boards';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const boardId = arg('board', 'flatiron_wedge'), time = arg('time', '15:00'), tiers = arg('tiers', 'low,high,ultra').split(',');
const board = BOARDS[boardId]; if (!board) throw new Error(`no board ${boardId}`);
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'shots/engine'), PORT = Number(process.env.PORT ?? 4795);
fs.mkdirSync(OUT, { recursive: true });
const look = (from: number[], to: number[]) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  return `${from.join(',')},${((Math.atan2(-dx, -dz) * 180) / Math.PI).toFixed(2)},${((Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI).toFixed(2)}`;
};
const want = [board.building, ...(board.alsoInstall ?? [])];
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tiles: { file: string; label: string }[] = [], report: unknown[] = [];
let failed = false;
try {
  for (const heroes of ['0', '1']) for (const tier of tiers) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const errs: string[] = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /exteriors hero/.test(m.text())) errs.push(m.text().slice(0, 240)); });
    const q = new URLSearchParams({ quality: tier, webgl: '1', fresh: '1', title: '0', hud: '0', minimap: '0', timescale: '0', time, cam: look(board.from, board.to), camrel: '1', seed: '1974', heroes, ...((board as { weather?: Record<string, string> }).weather?.[time] ? { weather: (board as { weather?: Record<string, string> }).weather![time] } : {}), ...(tier === 'ultra' ? { ultrapost: '1' } : {}) });
    await page.goto(`http://localhost:${PORT}/?${q}`);
    await page.waitForFunction(() => (window as any).__T74, null, { timeout: 600_000 });
    await page.evaluate(() => (window as any).__T74.whenIdle());
    if (heroes === '1') await page.waitForFunction(`(() => { const h = window.__T74.world.heroes; return !!h && ${JSON.stringify(want)}.every((id) => h.heroIds.has(id)); })()`, null, { timeout: 300_000, polling: 500 })
      .catch(() => { errs.push(`not every hero installed: ${want.join(', ')}`); failed = true; });
    // the same settle for both rows (hook-off was measured straight after whenIdle while the boot warm set, exposure and
    // streaming were still settling: Ultra 1262 draws off vs 452 on in the first board)
    await page.waitForTimeout(Number(process.env.SETTLE ?? 25000));
    await page.evaluate(() => (window as any).__T74.frames.reset());
    await page.waitForTimeout(2500);
    const s = await page.evaluate(() => {
      const T = (window as any).__T74, i = T.renderer.info.render, h = T.world.heroes;
      return { avg: T.frames.summary().avg, draws: i.drawCalls, tris: i.triangles, heroIds: h ? [...h.heroIds] : [], heroStats: h ? h.stats : null,
        marks: T.load.marks.filter((m: [string, number]) => /exteriors/.test(m[0])).map((m: [string, number]) => m[0]) };
    });
    await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(st); });
    const file = path.join(OUT, `.heroes_${boardId}_${tier}_${heroes}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 90, timeout: 180_000 });
    tiles.push({ file, label: `${tier.toUpperCase()} hook ${heroes === '1' ? 'ON' : 'off'}  ${(s.tris / 1e6).toFixed(2)} M tris  ${s.draws} draws  ${s.avg.toFixed(0)} ms` });
    report.push({ tier, heroes, ...s, errs });
    console.log(tier, `heroes=${heroes}`, JSON.stringify({ draws: s.draws, tris: s.tris, avg: +s.avg.toFixed(1), heroIds: s.heroIds, stats: s.heroStats }), s.marks.join(' | '), errs.length ? `ERRORS: ${errs.slice(0, 5).join(' / ')}` : '');
    if (errs.some((e) => !/^not every/.test(e))) failed = true;
    await page.close();
  }
} finally { await browser.close(); try { process.kill(-server.pid!); } catch { /* */ } }
const outFile = path.join(OUT, `heroes_${boardId}.jpg`);
execFileSync('python3', ['-I', path.join(ROOT, 'tools/exteriors/compose.py'), outFile, `Engine 9.4: exteriors hero hook, ${boardId} ${time}. Top: hook off (shells). Bottom: hook on`, JSON.stringify(tiles)], { stdio: 'inherit', env: { ...process.env, BOARD_COLS: String(tiers.length) } });
for (const t of tiles) fs.rmSync(t.file, { force: true });
fs.writeFileSync(path.join(OUT, `heroes_${boardId}.json`), JSON.stringify({ board: boardId, time, date: new Date().toISOString(), report }, null, 2));
console.log(failed ? 'FAIL' : 'PASS', outFile);
process.exitCode = failed ? 1 : 0;
