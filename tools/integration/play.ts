/**
 * New Game to play, as a player does it: title, "New game", the period card, the opening (skipped), then play with the
 * lead and the companion in the scene. WebGL2 or WebGPU (--gpu, with wgpuProbe.js, so the device survives here).
 *
 *   npx tsx tools/integration/play.ts --dist=<dist> --out=<dir> [--tier=high] [--gpu] [--budget=1800] [--q=extra&params]
 *
 * Fails on: a page error, a WebGL error, any WebGPU error, a refused pipeline, a lost device, a caught frame error, the
 * stand-in body drawn in play, or no companion. Then into a parked car, drive, out with F, on foot (carStep.ts), and up and down a ladder (ladderStep.ts); --nocar leaves both out. Pictures: title, opening, play, drive, onfoot. Seconds here say nothing about a real card.
 */
import { lowerThird, noStreet } from './street'; import { judge } from './refused';
import { carStep } from './carStep';
import { ladderStep } from './ladderStep';
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out), TIER = opt.tier ?? 'high', GPU = !!opt.gpu, BUDGET = +(opt.budget ?? 1800) * 1000;
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), say = (m: string) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s] ${m}`), left = () => Math.max(1000, BUDGET - (Date.now() - T0));
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const missing = new Set<string>(), fail: string[] = [];
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { missing.add(q.url!.split('?')[0]); r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
const browser = await chromium.launch({ args: GPU
  ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +(opt.w ?? 480), height: +(opt.h ?? 270) } });
page.setDefaultTimeout(BUDGET);
const seen = new Set<string>();
// how many of the new building fronts near the camera are really in, and how many still stand as plain shells
const fronts = async (when: string, must = false) => { const t = String(await page.evaluate(() => { const T = (window as any).__T74, H = T.world?.heroes; if (!H) return 'no heroes'; const all = [...H.heroes.values()], c = T.camera.position, d = (h: any) => { const b = h.box ?? H.boxOf(h.id); return Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[1]), Math.max(b[2] - c.z, 0, c.z - b[3])); }; const near = all.filter((h) => d(h) < 120); return `${near.filter((h) => H.heroIds.has(h.id)).length} of ${near.length} within 120 m, ${H.heroIds.size} of ${all.length} in all, frames drawn ${T.drawnFrames}, near street ${JSON.stringify(T.nearStreet?.last ?? null)}`; }).catch((e) => String(e).slice(0, 120))); say(`fronts ${when}: ${t}`); const m = /^(\d+) of (\d+) within/.exec(t); if (must && m && m[1] !== m[2]) fail.push(`fronts ${when}: only ${m[1]} of ${m[2]} near the player`); };
page.on('pageerror', (e) => { fail.push(`page error: ${e.message.slice(0, 300)}`); });
let cardUp = ''; // loading's rehearsal (cinematics/rehearse.ts) says when the opening may be seen; before that all is behind the card
const links: string[] = []; // [asyncLinks]: what was refused and built anew
page.on('console', (m) => { const t = m.text(); if (t.startsWith('[asyncLinks]')) { links.push(t); say(`  ${t.slice(0, 300)}`); } if (/^\[(opening|near street)\]/.test(t)) { if (t.startsWith('[opening]')) cardUp = t; say(`  ${t.slice(0, 900)}`); } if (/GL_INVALID|Device Lost|castReady did not resolve/i.test(t)) fail.push(`console: ${t.slice(0, 300)}`); if ((m.type() === 'error' || m.type() === 'warning') && !/404/.test(t) && !seen.has(t.slice(0, 80))) { seen.add(t.slice(0, 80)); say(`  ${m.type()}: ${t.slice(0, 260)}`); } });
await page.addInitScript('globalThis.__name = (f) => f;');
// headless Chromium floods a page with mouse events once the mouse is locked, and frames collapse (PERF): never let it lock, and count who asked
await page.addInitScript(`globalThis.__lockAsked = 0; Element.prototype.requestPointerLock = function () { globalThis.__lockAsked++; return Promise.resolve(); };`);
if (GPU) await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
// the main thread can be busy for a minute at a time here: ask, and accept no answer
const ask = <T>(js: string, ms = 60_000) => Promise.race([page.evaluate(js) as Promise<T>, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
// pictures at 1280x720 (at the small running size the map covers the companion), `after` frames later (the opening fades in)
const shot = async (n: string, after = 4) => {
  try {
    const f0 = await ask<number>('__T74.drawnFrames') ?? 0; await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForFunction(`__T74.drawnFrames >= ${f0 + after}`, undefined, { timeout: 300_000, polling: 500 });
    if (GPU) fs.writeFileSync(path.join(OUT, `${n}.png`), Buffer.from(await page.evaluate('__wgpu.readCanvas()') as string, 'base64')); // the 3D picture only; the menus are HTML on top
    else await page.screenshot({ path: path.join(OUT, `${n}.png`), timeout: 240_000 });
    const third = await lowerThird(page, path.join(OUT, `${n}.png`)); say(`${n}.png lower third: mean ${third.mean}, black ${Math.round(third.black * 100)}%`); (res as any)[`${n}LowerThird`] = third; if (n === 'play' && noStreet(third)) fail.push(`no street under the player: lower third mean ${third.mean}, ${Math.round(third.black * 100)}% black`);
    await page.setViewportSize({ width: +(opt.w ?? 480), height: +(opt.h ?? 270) });
  } catch (e) { fail.push(`no picture ${n}`); say(`no picture ${n}: ${(e as Error).message.slice(0, 160)}`); }
};
const res: Record<string, unknown> = { tier: TIER, backend: GPU ? 'webgpu' : 'webgl2' };
try {
  await page.goto(`http://localhost:${(srv.address() as { port: number }).port}/?seed=1974&quality=${TIER}&autoq=0${GPU ? '' : '&webgl=1'}${TIER === 'ultra' && !GPU ? '&ultrapost=1' : ''}${opt.q ? '&' + opt.q : ''}`);
  await page.waitForFunction('window.__T74', undefined, { timeout: left(), polling: 1000 });
  say(`up ${await ask('JSON.stringify([__T74.backend, __T74.quality])')}`);
  await page.getByText(/^new game$/i).first().waitFor({ timeout: left() }); await shot('title');
  await page.evaluate(`[...document.querySelectorAll('button')].find((b) => /^new game$/i.test(b.textContent.trim())).click()`);
  const t1 = Date.now(); say('clicked New game');
  let opened = false, played = false, last: { screen: string; named: string[]; standIn: unknown; guard: number | null; companions: unknown } | null = null, playAt = 0;
  while (left() > 1000) {
    await page.waitForTimeout(4000);
    const m = await ask<{ ready: boolean; opening: boolean; screen: string }>(`(() => { const m = __T74.load.marks.map((x) => x[0]); return { ready: m.includes('castReady:ready'), opening: m.includes('cutscene') || m.includes('ui:play') || m.includes('playable'), screen: __T74.screen }; })()`);
    if (!m) { say('main thread busy'); continue; }
    if (!opened && m.ready && m.opening) { opened = true; res.openingS = Math.round((Date.now() - t1) / 1000); say(`opening after ${res.openingS} s`); await fronts('as the scene starts behind the card');
      if (await ask('!!__T74.world.heroes')) { const e = Date.now() + 420_000; while (!cardUp && Date.now() < e) await page.waitForTimeout(500); if (!cardUp) say('no [opening] line in 7 min: a build without the rehearsal, or it is stuck'); }
      res.opening = cardUp; await fronts('at the first picture seen'); await shot('opening', 2); }
    if (!opened) continue;
    last = await ask(`(() => { const T = __T74, named = []; T.scene.traverse((o) => { const k = /^character:(char\\.[\\w.-]+)/.exec(o.name || ''); if (k) { let v = true; for (let q = o; q; q = q.parent) v = v && q.visible; named.push(k[1] + (v ? '' : ' (hidden)')); } });
      if (T.screen === 'cutscene') { try { T.ui.cinema.seek(T.ui.cinema.tl.duration - 0.05); } catch {} window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' })); }
      return { screen: T.screen, named, standIn: T.standInSeen, guard: T.frameGuard?.total ?? null, companions: T.companionLog }; })()`);
    if (last?.screen === 'play') { playAt ||= Date.now(); if (last.named.includes('char.carl_mayhew') || Date.now() - playAt > 240_000) { played = true; break; } }
  }
  if (!opened) fail.push('never reached the opening'); else if (!played) fail.push(`never reached play (screen ${last?.screen})`);
  if (played) {
    const f0 = await ask<number>('__T74.drawnFrames') ?? 0; await page.waitForFunction(`__T74.drawnFrames >= ${f0 + 12}`, undefined, { timeout: 600_000, polling: 1000 }).catch(() => fail.push('fewer than 12 frames drawn in 10 min of play'));
    await fronts('at control'); await shot('play'); await fronts('after the picture', true); say(`play: ${JSON.stringify(last)}`);
    if (!last!.named.includes('char.carl_mayhew')) fail.push('no companion (char.carl_mayhew) in the scene 240 s into play');
    if (last!.standIn && last!.standIn !== 0) fail.push(`stand-in body seen: ${JSON.stringify(last!.standIn)}`);
    if (!opt.nocar) { const c = await carStep(page, say, (n) => shot(n)).catch((e) => [`car: stopped: ${(e as Error).message.slice(0, 200)}`]); res.car = c.length ? c : 'in, driven, out, on foot'; fail.push(...c); const l = await ladderStep(page, say, (n) => shot(n)).catch((e) => [`ladder: stopped: ${(e as Error).message.slice(0, 200)}`]); res.ladder = l.length ? l : 'up, down, on foot'; fail.push(...l); last!.guard = await ask<number>('__T74.frameGuard?.total ?? 0'); }
    if (last!.guard) fail.push(`${last!.guard} caught frame errors: ${await ask('JSON.stringify([...__T74.frameGuard.errors].slice(0, 5))')}`);
  }
  res.last = last; res.render = await ask(`({ draws: __T74.renderer.info.render.drawCalls, tris: __T74.renderer.info.render.triangles, mouseLocked: !!document.pointerLockElement, lockAsked: globalThis.__lockAsked, heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), marks: __T74.load.marks.slice(-30) })`);
  // a lost WebGPU device makes the game reload on WebGL2 without a word: ask what runs now, not what was asked for
  // rooms ready before the simulation could throw and leave a whole session without any (15X, 2 of 7 starts, 12-30)
  const rooms = await ask<number>('(() => { let n = 0; for (const _ of __T74.interiors?.allUnits?.() ?? []) n++; return n; })()'); res.rooms = rooms; say(`rooms known: ${rooms}`); if (!((rooms ?? 0) > 0)) fail.push('no interiors in this session');
  res.backend = await ask<string>('__T74.backend'); if (res.backend !== (GPU ? 'webgpu' : 'webgl2')) fail.push(`the game runs on ${res.backend}, not on ${GPU ? 'webgpu' : 'webgl2'}`);
  if (GPU) {
    const g = await ask<{ errors: number; first: unknown[]; refused: string[]; labels: string[]; lost: unknown[] }>('({ errors: __wgpu.errorCount, first: __wgpu.errors.slice(0, 8), refused: __wgpu.failed.map((f) => f.phase + " " + f.label + ": " + f.message), labels: __wgpu.failed.map((f) => f.label), lost: __wgpu.lost, totals: __wgpu.totalsNow() })', 120_000);
    res.gpu = g; if (!g) fail.push('no answer from the GPU probe'); else { if (g.errors) fail.push(`${g.errors} WebGPU errors: ${JSON.stringify(g.first).slice(0, 900)}`); const v = judge(g.labels, links); say(v.text); if (v.bad.length) fail.push(`${v.text} | ${g.refused.slice(0, 4).join(' | ').slice(0, 900)}`); if (g.lost.length) fail.push(`device lost: ${JSON.stringify(g.lost)}`); }
  } else { const e = await ask<number>('__T74.renderer.backend.gl.getError()'); res.glError = e; if (e) fail.push(`WebGL error ${e}`); }
} catch (e) { fail.push(`stopped: ${(e as Error).message.slice(0, 500)}`); }
if (missing.size) { res.missing = [...missing]; say(`missing files: ${[...missing].slice(0, 20).join(' ')}`); }
if ((res.render as { mouseLocked?: boolean } | null)?.mouseLocked) fail.push('the mouse was locked: frame times do not count'); res.fail = fail; fs.writeFileSync(path.join(OUT, 'play.json'), JSON.stringify(res, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15_000))]); srv.close(); srv.closeAllConnections();
say(fail.length ? `FAIL\n  ${[...new Set(fail)].join('\n  ')}` : 'PASS'); process.exit(fail.length ? 1 : 0);
