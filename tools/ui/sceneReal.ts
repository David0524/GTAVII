/**
 * Mission cutscenes in the real game: New Game from the title by keyboard, then the missions' own runner. Walking between
 * places is skipped (the player is put at each objective's target), everything else is the game's: which scenes start, what
 * they say, their choices, and the state after each.
 *   npx tsx tools/ui/sceneReal.ts [--port 5243] [--only m1|m2|m3|newgame] [--skip] [--out shots/ui/scenes]
 * --every: a still and the set round it (lens pull-in, vehicles) at each shot. --skip holds Enter through every scene (a choice must still be asked).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', 'shots/ui/scenes')), SKIP = process.argv.includes('--skip'), ONLY = arg('only', ''), EVERY = process.argv.includes('--every'); fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), log = (...a: unknown[]) => console.log(`[${Math.round((Date.now() - t0) / 1000)}s]`, ...a);
const problems: string[] = []; const need = (ok: unknown, what: string) => { log(ok ? 'PASS' : 'FAIL', what); if (!ok) problems.push(what); };
/** what stands round the scene: the lens as set and as pulled in, and the vehicles within 25 m of the look point */
const SET = `(() => { const T = __T74, c = T.ui.cinema, L = c.pose && c.pose.look, C = T.camera.position; if (!L) return ''; const near = (x, z) => Math.hypot(x - L[0], z - L[2]);
  const v = T.sim ? T.sim.vehicles.filter((q) => near(q.x, q.z) < 25).map((q) => q.vclass + '@' + near(q.x, q.z).toFixed(0)) : [], pk = (T.parked || []).filter((q) => near(q.x, q.z) < 25).map((q) => 'parked ' + q.vclass + '@' + near(q.x, q.z).toFixed(0));
  const R = new T.THREE.Raycaster(); R.camera = T.camera; R.layers.enableAll(); const seen = [];
  for (const [x, y] of [[0.6, 0.5], [0.9, 0], [-0.9, 0.3], [0.5, -0.7]]) { R.setFromCamera(new T.THREE.Vector2(x, y), T.camera); let h = []; try { h = R.intersectObjects(T.scene.children, true).filter((q) => { for (let o = q.object; o; o = o.parent) if (!o.visible) return false; return true; }); } catch (e) { h = []; }
    const q = h[0]; if (q) { const n = []; for (let o = q.object; o && n.length < 5; o = o.parent) n.push(o.name || o.type); seen.push(q.distance.toFixed(1) + 'm ' + n.join(' < ')); } }
  const H = T.surfaceAt; const body = []; T.scene.traverse((o) => { if (o.userData && o.userData.character && Math.hypot(o.position.x - L[0], o.position.z - L[2]) < 6) body.push(o.name + ' y=' + o.position.y.toFixed(2)); });
  const mix = {}; for (const id of c.tl.actorIds) { const j = c.host.actors.joint && ['foot_l', 'foot_r', 'pelvis', 'Head'].map((n) => { const q = c.host.actors.joint(id, n); return q ? n + ' ' + q.map((v) => v.toFixed(2)).join(',') : null; }); mix[id] = j; }
  const clips = {}; for (const id of c.tl.actorIds) { const f = c.tl.actorFrame(id, c.t); clips[id] = f ? JSON.stringify(f.clips || f.clip || null).slice(0, 160) + ' y=' + f.root.y : null; }
  return JSON.stringify({ seen, body, mix, player: [T.player.pos.x, T.player.pos.y, T.player.pos.z].map((n) => +n.toFixed(2)), clips, pose: c.pose.pos.map((n) => +n.toFixed(1)), lens: [C.x, C.y, C.z].map((n) => +n.toFixed(1)), pulledIn: c.pulledIn, look: L.map((n) => +n.toFixed(1)), v, pk }); })()`;
const STATE = `(() => { const T = __T74, m = T.missions, a = m && m.active, c = T.ui.cinema; const o = a && a.def.objectives[a.idx];
  return { screen: T.ui.state, scene: c.playingId, shot: c.playingId && c.tl ? c.tl.shots[c.tl.shotIndexAt(c.t)].id : null, t: c.playingId ? +c.t.toFixed(1) : null, sub: (document.querySelector('.cine-sub') || {}).textContent || '', choice: c.awaitingChoice, mission: a && a.def.id, idx: a && a.idx, obj: o && o.id, type: o && o.type, busy: a && a.busy,
    picks: m ? { ...(m.host.state().choices || {}) } : {}, flags: m ? Object.keys(m.host.state().flags).filter((f) => m.host.state().flags[f]) : [], rel: m ? { ...m.host.state().relationships } : {}, player: T.body ? T.body.object.visible : null, frozen: null, clock: T.worldClock.minutes, pos: [T.player.pos.x, T.player.pos.z].map((v) => +v.toFixed(1)) }; })()`;
interface St { screen: string; scene: string | null; shot: string | null; t: number | null; sub: string; choice: boolean; mission: string | null; idx: number | null; obj: string | null; type: string | null; busy: boolean; picks: Record<string, string>; flags: string[]; rel: Record<string, number>; player: boolean; clock: number; pos: number[] }
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.setDefaultTimeout(900_000);
  const warns: string[] = []; p.on('console', (m) => { const s = m.text(); if (/\[mission\]|cutscene|missing dialogue/i.test(s)) { warns.push(s); log('  console', s.slice(0, 200)); } }); p.on('pageerror', (e) => { problems.push(`page error ${e}`); log('  PAGE ERROR', String(e).slice(0, 300)); });
  const st = () => p.evaluate(STATE) as Promise<St>;
  const until = async (what: string, f: (s: St) => boolean, sec: number) => { const T = Date.now(); let s = await st(); while (!f(s)) { if (Date.now() - T > sec * 1000) { need(false, `${what} (${sec} s): ${JSON.stringify({ ...s, flags: s.flags.length })}`); return null; } await p.waitForTimeout(400); s = await st(); } return s; };
  const spoken = "window.__say || (window.__say = [], (() => { const h = __T74.missions.host, s = h.say; h.say = (l, x) => { window.__say.push(x + '#' + l.id); return s.call(h, l, x); }; const c = h.choose; h.choose = (...a) => { window.__say.push('CHOOSE'); return c.apply(h, a); }; })(), window.__say)";
  /** a scene from its first frame to its hand-back; returns what it said and which options it offered */
  const watch = async (id: string, pick = 0) => {
    const s0 = await until(`${id} starts`, (s) => s.scene === id, 240); if (!s0) return null;
    log(`scene ${id} on`); const subs: string[] = [], shots: string[] = []; let asked: string[] = [], snapped = false, T = Date.now();
    if (SKIP) await p.keyboard.down('Enter');
    for (;;) {
      const s = await st(); if (s.scene !== id) break;
      if (s.sub && subs[subs.length - 1] !== s.sub) subs.push(s.sub); if (s.shot && shots[shots.length - 1] !== s.shot) { shots.push(s.shot); log(`  ${s.shot} @ ${s.t}`); if (EVERY) { await p.waitForTimeout(1200); await p.screenshot({ path: path.join(OUT, `${id}_${s.shot}.png`), timeout: 240_000 }); log('    ', await p.evaluate(SET)); } }
      if (!snapped && (s.t ?? 0) > 6) { snapped = true; await p.screenshot({ path: path.join(OUT, `${id}.png`), timeout: 240_000 }); }
      if (s.choice) {
        if (SKIP) await p.keyboard.up('Enter');
        await p.waitForTimeout(700); asked = await p.evaluate("[...document.querySelectorAll('.u-choices .ch-btn')].map((b) => (b.getAttribute('aria-disabled') ? '[closed] ' : '') + b.textContent.trim())") as string[];
        if (asked.length) { log('  choice', JSON.stringify(asked)); await p.screenshot({ path: path.join(OUT, `${id}_choice.png`), timeout: 240_000 }); for (let k = 0; k < 3 && (await st()).choice; k++) { await p.keyboard.press(String(pick + 1), { delay: 120 }); await p.waitForTimeout(900); } if (SKIP) await p.keyboard.down('Enter'); }
      }
      if (Date.now() - T > 900_000) { need(false, `${id} never ended`); break; }
      await p.waitForTimeout(250);
    }
    if (SKIP) await p.keyboard.up('Enter');
    log(`  ended after ${Math.round((Date.now() - T) / 1000)} s; ${subs.length} subtitles`); return { subs, shots, asked };
  };
  /** put the player at the objective's target until the runner moves on */
  const reach = async (idx: number, sec = 400, soft = false) => { const T = Date.now(); while (Date.now() - T < sec * 1000) { const s = await st(); if ((s.idx ?? -1) >= idx || s.scene) return s; await p.evaluate("(() => { const T = __T74, o = T.host.objective && T.host.objective(), g = o && o.target; if (g && Math.hypot(g.x - T.player.pos.x, g.z - T.player.pos.z) > 14) T.player.teleport(g.x + 1.5, T.player.pos.y + 0.3, g.z + 1.5, T.player.heading); })()"); await p.waitForTimeout(1500); } if (!soft) need(false, `objective ${idx} not reached`); return st(); };

  await p.goto(`${base}/?quality=low&webgl=1`); await p.waitForFunction("window.__T74 && __T74.screen === 'title'", null, { polling: 1000 });
  await p.waitForTimeout(4000);
  // the menu opens once the loading page is done: Enter until New game takes
  for (let k = 0; k < 40 && (await st()).screen === 'title'; k++) { if (await p.evaluate("!!document.querySelector('.t74-veil.on')")) break; if (await p.evaluate("[...document.querySelectorAll('button')].some((b) => /new game/i.test(b.textContent))")) await p.keyboard.press('Enter', { delay: 150 }); await p.waitForTimeout(3000); }
  log('New game taken');
  const open = await watch('m01_opening'); need(open && (SKIP || open.subs.length >= 3), `New Game plays m01_opening${open ? ` (${open.shots.join(' ')})` : ''}`);
  await until('back in play', (s) => s.screen === 'play', 120); const w = await p.evaluate(spoken); void w;
  let s = await until('M1 active', (q) => q.mission === 'mission.dusk_on_broadway', 300);
  s = await until('M1 past its opening', (q) => (q.idx ?? 0) >= 1, 300); need(s && !(await p.evaluate('__say.length')), `o1 goes on without a replay or a repeated line (${JSON.stringify(await p.evaluate('__say'))})`);
  if (ONLY !== 'newgame') {
    const before = await st(); await p.evaluate('__say.length = 0'); await reach(2);
    const offer = await watch('m01_offer', 0); const after = await until('M1 goes on after the offer', (q) => q.screen === 'play' && (q.idx ?? 0) >= 3, 240);
    need(offer && offer.asked.length >= 2, `m01_offer asks its choice: ${JSON.stringify(offer?.asked)}`); need(after?.picks['dlg.m01_offer'], `the pick is recorded: ${JSON.stringify(after?.picks)}`);
    const said = (await p.evaluate('__say') as string[]).filter((x) => /m01_offer|CHOOSE/.test(x)); need(!said.length, `nothing of it is spoken again in the world: ${JSON.stringify(said)}`);
    need(after?.player, 'the player is back on screen'); log('  clock', before.clock, '->', after?.clock, 'moved', after && Math.hypot(after.pos[0] - before.pos[0], after.pos[1] - before.pos[1]).toFixed(0), 'm; new flags', JSON.stringify(after?.flags.filter((f) => !before.flags.includes(f))), 'rel', JSON.stringify(after?.rel));
    await p.waitForTimeout(3000); await p.screenshot({ path: path.join(OUT, 'after_offer.png'), timeout: 240_000 });
    // M2 and M3 from their own first objective, the job before marked done
    for (const [mid, scenes] of [['mission.night_desk', ['m02_crullers', 'm02_shipmate']], ['mission.hack', ['m03_the_rules']]] as const) {
      if (ONLY === 'm1') break;
      await p.evaluate(`(() => { const m = __T74.missions; __say.length = 0; const d = m.missions.get('${mid}'); m.active = null; m.begin(d, 0); })()`); log(`begin ${mid}`);
      for (const id of scenes) {
        const idx = await p.evaluate(`__T74.missions.missions.get('${mid}').objectives.findIndex((o) => o.script === 'dlg.' + ({ m02_crullers: 'm02_prentiss', m02_shipmate: 'm02_hollis', m03_the_rules: 'm03_delroy' })['${id}'])`) as number;
        const now = await st(); if ((now.idx ?? 0) < idx - 1) await p.evaluate(`(() => { const m = __T74.missions; m.active = null; m.begin(m.missions.get('${mid}'), ${Math.max(0, idx - 1)}); })()`);
        // a scene in a room waits until he is in it (gameplay): the driver walks him in
        const room = ({ m02_crullers: [-281, 1.4, -684], m02_shipmate: [-272.5, 46.8, -681] } as Record<string, number[]>)[id];
        if (room) { await p.evaluate(`__T74.player.teleport(${room.join(', ')}, 0)`); await p.waitForTimeout(8000); }
        await reach(idx, room ? 90 : 60, true); if ((await st()).scene !== id && (await st()).idx === idx - 1) { log(`  objective before ${id} needs play; going on past it`); await p.evaluate('__T74.missions.next()'); await reach(idx + 1, 5, true); }
        const r = await watch(id); need(r, `${id} plays in ${mid}`); if (r) await until(`${mid} goes on after ${id}`, (q) => q.screen === 'play' && ((q.idx ?? 99) > idx || !q.mission), 240);
      }
    }
  }
  fs.writeFileSync(path.join(OUT, 'warnings.txt'), warns.join('\n')); await b.close();
});
console.log(problems.length ? `${problems.length} PROBLEMS\n- ${problems.join('\n- ')}` : 'ALL PASS'); process.exit(problems.length ? 1 : 0);
