/**
 * A cutscene on film at an even rate however slow the machine: the page's own clock is ours, one frame's worth at a time, so traffic, people,
 * hair and the scene all move as they would in play. With --newgame it is the real thing: the title, New game, the card, the scene, and the
 * street after it, with W held the whole way (the lead must still be on his mark).
 *   npx tsx tools/ui/filmScene.ts m01_opening --newgame --port 5281 --out /tmp/film [--fps 12] [--quality high] [--w 960 --h 540] [--after 1.5]
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : d; }, id = a[0], OUT = arg('out', '/tmp/film'), FPS = Math.max(11, +arg('fps', '12')) /* the game takes no more than 0.1 s a frame */, W = +arg('w', '960'), H = +arg('h', '540'), born = Date.now(), log = (m: string) => console.log(`[${((Date.now() - born) / 1000).toFixed(0)} s] ${m}`);
const script = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../content/cutscenes/${id}.json`), 'utf8')) as { time?: string }, fresh = a.includes('--newgame'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const CLOCK = `(() => { const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window); let base = null, from = 0;
  const now = () => (base === null ? real() : base + Math.min(20, (real() - from) * 0.004)); performance.now = now;
  // once the film runs, the page draws only when it is asked to: it would redraw the city two or three times while each picture is saved
  let gate = null; const go = () => { const q = gate; gate = []; raf(() => { for (const f of q) f(now()); }); };
  window.requestAnimationFrame = (f) => (gate ? gate.push(f) : raf(() => f(now())));
  window.__film = { hold() { const n = now(); base = n; from = real(); gate = []; }, step(ms) { base += ms; from = real(); go(); }, go, real };
  Element.prototype.requestPointerLock = async function () {}; })()`;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(900_000); await p.addInitScript(CLOCK);
  p.on('pageerror', (e) => log(`[pageerror] ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (/cutscene|castReady|cast /.test(m.text()) && m.type() !== 'log') log(`[${m.type()}] ${m.text().slice(0, 220)}`); });
  await p.goto(`${base}/?quality=${arg('quality', 'high')}&look=hdr&autoq=0&adaptive=0&sound=0&seed=1974${fresh ? '' : `&title=0${script.time ? `&time=${script.time}` : ''}`}`);
  await p.waitForFunction(() => (window as any).__T74?.ui?.cinema?.host?.actors, null, { polling: 500 });
  if (fresh) {
    await p.waitForFunction(() => [...document.querySelectorAll('button')].some((q) => /new game/i.test(q.textContent ?? '') && !(q as HTMLButtonElement).disabled && q.offsetParent), null, { polling: 500 }); log('title');
    await p.evaluate(() => { [...document.querySelectorAll('button')].find((q) => /new game/i.test(q.textContent ?? '') && q.offsetParent)!.click(); }); await p.waitForTimeout(500); await p.keyboard.down('KeyW'); log('New game, W held');
  } else { await p.waitForFunction(() => (window as any).__T74.ui.state !== 'loading'); await p.evaluate((s) => { void (window as any).__T74.ui.playCutscene(s); }, id); }
  await p.waitForFunction((s) => { const c = (window as any).__T74.ui.cinema; return c.playing && c.scene?.id === `cut.${s}`; }, id, { polling: 50 }); const at = () => p.evaluate(() => { const q = (window as any).__T74.player.pos; return [q.x, q.y, q.z].map((v: number) => +v.toFixed(2)); }); log(`scene; the player at ${await at()}`);
  // the first shot held while the street round it is loaded and drawn (a slow machine would film its own loading)
  await p.evaluate(async () => { const T = (window as any).__T74, c = T.ui.cinema, t0 = (window as any).__film.real(); let ok = 0; while (ok < 6 && (window as any).__film.real() - t0 < 240_000) { c.seek(0); await new Promise((r) => setTimeout(r, 400)); ok = T.world?.idle && !(T.links?.pending?.() > 0) ? ok + 1 : 0; } c.warmUntil = 0; c.seek(0); (window as any).__film.hold(); }); log('first shot ready');
  // when each line is spoken and each shot cut, for the sound (rendered apart, to these times: the picture is filmed slower than life)
  fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify(await p.evaluate(() => { const t = (window as any).__T74.ui.cinema.tl; return { duration: t.duration, shots: t.shots.map((q: any, i: number) => ({ id: q.id, at: t.shotStart[i] })), lines: t.lines, events: t.events }; }), null, 1));
  const rows: unknown[] = []; let n = 0, tail = Math.round(+arg('after', '1.5') * FPS);
  for (;; n++) {
    const r = await p.evaluate(async (ms) => { const W2 = window as any, T = W2.__T74, c = T.ui.cinema, f = T.drawnFrames; W2.__film.step(ms); const t0 = W2.__film.real(); let asked = W2.__film.real(); while (T.drawnFrames < f + 1 && W2.__film.real() - t0 < 120_000) { await new Promise((q) => setTimeout(q, 4)); if (W2.__film.real() - asked > 1500) { asked = W2.__film.real(); W2.__film.go(); } }
      return { t: c.playing ? +c.t.toFixed(3) : -1, dur: c.tl?.duration, shot: c.playing ? c.tl.shots[c.tl.shotIndexAt(c.t)].id : '', pend: T.links?.pending?.() ?? 0 }; }, 1000 / FPS);
    await p.screenshot({ path: path.join(OUT, `f${String(n).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 }); rows.push(r);
    if (fresh && r.t > (r.dur ?? 0) - 1.5) await p.keyboard.up('KeyW');
    if (n % FPS === 0) log(`${n}: ${JSON.stringify(r)}`); if (r.t < 0 && tail-- <= 0) break; if (n > FPS * 240) break;
  }
  log(`end; the player at ${await at()}`); const spawn = await p.evaluate(() => (window as any).__T74.world.manifest.spawn); log(`his mark: ${spawn.x}, ${spawn.z}`); fs.writeFileSync(path.join(OUT, 'film.json'), JSON.stringify(rows)); await b.close();
});
const SOUND = arg('sound', ''); // --sound FILE: laid under it from the first picture on
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(OUT, 'f%05d.jpg'), ...(SOUND ? ['-i', SOUND, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', path.join(OUT, `${id}.mp4`)]); log(`${id}.mp4`); process.exit(0);
