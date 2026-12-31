/**
 * --bytes: what is downloaded only, in about a minute: small picture, shader warm-up off. Its times mean nothing.
 * From a cold cache to first control, in the real order: title, New game, opening cutscene (skipped), play.
 * --max=30 (or auto: Low 22, the others 30): exit 1 when more than that many MB are waited for before first control (the check for a merge).
 * --then=<dist>: afterwards the same player comes back, to that build (the same one, or a newer one), as far as the menu.
 * --late: also <out>-late.json, what the near street still waited for, and every shader build with its time (lateProbe.js).
 * --tex=<x,z;x,z>: texture memory (all that is alive on the card, compressed sizes) at first control and after a stay at each place;
 * --texmax=700: exit 1 when it is over that many MB anywhere.
 * --nodraw: no draw call reaches the software renderer: about what is left of the wait beside a graphics card, on this processor.
 * --shaders: also <out>-shaders.json, every shader graph built and which of them end in the same text (shaderCount.js).
 * --menu=<s>: seconds at the menu before the click (0: the very moment it is ready).
 * --prof=title: <out>.cpuprofile, the page's own work from the first byte to the menu.
 * --prof: also <out>.cpuprofile, the page's own work from the click on New game to first control (build with --minify false for names).
 * Writes every response with its size on the wire and the phase it arrived in, and the load marks.
 *   npx tsx tools/load/measure.ts --quality=high --backend=webgl|webgpu --mbit=100 [--dist=dist] [--out=file.json] [--qs=]
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer, type Hit } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const Q = arg('quality', 'high'), BACK = arg('backend', 'webgl'), MBIT = +arg('mbit', '100'), DIST = path.resolve(arg('dist', 'dist')), BYTES = process.argv.includes('--bytes'), QS = arg('qs', '') + (BYTES ? '&warm=0&warmcard=0' : '');
const OUT = arg('out', `load-${Q}-${BACK}-${MBIT}.json`), LIMIT = +arg('limit', '1500') * 1000;
const srv = await startServer(DIST, { mbit: MBIT, rttMs: +arg('rtt', '20') });
const gpu = ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'];
// a fresh profile on disk, as a first-time player has: Playwright's default context caches in memory only, with a small limit
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'loadprofile-'));
const browser = await chromium.launchPersistentContext(profile, { viewport: BYTES ? { width: 256, height: 144 } : { width: 640, height: 360 }, args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', ...(BACK === 'webgpu' ? gpu : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])] });
/** --tex=x,z;x,z: texture memory at first control and after standing at each of these places, against --texmax (MB) */
const TEX = process.argv.some((x) => x.startsWith('--tex=')) ? arg('tex', '') : null;
const errors: string[] = [], t00 = Date.now(), say = (m: string) => console.error(`[${((Date.now() - t00) / 1000).toFixed(0)} s] ${m}`);
let code = 0;
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(LIMIT);
  await page.addInitScript('globalThis.__name = (f) => f;');
  // at each phase: frames so far, and how far the full textures are (steps done, near ones left, frames an upload waited for shader builds)
  await page.addInitScript(() => { const W = window as any; let n = 0, seen = ''; W.__phases = []; const f = () => { n++; const T = W.__T74, x = T?.fineTextures, s = T?.screen ?? T?.load?.marks?.at?.(-1)?.[0]; const has = (k: string) => T?.load?.marks?.some(([m]: [string]) => m === k);
    const now = ['title-ready', 'new-game', 'castReady:lead-drawn', 'cutscene', 'playable'].filter(has).at(-1) ?? ''; void s; if (now !== seen) { seen = now; W.__phases.push({ at: now, s: +(performance.now() / 1000).toFixed(1), frames: n, steps: x?.steps?.length, files: x?.done, nearLeft: x?.nearLeft, held: x?.heldFrames, builds: T?.builds?.stats?.builds }); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
  if (BACK === 'webgpu') await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
  // a graphics card stands in for by not drawing: network, scripts, shader building and uploads stay (WebGL only)
  if (process.argv.includes('--nodraw')) await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[m] = () => undefined; });
  if (TEX) await page.addInitScript({ path: path.join(import.meta.dirname, 'texCount.js') });
  if (process.argv.includes('--shaders')) await page.addInitScript({ path: path.join(import.meta.dirname, 'shaderCount.js') });
  if (process.argv.includes('--late')) await page.addInitScript({ path: path.join(import.meta.dirname, 'lateProbe.js') });
  page.on('pageerror', (e) => errors.push('page: ' + String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); if (/^\[near street\]|warm-up hold hit/.test(m.text())) console.log(m.text().slice(0, 500)); });
  const nav = Date.now();
  const early = process.argv.includes('--prof=title') ? await page.context().newCDPSession(page) : null; if (early) { await early.send('Profiler.enable'); await early.send('Profiler.setSamplingInterval', { interval: 1000 }); await early.send('Profiler.start'); }
  await page.goto(`${srv.url}?quality=${Q}&seed=1974&autoq=0&adaptive=0${BACK === 'webgl' ? '&webgl=1' : ''}${QS}`, { waitUntil: 'commit' });
  const origin = await page.evaluate(() => performance.timeOrigin);
  const has = (n: string) => page.evaluate((n) => ((window as any).__T74?.load?.marks ?? []).some(([k]: [string]) => k === n), n);
  const until = async (n: string[], during?: () => Promise<void>) => { const t = Date.now(); for (;;) { for (const k of n) if (await has(k)) { say(`${k}`); return k; } if (Date.now() - t > LIMIT) throw new Error(`no ${n.join('/')} in ${LIMIT / 1000} s`); await (during ? during() : page.waitForTimeout(250)); } };
  await until(['title-ready']);
  if (early) { const { profile } = await early.send('Profiler.stop'); fs.writeFileSync(OUT.replace(/\.json$/, '.cpuprofile'), JSON.stringify(profile)); }
  await page.waitForTimeout(+arg('menu', '0') * 1000); // --menu=<s>: a player looks at the menu for a while
  const prof = process.argv.includes('--prof') ? await page.context().newCDPSession(page) : null; if (prof) { await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 1000 }); await prof.send('Profiler.start'); }
  await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim().startsWith('New game'))!.click());
  if (await until(['cutscene', 'playable']) === 'cutscene') await until(['playable'], async () => { await page.keyboard.down('Enter'); await page.waitForTimeout(3000); await page.keyboard.up('Enter'); await page.waitForTimeout(300); });
  if (prof) { const { profile } = await prof.send('Profiler.stop'); fs.writeFileSync(OUT.replace(/\.json$/, '.cpuprofile'), JSON.stringify(profile)); }
  await page.waitForTimeout(+arg('after', BYTES ? '5' : '20') * 1000);
  const marks = (await page.evaluate(() => (window as any).__T74.load.marks)) as [string, number][];
  const backend = await page.evaluate(() => { const b = (window as any).__T74.renderer?.backend; return b?.isWebGPUBackend ? 'webgpu' : 'webgl2'; });
  const at = (n: string) => { const m = marks.find(([k]) => k === n); return m ? origin + m[1] : Infinity; };
  const cuts: [string, number][] = [['title', at('title-ready')], ['menu', at('new-game')], ['card', at('cutscene')], ['opening', at('playable')], ['after', Infinity]];
  const phase = (h: Hit) => cuts.find(([, t]) => (h.t1 || Date.now()) <= t)![0];
  const shot = OUT.replace(/\.json$/, '.png'); await page.screenshot({ path: shot, timeout: 120_000 }).catch((e) => errors.push('shot ' + String(e).slice(0, 80)));
  // the background stream: a tier file whose small first file exists (textures/first.json), and rooms' 1024 maps after their 512 ones
  const firsts = fs.existsSync(path.join(DIST, 'textures/first.json')) ? JSON.parse(fs.readFileSync(path.join(DIST, 'textures/first.json'), 'utf8')) as Record<string, { f?: number }> : null;
  const got = new Set(srv.hits.map((h) => h.path));
  const behind = (r: Hit) => { const m = /^\/(.+)\.\d+\.ktx2$/.exec(r.path); return m ? !!firsts?.[m[1]]?.f || (/_c\.2048\.ktx2$/.test(r.path) && got.has(r.path.replace('.2048.', '.1024.'))) : /^\/data\/gi\/\w+\.bin$/.test(r.path) ? got.has(r.path.replace('.bin', '.low.bin')) : /^\/textures\/interiors\/[^/]+\/\w+\.jpg$/.test(r.path) && (got.has(r.path.replace(/([^/]+)$/, '512/$1')) || got.has(r.path.replace(/([^/]+)$/, '256/$1'))); };
  const rows = srv.hits.map((h) => ({ ...h, t0: h.t0 - origin, t1: (h.t1 || Date.now()) - origin, phase: phase(h), behind: behind(h) }));
  fs.writeFileSync(OUT, JSON.stringify({ quality: Q, asked: BACK, backend, mbit: MBIT, nav: nav - origin, marks, rows, errors }));
  const sum: Record<string, number> = {}; for (const r of rows) sum[r.phase] = (sum[r.phase] ?? 0) + r.wire;
  console.log(JSON.stringify({ quality: Q, backend, mbit: MBIT, menuS: +((at('ui:title') - origin) / 1000).toFixed(1), titleS: +((at('title-ready') - origin) / 1000).toFixed(1), clickToPlayS: +((at('playable') - at('new-game')) / 1000).toFixed(1), MB: Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +(v / 1e6).toFixed(1)])), waitedMB: +(rows.filter((r) => r.phase !== 'after' && !r.behind).reduce((s, r) => s + r.wire, 0) / 1e6).toFixed(1), firstControlMB: +(rows.filter((r) => r.phase !== 'after').reduce((s, r) => s + r.wire, 0) / 1e6).toFixed(1), requests: rows.length, notFound: rows.filter((r) => r.status === 404).length, errors: errors.length }));
  for (const [k] of marks) if (/^near-street/.test(k)) console.log(k.slice(0, 400));
  if (process.argv.includes('--shaders')) fs.writeFileSync(OUT.replace(/\.json$/, '-shaders.json'), JSON.stringify(await page.evaluate(() => (window as any).__shaders)));
  if (process.argv.includes('--late')) fs.writeFileSync(OUT.replace(/\.json$/, '-late.json'), JSON.stringify(await page.evaluate(() => { const L = (window as any).__late; return { ...L, meshes: [...L.meshes.values()] }; })));
  console.log('phases', JSON.stringify(await page.evaluate(() => (window as any).__phases)));
  const waited = rows.filter((r) => r.phase !== 'after' && !r.behind).reduce((s, r) => s + r.wire, 0) / 1e6, max = arg('max', '0') === 'auto' ? { low: 22 }[Q] ?? 30 : +arg('max', '0');
  if (max) { const ok = waited <= max; if (!ok) code = 1; console.log(`${ok ? 'PASS' : 'FAIL'} waited for before first control: ${waited.toFixed(1)} MB (limit ${max})`);
    if (!ok) { // by owner's folder, and the largest files
      const mine = rows.filter((r) => r.phase !== 'after' && !r.behind), by: Record<string, number> = {}; for (const r of mine) { const d = r.path.split('/').slice(1, -1), k = /^(textures|characters|data|models)$/.test(d[0]) ? d.slice(0, 2).join('/') : d[0] || 'page'; by[k] = (by[k] ?? 0) + r.wire; }
      console.log('MB by folder: ' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 1e6).toFixed(2)}`).join(', ')); console.log('largest files:'); for (const r of [...mine].sort((a, b) => b.wire - a.wire).slice(0, 10)) console.log(`  ${(r.wire / 1e6).toFixed(2)} ${r.path}`);
    } }
  if (TEX !== null) {
    const limit = +arg('texmax', '700'), read = (where: string) => page.evaluate((where) => { const x = (window as any).__tex, l = (window as any).__T74.ui?.host?.location?.() ?? {}; return { where: l.crossing || where, MB: Math.round(x.mb()), big: x.big(6) as string[] }; }, where);
    const seen = [await read('first control')];
    for (const p of TEX.split(';').filter(Boolean)) {
      // there at once, then until nothing more is on its way (chunks, programs, full textures), three minutes at most
      await page.evaluate(([x, z]) => { const T = (window as any).__T74; T.player.teleport(x, 40, z, 0); }, p.split(',').map(Number)); const t = Date.now(); let quiet = 0;
      while (Date.now() - t < 180_000 && quiet < 3) { await page.waitForTimeout(2000); quiet = await page.evaluate(() => { const T = (window as any).__T74, f = T.fineTextures; return T.player.active && T.world.idle && T.links.pending() === 0 && (!f || f.done + f.broken >= f.queued); }) ? quiet + 1 : 0; }
      seen.push({ ...(await read(p)), ...(quiet < 3 ? { still: 'loading' } : {}) });
    }
    const peak = Math.max(...seen.map((x) => x.MB)); for (const x of seen) console.log('texture memory', JSON.stringify(x).slice(0, 420));
    if (peak > limit) code = 1; console.log(`${peak > limit ? 'FAIL' : 'PASS'} texture memory at most ${peak} MB (limit ${limit})`);
  }
  const then = arg('then', '');
  if (then) {
    await page.waitForFunction(() => { const f = (window as any).__T74?.fineTextures; return !f || (f.queued > 0 && f.done + f.broken >= f.queued); }).catch(() => undefined);
    const url = page.url(); await page.goto('about:blank'); srv.hits.length = 0; srv.setDist(path.resolve(then));
    await page.goto(url, { waitUntil: 'commit' }); await until(['title-ready']); await page.waitForTimeout(5000);
    const h = srv.hits, m = await page.evaluate(() => (window as any).__T74.load.marks as [string, number][]);
    console.log(JSON.stringify({ again: then, requests: h.length, unchanged304: h.filter((x) => x.status === 304).length, MB: +(h.reduce((s, x) => s + x.wire, 0) / 1e6).toFixed(2), menuS: +((m.find(([k]) => k === 'ui:title')?.[1] ?? 0) / 1000).toFixed(1), biggest: [...h].sort((x, y) => y.wire - x.wire).slice(0, 6).map((x) => `${(x.wire / 1e6).toFixed(2)} ${x.path}`) }));
  }
} catch (e) { code = 1; console.error('FAILED', e, errors.slice(0, 5)); fs.writeFileSync(OUT + '.failed', JSON.stringify({ rows: srv.hits, errors })); }
await browser.close(); srv.stop(); fs.rmSync(profile, { recursive: true, force: true }); process.exit(code);
