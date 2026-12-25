/**
 * Exteriors board rig: the same camera at HIGH and ULTRA, at dusk and night, composed into one JPEG in
 * shots/exteriors/. Modelled on tools/shots/capture.ts (same preview server, same __T74 handles).
 *
 *   npm run build:fast && npx tsx tools/exteriors/board.ts --board wu_facade [--webgl] [--no-hero]
 *
 * ULTRA = ?quality=ultra&ultrapost=1 (engine's U1 TRAA + GTAO), plus, until engine's hero-block hook lands, the
 * exteriors hero facade injected at runtime: tools/exteriors/inject.ts is bundled to an IIFE, added to the page,
 * and builds the facade from src/world/exteriors/ with the page's own THREE (__T74.THREE). The procedural shell of
 * the replaced building is collapsed in the chunk mesh (debug only, never shipped). See docs/plans/exteriors_slice.md.
 */
import { chromium, type Page } from 'playwright';
import { spawn, execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { BOARDS } from './boards';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const boardId = arg('board', 'wu_facade');
const forceWebGL = args.includes('--webgl');
const noHero = args.includes('--no-hero');
/** --hook: the build already has engine's hero-block hook (a local merge with the engine branch): don't inject heroes or
 *  road dressing or props: the game places its own (until 2026-12-23 this injected the street props again, with curb trash the game
 *  did not have) */
const useHook = args.includes('--hook');
/** --only low:23:00 (one frame; repeatable as a comma list), --q interiors=0 (extra URL params), --tag split (output suffix): split tests */
const onlyArg = arg('only', ''), extraQ = Object.fromEntries(arg('q', '').split('&').filter(Boolean).map((kv) => kv.split('=') as [string, string])), tag = arg('tag', '');
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'shots/exteriors');
const SCRATCH = path.join(ROOT, 'tools/exteriors/scratch');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SCRATCH, { recursive: true });
const board = BOARDS[boardId];
if (!board) throw new Error(`unknown board ${boardId}; have ${Object.keys(BOARDS).join(', ')}`);

const look = (from: number[], to: number[]) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  const yaw = (Math.atan2(-dx, -dz) * 180) / Math.PI, pitch = (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI;
  return `${from.join(',')},${yaw.toFixed(2)},${pitch.toFixed(2)}`;
};

/** Bundle the injector (pure-data builder + three glue) to one IIFE with esbuild (vite's dependency). */
function bundleInjector(): string {
  const out = path.join(SCRATCH, 'inject.iife.js');
  // interiors' slice.ts (door bays, units): from their branch if fetched, else a stub (no doors)
  const slice = path.join(ROOT, 'tools/exteriors/scratch/slice.ts');
  try { fs.writeFileSync(slice, execFileSync('git', ['show', 'origin/claude/interiors-tenderloin:src/interiors/slice.ts'], { cwd: ROOT })); }
  catch { fs.writeFileSync(slice, 'export function sliceBays(_h: string, _f: number) { return null; }\n'); }
  const esbuild = path.join(ROOT, 'node_modules/.bin/esbuild');
  const bin = fs.existsSync(esbuild) ? esbuild : 'npx';
  const a = [path.join(ROOT, 'tools/exteriors/inject.ts'), '--bundle', '--format=iife', `--outfile=${out}`, '--log-level=warning'];
  execFileSync(bin, bin === 'npx' ? ['-y', 'esbuild@0.25.0', ...a] : a, { stdio: 'inherit', cwd: ROOT });
  return out;
}

async function shot(page: Page, port: number, q: Record<string, string>, hero: boolean, injector: string | null, file: string, weather?: string) {
  await page.goto(`http://localhost:${port}/?${new URLSearchParams(q)}`);
  await page.waitForFunction(() => (window as any).__T74, null, { timeout: 120_000 });
  await page.evaluate(() => (window as any).__T74.whenIdle());
  // deterministic weather per board row: pin it every 50 ms (mission/clock code may reset it) on HIGH and ULTRA alike,
  // then give the HDRI blend time to settle
  await page.evaluate(`(() => { const T = window.__T74, w = ${JSON.stringify(weather ?? 'clear')}; T.worldClock.weather = w; setInterval(() => { T.worldClock.weather = w; }, 50); })()`); // a string: tsx's __name helper doesn't exist in the page
  // the overcast HDRI pair loads async: wait until the sky actually shows an overcast keyframe (engine, 2026-12-10)
  if (weather && weather !== 'clear') {
    await page.waitForFunction(`(() => { const h = window.__T74.atmosphere && window.__T74.atmosphere.hdri; return !h || String(h.curA).includes(${JSON.stringify(weather)}); })()`, null, { timeout: 60_000 }).catch(() => console.log('warn: overcast HDRI not resident'));
  }
  await page.waitForTimeout(3000);
  let heroStats: unknown = null;
  if (hero && injector) {
    await page.addScriptTag({ path: injector });
    const lodN = q.quality === 'ultra' ? 0 : q.quality === 'high' ? 1 : 2;
    if (useHook) { // engine's hook builds the heroes in its worker as chunks stream: wait for every group in shot
      const need = JSON.stringify([board.building, ...(board.alsoInstall ?? [])]);
      try { await page.waitForFunction(`(() => { const ids = window.__T74.world.heroes?.heroIds; return !!ids && ${need}.every((i) => ids.has(i)); })()`, null, { timeout: 420000, polling: 1000 }); }
      catch { console.warn(`[board] ${q.quality} ${q.time}: heroes still missing after 7 min (have ${await page.evaluate('[...(window.__T74.world.heroes?.heroIds ?? [])].join()')})`); }
    }
    heroStats = useHook ? await page.evaluate(`(async () => ({ hook: true, heroes: [...(window.__T74.world.heroes?.heroIds ?? [])], props: "placed by the game" }))()`) : await page.evaluate(`(async () => { const others = ${JSON.stringify(board.alsoInstall ?? [])}; const r = await window.__EXT.install(${JSON.stringify(board.building)}, ${lodN}, ${board.clearGlass ? 'true' : 'false'}); for (const o of others) await window.__EXT.install(o, ${lodN}); const road = await window.__EXT.installRoad(${lodN}); const props = await window.__EXT.installProps(${lodN}); return { ...r, road, props }; })()`);
    await page.waitForTimeout(1500); // KTX2 transcode + first frames
  }
  await page.evaluate(() => (window as any).__T74.frames.reset());
  await page.waitForTimeout(2500);
  const stats = await page.evaluate(() => {
    const t = (window as any).__T74; const s = t.frames.summary(); const i = t.renderer.info.render;
    return { backend: t.backend, quality: t.quality, avg: s.avg, p95: s.p95, drawCalls: i.drawCalls, triangles: i.triangles, gpuMem: t.renderer.info.memory };
  });
  // renderer.info is one frame, and some frames carry a periodic extra pass (the 15:00 'spike': draws and tris 2x with
  // the scene unchanged, 61766d36): sample 5 frames, report the median, keep min/max (a string: tsx's __name helper)
  const fr = (await page.evaluate(`new Promise((res) => { const out = []; const t = window.__T74; const st = () => { const i = t.renderer.info.render; out.push([i.drawCalls, i.triangles]); if (out.length < 5) requestAnimationFrame(st); else res(out); }; requestAnimationFrame(st); })`)) as [number, number][];
  const med = (k: 0 | 1) => fr.map((f) => f[k]).sort((x, y) => x - y)[2];
  Object.assign(stats, { drawCalls: med(0), triangles: med(1), frames5: { draws: [Math.min(...fr.map((f) => f[0])), Math.max(...fr.map((f) => f[0]))], tris: [Math.min(...fr.map((f) => f[1])), Math.max(...fr.map((f) => f[1]))] } });
  // ?probe (env PROBE=1): a per-owner breakdown for perf questions: visible meshes, tris, shadow casters grouped by the
  // scene's top-level children, plus every shadow-casting light (oversight 17 Dec: High at night heavier than Ultra)
  if (process.env.PROBE) {
    const probeJs = `(() => {
      const T = window.__T74, sc = T.scene, owners = {}, lights = [];
      const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      sc.traverse((o) => {
        if (o.isLight && o.castShadow && vis(o)) lights.push({ type: o.type, name: o.name || '', map: o.shadow && o.shadow.mapSize ? o.shadow.mapSize.x : 0, cascades: o.shadow && o.shadow.cascades ? o.shadow.cascades : undefined });
        if (!o.isMesh || !vis(o)) return;
        let top = o; while (top.parent && top.parent !== sc) top = top.parent;
        const key = (top.name || top.type) + (top.userData && top.userData.hero ? ':' + top.userData.hero : '');
        const g = o.geometry, n = g ? (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 : 0, inst = o.isInstancedMesh ? o.count : 1;
        const e = owners[key] || (owners[key] = { meshes: 0, tris: 0, casters: 0, casterTris: 0 });
        e.meshes++; e.tris += n * inst; if (o.castShadow) { e.casters++; e.casterTris += n * inst; }
      });
      const top = Object.entries(owners).sort((a, b) => b[1].tris - a[1].tris).slice(0, 25).map(([k, v]) => ({ owner: k, ...v, tris: Math.round(v.tris), casterTris: Math.round(v.casterTris) }));
      const aq = T.autoq; const autoq = aq ? { level: aq.level, name: aq.levels && aq.levels[aq.level] ? aq.levels[aq.level].name : null } : null; // engine: autoq rungs differ per tier in localStorage
      const links = T.links ? { pending: T.links.pending(), mode: T.links.stats.mode, started: T.links.stats.started, done: T.links.stats.done } : null; // engine async links (oversight WS9): a capture with links pending can skip draws
      return { lights, owners: top, info: { ...T.renderer.info.render }, passes: T.tier && T.tier.passes, autoq, links };
    })()`;
    (stats as any).probe = await page.evaluate(probeJs);
    // PROBE_LOOP=N: N more captures a few seconds apart with the sim running (oversight: how often a draw spike happens,
    // and which owner causes it). Each keeps renderer.info and the per-owner totals.
    const nLoop = Number(process.env.PROBE_LOOP ?? 0);
    if (nLoop > 0) {
      const loop: unknown[] = [];
      for (let k = 0; k < nLoop; k++) {
        await page.waitForTimeout(Number(process.env.PROBE_GAP_MS ?? 3000));
        const p: any = await page.evaluate(probeJs);
        loop.push({ k, t: Date.now(), autoq: p.autoq, links: p.links, drawCalls: p.info.drawCalls, triangles: p.info.triangles, owners: p.owners.map((o: any) => ({ owner: o.owner, meshes: o.meshes, tris: o.tris, casters: o.casters })) });
        console.log(`[probe] ${k} draws ${p.info.drawCalls} tris ${p.info.triangles} autoq ${JSON.stringify(p.autoq)} links ${JSON.stringify(p.links)}`);
      }
      (stats as any).probeLoop = loop;
    }
  }
  // hide every overlay (subtitles, prompts, minimap canvas): keep only the largest canvas, the 3D view
  await page.evaluate(() => {
    const cs = [...document.querySelectorAll('canvas')] as HTMLCanvasElement[];
    const main = cs.sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important} canvas.__main{visibility:visible!important}';
    main?.classList.add('__main'); document.head.appendChild(st);
  });
  await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
  return { ...stats, hero: heroStats };
}

let serverPid = 0; let distInfo = '';
const stopServer = () => { try { if (serverPid) process.kill(-serverPid, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stopServer);
async function main() {
  // the app is served by `vite preview` from dist/: rebuild it whenever src/ or public/ is newer (a stale dist served the
  // morning's engine + exteriors to every --hook board from 09:49 to 19:50 on 2026-12-17: hero code changes never showed)
  {
    const dist = path.join(ROOT, 'dist/index.html');
    const stale = !fs.existsSync(dist) || execSync(`find src public index.html -newer dist/index.html -print -quit`, { cwd: ROOT }).toString().trim() !== '';
    if (stale && process.env.NOBUILD !== '1') { console.log('[board] dist stale: vite build'); execSync('npx vite build --logLevel error', { cwd: ROOT, stdio: 'inherit' }); }
    distInfo = `dist ${fs.statSync(dist).mtime.toISOString().slice(0, 16).replace('T', ' ')}Z, tree ${execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim()}`;
    console.log('[board] serving', distInfo);
  }
  const injector = noHero ? null : bundleInjector();
  const port = await new Promise<number>((res) => { const srv = net.createServer(); srv.listen(0, () => { const p = (srv.address() as net.AddressInfo).port; srv.close(() => res(p)); }); });
  const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
  serverPid = server.pid!;
  for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* not up */ } await new Promise((r) => setTimeout(r, 500)); }
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const logs: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || m.text().startsWith('[ext]')) logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.setDefaultTimeout(600_000);
  const cam = look(board.from, board.to);
  const tiles: { file: string; label: string }[] = []; const report: unknown[] = [];
  for (const time of board.times) for (const tier of ['low', 'high', 'ultra'] as const) {
    if (onlyArg && !onlyArg.split(',').includes(`${tier}:${time}`)) continue;
    const q: Record<string, string> = { ...extraQ, quality: tier, fresh: '1', title: '0', hud: '0', minimap: '0', timescale: '0', time, cam, asynclink: extraQ.asynclink ?? '0', // engine async-links P0: a still could skip draws whose pipeline isn't linked yet (oversight WS9); --q asynclink=loop for the A/B
       ...(forceWebGL ? { webgl: '1' } : {}), ...(tier === 'ultra' ? { ultrapost: '1' } : {}), ...(board.extra ?? {}) };
    const file = path.join(SCRATCH, `${boardId}${tag ? '_' + tag : ''}_${tier}_${time.replace(':', '')}.jpg`);
    const s = await shot(page, port, q, true, injector, file, board.weather?.[time]); // hero on every tier: Ultra LOD0, High LOD1, Low LOD2
    report.push({ tier, time, ...s });
    tiles.push({ file, label: `${tier.toUpperCase()}  ${time}${board.weather?.[time] ? ' ' + board.weather[time] : ''}  ${s.backend}  ${s.avg.toFixed(0)} ms avg  ${(s.triangles / 1e6).toFixed(2)} M tris  ${s.drawCalls} draws (5-frame median${(s as any).frames5 && (s as any).frames5.draws[1] > (s as any).frames5.draws[0] * 1.3 ? `, max ${(s as any).frames5.draws[1]}` : ''})` });
    console.log(tier, time, s.backend, `avg ${s.avg.toFixed(1)} ms`, `draws ${s.drawCalls}`, `tris ${s.triangles}`, JSON.stringify(s.hero));
  }
  await browser.close();
  try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ }
  // compose: rows = times, cols = HIGH | ULTRA
  const outFile = path.join(tag ? SCRATCH : OUT, `${boardId}${tag ? '_' + tag : ''}.jpg`);
  execFileSync('python3', ['-I', path.join(ROOT, 'tools/exteriors/compose.py'), outFile, `${board.title}   [${distInfo}]`, JSON.stringify(tiles), ...(board.ref ? [path.join(ROOT, board.ref), board.refCaption ?? ''] : [])], { stdio: 'inherit', env: { ...process.env, BOARD_COLS: '3' } });
  fs.writeFileSync(path.join(tag ? SCRATCH : OUT, `${boardId}${tag ? '_' + tag : ''}.json`), JSON.stringify({ board: boardId, cam, date: new Date().toISOString(), forceWebGL, views: report, logs: logs.slice(0, 80) }, null, 2));
  console.log('board →', path.relative(ROOT, outFile));
}
main().catch((e) => { console.error(e); stopServer(); process.exit(1); });
