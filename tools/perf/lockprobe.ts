/**
 * Does a locked, unmoved mouse make Chromium flood a page with mouse events? No game: an empty page with one canvas and a
 * listener. Headless shell, new headless and a real window (Xvfb :97), locked and unlocked, busy (a 300 ms frame) and idle.
 *   npx tsx tools/perf/lockprobe.ts --out=perf-out/<name>
 */
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const OUT = path.resolve(import.meta.dirname, '../..', process.argv.find((a) => a.startsWith('--out='))?.slice(6) ?? 'perf-out/lockprobe'); fs.mkdirSync(OUT, { recursive: true });
const html = `<!doctype html><body style="margin:0"><canvas id=c width=1280 height=720></canvas><script>const E=window.E={move:0,carried:0,most:0,still:0,mouse:0,frames:0};window.busy=0;const c=document.getElementById('c');c.onclick=()=>c.requestPointerLock();
addEventListener('pointermove',e=>{E.move++;const k=e.getCoalescedEvents().length;E.carried+=k;E.most=Math.max(E.most,k);if(!e.movementX&&!e.movementY)E.still++});addEventListener('mousemove',()=>E.mouse++);
const g=c.getContext('2d');(function f(){requestAnimationFrame(f);E.frames++;g.fillStyle='hsl('+E.frames%360+' 50% 50%)';g.fillRect(0,0,200,200);const t=performance.now();while(performance.now()-t<window.busy);})()</script>`;
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }).listen(0); await new Promise((r) => srv.once('listening', r)); const url = `http://localhost:${(srv.address() as any).port}/`;
const out: unknown[] = [];
for (const [name, opt] of [['headless shell (our tests)', { headless: true }], ['new headless', { headless: true, channel: 'chromium' }], ['real window', { headless: false, env: { ...process.env, DISPLAY: ':97' } }]] as [string, any][]) {
  try {
    const b = await chromium.launch({ ...opt, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(url); await p.waitForTimeout(1000);
    const seg = async (tag: string, act: () => Promise<unknown>) => { await act(); await p.waitForTimeout(500); const a = await p.evaluate(() => ({ ...(window as any).E })); await p.waitForTimeout(6000); const z = await p.evaluate(() => ({ ...(window as any).E, locked: !!document.pointerLockElement })) as any; const d = Object.fromEntries(['move', 'carried', 'still', 'mouse', 'frames'].map((k) => [k + '/s', +((z[k] - (a as any)[k]) / 6).toFixed(1)])); const r = { name, tag, locked: z.locked, ...d, most: z.most }; out.push(r); console.log(JSON.stringify(r)); };
    await seg('no mouse', async () => {}); await seg('mouse on the page, not locked', () => p.mouse.move(640, 360)); await seg('locked', () => p.mouse.click(640, 360)); await seg('locked, 300 ms frames', () => p.evaluate(() => { (window as any).busy = 300; })); await seg('unlocked, 300 ms frames', () => p.evaluate(() => document.exitPointerLock()));
    await b.close();
  } catch (e) { console.log(name, 'ERROR', String(e).slice(0, 300)); }
}
fs.writeFileSync(path.join(OUT, 'lockprobe.json'), JSON.stringify(out, null, 1)); srv.close(); process.exit(0);
