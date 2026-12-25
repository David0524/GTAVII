/**
 * Captures frames of a cutscene in the real game: one per shot midpoint plus the blend into gameplay.
 *   npx tsx tools/ui/cineShots.ts [m01_opening] [--size phone|desktop] [--flag flag.ledger_kept=true …] [--choice 1]
 * --choice N picks option N at every choice hold ahead of time (cinema.pick), so that branch's shots are filmed; a choice
 * hold itself is filmed by playing into it until the list is on screen (seeking alone never opens the list).
 * --low films the Low tier at the desktop size (gameplay's bot plays there).
 * --size phone stands in iPhone 13 landscape safe-area insets (47 px each side, 21 px bottom); --no-safe drops them.
 * --nohide turns the cutscene's occupant hide off (cutsceneSet(null) each frame: judge the crowd itself); --frac F films
 * each shot F of the way in (default 0.55; 0 is its first frame). --player x,y,z stands the player there before the scene
 * (interior occupants fill round the player). --warmsim fills the scene's interior with the sim's occupants first (the sim is
 * frozen during cutscenes and fills round its focus, which in the rig is the spawn).
 * --flag forces a story flag for the run (branch shots with showIf {flag, value}, e.g. m32's four endings); a mission id
 * (--flag mission.side_the_lost_husband=true) forces sideComplete for showIf {sideComplete}.
 * Seeks the paused timeline, waits for streaming, screenshots; then plays the last 3 s live and
 * captures frames across the hand-back to prove there's no cut and no black frame.
 */
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const id = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--flag' && args[i - 1] !== '--size' && args[i - 1] !== '--diag' && args[i - 1] !== '--only' && args[i - 1] !== '--choice' && args[i - 1] !== '--frac' && args[i - 1] !== '--player') ?? 'm01_opening';
const size = args.includes('--size') ? args[args.indexOf('--size') + 1] : 'desktop';
const flags: Record<string, unknown> = {};
args.forEach((a, i) => { if (a === '--flag') { const [k, v = 'true'] = (args[i + 1] ?? '').split('='); flags[k] = v === 'true' ? true : v === 'false' ? false : Number.isFinite(Number(v)) ? Number(v) : v; } });
const choice = args.includes('--choice') ? Number(args[args.indexOf('--choice') + 1]) : null;
const OUT = path.join(ROOT, 'shots/cine', id + (Object.keys(flags).length ? '__' + Object.keys(flags).map((k) => k.replace(/^flag\./, '')).join('+') : '') + (choice !== null ? `__choice${choice}` : '') + (args.includes('--nohide') ? '__nohide' : ''));
fs.mkdirSync(OUT, { recursive: true });
// progress goes to a file synchronously too (piped stdout is lost if the run is killed)
const LOG = path.join(OUT, 'run.log'); fs.writeFileSync(LOG, '');
const log = (...a: unknown[]) => { const t = new Date().toISOString().slice(11, 19); fs.appendFileSync(LOG, `${t} ${a.join(' ')}\n`); console.log(...a); };
const opts = size === 'phone'
  ? { ...devices['iPhone 13'], viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
  : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 };

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(opts); await ctx.addInitScript('Element.prototype.requestPointerLock = async function () {}'); /* a locked mouse floods this browser with move events */ const page = await ctx.newPage();
  const errs: string[] = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  log('goto');
  // the scene's own clock (the script's time, e.g. m09 22:40): the game reads ?time=HH:MM, and the player doesn't set it (in
  // play the mission's clock is already there); without it every scene filmed at the New Game window, 20:15
  const sceneTime = (() => { try { return (JSON.parse(fs.readFileSync(path.join(ROOT, 'content/cutscenes', id + '.json'), 'utf8')) as { time?: string }).time; } catch { return undefined; } })();
  if (sceneTime) log('time', sceneTime);
  // engine's async pipeline links (P0 2026-12-17) skip an object's draw until its pipeline is linked, and a paused scene
  // doesn't render: so the scene runs while the rig waits for links.pending() to reach 0, and the still is taken running.
  // (?asynclink=0, --synclinks, turns the tracker off: pending reads 0 at once while one frame blocks for minutes on
  // SwiftShader links, and the screenshot caught the last presented frame, the gameplay camera)
  await page.goto(`${base}/?title=0&quality=${size === 'phone' || args.includes('--low') ? 'low' : 'high'}${size === 'phone' ? '&touch=1' : ''}${sceneTime ? `&time=${sceneTime}` : ''}${args.includes('--synclinks') ? '&asynclink=0' : ''}${args.includes('--url') ? args[args.indexOf('--url') + 1] : ''}`);
  // start the scene once the real cast can spawn (the characters factory loads after the title; in play it's long ready)
  await page.waitForFunction(() => (window as any).__T74?.ui?.cinema && (window as any).__T74.ui.state !== 'loading', null, { timeout: 240_000 });
  await page.waitForFunction(() => !!(window as any).__T74.ui.cinema.host?.actors, null, { timeout: 720_000, polling: 2000 }).catch(() => log('no actors host: stand-ins'));
  if (Object.keys(flags).length) await page.evaluate(`(() => { const h = window.__T74.ui.cinema.host, f = ${JSON.stringify(flags)}, o = h.flag?.bind(h); h.flag = (n) => (n in f ? f[n] : o?.(n)); const sc = h.sideComplete?.bind(h); h.sideComplete = (m) => (m in f ? !!f[m] : !!sc?.(m)); })()`);
  // the game starts M1 by itself, opening and all (the mission triggers): let it take the screen, then end it, or the two scenes collide
  await page.waitForFunction(() => { const c = (window as any).__T74.ui.cinema; return c.playing && /opening/.test(c.scene?.id ?? ''); }, null, { timeout: 300_000 }).then(async () => { await page.evaluate(() => (window as any).__T74.ui.cinema.stop(true)); await page.waitForFunction(() => (window as any).__T74.ui.state === 'play', null, { timeout: 60_000 }); log('the game\'s own opening ended'); }, () => log('no opening of its own'));
  // --player x,y,z: stand the player there first (the sim fills interior occupant slots round the player: in the mission
  // the player is already in the room, in the rig they'd be at the spawn and the room stays empty)
  if (args.includes('--player')) { const [px, py, pz] = args[args.indexOf('--player') + 1].split(',').map(Number); await page.evaluate(([x, y, z]) => { const P = (window as any).__T74.player; P.teleport(x, y, z, P.heading); }, [px, py, pz]); await page.waitForTimeout(8000); log('player at', px, py, pz); }
  // a street scene: the player stands at it, as in the mission. The Corwin and the other full buildings, and all collision,
  // load round the player; with them at the spawn m01_offer filmed clean while its marks were inside the Corwin's wall
  if (!args.includes('--player') && !args.includes('--far')) {
    const lay = path.join(ROOT, 'content/cutscenes/layout', id + '.layout.json'), L = fs.existsSync(lay) ? JSON.parse(fs.readFileSync(lay, 'utf8')) as { interior?: string; anchor?: { x: number; z: number } } : null;
    if (L?.interior && L.anchor) { // inside too: the room and its people load round the player
      const y = Object.values((L as unknown as { shots: Record<string, { actors?: Record<string, { keys?: { y?: number }[] }> }> }).shots).flatMap((q) => Object.values(q.actors ?? {})).flatMap((q) => q.keys ?? []).find((k) => k.y !== undefined)?.y ?? 1;
      await page.evaluate(([x, yy, z]) => { const P = (window as any).__T74.player; P.teleport(x, yy, z, P.heading); }, [L.anchor.x, y + 0.6, L.anchor.z]); await page.waitForTimeout(12000); log('player in the room', L.anchor.x, y, L.anchor.z);
    }
    if (L?.anchor && !L.interior) { await page.evaluate(([x, z]) => { const T = (window as any).__T74; T.player.teleport(x + 2, T.player.pos.y + 2, z + 2, 0); }, [L.anchor.x, L.anchor.z]); await page.waitForTimeout(12000); log('player at the scene', L.anchor.x, L.anchor.z); }
  }
  // --recast delphine=char.odessa_pruitt: another member of the cast plays the part (one shot, one light, six faces)
  if (args.includes('--recast')) { const [who, cast] = args[args.indexOf('--recast') + 1].split('='); await page.evaluate(`(() => { const A = window.__T74.ui.cinema.host.actors, s = A.spawn.bind(A), p = A.preload?.bind(A); A.spawn = (id, c, q) => s(id, id === '${who}' ? '${cast}' : c, q); if (p) A.preload = (ids) => p([...ids, '${cast}']); })()`); log('recast', who, cast); }
  await page.evaluate((sid) => { void (window as any).__T74.ui.playCutscene(sid, { paused: true }); }, id);
  // this scene, running: the opening's timeline is still there, and a scene that starts after setPaused(false) starts paused
  await page.waitForFunction((sid) => { const c = (window as any).__T74?.ui?.cinema; return c?.playing && c.tl && c.cam && c.scene?.id === `cut.${sid}`; }, id, { timeout: 240_000, polling: 200 });
  log('cutscene loaded');
  if (args.includes('--noglow')) await page.evaluate(() => (window as any).__T74.postfx?.setGlow(false)); // bloom and halation off (with --url '&autoq=0')
  // --warmsim: the sim is frozen while a cutscene plays (main.ts updates it only in play), and it fills interior slots round
  // its focus: in the mission the player walked in and filled the room first; in the rig they stand at the spawn. So pump
  // the sim by hand with its focus and view on the scene's anchor once the scene's interior is shown to it.
  if (args.includes('--warmsim')) log('warmsim', await page.evaluate(() => new Promise<string>((res) => {
    const T = (window as any).__T74, sim = T.sim, c = T.ui.cinema, a = c.scene?.anchor, id = c.scene?.interior;
    if (!sim || !a) { res('no sim/anchor'); return; }
    let n = 0; const iv = setInterval(() => {
      n++;
      if (id && !(sim.occ?.shown?.() ?? []).includes(id) && n < 150) return; // wait for the room (up to ~30 s)
      sim.setView(a.x, a.z + 6, 0, -1, 75, 60); sim.update(0.25, { x: a.x, z: a.z });
      if (n > 150 + 40 || (n > 40 && (sim.occupants ?? []).some((o: any) => Math.hypot(o.x - a.x, o.z - a.z) < 30))) { clearInterval(iv); res(`occupants ${(sim.occupants ?? []).length}, near ${(sim.occupants ?? []).filter((o: any) => Math.hypot(o.x - a.x, o.z - a.z) < 30).length}`); }
    }, 200);
  })));
  await page.evaluate(() => document.fonts.ready);
  // captures show the frame, not the pause menu the rig uses to hold it
  await page.addStyleTag({ content: '.cine-menu{display:none!important}' });
  // headless reports every env(safe-area-inset-*) as 0: on phone, stand in an iPhone 13's landscape insets (the notch
  // side and the home indicator) so the frames show what clears them (--no-safe for the bare viewport)
  if (size === 'phone' && !args.includes('--no-safe')) await page.addStyleTag({ content: ':root{--safe-l:47px!important;--safe-r:47px!important;--safe-b:21px!important}' });
  page.on('crash', () => log('PAGE CRASHED'));
  page.on('framenavigated', (fr) => { if (fr === page.mainFrame()) log('navigated', fr.url()); });
  if (args.includes('--diag')) {
    const at = Number(args[args.indexOf('--diag') + 1] ?? 3);
    await page.evaluate((tt) => { const c = (window as any).__T74.ui.cinema; c.setPaused(false); c.seek(tt); }, at);
    await page.waitForTimeout(3000);
    const d = await page.evaluate(() => {
      const T = (window as any).__T74, c = T.ui.cinema, cam = T.camera;
      const scene: any[] = []; T.scene.traverse((o: any) => { if (o.userData?.cineActor || /cine/i.test(o.name ?? '')) scene.push({ name: o.name, p: o.position.toArray().map((v: number) => +v.toFixed(2)), vis: o.visible }); });
      return { t: c.t, shot: c.tl.shots[c.tl.shotIndexAt(c.t)].id, cam: cam.position.toArray().map((v: number) => +v.toFixed(2)), dirCam: T.director.camera?.position?.toArray?.().map((v: number) => +v.toFixed(2)), pose: c.pose && { pos: c.pose.pos, look: c.pose.look, lens: c.pose.lensMm }, sameCam: T.director.camera === cam, owner: T.director.currentOwner, hasActorsHost: !!T.ui.cinema.host?.actors, actors: T.ui.cinema.host?.actors?.list?.(), cards: [...document.querySelectorAll('.cine-card')].map((e) => e.className + ' :: ' + e.textContent), standins: scene.slice(0, 10), player: T.player.pos };
    });
    // what pulls the lens in (CinematicPlayer.unblock): every cameraRay hit from the look point back toward the pose
    const rays = await page.evaluate(() => {
      const c = (window as any).__T74.ui.cinema, h = c.host, p = c.pose; if (!p || !h.cameraRay) return null;
      const L = Math.hypot(p.pos[0] - p.look[0], p.pos[1] - p.look[1], p.pos[2] - p.look[2]), d = [0, 1, 2].map((i) => (p.pos[i] - p.look[i]) / L);
      const hits: unknown[] = []; let from = 0.35;
      for (let k = 0; k < 8 && from < L; k++) { const hit = h.cameraRay([0, 1, 2].map((i) => p.look[i] + d[i] * from), d, L - from); if (hit === null) break; const at = from + hit; hits.push({ at: +at.toFixed(2), p: [0, 1, 2].map((i) => +(p.look[i] + d[i] * at).toFixed(2)) }); from = at + 0.3; }
      return { L: +L.toFixed(2), pulledIn: c.pulledIn, hits };
    });
    // the cast's real joints (aiming inserts: where a chest or a hand actually is on this body, on this ground)
    const joints = await page.evaluate(() => {
      const c = (window as any).__T74.ui.cinema, A = c.host.actors; if (!A?.joint || !c.tl) return null;
      const out: Record<string, unknown> = {};
      for (const id of c.tl.actorIds) { const j: Record<string, unknown> = {}; for (const n of ['Head', 'neck_01', 'spine_03', 'spine_02', 'pelvis', 'hand_r', 'foot_l']) { const q = A.joint(id, n); if (q) j[n] = q.map((v: number) => +v.toFixed(2)); } out[id] = j; }
      return out;
    });
    // interior occupants (sim): how many exist, in which shown interiors, how many near the scene and in what poses
    const occ = await page.evaluate(() => {
      const T = (window as any).__T74, sim = T.sim, c = T.ui.cinema, a = c.scene?.anchor; if (!sim) return null;
      const all = [...(sim.occupants ?? [])] as any[], near = a ? all.filter((o) => Math.hypot(o.x - a.x, o.z - a.z) < 30) : [];
      const poses: Record<string, number> = {}; for (const o of near) poses[o.pose] = (poses[o.pose] ?? 0) + 1;
      return { total: all.length, shown: sim.occ?.shown?.() ?? null, near: near.length, poses, all: all.slice(0, 24).map((o) => ({ role: o.role, slot: o.slot, pose: o.pose, x: +o.x.toFixed(1), y: +o.y.toFixed(1), z: +o.z.toFixed(1), d: a ? +Math.hypot(o.x - a.x, o.z - a.z).toFixed(1) : null })) };
    });
    log(JSON.stringify(d, null, 1)); log('rays', JSON.stringify(rays)); log('joints', JSON.stringify(joints)); log('occupants', JSON.stringify(occ)); log('render', JSON.stringify(await page.evaluate(() => { const T = (window as any).__T74, r = T.renderer; return { calls: r?.info?.render?.calls, frame: r?.info?.render?.frame, tris: r?.info?.render?.triangles, links: T.links?.pending?.(), idle: T.world?.idle, canvas: [r?.domElement?.width, r?.domElement?.height], mode: T.mode, screen: T.screen }; }))); log('errors', JSON.stringify(errs.slice(0, 12))); await browser.close(); return;
  }
  if (choice !== null) log('picked', await page.evaluate((n) => { const c = (window as any).__T74.ui.cinema; const refs = c.tl.shots.filter((s: any) => s.waitFor === 'choice').map((s: any) => s.choices); for (const r of refs) c.pick(r, n); return refs.join(','); }, choice));
  const holds = new Set<string>(await page.evaluate(() => (window as any).__T74.ui.cinema.tl.shots.filter((s: any) => s.waitFor === 'choice').map((s: any) => s.id)));
  const info = await page.evaluate(() => { const c = (window as any).__T74.ui.cinema; return { starts: c.tl.shotStart, durs: c.tl.shots.map((s: any) => s.durationSec), ids: c.tl.shots.map((s: any) => s.id), dur: c.tl.duration }; });
  const frac = args.includes('--frac') ? Number(args[args.indexOf('--frac') + 1]) : 0.55;
  const frames: [string, number][] = info.ids.map((sid: string, i: number) => [`${String(i + 1).padStart(2, '0')}_${sid}`, info.starts[i] + Math.max(0.05, info.durs[i] * frac)]);
  if (args.includes('--nohide')) await page.evaluate(() => { const h = (window as any).__T74.ui.cinema.host, o = h.cutsceneSet?.bind(h); if (o) { h.cutsceneSet = () => o(null); o(null); } });
  if (id === 'm01_opening') frames.splice(1, 0, ['01b_s1_title', 3.2]);
  // --only s2,s5: just those shots (quick re-checks)
  if (args.includes('--only')) { const keep = args[args.indexOf('--only') + 1].split(','); frames.splice(0, frames.length, ...frames.filter(([n]) => keep.some((k) => n.endsWith('_' + k)))); }
  // --prime: film the first frame once more before the real ones and throw it away (the first frame after the load can
  // miss a below-grade interior: m09's first frame showed the street from underneath, the second the concourse)
  // on by default (--no-prime to skip): a run's first frame came out flat grey or black in five scenes (m01_opening s4,
  // m02_crullers s7, m03 s1 and m09 s1/s6), however the shot was framed
  // (not a choice hold: priming one answers it, and the real frame then has no list)
  if (!args.includes('--no-prime') && frames.length && !holds.has(frames[0][0].replace(/^\d+_/, ''))) frames.unshift([`prime_${frames[0][0]}`, frames[0][1]]);
  for (const [name, t0] of frames) {
    // answering a choice hold rebuilds the timeline (its branch shot goes in), so each shot's time is looked up now, not
    // from the list made before the pick (an "s6" frame landed inside s5a)
    const sid = /^(?:prime_)?\d+_(.+)$/.exec(name)?.[1];
    const fresh = sid ? await page.evaluate((id) => { const c = (window as any).__T74.ui.cinema; const i = c.tl.shots.findIndex((s: any) => s.id === id); return i < 0 ? null : [c.tl.shotStart[i], c.tl.shots[i].durationSec] as [number, number]; }, sid) : null;
    const t = fresh ? fresh[0] + Math.max(0.05, fresh[1] * frac) : t0;
    if (holds.has(name.replace(/^(?:prime_)?\d+_/, ''))) {
      // a choice hold: play into it from its start until the list is up, then film the frozen frame with the list
      const st = fresh ? fresh[0] : info.starts[info.ids.indexOf(name.replace(/^\d+_/, ''))];
      // playing, not paused, while the links drain: a paused scene doesn't render, so they never would
      await page.evaluate((tt) => { const c = (window as any).__T74.ui.cinema; c.setPaused(false); c.seek(tt); }, st + 0.05);
      log('seek', name, '(hold)'); await page.evaluate((tt) => new Promise<void>((res) => { const T = (window as any).__T74, c = T.ui.cinema; const iv = setInterval(() => c.seek(tt), 400); (window as any).__idleWhy = ''; let ok = 0; const poll = setInterval(() => { if (T.world?.idle && (T.links?.pending?.() ?? 0) === 0) ok++; else ok = 0; if (ok >= 5) { clearInterval(poll); clearInterval(iv); (window as any).__idleWhy ||= 'drawn'; res(); } }, 200); setTimeout(() => { clearInterval(poll); clearInterval(iv); (window as any).__idleWhy ||= `timeout, ${T.links?.pending?.() ?? '?'} programs pending`; res(); }, 900_000); }), st + 0.05);
      await page.evaluate((tt) => { const c = (window as any).__T74.ui.cinema; c.seek(tt); c.setPaused(false); }, st + 0.05);
      const up = await page.waitForFunction(() => (window as any).__T74.ui.cinema.awaitingChoice && !!document.querySelector('.u-choices .ch-btn'), null, { timeout: 120_000, polling: 250 }).then(() => true, () => false);
      await page.waitForTimeout(900);
      const ts = Date.now(); await page.screenshot({ path: path.join(OUT, `${name}_${size}.png`), timeout: 240_000 });
      log(`  shot ${Date.now() - ts} ms, list=${up}, buttons=${await page.evaluate(() => document.querySelectorAll('.u-choices .ch-btn').length)}`);
      // answer with the forced option (a weighty choice takes a second press), so the branch keeps the --choice pick
      for (let k = 0; k < 2 && await page.evaluate(() => (window as any).__T74.ui.cinema.awaitingChoice); k++) { await page.keyboard.press(String((choice ?? 0) + 1)); await page.waitForTimeout(300); }
      await page.evaluate(() => (window as any).__T74.ui.cinema.setPaused(true));
      continue;
    }
    // the engine holds the last frame while a cutscene is paused (no re-render), so run a few frames at the seeked time
    await page.evaluate((tt) => { const c = (window as any).__T74.ui.cinema; c.setPaused(false); c.seek(tt); }, t);
    log('seek', name);
    const linkLog = args.includes('--linklog') ? setInterval(() => { page.evaluate(() => { const T = (window as any).__T74, st = T.links?.stats; return JSON.stringify({ f: T.renderer?.info?.render?.frame, calls: T.renderer?.info?.render?.calls, idle: T.world?.idle, pend: T.links?.pending?.(), postT: Math.round(performance.now() - (T.postfx?.lastT ?? 0)), fc: T.frames?.count, heldW: undefined, st: st && { ...st, byMaterial: undefined }, paused: T.ui.cinema.paused }); }).then((v) => log('  links ' + v), () => undefined); }, 15000) : null;
    await page.evaluate((tt) => new Promise<void>((res) => { const T = (window as any).__T74, c = T.ui.cinema; const iv = setInterval(() => c.seek(tt), 400); (window as any).__idleWhy = ''; let ok = 0; const poll = setInterval(() => { if (T.world?.idle && (T.links?.pending?.() ?? 0) === 0) ok++; else ok = 0; if (ok >= 5) { clearInterval(poll); clearInterval(iv); (window as any).__idleWhy ||= 'drawn'; res(); } }, 200); setTimeout(() => { clearInterval(poll); clearInterval(iv); (window as any).__idleWhy ||= `timeout, ${T.links?.pending?.() ?? '?'} programs pending`; res(); }, 900_000); }), t); if (linkLog) clearInterval(linkLog); log('  ' + await page.evaluate(() => (window as any).__idleWhy));
    // filmed playing, not paused: a paused scene holds the canvas (main.ts renders two more frames) and since the engine
    // merge those frames came out of the gameplay camera, so every still showed the spawn; the clock moves a frame or so
    // two whole frames after the last link: with everything drawn one post-processed SwiftShader frame takes 10-70 s at
    // High, and the frames before it (links pending) skipped draws, so a still grabbed earlier was an empty canvas
    log('  ' + await page.evaluate((tt) => new Promise<string>((res) => { const T = (window as any).__T74, c = T.ui.cinema, t0 = performance.now(); c.setPaused(false); c.seek(tt); let last = T.postfx?.lastT ?? 0, n = 0; const iv = setInterval(() => { const lt = T.postfx ? T.postfx.lastT : performance.now(); if (lt !== last) { last = lt; n++; } if (n >= 3 || performance.now() - t0 > 600_000) { clearInterval(iv); c.seek(tt); res(`${n} frames in ${Math.round((performance.now() - t0) / 1000)} s`); } }, 250); }), t));
    const ts = Date.now(); await page.screenshot({ path: path.join(OUT, `${name}_${size}.png`), timeout: 240_000 }); log(`  shot ${Date.now() - ts} ms, ` + JSON.stringify(await page.evaluate(() => { const T = (window as any).__T74, c = T.ui.cinema, cam = T.camera, f = document.querySelector('.cine-fade') as HTMLElement | null; return { paused: c.paused, fade: f?.style.opacity, cam: cam ? [cam.position.x, cam.position.y, cam.position.z].map((v: number) => +v.toFixed(2)) : null, near: cam?.near, far: cam?.far, fov: cam?.fov, calls: T.renderer?.info?.render?.calls, state: T.ui.state }; })));
    if (args.includes('--probe')) log('  probe ' + await page.evaluate(() => new Promise<string>((res) => requestAnimationFrame(() => { const T = (window as any).__T74, cv = T.renderer.domElement as HTMLCanvasElement, el = document.elementFromPoint(innerWidth / 2, innerHeight / 2) as HTMLElement | null, cs = getComputedStyle(cv); const o = document.createElement('canvas'); o.width = 64; o.height = 36; const g = o.getContext('2d')!; g.drawImage(cv, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; const stack = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).slice(0, 8).map((e) => e.tagName + '.' + ((e as HTMLElement).className || '').toString().slice(0, 40) + '@' + getComputedStyle(e).opacity + '/' + getComputedStyle(e).backgroundColor); res(JSON.stringify({ top: el?.tagName + '.' + el?.className, stack, cv: [cv.width, cv.height, cs.visibility, cs.opacity, cs.display], mean: m / (d.length / 4) / 3, scene: T.scene.children.length, bg: String(T.scene.background?.isColor ? T.scene.background.getHexString() : T.scene.background?.type ?? T.scene.background), post: !!T.postfx, guard: [...(T.frameGuard?.errors ?? new Map()).entries()].map(([k, v]: [string, any]) => k + ' ' + v.count + ' ' + v.message.slice(0, 200)), lost: T.contextLost, film: T.postfx && JSON.stringify(T.postfx.film), lastT: T.postfx?.lastT, now: performance.now(), frames: T.frames?.count ?? T.renderer?.info?.render?.frame })); }))));
    await page.evaluate(() => (window as any).__T74.ui.cinema.setPaused(true));
    log(`${name} @ ${t.toFixed(1)} s`);
  }
  if (!args.includes('--blend')) { await browser.close(); return; }
  // live blend out (--blend): seek 3 s before the end, play, capture through the hand-back
  await page.evaluate((d) => { const c = (window as any).__T74.ui.cinema; c.seek(d - 3); c.setPaused(false); }, info.dur);
  let after = 0;
  for (let k = 0; k < 40 && after < 3; k++) {
    await page.waitForTimeout(700);
    if (await page.evaluate(() => (window as any).__T74.ui.state === 'play')) after++;
    const st = await page.evaluate(() => { const u = (window as any).__T74.ui; return `${u.state} t=${u.cinema.t.toFixed(2)}`; });
    await page.screenshot({ path: path.join(OUT, `90_blend_${k}_${size}.png`), timeout: 120_000 });
    log(`blend ${k}: ${st}`);
    if (after === 1) await page.screenshot({ path: path.join(OUT, `99_gameplay_after_blend_${size}.png`) });
  }
  if (errs.length) log('ERRORS', errs);
  await browser.close();
});
process.exit(0);
